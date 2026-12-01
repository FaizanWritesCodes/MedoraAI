import { NextRequest, NextResponse } from 'next/server';
import { execFile, spawn, ChildProcessWithoutNullStreams } from 'child_process';
import { promisify } from 'util';
import { readFile, unlink } from 'fs/promises';
import { randomUUID } from 'crypto';
import path from 'path';
import os from 'os';
import { prepareNeuralVoicePlan, segmentBilingualSpeech } from '@/lib/tts-utils';

const execFileAsync = promisify(execFile);

const SAMPLE_RATE = 22050;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;

// Short phrase MP3 cache for instant (<10ms) repeated conversational responses
const TTS_AUDIO_CACHE = new Map<string, { buf: Buffer; contentType: string; engine: string }>();
const MAX_TTS_CACHE_ITEMS = 40;

interface TtsStreamCallbacks {
  onChunk: (buf: Buffer) => void;
  onDone: () => void;
  onError: (err: Error) => void;
}

interface TtsWorkerState {
  proc: ChildProcessWithoutNullStreams | null;
  pending: Map<string, TtsStreamCallbacks>;
  buffer: string;
}

const g = globalThis as unknown as { __medoraTtsWorker?: TtsWorkerState };
if (!g.__medoraTtsWorker) {
  g.__medoraTtsWorker = { proc: null, pending: new Map(), buffer: '' };
}

function getOrStartTtsWorker(): TtsWorkerState {
  const state = g.__medoraTtsWorker!;
  if (state.proc && !state.proc.killed && state.proc.exitCode === null) {
    return state;
  }

  const workerPath = path.join(process.cwd(), 'scripts', 'tts_worker.py');
  const proc = spawn('python3', ['-u', workerPath], { stdio: ['pipe', 'pipe', 'pipe'] });
  state.proc = proc;
  state.buffer = '';

  proc.stdout.on('data', (chunk: Buffer) => {
    state.buffer += chunk.toString('utf8');
    const lines = state.buffer.split('\n');
    state.buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const msg = JSON.parse(line);
        const cb = state.pending.get(msg.id);
        if (!cb) continue;
        if (msg.b64) {
          cb.onChunk(Buffer.from(msg.b64, 'base64'));
        } else if (msg.done) {
          state.pending.delete(msg.id);
          cb.onDone();
        } else if (msg.error) {
          state.pending.delete(msg.id);
          cb.onError(new Error(msg.error));
        }
      } catch {
        // ignore partial lines
      }
    }
  });

  proc.on('exit', () => {
    for (const [id, cb] of state.pending.entries()) {
      cb.onError(new Error('TTS worker exited'));
      state.pending.delete(id);
    }
    state.proc = null;
  });

  return state;
}

function streamFromWorker(
  voice: string,
  spokenText: string,
  signal: AbortSignal
): ReadableStream<Uint8Array> {
  const reqId = randomUUID();
  const state = getOrStartTtsWorker();

  return new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const cleanup = () => {
        state.pending.delete(reqId);
      };

      signal.addEventListener(
        'abort',
        () => {
          cleanup();
          if (!closed) {
            closed = true;
            try {
              controller.close();
            } catch {}
          }
        },
        { once: true }
      );

      state.pending.set(reqId, {
        onChunk(buf) {
          if (!closed && buf.length > 0) {
            controller.enqueue(new Uint8Array(buf));
          }
        },
        onDone() {
          cleanup();
          if (!closed) {
            closed = true;
            controller.close();
          }
        },
        onError(err) {
          cleanup();
          if (!closed) {
            closed = true;
            controller.error(err);
          }
        },
      });

      state.proc!.stdin.write(
        JSON.stringify({ id: reqId, voice, text: spokenText, rate: '+10%' }) + '\n'
      );
    },
    cancel() {
      state.pending.delete(reqId);
    },
  });
}

function extractPcmFromWav(wavBuffer: Buffer): Buffer {
  const dataMarker = Buffer.from('data');
  const idx = wavBuffer.indexOf(dataMarker);
  if (idx === -1 || idx + 8 > wavBuffer.length) return Buffer.alloc(0);
  const dataSize = wavBuffer.readUInt32LE(idx + 4);
  const start = idx + 8;
  return wavBuffer.subarray(start, Math.min(start + dataSize, wavBuffer.length));
}

function buildStandardWav(pcmChunks: Buffer[]): Buffer {
  const gapBuffer = Buffer.alloc(Math.floor(SAMPLE_RATE * 0.03) * (BITS_PER_SAMPLE / 8));
  const parts: Buffer[] = [];
  for (let i = 0; i < pcmChunks.length; i++) {
    if (pcmChunks[i].length > 0) {
      parts.push(pcmChunks[i]);
      if (i < pcmChunks.length - 1) parts.push(gapBuffer);
    }
  }
  const totalPcmBytes = parts.reduce((acc, b) => acc + b.length, 0);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + totalPcmBytes, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(CHANNELS, 22);
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE((SAMPLE_RATE * CHANNELS * BITS_PER_SAMPLE) / 8, 28);
  header.writeUInt16LE((CHANNELS * BITS_PER_SAMPLE) / 8, 32);
  header.writeUInt16LE(BITS_PER_SAMPLE, 34);
  header.write('data', 36);
  header.writeUInt32LE(totalPcmBytes, 40);
  return Buffer.concat([header, ...parts], 44 + totalPcmBytes);
}

async function offlineMacSayFallback(rawText: string, signal: AbortSignal): Promise<Buffer> {
  const segments = segmentBilingualSpeech(rawText);
  const pcmChunks = await Promise.all(
    segments.map(async (seg) => {
      const tmpFile = path.join(os.tmpdir(), `medora-tts-${randomUUID()}.wav`);
      try {
        await execFileAsync(
          'say',
          ['-v', seg.voice, '-r', '192', '--file-format=WAVE', '--data-format=LEI16@22050', '-o', tmpFile, seg.text],
          { timeout: 10000, signal }
        );
        return extractPcmFromWav(await readFile(tmpFile));
      } finally {
        unlink(tmpFile).catch(() => {});
      }
    })
  );
  return buildStandardWav(pcmChunks);
}

async function handleTtsRequest(text: string, signal: AbortSignal) {
  const truncated = text.slice(0, 600);
  const plan = prepareNeuralVoicePlan(truncated);

  if (!plan.spokenText) {
    return NextResponse.json({ error: 'No speakable content found' }, { status: 400 });
  }

  const cacheKey = `${plan.voice}:${plan.spokenText}`;
  const cached = TTS_AUDIO_CACHE.get(cacheKey);
  if (cached) {
    return new NextResponse(new Uint8Array(cached.buf), {
      status: 200,
      headers: {
        'Content-Type': cached.contentType,
        'Content-Length': String(cached.buf.length),
        'Cache-Control': 'no-store',
        'X-Medora-TTS-Engine': `${cached.engine}-cached`,
      },
    });
  }

  try {
    const workerStream = streamFromWorker(plan.voice, plan.spokenText, signal);
    const reader = workerStream.getReader();
    const firstChunk = await reader.read();

    if (!firstChunk.done && firstChunk.value && firstChunk.value.length > 0) {
      const shouldCache = plan.spokenText.length <= 140;
      const cacheChunks: Buffer[] = shouldCache ? [Buffer.from(firstChunk.value!)] : [];

      const combinedStream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(firstChunk.value!);
          (async () => {
            try {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value) {
                  if (shouldCache) cacheChunks.push(Buffer.from(value));
                  controller.enqueue(value);
                }
              }
              if (shouldCache && cacheChunks.length > 0) {
                if (TTS_AUDIO_CACHE.size >= MAX_TTS_CACHE_ITEMS) {
                  const firstKey = TTS_AUDIO_CACHE.keys().next().value;
                  if (firstKey) TTS_AUDIO_CACHE.delete(firstKey);
                }
                TTS_AUDIO_CACHE.set(cacheKey, {
                  buf: Buffer.concat(cacheChunks),
                  contentType: 'audio/mpeg',
                  engine: plan.voice,
                });
              }
              controller.close();
            } catch (err) {
              controller.error(err);
            }
          })();
        },
        cancel() {
          reader.cancel().catch(() => {});
        },
      });

      return new NextResponse(combinedStream, {
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'no-store',
          'X-Medora-TTS-Engine': plan.voice,
        },
      });
    }
  } catch (neuralErr: any) {
    if (neuralErr?.name === 'AbortError' || signal.aborted) {
      return new NextResponse(null, { status: 499 });
    }
    console.warn('Neural TTS worker unavailable, using offline macOS say fallback:', neuralErr?.message || neuralErr);
  }

  const wavBuffer = await offlineMacSayFallback(truncated, signal);
  if (wavBuffer.length <= 44) {
    return NextResponse.json({ error: 'TTS unavailable' }, { status: 503 });
  }

  return new NextResponse(new Uint8Array(wavBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'audio/wav',
      'Content-Length': String(wavBuffer.length),
      'Cache-Control': 'no-store',
      'X-Medora-TTS-Engine': 'offline-say-fallback',
    },
  });
}

export async function GET(req: NextRequest) {
  const text = req.nextUrl.searchParams.get('text')?.trim() || '';
  if (!text) return NextResponse.json({ error: 'Missing text parameter' }, { status: 400 });
  return handleTtsRequest(text, req.signal);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text) return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    return await handleTtsRequest(text, req.signal);
  } catch (error: any) {
    if (error?.name === 'AbortError') return new NextResponse(null, { status: 499 });
    return NextResponse.json({ error: 'TTS failed' }, { status: 503 });
  }
}

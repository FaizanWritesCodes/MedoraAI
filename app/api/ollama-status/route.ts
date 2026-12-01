import { NextResponse } from 'next/server';

const OLLAMA_URL = 'http://127.0.0.1:11434';
let lastWarmPing = 0;

export async function GET() {
  try {
    const [tagsRes, psRes] = await Promise.all([
      fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(1000) }),
      fetch(`${OLLAMA_URL}/api/ps`, { signal: AbortSignal.timeout(1000) }).catch(() => null),
    ]);

    if (!tagsRes.ok) {
      return NextResponse.json({ online: false, model: null, warm: false });
    }

    const tagsData = await tagsRes.json();
    const hasLlama3 =
      Array.isArray(tagsData?.models) &&
      tagsData.models.some((m: any) => String(m.name || '').includes('llama3'));

    let isWarm = false;
    if (psRes && psRes.ok) {
      const psData = await psRes.json();
      isWarm = Array.isArray(psData?.models) && psData.models.length > 0;
    }

    // Background pre-warm Llama 3 with num_ctx=1024 & keep_alive=30m so first user message avoids cold load
    if (!isWarm && hasLlama3 && Date.now() - lastWarmPing > 30000) {
      lastWarmPing = Date.now();
      fetch(`${OLLAMA_URL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama3',
          prompt: '',
          keep_alive: '30m',
          options: { num_ctx: 1024 },
        }),
      }).catch(() => {});
    }

    return NextResponse.json({
      online: true,
      model: hasLlama3 ? 'llama3' : tagsData?.models?.[0]?.name || 'ollama',
      warm: isWarm,
    });
  } catch {
    return NextResponse.json({ online: false, model: null, warm: false });
  }
}

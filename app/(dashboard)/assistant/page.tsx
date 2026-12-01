'use client';

import { useChat } from '@ai-sdk/react';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Send,
  User,
  Bot,
  AlertTriangle,
  Paperclip,
  X,
  FileText,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Activity,
  HeartPulse,
  Droplets,
  Scale,
  Thermometer,
  Wind,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  RefreshCw,
  Zap,
  Clock,
  Plus,
} from 'lucide-react';
import { useEffect, useRef, useState, useCallback } from 'react';
import { extractSpeakableClauses, normalizeForSpeech } from '@/lib/tts-utils';

export default function AssistantPage() {
  const { messages, setMessages, sendMessage, status, error } = useChat();
  const [localInput, setLocalInput] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [modelMode, setModelMode] = useState<'fast' | 'balanced'>('fast');
  const [hasFastModel, setHasFastModel] = useState<boolean>(false);
  const [addedReminders, setAddedReminders] = useState<Record<string, boolean>>({});
  const historyLoadedRef = useRef(false);
  
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speechLang, setSpeechLang] = useState<'en-IN' | 'hi-IN' | 'en-US'>('en-IN');
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const spokenCountRef = useRef<number>(0);
  const spokenMsgIdRef = useRef<string | null>(null);
  const voiceTranscriptRef = useRef<string>('');
  const pendingVoiceSubmitRef = useRef<boolean>(false);

  // Lookahead progressive Audio element queue & barge-in controller
  const audioQueueRef = useRef<Array<{ text: string; audio: HTMLAudioElement }>>([]);
  const isPlayingQueueRef = useRef<boolean>(false);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stopAllSpeech = useCallback(() => {
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    for (const item of audioQueueRef.current) {
      item.audio.pause();
      item.audio.removeAttribute('src');
      item.audio.load();
    }
    audioQueueRef.current = [];
    isPlayingQueueRef.current = false;
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current.removeAttribute('src');
      currentAudioRef.current.load();
      currentAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, [stopAllSpeech]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const getBestBrowserVoice = (voices: SpeechSynthesisVoice[], text: string) => {
    const isHindi = /[\u0900-\u097F]/.test(text);
    if (isHindi) {
      return (
        voices.find((v) => v.name.includes('Lekha') || v.lang === 'hi-IN' || v.lang === 'hi_IN') ||
        voices.find((v) => v.lang.toLowerCase().includes('hi'))
      );
    }
    return (
      voices.find((v) => v.name.includes('Rishi') || v.lang === 'en-IN' || v.lang === 'en_IN') ||
      voices.find((v) => v.lang.startsWith('en'))
    );
  };

  const speakWithBrowserFallback = useCallback((clauseText: string) => {
    if (!synthRef.current) return Promise.resolve();
    return new Promise<void>((resolve) => {
      const spoken = normalizeForSpeech(clauseText);
      if (!spoken) return resolve();
      const utt = new SpeechSynthesisUtterance(spoken);
      utt.rate = 1.05;
      const best = getBestBrowserVoice(synthRef.current!.getVoices(), spoken);
      if (best) utt.voice = best;
      utt.onend = () => resolve();
      utt.onerror = () => resolve();
      synthRef.current!.speak(utt);
    });
  }, []);

  const drainAudioQueue = useCallback(async () => {
    if (isPlayingQueueRef.current) return;
    isPlayingQueueRef.current = true;

    while (audioQueueRef.current.length > 0) {
      const item = audioQueueRef.current.shift()!;
      const { audio, text } = item;
      currentAudioRef.current = audio;

      await new Promise<void>((resolve) => {
        let settled = false;
        const finish = (useFallback = false) => {
          if (settled) return;
          settled = true;
          if (currentAudioRef.current === audio) {
            currentAudioRef.current = null;
          }
          if (useFallback && !ttsAbortRef.current?.signal.aborted) {
            speakWithBrowserFallback(text).then(resolve);
          } else {
            resolve();
          }
        };
        audio.onended = () => finish(false);
        audio.onerror = () => finish(true);
        audio.play().catch(() => finish(true));
      });
    }

    isPlayingQueueRef.current = false;
  }, [speakWithBrowserFallback]);

  const enqueueClauseTTS = useCallback(
    (clauseText: string) => {
      const normalized = normalizeForSpeech(clauseText);
      if (!normalized) return;

      if (!ttsAbortRef.current || ttsAbortRef.current.signal.aborted) {
        ttsAbortRef.current = new AbortController();
      }

      // Progressive <audio> streaming from GET /api/tts starts playback as soon as first MP3 chunks arrive
      const audio = new Audio(`/api/tts?text=${encodeURIComponent(normalized)}`);
      audio.preload = 'auto';
      audioQueueRef.current.push({ text: normalized, audio });
      void drainAudioQueue();
    },
    [drainAudioQueue]
  );

  // Web Speech Initialization (STT + Fallback TTS)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      synthRef.current = window.speechSynthesis;
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = speechLang;

        recognitionRef.current.onstart = () => {
          voiceTranscriptRef.current = '';
          pendingVoiceSubmitRef.current = false;
          setIsListening(true);
        };
        recognitionRef.current.onerror = (event: any) => {
          console.error('Speech error:', event.error);
          if (event.error === 'not-allowed') {
            alert('Microphone access is still blocked by your browser or OS.');
          } else if (event.error === 'network') {
            alert('Speech recognition failed. Try using Chrome or Safari.');
          }
          pendingVoiceSubmitRef.current = false;
          setIsListening(false);
        };
        recognitionRef.current.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current.onresult = (event: any) => {
          let transcript = '';
          for (let i = 0; i < event.results.length; ++i) {
            transcript += event.results[i][0].transcript;
          }
          voiceTranscriptRef.current = transcript;
          pendingVoiceSubmitRef.current = Boolean(transcript.trim());
          setLocalInput(transcript);
        };
      }
    }
  }, [speechLang]);

  const isLoading = status === 'streaming' || status === 'submitted';

  const submitMessage = useCallback(
    (text: string) => {
      if ((!text.trim() && !attachment) || isLoading) return;

      // Clear pending voice auto-submit immediately to prevent duplicate submissions
      pendingVoiceSubmitRef.current = false;
      voiceTranscriptRef.current = '';
      stopAllSpeech();

      const messageOpts: any = { text: text || ' ' };
      if (attachment) {
        messageOpts.files = [attachment];
      }

      sendMessage(messageOpts, { body: { modelMode } });
      setLocalInput('');
      setAttachment(null);
      spokenCountRef.current = 0;
      spokenMsgIdRef.current = null;
    },
    [attachment, isLoading, modelMode, sendMessage, stopAllSpeech]
  );

  // Single-shot auto-submit when voice capture finishes cleanly
  useEffect(() => {
    if (!isListening && pendingVoiceSubmitRef.current && voiceTranscriptRef.current.trim() && !isLoading) {
      const captured = voiceTranscriptRef.current.trim();
      submitMessage(captured);
    }
  }, [isListening, isLoading, submitMessage]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAttachment(e.target.files[0]);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMessage(localInput);
  };

  const getMessageText = (m: any) => {
    let content = m.content || m.text || '';
    if (!content && m.parts && Array.isArray(m.parts)) {
      content = m.parts.filter((p: any) => p.type === 'text').map((p: any) => p.text).join('');
    }
    return content;
  };

  // Load model availability + saved conversation history cleanly on mount
  useEffect(() => {
    fetch('/api/ollama-status')
      .then((r) => r.json())
      .then((d) => {
        setHasFastModel(Boolean(d?.hasFastModel));
      })
      .catch(() => {});

    if (!historyLoadedRef.current) {
      historyLoadedRef.current = true;
      fetch('/api/conversations')
        .then((r) => r.json())
        .then((d) => {
          if (d?.success && Array.isArray(d.messages) && d.messages.length > 0) {
            setMessages((prev) => {
              if (prev.length > 0) return prev;
              return d.messages.map((m: any) => ({
                id: m.id,
                role: m.role,
                parts: [{ type: 'text', text: m.content }],
              }));
            });
          }
        })
        .catch(() => {});
    }
  }, [setMessages]);

  // Persist conversation turns when assistant finishes replying
  useEffect(() => {
    if (status === 'ready' && messages.length > 0) {
      const payload = messages.map((m: any) => ({
        id: m.id,
        role: m.role,
        content: getMessageText(m),
      }));
      fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: payload }),
      }).catch(() => {});
    }
  }, [status, messages]);

  const handleNewChat = async () => {
    stopAllSpeech();
    setMessages([]);
    spokenCountRef.current = 0;
    spokenMsgIdRef.current = null;
    await fetch('/api/conversations', { method: 'DELETE' }).catch(() => {});
  };

  const handleQuickAddReminder = async (medName: string, dosage?: string) => {
    try {
      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medicineName: medName,
          dosage: dosage || 'As directed',
          timeSlots: ['09:00', '21:00'],
          instructions: 'Added via 1-click from AI consultation',
        }),
      });
      if (res.ok) {
        setAddedReminders((prev) => ({ ...prev, [medName]: true }));
      }
    } catch {
      // ignore
    }
  };

  // Streaming Clause-by-Clause Bilingual TTS Effect
  useEffect(() => {
    if (!voiceEnabled) return;

    const lastMsg = messages[messages.length - 1];
    if (lastMsg?.role === 'assistant') {
      if (spokenMsgIdRef.current !== lastMsg.id) {
        spokenMsgIdRef.current = lastMsg.id;
        spokenCountRef.current = 0;
      }

      const rawText = getMessageText(lastMsg);
      const cleanForSpeech = rawText
        .replace(/\[VITALS_SYNCED:\s*[\s\S]*$/gi, '')
        .replace(/\[CATEGORY:\s*(.*?)\]/gi, '')
        .replace(/\[SYSTEM NOTICE:[\s\S]*?\]/gi, '');

      const { clauses, consumedLength } = extractSpeakableClauses(cleanForSpeech);

      while (spokenCountRef.current < clauses.length) {
        enqueueClauseTTS(clauses[spokenCountRef.current]);
        spokenCountRef.current++;
      }

      if (!isLoading) {
        const leftover = cleanForSpeech.substring(consumedLength).trim();
        if (leftover && !/^\d+\.$/.test(leftover) && spokenCountRef.current === clauses.length) {
          enqueueClauseTTS(leftover);
          spokenCountRef.current++;
        }
      }
    }
  }, [messages, isLoading, voiceEnabled, enqueueClauseTTS]);

  const renderMessageContent = (m: any) => {
    const content = getMessageText(m);
    if (!content || typeof content !== 'string') return null;
    
    let cleanContent = content;
    let category: string | null = null;

    const categoryMatches = [...cleanContent.matchAll(/\[CATEGORY:\s*(.*?)\]/gi)];
    if (categoryMatches.length > 0) {
      category = categoryMatches[categoryMatches.length - 1][1]?.trim() || null;
      cleanContent = cleanContent.replace(/\[CATEGORY:\s*(.*?)\]/gi, '').trim();
    }

    let vitalsData: any = null;
    const tagPrefix = '[VITALS_SYNCED:';
    let searchIdx = cleanContent.indexOf(tagPrefix);
    while (searchIdx !== -1) {
      const braceStart = cleanContent.indexOf('{', searchIdx + tagPrefix.length);
      if (braceStart === -1) break;
      let depth = 0;
      let inStr = false;
      let escaped = false;
      let braceEnd = -1;
      for (let i = braceStart; i < cleanContent.length; i++) {
        const ch = cleanContent[i];
        if (escaped) {
          escaped = false;
          continue;
        }
        if (ch === '\\' && inStr) {
          escaped = true;
          continue;
        }
        if (ch === '"') {
          inStr = !inStr;
          continue;
        }
        if (!inStr) {
          if (ch === '{') depth++;
          else if (ch === '}') {
            depth--;
            if (depth === 0) {
              braceEnd = i;
              break;
            }
          }
        }
      }
      if (braceEnd === -1) break;
      const closeBracket = cleanContent.indexOf(']', braceEnd);
      const blockEnd = closeBracket !== -1 ? closeBracket + 1 : braceEnd + 1;
      const jsonStr = cleanContent.slice(braceStart, braceEnd + 1);
      try {
        vitalsData = JSON.parse(jsonStr);
      } catch (e) {
        console.error('Failed to parse vitals data:', e);
      }
      cleanContent = (cleanContent.slice(0, searchIdx) + cleanContent.slice(blockEnd)).trim();
      searchIdx = cleanContent.indexOf(tagPrefix);
    }

    // Hide incomplete streaming [VITALS_SYNCED: ... tag or accidental echoed system tags
    cleanContent = cleanContent
      .replace(/\[VITALS_SYNCED:[\s\S]*$/gi, '')
      .replace(/\[SYSTEM NOTICE:[\s\S]*?\]/gi, '')
      .replace(/\[LANGUAGE DIRECTIVE:[\s\S]*?\]/gi, '')
      .trim();

    const attachments = m.experimental_attachments || [];

    const renderInlineFormatted = (line: string) => {
      const tokens = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
      return tokens.map((tok, i) => {
        if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
          return <strong key={i} className="font-semibold text-slate-900">{tok.slice(2, -2)}</strong>;
        }
        if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
          return <em key={i} className="italic text-slate-600">{tok.slice(1, -1)}</em>;
        }
        return <span key={i}>{tok}</span>;
      });
    };

    const renderFormattedText = (text: string) => {
      if (m.role === 'user') {
        return <p className="text-sm whitespace-pre-wrap leading-relaxed">{text}</p>;
      }
      const lines = text.split('\n');
      return (
        <div className="space-y-2 text-sm leading-relaxed text-slate-800">
          {lines.map((rawLine, idx) => {
            const line = rawLine.trim();
            if (!line) return <div key={idx} className="h-1" />;
            if (line.startsWith('### ')) {
              return (
                <h4 key={idx} className="text-sm font-bold text-slate-900 pt-1">
                  {renderInlineFormatted(line.slice(4))}
                </h4>
              );
            }
            if (line.startsWith('## ')) {
              return (
                <h3 key={idx} className="text-base font-bold text-slate-900 pt-1">
                  {renderInlineFormatted(line.slice(3))}
                </h3>
              );
            }
            if (/^[-•*]\s+/.test(line)) {
              return (
                <div key={idx} className="flex items-start gap-2 pl-1">
                  <span className="text-blue-600 font-bold mt-0.5">•</span>
                  <div className="flex-1 min-w-0 break-words">{renderInlineFormatted(line.replace(/^[-•*]\s+/, ''))}</div>
                </div>
              );
            }
            if (/^\d+\.\s+/.test(line)) {
              const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
              return (
                <div key={idx} className="flex items-start gap-2 pl-1">
                  <span className="text-blue-600 font-semibold shrink-0">{numMatch?.[1]}</span>
                  <div className="flex-1">{renderInlineFormatted(numMatch?.[2] || line)}</div>
                </div>
              );
            }
            return <p key={idx}>{renderInlineFormatted(line)}</p>;
          })}
        </div>
      );
    };
    
    return (
      <div className="flex flex-col gap-2">
        {attachments.map((att: any, i: number) => (
           <div key={i} className="flex items-center gap-2 bg-slate-50 text-blue-700 px-3 py-2 rounded-xl w-fit border border-blue-200 mb-1">
             <FileText className="h-4 w-4 text-blue-600" />
             <span className="text-xs font-semibold">{att.name || "Attached File"}</span>
           </div>
        ))}
        {renderFormattedText(cleanContent)}
        
        {/* Interactive Auto-Synced Vitals Widget */}
        {vitalsData && (
          <div className="mt-3 p-4 rounded-2xl bg-white border border-blue-200 shadow-sm text-slate-900">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                  <Activity className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-900 tracking-tight">
                  Health Record Automatically Synced
                </span>
              </div>
              <Link
                href="/health"
                className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
              >
                View in Health Tracker →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {vitalsData.bp && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block">Blood Pressure</span>
                  <strong className="text-slate-900 text-sm font-bold">{vitalsData.bp}</strong>
                </div>
              )}
              {vitalsData.pulse && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block">Pulse</span>
                  <strong className="text-slate-900 text-sm font-bold">{vitalsData.pulse}</strong>
                </div>
              )}
              {vitalsData.glucose && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block">Blood Glucose</span>
                  <strong className="text-slate-900 text-sm font-bold">{vitalsData.glucose}</strong>
                </div>
              )}
              {vitalsData.temp && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block">Temperature</span>
                  <strong className="text-slate-900 text-sm font-bold">{vitalsData.temp}</strong>
                </div>
              )}
              {vitalsData.weight && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block">Weight</span>
                  <strong className="text-slate-900 text-sm font-bold">{vitalsData.weight}</strong>
                </div>
              )}
              {vitalsData.spo2 && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block">Oxygen (SpO2)</span>
                  <strong className="text-slate-900 text-sm font-bold">{vitalsData.spo2}</strong>
                </div>
              )}
              {vitalsData.symptoms && vitalsData.symptoms.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 col-span-2 sm:col-span-3">
                  <span className="text-[10px] text-slate-500 block">Symptoms Logged (User Reported)</span>
                  <strong className="text-slate-900 text-xs sm:text-sm font-bold">
                    {vitalsData.symptoms.join(', ')}
                    {vitalsData.duration ? ` • ${vitalsData.duration}` : ''}
                    {vitalsData.frequency ? ` • ${vitalsData.frequency}` : ''}
                    {vitalsData.severity ? ` • ${vitalsData.severity}` : ''}
                  </strong>
                </div>
              )}
              {vitalsData.medications && vitalsData.medications.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 col-span-2 sm:col-span-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] text-slate-500 block">Medications Reported</span>
                    <Link href="/reminders" className="text-[10px] font-semibold text-blue-600 hover:underline">
                      View Reminders →
                    </Link>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(vitalsData.medicationDetails && vitalsData.medicationDetails.length > 0
                      ? vitalsData.medicationDetails
                      : vitalsData.medications.map((name: string) => ({ name, dosage: undefined }))
                    ).map((md: any, idx: number) => {
                      const isAdded = addedReminders[md.name];
                      return (
                        <div key={idx} className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1">
                          <strong className="text-slate-900 text-xs font-bold">
                            {md.dosage ? `${md.name} (${md.dosage})` : md.name}
                          </strong>
                          <button
                            type="button"
                            onClick={() => handleQuickAddReminder(md.name, md.dosage)}
                            disabled={isAdded}
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                              isAdded
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                            }`}
                          >
                            {isAdded ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Added</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3 h-3" />
                                <span>Remind</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {vitalsData.allergies && vitalsData.allergies.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 col-span-2 sm:col-span-3">
                  <span className="text-[10px] text-slate-500 block">Allergies</span>
                  <strong className="text-slate-900 text-xs sm:text-sm font-bold">
                    {vitalsData.allergies.join(', ')}
                  </strong>
                </div>
              )}
              {vitalsData.medicalConditions && vitalsData.medicalConditions.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 col-span-2 sm:col-span-3">
                  <span className="text-[10px] text-slate-500 block">Medical Conditions</span>
                  <strong className="text-slate-900 text-xs sm:text-sm font-bold">
                    {vitalsData.medicalConditions.join(', ')}
                  </strong>
                </div>
              )}
            </div>

            {vitalsData.flags && vitalsData.flags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2.5 border-t border-slate-200">
                <span className="text-[10px] text-slate-500">Clinical Flags:</span>
                {vitalsData.flags.map((f: string, idx: number) => (
                  <span
                    key={idx}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200"
                  >
                    {f}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {category && !/general\/unknown/i.test(category) && (
          <div className="inline-block mt-2">
            <span className="bg-blue-50 text-blue-700 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-blue-200">
              Disease Category: {category}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-9.5rem)] max-w-4xl mx-auto">
      {/* Top Navigation & Status Bar */}
      <div className="shrink-0 pb-3 mb-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-50 transition-all shadow-sm group whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-blue-600 group-hover:-translate-x-1 transition-transform shrink-0" />
            <span>Back to Dashboard</span>
          </Link>

          <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200 whitespace-nowrap">
            <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-200 shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900 text-sm">Medora AI Assistant</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setModelMode((prev) => (prev === 'fast' ? 'balanced' : 'fast'))}
            title={
              hasFastModel
                ? 'Switch between Fast (Llama 3.2 3B) and Balanced (Llama 3 8B)'
                : 'Fast mode active (uses Llama 3.2 3B when installed, falls back cleanly to Llama 3)'
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              modelMode === 'fast'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span>{modelMode === 'fast' ? (hasFastModel ? 'Fast (3B)' : 'Fast Mode') : 'Balanced (8B)'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !voiceEnabled;
              setVoiceEnabled(next);
              if (!next) stopAllSpeech();
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              voiceEnabled
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5 text-blue-600 shrink-0" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
            <span>{voiceEnabled ? 'Voice Active' : 'Voice Muted'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setSpeechLang((prev) => (prev === 'en-IN' ? 'hi-IN' : prev === 'hi-IN' ? 'en-US' : 'en-IN'))
            }
            title="Switch Voice Recognition Language (Hinglish / Hindi / English)"
            className="text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {speechLang === 'en-IN'
              ? 'Mic: Hinglish • English'
              : speechLang === 'hi-IN'
              ? 'Mic: Hindi (हिन्दी)'
              : 'Mic: English (US)'}
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleNewChat}
              title="Start a fresh conversation"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              <span>New Chat</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-1 sm:px-2 space-y-5 pr-2" ref={scrollRef}>
        <div className="max-w-3xl mx-auto py-2 space-y-6">
          {/* Medical Safety Disclaimer */}
          <div className="p-4 rounded-2xl flex items-start gap-3 bg-amber-50 border border-amber-200 shadow-sm text-slate-800 text-xs sm:text-sm">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
            <p className="leading-relaxed">
              <strong className="font-semibold text-amber-900">Medical Safety Notice:</strong> Medora provides health
              insights and automatic health tracking. It cannot provide a definitive medical diagnosis. For life-threatening
              emergencies (e.g. chest pain, severe shortness of breath), call <strong className="text-red-600">112</strong> immediately.
            </p>
          </div>

          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center mt-6 text-center space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-sm">
                <Bot className="h-8 w-8" />
              </div>
              <div className="max-w-md">
                <h2 className="font-extrabold text-2xl text-slate-900 tracking-tight">How can I assist your health today?</h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed font-normal">
                  Speak or type naturally in Hindi, Hinglish, or English. Medora automatically extracts your symptoms,
                  analyzes vitals, and logs records seamlessly into your Health Tracker.
                </p>
              </div>

              {/* Conversational Vitals Logging Quick Chips */}
              <div className="w-full max-w-2xl pt-2">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 text-left flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  Try Speaking or Asking:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  {[
                    { label: 'Blood Pressure & Headache', text: 'Mera BP aaj 140/95 tha aur kal raat se bohot tez sar dard ho raha hai' },
                    { label: 'Fasting Sugar & Pulse', text: 'Today my fasting sugar was 110 mg/dL and pulse is 76 bpm' },
                    { label: 'Fever & Fatigue Monitoring', text: '3 din se bukhar 101.5 F hai aur thakan lag rahi hai, paracetamol liya' },
                    { label: 'Post-Meal Sugar & Weight', text: 'Khane ke baad sugar 160 mg/dL aayi aur weight 74 kg hai' },
                  ].map((chip, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLocalInput(chip.text)}
                      className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-blue-400 hover:bg-slate-50 transition-all text-xs group text-left shadow-sm cursor-pointer"
                    >
                      <span className="font-bold text-blue-600 block mb-1 group-hover:text-blue-700">
                        {chip.label}
                      </span>
                      <span className="text-slate-600 line-clamp-1 italic text-[11px]">
                        &quot;{chip.text}&quot;
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-6">
            {messages.map((m) => (
              <div key={m.id} className="flex gap-3.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  m.role === 'user'
                    ? 'bg-slate-100 text-slate-700 border border-slate-200'
                    : 'bg-blue-600 text-white shadow-sm'
                }`}>
                  {m.role === 'user' ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
                </div>
                <div className="flex-1 pt-0.5 min-w-0">
                  <div className="font-semibold text-xs mb-1.5 text-slate-500 uppercase tracking-wider">
                    {m.role === 'user' ? 'You' : 'Medora AI'}
                  </div>
                  <div
                    className={`p-4 rounded-2xl shadow-sm text-sm leading-relaxed break-words overflow-hidden ${
                      m.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-900'
                    }`}
                  >
                    {renderMessageContent(m)}
                  </div>
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex gap-3.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-blue-600 text-white shadow-sm">
                  <Bot className="h-5 w-5" />
                </div>
                <div className="flex-1 pt-2 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-blue-600 rounded-full animate-bounce"></span>
                  <span className="w-2.5 h-2.5 bg-blue-600 rounded-full animate-bounce delay-75"></span>
                  <span className="w-2.5 h-2.5 bg-blue-600 rounded-full animate-bounce delay-150"></span>
                </div>
              </div>
            )}
            
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-sm">
                An error occurred connecting to the AI model. Please try again.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Input Area Cleanly Anchored at Bottom of Flex Column */}
      <div className="shrink-0 pt-3 pb-2">
        <div className="max-w-3xl mx-auto flex flex-col gap-2">
          {isListening && (
            <div className="flex items-center gap-2 text-red-600 text-xs font-semibold animate-pulse ml-2 mb-1">
              <Mic className="h-4 w-4" /> Listening to your speech... Speak naturally
            </div>
          )}
          {attachment && (
            <div className="flex items-center gap-2 bg-white border border-slate-200 text-slate-800 px-3 py-1.5 rounded-xl w-fit text-xs shadow-sm">
              <FileText className="h-4 w-4 text-blue-600" />
              <span className="truncate max-w-[200px]">{attachment.name}</span>
              <button 
                type="button" 
                onClick={() => setAttachment(null)}
                className="ml-1 p-0.5 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-full cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          <form 
            onSubmit={onSubmit} 
            className="relative flex items-end w-full rounded-2xl border border-slate-300 bg-white shadow-sm focus-within:border-blue-600 focus-within:ring-1 focus-within:ring-blue-600"
          >
            <input 
              type="file"
              ref={fileInputRef}
              className="hidden"
              onChange={handleFileChange}
              accept=".pdf,.png,.jpg,.jpeg"
            />
            
            <button 
              type="button" 
              className="p-3 text-slate-400 hover:text-slate-900 transition-colors self-end mb-1 ml-1"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading || isListening}
              title="Attach Document"
            >
              <Paperclip className="h-5 w-5" />
            </button>

            <button 
              type="button" 
              onClick={() => {
                const next = !voiceEnabled;
                setVoiceEnabled(next);
                if (!next) stopAllSpeech();
              }}
              className="p-3 text-slate-400 hover:text-slate-700 transition-colors self-end mb-1 cursor-pointer"
              title={voiceEnabled ? "Mute Voice Output" : "Enable Voice Output"}
            >
              {voiceEnabled ? <Volume2 className="h-5 w-5 text-blue-600" /> : <VolumeX className="h-5 w-5 text-slate-400" />}
            </button>

            <button 
              type="button"
              onClick={() => {
                if (isListening) recognitionRef.current?.stop();
                else {
                  stopAllSpeech();
                  recognitionRef.current?.start();
                }
              }}
              className={`p-3 transition-colors self-end mb-1 rounded-xl cursor-pointer ${
                isListening
                  ? 'bg-red-600 text-white animate-pulse shadow-sm'
                  : 'text-slate-400 hover:text-blue-600'
              }`}
              disabled={isLoading}
              title={isListening ? "Stop listening" : "Speak to Medora"}
            >
              {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
            
            <textarea
              value={localInput}
              onChange={(e) => setLocalInput(e.target.value)}
              placeholder={isListening ? "Listening... Speak now" : "Speak or message Medora in Hindi, English, or Hinglish..."}
              className="flex-1 max-h-48 min-h-[52px] w-full resize-none bg-transparent py-3.5 px-3 text-sm focus:outline-none text-slate-900 placeholder:text-slate-400 font-normal"
              rows={1}
              disabled={isLoading}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  onSubmit(e as any);
                }
              }}
            />
            
            <div className="p-2 self-end">
              <button 
                type="submit" 
                disabled={isLoading || (!localInput.trim() && !attachment)} 
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-all disabled:opacity-30 disabled:hover:opacity-30 shadow-sm cursor-pointer"
                title="Send Message"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
          <div className="text-center text-xs text-slate-500 mt-1">
            Medora is an AI assistant. Always consult a certified medical professional for diagnosis and treatment.
          </div>
        </div>
      </div>
    </div>
  );
}

import { createUIMessageStream, createUIMessageStreamResponse } from 'ai';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import HealthRecord from '@/models/HealthRecord';
import PatientProfile from '@/models/PatientProfile';
import { logAudit } from '@/lib/audit';
import { extractVitalsFromConversation, ExtractedVitalsResult } from '@/lib/vitals-extractor';
import { generateClinicalResponse, detectLanguage } from '@/lib/clinical-engine';
import mongoose from 'mongoose';

const OLLAMA_URL = 'http://127.0.0.1:11434';
const FAST_MODEL = 'llama3.2:3b';
const BALANCED_MODEL = 'llama3';
const CONSISTENT_NUM_CTX = 1024; // Benchmarked: 1.4-2.0s warm TTFT on i7-8750H with zero reloads

let cachedTags: { models: string[]; ts: number } = { models: [], ts: 0 };

async function resolveOllamaModel(mode: 'fast' | 'balanced'): Promise<string> {
  try {
    if (Date.now() - cachedTags.ts > 20000 || cachedTags.models.length === 0) {
      const res = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(400) });
      if (res.ok) {
        const data = await res.json();
        cachedTags = {
          models: Array.isArray(data?.models) ? data.models.map((m: any) => String(m.name || '')) : [],
          ts: Date.now(),
        };
      }
    }
    const list = cachedTags.models;
    const hasFast = list.some((m) => m.startsWith(FAST_MODEL));
    const hasBalanced = list.some((m) => m === BALANCED_MODEL || m.startsWith(`${BALANCED_MODEL}:`));
    if (mode === 'fast' && hasFast) return FAST_MODEL;
    if (hasBalanced) return BALANCED_MODEL;
    if (hasFast) return FAST_MODEL;
    return list[0] || BALANCED_MODEL;
  } catch {
    return BALANCED_MODEL;
  }
}

type ChatIntent = 'greeting' | 'thanks_ack' | 'ambiguous' | 'follow_up' | 'medical';

function classifyIntent(
  text: string,
  extraction: ExtractedVitalsResult,
  historyCount: number
): ChatIntent {
  const cleaned = text.toLowerCase().replace(/[.,!?🙏👍👋😊❤️\s]+/g, ' ').trim();
  if (!extraction.hasVitals && /^(hi|hii|hello|hey|namaste|namaskar|good morning|good afternoon|good evening|salaam|salam)$/i.test(cleaned)) {
    return 'greeting';
  }
  if (!extraction.hasVitals && /^(ok|okay|k|kk|thanks|thank you|thank u|thx|ty|ok thanks|okay thanks|ok thank you|got it|alright|theek hai|thik hai|accha|achha|shukriya|dhanyawad|bye|goodbye|good night|take care)$/i.test(cleaned)) {
    return 'thanks_ack';
  }
  if (extraction.ambiguousPrompts && extraction.ambiguousPrompts.length > 0 && !extraction.hasVitals) {
    return 'ambiguous';
  }
  if (!extraction.hasVitals && historyCount > 1 && text.split(/\s+/).length <= 14) {
    return 'follow_up';
  }
  return 'medical';
}

const STATIC_CLINICAL_SYSTEM_PROMPT = `You are Medora, an empathetic bilingual AI medical assistant (English, Hindi, Hinglish).
Rules:
- Reply in the exact language used by the user (English for English, natural Hinglish for Hinglish, Devanagari for Hindi). Never say "dear" or "Mere pyare".
- Be short, precise, and natural for voice (max 65 words, finish every sentence cleanly). Never repeat past advice or say "no doctor needed".
- Never claim to be a doctor, diagnose, prescribe dosages, or invent facts.
- For emergencies (chest pain, breathlessness, fainting), advise calling 112 immediately.
- For medical symptoms: briefly state understanding (acknowledge if context says details were logged), likely causes, safe practical steps, and when to consult a doctor. Ask a short follow-up if needed.
- Always end on a new line with [CATEGORY: {Cardio|Fever/Cold|Neurology|Gastrointestinal|Bones|Dermatology|Ears and Eyes|General/Unknown}].`;

async function persistExtractedHealthRecord(
  userId: string,
  extraction: ExtractedVitalsResult
): Promise<string | null> {
  if (!extraction.hasVitals) return null;
  try {
    await connectToDatabase();

    // Narrow 10-min dedup window only for enriching the same ongoing symptom episode without overwriting distinct vitals
    const tenMinsAgo = new Date(Date.now() - 10 * 60 * 1000);
    const symptoms = extraction.vitals.symptoms || [];
    const hasNewNumericVital = Boolean(
      extraction.vitals.bloodPressure?.systolic ||
      extraction.vitals.bloodGlucose?.value ||
      extraction.vitals.bodyTemperature?.value ||
      extraction.vitals.oxygenSaturation?.spo2 ||
      extraction.vitals.weight?.value
    );

    let savedRecord: any = null;

    if (symptoms.length > 0 && !hasNewNumericVital) {
      savedRecord = await HealthRecord.findOne({
        userId: new mongoose.Types.ObjectId(userId),
        recordedAt: { $gte: tenMinsAgo },
        symptoms: { $in: symptoms },
      }).sort({ recordedAt: -1 });
    }

    if (savedRecord) {
      // Update existing recent episode only with newly provided attributes
      savedRecord.symptoms = Array.from(new Set([...(savedRecord.symptoms || []), ...symptoms]));
      if (extraction.vitals.duration) savedRecord.duration = extraction.vitals.duration;
      if (extraction.vitals.frequency) savedRecord.frequency = extraction.vitals.frequency;
      if (extraction.vitals.severity) savedRecord.severity = extraction.vitals.severity;
      if (extraction.vitals.medicationsMentioned?.length) {
        savedRecord.medicationsMentioned = Array.from(
          new Set([...(savedRecord.medicationsMentioned || []), ...extraction.vitals.medicationsMentioned])
        );
      }
      if (extraction.vitals.medicationDetails?.length) {
        savedRecord.medicationDetails = extraction.vitals.medicationDetails;
      }
      if (extraction.vitals.allergies?.length) {
        savedRecord.allergies = Array.from(new Set([...(savedRecord.allergies || []), ...extraction.vitals.allergies]));
      }
      if (extraction.vitals.medicalConditions?.length) {
        savedRecord.medicalConditions = Array.from(
          new Set([...(savedRecord.medicalConditions || []), ...extraction.vitals.medicalConditions])
        );
      }
      if (extraction.vitals.medicalHistory?.length) {
        savedRecord.medicalHistory = Array.from(
          new Set([...(savedRecord.medicalHistory || []), ...extraction.vitals.medicalHistory])
        );
      }
      if (extraction.vitals.lifestyleFactors?.length) {
        savedRecord.lifestyleFactors = Array.from(
          new Set([...(savedRecord.lifestyleFactors || []), ...extraction.vitals.lifestyleFactors])
        );
      }
      await savedRecord.save();
    } else {
      savedRecord = await HealthRecord.create({
        userId: new mongoose.Types.ObjectId(userId),
        recordedAt: new Date(),
        recordType: extraction.vitals.recordType || 'symptom',
        bloodPressure: extraction.vitals.bloodPressure,
        bloodGlucose: extraction.vitals.bloodGlucose,
        bodyTemperature: extraction.vitals.bodyTemperature,
        weight: extraction.vitals.weight,
        oxygenSaturation: extraction.vitals.oxygenSaturation,
        symptoms,
        duration: extraction.vitals.duration || undefined,
        frequency: extraction.vitals.frequency || undefined,
        severity: extraction.vitals.severity ?? null,
        medicationsMentioned: extraction.vitals.medicationsMentioned || [],
        medicationDetails: extraction.vitals.medicationDetails || [],
        allergies: extraction.vitals.allergies || [],
        medicalConditions: extraction.vitals.medicalConditions || [],
        medicalHistory: extraction.vitals.medicalHistory || [],
        lifestyleFactors: extraction.vitals.lifestyleFactors || [],
        source: 'conversation',
        status: 'user_reported',
        isPatientConfirmed: false,
        isAbnormal: extraction.evaluation?.isAbnormal || false,
        abnormalFlags: extraction.evaluation?.abnormalFlags || [],
        notes: extraction.vitals.notes || 'Reported via conversation',
      });
    }

    await logAudit({
      userId,
      action: 'CREATE_VITAL',
      details: {
        source: 'conversation',
        recordType: savedRecord.recordType,
        recordId: savedRecord._id.toString(),
        abnormalFlags: extraction.evaluation?.abnormalFlags,
      },
    });

    return savedRecord._id.toString();
  } catch (err) {
    console.warn('Background health record persistence warning:', err);
    return null;
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const messages = body?.messages;
    const requestedMode: 'fast' | 'balanced' = body?.modelMode === 'balanced' ? 'balanced' : 'fast';

    const formattedMessages = (messages || []).map((m: any) => {
      let content = m.content || m.text || '';
      if (!content && m.parts && Array.isArray(m.parts)) {
        content = m.parts
          .filter((p: any) => p.type === 'text')
          .map((p: any) => p.text)
          .join('');
      }
      content = String(content)
        .replace(/\[VITALS_SYNCED:[^\n]*\]/gi, '')
        .replace(/\[CATEGORY:\s*.*?\]/gi, '')
        .replace(/\[SYSTEM NOTICE:[\s\S]*?\]/gi, '')
        .trim();
      return {
        role: m.role || 'user',
        content: content || ' ',
      };
    });

    const user = await getSessionUser();
    const lastUserMsg = [...formattedMessages].reverse().find((m) => m.role === 'user');
    const userText = lastUserMsg?.content || '';
    const extraction = extractVitalsFromConversation(userText);

    const intent = classifyIntent(userText, extraction, formattedMessages.length);
    const userLang = detectLanguage(userText);
    const hasDevanagari = /[\u0900-\u097F]/.test(userText);

    // Non-blocking DB persistence started immediately in parallel with LLM generation
    const savePromise: Promise<string | null> =
      user?.userId && extraction.hasVitals
        ? persistExtractedHealthRecord(user.userId, extraction)
        : Promise.resolve(null);

    // Fast bounded history + profile read ONLY for medical/follow-up turns (never slows greetings/thanks)
    let vitalsContext = '';
    let pastRecords: any[] = [];
    let patientProfile: any = null;
    if (user?.userId && (intent === 'medical' || intent === 'follow_up')) {
      try {
        await Promise.race([
          (async () => {
            await connectToDatabase();
            const [recs, prof] = await Promise.all([
              HealthRecord.find({ userId: new mongoose.Types.ObjectId(user.userId) })
                .sort({ recordedAt: -1 })
                .limit(3)
                .lean(),
              PatientProfile.findOne({ userId: new mongoose.Types.ObjectId(user.userId) }).lean(),
            ]);
            pastRecords = recs || [];
            patientProfile = prof;
          })(),
          new Promise((resolve) => setTimeout(resolve, 350)),
        ]);

        if (patientProfile) {
          const pParts: string[] = [];
          if (patientProfile.allergies?.length) pParts.push(`Allergies=${patientProfile.allergies.join(', ')}`);
          if (patientProfile.chronicConditions?.length) pParts.push(`Conditions=${patientProfile.chronicConditions.join(', ')}`);
          if (pParts.length > 0) vitalsContext += `\nPatient Profile: ${pParts.join('; ')}`;
        }

        if (pastRecords.length > 0) {
          const hist = pastRecords
            .map((r) => {
              const items: string[] = [];
              if (r.bloodPressure?.systolic) items.push(`BP ${r.bloodPressure.systolic}/${r.bloodPressure.diastolic}`);
              if (r.bloodGlucose?.value) items.push(`Sugar ${r.bloodGlucose.value}`);
              if (r.bodyTemperature?.value) items.push(`Temp ${r.bodyTemperature.value}°${r.bodyTemperature.unit}`);
              if (r.symptoms?.length) items.push(r.symptoms.join('/'));
              return items.length ? `${new Date(r.recordedAt).toLocaleDateString()}: ${items.join(', ')}` : null;
            })
            .filter(Boolean)
            .slice(0, 3);
          if (hist.length > 0) {
            vitalsContext += `\nRecent history: ${hist.join(' | ')}`;
          }
        }
      } catch {
        // Non-blocking
      }
    }

    if (extraction.hasVitals) {
      const items = [
        extraction.vitals.symptoms?.length ? `Symptoms=${extraction.vitals.symptoms.join(', ')}` : null,
        extraction.vitals.duration ? `Duration=${extraction.vitals.duration}` : null,
        extraction.vitals.frequency ? `Frequency=${extraction.vitals.frequency}` : null,
        extraction.vitals.severity ? `Severity=${extraction.vitals.severity}` : null,
        extraction.vitals.bloodPressure?.systolic
          ? `BP=${extraction.vitals.bloodPressure.systolic}/${extraction.vitals.bloodPressure.diastolic}`
          : null,
        extraction.vitals.bloodGlucose?.value ? `Glucose=${extraction.vitals.bloodGlucose.value}` : null,
        extraction.vitals.bodyTemperature?.value
          ? `Temp=${extraction.vitals.bodyTemperature.value}°${extraction.vitals.bodyTemperature.unit}`
          : null,
        extraction.vitals.medicationsMentioned?.length
          ? `MedsTaken=${extraction.vitals.medicationsMentioned.join(', ')}`
          : null,
        extraction.vitals.allergies?.length ? `Allergies=${extraction.vitals.allergies.join(', ')}` : null,
      ]
        .filter(Boolean)
        .join(', ');
      vitalsContext += `\nAlready saved from user message (acknowledge briefly without printing raw metadata): ${items}.`;
    }

    const ambiguousNote = extraction.ambiguousPrompts?.join(' ') || '';

    // Instant sub-50ms conversational fast-path for pure greetings and acknowledgements/thanks
    if (intent === 'greeting' || intent === 'thanks_ack') {
      const quickReply =
        intent === 'greeting'
          ? hasDevanagari
            ? 'नमस्ते! मैं मेडोरा हूँ। आज मैं आपके स्वास्थ्य में किस प्रकार मदद कर सकता हूँ?\n\n[CATEGORY: General/Unknown]'
            : userLang === 'hindi'
            ? 'Namaste! Main Medora hoon. Aaj main aapki health me kaise madad kar sakta hoon?\n\n[CATEGORY: General/Unknown]'
            : 'Hey! How can I help you today?\n\n[CATEGORY: General/Unknown]'
          : hasDevanagari
          ? 'आपका स्वागत है! अपना ध्यान रखें, और जरूरत हो तो कभी भी पूछें।\n\n[CATEGORY: General/Unknown]'
          : userLang === 'hindi'
          ? 'Theek hai, aapka swagat hai! Apna dhyan rakhein, zaroorat ho toh kabhi bhi poochein.\n\n[CATEGORY: General/Unknown]'
          : "You're welcome! Take care, and let me know if anything else comes up.\n\n[CATEGORY: General/Unknown]";

      const stream = createUIMessageStream({
        execute({ writer }) {
          writer.write({ type: 'text-start', id: 'fast-conv' });
          writer.write({ type: 'text-delta', delta: quickReply, id: 'fast-conv' });
          writer.write({ type: 'text-end', id: 'fast-conv' });
        },
      });
      return createUIMessageStreamResponse({ stream });
    }

    // Keep system prompt 100% static so Ollama reuses its KV cache across turns; append per-turn context to final user msg
    const trimmedHistory = formattedMessages.slice(-3).map((m: { role: string; content: string }) => ({
      role: m.role,
      content: m.content.length > 160 ? `${m.content.slice(0, 160)}...` : m.content,
    }));

    if (trimmedHistory.length > 0) {
      const lastIdx = trimmedHistory.length - 1;
      const langHint = hasDevanagari
        ? 'Reply in Hindi.'
        : userLang === 'hindi'
        ? 'Reply in natural Hinglish (Roman Hindi).'
        : 'Reply in English.';
      const noteParts = [
        langHint,
        ambiguousNote ? `Ask clarification: ${ambiguousNote}` : null,
        vitalsContext ? vitalsContext.trim() : null,
      ].filter(Boolean);
      trimmedHistory[lastIdx] = {
        ...trimmedHistory[lastIdx],
        content: `${trimmedHistory[lastIdx].content}\n(${noteParts.join(' ')})`,
      };
    }

    // Adaptive token budget with generous ceiling above the 65-word prompt limit so sentences never chop mid-word
    const numPredict = intent === 'ambiguous' ? 95 : intent === 'follow_up' ? 140 : 185;

    // Resolve selected Ollama model (Fast 3B or Balanced 8B with automatic fallback)
    const activeModel = await resolveOllamaModel(requestedMode);

    // Stream directly from Ollama /api/chat NDJSON for lowest possible TTFT
    let ollamaResp: Response | null = null;
    try {
      const controller = new AbortController();
      const connectTimer = setTimeout(() => controller.abort(), 30000);
      if (req.signal) {
        req.signal.addEventListener('abort', () => controller.abort(), { once: true });
      }
      ollamaResp = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: activeModel,
          keep_alive: '30m',
          stream: true,
          messages: [{ role: 'system', content: STATIC_CLINICAL_SYSTEM_PROMPT }, ...trimmedHistory],
          options: {
            temperature: 0.7,
            top_p: 0.9,
            repeat_penalty: 1.15,
            num_ctx: CONSISTENT_NUM_CTX,
            num_predict: numPredict,
          },
        }),
      });
      clearTimeout(connectTimer);
    } catch (connErr) {
      console.warn('Ollama unavailable, switching to clinical engine fallback:', connErr);
      ollamaResp = null;
    }

    const buildVitalsTag = (recordId: string | null) => {
      if (!extraction.hasVitals) return '';
      const syncedData = {
        recordId: recordId || 'session-live',
        recordType: extraction.vitals.recordType || 'symptom',
        bp: extraction.vitals.bloodPressure?.systolic
          ? `${extraction.vitals.bloodPressure.systolic}/${extraction.vitals.bloodPressure.diastolic} mmHg`
          : null,
        pulse: extraction.vitals.bloodPressure?.pulse ? `${extraction.vitals.bloodPressure.pulse} bpm` : null,
        glucose: extraction.vitals.bloodGlucose?.value
          ? `${extraction.vitals.bloodGlucose.value} mg/dL (${extraction.vitals.bloodGlucose.context})`
          : null,
        temp: extraction.vitals.bodyTemperature?.value
          ? `${extraction.vitals.bodyTemperature.value}°${extraction.vitals.bodyTemperature.unit}`
          : null,
        weight: extraction.vitals.weight?.value ? `${extraction.vitals.weight.value} kg` : null,
        spo2: extraction.vitals.oxygenSaturation?.spo2 ? `${extraction.vitals.oxygenSaturation.spo2}%` : null,
        symptoms: extraction.vitals.symptoms || [],
        duration: extraction.vitals.duration || null,
        frequency: extraction.vitals.frequency || null,
        severity: extraction.vitals.severity ?? null,
        medications: extraction.vitals.medicationsMentioned || [],
        medicationDetails: extraction.vitals.medicationDetails || [],
        allergies: extraction.vitals.allergies || [],
        medicalConditions: extraction.vitals.medicalConditions || [],
        lifestyle: extraction.vitals.lifestyleFactors || [],
        flags: extraction.evaluation?.abnormalFlags || [],
        isAbnormal: extraction.evaluation?.isAbnormal || false,
        status: 'user_reported',
      };
      return `\n\n[VITALS_SYNCED: ${JSON.stringify(syncedData)}]`;
    };

    if (ollamaResp && ollamaResp.ok && ollamaResp.body) {
      const reader = ollamaResp.body.getReader();
      const decoder = new TextDecoder();

      const stream = createUIMessageStream({
        async execute({ writer }) {
          writer.write({ type: 'text-start', id: 'llama-part' });
          let buffer = '';
          let emittedAny = false;

          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split('\n');
              buffer = lines.pop() || '';

              for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                try {
                  const json = JSON.parse(trimmed);
                  const delta = json?.message?.content;
                  if (delta) {
                    emittedAny = true;
                    writer.write({ type: 'text-delta', delta, id: 'llama-part' });
                  }
                } catch {
                  // Ignore partial JSON lines until next chunk
                }
              }
            }
          } catch (readErr) {
            console.warn('Ollama stream read interrupted:', readErr);
          }

          if (!emittedAny) {
            const fallback = generateClinicalResponse({
              userMessage: userText,
              extracted: extraction,
              history: pastRecords,
              messages: formattedMessages,
            });
            writer.write({ type: 'text-delta', delta: fallback, id: 'llama-part' });
          }

          writer.write({ type: 'text-end', id: 'llama-part' });

          // Ensure MongoDB persistence completes before emitting final recordId metadata
          const savedId = await savePromise;
          const tag = buildVitalsTag(savedId);
          if (tag) {
            writer.write({ type: 'text-start', id: 'vitals-sync-tag' });
            writer.write({ type: 'text-delta', delta: tag, id: 'vitals-sync-tag' });
            writer.write({ type: 'text-end', id: 'vitals-sync-tag' });
          }
        },
      });

      return createUIMessageStreamResponse({ stream });
    }

    // Fallback stream when Ollama is offline
    const savedId = await savePromise;
    const clinicalResponseText = generateClinicalResponse({
      userMessage: userText,
      extracted: extraction,
      history: pastRecords,
      messages: formattedMessages,
    });
    const fullFallback = `${clinicalResponseText}${buildVitalsTag(savedId)}`;

    const stream = createUIMessageStream({
      async execute({ writer }) {
        writer.write({ type: 'text-start', id: 'fallback-part' });
        const chunks = fullFallback.split(/(\s+)/);
        for (let i = 0; i < chunks.length; i++) {
          writer.write({ type: 'text-delta', delta: chunks[i], id: 'fallback-part' });
          if (i % 6 === 0) await new Promise((r) => setTimeout(r, 8));
        }
        writer.write({ type: 'text-end', id: 'fallback-part' });
      },
    });

    return createUIMessageStreamResponse({ stream });
  } catch (error) {
    console.error('AI Chat Error:', error);
    const stream = createUIMessageStream({
      execute({ writer }) {
        writer.write({ type: 'text-start', id: 'err-part' });
        writer.write({
          type: 'text-delta',
          delta: `I'm ready to assist you. Could you please repeat your health question or symptoms?`,
          id: 'err-part',
        });
        writer.write({ type: 'text-end', id: 'err-part' });
      },
    });
    return createUIMessageStreamResponse({ stream });
  }
}

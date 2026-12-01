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
      return NextResponse.json({
        online: false,
        model: null,
        hasFastModel: false,
        hasBalancedModel: false,
        warm: false,
      });
    }

    const tagsData = await tagsRes.json();
    const models: string[] = Array.isArray(tagsData?.models)
      ? tagsData.models.map((m: any) => String(m.name || ''))
      : [];

    const hasFastModel = models.some((n) => n.startsWith('llama3.2:3b') || n.includes('3b'));
    const hasBalancedModel = models.some((n) => n.startsWith('llama3:') || n === 'llama3');
    const preferredModel = hasFastModel ? 'llama3.2:3b' : hasBalancedModel ? 'llama3' : models[0] || 'llama3';

    let isWarm = false;
    if (psRes && psRes.ok) {
      const psData = await psRes.json();
      isWarm = Array.isArray(psData?.models) && psData.models.length > 0;
    }

    // Silently pre-warm the preferred model at num_ctx=1024 to eliminate cold load lag
    if (!isWarm && preferredModel && Date.now() - lastWarmPing > 30000) {
      lastWarmPing = Date.now();
      fetch(`${OLLAMA_URL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: preferredModel,
          prompt: '',
          keep_alive: '30m',
          options: { num_ctx: 1024 },
        }),
      }).catch(() => {});
    }

    return NextResponse.json({
      online: true,
      model: preferredModel,
      hasFastModel,
      hasBalancedModel,
      warm: isWarm,
    });
  } catch {
    return NextResponse.json({
      online: false,
      model: null,
      hasFastModel: false,
      hasBalancedModel: false,
      warm: false,
    });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import { getSessionUser } from '@/lib/auth-session';
import HealthRecord from '@/models/HealthRecord';
import mongoose from 'mongoose';

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || !user.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();

    const body = await req.json().catch(() => ({}));
    const days = body.days || 30;

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - Number(days));

    const records = await HealthRecord.find({
      userId: new mongoose.Types.ObjectId(user.userId),
      recordedAt: { $gte: cutoff },
    })
      .sort({ recordedAt: 1 })
      .lean();

    if (!records || records.length === 0) {
      return NextResponse.json({
        summary:
          'No vital records found for this period. Please log your blood pressure, glucose, temperature, or weight to generate AI clinical insights.',
        recordCount: 0,
        provider: 'rule_engine',
      });
    }

    // Format vitals timeline for Ollama context
    const formattedTimeline = records.map((r, i) => {
      const parts = [`Reading #${i + 1} (${new Date(r.recordedAt).toLocaleDateString()}):`];
      if (r.bloodPressure?.systolic && r.bloodPressure?.diastolic) {
        parts.push(`BP: ${r.bloodPressure.systolic}/${r.bloodPressure.diastolic} mmHg (Pulse: ${r.bloodPressure.pulse || 'N/A'})`);
      }
      if (r.bloodGlucose?.value) {
        parts.push(`Blood Glucose: ${r.bloodGlucose.value} mg/dL (${r.bloodGlucose.context})`);
      }
      if (r.oxygenSaturation?.spo2) {
        parts.push(`SpO2: ${r.oxygenSaturation.spo2}%`);
      }
      if (r.bodyTemperature?.value) {
        parts.push(`Temp: ${r.bodyTemperature.value}°${r.bodyTemperature.unit}`);
      }
      if (r.weight?.value) {
        parts.push(`Weight: ${r.weight.value} kg (BMI: ${r.weight.bmi || 'N/A'})`);
      }
      if (r.abnormalFlags && r.abnormalFlags.length > 0) {
        parts.push(`Flags: ${r.abnormalFlags.join(', ')}`);
      }
      return parts.join(' | ');
    }).join('\n');

    const prompt = `You are Medora's clinical analysis assistant. Analyze the following vital signs trajectory recorded over the last ${days} days for an individual.
Provide a concise, professional, and empathetic clinical summary in 3 short sections:

1. Overall Trajectory & Trend (Highlight stability, averages, or concerning shifts)
2. Noteworthy Observations & Abnormal Flags (Mention specific dates or readings if applicable)
3. Actionable Patient Recommendations (Hydration, physical activity, dietary adjustments, and when to consult their physician)

IMPORTANT SAFETY RULES:
- Clearly state you are an AI assistant providing educational health insights, NOT diagnosing or prescribing.
- If severe hypertension (BP > 180/120) or hypoglycemia (< 70 mg/dL) exists, advise immediate medical consultation.

Vitals Data:
${formattedTimeline}

Summary:`;

    let aiSummary = '';
    let provider = 'ollama';

    try {
      const ollamaRes = await fetch('http://127.0.0.1:11434/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama3',
          prompt,
          keep_alive: '30m',
          stream: false,
          options: {
            temperature: 0.4,
            num_ctx: 1024,
            num_predict: 300,
          },
        }),
        signal: AbortSignal.timeout(15000), // 15-second safety timeout
      });

      if (ollamaRes.ok) {
        const data = await ollamaRes.json();
        if (data.response && data.response.trim().length > 20) {
          aiSummary = data.response.trim();
        }
      }
    } catch (ollamaErr) {
      console.warn('Ollama unavailable or timed out, generating deterministic clinical summary:', ollamaErr);
    }

    // High quality deterministic fallback if Ollama is not active or takes too long
    if (!aiSummary) {
      provider = 'clinical_rule_engine';
      const bpRecords = records.filter(r => r.bloodPressure?.systolic);
      const glucoseRecords = records.filter(r => r.bloodGlucose?.value);
      const abnormalList = records.filter(r => r.isAbnormal);

      aiSummary = `### Clinical Vitals Overview (${days}-Day Window)\n\n` +
        `**1. Trend Summary:** You have logged ${records.length} vital sign entries. ` +
        (bpRecords.length > 0
          ? `Your blood pressure has been recorded ${bpRecords.length} times with recent readings indicating ${
              bpRecords[bpRecords.length - 1].bloodPressure?.systolic! >= 130
                ? 'elevated systolic pressures'
                : 'stable cardiovascular vitals'
            }. `
          : '') +
        (glucoseRecords.length > 0
          ? `Blood glucose tracking shows an average of ${Math.round(
              glucoseRecords.reduce((acc, curr) => acc + curr.bloodGlucose!.value, 0) / glucoseRecords.length
            )} mg/dL. `
          : '') +
        `\n\n**2. Clinical Flags:** ${
          abnormalList.length > 0
            ? `${abnormalList.length} reading(s) triggered clinical threshold notices (${abnormalList
                .flatMap(r => r.abnormalFlags)
                .slice(0, 3)
                .join(', ')}).`
            : 'All recorded vitals fall within standard physiological ranges.'
        }\n\n` +
        `**3. Recommendations:** Maintain consistent hydration, monitor your blood pressure at the same time each morning, and share these longitudinal trends with your healthcare provider during your next consultation.\n\n` +
        `*Educational note: Medora local AI insights do not replace professional physician diagnosis.*`;
    }

    return NextResponse.json({
      success: true,
      summary: aiSummary,
      provider,
      recordCount: records.length,
      analyzedDays: days,
    });
  } catch (error: any) {
    console.error('Error in vitals summary route:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate vitals summary' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {

    const { symptoms, duration, severity } = await req.json();

    if (!symptoms || !Array.isArray(symptoms) || symptoms.length === 0) {
      return NextResponse.json({ error: 'Please provide at least one symptom.' }, { status: 400 });
    }

    // Try to call the Python ML Service
    try {
      const mlResponse = await fetch(process.env.ML_SERVICE_URL || 'http://localhost:8000/predict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ symptoms, duration, severity }),
      });

      if (mlResponse.ok) {
        const mlData = await mlResponse.json();
        return NextResponse.json(mlData);
      }
    } catch (mlError) {
      console.warn('ML Service is unavailable, falling back to basic triage.', mlError);
    }

    // FALLBACK IF ML SERVICE IS UNAVAILABLE
    const emergencySymptoms = ["chest_pain", "shortness_of_breath", "loss_of_consciousness", "severe_bleeding"];
    const hasEmergency = symptoms.some(s => emergencySymptoms.includes(s));
    
    let prediction = "General Viral Illness / Unknown";
    let riskLevel = "LOW";
    
    if (hasEmergency) {
      prediction = "Potential Emergency Condition";
      riskLevel = "CRITICAL";
    } else if (symptoms.includes('fever') && symptoms.includes('cough')) {
      prediction = "Possible Respiratory Infection";
      riskLevel = "MODERATE";
    }

    return NextResponse.json({
      prediction,
      confidence: 0.7,
      risk_level: riskLevel,
      emergency_flag: hasEmergency,
      message: "Fallback evaluation used. ML service unavailable.",
      is_fallback: true
    });

  } catch (error) {
    console.error('Symptom Analysis Error:', error);
    return NextResponse.json(
      { error: 'An error occurred while analyzing symptoms.' },
      { status: 500 }
    );
  }
}

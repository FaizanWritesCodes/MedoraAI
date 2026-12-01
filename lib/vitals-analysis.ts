export interface VitalsInput {
  bloodPressure?: {
    systolic?: number;
    diastolic?: number;
    pulse?: number;
  };
  bloodGlucose?: {
    value?: number;
    context?: 'fasting' | 'post_prandial' | 'bedtime' | 'random';
  };
  bodyTemperature?: {
    value?: number;
    unit?: 'C' | 'F';
  };
  weight?: {
    value?: number;
    heightCm?: number;
    bmi?: number;
  };
  oxygenSaturation?: {
    spo2?: number;
  };
  symptoms?: string[];
  duration?: string;
  frequency?: string;
  severity?: 'mild' | 'moderate' | 'severe' | null;
  medicationsMentioned?: string[];
  medicationDetails?: Array<{ name: string; dosage?: string; frequency?: string }>;
  allergies?: string[];
  medicalConditions?: string[];
  medicalHistory?: string[];
  lifestyleFactors?: string[];
  recordType?: 'symptom' | 'vital' | 'medication' | 'condition' | 'allergy' | 'lifestyle' | 'mixed';
  notes?: string;
}

export interface VitalsEvaluation {
  isAbnormal: boolean;
  urgency: 'normal' | 'advisory' | 'warning' | 'emergency';
  abnormalFlags: string[];
  insights: string[];
  computedBmi?: number;
  bmiCategory?: string;
}

export function evaluateVitals(input: VitalsInput): VitalsEvaluation {
  const abnormalFlags: string[] = [];
  const insights: string[] = [];
  let urgency: 'normal' | 'advisory' | 'warning' | 'emergency' = 'normal';

  // 1. Blood Pressure Evaluation (AHA / ACC 2017 Guidelines)
  if (input.bloodPressure?.systolic && input.bloodPressure?.diastolic) {
    const s = input.bloodPressure.systolic;
    const d = input.bloodPressure.diastolic;

    if (s > 180 || d > 120) {
      abnormalFlags.push(`Hypertensive Crisis (${s}/${d} mmHg)`);
      insights.push(`Extremely elevated blood pressure (${s}/${d} mmHg). Immediate medical attention required if accompanied by headache, vision changes, or chest discomfort.`);
      urgency = 'emergency';
    } else if (s >= 140 || d >= 90) {
      abnormalFlags.push(`Hypertension Stage 2 (${s}/${d} mmHg)`);
      insights.push(`Blood pressure is in Stage 2 Hypertension range (${s}/${d} mmHg). Consult your physician for treatment management.`);
      urgency = 'warning';
    } else if ((s >= 130 && s <= 139) || (d >= 80 && d <= 89)) {
      abnormalFlags.push(`Hypertension Stage 1 (${s}/${d} mmHg)`);
      insights.push(`Blood pressure is slightly elevated (Stage 1: ${s}/${d} mmHg). Focus on sodium reduction, hydration, and regular exercise.`);
      if (urgency === 'normal') urgency = 'advisory';
    } else if (s >= 120 && s <= 129 && d < 80) {
      abnormalFlags.push(`Elevated BP (${s}/${d} mmHg)`);
      insights.push(`Systolic blood pressure is elevated (${s} mmHg). Lifestyle modifications recommended.`);
      if (urgency === 'normal') urgency = 'advisory';
    } else if (s < 90 || d < 60) {
      abnormalFlags.push(`Hypotension (${s}/${d} mmHg)`);
      insights.push(`Blood pressure is lower than normal (${s}/${d} mmHg). Stay well-hydrated and rest if dizzy.`);
      if (urgency === 'normal') urgency = 'advisory';
    }
  }

  // Pulse / Heart Rate
  if (input.bloodPressure?.pulse) {
    const p = input.bloodPressure.pulse;
    if (p > 115) {
      abnormalFlags.push(`Tachycardia (${p} bpm)`);
      insights.push(`Elevated resting heart rate (${p} bpm). Ensure adequate rest and avoid stimulants.`);
      if (urgency !== 'emergency') urgency = 'warning';
    } else if (p < 50) {
      abnormalFlags.push(`Bradycardia (${p} bpm)`);
      insights.push(`Resting heart rate is low (${p} bpm). Check with a doctor if symptomatic.`);
      if (urgency === 'normal') urgency = 'advisory';
    }
  }

  // 2. Blood Glucose Evaluation (ADA 2024 Guidelines)
  if (input.bloodGlucose?.value) {
    const g = input.bloodGlucose.value;
    const ctx = input.bloodGlucose.context || 'random';

    if (g < 70) {
      abnormalFlags.push(`Hypoglycemia (${g} mg/dL)`);
      insights.push(`Low blood glucose (${g} mg/dL). Consume fast-acting carbohydrates (fruit juice, glucose tablets) immediately.`);
      urgency = 'emergency';
    } else if (g > 300) {
      abnormalFlags.push(`Severe Hyperglycemia (${g} mg/dL)`);
      insights.push(`Critically high blood glucose (${g} mg/dL). High risk of metabolic complications.`);
      urgency = 'emergency';
    } else if (ctx === 'fasting') {
      if (g >= 126) {
        abnormalFlags.push(`High Fasting Glucose (${g} mg/dL)`);
        insights.push(`Fasting glucose (${g} mg/dL) exceeds normal threshold (100-125 is pre-diabetic, ≥126 is diabetic range).`);
        if (urgency !== 'emergency') urgency = 'warning';
      } else if (g >= 100) {
        abnormalFlags.push(`Impaired Fasting Glucose (${g} mg/dL)`);
        insights.push(`Fasting glucose (${g} mg/dL) is pre-diabetic range. Discuss glycemic control with your physician.`);
        if (urgency === 'normal') urgency = 'advisory';
      }
    } else if (ctx === 'post_prandial') {
      if (g >= 200) {
        abnormalFlags.push(`High Post-Meal Glucose (${g} mg/dL)`);
        insights.push(`Post-prandial glucose (${g} mg/dL) is significantly elevated (target is <140 mg/dL).`);
        if (urgency !== 'emergency') urgency = 'warning';
      } else if (g >= 140) {
        abnormalFlags.push(`Elevated Post-Meal Glucose (${g} mg/dL)`);
        insights.push(`Post-meal glucose (${g} mg/dL) is above normal threshold.`);
        if (urgency === 'normal') urgency = 'advisory';
      }
    } else {
      if (g >= 200) {
        abnormalFlags.push(`Elevated Random Glucose (${g} mg/dL)`);
        insights.push(`Random blood glucose (${g} mg/dL) is high.`);
        if (urgency !== 'emergency') urgency = 'warning';
      }
    }
  }

  // 3. Oxygen Saturation (SpO2)
  if (input.oxygenSaturation?.spo2) {
    const o2 = input.oxygenSaturation.spo2;
    if (o2 < 90) {
      abnormalFlags.push(`Severe Hypoxia (SpO2 ${o2}%)`);
      insights.push(`Critically low oxygen saturation (${o2}%). Seek immediate medical oxygen assistance.`);
      urgency = 'emergency';
    } else if (o2 < 95) {
      abnormalFlags.push(`Low Oxygen Saturation (SpO2 ${o2}%)`);
      insights.push(`Oxygen saturation (${o2}%) is below normal range (95-100%). Monitor closely.`);
      if (urgency !== 'emergency') urgency = 'warning';
    }
  }

  // 4. Body Temperature
  if (input.bodyTemperature?.value) {
    let tempF = input.bodyTemperature.value;
    if (input.bodyTemperature.unit === 'C') {
      tempF = (tempF * 9) / 5 + 32;
    }

    if (tempF >= 103.0) {
      abnormalFlags.push(`High Fever (${tempF.toFixed(1)}°F)`);
      insights.push(`High body temperature (${tempF.toFixed(1)}°F). Stay hydrated and use antipyretics under physician guidance.`);
      if (urgency !== 'emergency') urgency = 'warning';
    } else if (tempF >= 100.4) {
      abnormalFlags.push(`Fever (${tempF.toFixed(1)}°F)`);
      insights.push(`Elevated temperature (${tempF.toFixed(1)}°F) detected.`);
      if (urgency === 'normal') urgency = 'advisory';
    } else if (tempF < 95.0) {
      abnormalFlags.push(`Hypothermia (${tempF.toFixed(1)}°F)`);
      insights.push(`Body temperature is abnormally low (${tempF.toFixed(1)}°F). Warm up gradually.`);
      if (urgency !== 'emergency') urgency = 'warning';
    }
  }

  // 5. BMI Calculation
  let computedBmi: number | undefined;
  let bmiCategory: string | undefined;

  if (input.weight?.value && input.weight?.heightCm && input.weight.heightCm > 50) {
    const heightM = input.weight.heightCm / 100;
    computedBmi = parseFloat((input.weight.value / (heightM * heightM)).toFixed(1));

    if (computedBmi < 18.5) bmiCategory = 'Underweight';
    else if (computedBmi < 25.0) bmiCategory = 'Normal';
    else if (computedBmi < 30.0) bmiCategory = 'Overweight';
    else if (computedBmi < 35.0) bmiCategory = 'Obesity Class 1';
    else bmiCategory = 'Obesity Class 2+';

    if (computedBmi >= 30.0 || computedBmi < 18.5) {
      abnormalFlags.push(`BMI ${computedBmi} (${bmiCategory})`);
      insights.push(`BMI indicates ${bmiCategory}. Consider nutritional and metabolic counseling.`);
      if (urgency === 'normal') urgency = 'advisory';
    }
  } else if (input.weight?.bmi) {
    computedBmi = input.weight.bmi;
  }

  return {
    isAbnormal: abnormalFlags.length > 0,
    urgency,
    abnormalFlags,
    insights,
    computedBmi,
    bmiCategory,
  };
}

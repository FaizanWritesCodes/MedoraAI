import { evaluateVitals, VitalsInput, VitalsEvaluation } from './vitals-analysis';

export interface StructuredConversationRecord {
  record_type: 'symptom' | 'vital' | 'medication' | 'condition' | 'allergy' | 'lifestyle' | 'mixed';
  symptom?: string | null;
  symptoms?: string[];
  associated_symptoms?: string[];
  duration: string | null;
  frequency: string | null;
  severity: 'mild' | 'moderate' | 'severe' | null;
  medications?: Array<{ name: string; dosage?: string; frequency?: string }>;
  allergies?: string[];
  medical_conditions?: string[];
  medical_history?: string[];
  lifestyle?: string[];
  vitals?: Record<string, any>;
  source: 'conversation';
  status: 'user_reported';
}

export interface ExtractedVitalsResult {
  hasVitals: boolean;
  vitals: VitalsInput;
  evaluation?: VitalsEvaluation;
  structuredRecord?: StructuredConversationRecord;
  ambiguousPrompts?: string[];
  extractedFromText: string;
}

const NUMBER_WORDS: Record<string, string> = {
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  ek: '1',
  do: '2',
  teen: '3',
  chaar: '4',
  char: '4',
  paanch: '5',
  panch: '5',
  chhe: '6',
  saat: '7',
  aath: '8',
};

function isConversationalOnly(lower: string): boolean {
  const cleaned = lower.replace(/[.,!?🙏👍👋😊❤️\s]+/g, ' ').trim();
  return /^(hi|hii|hello|hey|namaste|namaskar|good morning|good afternoon|good evening|ok|okay|k|kk|thanks|thank you|thank u|thx|ty|ok thanks|okay thanks|ok thank you|got it|understood|alright|theek hai|thik hai|accha|achha|shukriya|dhanyawad|bye|goodbye|see you|good night|take care)$/i.test(
    cleaned
  );
}

/**
 * Intelligent multilingual parser (Hindi, Hinglish, English) to extract
 * physiological vital parameters, symptoms, duration, frequency, severity (only when explicit),
 * medications (with dosages, excluding hypothetical questions), allergies, conditions, and lifestyle notes.
 */
export function extractVitalsFromConversation(text: string): ExtractedVitalsResult {
  const trimmed = (text || '').trim();
  const lower = trimmed.toLowerCase();

  if (!trimmed || isConversationalOnly(lower)) {
    return {
      hasVitals: false,
      vitals: {},
      extractedFromText: trimmed,
    };
  }

  const vitals: VitalsInput = {};
  let detected = false;
  const ambiguousPrompts: string[] = [];

  // Normalize spelled-out number words before time units for duration extraction
  const normalizedForDuration = lower.replace(
    /\b(one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|chaar|char|paanch|panch|chhe|saat|aath)\b/gi,
    (m) => NUMBER_WORDS[m.toLowerCase()] || m
  );

  // 1. Blood Pressure Extraction
  const bpSlashRegex = /(?:bp|blood\s*pressure|b\.p\.?)?\s*(?:is|was|tha|h|hai|aaya)?\s*[:=]?\s*(\d{2,3})\s*(?:\/|by|\s+over\s+)\s*(\d{2,3})/i;
  const bpTwoNumbersRegex = /(?:bp|blood\s*pressure|b\.p\.)\s*(?:is|was|tha|h|hai|aaya)?\s*[:=]?\s*(\d{2,3})\s+(\d{2,3})/i;

  const bpMatch = lower.match(bpSlashRegex) || lower.match(bpTwoNumbersRegex);
  if (bpMatch) {
    const s = parseInt(bpMatch[1], 10);
    const d = parseInt(bpMatch[2], 10);
    if (s >= 60 && s <= 260 && d >= 35 && d <= 180) {
      vitals.bloodPressure = { systolic: s, diastolic: d };
      detected = true;
    }
  }

  // Pulse / Heart rate
  const pulseRegex = /(?:pulse|heart\s*rate|hr|dhadkan)\s*(?:is|was|tha|hai|h)?\s*[:=]?\s*(\d{2,3})/i;
  const pulseMatch = lower.match(pulseRegex);
  if (pulseMatch) {
    const p = parseInt(pulseMatch[1], 10);
    if (p >= 35 && p <= 220) {
      if (!vitals.bloodPressure) vitals.bloodPressure = {};
      vitals.bloodPressure.pulse = p;
      detected = true;
    }
  }

  // 2. Blood Glucose Extraction
  const glucoseRegex = /(?:sugar|glucose|blood\s*sugar|madhumeh|fasting\s*sugar|pp\s*sugar)\s*(?:level|reading|test)?\s*(?:is|was|tha|hai|h|aayi)?\s*[:=]?\s*(\d{2,3})/i;
  const glucoseMatch = lower.match(glucoseRegex);
  if (glucoseMatch) {
    const g = parseInt(glucoseMatch[1], 10);
    if (g >= 30 && g <= 600) {
      let context: 'fasting' | 'post_prandial' | 'bedtime' | 'random' = 'random';
      if (/fasting|subah|bina\s*khaye|khali\s*pet|before\s*breakfast/i.test(lower)) {
        context = 'fasting';
      } else if (/after\s*meal|post\s*prandial|\bpp\b|khane\s*ke\s*baad|lunch\s*ke\s*baad|dinner\s*ke\s*baad/i.test(lower)) {
        context = 'post_prandial';
      } else if (/bedtime|sone\s*se\s*pehle|raat\s*ko/i.test(lower)) {
        context = 'bedtime';
      }
      vitals.bloodGlucose = { value: g, context };
      detected = true;
    }
  }

  // 3. Body Temperature / Fever Extraction
  const tempRegex = /(?:temp|temperature|fever|bukhar|bukhaar)\s*(?:is|was|tha|hai|h|aaya)?\s*[:=]?\s*(\d{2,3}(?:\.\d+)?)\s*(?:°?\s*([cf]))?/i;
  const tempUnitRegex = /(\d{2,3}(?:\.\d+)?)\s*°\s*([cf])\b/i;
  const tempMatch = lower.match(tempRegex) || lower.match(tempUnitRegex);
  if (tempMatch) {
    const val = parseFloat(tempMatch[1]);
    let unit: 'C' | 'F' = 'F';
    if (tempMatch[2] && tempMatch[2].toLowerCase() === 'c') {
      unit = 'C';
    } else if (val >= 34 && val <= 43) {
      unit = 'C';
    }
    if ((unit === 'F' && val >= 92 && val <= 108) || (unit === 'C' && val >= 33 && val <= 43)) {
      vitals.bodyTemperature = { value: val, unit };
      detected = true;
    }
  }

  // 4. Oxygen Saturation (SpO2) Extraction
  const spo2Regex = /(?:spo2|oxygen|o2)\s*(?:level|saturation)?\s*(?:is|was|tha|hai|h)?\s*[:=]?\s*(\d{2,3})\s*%?/i;
  const spo2Match = lower.match(spo2Regex);
  if (spo2Match) {
    const o2 = parseInt(spo2Match[1], 10);
    if (o2 >= 60 && o2 <= 100) {
      vitals.oxygenSaturation = { spo2: o2 };
      detected = true;
    }
  }

  // 5. Weight Extraction
  const weightRegex = /(?:weight|vajan|wajan|bhar)\s*(?:is|was|tha|hai|h)?\s*[:=]?\s*(\d{2,3}(?:\.\d+)?)\s*(?:kg|kilo|kilos|lbs)?/i;
  const weightAltRegex = /(\d{2,3}(?:\.\d+)?)\s*(?:kg|kilos|kilo)\s*(?:weight|vajan)?/i;
  const weightMatch = lower.match(weightRegex) || lower.match(weightAltRegex);
  if (weightMatch) {
    const w = parseFloat(weightMatch[1]);
    if (w >= 20 && w <= 300) {
      vitals.weight = { value: w };
      detected = true;
    }
  }

  // Check ambiguous unlabeled readings (e.g. "my reading is 140" without context)
  if (!vitals.bloodPressure && !vitals.bloodGlucose && !vitals.bodyTemperature && !vitals.oxygenSaturation && !vitals.weight) {
    const ambigMatch = lower.match(/\b(?:reading|level|value|number|measurement)\s*(?:is|was|hai|tha)?\s*(\d{2,3}(?:\.\d+)?)\b/i);
    if (ambigMatch) {
      ambiguousPrompts.push(`Clarify what the reading "${ambigMatch[1]}" measures (e.g., blood sugar, temperature, pulse, or blood pressure).`);
    }
  }

  // 6. Symptoms extraction (English + Hindi + Hinglish + Devanagari common terms)
  const symptoms: string[] = [];
  const symptomKeywords: { [key: string]: RegExp } = {
    'Fever': /\b(?:fever|bukhar|bukhaar|tapman|pyrexia)\b|बुखार/i,
    'Headache': /\b(?:headache|migraine|head\s*pain)\b|sar\s*(?:me\s*)?dard|sir\s*(?:me\s*)?dard|सिर\s*दर्द/i,
    'Cough': /\b(?:cough|khansi|khaansi|dhaska)\b|खांसी/i,
    'Cold & Congestion': /\b(?:cold|runny\s*nose|nazla|zukham|jukham|congestion|stuffy\s*nose)\b|band\s*naak|जुकाम/i,
    'Sore Throat': /\b(?:sore\s*throat|throat\s*pain)\b|gale\s*me\s*(?:kharash|dard)|gala\s*dard|गले\s*में\s*दर्द/i,
    'Dizziness': /\b(?:dizziness|dizzy|vertigo|giddiness|lightheaded|fainting)\b|chakkar|चक्कर/i,
    'Fatigue': /\b(?:fatigue|tired|tiredness|exhausted|weakness|lethargy|kamzori|thakan|thakaan)\b|कमजोरी|थकान/i,
    'Chest Pain': /\b(?:chest\s*pain|chest\s*tightness|heart\s*pain)\b|sine\s*me\s*dard|seene\s*me\s*dard|chhati\s*me\s*dard|सीने\s*में\s*दर्द/i,
    'Shortness of Breath': /\b(?:shortness\s*of\s*breath|breathless|breathlessness|dyspnea)\b|saans\s*(?:phoolna|lene\s*me\s*takleef)|breathing\s*difficult/i,
    'Nausea & Vomiting': /\b(?:nausea|nauseous|vomit|vomiting|ulti|ulati)\b|ji\s*ghabrana|उल्टी/i,
    'Stomach Pain & Acidity': /\b(?:stomach\s*pain|acidity|heartburn|gastritis|indigestion|bloating|abdominal\s*pain)\b|pet\s*(?:me\s*)?(?:dard|jalan|kharab)|jalan\s*ho\s*rahi|पेट\s*दर्द/i,
    'Body Ache': /\b(?:body\s*ache|body\s*pain|muscle\s*pain|myalgia)\b|badan\s*dard|बदन\s*दर्द/i,
    'Diarrhea': /\b(?:diarrhea|diarrhoea|loose\s*motions?|dast)\b|patla\s*dast/i,
    'Joint Pain': /\b(?:joint\s*pain|arthritis|knee\s*pain|back\s*pain)\b|jodon\s*ka\s*dard|ghutno\s*me\s*dard|kamar\s*dard/i,
    'Skin Rash': /\b(?:rash|rashes|itching|hives|khujli)\b|skin\s*allergy|red\s*spots/i,
  };

  for (const [sym, regex] of Object.entries(symptomKeywords)) {
    if (regex.test(lower)) {
      symptoms.push(sym);
      detected = true;
    }
  }
  if (symptoms.length > 0) {
    vitals.symptoms = symptoms;
  }

  // 7. Duration Extraction (supports digits AND word numbers like "three days")
  const durationRegex =
    /(?:since\s+(?:yesterday|morning|last\s+night|last\s+week|last\s+month)|for\s+(?:the\s+past\s+)?\d+\s*(?:days?|hours?|weeks?|months?)|kal\s+(?:se|raat\s+se)|aaj\s+subah\s+se|parson\s+se|\d+\s*(?:days?|din|hours?|ghante|weeks?|hafte|months?|mahine)\s*(?:se|ago)?)/i;
  const durMatch = normalizedForDuration.match(durationRegex);
  if (durMatch) {
    vitals.duration = durMatch[0].replace(/^(?:for|since)\s+/i, '').trim();
  }

  // 8. Frequency Extraction
  const freqRegex =
    /\b(sometimes|occasionally|intermittent(?:ly)?|off\s*and\s*on|comes?\s*and\s*go(?:es)?|constant(?:ly)?|continuous(?:ly)?|all\s*the\s*time|every\s*(?:day|morning|night|evening)|daily|twice\s*(?:a\s*)?day|once\s*(?:a\s*)?day|frequently|often|rarely|kabhi\s*kabhi|lagatar|lagaatar|roz|bar\s*bar|baar\s*baar)\b/i;
  const freqMatch = lower.match(freqRegex);
  if (freqMatch) {
    vitals.frequency = freqMatch[1].trim();
  }

  // 9. Severity Extraction — ONLY when explicitly provided (otherwise null/undefined)
  if (/\b(severe|acute|intense|unbearable|extreme|worst|bohot\s*tez|bahut\s*tez|bohot\s*zyada|bahut\s*dard|tez\s*(?:dard|bukhar))\b/i.test(lower)) {
    vitals.severity = 'severe';
  } else if (/\b(moderate|medium|tolerable|thoda\s*zyada)\b/i.test(lower)) {
    vitals.severity = 'moderate';
  } else if (/\b(mild|slight|minor|light|halka|halki|thoda|thodi)\b/i.test(lower)) {
    vitals.severity = 'mild';
  } else {
    vitals.severity = null;
  }

  // 10. Medications Taken (strictly user-reported intake, ignoring hypothetical questions)
  const isAskingAboutMed = /\b(should\s+i\s+take|can\s+i\s+take|could\s+i\s+take|is\s+it\s+safe\s+to\s+take|recommend|suggest|which\s+medicine|kya\s+(?:main\s+)?.*?(?:lu|le\s+sakta|le\s+sakti|khau|kha\s+sakta)|dawa\s+batao)\b/i.test(
    lower
  );
  const medKeywords = [
    'Paracetamol', 'Dolo 650', 'Dolo', 'Crocin', 'Calpol', 'Ibuprofen', 'Metformin', 'Augmentin', 'Aspirin',
    'Disprin', 'Pantoprazole', 'Pan 40', 'Omeprazole', 'Cetirizine', 'Allegra', 'Azithromycin', 'Amoxicillin',
    'Cough Syrup', 'Insulin', 'Antacid', 'Combiflam', 'Thyronorm', 'Amlodipine', 'Telmisartan', 'Atorvastatin',
  ];
  const medsFound: string[] = [];
  const medicationDetails: Array<{ name: string; dosage?: string; frequency?: string }> = [];

  if (!isAskingAboutMed) {
    for (const med of medKeywords) {
      const escaped = med.replace(/\s+/g, '\\s*');
      const medRegex = new RegExp(`\\b${escaped}\\b(?:\\s*(\\d+(?:\\.\\d+)?\\s*(?:mg|ml|mcg|g|tab|tablet|tablets)))?`, 'i');
      const match = trimmed.match(medRegex);
      if (match) {
        medsFound.push(med);
        medicationDetails.push({
          name: med,
          dosage: match[1] ? match[1].trim() : undefined,
        });
        detected = true;
      }
    }
  }
  if (medsFound.length > 0) {
    vitals.medicationsMentioned = Array.from(new Set(medsFound));
    vitals.medicationDetails = medicationDetails;
  }

  // 11. Allergies Extraction
  const allergies: string[] = [];
  const allergyPatterns = [
    /\ballergic\s+to\s+([a-z0-9\s-]{2,30})(?:[.,;]|and|$)/i,
    /\ballergy\s+(?:to|from|of)\s+([a-z0-9\s-]{2,30})(?:[.,;]|and|$)/i,
    /\b([a-z0-9\s-]{2,20})\s+se\s+allergy\b/i,
  ];
  for (const pat of allergyPatterns) {
    const m = lower.match(pat);
    if (m && m[1]) {
      allergies.push(m[1].trim());
      detected = true;
    }
  }
  if (allergies.length > 0) {
    vitals.allergies = Array.from(new Set(allergies));
  }

  // 12. Medical Conditions & History Extraction
  const conditions: string[] = [];
  const medicalHistory: string[] = [];
  const conditionList: Array<[string, RegExp]> = [
    ['Diabetes', /\b(diabetes|diabetic|type\s*[12]\s*diabetes|madhumeh)\b/i],
    ['Hypertension', /\b(hypertension|high\s*bp|high\s*blood\s*pressure)\b/i],
    ['Asthma', /\b(asthma|dama)\b/i],
    ['Thyroid Disorder', /\b(thyroid|hypothyroid(?:ism)?|hyperthyroid(?:ism)?)\b/i],
    ['Migraine', /\b(migraine)\b/i],
    ['PCOS / PCOD', /\b(pcos|pcod)\b/i],
    ['Heart Disease', /\b(heart\s*disease|coronary|arrhythmia|angina)\b/i],
    ['Kidney Disease', /\b(kidney\s*disease|renal)\b/i],
  ];

  const isHistoryContext = /\b(history\s+of|family\s+history|diagnosed\s+with|previously|past|pehle|pichhle|years?\s+ago|saal\s+se)\b/i.test(lower);
  for (const [label, regex] of conditionList) {
    if (regex.test(lower)) {
      if (isHistoryContext) medicalHistory.push(label);
      else conditions.push(label);
      detected = true;
    }
  }
  if (conditions.length > 0) vitals.medicalConditions = conditions;
  if (medicalHistory.length > 0) vitals.medicalHistory = medicalHistory;

  // 13. Lifestyle Factors Extraction
  const lifestyle: string[] = [];
  const lifestylePatterns: Array<[string, RegExp]> = [
    ['Poor Sleep / Insomnia', /\b(poor\s*sleep|couldn'?t\s*sleep|lack\s*of\s*sleep|insomnia|sleep\s*deprived|neend\s*nahi|so\s*nahi\s*paya)\b/i],
    ['High Stress', /\b(high\s*stress|stressed|very\s*stressed|work\s*stress|anxiety|bohot\s*tension|bahut\s*stress)\b/i],
    ['Dehydration / Low Water Intake', /\b(dehydrated|dehydration|not\s*drinking\s*enough\s*water|kam\s*paani|paani\s*kam)\b/i],
    ['Smoking', /\b(i\s*smoke|smoking|smoker|cigarette|bidi)\b/i],
    ['Alcohol Intake', /\b(drink\s*alcohol|alcohol|drinking\s*habit|sharab)\b/i],
    ['Skipped Meals / Fasting', /\b(skipped\s*meals?|didn'?t\s*eat|khana\s*nahi\s*khaya|bhukha)\b/i],
  ];
  for (const [label, regex] of lifestylePatterns) {
    if (regex.test(lower)) {
      lifestyle.push(label);
      detected = true;
    }
  }
  if (lifestyle.length > 0) {
    vitals.lifestyleFactors = lifestyle;
  }

  // Determine recordType
  const hasVitalMeasurement =
    Boolean(vitals.bloodPressure?.systolic) ||
    Boolean(vitals.bloodPressure?.pulse) ||
    Boolean(vitals.bloodGlucose?.value) ||
    Boolean(vitals.bodyTemperature?.value) ||
    Boolean(vitals.oxygenSaturation?.spo2) ||
    Boolean(vitals.weight?.value);

  const signalCategoryCount =
    (symptoms.length > 0 ? 1 : 0) +
    (hasVitalMeasurement ? 1 : 0) +
    (medsFound.length > 0 ? 1 : 0) +
    (allergies.length > 0 ? 1 : 0) +
    (conditions.length + medicalHistory.length > 0 ? 1 : 0) +
    (lifestyle.length > 0 ? 1 : 0);

  let recordType: StructuredConversationRecord['record_type'] = 'symptom';
  if (signalCategoryCount > 1) recordType = 'mixed';
  else if (hasVitalMeasurement) recordType = 'vital';
  else if (symptoms.length > 0) recordType = 'symptom';
  else if (medsFound.length > 0) recordType = 'medication';
  else if (allergies.length > 0) recordType = 'allergy';
  else if (conditions.length + medicalHistory.length > 0) recordType = 'condition';
  else if (lifestyle.length > 0) recordType = 'lifestyle';

  vitals.recordType = recordType;
  vitals.frequency = vitals.frequency || undefined;

  let evaluation: VitalsEvaluation | undefined;
  if (detected) {
    vitals.notes = `Reported via conversation: "${trimmed.substring(0, 140)}${trimmed.length > 140 ? '...' : ''}"`;
    evaluation = evaluateVitals(vitals);
  }

  const hasClinicalData = detected && signalCategoryCount > 0;

  const structuredRecord: StructuredConversationRecord | undefined = hasClinicalData
    ? {
        record_type: recordType,
        symptom: symptoms[0] || null,
        symptoms,
        associated_symptoms: symptoms.length > 1 ? symptoms.slice(1) : [],
        duration: vitals.duration || null,
        frequency: vitals.frequency || null,
        severity: vitals.severity ?? null,
        medications: medicationDetails.length > 0 ? medicationDetails : undefined,
        allergies: allergies.length > 0 ? allergies : undefined,
        medical_conditions: conditions.length > 0 ? conditions : undefined,
        medical_history: medicalHistory.length > 0 ? medicalHistory : undefined,
        lifestyle: lifestyle.length > 0 ? lifestyle : undefined,
        vitals: hasVitalMeasurement
          ? {
              bloodPressure: vitals.bloodPressure,
              bloodGlucose: vitals.bloodGlucose,
              bodyTemperature: vitals.bodyTemperature,
              oxygenSaturation: vitals.oxygenSaturation,
              weight: vitals.weight,
            }
          : undefined,
        source: 'conversation',
        status: 'user_reported',
      }
    : undefined;

  return {
    hasVitals: hasClinicalData,
    vitals,
    evaluation,
    structuredRecord,
    ambiguousPrompts: ambiguousPrompts.length > 0 ? ambiguousPrompts : undefined,
    extractedFromText: trimmed,
  };
}

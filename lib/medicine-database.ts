import MedicineKnowledge, { IMedicineKnowledge } from '@/models/MedicineKnowledge';
import connectToDatabase from '@/lib/db';

export interface VerifiedMedicineItem {
  brandName: string;
  genericName: string; // active salt
  aliases?: string[];
  category: string;
  standardStrengths: string[];
  indications: string[];
  adultDosage: string;
  commonSideEffects: string[];
  warnings: string[];
  storageAdvice: string;
  scheduleType: 'OTC' | 'Schedule H' | 'Schedule H1' | 'Prescription Only';
}

export const VERIFIED_MEDICINES: VerifiedMedicineItem[] = [
  {
    brandName: 'Dolo 650',
    genericName: 'Paracetamol / Acetaminophen',
    aliases: ['Dolo', 'Dolo-650', 'Paracetamol 650', 'Crocin 650', 'Calpol 650', 'P-650'],
    category: 'Analgesic & Antipyretic',
    standardStrengths: ['500mg', '650mg'],
    indications: ['Fever reduction', 'Mild to moderate body pain', 'Headache', 'Dental pain', 'Post-vaccination fever'],
    adultDosage: '650 mg orally every 4 to 6 hours as needed. Maximum 3000-4000 mg within 24 hours.',
    commonSideEffects: ['Mild nausea', 'Allergic rash (rare)', 'Transient liver enzyme elevation if taken in high doses'],
    warnings: [
      'Do not exceed 4000 mg in 24 hours to prevent acute liver toxicity.',
      'Avoid consuming with alcohol.',
      'Check other cold/cough medications to avoid duplicate paracetamol ingestion.',
    ],
    storageAdvice: 'Store below 30°C in a dry place. Protect from moisture and direct light.',
    scheduleType: 'OTC',
  },
  {
    brandName: 'Crocin Advance',
    genericName: 'Paracetamol Fast Release',
    aliases: ['Crocin', 'Crocin 500', 'Crocin Pain Relief'],
    category: 'Analgesic & Antipyretic',
    standardStrengths: ['500mg', '650mg'],
    indications: ['Headache', 'Body ache', 'Fever', 'Toothache', 'Back pain'],
    adultDosage: '500 mg to 1000 mg orally every 4-6 hours. Max 4000 mg/day.',
    commonSideEffects: ['Nausea', 'Skin rash (rare)', 'Abdominal discomfort'],
    warnings: ['Avoid exceeding recommended dosage. Contraindicated in severe hepatic impairment.'],
    storageAdvice: 'Store in a dry location below 25°C.',
    scheduleType: 'OTC',
  },
  {
    brandName: 'Augmentin 625 Duo',
    genericName: 'Amoxicillin + Potassium Clavulanate',
    aliases: ['Augmentin', 'Augmentin 625', 'Amoxyclav 625', 'Moxikind-CV 625', 'Clavam 625'],
    category: 'Broad-Spectrum Antibiotic',
    standardStrengths: ['375mg', '625mg', '1000mg'],
    indications: ['Bacterial respiratory tract infections', 'Sinusitis', 'Otitis media', 'Skin and soft tissue infections', 'Urinary tract infections'],
    adultDosage: '1 tablet (625mg: 500mg Amoxicillin + 125mg Clavulanate) orally twice daily with meals.',
    commonSideEffects: ['Diarrhea', 'Nausea/vomiting', 'Mild skin rash', 'Candidiasis / fungal overgrowth'],
    warnings: [
      'Complete the full prescribed course even if symptoms resolve.',
      'Take at start of meals to minimize gastrointestinal discomfort.',
      'Contraindicated in patients with known penicillin or beta-lactam allergies.',
    ],
    storageAdvice: 'Store below 25°C in a dry place. Keep blister strip sealed until use.',
    scheduleType: 'Schedule H',
  },
  {
    brandName: 'Azithral 500',
    genericName: 'Azithromycin Dihydrate',
    aliases: ['Azithral', 'Azee 500', 'Azithromycin 500', 'Zady 500'],
    category: 'Macrolide Antibiotic',
    standardStrengths: ['250mg', '500mg'],
    indications: ['Throat infections (pharyngitis/tonsillitis)', 'Bronchitis', 'Community-acquired pneumonia', 'Skin infections'],
    adultDosage: '500 mg once daily orally, taken 1 hour before or 2 hours after food, typically for 3 to 5 days.',
    commonSideEffects: ['Stomach cramps', 'Diarrhea', 'Headache', 'Dizziness', 'Altered taste'],
    warnings: [
      'Must be taken strictly as prescribed. Do not miss doses.',
      'Use caution in patients with cardiac arrhythmia or known prolonged QT interval.',
    ],
    storageAdvice: 'Store below 30°C in a moisture-free area.',
    scheduleType: 'Schedule H',
  },
  {
    brandName: 'Glycomet 500 / Metformin',
    genericName: 'Metformin Hydrochloride',
    aliases: ['Glycomet', 'Glycomet SR 500', 'Glucophage', 'Metformin 500', 'Glyciphage 500'],
    category: 'Oral Antidiabetic (Biguanide)',
    standardStrengths: ['500mg', '850mg', '1000mg', '500mg SR'],
    indications: ['Type 2 Diabetes Mellitus glycemic management', 'Insulin resistance management', 'Polycystic Ovary Syndrome (PCOS)'],
    adultDosage: '500 mg orally once or twice daily with or after meals. Titrated by physician.',
    commonSideEffects: ['Metallic taste', 'Nausea', 'Abdominal bloating', 'Diarrhea', 'Decreased vitamin B12 absorption'],
    warnings: [
      'Take with food to minimize GI side effects.',
      'Rare risk of lactic acidosis; avoid in severe renal impairment (eGFR < 30 mL/min).',
      'Temporarily discontinue before radiologic contrast dye procedures as advised by doctor.',
    ],
    storageAdvice: 'Store at room temperature between 20°C and 25°C.',
    scheduleType: 'Schedule H',
  },
  {
    brandName: 'Telma 40',
    genericName: 'Telmisartan',
    aliases: ['Telma', 'Telmisartan 40', 'Telpres 40', 'Micardis', 'Telmikind 40'],
    category: 'Antihypertensive (Angiotensin II Receptor Blocker)',
    standardStrengths: ['20mg', '40mg', '80mg'],
    indications: ['Essential Hypertension (High Blood Pressure)', 'Cardiovascular risk reduction in diabetic/hypertensive patients'],
    adultDosage: '40 mg orally once daily in the morning, with or without food. Can be titrated to 80 mg by physician.',
    commonSideEffects: ['Dizziness upon standing', 'Back pain', 'Sinus congestion', 'Mild hyperkalemia'],
    warnings: [
      'Do not abruptly discontinue without medical consultation.',
      'Strictly contraindicated during pregnancy due to fetal toxicity risk.',
      'Monitor serum potassium and renal function periodically.',
    ],
    storageAdvice: 'Store below 30°C in original moisture-proof blister pack.',
    scheduleType: 'Schedule H',
  },
  {
    brandName: 'Amlopres 5',
    genericName: 'Amlodipine Besylate',
    aliases: ['Amlopres', 'Amlodipine 5', 'Amlovas 5', 'Norvasc', 'Stamlo 5'],
    category: 'Antihypertensive (Calcium Channel Blocker)',
    standardStrengths: ['2.5mg', '5mg', '10mg'],
    indications: ['Hypertension', 'Chronic stable angina', 'Vasospastic angina'],
    adultDosage: '5 mg orally once daily; may be increased to a maximum of 10 mg daily.',
    commonSideEffects: ['Peripheral edema (ankle swelling)', 'Facial flushing', 'Headache', 'Dizziness', 'Palpitations'],
    warnings: [
      'Inform doctor if significant ankle or leg swelling occurs.',
      'Avoid excessive grapefruit juice intake as it can alter amlodipine bioavailability.',
    ],
    storageAdvice: 'Store below 25°C protected from light.',
    scheduleType: 'Schedule H',
  },
  {
    brandName: 'Pan 40',
    genericName: 'Pantoprazole Sodium Gastro-resistant',
    aliases: ['Pan-40', 'Pantocid 40', 'Pantodac 40', 'Protonix', 'Pantoprazole 40'],
    category: 'Proton Pump Inhibitor (Acid Reducer)',
    standardStrengths: ['20mg', '40mg'],
    indications: ['Gastroesophageal Reflux Disease (GERD)', 'Peptic ulcer disease', 'Gastritis', 'Zollinger-Ellison syndrome', 'NSAID-induced ulcer prevention'],
    adultDosage: '40 mg orally once daily in the morning, 30 to 60 minutes before breakfast.',
    commonSideEffects: ['Headache', 'Diarrhea', 'Abdominal pain', 'Flatulence', 'Dry mouth'],
    warnings: [
      'Swallow tablet whole; do not chew, crush or split.',
      'Long-term use may reduce magnesium and vitamin B12 absorption.',
    ],
    storageAdvice: 'Store below 25°C in a dry place.',
    scheduleType: 'Schedule H',
  },
  {
    brandName: 'Omez 20',
    genericName: 'Omeprazole',
    aliases: ['Omez', 'Omeprazole 20', 'Prilosec'],
    category: 'Proton Pump Inhibitor',
    standardStrengths: ['10mg', '20mg', '40mg'],
    indications: ['Acid reflux', 'Heartburn', 'Duodenal and gastric ulcers'],
    adultDosage: '20 mg once daily before meals in the morning.',
    commonSideEffects: ['Mild nausea', 'Headache', 'Constipation', 'Bloating'],
    warnings: ['Take before food. Consult doctor if symptoms persist over 14 days.'],
    storageAdvice: 'Store in a moisture-resistant container below 25°C.',
    scheduleType: 'Schedule H',
  },
  {
    brandName: 'Montair-LC',
    genericName: 'Montelukast Sodium + Levocetirizine Hydrochloride',
    aliases: ['Montair LC', 'Monticope', 'Telekast-L', 'Montek-LC', 'Levocet-M'],
    category: 'Antiallergic & Leukotriene Receptor Antagonist',
    standardStrengths: ['10mg/5mg'],
    indications: ['Allergic rhinitis', 'Seasonal hay fever', 'Allergic asthma symptom relief', 'Chronic urticaria (hives)'],
    adultDosage: '1 tablet (10mg Montelukast + 5mg Levocetirizine) orally once daily at bedtime.',
    commonSideEffects: ['Drowsiness / sedation', 'Fatigue', 'Dry mouth', 'Headache'],
    warnings: [
      'May cause drowsiness; avoid driving or operating machinery after evening dose.',
      'Report any mood changes or sleep disturbances to your doctor.',
    ],
    storageAdvice: 'Store below 25°C in the original blister pack.',
    scheduleType: 'Schedule H',
  },
  {
    brandName: 'Allegra 120',
    genericName: 'Fexofenadine Hydrochloride',
    aliases: ['Allegra', 'Allegra 180', 'Fexova 120', 'Fexofenadine 120'],
    category: 'Non-Sedating Antihistamine',
    standardStrengths: ['120mg', '180mg'],
    indications: ['Seasonal allergic rhinitis', 'Sneezing', 'Runny nose', 'Itchy watery eyes', 'Skin itching/hives'],
    adultDosage: '120 mg or 180 mg once daily orally with water. Avoid fruit juices around dosage time.',
    commonSideEffects: ['Headache', 'Mild dizziness', 'Nausea'],
    warnings: ['Do not take with apple, grapefruit, or orange juices as they decrease drug absorption.'],
    storageAdvice: 'Store between 20°C and 25°C.',
    scheduleType: 'OTC',
  },
  {
    brandName: 'Combiflam',
    genericName: 'Ibuprofen + Paracetamol',
    aliases: ['Combiflam Tablet', 'Ibugesic Plus', 'Brufen Plus'],
    category: 'Non-Steroidal Anti-Inflammatory (NSAID) + Analgesic',
    standardStrengths: ['400mg/325mg'],
    indications: ['Musculoskeletal pain', 'Joint inflammation / arthritis', 'Sprains and strains', 'Severe dental pain', 'Fever with inflammation'],
    adultDosage: '1 tablet orally 2-3 times daily strictly after meals with plenty of water.',
    commonSideEffects: ['Gastric irritation', 'Heartburn', 'Nausea', 'Dyspepsia'],
    warnings: [
      'Always take after meals to protect stomach lining.',
      'Avoid in active peptic ulcer disease, severe heart failure, or severe renal impairment.',
      'Do not combine with other NSAIDs like Diclofenac or Naproxen.',
    ],
    storageAdvice: 'Store below 25°C away from moisture.',
    scheduleType: 'Schedule H',
  },
  {
    brandName: 'Atorva 20',
    genericName: 'Atorvastatin Calcium',
    aliases: ['Atorva', 'Atorvastatin 10', 'Atorvastatin 20', 'Lipitor', 'Storvas 20'],
    category: 'Lipid-Lowering Agent (HMG-CoA Reductase Inhibitor / Statin)',
    standardStrengths: ['10mg', '20mg', '40mg', '80mg'],
    indications: ['Hypercholesterolemia (High LDL Cholesterol)', 'Prevention of cardiovascular events and stroke in high-risk patients'],
    adultDosage: '10 mg to 20 mg orally once daily, preferably at bedtime, with or without food.',
    commonSideEffects: ['Myalgia (muscle ache)', 'Mild digestive upset', 'Joint discomfort'],
    warnings: [
      'Report unexplained muscle pain, tenderness, or weakness promptly.',
      'Contraindicated in active liver disease and during pregnancy.',
      'Avoid excessive grapefruit consumption.',
    ],
    storageAdvice: 'Store below 30°C in a dry place.',
    scheduleType: 'Schedule H',
  },
  {
    brandName: 'Ecosprin 75',
    genericName: 'Aspirin (Acetylsalicylic Acid) Enteric Coated',
    aliases: ['Ecosprin', 'Ecosprin 150', 'Disprin Cardio', 'ASA 75'],
    category: 'Antiplatelet Agent (Blood Thinner)',
    standardStrengths: ['75mg', '150mg'],
    indications: ['Prevention of cardiovascular events', 'Secondary prevention of ischemic stroke', 'Post-stent or angioplasty maintenance'],
    adultDosage: '75 mg orally once daily after food. Swallow whole, do not crush or chew enteric coated tablet.',
    commonSideEffects: ['Gastric discomfort', 'Increased tendency to bruise or bleed', 'Mild indigestion'],
    warnings: [
      'Do not discontinue abruptly without cardiologist consent.',
      'Inform dentists and surgeons of aspirin use prior to procedures.',
      'Contraindicated in active bleeding disorders or severe asthma sensitive to salicylates.',
    ],
    storageAdvice: 'Store below 25°C in a cool and dry location.',
    scheduleType: 'Schedule H',
  },
  {
    brandName: 'Shelcal 500',
    genericName: 'Calcium Carbonate + Vitamin D3 (Cholecalciferol)',
    aliases: ['Shelcal', 'Calcirol', 'Cipcal 500', 'Ostocalcium'],
    category: 'Nutritional Supplement (Bone Health)',
    standardStrengths: ['500mg/250IU'],
    indications: ['Calcium and Vitamin D deficiency', 'Osteoporosis prevention and management', 'Post-menopausal bone health'],
    adultDosage: '1 tablet orally once or twice daily after meals.',
    commonSideEffects: ['Constipation', 'Mild flatulence', 'Bloating'],
    warnings: ['Take with adequate water to prevent constipation. Avoid taking concurrently with iron supplements.'],
    storageAdvice: 'Store in a cool dry place protected from sunlight.',
    scheduleType: 'OTC',
  },
  {
    brandName: 'Zifi 200',
    genericName: 'Cefixime Trihydrate',
    aliases: ['Zifi', 'Cefix 200', 'Taxim-O 200', 'Mahacef 200'],
    category: 'Third-Generation Cephalosporin Antibiotic',
    standardStrengths: ['100mg', '200mg'],
    indications: ['Uncomplicated urinary tract infections', 'Otitis media', 'Pharyngitis and tonsillitis', 'Typhoid fever'],
    adultDosage: '200 mg orally twice daily or 400 mg once daily for 5-10 days as directed.',
    commonSideEffects: ['Diarrhea', 'Abdominal pain', 'Loose stools', 'Nausea'],
    warnings: ['Complete full course. Report persistent watery diarrhea to doctor.'],
    storageAdvice: 'Store below 25°C away from heat and direct sunlight.',
    scheduleType: 'Schedule H',
  },
];

export async function seedMedicineDatabase(): Promise<number> {
  try {
    await connectToDatabase();
    const count = await MedicineKnowledge.countDocuments();
    if (count >= VERIFIED_MEDICINES.length) {
      return count;
    }

    for (const med of VERIFIED_MEDICINES) {
      await MedicineKnowledge.findOneAndUpdate(
        { brandName: med.brandName },
        { ...med, isVerified: true },
        { upsert: true, new: true }
      );
    }
    return await MedicineKnowledge.countDocuments();
  } catch (err) {
    console.error('Failed to seed medicine database:', err);
    return 0;
  }
}

export function searchStaticMedicineDatabase(query: string): VerifiedMedicineItem | null {
  if (!query || query.trim().length === 0) return null;
  const cleanQ = query.trim().toLowerCase();

  // 1. Direct brand name match
  const directMatch = VERIFIED_MEDICINES.find(
    m => m.brandName.toLowerCase() === cleanQ || cleanQ.includes(m.brandName.toLowerCase())
  );
  if (directMatch) return directMatch;

  // 2. Alias match
  const aliasMatch = VERIFIED_MEDICINES.find(m =>
    m.aliases?.some(a => a.toLowerCase() === cleanQ || cleanQ.includes(a.toLowerCase()))
  );
  if (aliasMatch) return aliasMatch;

  // 3. Generic salt match
  const saltMatch = VERIFIED_MEDICINES.find(m =>
    m.genericName.toLowerCase().includes(cleanQ) || cleanQ.includes(m.genericName.toLowerCase())
  );
  if (saltMatch) return saltMatch;

  // 4. Token overlap search
  const tokens = cleanQ.split(/[\s\-_/]+/).filter(t => t.length > 2);
  for (const token of tokens) {
    const tokenMatch = VERIFIED_MEDICINES.find(
      m =>
        m.brandName.toLowerCase().includes(token) ||
        m.genericName.toLowerCase().includes(token) ||
        m.aliases?.some(a => a.toLowerCase().includes(token))
    );
    if (tokenMatch) return tokenMatch;
  }

  return null;
}

export function extractDosageNumeric(doseString: string): number | null {
  if (!doseString) return null;
  const match = doseString.match(/(\d+(?:\.\d+)?)\s*(?:mg|mcg|g|ml)/i);
  return match ? parseFloat(match[1]) : null;
}

export interface IPrescriptionComparison {
  status:
    | 'EXACT_MATCH'
    | 'SALT_MATCH_DIFFERENT_BRAND'
    | 'DOSAGE_MISMATCH'
    | 'NOT_PRESCRIBED'
    | 'NO_PRESCRIPTION_LINKED';
  isBrandMatch: boolean;
  isSaltMatch: boolean;
  isDosageMatch: boolean;
  notes: string;
  warning?: string;
}

export function comparePackagingToPrescription(
  scannedBrand: string,
  scannedSalt: string,
  scannedDose: string,
  prescribedDrugName: string,
  prescribedDose: string
): IPrescriptionComparison {
  if (!prescribedDrugName || prescribedDrugName.trim() === '') {
    return {
      status: 'NO_PRESCRIPTION_LINKED',
      isBrandMatch: false,
      isSaltMatch: false,
      isDosageMatch: false,
      notes: 'No active prescription drug selected for cross-comparison.',
    };
  }

  const sBrand = scannedBrand?.toLowerCase().trim() || '';
  const sSalt = scannedSalt?.toLowerCase().trim() || '';
  const pName = prescribedDrugName.toLowerCase().trim();

  // Check verified database for both to know active salts
  const scannedMedInfo = searchStaticMedicineDatabase(sBrand) || searchStaticMedicineDatabase(sSalt);
  const prescMedInfo = searchStaticMedicineDatabase(pName);

  const scannedActiveSalt = scannedMedInfo?.genericName.toLowerCase() || sSalt;
  const prescActiveSalt = prescMedInfo?.genericName.toLowerCase() || pName;

  const isBrandMatch =
    sBrand.includes(pName) ||
    pName.includes(sBrand) ||
    (scannedMedInfo?.aliases?.some(a => a.toLowerCase().includes(pName) || pName.includes(a.toLowerCase())) ?? false);

  const isSaltMatch =
    isBrandMatch ||
    (scannedActiveSalt && prescActiveSalt && (scannedActiveSalt.includes(prescActiveSalt) || prescActiveSalt.includes(scannedActiveSalt)));

  // Dosage comparison
  const scannedDoseNum = extractDosageNumeric(scannedDose);
  const prescDoseNum = extractDosageNumeric(prescribedDose);

  let isDosageMatch = true;
  let dosageMismatchWarning: string | undefined = undefined;

  if (scannedDoseNum !== null && prescDoseNum !== null) {
    if (scannedDoseNum !== prescDoseNum) {
      isDosageMatch = false;
      dosageMismatchWarning = `⚠️ CRITICAL DOSAGE MISMATCH: Prescribed strength is ${prescribedDose}, but packaging indicates ${scannedDose}. Ingesting the wrong dose can lead to treatment failure or toxicity. Do NOT take this medication without consulting your doctor or pharmacist.`;
    }
  }

  if (!isSaltMatch && !isBrandMatch) {
    return {
      status: 'NOT_PRESCRIBED',
      isBrandMatch: false,
      isSaltMatch: false,
      isDosageMatch: false,
      notes: `Scanned medicine "${scannedBrand || 'Unknown'}" does not appear to match prescribed drug "${prescribedDrugName}".`,
      warning: `Caution: This medicine does not match your prescription for ${prescribedDrugName}. Please verify with your doctor or pharmacist.`,
    };
  }

  if (!isDosageMatch) {
    return {
      status: 'DOSAGE_MISMATCH',
      isBrandMatch,
      isSaltMatch: true,
      isDosageMatch: false,
      notes: `Active medicine matches (${prescribedDrugName}), but strength differs (${scannedDose} packaging vs ${prescribedDose} prescribed).`,
      warning: dosageMismatchWarning,
    };
  }

  if (isBrandMatch) {
    return {
      status: 'EXACT_MATCH',
      isBrandMatch: true,
      isSaltMatch: true,
      isDosageMatch: true,
      notes: `Verified: Scanned packaging matches prescribed drug "${prescribedDrugName}" (${prescribedDose}).`,
    };
  }

  return {
    status: 'SALT_MATCH_DIFFERENT_BRAND',
    isBrandMatch: false,
    isSaltMatch: true,
    isDosageMatch: true,
    notes: `Generic Salt Equivalent: Packaging "${scannedBrand}" shares the active ingredient (${scannedMedInfo?.genericName || scannedSalt}) with prescribed drug "${prescribedDrugName}".`,
    warning: 'Note: This appears to be a generic equivalent brand containing the same active ingredient. Ensure your doctor or pharmacist approved generic substitution.',
  };
}

import { ExtractedVitalsResult } from './vitals-extractor';

export interface ClinicalResponseOptions {
  userMessage: string;
  extracted: ExtractedVitalsResult;
  history?: any[];
  messages?: Array<{ role: string; content: string }>;
  category?: string;
}

export function detectLanguage(text: string): 'hindi' | 'english' {
  // Check Devanagari script
  if (/[\u0900-\u097F]/.test(text)) return 'hindi';

  const lower = text.toLowerCase();
  // Use strict word boundaries so "thanks" does NOT match "tha" or "hair" does NOT match "hai"
  const hinglishWords =
    /\b(mera|meri|mere|mujhe|mujhko|aaj|kal|tha|thi|the|hai|hain|ho|hun|hoon|kya|kyu|kyon|kaise|kaisa|kaisi|karein|karu|karun|karna|dard|bukhar|bukhaar|sar|sir|bohot|bahut|tez|raat|subah|din|se|khana|khau|khaun|piye|peena|pet|sine|seene|saans|gala|thakan|chakkar|ulti|kuch|bhi|nahi|nhi|haan|han|theek|thik|accha|achha|shukriya|dhanyawad|namaste|dawa|dawai|goli|madad|batao|bataiye|lag|raha|rahi|rahe|aaya|aayi|hua|hui|chahiye|sakta|sakti)\b/i;

  return hinglishWords.test(lower) ? 'hindi' : 'english';
}

function isPureThanksOrAck(lower: string): boolean {
  const cleaned = lower.replace(/[.,!?🙏👍😊❤️\s]+/g, ' ').trim();
  const ackRegex =
    /^(ok|okay|k|kk|thanks|thank you|thank u|thx|ty|ok thanks|okay thanks|ok thank you|thanks a lot|thank you very much|got it|understood|alright|cool|great|nice|fine|theek hai|thik hai|ok theek hai|accha|achha|accha theek hai|shukriya|dhanyawad|dhanyavaad|bahut shukriya|ok bye|bye|goodbye|see you|good night|take care)$/i;
  return ackRegex.test(cleaned);
}

function isPureGreeting(lower: string): boolean {
  const cleaned = lower.replace(/[.,!?🙏👋😊\s]+/g, ' ').trim();
  const greetRegex =
    /^(hi|hii|hiii|hello|hey|helo|namaste|namaskar|good morning|good afternoon|good evening|howdy|greetings|salaam|salam|assalam alaikum|hi medora|hello medora|hey medora)$/i;
  return greetRegex.test(cleaned);
}

export function generateClinicalResponse(options: ClinicalResponseOptions): string {
  const { userMessage, extracted, messages = [] } = options;
  const trimmed = (userMessage || '').trim();
  const lower = trimmed.toLowerCase();

  // Inherit recent language preference if message is ambiguous like "ok"
  let lang = detectLanguage(trimmed);
  if (trimmed.split(/\s+/).length <= 3 && lang === 'english') {
    const prevUser = [...messages].reverse().find((m) => m.role === 'user' && m.content !== userMessage);
    if (prevUser && detectLanguage(prevUser.content) === 'hindi' && /shukriya|dhanyawad|theek|thik|accha|namaste/i.test(lower)) {
      lang = 'hindi';
    }
  }
  const isHindi = lang === 'hindi';

  const vitals = extracted.vitals;
  const symptoms = vitals.symptoms || [];

  // 1. Conversational Greetings
  if (isPureGreeting(lower) && !extracted.hasVitals) {
    if (isHindi) {
      return (
        `Namaste! Main **Medora** hoon, aapka bilingual AI medical assistant.\n\n` +
        `Aap mujhse Hindi, Hinglish ya English me bolkar ya likhkar apne lakshan (symptoms), BP, Sugar, Bukhar, ya kisi bhi swasthya samasya ke baare me pooch sakte hain. Main aapki readings automatically aapke Health Tracker me save bhi kar dunga.\n\n` +
        `Aaj aap kaisa mehsus kar rahe hain?\n\n` +
        `[CATEGORY: General/Unknown]`
      );
    }
    return (
      `Hello! I am **Medora**, your bilingual AI medical assistant.\n\n` +
      `You can speak or type in English, Hindi, or Hinglish to describe any symptoms, share vital readings (BP, glucose, temperature, SpO2, weight), or ask general health questions. I will also automatically log your reported vitals into your Health Tracker.\n\n` +
      `How are you feeling today?\n\n` +
      `[CATEGORY: General/Unknown]`
    );
  }

  // 2. Conversational Acknowledgements & Thanks
  if (isPureThanksOrAck(lower) && !extracted.hasVitals) {
    if (isHindi) {
      return (
        `Aapka swagat hai! 😊 Apna dhyan rakhein, samay par aaram karein aur paryapt paani piyein.\n\n` +
        `Agar aapko dobara kisi lakshan ke baare me baat karni ho ya koi nayi health reading (BP, fever, sugar) note karani ho, toh main hamesha yahan hoon.\n\n` +
        `[CATEGORY: General/Unknown]`
      );
    }
    return (
      `You're very welcome! 😊 Take good care of yourself, stay hydrated, and rest well.\n\n` +
      `Whenever you'd like to share a new reading, follow up on symptoms, or ask another health question, I'm right here.\n\n` +
      `[CATEGORY: General/Unknown]`
    );
  }

  // 3. Emergency Red Flags Check
  const hasEmergency =
    symptoms.includes('Chest Pain') ||
    symptoms.includes('Shortness of Breath') ||
    /chest\s*pain|sine\s*me\s*dard|seene\s*me\s*dard|chhati\s*me\s*dard|heart\s*attack|shortness\s*of\s*breath|saans\s*phool|saans\s*lene\s*me|breathing\s*difficult|unconscious|behosh|fainting|paralysis|sunn\s*hona|lakwa/i.test(
      lower
    );

  // 4. Category Classification
  let category = 'General/Unknown';
  if (vitals.bloodPressure || /bp|blood\s*pressure|hypertension|chest|cardio|heart|sine|dhadkan/i.test(lower)) {
    category = 'Cardio (Heart/Blood Pressure)';
  } else if (
    vitals.bodyTemperature ||
    symptoms.includes('Fever') ||
    symptoms.includes('Cough') ||
    symptoms.includes('Cold & Congestion') ||
    symptoms.includes('Sore Throat') ||
    /fever|bukhar|temperature|cold|khansi|cough|zukham|gala/i.test(lower)
  ) {
    category = 'Fever/Cold (General Medicine/Infections)';
  } else if (
    symptoms.includes('Headache') ||
    symptoms.includes('Dizziness') ||
    /migraine|sar\s*(me\s*)?dard|sir\s*(me\s*)?dard|headache|chakkar/i.test(lower)
  ) {
    category = 'Neurology (Brain/Nerves)';
  } else if (vitals.bloodGlucose || /sugar|glucose|diabetes|madhumeh/i.test(lower)) {
    category = 'Cardio (Heart/Blood Pressure)';
  } else if (
    symptoms.includes('Stomach Pain & Acidity') ||
    symptoms.includes('Nausea & Vomiting') ||
    symptoms.includes('Diarrhea') ||
    /pet\s*(me\s*)?dard|stomach|acidity|gas|ulti|vomit|dast|loose\s*motion/i.test(lower)
  ) {
    category = 'Gastrointestinal (Stomach/Digestion)';
  } else if (symptoms.includes('Joint Pain') || /joint|ghutna|knee|bone|back\s*pain|kamar/i.test(lower)) {
    category = 'Bones (Orthopedics)';
  } else if (symptoms.includes('Skin Rash') || /rash|skin|khujli|allergy|skin/i.test(lower)) {
    category = 'Dermatology (Skin)';
  }

  // 5. Build Specific, Non-Repetitive Clinical Analysis
  const parts: string[] = [];

  if (hasEmergency) {
    parts.push(
      isHindi
        ? `🚨 **ATYANT MAHATVAPURNA CHEETAWANI (EMERGENCY NOTICE):**\nAapke bataye gaye lakshan (jaise chhati me dard, saans lene me takleef, ya behoshi) serious medical emergency ho sakte hain. Kripya intezar na karein—turant **112** par call karein ya nazdeeki emergency hospital jayein.`
        : `🚨 **CRITICAL EMERGENCY NOTICE:**\nSymptoms such as chest pain, acute shortness of breath, or fainting require immediate emergency evaluation. Please do not wait—**dial 112 immediately** or visit the nearest emergency department.`
    );
  }

  const findings: string[] = [];
  const careSteps: string[] = [];
  let doctorWarning = '';

  // Blood Pressure
  if (vitals.bloodPressure?.systolic && vitals.bloodPressure?.diastolic) {
    const { systolic, diastolic } = vitals.bloodPressure;
    let stage = 'Normal (<120/80 mmHg)';
    if (systolic >= 180 || diastolic >= 120) stage = 'Hypertensive Crisis (Seek Immediate Care)';
    else if (systolic >= 140 || diastolic >= 90) stage = 'Stage 2 Hypertension (High BP)';
    else if (systolic >= 130 || diastolic >= 80) stage = 'Stage 1 Hypertension';
    else if (systolic >= 120 && diastolic < 80) stage = 'Elevated Blood Pressure';
    else if (systolic < 90 || diastolic < 60) stage = 'Hypotension (Low BP)';

    findings.push(
      isHindi
        ? `• **Blood Pressure (${systolic}/${diastolic} mmHg):** Yeh reading **${stage}** darshati hai.`
        : `• **Blood Pressure (${systolic}/${diastolic} mmHg):** This falls under **${stage}**.`
    );

    if (systolic >= 130 || diastolic >= 80) {
      careSteps.push(
        isHindi ? `**Namak & Caffeine Kam Karein:** Namkeen cheezein, achar, coffee aur stress se door rahein.` : `**Reduce Sodium & Caffeine:** Avoid salty foods, coffee, and stressful activity.`,
        isHindi ? `**Dobara Jaanch:** 1–2 ghante shant baithne ke baad BP dobara check karein.` : `**Re-check Later:** Sit quietly for 10–15 minutes and re-measure your BP in 1–2 hours.`
      );
      doctorWarning = isHindi
        ? `Agar BP 160/100 se upar rahe, ya tez sar dard, dhundhla dikhna, ya chhati me dard ho toh turant doctor ko dikhayein.`
        : `Consult a doctor promptly if BP stays above 160/100 mmHg or is accompanied by chest pain, vision changes, or severe headache.`;
    } else if (systolic < 90 || diastolic < 60) {
      careSteps.push(
        isHindi ? `**Hydration & Electrolytes:** Paani, nimbu paani ya ORS piyein aur achanak khade hone se bachein.` : `**Hydrate Slowly:** Drink water or an oral electrolyte solution and stand up gradually to prevent dizziness.`
      );
    }
  }

  // Pulse
  if (vitals.bloodPressure?.pulse) {
    const p = vitals.bloodPressure.pulse;
    findings.push(
      isHindi
        ? `• **Pulse / Heart Rate (${p} bpm):** Resting heart rate aam taur par 60–100 bpm hoti hai.`
        : `• **Pulse Rate (${p} bpm):** Standard resting adult heart rate ranges from 60–100 bpm.`
    );
  }

  // Fever / Temperature
  if (vitals.bodyTemperature?.value || symptoms.includes('Fever')) {
    const tempVal = vitals.bodyTemperature?.value;
    const unit = vitals.bodyTemperature?.unit || 'F';
    findings.push(
      tempVal
        ? isHindi
          ? `• **Body Temperature (${tempVal}°${unit}):** ${
              (unit === 'F' && tempVal >= 100.4) || (unit === 'C' && tempVal >= 38)
                ? 'Yeh bukhar (fever) darshata hai—sharir kisi infection se lad raha ho sakta hai.'
                : 'Halka badha hua tapman (mild elevation) hai.'
            }`
          : `• **Body Temperature (${tempVal}°${unit}):** ${
              (unit === 'F' && tempVal >= 100.4) || (unit === 'C' && tempVal >= 38)
                ? 'This indicates a clinical fever, often a response to infection.'
                : 'This is a mild temperature elevation.'
            }`
        : isHindi
        ? `• **Bukhar (Fever):** Aapne bukhar report kiya hai; regular thermometer se tapman check karte rahein.`
        : `• **Reported Fever:** Keep monitoring your temperature with a thermometer every 4–6 hours.`
    );

    careSteps.push(
      isHindi ? `**Fluids & Hydration:** Paani, nariyal paani, soup ya ORS lagatar thoda-thoda piyein.` : `**Stay Hydrated:** Drink plenty of water, clear broths, herbal tea, or oral rehydration fluids.`,
      isHindi ? `**Thandi Patti & Aaram:** Halke kapde pehnein, mathhe par gungune/saade paani ki patti rakhein aur poora aaram karein.` : `**Rest & Cooling:** Wear light breathable clothing, rest well, and use a lukewarm damp cloth on the forehead if uncomfortable.`
    );
    doctorWarning =
      doctorWarning ||
      (isHindi
        ? `Agar bukhar 103°F se upar jaye, 3 din se zyada rahe, ya saans phoolne / rash / tez gardan dard ho toh doctor se milein.`
        : `See a doctor if fever exceeds 103°F (39.4°C), lasts longer than 3 days, or comes with severe headache, rash, or breathing difficulty.`);
  }

  // Blood Glucose
  if (vitals.bloodGlucose?.value) {
    const g = vitals.bloodGlucose.value;
    const ctx = vitals.bloodGlucose.context;
    findings.push(
      isHindi
        ? `• **Blood Sugar (${g} mg/dL, ${ctx}):** Normal fasting range 70–99 mg/dL aur khane ke 2 ghante baad <140 mg/dL hoti hai.`
        : `• **Blood Glucose (${g} mg/dL, ${ctx}):** Typical targets are 70–99 mg/dL fasting and <140 mg/dL 2 hours post-meal.`
    );
    careSteps.push(
      g < 70
        ? isHindi
          ? `**Low Sugar Turant Upay:** 15g fast-acting sugar (jaise 1 chammach cheeni/glucose paani ya juice) lein aur 15 minute baad dobara check karein.`
          : `**Treat Low Blood Sugar Immediately:** Consume 15g of fast-acting carbs (fruit juice or glucose tablets) and recheck in 15 minutes.`
        : isHindi
        ? `**Balanced Diet & Walk:** Refined sugar aur maide se bachein, fiber-rich khana lein aur doctor ki salah se halka walk karein.`
        : `**Balanced Nutrition:** Prioritize high-fiber whole foods, lean protein, and adequate water while avoiding sugary beverages.`
    );
  }

  // SpO2
  if (vitals.oxygenSaturation?.spo2) {
    const o2 = vitals.oxygenSaturation.spo2;
    findings.push(
      isHindi
        ? `• **Oxygen Level / SpO2 (${o2}%):** Normal oxygen saturation 95%–100% hota hai.`
        : `• **Oxygen Saturation / SpO2 (${o2}%):** Healthy levels are typically 95%–100%.`
    );
    if (o2 < 94) {
      doctorWarning = isHindi
        ? `SpO2 94% se kam hona chinta ka vishay hai. Seedhe baith kar gehri saans lein aur turant doctor ya 112 se sampark karein.`
        : `An SpO2 below 94% requires urgent medical evaluation. Sit upright and seek prompt medical care (or dial 112 if below 90% or feeling breathless).`;
    }
  }

  // Headache / Dizziness
  if (symptoms.includes('Headache') || symptoms.includes('Dizziness')) {
    findings.push(
      isHindi
        ? `• **${symptoms.filter((s) => s === 'Headache' || s === 'Dizziness').join(' & ')}:** Tension, dehydration, neend ki kami, ya badhe hue BP ki wajah se aisa ho sakta hai.`
        : `• **${symptoms.filter((s) => s === 'Headache' || s === 'Dizziness').join(' & ')}:** Common triggers include dehydration, eye strain, stress, lack of sleep, or blood pressure changes.`
    );
    careSteps.push(
      isHindi ? `**Screen Break & Shant Kamra:** Mobile/laptop screen se door rahein aur shant, kam roshni wale kamre me aaram karein.` : `**Rest in a Quiet, Dim Room:** Reduce bright lights and screen time while resting comfortably.`
    );
  }

  // Cough / Cold / Sore Throat
  if (symptoms.includes('Cough') || symptoms.includes('Cold & Congestion') || symptoms.includes('Sore Throat')) {
    findings.push(
      isHindi
        ? `• **Respiratory Symptoms (${symptoms.filter((s) => ['Cough', 'Cold & Congestion', 'Sore Throat'].includes(s)).join(', ')}):** Yeh aam viral infection, weather change ya gale me kharash ki wajah se ho sakte hain.`
        : `• **Respiratory Symptoms (${symptoms.filter((s) => ['Cough', 'Cold & Congestion', 'Sore Throat'].includes(s)).join(', ')}):** Often linked to seasonal viral infections or upper-airway irritation.`
    );
    careSteps.push(
      isHindi ? `**Bhaap aur Gungune Paani ke Garare:** Din me 2 baar steam lein aur halka namak mila kar gungune paani se gargle karein.` : `**Steam & Warm Salt-Water Gargles:** Use steam inhalation for congestion and warm salt-water gargles to soothe throat irritation.`
    );
  }

  // Stomach / GI
  if (symptoms.includes('Stomach Pain & Acidity') || symptoms.includes('Nausea & Vomiting') || symptoms.includes('Diarrhea')) {
    findings.push(
      isHindi
        ? `• **Pet / Digestion Symptoms (${symptoms.filter((s) => ['Stomach Pain & Acidity', 'Nausea & Vomiting', 'Diarrhea'].includes(s)).join(', ')}):** Acidity, indigestion, ya stomach infection ke karan pet me takleef ho sakti hai.`
        : `• **Digestive Symptoms (${symptoms.filter((s) => ['Stomach Pain & Acidity', 'Nausea & Vomiting', 'Diarrhea'].includes(s)).join(', ')}):** Could relate to gastritis, acidity, or a mild gastrointestinal upset.`
    );
    careSteps.push(
      isHindi ? `**Halka Khana & ORS:** Tel-masale wale khane se bachein; moong dal khichdi, dahi, kela ya ORS ghol thoda-thoda lein.` : `**Bland Diet & Hydration:** Stick to light foods (rice, toast, bananas, yogurt) and sip ORS or plain water slowly.`
    );
  }

  // Weight
  if (vitals.weight?.value) {
    findings.push(
      isHindi
        ? `• **Body Weight (${vitals.weight.value} kg):** Aapka wazan Health Tracker me record ho gaya hai taaki trend dekha ja sake.`
        : `• **Body Weight (${vitals.weight.value} kg):** Logged to help track longitudinal health trends.`
    );
  }

  // Medications mentioned
  if (vitals.medicationsMentioned && vitals.medicationsMentioned.length > 0) {
    findings.push(
      isHindi
        ? `• **Dawa Note Ki Gayi (${vitals.medicationsMentioned.join(', ')}):** Koi bhi dawa doctor ke bataye dose ke hisaab se hi lein aur khali pet painkiller na lein.`
        : `• **Medication Noted (${vitals.medicationsMentioned.join(', ')}):** Always follow your doctor's or label dosage instructions and avoid taking extra doses without guidance.`
    );
  }

  // Assemble Response
  if (findings.length > 0 || extracted.hasVitals) {
    parts.push(
      isHindi
        ? `Main samajh sakta hoon—aaiye aapki health details ko dekhte hain.`
        : `I understand—let's review the health details you shared.`
    );

    if (findings.length > 0) {
      parts.push(`\n\n### 🩺 ${isHindi ? 'Health Summary & Meaning' : 'Clinical Assessment & Meaning'}\n${findings.join('\n')}`);
    }

    if (extracted.hasVitals) {
      const summaryItems = [
        vitals.bloodPressure?.systolic ? `BP: ${vitals.bloodPressure.systolic}/${vitals.bloodPressure.diastolic} mmHg` : null,
        vitals.bloodPressure?.pulse ? `Pulse: ${vitals.bloodPressure.pulse} bpm` : null,
        vitals.bodyTemperature?.value ? `Temp: ${vitals.bodyTemperature.value}°${vitals.bodyTemperature.unit}` : null,
        vitals.bloodGlucose?.value ? `Sugar: ${vitals.bloodGlucose.value} mg/dL` : null,
        vitals.oxygenSaturation?.spo2 ? `SpO2: ${vitals.oxygenSaturation.spo2}%` : null,
        vitals.weight?.value ? `Weight: ${vitals.weight.value} kg` : null,
        symptoms.length > 0 ? `Symptoms: ${symptoms.join(', ')}` : null,
        vitals.duration ? `Duration: ${vitals.duration}` : null,
      ]
        .filter(Boolean)
        .join(' • ');

      parts.push(
        isHindi
          ? `\n\n✅ **Health Tracker Updated:** Maine yeh vivaran (**${summaryItems}**) aapke Health Tracker me record kar diya hai.`
          : `\n\n✅ **Health Tracker Updated:** I have automatically logged (**${summaryItems}**) into your Health Tracker.`
      );
    }

    if (careSteps.length > 0) {
      const uniqueSteps = Array.from(new Set(careSteps)).slice(0, 4);
      parts.push(
        `\n\n### 💡 ${isHindi ? 'Dhyan Rakhne Yogya Baatein' : 'Practical Self-Care Steps'}\n` +
          uniqueSteps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')
      );
    }

    if (doctorWarning) {
      parts.push(`\n\n⚠️ **${isHindi ? 'Doctor se kab milein' : 'When to Consult a Doctor'}:** ${doctorWarning}`);
    }
  } else {
    // Conversational / Follow-up question without new numeric vitals or recognized symptom keyword
    const isFoodQuestion = /eat|food|diet|khana|khau|khaun|drink|piye|peena|paani/i.test(lower);
    const isMedicineQuestion = /medicine|tablet|pill|dawa|dawai|goli|paracetamol|crocin/i.test(lower);
    const prevAssistantOrUser = messages
      .slice(0, -1)
      .map((m) => m.content.toLowerCase())
      .join(' ');

    if (isFoodQuestion) {
      if (/fever|bukhar|101|102|100/.test(prevAssistantOrUser)) {
        parts.push(
          isHindi
            ? `Bukhar ke dauran halka, garam aur jaldi pachne wala khana behtar rehta hai:\n\n1. **Liquids:** Gunguna paani, nariyal paani, dal ka paani, vegetable soup ya ORS.\n2. **Halka Bhojan:** Moong dal khichdi, daliya, oats, uble hue chawal ya kela.\n3. **Parhez:** Thanda paani, cold drinks, fried/spicy khana aur bahar ka junk food avoid karein.`
            : `During a fever, light, warm, easily digestible foods and fluids work best:\n\n1. **Hydration:** Warm water, coconut water, clear vegetable/lentil soups, or ORS.\n2. **Light Meals:** Soft khichdi, oatmeal, bananas, boiled rice, or toast.\n3. **Avoid:** Ice-cold drinks, heavy fried foods, and spicy meals.`
        );
      } else {
        parts.push(
          isHindi
            ? `Swasth aur balanced diet ke liye:\n\n1. Ghar ka bana halka khana (dal, chawal, roti, hari sabziyan aur salad) lein.\n2. Din bhar me 7–8 glass paani piyein.\n3. Zyada namak, cheeni, aur fried khane se bachein.\n\nAgar aap kisi khaas bimari (jaise sugar, BP ya pet dard) ke liye diet pooch rahe hain, toh kripya batayein!`
            : `For general wellness, focus on:\n\n1. Freshly cooked balanced meals (whole grains, lentils, seasonal vegetables, and fruits).\n2. Consistent hydration throughout the day.\n3. Limiting excess salt, refined sugar, and deep-fried foods.\n\nLet me know if you're asking about diet for a specific condition like fever, BP, or diabetes!`
        );
      }
    } else if (isMedicineQuestion) {
      parts.push(
        isHindi
          ? `Main ek AI medical assistant hoon, isliye main kisi dawa ki prescription nahi de sakta.\n\nKisi bhi dawa ko lene se pehle apne doctor ya pharmacist se sahi dose aur duration zaroor poochein—khaaskar agar aapko BP, diabetes, liver/kidney ya allergy ki samasya ho. Aap mujhe apne lakshan bata sakte hain taaki main surakshit care tips de sakoon.`
          : `As an AI health assistant, I cannot prescribe medications or recommend specific dosages.\n\nPlease check with a licensed doctor or pharmacist before starting any medicine, especially if you have underlying conditions or take regular prescriptions. Feel free to share your symptoms so I can explain general self-care and warning signs.`
      );
    } else {
      parts.push(
        isHindi
          ? `Maine aapka sandesh padha ("${trimmed.slice(0, 80)}"). Aapki behtar madad karne ke liye, kya aap thoda aur bata sakte hain?\n\n• Aapko kaun se lakshan (symptoms) ho rahe hain aur kab se hain?\n• Kya aapne apna **BP, Bukhar (Temperature), ya Sugar** check kiya hai?\n\nAap Hindi, Hinglish ya English me likh ya bol sakte hain.`
          : `I received your message ("${trimmed.slice(0, 80)}"). To give you the most relevant health guidance, could you share a bit more detail?\n\n• What specific symptoms are you experiencing, and since when?\n• Have you measured any recent vitals such as **blood pressure, temperature, or blood sugar**?\n\nFeel free to reply in English, Hindi, or Hinglish.`
      );
    }
  }

  parts.push(
    `\n\n*Medora is an AI medical assistant providing health tracking and general guidance. Always consult a qualified doctor for medical diagnosis or treatment.*`
  );
  parts.push(`\n\n[CATEGORY: ${category}]`);

  return parts.join('');
}

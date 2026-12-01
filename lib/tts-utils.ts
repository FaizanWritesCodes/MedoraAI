export interface SpeechSegment {
  voice: 'Lekha' | 'Rishi';
  lang: 'hi' | 'en';
  text: string;
}

export interface NeuralVoicePlan {
  voice: 'hi-IN-SwaraNeural' | 'en-IN-NeerjaExpressiveNeural';
  lang: 'hi' | 'en';
  spokenText: string;
}

/**
 * High-frequency Hinglish -> Devanagari phonetic lexicon so both hi-IN-SwaraNeural
 * and offline Lekha pronounce Hindi words with authentic vowel matras & cadence.
 */
const HINGLISH_TO_DEVANAGARI: Record<string, string> = {
  namaste: 'नमस्ते',
  namaskar: 'नमस्कार',
  aap: 'आप',
  aapka: 'आपका',
  aapko: 'आपको',
  aapki: 'आपकी',
  aapke: 'आपके',
  mujhe: 'मुझे',
  mujhko: 'मुझको',
  mera: 'मेरा',
  meri: 'मेरी',
  mere: 'मेरे',
  main: 'मैं',
  hum: 'हम',
  hamara: 'हमारा',
  hamare: 'हमारे',
  humare: 'हमारे',
  hai: 'है',
  hain: 'हैं',
  tha: 'था',
  thi: 'थी',
  the: 'थे',
  ho: 'हो',
  hun: 'हूँ',
  hoon: 'हूँ',
  raha: 'रहा',
  rahi: 'रही',
  rahe: 'रहे',
  kya: 'क्या',
  kyu: 'क्यों',
  kyun: 'क्यों',
  kyon: 'क्यों',
  kaise: 'कैसे',
  kaisa: 'कैसा',
  kaisi: 'कैसी',
  kab: 'कब',
  kitne: 'कितने',
  din: 'दिन',
  dino: 'दिनों',
  raat: 'रात',
  subah: 'सुबह',
  shaam: 'शाम',
  se: 'से',
  me: 'में',
  mein: 'में',
  ko: 'को',
  ka: 'का',
  ki: 'की',
  ke: 'के',
  aur: 'और',
  ya: 'या',
  par: 'पर',
  lekin: 'लेकिन',
  bhi: 'भी',
  nahi: 'नहीं',
  nhi: 'नहीं',
  haan: 'हाँ',
  han: 'हाँ',
  ji: 'जी',
  theek: 'ठीक',
  thik: 'ठीक',
  accha: 'अच्छा',
  achha: 'अच्छा',
  shukriya: 'शुक्रिया',
  dhanyawad: 'धन्यवाद',
  swagat: 'स्वागत',
  kripya: 'कृपया',
  dhyan: 'ध्यान',
  rakhein: 'रखें',
  rakhe: 'रखें',
  rakhna: 'रखना',
  aaram: 'आराम',
  karein: 'करें',
  kare: 'करें',
  kar: 'कर',
  karo: 'करो',
  karna: 'करना',
  kijiye: 'कीजिए',
  piyein: 'पिएं',
  piyo: 'पियो',
  peena: 'पीना',
  peene: 'पीने',
  paani: 'पानी',
  pani: 'पानी',
  khana: 'खाना',
  khane: 'खाने',
  khayein: 'खाएं',
  khau: 'खाऊं',
  halka: 'हल्का',
  halki: 'हल्की',
  tez: 'तेज़',
  bohot: 'बहुत',
  bahut: 'बहुत',
  zyada: 'ज़्यादा',
  jyada: 'ज़्यादा',
  kam: 'कम',
  thoda: 'थोड़ा',
  thodi: 'थोड़ी',
  bukhar: 'बुखार',
  bukhaar: 'बुखार',
  dard: 'दर्द',
  sar: 'सर',
  sir: 'सिर',
  pet: 'पेट',
  gala: 'गला',
  gale: 'गले',
  kharash: 'खराश',
  saans: 'सांस',
  chakkar: 'चक्कर',
  thakan: 'थकान',
  thakaan: 'थकान',
  kamzori: 'कमज़ोरी',
  khansi: 'खांसी',
  khaansi: 'खांसी',
  zukham: 'ज़ुकाम',
  jukham: 'ज़ुकाम',
  ulti: 'उल्टी',
  jalan: 'जलन',
  khujli: 'खुजली',
  dast: 'दस्त',
  neend: 'नींद',
  dawa: 'दवा',
  dawai: 'दवाई',
  goli: 'गोली',
  swasthya: 'स्वास्थ्य',
  aswasth: 'अस्वस्थ',
  lakshan: 'लक्षण',
  samasya: 'समस्या',
  zaroor: 'ज़रूर',
  zaroorat: 'ज़रूरत',
  turant: 'तुरंत',
  samay: 'समय',
  salah: 'सलाह',
  sampark: 'संपर्क',
  bataiye: 'बताइए',
  batao: 'बताओ',
  liya: 'लिया',
  liye: 'लिए',
  diya: 'दिया',
  hua: 'हुआ',
  hui: 'हुई',
  hue: 'हुए',
  sakta: 'सकता',
  sakti: 'सकती',
  sakte: 'सकते',
  chahiye: 'चाहिए',
  agar: 'अगर',
  toh: 'तो',
  sab: 'सब',
  kuch: 'कुछ',
  yeh: 'यह',
  ye: 'ये',
  woh: 'वह',
  abhi: 'अभी',
  aaj: 'आज',
  kal: 'कल',
  parson: 'परसों',
  roz: 'रोज़',
  madad: 'मदद',
  bura: 'बुरा',
  chinta: 'चिंता',
  sunkar: 'सुनकर',
  mehsus: 'महसूस',
  samajh: 'समझ',
  lag: 'लग',
  milein: 'मिलें',
  dikhayein: 'दिखाएं',
  bachein: 'बचें',
  jaanch: 'जांच',
  dobara: 'दोबारा',
  namak: 'नमक',
  cheeni: 'चीनी',
  maida: 'मैदा',
  dahi: 'दही',
  kela: 'केला',
  nariyal: 'नारियल',
  gungune: 'गुंगुने',
  gunguna: 'गुंगुना',
  garam: 'गर्म',
  thanda: 'ठंडा',
  shant: 'शांत',
  kamre: 'कमरे',
  nazdeeki: 'नज़दीकी',
  pehle: 'पहले',
  baad: 'बाद',
  sath: 'साथ',
  saath: 'साथ',
  bina: 'बिना',
  khali: 'खाली',
  bhukha: 'भूखा',
  paryapt: 'पर्याप्त',
  lagatar: 'लगातार',
  kabhi: 'कभी',
  baat: 'बात',
  pooch: 'पूछ',
  poochein: 'पूछें',
  likh: 'लिख',
  bol: 'बोल',
  dekh: 'देख',
  dekhein: 'देखें',
  jaise: 'जैसे',
  wajah: 'वजह',
  karan: 'कारण',
  taraf: 'तरफ',
  upar: 'ऊपर',
  neeche: 'नीचे',
  behtar: 'बेहतर',
  sahi: 'सही',
  poora: 'पूरा',
  apna: 'अपना',
  apne: 'अपने',
  apni: 'अपनी',
  kisi: 'किसी',
  iske: 'इसके',
  yahan: 'यहाँ',
  wahan: 'वहाँ',
  sone: 'सोने',
  karne: 'करने',
  dene: 'देने',
  lene: 'लेने',
  hone: 'होने',
  jaane: 'जाने',
  aane: 'आने',
  wala: 'वाला',
  wali: 'वाली',
  wale: 'वाले',
  aise: 'ऐसे',
  jaayega: 'जाएगा',
  jayega: 'जाएगा',
  save: 'सेव',
};

/**
 * Strip markdown/tags and expand clinical shorthand so TTS speaks fluidly
 * without pausing at decimal dots or reading raw symbols.
 */
export function normalizeForSpeech(input: string): string {
  return (input || '')
    .replace(/\[VITALS_SYNCED:\s*[\s\S]*$/gi, '')
    .replace(/\[CATEGORY:\s*.*?\]/gi, '')
    .replace(/\[SYSTEM NOTICE:[\s\S]*?\]/gi, '')
    .replace(/\[LANGUAGE DIRECTIVE:[\s\S]*?\]/gi, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-•*]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/_/g, ' ')
    .replace(/(\d{2,3})\s*\/\s*(\d{2,3})\s*(?:mmhg)?/gi, '$1 over $2')
    .replace(/\bmmHg\b/gi, '')
    .replace(/(\d+(?:\.\d+)?)\s*°\s*F\b/gi, '$1 degrees Fahrenheit')
    .replace(/(\d+(?:\.\d+)?)\s*°\s*C\b/gi, '$1 degrees Celsius')
    .replace(/\bmg\/dL\b/gi, 'milligrams per deciliter')
    .replace(/\bSpO2\b/gi, 'oxygen saturation')
    .replace(/\bBP\b/g, 'blood pressure')
    .replace(/\bbpm\b/gi, 'beats per minute')
    .replace(/\bkg\b/gi, 'kilograms')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Prepares text for a single unified Neural Voice:
 * - Devanagari or Hinglish -> converts Hindi words to Devanagari and routes to hi-IN-SwaraNeural
 *   (speaks both authentic Hindi matras and English medical words naturally in one voice).
 * - Pure English -> routes to en-IN-NeerjaExpressiveNeural.
 */
export function prepareNeuralVoicePlan(rawText: string): NeuralVoicePlan {
  const clean = normalizeForSpeech(rawText);
  if (!clean) {
    return { voice: 'en-IN-NeerjaExpressiveNeural', lang: 'en', spokenText: '' };
  }

  let hindiWordHits = /[\u0900-\u097F]/.test(clean) ? 2 : 0;
  const tokens = clean.split(/\s+/);
  const converted = tokens.map((tok) => {
    if (/[\u0900-\u097F]/.test(tok)) {
      hindiWordHits++;
      return tok;
    }
    const stripped = tok.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
    if (stripped && HINGLISH_TO_DEVANAGARI[stripped]) {
      hindiWordHits++;
      const lead = tok.match(/^[^a-z0-9]*/i)?.[0] || '';
      const trail = tok.match(/[^a-z0-9]*$/i)?.[0] || '';
      return `${lead}${HINGLISH_TO_DEVANAGARI[stripped]}${trail}`;
    }
    return tok;
  });

  if (hindiWordHits > 0) {
    return {
      voice: 'hi-IN-SwaraNeural',
      lang: 'hi',
      spokenText: converted.join(' '),
    };
  }

  return {
    voice: 'en-IN-NeerjaExpressiveNeural',
    lang: 'en',
    spokenText: clean,
  };
}

/**
 * Offline macOS fallback segmenter (Lekha for Hindi + Rishi for English),
 * smoothed into <= 3 runs for rapid synthesis when neural Edge TTS is offline.
 */
export function segmentBilingualSpeech(rawText: string): SpeechSegment[] {
  const plan = prepareNeuralVoicePlan(rawText);
  if (!plan.spokenText) return [];

  const tokens = plan.spokenText.split(/\s+/);
  const resolved: Array<{ lang: 'hi' | 'en'; spoken: string }> = [];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (/[\u0900-\u097F]/.test(tok)) {
      resolved.push({ lang: 'hi', spoken: tok });
    } else if (/^\d+(?:\.\d+)?[.,!?;:]*$/.test(tok)) {
      const prev = resolved[resolved.length - 1]?.lang;
      resolved.push({ lang: prev || plan.lang, spoken: tok });
    } else {
      resolved.push({ lang: 'en', spoken: tok });
    }
  }

  const segments: SpeechSegment[] = [];
  for (const item of resolved) {
    const voice: 'Lekha' | 'Rishi' = item.lang === 'hi' ? 'Lekha' : 'Rishi';
    const last = segments[segments.length - 1];
    if (last && last.lang === item.lang) {
      last.text = `${last.text} ${item.spoken}`;
    } else {
      segments.push({ voice, lang: item.lang, text: item.spoken });
    }
  }

  return segments;
}

/**
 * Splits streaming assistant text into speakable clauses early (on sentence endings OR
 * commas/colons once >= 24 chars) to minimize Time-to-First-Audio while avoiding decimal splits.
 */
export function extractSpeakableClauses(cleanText: string): { clauses: string[]; consumedLength: number } {
  const regex = /[^.!?\n,;]+(?:(?<!\d)\.(?!\d)|[!?]|\n|[,;](?=\s))+/g;
  const clauses: string[] = [];
  let match: RegExpExecArray | null;
  let lastEnd = 0;
  let buffer = '';

  while ((match = regex.exec(cleanText)) !== null) {
    const candidate = match[0].trim();
    if (!candidate || /^\d+\.$/.test(candidate)) {
      lastEnd = regex.lastIndex;
      continue;
    }

    buffer = buffer ? `${buffer} ${candidate}` : candidate;
    const isSentenceEnd = /[.!?\n]$/.test(candidate);

    if (isSentenceEnd || buffer.length >= 26) {
      clauses.push(buffer);
      buffer = '';
      lastEnd = regex.lastIndex;
    }
  }

  return { clauses, consumedLength: lastEnd };
}

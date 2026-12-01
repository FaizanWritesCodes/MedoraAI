import sharp from 'sharp';
import {
  searchStaticMedicineDatabase,
  comparePackagingToPrescription,
  extractDosageNumeric,
  VERIFIED_MEDICINES,
} from './medicine-database';

export interface IOcrExtractedResult {
  rawText: string;
  brandName?: string;
  genericSalt?: string;
  dosage?: string;
  batchNumber?: string;
  mfgDate?: string;
  expiryDate?: string;
  confidenceScore: number; // 0 to 100
  confidenceLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  isExpired?: boolean;
  verifiedMedicineDetails?: any;
}

export async function preprocessMedicineImage(base64OrBuffer: Buffer | string): Promise<Buffer> {
  let inputBuffer: Buffer;
  if (typeof base64OrBuffer === 'string') {
    const cleanBase64 = base64OrBuffer.replace(/^data:image\/\w+;base64,/, '');
    inputBuffer = Buffer.from(cleanBase64, 'base64');
  } else {
    inputBuffer = base64OrBuffer;
  }

  try {
    // Sharp image enhancement for OCR readability:
    // Resize within max 1600px, grayscale, sharpen edges, threshold/contrast boost
    return await sharp(inputBuffer)
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .grayscale()
      .normalize()
      .sharpen()
      .toBuffer();
  } catch (err) {
    console.warn('Sharp preprocessing error (using raw buffer):', err);
    return inputBuffer;
  }
}

export function parseMedicinePackagingText(rawText: string): IOcrExtractedResult {
  if (!rawText || rawText.trim() === '') {
    return {
      rawText: '',
      confidenceScore: 0,
      confidenceLevel: 'LOW',
    };
  }

  const lines = rawText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);
  const normalizedText = rawText.replace(/\s+/g, ' ');

  // 1. Extract Batch / Lot Number
  let batchNumber: string | undefined = undefined;
  const batchPatterns = [
    /(?:B\.?\s*No\.?|Batch\s*(?:No\.?)?|Lot\s*(?:No\.?)?|B\s*#)[:\s]*([A-Z0-9\-_]{3,15})/i,
    /\b([A-Z]{2,4}[0-9]{4,8})\b/,
  ];
  for (const regex of batchPatterns) {
    const match = normalizedText.match(regex);
    if (match && match[1]) {
      batchNumber = match[1].trim();
      break;
    }
  }

  // 2. Extract Expiry Date
  let expiryDate: string | undefined = undefined;
  let isExpired = false;
  const expPatterns = [
    /(?:EXP\.?(?:\s*DATE)?|Expiry(?:\s*Date)?|Exp(?:\s*Date)?|Use\s*Before)[:\s]*([0-9]{1,2}[\/\-\.][0-9]{2,4}|[A-Za-z]{3}[\/\-\s\.]*[0-9]{2,4})/i,
    /\b(EXP|EXPIRY)[\s:]*([0-9]{1,2}\/[0-9]{2,4})/i,
  ];
  for (const regex of expPatterns) {
    const match = normalizedText.match(regex);
    if (match) {
      expiryDate = (match[2] || match[1]).trim();
      break;
    }
  }

  // Check if expiry date has passed
  if (expiryDate) {
    try {
      const expMatch = expiryDate.match(/([A-Za-z]{3}|\d{1,2})[\/\-\.\s]+(\d{2,4})/);
      if (expMatch) {
        let month = 1;
        let year = parseInt(expMatch[2], 10);
        if (year < 100) year += 2000;

        const monthStr = expMatch[1].toLowerCase();
        const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
        const mIdx = months.findIndex(m => monthStr.startsWith(m));
        if (mIdx !== -1) {
          month = mIdx + 1;
        } else {
          month = parseInt(monthStr, 10) || 1;
        }

        const expObj = new Date(year, month, 0); // last day of that month
        if (expObj < new Date()) {
          isExpired = true;
        }
      }
    } catch {
      // ignore date parse errors
    }
  }

  // 3. Extract Mfg Date
  let mfgDate: string | undefined = undefined;
  const mfgPatterns = [
    /(?:MFG\.?(?:\s*DATE)?|Mfg(?:\s*Date)?|Date\s*of\s*Mfg)[:\s]*([0-9]{1,2}[\/\-\.][0-9]{2,4}|[A-Za-z]{3}[\/\-\s\.]*[0-9]{2,4})/i,
  ];
  for (const regex of mfgPatterns) {
    const match = normalizedText.match(regex);
    if (match && match[1]) {
      mfgDate = match[1].trim();
      break;
    }
  }

  // 4. Extract Dosage
  let dosage: string | undefined = undefined;
  const doseMatch = normalizedText.match(/\b(\d+(?:\.\d+)?)\s*(mg|mcg|g|ml|iu)\b/i);
  if (doseMatch) {
    dosage = `${doseMatch[1]} ${doseMatch[2].toLowerCase()}`;
  }

  // 5. Match Brand and Generic Salt against Verified Medicine Knowledge Base
  let matchedBrand: string | undefined = undefined;
  let matchedSalt: string | undefined = undefined;
  let verifiedDetails: any = null;

  // First check each line
  for (const line of lines) {
    const found = searchStaticMedicineDatabase(line);
    if (found) {
      matchedBrand = found.brandName;
      matchedSalt = found.genericName;
      verifiedDetails = found;
      if (!dosage && found.standardStrengths.length > 0) {
        dosage = found.standardStrengths[0];
      }
      break;
    }
  }

  // If not found in individual lines, search the full combined text
  if (!matchedBrand) {
    const foundFull = searchStaticMedicineDatabase(normalizedText);
    if (foundFull) {
      matchedBrand = foundFull.brandName;
      matchedSalt = foundFull.genericName;
      verifiedDetails = foundFull;
      if (!dosage && foundFull.standardStrengths.length > 0) {
        dosage = foundFull.standardStrengths[0];
      }
    }
  }

  // 6. Calculate Confidence Score
  let confidenceScore = 20;
  if (matchedBrand) confidenceScore += 40;
  if (dosage) confidenceScore += 15;
  if (batchNumber) confidenceScore += 15;
  if (expiryDate) confidenceScore += 10;

  confidenceScore = Math.min(confidenceScore, 98);

  let confidenceLevel: 'HIGH' | 'MEDIUM' | 'LOW' = 'LOW';
  if (confidenceScore >= 75) {
    confidenceLevel = 'HIGH';
  } else if (confidenceScore >= 50) {
    confidenceLevel = 'MEDIUM';
  }

  return {
    rawText,
    brandName: matchedBrand || (lines[0] && lines[0].length < 40 ? lines[0] : 'Unknown Medicine'),
    genericSalt: matchedSalt || 'To be verified by pharmacist',
    dosage: dosage || 'Not detected (e.g. 500mg)',
    batchNumber: batchNumber || 'Unreadable / Not found',
    mfgDate: mfgDate || 'N/A',
    expiryDate: expiryDate || 'N/A',
    confidenceScore,
    confidenceLevel,
    isExpired,
    verifiedMedicineDetails: verifiedDetails,
  };
}

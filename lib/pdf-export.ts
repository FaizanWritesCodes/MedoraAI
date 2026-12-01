/**
 * Zero-dependency, standards-compliant PDF 1.4 document builder for Medora AI.
 * Generates clean multi-page clinical reports (Full Health Export & 1-Click Doctor Summary)
 * without external binary or font-file dependencies.
 */

export interface PdfExportPayload {
  title: string;
  subtitle: string;
  generatedAt: string;
  patient: {
    name: string;
    email: string;
    bloodGroup?: string;
    biologicalSex?: string;
    heightCm?: number;
    baseWeightKg?: number;
    allergies?: string[];
    chronicConditions?: string[];
  };
  metrics: {
    totalRecords: number;
    abnormalEntries: number;
    avgBloodPressure: string;
    avgGlucose: string;
  };
  recurringSymptoms?: Array<{
    symptom: string;
    frequency: number;
    predominantSeverity: string;
    trend?: string;
    lastDate: string;
  }>;
  followUpSuggestions?: string[];
  medicationSchedules?: Array<{
    medicineName: string;
    dosage: string;
    timeSlots: string[];
    isActive: boolean;
    instructions?: string;
  }>;
  records: Array<{
    recordedAt: string;
    source?: string;
    isPatientConfirmed?: boolean;
    symptoms?: string[];
    duration?: string;
    severity?: string | null;
    bloodPressure?: { systolic?: number; diastolic?: number; pulse?: number };
    bloodGlucose?: { value?: number; context?: string };
    bodyTemperature?: { value?: number; unit?: string };
    oxygenSaturation?: { spo2?: number };
    weight?: { value?: number };
    medicationsMentioned?: string[];
    abnormalFlags?: string[];
    notes?: string;
  }>;
}

const PAGE_W = 595; // A4 width in pt
const PAGE_H = 842; // A4 height in pt
const MARGIN_X = 44;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

function escapePdfText(input: string): string {
  return String(input || '')
    .replace(/[^\x20-\x7E]/g, ' ') // Sanitize non-ASCII to keep standard Type1 Helvetica clean
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!w) continue;
    if ((cur + ' ' + w).trim().length > maxChars) {
      if (cur) lines.push(cur);
      cur = w.length > maxChars ? w.slice(0, maxChars - 3) + '...' : w;
    } else {
      cur = cur ? `${cur} ${w}` : w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length > 0 ? lines : [''];
}

class SimplePdfDoc {
  private pages: string[][] = [];
  private curOps: string[] = [];
  private y = PAGE_H - 48;

  constructor() {
    this.newPage();
  }

  private newPage() {
    this.curOps = [];
    this.pages.push(this.curOps);
    this.y = PAGE_H - 48;
  }

  ensureSpace(neededPt: number) {
    if (this.y - neededPt < 64) {
      this.newPage();
    }
  }

  rect(x: number, y: number, w: number, h: number, fillRgb: [number, number, number], strokeRgb?: [number, number, number]) {
    this.curOps.push(
      `q ${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg ${x} ${y} ${w} ${h} re f Q`
    );
    if (strokeRgb) {
      this.curOps.push(
        `q ${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG 0.7 w ${x} ${y} ${w} ${h} re S Q`
      );
    }
  }

  line(x1: number, y1: number, x2: number, y2: number, rgb: [number, number, number] = [0.85, 0.88, 0.92]) {
    this.curOps.push(`q ${rgb[0]} ${rgb[1]} ${rgb[2]} RG 0.6 w ${x1} ${y1} m ${x2} ${y2} l S Q`);
  }

  text(
    str: string,
    x: number,
    y: number,
    size = 10,
    bold = false,
    rgb: [number, number, number] = [0.08, 0.11, 0.18]
  ) {
    const font = bold ? '/F2' : '/F1';
    this.curOps.push(
      `BT ${font} ${size} Tf ${rgb[0]} ${rgb[1]} ${rgb[2]} rg 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${escapePdfText(str)}) Tj ET`
    );
  }

  advance(pt: number) {
    this.y -= pt;
  }

  getY() {
    return this.y;
  }

  sectionHeading(title: string) {
    this.ensureSpace(34);
    this.advance(6);
    this.text(title.toUpperCase(), MARGIN_X, this.y, 10, true, [0.15, 0.39, 0.92]);
    this.advance(6);
    this.line(MARGIN_X, this.y, PAGE_W - MARGIN_X, this.y, [0.82, 0.87, 0.96]);
    this.advance(14);
  }

  paragraph(str: string, size = 9.5, bold = false, rgb: [number, number, number] = [0.22, 0.27, 0.35], maxChars = 94) {
    const lines = wrapLines(str, maxChars);
    for (const l of lines) {
      this.ensureSpace(16);
      this.text(l, MARGIN_X, this.y, size, bold, rgb);
      this.advance(13.5);
    }
  }

  buildBuffer(): Buffer {
    // Stamp footers cleanly across all pages
    const total = this.pages.length;
    for (let i = 0; i < total; i++) {
      const ops = this.pages[i];
      ops.push(`q 0.86 0.89 0.93 RG 0.5 w ${MARGIN_X} 44 m ${PAGE_W - MARGIN_X} 44 l S Q`);
      ops.push(
        `BT /F1 7.5 Tf 0.42 0.47 0.54 rg 1 0 0 1 ${MARGIN_X} 31 Tm (${escapePdfText(
          'Medora AI Health Record - Observational summary only. Not a clinical diagnosis. Consult a qualified doctor.'
        )}) Tj ET`
      );
      ops.push(
        `BT /F1 8 Tf 0.42 0.47 0.54 rg 1 0 0 1 ${PAGE_W - MARGIN_X - 55} 31 Tm (Page ${i + 1} of ${total}) Tj ET`
      );
    }

    const objects: string[] = [];
    const addObj = (body: string) => {
      objects.push(body);
      return objects.length;
    };

    const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
    const pagesId = addObj(''); // placeholder

    const pageIds: number[] = [];
    for (const ops of this.pages) {
      const stream = ops.join('\n');
      const contentId = addObj(`<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`);
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    }

    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
    const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

    const chunks: string[] = ['%PDF-1.4\n'];
    const offsets: number[] = [0];
    let byteCursor = Buffer.byteLength(chunks[0], 'latin1');

    for (let i = 0; i < objects.length; i++) {
      offsets.push(byteCursor);
      const entry = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
      chunks.push(entry);
      byteCursor += Buffer.byteLength(entry, 'latin1');
    }

    const xrefOffset = byteCursor;
    chunks.push(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
    for (let i = 1; i <= objects.length; i++) {
      chunks.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    chunks.push(`trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

    return Buffer.from(chunks.join(''), 'latin1');
  }
}

export function buildStructuredHealthPdf(payload: PdfExportPayload, maxRecords = 60): Buffer {
  const doc = new SimplePdfDoc();

  // Header Banner
  doc.rect(MARGIN_X, doc.getY() - 36, CONTENT_W, 56, [0.15, 0.39, 0.92]);
  doc.text(payload.title, MARGIN_X + 16, doc.getY() - 2, 15, true, [1, 1, 1]);
  doc.text(
    `${payload.subtitle}   |   Generated: ${new Date(payload.generatedAt).toLocaleString()}`,
    MARGIN_X + 16,
    doc.getY() - 20,
    8.5,
    false,
    [0.88, 0.93, 1]
  );
  doc.advance(54);

  // Patient Profile Card
  doc.sectionHeading('Patient Profile & Baseline');
  const p = payload.patient;
  const profileLine1 = `Patient: ${p.name} (${p.email})${p.bloodGroup ? `   |   Blood Group: ${p.bloodGroup}` : ''}${
    p.biologicalSex ? `   |   Sex: ${p.biologicalSex}` : ''
  }`;
  doc.paragraph(profileLine1, 9.5, true, [0.08, 0.11, 0.18]);

  const allergiesText = p.allergies && p.allergies.length > 0 ? p.allergies.join(', ') : 'None reported';
  const condText = p.chronicConditions && p.chronicConditions.length > 0 ? p.chronicConditions.join(', ') : 'None reported';
  doc.paragraph(`Allergies: ${allergiesText}   |   Chronic Conditions: ${condText}`, 9, false, [0.25, 0.3, 0.38]);

  // Metrics Summary Boxes
  doc.ensureSpace(58);
  const boxY = doc.getY() - 38;
  const boxW = (CONTENT_W - 18) / 4;
  const metricBoxes = [
    { label: 'Total Logs', val: String(payload.metrics.totalRecords) },
    { label: 'Abnormal Entries', val: String(payload.metrics.abnormalEntries) },
    { label: 'Avg Blood Pressure', val: payload.metrics.avgBloodPressure || 'N/A' },
    { label: 'Avg Glucose', val: payload.metrics.avgGlucose || 'N/A' },
  ];
  metricBoxes.forEach((mb, idx) => {
    const bx = MARGIN_X + idx * (boxW + 6);
    doc.rect(bx, boxY, boxW, 42, [0.97, 0.98, 0.99], [0.85, 0.89, 0.94]);
    doc.text(mb.label, bx + 8, boxY + 27, 7.5, false, [0.42, 0.48, 0.56]);
    doc.text(mb.val, bx + 8, boxY + 10, 11, true, [0.08, 0.11, 0.18]);
  });
  doc.advance(54);

  // Recurring Symptoms & Trends
  if (payload.recurringSymptoms && payload.recurringSymptoms.length > 0) {
    doc.sectionHeading('Symptom Trajectory & Patterns');
    for (const sym of payload.recurringSymptoms.slice(0, 10)) {
      const line = `- ${sym.symptom}: Reported ${sym.frequency}x | Severity: ${sym.predominantSeverity} | Trend: ${
        sym.trend || 'stable'
      } | Last logged: ${new Date(sym.lastDate).toLocaleDateString()}`;
      doc.paragraph(line, 9, false, [0.15, 0.2, 0.28]);
    }
  }

  // Follow-up & Clinical Awareness
  if (payload.followUpSuggestions && payload.followUpSuggestions.length > 0) {
    doc.sectionHeading('AI Clinical Awareness & Follow-Up');
    for (const tip of payload.followUpSuggestions.slice(0, 6)) {
      doc.paragraph(`* ${tip}`, 9, false, [0.15, 0.2, 0.28]);
    }
  }

  // Active Medication Schedules
  if (payload.medicationSchedules && payload.medicationSchedules.length > 0) {
    doc.sectionHeading('Medication Schedules & Reminders');
    for (const m of payload.medicationSchedules) {
      const status = m.isActive ? 'Active' : 'Paused';
      const slots = m.timeSlots?.length ? m.timeSlots.join(', ') : 'As scheduled';
      doc.paragraph(
        `- ${m.medicineName} (${m.dosage}) [${status}] | Slots: ${slots}${m.instructions ? ` | ${m.instructions}` : ''}`,
        9,
        false,
        [0.15, 0.2, 0.28]
      );
    }
  }

  // Chronological Health & Vitals Log
  doc.sectionHeading(`Chronological Health Records (${Math.min(payload.records.length, maxRecords)} of ${payload.records.length})`);
  if (payload.records.length === 0) {
    doc.paragraph('No health records recorded yet.', 9.5, false, [0.42, 0.48, 0.56]);
  } else {
    for (const r of payload.records.slice(0, maxRecords)) {
      doc.ensureSpace(40);
      const dt = new Date(r.recordedAt).toLocaleString();
      const src = r.source === 'manual_entry' ? 'Manual' : 'AI Chat';
      const conf = r.isPatientConfirmed ? 'Confirmed' : 'User Reported';
      doc.text(`${dt}   [${src} • ${conf}]`, MARGIN_X, doc.getY(), 9, true, [0.1, 0.15, 0.25]);
      doc.advance(12.5);

      const parts: string[] = [];
      if (r.bloodPressure?.systolic && r.bloodPressure?.diastolic) {
        parts.push(`BP: ${r.bloodPressure.systolic}/${r.bloodPressure.diastolic} mmHg`);
      }
      if (r.bloodPressure?.pulse) parts.push(`Pulse: ${r.bloodPressure.pulse} bpm`);
      if (r.bloodGlucose?.value) parts.push(`Glucose: ${r.bloodGlucose.value} mg/dL (${r.bloodGlucose.context || 'random'})`);
      if (r.bodyTemperature?.value) parts.push(`Temp: ${r.bodyTemperature.value} ${r.bodyTemperature.unit || 'F'}`);
      if (r.oxygenSaturation?.spo2) parts.push(`SpO2: ${r.oxygenSaturation.spo2}%`);
      if (r.weight?.value) parts.push(`Weight: ${r.weight.value} kg`);
      if (r.symptoms?.length) parts.push(`Symptoms: ${r.symptoms.join(', ')}`);
      if (r.duration) parts.push(`Duration: ${r.duration}`);
      if (r.severity) parts.push(`Severity: ${r.severity}`);
      if (r.medicationsMentioned?.length) parts.push(`Meds: ${r.medicationsMentioned.join(', ')}`);
      if (r.abnormalFlags?.length) parts.push(`Alerts: ${r.abnormalFlags.join(', ')}`);

      doc.paragraph(parts.join('  |  ') || r.notes || 'Health entry recorded', 8.5, false, [0.24, 0.29, 0.37], 98);
      doc.line(MARGIN_X, doc.getY() + 3, PAGE_W - MARGIN_X, doc.getY() + 3, [0.92, 0.94, 0.97]);
      doc.advance(8);
    }
  }

  return doc.buildBuffer();
}

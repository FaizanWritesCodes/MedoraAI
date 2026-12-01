'use client';

import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  HeartPulse,
  Activity,
  Plus,
  TrendingUp,
  AlertTriangle,
  Sparkles,
  Trash2,
  Calendar,
  X,
  CheckCircle2,
  ShieldAlert,
  Loader2,
  Scale,
  Thermometer,
  Wind,
  Droplets,
  Info,
  Bot,
  RefreshCw,
  ArrowLeft,
  Pencil,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from 'recharts';

interface HealthRecordItem {
  _id: string;
  recordedAt: string;
  bloodPressure?: {
    systolic: number;
    diastolic: number;
    pulse?: number;
  };
  bloodGlucose?: {
    value: number;
    context: 'fasting' | 'post_prandial' | 'bedtime' | 'random';
  };
  bodyTemperature?: {
    value: number;
    unit: 'C' | 'F';
  };
  weight?: {
    value: number;
    bmi?: number;
  };
  oxygenSaturation?: {
    spo2: number;
  };
  symptoms?: string[];
  duration?: string;
  severity?: 'mild' | 'moderate' | 'severe';
  medicationsMentioned?: string[];
  source?: 'chat_conversation' | 'conversation' | 'manual_entry';
  isPatientConfirmed?: boolean;
  notes?: string;
  isAbnormal: boolean;
  abnormalFlags: string[];
}

interface VitalsStats {
  totalRecords: number;
  abnormalCount: number;
  avgBloodPressure: string | null;
  avgGlucose: number | null;
  latestRecord: HealthRecordItem | null;
}

export default function HealthTrackerPage() {
  const [mounted, setMounted] = useState(false);
  const [records, setRecords] = useState<HealthRecordItem[]>([]);
  const [stats, setStats] = useState<VitalsStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [daysFilter, setDaysFilter] = useState<'7' | '30' | '90' | 'all'>('30');
  const [activeChartTab, setActiveChartTab] = useState<'bp' | 'glucose' | 'weight' | 'spo2'>('bp');
  
  // Modal State
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // AI Summary State
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [aiProvider, setAiProvider] = useState<string>('');

  // Form Fields
  const [formSystolic, setFormSystolic] = useState('');
  const [formDiastolic, setFormDiastolic] = useState('');
  const [formPulse, setFormPulse] = useState('');
  const [formGlucose, setFormGlucose] = useState('');
  const [formGlucoseContext, setFormGlucoseContext] = useState<'fasting' | 'post_prandial' | 'bedtime' | 'random'>('fasting');
  const [formTemperature, setFormTemperature] = useState('');
  const [formTempUnit, setFormTempUnit] = useState<'C' | 'F'>('F');
  const [formWeight, setFormWeight] = useState('');
  const [formHeight, setFormHeight] = useState('');
  const [formSpo2, setFormSpo2] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);

  // Prevent SSR hydration issues with Recharts
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Fetch vitals
  const fetchVitals = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/vitals?days=${daysFilter}`);
      const data = await res.json();
      if (res.ok) {
        setRecords(data.records || []);
        setStats(data.stats || null);
      }
    } catch (err) {
      console.error('Failed to load vitals:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVitals();
  }, [daysFilter]);

  // Live BMI calculation
  const liveBmi = useMemo(() => {
    const w = parseFloat(formWeight);
    const h = parseFloat(formHeight);
    if (!isNaN(w) && !isNaN(h) && h > 50) {
      const hM = h / 100;
      return (w / (hM * hM)).toFixed(1);
    }
    return null;
  }, [formWeight, formHeight]);

  const resetModalForm = () => {
    setEditingRecordId(null);
    setFormSystolic('');
    setFormDiastolic('');
    setFormPulse('');
    setFormGlucose('');
    setFormTemperature('');
    setFormWeight('');
    setFormHeight('');
    setFormSpo2('');
    setFormNotes('');
    setSelectedSymptoms([]);
  };

  const openEditModal = (r: HealthRecordItem) => {
    setEditingRecordId(r._id);
    setFormSystolic(r.bloodPressure?.systolic ? String(r.bloodPressure.systolic) : '');
    setFormDiastolic(r.bloodPressure?.diastolic ? String(r.bloodPressure.diastolic) : '');
    setFormPulse(r.bloodPressure?.pulse ? String(r.bloodPressure.pulse) : '');
    setFormGlucose(r.bloodGlucose?.value ? String(r.bloodGlucose.value) : '');
    setFormGlucoseContext(r.bloodGlucose?.context || 'random');
    setFormTemperature(r.bodyTemperature?.value ? String(r.bodyTemperature.value) : '');
    setFormTempUnit(r.bodyTemperature?.unit || 'F');
    setFormWeight(r.weight?.value ? String(r.weight.value) : '');
    setFormHeight('');
    setFormSpo2(r.oxygenSaturation?.spo2 ? String(r.oxygenSaturation.spo2) : '');
    setFormNotes(r.notes || '');
    setSelectedSymptoms(r.symptoms || []);
    setIsLogModalOpen(true);
  };

  // Handle Form Submit
  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload: any = {
        notes: formNotes,
        symptoms: selectedSymptoms,
      };

      if (formSystolic && formDiastolic) {
        payload.bloodPressure = {
          systolic: Number(formSystolic),
          diastolic: Number(formDiastolic),
          pulse: formPulse ? Number(formPulse) : undefined,
        };
      } else if (editingRecordId) {
        payload.bloodPressure = null;
      }

      if (formGlucose) {
        payload.bloodGlucose = {
          value: Number(formGlucose),
          context: formGlucoseContext,
        };
      } else if (editingRecordId) {
        payload.bloodGlucose = null;
      }

      if (formTemperature) {
        payload.bodyTemperature = {
          value: Number(formTemperature),
          unit: formTempUnit,
        };
      } else if (editingRecordId) {
        payload.bodyTemperature = null;
      }

      if (formWeight) {
        payload.weight = {
          value: Number(formWeight),
          heightCm: formHeight ? Number(formHeight) : undefined,
        };
      } else if (editingRecordId) {
        payload.weight = null;
      }

      if (formSpo2) {
        payload.oxygenSaturation = {
          spo2: Number(formSpo2),
        };
      } else if (editingRecordId) {
        payload.oxygenSaturation = null;
      }

      const endpoint = editingRecordId ? `/api/vitals/${editingRecordId}` : '/api/vitals';
      const method = editingRecordId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save vital record');
      }

      resetModalForm();
      setIsLogModalOpen(false);

      // Refresh data
      await fetchVitals();
    } catch (err: any) {
      alert(err.message || 'Error saving vital record');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete
  const handleDeleteRecord = async (id: string) => {
    if (!confirm('Are you sure you want to delete this vital reading?')) return;
    try {
      const res = await fetch(`/api/vitals/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setRecords(prev => prev.filter(r => r._id !== id));
        fetchVitals();
      } else {
        alert('Failed to delete reading.');
      }
    } catch (err) {
      alert('Error deleting reading.');
    }
  };

  // Generate AI Summary
  const handleGenerateAiSummary = async () => {
    setIsGeneratingSummary(true);
    setAiSummary(null);
    try {
      const res = await fetch('/api/vitals/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days: daysFilter === 'all' ? 60 : Number(daysFilter) }),
      });
      const data = await res.json();
      if (res.ok && data.summary) {
        setAiSummary(data.summary);
        setAiProvider(data.provider || 'local');
      } else {
        alert(data.error || 'Unable to generate summary.');
      }
    } catch (err) {
      alert('Error connecting to local AI engine.');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  // Seed Initial Demo Vitals if empty
  const handleSeedDemoData = async () => {
    setIsSubmitting(true);
    try {
      const sampleReadings = [
        {
          bloodPressure: { systolic: 122, diastolic: 80, pulse: 72 },
          bloodGlucose: { value: 92, context: 'fasting' },
          weight: { value: 71.5, heightCm: 175 },
          oxygenSaturation: { spo2: 98 },
          bodyTemperature: { value: 98.4, unit: 'F' },
          notes: 'Morning baseline reading after 8 hours sleep.',
        },
        {
          bloodPressure: { systolic: 128, diastolic: 84, pulse: 78 },
          bloodGlucose: { value: 135, context: 'post_prandial' },
          weight: { value: 71.8, heightCm: 175 },
          oxygenSaturation: { spo2: 97 },
          bodyTemperature: { value: 98.6, unit: 'F' },
          notes: 'After lunch, moderate sodium intake.',
        },
        {
          bloodPressure: { systolic: 134, diastolic: 88, pulse: 82 },
          bloodGlucose: { value: 110, context: 'random' },
          weight: { value: 71.6, heightCm: 175 },
          oxygenSaturation: { spo2: 99 },
          bodyTemperature: { value: 98.5, unit: 'F' },
          symptoms: ['Mild Fatigue'],
          notes: 'Busy workday, late afternoon reading.',
        },
        {
          bloodPressure: { systolic: 118, diastolic: 78, pulse: 68 },
          bloodGlucose: { value: 89, context: 'fasting' },
          weight: { value: 71.2, heightCm: 175 },
          oxygenSaturation: { spo2: 99 },
          bodyTemperature: { value: 98.2, unit: 'F' },
          notes: 'Post light evening walk.',
        },
      ];

      for (const item of sampleReadings) {
        await fetch('/api/vitals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item),
        });
      }
      await fetchVitals();
    } catch (err) {
      console.error('Demo data seed failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format Recharts data (reverse chronological to forward time)
  const chartData = useMemo(() => {
    return [...records]
      .reverse()
      .map((r) => {
        const d = new Date(r.recordedAt);
        const formattedDate = `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${d.getMinutes() < 10 ? '0' : ''}${d.getMinutes()}`;
        return {
          id: r._id,
          date: formattedDate,
          fullDate: d.toLocaleString(),
          systolic: r.bloodPressure?.systolic || null,
          diastolic: r.bloodPressure?.diastolic || null,
          pulse: r.bloodPressure?.pulse || null,
          glucose: r.bloodGlucose?.value || null,
          glucoseContext: r.bloodGlucose?.context || '',
          weight: r.weight?.value || null,
          bmi: r.weight?.bmi || null,
          spo2: r.oxygenSaturation?.spo2 || null,
          temperature: r.bodyTemperature?.value || null,
        };
      });
  }, [records]);

  // Latest valid metrics (safely ignores partial pulse-only records so systolic/diastolic never render undefined/undefined)
  const latestBP = useMemo(
    () => records.find((r) => r.bloodPressure?.systolic && r.bloodPressure?.diastolic)?.bloodPressure || null,
    [records]
  );
  const latestPulse = useMemo(
    () => records.find((r) => r.bloodPressure?.pulse)?.bloodPressure?.pulse || latestBP?.pulse || null,
    [records, latestBP]
  );
  const latestGlucose = useMemo(
    () => records.find((r) => r.bloodGlucose?.value)?.bloodGlucose || null,
    [records]
  );
  const latestWeight = useMemo(
    () => records.find((r) => r.weight?.value)?.weight || null,
    [records]
  );
  const latestSpo2 = useMemo(
    () => records.find((r) => r.oxygenSaturation?.spo2)?.oxygenSaturation || null,
    [records]
  );

  const symptomOptions = [
    'Headache',
    'Dizziness',
    'Fatigue',
    'Chest Tightness',
    'Shortness of Breath',
    'Palpitations',
    'Nausea',
  ];

  return (
    <div className="space-y-8 pb-16">
      {/* Top Navigation Row with Back Buttons */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-800 hover:text-slate-900 hover:border-blue-500/60 hover:bg-slate-100 transition-all shadow-sm group"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-blue-400 group-hover:-translate-x-1 transition-transform" />
            <span>Back to Dashboard</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 hover:border-blue-500/60 hover:bg-slate-100 transition-all shadow-sm"
          >
            <span>Main Page</span>
          </Link>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
          <span>Automatic Conversational Sync</span>
        </div>
      </div>

      {/* Main Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
              <HeartPulse className="w-6 h-6" />
            </div>
            Automatic Health Logs & Vitals Tracker
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed mt-2 max-w-2xl">
            Symptom logs, duration, severity, and vitals extracted automatically from your chats with dual-axis trend visualization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/assistant">
            <Button className="rounded-full h-11 px-6 text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 transition-transform hover:-translate-y-0.5 flex items-center gap-2">
              <Bot className="w-4 h-4" />
              <span>Chat with AI to Log</span>
            </Button>
          </Link>

          <Button
            variant="outline"
            onClick={fetchVitals}
            className="rounded-full h-11 px-4 text-xs font-semibold bg-white border-slate-200 text-slate-600 hover:text-slate-900"
            title="Refresh readings"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>

          <Button
            variant="outline"
            onClick={() => {
              resetModalForm();
              setIsLogModalOpen(true);
            }}
            className="rounded-full h-11 px-4 text-xs font-semibold bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900"
          >
            <Plus className="w-4 h-4 mr-1" />
            <span>Manual Entry</span>
          </Button>
        </div>
      </div>

      {/* Conversational AI Health Tracking Hero Notice */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200 text-slate-900 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              Automated Conversational Health Monitoring
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">
              No Manual Form Filling Required
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl mt-1">
              Simply tell Medora in natural conversation (e.g., <span className="text-blue-600 font-medium italic">&ldquo;Mera BP 135/88 tha aur sar dard hai&rdquo;</span> or <span className="text-blue-600 font-medium italic">&ldquo;Today fasting sugar was 105 mg/dL&rdquo;</span>). The AI automatically analyzes your symptoms, logs your vitals to this dashboard, and monitors your trends over time.
            </p>
          </div>
        </div>
        <Link href="/assistant" className="flex-shrink-0 w-full sm:w-auto">
          <Button className="w-full sm:w-auto rounded-full h-11 px-7 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer">
            Talk to Medora
          </Button>
        </Link>
      </div>

      {/* Abnormal Alert Notice (If latest reading is abnormal) */}
      {stats?.latestRecord?.isAbnormal && (
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-slate-900 shadow-sm flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700 flex-shrink-0 mt-0.5">
            <AlertTriangle className="w-5 h-5 animate-pulse" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm sm:text-base font-bold text-slate-900">
              Attention: Clinical Threshold Alerts Detected
            </h4>
            <div className="flex flex-wrap gap-2 mt-2">
              {stats.latestRecord.abnormalFlags.map((flag, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300"
                >
                  {flag}
                </span>
              ))}
            </div>
            <p className="text-xs text-amber-800 mt-2 leading-relaxed">
              These readings are flagged for clinical awareness. If experiencing acute chest discomfort or dizziness, consult a physician or call emergency services immediately.
            </p>
          </div>
        </div>
      )}

      {/* Metric Stat Cards (Top Row) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Blood Pressure Card */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between hover:border-blue-300 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <HeartPulse className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              Cardio
            </span>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500">Blood Pressure</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              {latestBP?.systolic && latestBP?.diastolic ? `${latestBP.systolic}/${latestBP.diastolic}` : '-- / --'}
              <span className="text-xs font-medium text-slate-500 ml-1.5">mmHg</span>
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-200 text-xs">
              <span className="text-slate-500">
                Pulse: <strong className="text-slate-800">{latestPulse || '--'} bpm</strong>
              </span>
              <span className="text-slate-500">
                Avg: <strong className="text-slate-800">{stats?.avgBloodPressure || '--'}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Blood Glucose Card */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between hover:border-emerald-300 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <Droplets className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Glycemic
            </span>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500">Blood Glucose</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              {latestGlucose?.value ? latestGlucose.value : '--'}
              <span className="text-xs font-medium text-slate-500 ml-1.5">mg/dL</span>
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-200 text-xs">
              <span className="text-slate-500">
                Context: <strong className="text-slate-800 capitalize">{latestGlucose?.context?.replace('_', ' ') || '--'}</strong>
              </span>
              <span className="text-slate-500">
                Avg: <strong className="text-slate-800">{stats?.avgGlucose || '--'} mg/dL</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Oxygen Saturation Card */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between hover:border-cyan-300 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <div className="w-11 h-11 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center text-cyan-600">
              <Wind className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200">
              Respiratory
            </span>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500">Oxygen (SpO2)</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              {latestSpo2?.spo2 ? `${latestSpo2.spo2}%` : '-- %'}
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-200 text-xs">
              <span className="text-slate-500">
                Status: <strong className={latestSpo2?.spo2 && latestSpo2.spo2 < 95 ? 'text-amber-600' : 'text-emerald-600'}>
                  {latestSpo2?.spo2 ? (latestSpo2.spo2 >= 95 ? 'Optimal' : 'Needs Attention') : '--'}
                </strong>
              </span>
              <span className="text-slate-500">Target: ≥95%</span>
            </div>
          </div>
        </div>

        {/* Weight & BMI Card */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between hover:border-purple-300 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <div className="w-11 h-11 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600">
              <Scale className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
              Metabolic
            </span>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-400">Weight & BMI</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              {latestWeight?.value ? `${latestWeight.value}` : '--'}
              <span className="text-xs font-medium text-slate-400 ml-1.5">kg</span>
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-200 text-xs">
              <span className="text-slate-400">
                BMI: <strong className="text-slate-800">{latestWeight?.bmi || '--'}</strong>
              </span>
              <span className="text-slate-400">
                {latestWeight?.bmi ? (
                  latestWeight.bmi < 25 ? 'Normal Range' : 'Elevated'
                ) : 'Log Height for BMI'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Interactive Charts Section */}
      <div className="p-7 rounded-3xl bg-white border border-slate-200 backdrop-blur-md shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-6 border-b border-slate-200 gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
              <TrendingUp className="w-5 h-5 text-blue-400" />
              Longitudinal Clinical Trends
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Dual-axis interactive charts displaying physiological readings against normal medical reference baselines.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Time Window Buttons */}
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1">
              {(['7', '30', '90', 'all'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDaysFilter(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    daysFilter === d
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                      : 'text-slate-400 hover:text-slate-900'
                  }`}
                >
                  {d === 'all' ? 'All' : `${d}D`}
                </button>
              ))}
            </div>

            {/* Metric Chart Tabs */}
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1">
              {[
                { id: 'bp', label: 'Blood Pressure' },
                { id: 'glucose', label: 'Glucose' },
                { id: 'weight', label: 'Weight & BMI' },
                { id: 'spo2', label: 'SpO2 & Temp' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveChartTab(tab.id as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    activeChartTab === tab.id
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chart View */}
        <div className="h-[360px] w-full pt-6">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-2" />
              <p className="text-sm">Loading clinical history...</p>
            </div>
          ) : records.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4">
              <HeartPulse className="w-12 h-12 text-slate-600 mb-3" />
              <h3 className="text-base font-bold text-slate-900">No Vitals Logged Yet</h3>
              <p className="text-xs sm:text-sm text-slate-400 max-w-md mt-1 mb-5">
                Record your first vital sign reading or load sample clinical readings to test the interactive charts.
              </p>
              <div className="flex items-center gap-3">
                <Button
                  onClick={() => setIsLogModalOpen(true)}
                  className="rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-5 h-9"
                >
                  Log Reading
                </Button>
                <Button
                  variant="outline"
                  onClick={handleSeedDemoData}
                  disabled={isSubmitting}
                  className="rounded-full bg-slate-50 border-slate-200 text-slate-600 text-xs font-semibold px-5 h-9"
                >
                  Load Sample Data
                </Button>
              </div>
            </div>
          ) : isMounted ? (
            <ResponsiveContainer width="100%" height="100%">
              {activeChartTab === 'bp' ? (
                <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="date" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis
                    domain={[40, 200]}
                    stroke="#64748b"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    unit=" mmHg"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c1324',
                      borderColor: '#1e293b',
                      borderRadius: '0.875rem',
                      color: '#f8fafc',
                      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                  <ReferenceLine y={120} stroke="#3b82f6" strokeDasharray="4 4" label={{ value: 'Systolic Baseline (120)', fill: '#60a5fa', fontSize: 10 }} />
                  <ReferenceLine y={80} stroke="#818cf8" strokeDasharray="4 4" label={{ value: 'Diastolic Baseline (80)', fill: '#a5b4fc', fontSize: 10 }} />
                  <Line
                    type="monotone"
                    dataKey="systolic"
                    name="Systolic BP"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#3b82f6' }}
                    activeDot={{ r: 7 }}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="diastolic"
                    name="Diastolic BP"
                    stroke="#818cf8"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#818cf8' }}
                    activeDot={{ r: 7 }}
                    connectNulls
                  />
                </LineChart>
              ) : activeChartTab === 'glucose' ? (
                <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="date" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis domain={[50, 300]} stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} unit=" mg/dL" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c1324',
                      borderColor: '#1e293b',
                      borderRadius: '0.875rem',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                  <ReferenceLine y={100} stroke="#10b981" strokeDasharray="4 4" label={{ value: 'Fasting Cutoff (100)', fill: '#34d399', fontSize: 10 }} />
                  <ReferenceLine y={140} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'Post-Meal Cutoff (140)', fill: '#fbbf24', fontSize: 10 }} />
                  <Line
                    type="monotone"
                    dataKey="glucose"
                    name="Blood Glucose"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#10b981' }}
                    activeDot={{ r: 8 }}
                    connectNulls
                  />
                </LineChart>
              ) : activeChartTab === 'weight' ? (
                <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="date" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} unit=" kg" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c1324',
                      borderColor: '#1e293b',
                      borderRadius: '0.875rem',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    name="Weight (kg)"
                    stroke="#a855f7"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#a855f7' }}
                    activeDot={{ r: 8 }}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="bmi"
                    name="Calculated BMI"
                    stroke="#ec4899"
                    strokeWidth={2}
                    dot={{ r: 4, fill: '#ec4899' }}
                    connectNulls
                  />
                </LineChart>
              ) : (
                <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="date" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis domain={[80, 102]} stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c1324',
                      borderColor: '#1e293b',
                      borderRadius: '0.875rem',
                      color: '#f8fafc',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                  <ReferenceLine y={95} stroke="#06b6d4" strokeDasharray="4 4" label={{ value: 'Normal SpO2 Baseline (95%)', fill: '#22d3ee', fontSize: 10 }} />
                  <Line
                    type="monotone"
                    dataKey="spo2"
                    name="SpO2 (%)"
                    stroke="#06b6d4"
                    strokeWidth={3}
                    dot={{ r: 5, fill: '#06b6d4' }}
                    activeDot={{ r: 8 }}
                    connectNulls
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          ) : null}
        </div>
      </div>

      {/* Local AI Clinical Summary Section */}
      <div className="p-7 rounded-3xl bg-white border border-slate-200 text-slate-900 shadow-sm relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">AI Vitals Trajectory Summary</h3>
                <p className="text-xs text-blue-600 font-medium">
                  Powered by Local Llama 3 • 100% Confidential On-Device Analysis
                </p>
              </div>
            </div>

            <Button
              onClick={handleGenerateAiSummary}
              disabled={isGeneratingSummary || records.length === 0}
              className="rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-5 h-10 shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              {isGeneratingSummary ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Generating Analysis...
                </>
              ) : (
                'Generate Clinical Summary'
              )}
            </Button>
          </div>

          {aiSummary ? (
            <div className="mt-4 p-5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm leading-relaxed whitespace-pre-wrap animate-in fade-in duration-300">
              <div className="flex items-center justify-between mb-3 text-xs text-blue-700 font-semibold border-b border-slate-200 pb-2">
                <span>Verified Local Health Analysis</span>
                <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-700">
                  {aiProvider} engine
                </span>
              </div>
              {aiSummary}
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-2">
              Generate an on-demand clinical evaluation of your recent vitals history. The local AI identifies trends, flags recurrent blood pressure or glucose elevations, and suggests tailored lifestyle adjustments for your physician checkup.
            </p>
          )}
        </div>
      </div>

      {/* Historical Records Table */}
      <div className="p-7 rounded-3xl bg-white border border-slate-200 backdrop-blur-md shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Vitals History Log</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Showing {records.length} recorded entries
            </p>
          </div>
          <span className="text-xs text-slate-400 font-medium">
            Strict Multi-Tenant Encryption Active
          </span>
        </div>

        {records.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">
            No entries to display. Click &quot;Log New Vitals&quot; above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="text-xs uppercase bg-slate-50 border-b border-slate-200 text-slate-400">
                <tr>
                  <th className="py-3 px-4 rounded-l-xl">Date & Time</th>
                  <th className="py-3 px-4">Symptoms & Context</th>
                  <th className="py-3 px-4">Blood Pressure</th>
                  <th className="py-3 px-4">Glucose</th>
                  <th className="py-3 px-4">SpO2 / Temp / Weight</th>
                  <th className="py-3 px-4">Status & Source</th>
                  <th className="py-3 px-4 rounded-r-xl text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {records.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {new Date(r.recordedAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      {r.symptoms && r.symptoms.length > 0 ? (
                        <div className="space-y-1">
                          <div className="flex flex-wrap gap-1">
                            {r.symptoms.map((s, idx) => (
                              <span
                                key={idx}
                                className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                          {(r.duration || r.severity) && (
                            <div className="text-[11px] text-slate-400 flex items-center gap-2">
                              {r.duration && <span>Duration: {r.duration}</span>}
                              {r.severity && (
                                <span
                                  className={`font-semibold capitalize ${
                                    r.severity === 'severe'
                                      ? 'text-red-400'
                                      : r.severity === 'moderate'
                                      ? 'text-amber-400'
                                      : 'text-blue-300'
                                  }`}
                                >
                                  • {r.severity}
                                </span>
                              )}
                            </div>
                          )}
                          {r.medicationsMentioned && r.medicationsMentioned.length > 0 && (
                            <div className="text-[10px] text-emerald-400">
                              Meds: {r.medicationsMentioned.join(', ')}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500 italic">No symptoms reported</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      {r.bloodPressure?.systolic ? (
                        <>
                          {r.bloodPressure.systolic}/{r.bloodPressure.diastolic}
                          <span className="text-xs text-slate-400 font-normal ml-1">
                            ({r.bloodPressure.pulse || '--'} bpm)
                          </span>
                        </>
                      ) : (
                        '--'
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {r.bloodGlucose?.value ? (
                        <span>
                          <strong className="text-slate-900">{r.bloodGlucose.value}</strong> mg/dL{' '}
                          <span className="text-xs text-slate-400">({r.bloodGlucose.context})</span>
                        </span>
                      ) : (
                        '--'
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                      {r.oxygenSaturation?.spo2 && (
                        <span className="mr-2">
                          <strong className="text-slate-900">{r.oxygenSaturation.spo2}%</strong> SpO2
                        </span>
                      )}
                      {r.bodyTemperature?.value && (
                        <span className="mr-2 text-slate-600">
                          {r.bodyTemperature.value}°{r.bodyTemperature.unit}
                        </span>
                      )}
                      {r.weight?.value && (
                        <span className="text-slate-600">
                          {r.weight.value} kg
                        </span>
                      )}
                      {!r.oxygenSaturation?.spo2 && !r.bodyTemperature?.value && !r.weight?.value && '--'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        {r.isAbnormal ? (
                          <div className="flex flex-wrap gap-1">
                            {r.abnormalFlags.map((f, i) => (
                              <span
                                key={i}
                                className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200"
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Normal
                          </span>
                        )}
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                          <span
                            className={`px-1.5 py-0.5 rounded font-semibold ${
                              r.source === 'chat_conversation' || r.source === 'conversation'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {r.source === 'chat_conversation' || r.source === 'conversation' ? 'AI Chat Log' : 'Manual Entry'}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-50 text-slate-600 border border-slate-200">
                            {r.isPatientConfirmed ? 'Confirmed' : 'User Reported'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => openEditModal(r)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors mr-1 cursor-pointer"
                        title="Edit or confirm entry"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteRecord(r._id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete vital entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Log New Vitals Modal */}
      {isLogModalOpen && mounted && createPortal(
        <div
          style={{ zIndex: 99999, position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
          className="fixed inset-0 overflow-y-auto bg-slate-900/60 backdrop-blur-xs p-4 sm:p-6 flex justify-center items-start animate-in fade-in duration-200"
        >
          <div className="relative w-full max-w-2xl my-4 sm:my-6 rounded-2xl bg-white border border-slate-200 p-5 sm:p-7 shadow-2xl">
            {/* Top Back Navigation Bar inside Modal */}
            <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-200">
              <button
                type="button"
                onClick={() => setIsLogModalOpen(false)}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-100 transition-all shadow-sm group cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-blue-600 group-hover:-translate-x-1 transition-transform" />
                <span>Back to Health Tracker</span>
              </button>

              <button
                type="button"
                onClick={() => setIsLogModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Title Header */}
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 flex-shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                  {editingRecordId ? 'Edit & Confirm Health Entry' : 'Manual Health & Vitals Entry'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingRecordId
                    ? 'Update or confirm measurements saved in your database'
                    : 'Fill in any available measurements to record them directly into your database'}
                </p>
              </div>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveVitals} className="space-y-4 pt-4">
              {/* Blood Pressure Section */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 mb-3">
                  <HeartPulse className="w-4 h-4 text-blue-400" />
                  Blood Pressure & Pulse
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <span className="text-[11px] text-slate-400 mb-1 block">Systolic (mmHg)</span>
                    <input
                      type="number"
                      placeholder="e.g. 120"
                      value={formSystolic}
                      onChange={(e) => setFormSystolic(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 mb-1 block">Diastolic (mmHg)</span>
                    <input
                      type="number"
                      placeholder="e.g. 80"
                      value={formDiastolic}
                      onChange={(e) => setFormDiastolic(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 mb-1 block">Pulse (bpm)</span>
                    <input
                      type="number"
                      placeholder="e.g. 72"
                      value={formPulse}
                      onChange={(e) => setFormPulse(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Blood Glucose Section */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 mb-3">
                  <Droplets className="w-4 h-4 text-emerald-400" />
                  Blood Glucose
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] text-slate-400 mb-1 block">Glucose (mg/dL)</span>
                    <input
                      type="number"
                      placeholder="e.g. 95"
                      value={formGlucose}
                      onChange={(e) => setFormGlucose(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 mb-1 block">Testing Context</span>
                    <select
                      value={formGlucoseContext}
                      onChange={(e: any) => setFormGlucoseContext(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="fasting">Fasting (Morning before meal)</option>
                      <option value="post_prandial">Post-Prandial (2h after meal)</option>
                      <option value="bedtime">Bedtime</option>
                      <option value="random">Random</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Weight, Height & Live BMI */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 mb-3">
                  <Scale className="w-4 h-4 text-purple-400" />
                  Weight, Height & BMI
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <span className="text-[11px] text-slate-400 mb-1 block">Weight (kg)</span>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 70.5"
                      value={formWeight}
                      onChange={(e) => setFormWeight(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 mb-1 block">Height (cm)</span>
                    <input
                      type="number"
                      placeholder="e.g. 175"
                      value={formHeight}
                      onChange={(e) => setFormHeight(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200 text-center">
                      <span className="text-[10px] text-purple-700 block font-medium">Calculated BMI</span>
                      <strong className="text-base text-slate-900">{liveBmi || '--'}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* SpO2 & Body Temperature */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 mb-3">
                  <Thermometer className="w-4 h-4 text-cyan-400" />
                  Oxygen & Body Temperature
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <span className="text-[11px] text-slate-400 mb-1 block">SpO2 (%)</span>
                    <input
                      type="number"
                      placeholder="e.g. 98"
                      value={formSpo2}
                      onChange={(e) => setFormSpo2(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 mb-1 block">Temperature</span>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 98.6"
                      value={formTemperature}
                      onChange={(e) => setFormTemperature(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 mb-1 block">Unit</span>
                    <select
                      value={formTempUnit}
                      onChange={(e: any) => setFormTempUnit(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    >
                      <option value="F">Fahrenheit (°F)</option>
                      <option value="C">Celsius (°C)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Symptoms Tags */}
              <div>
                <span className="text-[11px] text-slate-400 mb-2 block">Current Symptoms (Optional)</span>
                <div className="flex flex-wrap gap-2">
                  {symptomOptions.map((sym) => {
                    const isSelected = selectedSymptoms.includes(sym);
                    return (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setSelectedSymptoms(prev => prev.filter(s => s !== sym));
                          } else {
                            setSelectedSymptoms(prev => [...prev, sym]);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                          isSelected
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                            : 'bg-slate-50 text-slate-400 border border-slate-200 hover:text-slate-900'
                        }`}
                      >
                        {sym}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notes */}
              <div>
                <span className="text-[11px] text-slate-400 mb-1 block">Clinical Notes</span>
                <textarea
                  rows={2}
                  placeholder="e.g., Felt mild lightheadedness after morning workout..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Actions with Back Button */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-5 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsLogModalOpen(false)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-100 transition-all shadow-sm group cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 text-blue-600 group-hover:-translate-x-1 transition-transform" />
                  <span>Back to Health Tracker</span>
                </button>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsLogModalOpen(false)}
                    className="flex-1 sm:flex-initial rounded-xl bg-white border-slate-300 text-slate-700 text-xs font-semibold px-5 h-11 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 sm:flex-initial rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-7 h-11 shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        Evaluating & Saving...
                      </>
                    ) : (
                      'Save Vital Record'
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

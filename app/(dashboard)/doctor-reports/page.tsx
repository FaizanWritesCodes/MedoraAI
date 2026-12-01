'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ClipboardList, FileDown, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ReportHistoryItem {
  _id: string;
  generatedAt: string;
  vitalsSummary?: {
    avgBloodPressure?: string;
    avgGlucose?: string;
    totalReadings?: number;
    abnormalCount?: number;
  };
  clinicalSynthesisText?: string;
  activeMedications?: string[];
  symptomTimeline?: string[];
}

export default function DoctorReportsPage() {
  const [reports, setReports] = useState<ReportHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const loadReports = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/doctor-reports');
      const data = await res.json();
      if (data?.success) setReports(data.reports || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleDownloadDoctorSummary = async () => {
    setDownloading(true);
    try {
      const res = await fetch('/api/user/export?format=pdf&type=doctor_summary');
      if (!res.ok) throw new Error('Failed to generate Doctor Summary PDF');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medora-doctor-summary-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      await loadReports();
    } catch {
      alert('Failed to generate Doctor Summary PDF.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl pb-16">
      {/* Top Navigation Row */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-all shadow-sm group"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-blue-600 group-hover:-translate-x-1 transition-transform" />
            <span>Back to Dashboard</span>
          </Link>
          <Link
            href="/analytics"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-all shadow-sm"
          >
            <span>Health Analysis</span>
          </Link>
        </div>

        <span className="text-xs font-semibold text-slate-500">Clinical Handover PDF</span>
      </div>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600">
              <ClipboardList className="w-6 h-6" />
            </div>
            <span>1-Click Doctor Consultation Summary</span>
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl">
            Synthesizes your vital baselines, recurring symptoms, allergies, active medication schedules, and recent records into a clean PDF brief ready for your physician.
          </p>
        </div>

        <Button
          onClick={handleDownloadDoctorSummary}
          disabled={downloading}
          className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold h-11 px-5 shadow-sm flex items-center gap-2 shrink-0 cursor-pointer"
        >
          {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
          <span>{downloading ? 'Compiling PDF...' : '1-Click Doctor Summary (PDF)'}</span>
        </Button>
      </div>

      {/* Generated Handover Reports History */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Previously Generated Summaries</h2>
        {loading ? (
          <div className="p-10 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
            Loading history...
          </div>
        ) : reports.length === 0 ? (
          <div className="p-10 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
            <CheckCircle2 className="w-8 h-8 mx-auto text-blue-600" />
            <p className="text-sm font-semibold text-slate-800">Ready to Generate</p>
            <p className="text-xs text-slate-500">
              Click &ldquo;1-Click Doctor Summary (PDF)&rdquo; above to download your consultation brief.
            </p>
          </div>
        ) : (
          reports.map((rep) => (
            <div key={rep._id} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-sm font-bold text-slate-900">
                  Summary generated on {new Date(rep.generatedAt).toLocaleString()}
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
                    Avg BP: {rep.vitalsSummary?.avgBloodPressure || 'N/A'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    Logs: {rep.vitalsSummary?.totalReadings ?? 0}
                  </span>
                </div>
              </div>
              {rep.clinicalSynthesisText && (
                <p className="text-xs sm:text-sm text-slate-600">{rep.clinicalSynthesisText}</p>
              )}
              {rep.symptomTimeline && rep.symptomTimeline.length > 0 && (
                <div className="text-xs text-slate-500">
                  Symptoms tracked: {rep.symptomTimeline.join(', ')}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

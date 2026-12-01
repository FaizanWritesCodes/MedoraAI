'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ShieldCheck, Download, Trash2, CheckCircle2, ArrowLeft } from 'lucide-react';

export default function SettingsAndPrivacyPage() {
  const [isExporting, setIsExporting] = useState(false);
  const [purgeConfirmation, setPurgeConfirmation] = useState('');
  const [isPurging, setIsPurging] = useState(false);
  const [purgeStatus, setPurgeStatus] = useState<string | null>(null);

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      const res = await fetch('/api/user/export');
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medora-health-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert('Failed to export records. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePurgeData = async () => {
    if (purgeConfirmation !== 'DELETE_MY_HEALTH_DATA') {
      alert('Please type "DELETE_MY_HEALTH_DATA" exactly to confirm.');
      return;
    }

    if (!confirm('Are you absolutely sure? This action is permanent and cannot be undone.')) {
      return;
    }

    setIsPurging(true);
    setPurgeStatus(null);
    try {
      const res = await fetch('/api/user/purge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: purgeConfirmation }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to purge data');
      setPurgeStatus('Your personal health records have been permanently purged.');
      setPurgeConfirmation('');
    } catch (err: any) {
      alert(err.message || 'Error purging data.');
    } finally {
      setIsPurging(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl pb-16">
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
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>GDPR Compliant</span>
        </div>
      </div>

      <div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">
          Profile & Privacy Controls
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed mt-2 max-w-2xl">
          Manage your personal health profile, consent preferences, and patient data sovereignty rights.
        </p>
      </div>

      {/* Local AI Architecture Status */}
      <div className="p-7 rounded-2xl bg-white border border-emerald-900/60 backdrop-blur-md shadow-xl">
        <div className="flex items-center gap-4 mb-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-950/60 border border-emerald-800/60 flex items-center justify-center text-emerald-400 flex-shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Privacy-Conscious Local Architecture</h3>
            <span className="text-sm text-emerald-400 font-semibold">100% Offline AI Consultations</span>
          </div>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Medora uses your local Ollama engine for natural language health consultations. Your symptom chat is processed directly on your machine without third-party LLM cloud transmission.
        </p>
      </div>

      {/* Patient Sovereignty: Export & Purge */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
        {/* Data Export */}
        <div className="p-7 rounded-2xl bg-white border border-slate-200 backdrop-blur-md flex flex-col justify-between shadow-xl">
          <div>
            <div className="w-12 h-12 rounded-xl bg-blue-950/60 border border-blue-800/60 flex items-center justify-center text-blue-400 mb-4">
              <Download className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Export Medical Records</h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Download your complete personal health timeline, vitals logs, prescriptions, and handover reports as a structured JSON bundle.
            </p>
          </div>
          <Button
            onClick={handleExportData}
            disabled={isExporting}
            className="w-full rounded-full bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm h-11 shadow-lg shadow-blue-600/30 transition-transform hover:-translate-y-0.5"
          >
            {isExporting ? 'Generating Bundle...' : 'Export Complete History'}
          </Button>
        </div>

        {/* Right to be Forgotten / Purge */}
        <div className="p-7 rounded-2xl bg-white border border-rose-200 backdrop-blur-md flex flex-col justify-between shadow-xl">
          <div>
            <div className="w-12 h-12 rounded-xl bg-rose-950/60 border border-rose-800/60 flex items-center justify-center text-rose-400 mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Right to be Forgotten</h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              Permanently purge all your vitals readings, prescriptions, schedules, and clinical reports from the database.
            </p>
          </div>

          <div className="space-y-4">
            {purgeStatus && (
              <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 text-sm flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                <span>{purgeStatus}</span>
              </div>
            )}
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1.5">
                Type <span className="font-mono text-rose-400">DELETE_MY_HEALTH_DATA</span> to confirm:
              </label>
              <input
                type="text"
                value={purgeConfirmation}
                onChange={(e) => setPurgeConfirmation(e.target.value)}
                placeholder="DELETE_MY_HEALTH_DATA"
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
            <Button
              onClick={handlePurgeData}
              disabled={isPurging || purgeConfirmation !== 'DELETE_MY_HEALTH_DATA'}
              variant="destructive"
              className="w-full rounded-full text-sm font-bold h-11 bg-rose-600 hover:bg-rose-500 shadow-lg shadow-rose-600/30 transition-transform hover:-translate-y-0.5"
            >
              {isPurging ? 'Purging Records...' : 'Permanently Delete Health History'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

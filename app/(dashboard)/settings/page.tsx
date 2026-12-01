'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ShieldCheck, Download, Trash2, CheckCircle2, ArrowLeft, FileText, UserCheck, Loader2 } from 'lucide-react';

export default function SettingsAndPrivacyPage() {
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingJson, setIsExportingJson] = useState(false);
  const [purgeConfirmation, setPurgeConfirmation] = useState('');
  const [isPurging, setIsPurging] = useState(false);
  const [purgeStatus, setPurgeStatus] = useState<string | null>(null);

  // Patient Profile Context (injected automatically into AI consultations)
  const [bloodGroup, setBloodGroup] = useState('');
  const [biologicalSex, setBiologicalSex] = useState('');
  const [allergiesText, setAllergiesText] = useState('');
  const [conditionsText, setConditionsText] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/profile')
      .then((r) => r.json())
      .then((d) => {
        if (d?.profile) {
          setBloodGroup(d.profile.bloodGroup || '');
          setBiologicalSex(d.profile.biologicalSex || '');
          setAllergiesText((d.profile.allergies || []).join(', '));
          setConditionsText((d.profile.chronicConditions || []).join(', '));
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    setProfileSavedMsg(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bloodGroup,
          biologicalSex: biologicalSex || undefined,
          allergies: allergiesText,
          chronicConditions: conditionsText,
        }),
      });
      if (!res.ok) throw new Error('Save failed');
      setProfileSavedMsg('Medical profile saved! Medora AI will use your allergies and conditions automatically.');
    } catch {
      alert('Failed to update medical profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleExport = async (format: 'pdf' | 'json') => {
    if (format === 'pdf') setIsExportingPdf(true);
    else setIsExportingJson(true);
    try {
      const res = await fetch(`/api/user/export?format=${format}`);
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const dateStr = new Date().toISOString().split('T')[0];
      a.download = format === 'pdf' ? `medora-health-record-${dateStr}.pdf` : `medora-health-export-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert(`Failed to export ${format.toUpperCase()} records. Please try again.`);
    } finally {
      setIsExportingPdf(false);
      setIsExportingJson(false);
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
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-50 transition-all shadow-sm group"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-blue-600 group-hover:-translate-x-1 transition-transform" />
            <span>Back to Dashboard</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-50 transition-all shadow-sm"
          >
            <span>Main Page</span>
          </Link>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>Privacy-First Local Storage</span>
        </div>
      </div>

      <div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">
          Profile & Privacy Controls
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed mt-2 max-w-2xl">
          Manage your medical background for personalized AI context, export structured PDF reports, or purge your stored data.
        </p>
      </div>

      {/* Local AI Architecture Status */}
      <div className="p-6 rounded-2xl bg-white border border-emerald-200 shadow-sm">
        <div className="flex items-center gap-4 mb-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 flex-shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Privacy-Conscious Local Architecture</h3>
            <span className="text-sm text-emerald-700 font-semibold">100% On-Device AI Reasoning (Ollama)</span>
          </div>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">
          Medora uses your local Ollama engine for medical reasoning and keeps your persistent health records isolated per user in MongoDB.
        </p>
      </div>

      {/* Profile Context Form (Allergies & Conditions injected into AI chat) */}
      <form onSubmit={handleSaveProfile} className="p-7 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Personal Medical Baseline</h3>
            <p className="text-xs text-slate-500">
              Automatically referenced by Medora AI and included on your Doctor Summary PDFs
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Blood Group</label>
            <input
              type="text"
              placeholder="e.g. O+, B+, A-"
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Biological Sex</label>
            <select
              value={biologicalSex}
              onChange={(e) => setBiologicalSex(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Prefer not to say</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Known Allergies (comma-separated)</label>
            <input
              type="text"
              placeholder="e.g. Penicillin, Dust, Peanuts"
              value={allergiesText}
              onChange={(e) => setAllergiesText(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Chronic Conditions (comma-separated)</label>
            <input
              type="text"
              placeholder="e.g. Type 2 Diabetes, Hypertension"
              value={conditionsText}
              onChange={(e) => setConditionsText(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {profileSavedMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{profileSavedMsg}</span>
          </div>
        )}

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={isSavingProfile}
            className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold px-6 h-10 shadow-sm cursor-pointer"
          >
            {isSavingProfile ? 'Saving Profile...' : 'Save Medical Profile'}
          </Button>
        </div>
      </form>

      {/* Patient Sovereignty: Structured PDF Export & Purge */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
        {/* Structured PDF & JSON Data Export */}
        <div className="p-7 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between shadow-sm">
          <div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 mb-4">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Export Medical Records</h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Download your complete health timeline, vitals logs, symptom trajectories, allergies, and medication schedules as a structured <strong className="font-semibold text-slate-900">PDF</strong> report (or raw JSON backup).
            </p>
          </div>
          <div className="space-y-2.5">
            <Button
              onClick={() => handleExport('pdf')}
              disabled={isExportingPdf}
              className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm h-11 shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {isExportingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              <span>{isExportingPdf ? 'Generating Structured PDF...' : 'Export Structured PDF'}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => handleExport('json')}
              disabled={isExportingJson}
              className="w-full rounded-xl border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs h-10 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>{isExportingJson ? 'Generating JSON...' : 'Download Raw JSON Backup'}</span>
            </Button>
          </div>
        </div>

        {/* Right to be Forgotten / Purge */}
        <div className="p-7 rounded-2xl bg-white border border-rose-200 flex flex-col justify-between shadow-sm">
          <div>
            <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Right to be Forgotten</h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              Permanently purge all your vitals readings, prescriptions, schedules, and clinical reports from the database.
            </p>
          </div>

          <div className="space-y-4">
            {purgeStatus && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
                <span>{purgeStatus}</span>
              </div>
            )}
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1.5">
                Type <span className="font-mono text-rose-600">DELETE_MY_HEALTH_DATA</span> to confirm:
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
              className="w-full rounded-xl text-sm font-bold h-11 bg-rose-600 hover:bg-rose-700 text-white shadow-sm cursor-pointer"
            >
              {isPurging ? 'Purging Records...' : 'Permanently Delete Health History'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

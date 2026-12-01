'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  ArrowLeft,
  Pill,
  PauseCircle,
  PlayCircle,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ScheduleItem {
  _id: string;
  medicineName: string;
  dosage: string;
  form: string;
  instructions?: string;
  timeSlots: string[];
  isActive: boolean;
  logs: Array<{
    scheduledFor: string;
    actionTakenAt?: string;
    status: 'pending' | 'taken' | 'skipped' | 'missed';
  }>;
}

export default function RemindersPage() {
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [stats, setStats] = useState({ activeCount: 0, takenToday: 0, totalActiveSlots: 0, adherencePct: 0 });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [medName, setMedName] = useState('');
  const [dosage, setDosage] = useState('');
  const [slotsText, setSlotsText] = useState('09:00, 21:00');
  const [instructions, setInstructions] = useState('');

  const fetchReminders = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/reminders');
      const data = await res.json();
      if (data?.success) {
        setSchedules(data.schedules || []);
        if (data.stats) setStats(data.stats);
      }
    } catch (err) {
      console.error('Failed to load reminders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReminders();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    setSubmitting(true);
    try {
      const timeSlots = slotsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medicineName: medName.trim(),
          dosage: dosage.trim() || 'As directed',
          timeSlots: timeSlots.length ? timeSlots : ['09:00'],
          instructions: instructions.trim(),
        }),
      });
      if (!res.ok) throw new Error('Failed to create reminder');
      setMedName('');
      setDosage('');
      setInstructions('');
      await fetchReminders();
    } catch {
      alert('Failed to add medication reminder.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (id: string, action: 'taken' | 'skipped' | 'toggle') => {
    try {
      const res = await fetch(`/api/reminders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (res.ok) await fetchReminders();
    } catch {
      alert('Action failed. Please try again.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this medication reminder?')) return;
    try {
      const res = await fetch(`/api/reminders/${id}`, { method: 'DELETE' });
      if (res.ok) await fetchReminders();
    } catch {
      alert('Failed to delete reminder.');
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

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
            href="/assistant"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-all shadow-sm"
          >
            <span>AI Assistant</span>
          </Link>
        </div>

        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          {stats.adherencePct}% Today&apos;s Adherence ({stats.takenToday}/{stats.totalActiveSlots})
        </span>
      </div>

      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600">
            <Clock className="w-6 h-6" />
          </div>
          <span>Medication Reminders & Adherence</span>
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          Track daily doses with 1-click Taken/Skipped logs, or add reminders directly from Medora AI conversations.
        </p>
      </div>

      {/* Quick Add Reminder Form */}
      <form onSubmit={handleAdd} className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <Plus className="w-4 h-4 text-blue-600" />
          Add Medication Schedule
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Medicine (e.g. Dolo 650)"
            value={medName}
            onChange={(e) => setMedName(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            placeholder="Dosage (e.g. 650mg)"
            value={dosage}
            onChange={(e) => setDosage(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            placeholder="Times (e.g. 09:00, 21:00)"
            value={slotsText}
            onChange={(e) => setSlotsText(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            placeholder="Instructions (e.g. After meals)"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold px-5 h-10 cursor-pointer"
          >
            {submitting ? 'Adding...' : 'Add Reminder'}
          </Button>
        </div>
      </form>

      {/* Reminders List */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
            Loading reminders...
          </div>
        ) : schedules.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
            <Pill className="w-10 h-10 mx-auto text-slate-400" />
            <h3 className="font-bold text-slate-900">No Medication Reminders Yet</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Add a medication above, or mention a medicine you take in the AI Voice Assistant to create a 1-click reminder.
            </p>
          </div>
        ) : (
          schedules.map((s) => {
            const todayLogs = (s.logs || []).filter(
              (l) => new Date(l.actionTakenAt || l.scheduledFor).toISOString().split('T')[0] === todayStr
            );
            const takenCount = todayLogs.filter((l) => l.status === 'taken').length;
            const skippedCount = todayLogs.filter((l) => l.status === 'skipped').length;

            return (
              <div
                key={s._id}
                className={`p-5 rounded-2xl bg-white border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  s.isActive ? 'border-slate-200' : 'border-slate-200 opacity-70'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-base text-slate-900">{s.medicineName}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      {s.dosage}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                        s.isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {s.isActive ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 flex flex-wrap gap-2">
                    <span>Times: {(s.timeSlots || []).join(', ')}</span>
                    {s.instructions && <span>• {s.instructions}</span>}
                    <span>• Today: {takenCount} taken, {skippedCount} skipped</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleAction(s._id, 'taken')}
                    disabled={!s.isActive}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold h-9 px-3.5 flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Taken</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleAction(s._id, 'skipped')}
                    disabled={!s.isActive}
                    className="rounded-xl border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold h-9 px-3 flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Skip</span>
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleAction(s._id, 'toggle')}
                    title={s.isActive ? 'Pause reminder' : 'Resume reminder'}
                    className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                  >
                    {s.isActive ? <PauseCircle className="w-4 h-4" /> : <PlayCircle className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(s._id)}
                    title="Delete reminder"
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

'use client';

import { Clock, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/card';

export default function RemindersPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
          <Clock className="w-6 h-6 text-emerald-600" />
          Medication Reminders & Adherence Tracker
        </h1>
        <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
          Daily dosage checklist, taken/skipped logs, and 7-day adherence compliance metrics.
        </p>
      </div>

      <Card className="p-8 text-center text-gray-500 dark:text-slate-400">
        <Clock className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
        <h3 className="font-semibold text-gray-800 dark:text-slate-200">Daily Checklist Ready</h3>
        <p className="text-xs mt-1">Interactive medication schedules activate in Phase 4.</p>
      </Card>
    </div>
  );
}

'use client';

import { ClipboardList } from 'lucide-react';
import { Card } from '@/components/ui/card';

export default function DoctorReportsPage() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
          <ClipboardList className="w-6 h-6 text-indigo-600" />
          Doctor Handover Report Generator
        </h1>
        <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
          Structured clinical synthesis combining vitals trends, active medications, and symptom timelines into a downloadable PDF report.
        </p>
      </div>

      <Card className="p-8 text-center text-gray-500 dark:text-slate-400">
        <ClipboardList className="w-10 h-10 mx-auto mb-2 text-indigo-500" />
        <h3 className="font-semibold text-gray-800 dark:text-slate-200">Clinical Handover Generator</h3>
        <p className="text-xs mt-1">ReportLab PDF compiler and synthesis pipeline arrives in Phase 6.</p>
      </Card>
    </div>
  );
}

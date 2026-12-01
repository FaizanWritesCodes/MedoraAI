'use client';

import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Activity,
  HeartPulse,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Sparkles,
  ShieldAlert,
  Clock,
  RefreshCw,
  HelpCircle,
  FileText,
  Pill,
  ArrowLeft,
  FileDown,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';

interface IRecurringSymptom {
  symptom: string;
  frequency: number;
  isRecurring: boolean;
  firstDate: string;
  lastDate: string;
  predominantSeverity: string;
  trend?: 'worsening' | 'improving' | 'stable' | 'unrated';
}

interface IMedicationHistoryItem {
  name: string;
  dosages: string[];
  count: number;
  firstLogged: string;
  lastLogged: string;
}

interface IAnalysisData {
  hasData: boolean;
  metrics: {
    totalRecords: number;
    abnormalEntries: number;
    abnormalPercentage: number;
    avgBloodPressure: string;
    avgGlucose: string;
    medicationsLogged: string[];
  };
  recurringSymptoms: IRecurringSymptom[];
  medicationHistory?: IMedicationHistoryItem[];
  concerningPatterns?: string[];
  followUpSuggestions?: string[];
  allergies?: string[];
  conditions?: string[];
  lifestyleFactors?: string[];
  timeline: Array<{
    date: string;
    symptomCount: number;
    avgBpSys: number | null;
    avgGlucose: number | null;
  }>;
  insights: string[];
  disclaimer: string;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<IAnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleOneClickDoctorPdf = async () => {
    setDownloadingPdf(true);
    try {
      const res = await fetch('/api/user/export?format=pdf&type=doctor_summary');
      if (!res.ok) throw new Error('Failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medora-doctor-summary-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Failed to generate Doctor Summary PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  useEffect(() => {
    fetchAnalysis();
  }, []);

  const fetchAnalysis = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/health-analysis');
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (err) {
      console.error('Failed to load health analysis:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl pb-16">
      {/* Top Navigation Row with Back Buttons */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-50 transition-all shadow-sm"
          >
            <span>Main Page</span>
          </Link>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
          <span>Pattern Intelligence</span>
        </div>
      </div>

      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 shrink-0">
              <TrendingUp className="w-6 h-6" />
            </div>
            <span>Personal Health Analysis & Patterns</span>
          </h1>
          <p className="text-sm md:text-base text-slate-600 mt-2 leading-relaxed max-w-2xl font-normal">
            Longitudinal trend recognition, recurring symptom detection, and actionable health observations.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          <Button
            onClick={handleOneClickDoctorPdf}
            disabled={downloadingPdf}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm gap-2 rounded-xl h-11 px-5 shadow-sm cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-4 h-4 shrink-0" />
            <span>{downloadingPdf ? 'Generating PDF...' : '1-Click Doctor Summary'}</span>
          </Button>
          <Button
            variant="outline"
            onClick={fetchAnalysis}
            disabled={loading}
            className="border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm gap-2 rounded-xl h-11 px-4 shadow-sm cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 text-blue-600 shrink-0 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Mandatory Medical Disclaimer Banner */}
      <div className="p-4 md:p-5 rounded-2xl bg-blue-50/60 border border-blue-200 text-slate-800 flex items-start gap-3.5 shadow-sm">
        <div className="p-2 rounded-xl bg-blue-100 text-blue-700 flex-shrink-0 mt-0.5">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div className="text-sm leading-relaxed space-y-1">
          <div className="font-bold text-blue-950 text-base">
            Medical Disclaimer & Clinical Purpose
          </div>
          <p className="text-slate-600">
            Health observations and pattern recognitions are derived from your self-reported logs and AI conversations.{' '}
            <strong className="text-slate-900 font-semibold">
              They do not constitute a medical diagnosis and are never a substitute for a qualified doctor's care.
            </strong>{' '}
            Always consult your physician for medical advice, persistent symptoms, or health emergencies.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="p-16 text-center text-slate-400">
          <RefreshCw className="w-8 h-8 mx-auto mb-3 text-blue-500 animate-spin" />
          <p>Analyzing health history and symptom patterns...</p>
        </div>
      ) : !data || !data.hasData ? (
        <Card className="bg-white border-slate-200 p-12 text-center text-slate-400 shadow-xl">
          <TrendingUp className="w-12 h-12 mx-auto mb-3 text-slate-600" />
          <h3 className="font-semibold text-lg text-slate-800">No Health Records to Analyze Yet</h3>
          <p className="text-sm text-slate-500 mt-1 mb-5 max-w-md mx-auto">
            Speak or chat with the AI Medical Assistant, or record your daily vitals in the Health Tracker to generate
            your health pattern analysis.
          </p>
          <div className="flex justify-center gap-3">
            <Link href="/assistant">
              <Button className="bg-blue-600 hover:bg-blue-500 text-white text-sm">
                Chat with Assistant
              </Button>
            </Link>
            <Link href="/health">
              <Button variant="outline" className="border-slate-200 text-slate-800 text-sm">
                Go to Health Tracker
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Key Metric Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-white border-slate-200 shadow-md">
              <CardContent className="p-5">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Total Health Logs
                </span>
                <div className="text-2xl font-extrabold text-slate-900">{data.metrics.totalRecords}</div>
                <span className="text-xs text-slate-500 mt-1 block">Chronological entries</span>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-md">
              <CardContent className="p-5">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Average Blood Pressure
                </span>
                <div className="text-2xl font-extrabold text-blue-400">{data.metrics.avgBloodPressure}</div>
                <span className="text-xs text-slate-500 mt-1 block">AHA/ACC evaluated baseline</span>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-md">
              <CardContent className="p-5">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Average Glucose
                </span>
                <div className="text-2xl font-extrabold text-emerald-400">{data.metrics.avgGlucose}</div>
                <span className="text-xs text-slate-500 mt-1 block">Glycemic monitoring</span>
              </CardContent>
            </Card>

            <Card className="bg-white border-slate-200 shadow-md">
              <CardContent className="p-5">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Abnormal Flags
                </span>
                <div
                  className={`text-2xl font-extrabold ${
                    data.metrics.abnormalEntries > 0 ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  {data.metrics.abnormalEntries}{' '}
                  <span className="text-xs font-normal text-slate-400">({data.metrics.abnormalPercentage}%)</span>
                </div>
                <span className="text-xs text-slate-500 mt-1 block">Clinically elevated events</span>
              </CardContent>
            </Card>
          </div>

          {/* AI Health Summary & Insights */}
          <Card className="bg-white border-slate-200 shadow-xl overflow-hidden">
            <CardHeader className="p-5 pb-3 border-b border-slate-200">
              <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-400" />
                <span>AI Health Pattern Summary</span>
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Understandable observations synthesized from your health history and symptom logs.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-5 space-y-3">
              <div className="space-y-2.5">
                {data.insights.map((insight, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 leading-relaxed flex items-start gap-3"
                  >
                    <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0 mt-2" />
                    <span>{insight}</span>
                  </div>
                ))}
              </div>

              {data.metrics.medicationsLogged.length > 0 && (
                <div className="pt-3 border-t border-slate-200 flex items-center gap-2 flex-wrap text-xs">
                  <span className="text-slate-600 font-semibold flex items-center gap-1.5">
                    <Pill className="w-3.5 h-3.5 text-blue-600" /> User-Reported Medications:
                  </span>
                  {(data.medicationHistory && data.medicationHistory.length > 0
                    ? data.medicationHistory
                    : data.metrics.medicationsLogged.map((name) => ({ name, dosages: [], count: 1, firstLogged: '', lastLogged: '' }))
                  ).map((med, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-medium"
                    >
                      {med.name}
                      {med.dosages?.length ? ` (${med.dosages.join('/')})` : ''}
                      {med.count > 1 ? ` ×${med.count}` : ''}
                    </span>
                  ))}
                </div>
              )}

              {(data.allergies?.length || data.conditions?.length || data.lifestyleFactors?.length) ? (
                <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-2 text-xs">
                  {data.allergies?.map((a, idx) => (
                    <span key={`al-${idx}`} className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-medium">
                      Allergy: {a}
                    </span>
                  ))}
                  {data.conditions?.map((c, idx) => (
                    <span key={`cond-${idx}`} className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                      Condition: {c}
                    </span>
                  ))}
                  {data.lifestyleFactors?.map((lf, idx) => (
                    <span key={`lf-${idx}`} className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-medium">
                      Lifestyle: {lf}
                    </span>
                  ))}
                </div>
              ) : null}

              {data.followUpSuggestions && data.followUpSuggestions.length > 0 && (
                <div className="pt-3 border-t border-slate-200 space-y-1.5">
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">Suggested Follow-Up</div>
                  {data.followUpSuggestions.map((s, idx) => (
                    <p key={idx} className="text-xs sm:text-sm text-slate-600 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </p>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recurring Symptoms & Pattern Detector */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-white border-slate-200 shadow-xl">
              <CardHeader className="p-5 pb-3 border-b border-slate-200">
                <CardTitle className="text-base md:text-lg font-bold text-slate-900 flex items-center justify-between">
                  <span>Recurring Symptoms & Frequency</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-normal">
                    {data.recurringSymptoms.length} Reported Symptoms
                  </span>
                </CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Symptoms flagged as recurring if reported multiple times across conversation logs.
                </CardDescription>
              </CardHeader>

              <CardContent className="p-5">
                {data.recurringSymptoms.length === 0 ? (
                  <div className="text-center py-6 text-slate-500 text-sm">No specific symptoms logged.</div>
                ) : (
                  <div className="space-y-3">
                    {data.recurringSymptoms.map((sym, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between flex-wrap gap-2"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900">{sym.symptom}</span>
                            {sym.isRecurring && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                                Recurring Pattern
                              </span>
                            )}
                            {sym.trend && sym.trend !== 'unrated' && (
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold capitalize ${
                                  sym.trend === 'worsening'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : sym.trend === 'improving'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {sym.trend}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-2">
                            <span>First: {new Date(sym.firstDate).toLocaleDateString()}</span>
                            <span>•</span>
                            <span>Last: {new Date(sym.lastDate).toLocaleDateString()}</span>
                            <span>•</span>
                            <span
                              className={`capitalize font-medium ${
                                sym.predominantSeverity === 'severe'
                                  ? 'text-red-600'
                                  : sym.predominantSeverity === 'moderate'
                                  ? 'text-amber-600'
                                  : 'text-blue-600'
                              }`}
                            >
                              {sym.predominantSeverity}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-lg font-extrabold text-blue-600">{sym.frequency}</span>
                          <span className="text-xs text-slate-500 ml-1">times</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Longitudinal Trend Chart */}
            <Card className="bg-white border-slate-200 shadow-xl">
              <CardHeader className="p-5 pb-3 border-b border-slate-200">
                <CardTitle className="text-base md:text-lg font-bold text-slate-900 flex items-center justify-between">
                  <span>Symptom Frequency Over Time</span>
                  <span className="text-xs text-slate-400 font-normal">Recent Reporting Days</span>
                </CardTitle>
                <CardDescription className="text-xs text-slate-400">
                  Visual timeline of reported symptoms across dates.
                </CardDescription>
              </CardHeader>

              <CardContent className="p-5">
                <div className="h-[260px] w-full">
                  {data.timeline.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-slate-500 text-xs">
                      Need at least 2 reporting days for trend visualization.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.timeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis
                          dataKey="date"
                          stroke="#64748b"
                          tick={{ fill: '#64748b', fontSize: 11 }}
                          tickFormatter={val => val.slice(5)} // MM-DD
                        />
                        <YAxis
                          stroke="#64748b"
                          tick={{ fill: '#64748b', fontSize: 11 }}
                          allowDecimals={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#ffffff',
                            border: '1px solid #cbd5e1',
                            borderRadius: '12px',
                            color: '#0f172a',
                            fontSize: '12px',
                          }}
                        />
                        <Bar
                          dataKey="symptomCount"
                          name="Reported Symptoms"
                          fill="#3b82f6"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import Link from 'next/link';
import {
  Activity,
  HeartPulse,
  TrendingUp,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  PhoneCall,
  Sparkles,
  Mic,
  FileText,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function DashboardOverviewPage() {
  const clinicalModules = [
    {
      title: 'AI Voice Assistant',
      description: 'Two-way voice & text interaction in Hindi, English, and Hinglish powered by locally running Ollama (Llama 3).',
      href: '/assistant',
      icon: Mic,
      badge: 'Two-Way Voice',
      tags: ['Hindi & English', 'Ollama Llama 3', 'Voice & Text'],
      btnText: 'Start Voice Consultation',
      color: 'blue',
    },
    {
      title: 'Automatic Health Logs',
      description: 'Automatically extracted symptoms, duration, severity, and vitals from your conversations, stored persistently.',
      href: '/health',
      icon: HeartPulse,
      badge: 'Auto-Extracted',
      tags: ['Auto-Captured', 'MongoDB Persistent', 'Timestamped'],
      btnText: 'View Health Logs',
      color: 'emerald',
    },
    {
      title: 'Health Analysis & Patterns',
      description: 'Identify recurring symptoms, analyze longitudinal vitals trends over time, and read plain-language summaries.',
      href: '/analytics',
      icon: TrendingUp,
      badge: 'Pattern AI',
      tags: ['Symptom Tracking', 'Vitals Trends', 'Clinical Summaries'],
      btnText: 'Explore Trends & Patterns',
      color: 'indigo',
    },
    {
      title: 'Emergency SOS Dialer',
      description: 'Instant one-click direct dial to National Emergency Helpline 112 via your native device dialer.',
      href: '/sos',
      icon: ShieldAlert,
      badge: 'Direct 112',
      tags: ['National 112', 'Native Dialer', 'Zero Delay'],
      alert: true,
      btnText: 'Open SOS Portal',
      color: 'red',
    },
  ];

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Welcome Banner - Clean Decent Light Theme */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 text-slate-900 shadow-sm relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200 mb-4">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Local AI Active • Ollama (Llama 3) • 100% Offline & Private Records</span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 mb-3 leading-tight">
            Welcome to Medora
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6 font-normal">
            Your personal bilingual AI medical assistant. Consult symptoms using natural voice in Hindi, English, or Hinglish, track your health logs automatically, and monitor longitudinal vitals securely on your device.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link href="/assistant">
              <Button size="lg" className="rounded-xl h-11 px-5 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm flex items-center gap-2">
                <Mic className="w-4 h-4" />
                <span>Open Voice Assistant</span>
              </Button>
            </Link>
            <Link href="/health">
              <Button size="lg" variant="outline" className="rounded-xl h-11 px-5 text-sm font-semibold bg-white hover:bg-slate-50 text-slate-700 border-slate-300 shadow-sm flex items-center gap-2">
                <HeartPulse className="w-4 h-4 text-blue-600" />
                <span>View Health Logs</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Emergency Immediate Action Banner */}
      <div
        className="p-6 rounded-2xl border border-red-200 bg-red-50 text-slate-900 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
        style={{ backgroundColor: '#fef2f2', borderColor: '#fecaca' }}
      >
        <div className="flex items-start sm:items-center gap-4 flex-1 min-w-0">
          <div
            className="w-12 h-12 rounded-xl border border-red-200 flex items-center justify-center shrink-0"
            style={{ backgroundColor: '#fee2e2' }}
          >
            <PhoneCall className="w-6 h-6 text-red-600 animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-base sm:text-lg font-bold text-red-950 tracking-tight">
              Immediate Medical Emergency?
            </h4>
            <p className="text-xs sm:text-sm text-red-900/80 leading-relaxed mt-1 max-w-xl font-normal">
              Do not wait for AI analysis for severe chest pain, sudden numbness, or acute shortness of breath. Call National Emergency Services immediately.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto">
          <a
            href="tel:112"
            style={{ backgroundColor: '#dc2626', color: '#ffffff' }}
            className="flex-1 sm:flex-none h-11 px-6 rounded-xl text-sm font-bold bg-red-600 hover:bg-red-700 text-white text-center flex items-center justify-center gap-2 shadow-sm transition-all hover:scale-105 active:scale-95 whitespace-nowrap"
          >
            <PhoneCall className="w-4 h-4" />
            <span>Call 112 Now</span>
          </a>
          <Link
            href="/sos"
            className="flex-1 sm:flex-none h-11 px-5 rounded-xl text-sm font-semibold bg-white text-red-700 text-center flex items-center justify-center border border-red-300 hover:bg-red-100/50 transition-colors shadow-sm whitespace-nowrap"
          >
            SOS Portal
          </Link>
        </div>
      </div>

      {/* Core Modules Grid */}
      <div className="space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-600">
              <Activity className="w-5 h-5" />
            </div>
            <span>Core Healthcare Modules</span>
          </h2>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 shadow-sm">
            5 Complete Modules
          </span>
        </div>

        {/* 2x2 Grid for Balanced, Clean, Decent Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {clinicalModules.map((module, i) => {
            const Icon = module.icon;
            return (
              <Link key={i} href={module.href} className="group flex">
                <div
                  className={`p-6 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all duration-150 flex flex-col justify-between w-full shadow-sm ${
                    module.alert ? 'hover:border-red-400' : ''
                  }`}
                >
                  <div>
                    {/* Header: Icon + Badge */}
                    <div className="flex items-center justify-between mb-4">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg group-hover:scale-105 transition-transform border ${
                          module.alert
                            ? 'bg-red-50 border-red-200 text-red-600'
                            : module.color === 'emerald'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                            : module.color === 'indigo'
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-600'
                            : 'bg-blue-50 border-blue-200 text-blue-600'
                        }`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>

                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                          module.alert
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {module.badge}
                      </span>
                    </div>

                    {/* Title & Description */}
                    <h3
                      className={`text-lg font-bold text-slate-900 transition-colors mb-2 ${
                        module.alert ? 'group-hover:text-red-600' : 'group-hover:text-blue-600'
                      }`}
                    >
                      {module.title}
                    </h3>

                    <p className="text-sm text-slate-600 leading-relaxed mb-4 font-normal">
                      {module.description}
                    </p>

                    {/* Feature Highlight Pills */}
                    <div className="flex flex-wrap gap-1.5 mb-5">
                      {module.tags.map((tag, tIdx) => (
                        <span
                          key={tIdx}
                          className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Action Button */}
                  <div
                    className={`flex items-center justify-between text-xs font-bold pt-4 border-t border-slate-100 transition-colors ${
                      module.alert
                        ? 'text-red-600 group-hover:text-red-700'
                        : 'text-blue-600 group-hover:text-blue-700'
                    }`}
                  >
                    <span>{module.btnText}</span>
                    <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Bot,
  HeartPulse,
  TrendingUp,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  PhoneCall,
  Sparkles,
  Mic,
  Activity,
} from 'lucide-react';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 selection:bg-blue-600 selection:text-white">
      {/* Header */}
      <header className="px-6 md:px-12 h-20 flex items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur-md sticky top-0 z-50 shadow-xs">
        <Link className="flex items-center gap-3 group" href="/">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-md shadow-blue-500/25 group-hover:scale-105 transition-transform">
            <span className="font-extrabold text-white text-lg">M</span>
          </div>
          <span className="font-bold text-2xl tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
            Medora
          </span>
        </Link>

        <nav className="flex items-center gap-4 sm:gap-8">
          <Link
            className="text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors hidden sm:block"
            href="#features"
          >
            Features
          </Link>
          <Link
            className="text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors hidden sm:block"
            href="#how-it-works"
          >
            How It Works
          </Link>

          <a
            href="tel:112"
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-100 transition-all shadow-xs"
            title="Dial National Emergency Services"
          >
            <PhoneCall className="w-3.5 h-3.5 animate-pulse text-rose-600" />
            <span className="hidden xs:inline">Emergency</span> 112
          </a>

          <Link href="/dashboard">
            <Button
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2 rounded-xl text-sm shadow-sm transition-transform hover:scale-105"
            >
              Open Dashboard
            </Button>
          </Link>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="w-full pt-16 pb-20 md:pt-28 md:pb-32 text-center px-4 bg-gradient-to-b from-blue-50/50 via-slate-50 to-white">
          <div className="max-w-4xl mx-auto flex flex-col items-center">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-blue-700 text-xs sm:text-sm font-semibold mb-8 shadow-xs">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Powered by Local AI (Ollama Llama 3)</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-slate-900 leading-[1.15] mb-6">
              Your Intelligent <br className="hidden sm:inline" />
              Health Assistant
            </h1>

            {/* Subtitle with generous line height */}
            <p className="text-slate-600 text-base sm:text-lg md:text-xl max-w-2xl leading-relaxed mb-10 font-normal">
              Understand your symptoms, organize your health information, and get instant bilingual AI insights—all powered securely on your device.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
              <Link href="/assistant" className="w-full sm:w-auto">
                <Button className="w-full sm:w-auto px-8 py-3.5 h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-base shadow-md shadow-blue-600/25 hover:scale-105 transition-all">
                  Open Voice Assistant
                </Button>
              </Link>

              <Link href="/dashboard" className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  className="w-full sm:w-auto px-8 py-3.5 h-12 rounded-full bg-white hover:bg-slate-100 text-slate-800 border-slate-300 font-bold text-base transition-all shadow-xs"
                >
                  Go to Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Core Features Section */}
        <section id="features" className="w-full py-20 px-4 md:px-8 border-t border-slate-200 bg-white">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
                Core Features
              </h2>
              <p className="text-slate-600 text-base max-w-xl mx-auto leading-relaxed">
                5 purpose-built modules designed to manage your health with complete privacy, simplicity, and voice support.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Feature 1: Two-Way Voice */}
              <Link href="/assistant" className="group flex">
                <div className="w-full p-7 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all duration-200 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 group-hover:scale-105 transition-transform">
                        <Mic className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                        Voice AI
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors">
                      AI Medical Assistant
                    </h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      Two-way voice interaction powered by local Ollama (Llama 3). Speak or chat freely in Hindi, English, or Hinglish with speech synthesis.
                    </p>
                  </div>
                  <div className="flex items-center text-xs font-semibold text-blue-600 pt-5 mt-5 border-t border-slate-100">
                    <span>Launch Voice Assistant</span>
                    <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>

              {/* Feature 2: Automatic Health Tracking */}
              <Link href="/health" className="group flex">
                <div className="w-full p-7 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all duration-200 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 group-hover:scale-105 transition-transform">
                        <HeartPulse className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Automatic
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors">
                      Automatic Health Tracking
                    </h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      No manual form filling required. As you chat, Medora automatically extracts symptoms, duration, severity, and medications with intelligent deduplication.
                    </p>
                  </div>
                  <div className="flex items-center text-xs font-semibold text-blue-600 pt-5 mt-5 border-t border-slate-100">
                    <span>View Health Logs</span>
                    <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>

              {/* Feature 3: Persistent Database */}
              <Link href="/dashboard" className="group flex">
                <div className="w-full p-7 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all duration-200 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 group-hover:scale-105 transition-transform">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                        Persistent
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors">
                      Secure Authentication
                    </h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      Each user has isolated, password-protected private health records permanently stored in MongoDB that survive server restarts.
                    </p>
                  </div>
                  <div className="flex items-center text-xs font-semibold text-blue-600 pt-5 mt-5 border-t border-slate-100">
                    <span>Access Dashboard</span>
                    <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>

              {/* Feature 4: Health Analysis */}
              <Link href="/analytics" className="group flex">
                <div className="w-full p-7 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all duration-200 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-12 h-12 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 group-hover:scale-105 transition-transform">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                        Insights
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors">
                      Health Analysis & Trends
                    </h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      Identifies recurring symptoms, tracks symptom changes over time, and generates easy-to-understand lifestyle and clinical observations.
                    </p>
                  </div>
                  <div className="flex items-center text-xs font-semibold text-blue-600 pt-5 mt-5 border-t border-slate-100">
                    <span>Explore Health Trends</span>
                    <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>

              {/* Feature 5: Emergency SOS */}
              <Link href="/sos" className="group flex">
                <div className="w-full p-7 rounded-2xl bg-white border border-rose-200 hover:border-rose-400 hover:shadow-lg transition-all duration-200 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 group-hover:scale-105 transition-transform">
                        <ShieldAlert className="w-6 h-6 animate-pulse" />
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        Emergency
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-rose-600 transition-colors">
                      Emergency SOS (112)
                    </h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      Single-click native phone dialer for India National Emergency Helpline 112, ambulance 108, and quick-dispatch location coordinates.
                    </p>
                  </div>
                  <div className="flex items-center text-xs font-semibold text-rose-600 pt-5 mt-5 border-t border-rose-100">
                    <span>Open SOS Portal</span>
                    <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>

              {/* Feature 6: Privacy Sovereignty */}
              <Link href="/settings" className="group flex">
                <div className="w-full p-7 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all duration-200 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 group-hover:scale-105 transition-transform">
                        <Activity className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        GDPR
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors">
                      Privacy & Data Controls
                    </h3>
                    <p className="text-slate-600 text-sm leading-relaxed">
                      Download your complete encrypted JSON health records anytime or permanently delete your profile and logs with one click.
                    </p>
                  </div>
                  <div className="flex items-center text-xs font-semibold text-blue-600 pt-5 mt-5 border-t border-slate-100">
                    <span>Manage Privacy</span>
                    <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="w-full py-20 px-4 md:px-8 border-t border-slate-200 bg-slate-50">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
                How Medora Works
              </h2>
              <p className="text-slate-600 text-base max-w-xl mx-auto leading-relaxed">
                Seamless three-step cycle connecting voice consultation to longitudinal tracking.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="p-7 rounded-2xl bg-white border border-slate-200 text-center flex flex-col items-center shadow-xs">
                <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-200 text-blue-600 font-extrabold text-lg flex items-center justify-center mb-4">
                  1
                </div>
                <h4 className="text-lg font-bold text-slate-900 mb-2">Speak or Type</h4>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Start a conversation in Hindi, English, or Hinglish describing your symptoms, duration, or medications.
                </p>
              </div>

              <div className="p-7 rounded-2xl bg-white border border-slate-200 text-center flex flex-col items-center shadow-xs">
                <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-200 text-blue-600 font-extrabold text-lg flex items-center justify-center mb-4">
                  2
                </div>
                <h4 className="text-lg font-bold text-slate-900 mb-2">Automatic Extraction</h4>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Medora extracts symptoms, duration, and severity into structured logs, deduplicating repetitive messages.
                </p>
              </div>

              <div className="p-7 rounded-2xl bg-white border border-slate-200 text-center flex flex-col items-center shadow-xs">
                <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-200 text-blue-600 font-extrabold text-lg flex items-center justify-center mb-4">
                  3
                </div>
                <h4 className="text-lg font-bold text-slate-900 mb-2">Longitudinal Trends</h4>
                <p className="text-slate-600 text-sm leading-relaxed">
                  Review historical recurrence patterns, track vitals evolution, and use the 1-click 112 dialer in emergencies.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Safety & Medical Responsibility Banner */}
        <section className="w-full py-16 px-4 md:px-8 bg-blue-50/70 border-t border-b border-blue-100 text-slate-800">
          <div className="max-w-4xl mx-auto text-center">
            <h3 className="text-2xl sm:text-3xl font-extrabold mb-4 text-slate-900">
              Medical Responsibility & Safety First
            </h3>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal max-w-2xl mx-auto mb-6">
              Medora AI provides educational health assistance and automated symptom journaling. It does not replace a certified medical doctor or clinical diagnosis.
            </p>
            <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-xl bg-white border border-rose-200 text-rose-700 text-sm font-semibold shadow-xs">
              <PhoneCall className="w-4 h-4 text-rose-600 animate-pulse" />
              <span>In acute medical emergencies, immediately dial <strong>112</strong></span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full py-10 px-6 md:px-12 border-t border-slate-200 bg-white flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-xs shadow-xs">
            M
          </div>
          <span className="font-bold text-lg text-slate-900">Medora</span>
          <span className="text-xs text-slate-500 pl-2 border-l border-slate-200">
            © 2026 Medora. All rights reserved.
          </span>
        </div>

        <div className="flex items-center gap-6 text-xs sm:text-sm font-medium text-slate-600">
          <Link href="/dashboard" className="hover:text-blue-600 transition-colors">
            Dashboard
          </Link>
          <Link href="/assistant" className="hover:text-blue-600 transition-colors">
            Voice Assistant
          </Link>
          <Link href="/health" className="hover:text-blue-600 transition-colors">
            Health Logs
          </Link>
          <Link href="/analytics" className="hover:text-blue-600 transition-colors">
            Health Analysis
          </Link>
          <Link href="/sos" className="hover:text-rose-600 transition-colors">
            Emergency SOS (112)
          </Link>
          <Link href="/settings" className="hover:text-blue-600 transition-colors">
            Privacy
          </Link>
        </div>
      </footer>
    </div>
  );
}

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-slate-50 text-slate-900 px-4 py-12 relative overflow-hidden selection:bg-blue-600 selection:text-white">
      {/* Ambient Radial Background Glow */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-gradient-to-b from-blue-600/15 via-indigo-600/5 to-transparent blur-[140px] rounded-full" />
      </div>

      <div className="w-full max-w-md relative z-10 space-y-6">
        {/* Back to Main Page Link */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-800 hover:text-slate-900 hover:border-blue-500/60 hover:bg-slate-100 transition-all shadow-sm group"
          >
            <ArrowLeft className="w-4 h-4 text-blue-400 group-hover:-translate-x-1 transition-transform" />
            <span>Back to Main Page</span>
          </Link>

          <Link href="/dashboard" className="text-xs font-semibold text-slate-500 hover:text-blue-400 transition-colors">
            Go to Dashboard →
          </Link>
        </div>

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <Link href="/" className="inline-flex items-center gap-3 mb-2 group">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30 group-hover:scale-105 transition-transform">
              <span className="font-extrabold text-slate-900 text-lg">M</span>
            </div>
            <span className="font-bold text-2xl tracking-tight text-slate-900 group-hover:text-blue-300 transition-colors">
              Medora
            </span>
          </Link>
          <span className="text-xs font-medium text-blue-400 tracking-wide">
            Your Bilingual AI Medical Assistant
          </span>
        </div>

        {/* Auth Card Container */}
        <div className="w-full bg-white border border-slate-200 rounded-3xl shadow-2xl p-7 sm:p-9 backdrop-blur-md">
          {children}
        </div>
      </div>
    </div>
  );
}

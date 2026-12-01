'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Bot,
  HeartPulse,
  TrendingUp,
  ShieldAlert,
  Settings,
  ShieldCheck,
  X,
  Activity,
  ChevronLeft,
  ArrowLeft,
  Home,
  PhoneCall,
  Mic,
  Clock,
  ClipboardList,
} from 'lucide-react';

const CLINICAL_NAV = [
  { name: 'Dashboard Overview', href: '/dashboard', icon: LayoutDashboard },
  { name: 'AI Voice Assistant', href: '/assistant', icon: Mic, badge: 'Voice AI' },
  { name: 'Health Logs & Tracker', href: '/health', icon: HeartPulse, badge: 'Auto-Sync' },
  { name: 'Health Analysis', href: '/analytics', icon: TrendingUp },
  { name: 'Med Reminders', href: '/reminders', icon: Clock },
  { name: 'Doctor Summary', href: '/doctor-reports', icon: ClipboardList },
  { name: 'Emergency SOS', href: '/sos', icon: ShieldAlert, alert: true },
];

const SYSTEM_NAV = [
  { name: 'Privacy & Settings', href: '/settings', icon: Settings },
];

interface SidebarProps {
  isMobileOpen: boolean;
  onMobileClose: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function DashboardSidebar({
  isMobileOpen,
  onMobileClose,
  isCollapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const pathname = usePathname();
  const [ollamaOnline, setOllamaOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/ollama-status')
      .then((res) => res.json())
      .then((data) => {
        if (active) setOllamaOnline(Boolean(data?.online));
      })
      .catch(() => {
        if (active) setOllamaOnline(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const renderNavItem = (
    item: { name: string; href: string; icon: any; badge?: string; alert?: boolean },
    compact: boolean
  ) => {
    const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
    const Icon = item.icon;

    if (compact) {
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={onMobileClose}
          title={item.name}
          className={`relative flex items-center justify-center w-11 h-11 rounded-xl mx-auto my-1 transition-all duration-150 ${
            isActive
              ? item.alert
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-blue-600 text-white shadow-sm'
              : item.alert
              ? 'text-rose-600 hover:bg-rose-50'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Icon className="w-5 h-5 flex-shrink-0" />
          {item.alert && (
            <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
          )}
        </Link>
      );
    }

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onMobileClose}
        className={`flex items-center gap-3.5 px-4 h-11 rounded-xl text-sm font-semibold transition-all duration-150 ${
          isActive
            ? item.alert
              ? 'bg-rose-600 text-white shadow-sm'
              : 'bg-blue-600 text-white shadow-sm'
            : item.alert
            ? 'text-rose-600 hover:bg-rose-50 hover:text-rose-700 border border-rose-200'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
        }`}
      >
        <Icon
          className={`w-5 h-5 flex-shrink-0 ${
            isActive ? 'text-white' : item.alert ? 'text-rose-600' : 'text-slate-500'
          }`}
        />
        <span className="flex-1 font-semibold tracking-tight whitespace-nowrap">{item.name}</span>
        {item.badge && (
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
              isActive
                ? 'bg-blue-700 text-white border-blue-500/50'
                : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            {item.badge}
          </span>
        )}
        {item.alert && (
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse flex-shrink-0" />
        )}
      </Link>
    );
  };

  const renderNavContent = (compact: boolean) => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 text-slate-900 select-none">
      {/* Brand Header */}
      <div
        className={`h-20 flex items-center border-b border-slate-200 px-5 ${
          compact ? 'justify-center' : 'justify-between'
        }`}
      >
        {compact ? (
          <Link
            href="/dashboard"
            onClick={onMobileClose}
            title="Medora Dashboard"
            className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
          >
            <span className="font-extrabold text-white text-base">M</span>
          </Link>
        ) : (
          <>
            <Link
              href="/dashboard"
              onClick={onMobileClose}
              className="flex items-center gap-3 hover:opacity-90 transition-opacity"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-sm flex-shrink-0">
                <span className="font-extrabold text-white text-lg">M</span>
              </div>
              <div>
                <span className="font-bold text-2xl tracking-tight text-slate-900 block leading-none">
                  Medora
                </span>
                <span className="text-[11px] text-blue-600 font-semibold tracking-wide">
                  Healthcare Portal
                </span>
              </div>
            </Link>

            {onToggleCollapse && (
              <button
                onClick={onToggleCollapse}
                className="hidden md:flex p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <button
              onClick={onMobileClose}
              className="md:hidden p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              title="Close menu"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Back to Main Page Button */}
      <div className={`pt-4 ${compact ? 'px-2 flex justify-center' : 'px-4'}`}>
        {compact ? (
          <Link
            href="/"
            title="Back to Main Landing Page"
            className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-200 text-blue-600 hover:text-blue-700 hover:border-slate-300 hover:bg-slate-100 flex items-center justify-center transition-all shadow-xs"
          >
            <Home className="w-5 h-5" />
          </Link>
        ) : (
          <Link
            href="/"
            className="flex items-center justify-center gap-2.5 px-4 h-11 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-100 transition-all shadow-xs group w-full"
            title="Return to Main Landing Page"
          >
            <ArrowLeft className="w-4 h-4 text-blue-600 group-hover:-translate-x-1 transition-transform" />
            <span>Back to Main Page</span>
          </Link>
        )}
      </div>

      {/* Navigation Links */}
      <nav className={`flex-1 overflow-y-auto ${compact ? 'px-2 py-4 space-y-4' : 'px-4 py-4 space-y-5'}`}>
        <div>
          {!compact && (
            <div className="px-3 pb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-blue-600" />
              Core Modules
            </div>
          )}
          <div className="space-y-1.5">
            {CLINICAL_NAV.map((item) => renderNavItem(item, compact))}
          </div>
        </div>

        <div>
          {!compact && (
            <div className="px-3 pb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              System & Security
            </div>
          )}
          <div className="space-y-1.5">
            {SYSTEM_NAV.map((item) => renderNavItem(item, compact))}
          </div>
        </div>
      </nav>

      {/* Emergency Quick Action in Sidebar */}
      {!compact && (
        <div className="px-4 pb-3">
          <a
            href="tel:112"
            style={{ backgroundColor: '#dc2626', color: '#ffffff' }}
            className="flex items-center justify-center gap-2 w-full h-10 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition-all shadow-sm cursor-pointer"
          >
            <PhoneCall className="w-3.5 h-3.5 animate-pulse" />
            <span>Emergency Call 112</span>
          </a>
        </div>
      )}

      {/* Local AI Status Footer */}
      <div className={`border-t border-slate-200 bg-white ${compact ? 'p-3 flex justify-center' : 'p-4'}`}>
        {compact ? (
          <div
            title={ollamaOnline ? 'Local AI Active (Ollama Llama 3)' : 'Local Clinical Engine Active'}
            className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600"
          >
            <ShieldCheck className="w-5 h-5" />
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 border border-emerald-200 flex items-center justify-center flex-shrink-0 text-emerald-700">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900 truncate tracking-tight">
                {ollamaOnline ? 'Local AI Active' : 'Local AI Secure'}
              </p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {ollamaOnline === null
                  ? 'Checking Ollama Llama 3...'
                  : ollamaOnline
                  ? 'Ollama • Llama 3 Live'
                  : 'Clinical Engine • Local Mode'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden md:flex flex-col flex-shrink-0 h-screen sticky top-0 z-30 transition-all duration-300 ${
          isCollapsed ? 'w-20' : 'w-80'
        }`}
      >
        {renderNavContent(isCollapsed)}
      </aside>

      {isMobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={onMobileClose}
          />
          <div className="relative w-80 max-w-[85vw] h-full shadow-2xl z-50">
            {renderNavContent(false)}
          </div>
        </div>
      )}
    </>
  );
}

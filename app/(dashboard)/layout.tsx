'use client';

import { useState } from 'react';
import { DashboardSidebar } from '@/components/dashboard-sidebar';
import { Menu, PanelLeft, PhoneCall, ShieldAlert, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-row font-sans selection:bg-blue-600 selection:text-white antialiased">
      {/* Docked Sidebar Navigation */}
      <DashboardSidebar
        isMobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden bg-slate-50">
        {/* Top Header Bar - Always shows Brand, Back Button, and Call 112 on all screen sizes */}
        <header className="h-16 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-200 flex items-center justify-between sticky top-0 z-20 flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Mobile Hamburger Menu */}
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 flex items-center justify-center transition-all cursor-pointer"
              aria-label="Open Navigation Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Desktop Collapse Toggle */}
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="hidden md:flex w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 hover:text-slate-900 items-center justify-center transition-all cursor-pointer"
              title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label="Toggle Navigation Sidebar"
            >
              <PanelLeft className="w-4 h-4" />
            </button>

            {/* Brand Logo & Name - ALWAYS visible */}
            <Link href="/dashboard" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-extrabold text-base shadow-sm">
                M
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-lg tracking-tight text-slate-900 leading-none">
                  Medora
                </span>
                <span className="text-[10px] text-blue-600 font-medium">
                  AI Medical Assistant
                </span>
              </div>
            </Link>

            {/* Back to Main Page Button */}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border border-slate-300 text-xs font-semibold transition-all shadow-sm group ml-2"
              title="Return to Main Landing Page"
            >
              <ArrowLeft className="w-4 h-4 text-blue-600 group-hover:-translate-x-0.5 transition-transform" />
              <span>Back to Main Page</span>
            </Link>
          </div>

          {/* Action Bar Right - Emergency 112 ALWAYS visible */}
          <div className="flex items-center gap-2.5">
            <a
              href="tel:112"
              style={{ backgroundColor: '#dc2626', color: '#ffffff' }}
              className="flex items-center gap-2 h-10 px-4 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white shadow-sm transition-all hover:scale-105 active:scale-95"
              title="Dial National Emergency Services (112)"
            >
              <PhoneCall className="w-4 h-4 animate-pulse flex-shrink-0" />
              <span>Call 112</span>
            </a>

            <Link
              href="/sos"
              className="h-10 px-3 rounded-xl bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 flex items-center justify-center gap-1.5 text-xs font-bold transition-colors shadow-sm"
              title="Emergency SOS Portal"
            >
              <ShieldAlert className="w-4 h-4 text-red-600" />
              <span className="hidden sm:inline">SOS</span>
            </Link>
          </div>
        </header>

        {/* Dynamic Page Container with generous margins and padding */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-5xl mx-auto w-full pb-16">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

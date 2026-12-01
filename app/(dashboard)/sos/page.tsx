'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  PhoneCall,
  MapPin,
  AlertTriangle,
  User,
  HeartPulse,
  Info,
  CheckCircle2,
  ExternalLink,
  Shield,
  Clock,
  ArrowLeft,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function SosPortalPage() {
  const [primaryNumber, setPrimaryNumber] = useState('112');
  const [customContactName, setCustomContactName] = useState('');
  const [customContactPhone, setCustomContactPhone] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  // GPS Coordinates state (permission-gated)
  const [gpsLocation, setGpsLocation] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedName = localStorage.getItem('medora_caregiver_name') || '';
      const savedPhone = localStorage.getItem('medora_caregiver_phone') || '';
      setCustomContactName(savedName);
      setCustomContactPhone(savedPhone);
    }
  }, []);

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== 'undefined') {
      localStorage.setItem('medora_caregiver_name', customContactName);
      localStorage.setItem('medora_caregiver_phone', customContactPhone);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    }
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser or device.');
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      position => {
        setGpsLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: Math.round(position.coords.accuracy),
        });
        setIsLocating(false);
      },
      error => {
        setIsLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError('Location permission was denied. You can still call 112 directly.');
        } else {
          setLocationError('Unable to retrieve location coordinates.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <div className="space-y-8 max-w-5xl pb-16">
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

        <div className="flex items-center gap-2 text-xs font-semibold text-red-600">
          <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
          <span>Direct Native Cellular Dialing</span>
        </div>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600">
            <ShieldAlert className="w-6 h-6 animate-pulse" />
          </div>
          <span>Emergency SOS & Quick Phone Dialer</span>
        </h1>
        <p className="text-sm md:text-base text-slate-600 mt-2 leading-relaxed font-normal">
          One-click native device dialer for National Emergency Services (112), ambulances, and personal emergency contacts.
        </p>
      </div>

      {/* Transparent Disclaimer Notice */}
      <div
        className="p-5 rounded-2xl border border-red-200 bg-red-50 text-slate-900 shadow-sm flex items-start gap-3.5"
        style={{ backgroundColor: '#fef2f2', borderColor: '#fecaca' }}
      >
        <div
          className="p-2 rounded-xl border border-red-200 text-red-600 flex-shrink-0 mt-0.5"
          style={{ backgroundColor: '#fee2e2' }}
        >
          <AlertTriangle className="w-5 h-5 text-red-600" />
        </div>
        <div className="text-sm leading-relaxed space-y-1">
          <div className="font-bold text-red-950 text-base">
            Device-Initiated Native Calling
          </div>
          <p className="text-red-900/90 font-normal">
            Clicking any emergency button below initiates a real phone call directly through{' '}
            <strong className="text-slate-900 font-bold">your device's native telephone dialer</strong> using your mobile network.{' '}
            Medora does not simulate or falsely claim that emergency services have been contacted in the background. If
            you are facing a life-threatening medical emergency, call 112 immediately.
          </p>
        </div>
      </div>

      {/* Main Single-Click National Emergency Action Card */}
      <Card
        className="border-2 border-red-200 shadow-sm p-6 sm:p-8 text-center relative overflow-hidden rounded-2xl"
        style={{ backgroundColor: '#fff5f5' }}
      >
        <div className="max-w-xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-100 border border-red-200 text-red-800 text-xs font-bold uppercase tracking-wider">
            All-In-One Emergency Helpline (India)
          </div>

          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            National Emergency Services: 112
          </h2>

          <p className="text-slate-600 text-sm leading-relaxed">
            Tapping the button below will immediately open your device's phone app with number <strong className="text-slate-900 font-bold">112</strong>{' '}
            (Police, Fire, Ambulance, Disaster Management).
          </p>

          <div className="pt-2">
            <a
              href="tel:112"
              style={{ backgroundColor: '#dc2626', color: '#ffffff' }}
              className="inline-flex items-center justify-center gap-3 px-8 py-4 sm:px-10 sm:py-5 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-lg sm:text-xl shadow-md transition-all transform hover:scale-105 active:scale-95"
            >
              <PhoneCall className="w-6 h-6 animate-bounce" />
              <span>DIAL 112 NOW</span>
            </a>
          </div>

          <div className="text-xs text-red-700 font-medium">
            Toll-Free • 24/7 Available • Works even with low cellular balance
          </div>
        </div>
      </Card>

      {/* Quick Service Dialers Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-white border-slate-200 shadow-md hover:border-slate-200 transition-all">
          <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-base text-slate-900">Ambulance Services</span>
                <span className="text-xs px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-semibold">108 / 102</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">Medical trauma & immediate ambulance dispatch.</p>
            </div>
            <a
              href="tel:108"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-rose-50 hover:border-rose-600/50 text-slate-800 font-semibold text-sm transition-colors"
            >
              <PhoneCall className="w-4 h-4 text-rose-500" />
              <span>Call 108</span>
            </a>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-md hover:border-slate-200 transition-all">
          <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-base text-slate-900">Police Assistance</span>
                <span className="text-xs px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-semibold">100</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">Law enforcement and safety protection.</p>
            </div>
            <a
              href="tel:100"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-rose-50 hover:border-rose-600/50 text-slate-800 font-semibold text-sm transition-colors"
            >
              <PhoneCall className="w-4 h-4 text-rose-500" />
              <span>Call 100</span>
            </a>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-md hover:border-slate-200 transition-all">
          <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-base text-slate-900">Women Helpline</span>
                <span className="text-xs px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-semibold">1091</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">24/7 dedicated support & safety assistance.</p>
            </div>
            <a
              href="tel:1091"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-rose-50 hover:border-rose-600/50 text-slate-800 font-semibold text-sm transition-colors"
            >
              <PhoneCall className="w-4 h-4 text-rose-500" />
              <span>Call 1091</span>
            </a>
          </CardContent>
        </Card>
      </div>

      {/* Personal Caregiver Contact & GPS Assistance Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Emergency Contact Configuration */}
        <Card className="bg-white border-slate-200 shadow-xl">
          <CardHeader className="p-5 pb-3 border-b border-slate-200">
            <CardTitle className="text-base md:text-lg font-bold text-slate-900 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-400" />
              <span>Personal Emergency Contact</span>
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Configure a trusted family member or physician for 1-click speed dial.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-5 space-y-4">
            <form onSubmit={handleSaveContact} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 font-medium block mb-1">Contact Name / Relationship:</label>
                <input
                  type="text"
                  placeholder="e.g. Dr. Sharma / Spouse / Brother"
                  value={customContactName}
                  onChange={e => setCustomContactName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-slate-400 font-medium block mb-1">Phone Number (with Country Code):</label>
                <input
                  type="tel"
                  placeholder="e.g. +91 9876543210"
                  value={customContactPhone}
                  onChange={e => setCustomContactPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <Button type="submit" size="sm" className="bg-blue-600 hover:bg-blue-500 text-white text-xs">
                  Save Contact
                </Button>
                {isSaved && (
                  <span className="text-xs text-emerald-400 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Saved!
                  </span>
                )}
              </div>
            </form>

            {customContactPhone && (
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400">Saved Contact:</span>
                  <div className="font-bold text-sm text-slate-900">{customContactName || 'Emergency Contact'}</div>
                  <div className="font-mono text-xs text-slate-600">{customContactPhone}</div>
                </div>

                <a
                  href={`tel:${customContactPhone.replace(/\s+/g, '')}`}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-900 font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>Call Now</span>
                </a>
              </div>
            )}
          </CardContent>
        </Card>

        {/* GPS Coordinates Helper (User-permission gated) */}
        <Card className="bg-white border-slate-200 shadow-xl">
          <CardHeader className="p-5 pb-3 border-b border-slate-200">
            <CardTitle className="text-base md:text-lg font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-rose-400" />
              <span>Location Coordinates Helper</span>
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Only requested when you click. Reads GPS so you can tell the 112 operator your exact position.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-5 space-y-4 text-sm">
            <p className="text-xs text-slate-600 leading-relaxed">
              When speaking to emergency dispatchers, sharing exact GPS latitude and longitude ensures emergency vehicles
              can locate you quickly without confusion.
            </p>

            <Button
              onClick={handleGetLocation}
              disabled={isLocating}
              variant="outline"
              size="sm"
              className="border-slate-200 bg-slate-50 hover:bg-slate-800 text-slate-800 text-xs gap-2"
            >
              <MapPin className="w-4 h-4 text-rose-400" />
              {isLocating ? 'Locating...' : 'Get My Current Coordinates'}
            </Button>

            {locationError && (
              <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-800/40 text-xs text-rose-300">
                {locationError}
              </div>
            )}

            {gpsLocation && (
              <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200 space-y-2 text-xs">
                <div className="font-semibold text-slate-900 flex items-center justify-between">
                  <span>Current GPS Coordinates:</span>
                  <span className="text-[10px] text-slate-400">Accuracy: ±{gpsLocation.accuracy}m</span>
                </div>
                <div className="font-mono text-blue-300 text-sm select-all">
                  {gpsLocation.latitude.toFixed(6)}, {gpsLocation.longitude.toFixed(6)}
                </div>
                <div className="text-slate-400 text-[11px]">
                  Read this latitude and longitude to the 112 operator.
                </div>
                <a
                  href={`https://www.google.com/maps?q=${gpsLocation.latitude},${gpsLocation.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:underline flex items-center gap-1 text-[11px] pt-1"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

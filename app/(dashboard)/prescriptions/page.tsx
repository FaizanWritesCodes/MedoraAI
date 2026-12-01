'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ScanLine,
  Calendar,
  UserCheck,
  Stethoscope,
  Pill,
  Clock,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Link from 'next/link';

interface IParsedDrug {
  name: string;
  dosage: string;
  form?: string;
  frequency?: string;
  durationDays?: number;
  instructions?: string;
  isMatchVerified?: boolean;
}

interface IPrescription {
  _id: string;
  doctorName?: string;
  clinicName?: string;
  issuedDate: string;
  rawOcrText?: string;
  parsedDrugs: IParsedDrug[];
  patientConfirmed: boolean;
  notes?: string;
  createdAt: string;
}

export default function PrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState<IPrescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // New Prescription Form State
  const [doctorName, setDoctorName] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [issuedDate, setIssuedDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [drugs, setDrugs] = useState<IParsedDrug[]>([
    { name: '', dosage: '', form: 'tablet', frequency: '1-0-1', durationDays: 5, instructions: '' },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchPrescriptions();
  }, []);

  const fetchPrescriptions = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/prescriptions');
      const data = await res.json();
      if (data.success && data.prescriptions) {
        setPrescriptions(data.prescriptions);
      }
    } catch (err) {
      console.error('Failed to load prescriptions:', err);
    } finally {
      setLoading(false);
    }
  };

  const addDrugRow = () => {
    setDrugs([
      ...drugs,
      { name: '', dosage: '', form: 'tablet', frequency: '1-0-1', durationDays: 5, instructions: '' },
    ]);
  };

  const removeDrugRow = (index: number) => {
    if (drugs.length === 1) return;
    setDrugs(drugs.filter((_, i) => i !== index));
  };

  const handleDrugChange = (index: number, field: keyof IParsedDrug, val: any) => {
    const updated = [...drugs];
    updated[index] = { ...updated[index], [field]: val };
    setDrugs(updated);
  };

  const handleCreatePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    const validDrugs = drugs.filter(d => d.name.trim() !== '');
    if (validDrugs.length === 0) {
      alert('Please enter at least one prescribed drug name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/prescriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doctorName,
          clinicName,
          issuedDate,
          notes,
          parsedDrugs: validDrugs,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setShowAddModal(false);
        // Reset form
        setDoctorName('');
        setClinicName('');
        setNotes('');
        setDrugs([{ name: '', dosage: '', form: 'tablet', frequency: '1-0-1', durationDays: 5, instructions: '' }]);
        fetchPrescriptions();
      } else {
        alert(data.error || 'Failed to save prescription');
      }
    } catch (err) {
      console.error('Save error:', err);
      alert('Network error saving prescription');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this prescription record?')) return;
    try {
      const res = await fetch(`/api/prescriptions/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setPrescriptions(prev => prev.filter(p => p._id !== id));
      }
    } catch (err) {
      console.error('Error deleting prescription:', err);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
              <FileText className="w-6 h-6" />
            </div>
            Digital Prescriptions & Medication Registry
          </h1>
          <p className="text-sm md:text-base text-slate-400 mt-1.5 leading-relaxed">
            Digitized prescriptions with dosage schedules, cross-verification links, and medicine safety tracking.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/medicine-scanner">
            <Button
              variant="outline"
              className="border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-slate-200 text-sm gap-2"
            >
              <ScanLine className="w-4 h-4 text-blue-400" />
              Scan Packaging
            </Button>
          </Link>

          <Button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium gap-2 shadow-lg shadow-blue-600/20"
          >
            <Plus className="w-4 h-4" />
            Add Prescription
          </Button>
        </div>
      </div>

      {/* Safety Notice */}
      <div className="p-4 rounded-xl bg-[#0b1329] border border-blue-500/30 text-slate-300 text-xs md:text-sm flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
        <p>
          Each prescribed drug can be cross-verified against real physical medicine packaging. Click{' '}
          <strong className="text-blue-300">"Verify Packaging"</strong> next to any drug to detect dosage differences
          or active salt substitutions before ingestion.
        </p>
      </div>

      {/* Prescription List */}
      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading verified prescriptions...</div>
      ) : prescriptions.length === 0 ? (
        <Card className="bg-[#0b1329] border-slate-800 p-12 text-center text-slate-400 shadow-xl">
          <FileText className="w-12 h-12 mx-auto mb-3 text-slate-600" />
          <h3 className="font-semibold text-lg text-slate-200">No Prescriptions Found</h3>
          <p className="text-sm text-slate-500 mt-1 mb-4">
            Add your physician's prescription to enable automated medication reminders and packaging verification.
          </p>
          <Button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white text-sm"
          >
            Add Your First Prescription
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          {prescriptions.map(presc => (
            <Card
              key={presc._id}
              className="bg-[#0b1329] border-slate-800 shadow-xl overflow-hidden hover:border-slate-700/80 transition-all"
            >
              <CardHeader className="p-5 pb-3 border-b border-slate-800/80 bg-slate-900/40 flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base md:text-lg font-bold text-white flex items-center gap-2">
                      <span>{presc.doctorName || 'Doctor Prescription'}</span>
                      {presc.clinicName && (
                        <span className="text-xs font-normal text-slate-400">• {presc.clinicName}</span>
                      )}
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Issued: {new Date(presc.issuedDate).toLocaleDateString()}</span>
                      {presc.patientConfirmed && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          Verified by Patient
                        </span>
                      )}
                    </CardDescription>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => handleDelete(presc._id)}
                    variant="ghost"
                    size="sm"
                    className="text-slate-500 hover:text-red-400 hover:bg-red-950/20"
                    title="Delete Prescription"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="p-5 space-y-4">
                {presc.notes && (
                  <div className="p-3 rounded-lg bg-slate-900/50 border border-slate-800 text-xs text-slate-300">
                    <span className="font-semibold text-slate-400">Clinical Indication / Notes: </span>
                    {presc.notes}
                  </div>
                )}

                {/* Drugs Table / Grid */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Prescribed Medications ({presc.parsedDrugs.length})
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {presc.parsedDrugs.map((drug, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 flex flex-col justify-between space-y-3 transition-all"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-white text-base flex items-center gap-1.5">
                              <Pill className="w-4 h-4 text-blue-400" />
                              {drug.name}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20 font-semibold">
                              {drug.dosage}
                            </span>
                          </div>

                          <div className="text-xs text-slate-400 space-y-1">
                            {drug.frequency && (
                              <div className="flex items-center gap-1.5 text-slate-300">
                                <Clock className="w-3.5 h-3.5 text-slate-500" />
                                <span>{drug.frequency}</span>
                              </div>
                            )}
                            {drug.durationDays && (
                              <div>Duration: {drug.durationDays} days</div>
                            )}
                            {drug.instructions && (
                              <div className="italic text-slate-400 text-[11px]">"{drug.instructions}"</div>
                            )}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-800/80">
                          <Link
                            href={`/medicine-scanner?prescDrug=${encodeURIComponent(
                              drug.name
                            )}&prescDose=${encodeURIComponent(drug.dosage)}`}
                          >
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full border-blue-500/30 bg-blue-950/20 hover:bg-blue-900/40 text-blue-300 text-xs justify-between"
                            >
                              <span className="flex items-center gap-1.5">
                                <ScanLine className="w-3.5 h-3.5" /> Verify Packaging
                              </span>
                              <ChevronRight className="w-3.5 h-3.5 text-blue-400" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Prescription Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <Card className="bg-[#0b1329] border-slate-800 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <CardHeader className="p-5 border-b border-slate-800">
              <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-400" />
                <span>Add Digitized Prescription</span>
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Record physician details and prescribed medications for verification and safety checks.
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleCreatePrescription}>
              <CardContent className="p-5 space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 font-medium block mb-1">Doctor / Physician Name:</label>
                    <input
                      type="text"
                      placeholder="e.g. Dr. Priya Nair, MD"
                      value={doctorName}
                      onChange={e => setDoctorName(e.target.value)}
                      required
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 font-medium block mb-1">Hospital / Clinic Name:</label>
                    <input
                      type="text"
                      placeholder="e.g. City Health Clinic"
                      value={clinicName}
                      onChange={e => setClinicName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 font-medium block mb-1">Date Issued:</label>
                    <input
                      type="date"
                      value={issuedDate}
                      onChange={e => setIssuedDate(e.target.value)}
                      required
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 font-medium block mb-1">Clinical Notes / Diagnosis:</label>
                    <input
                      type="text"
                      placeholder="e.g. Seasonal flu, mild throat infection"
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Drugs In Prescription */}
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-300 text-sm">Prescribed Medications</span>
                    <Button
                      type="button"
                      onClick={addDrugRow}
                      variant="outline"
                      size="sm"
                      className="border-slate-700 bg-slate-900 text-blue-400 hover:bg-slate-800 text-xs gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Drug
                    </Button>
                  </div>

                  {drugs.map((drug, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3 relative"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="sm:col-span-2">
                          <label className="text-slate-400 font-medium block mb-1">Medicine Name:</label>
                          <input
                            type="text"
                            placeholder="e.g. Dolo 650 or Augmentin 625"
                            value={drug.name}
                            onChange={e => handleDrugChange(i, 'name', e.target.value)}
                            required
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div>
                          <label className="text-slate-400 font-medium block mb-1">Strength / Dosage:</label>
                          <input
                            type="text"
                            placeholder="e.g. 650mg"
                            value={drug.dosage}
                            onChange={e => handleDrugChange(i, 'dosage', e.target.value)}
                            required
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        <div>
                          <label className="text-slate-400 font-medium block mb-1">Frequency:</label>
                          <input
                            type="text"
                            placeholder="e.g. 1-0-1 after food"
                            value={drug.frequency}
                            onChange={e => handleDrugChange(i, 'frequency', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div>
                          <label className="text-slate-400 font-medium block mb-1">Duration (Days):</label>
                          <input
                            type="number"
                            min="1"
                            max="365"
                            value={drug.durationDays}
                            onChange={e => handleDrugChange(i, 'durationDays', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div className="col-span-2 sm:col-span-1 flex items-end justify-between">
                          <div className="flex-1">
                            <label className="text-slate-400 font-medium block mb-1">Form:</label>
                            <select
                              value={drug.form}
                              onChange={e => handleDrugChange(i, 'form', e.target.value)}
                              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-white focus:outline-none focus:border-blue-500"
                            >
                              <option value="tablet">Tablet</option>
                              <option value="capsule">Capsule</option>
                              <option value="syrup">Syrup</option>
                              <option value="injection">Injection</option>
                              <option value="drops">Drops</option>
                            </select>
                          </div>

                          {drugs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeDrugRow(i)}
                              className="p-2 text-slate-500 hover:text-red-400 ml-2"
                              title="Remove Drug"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowAddModal(false)}
                    className="text-slate-400 hover:text-white"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-medium"
                  >
                    {isSubmitting ? 'Saving...' : 'Save Prescription'}
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

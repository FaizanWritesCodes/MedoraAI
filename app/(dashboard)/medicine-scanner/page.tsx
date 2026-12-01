'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  ScanLine,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Camera,
  Upload,
  RefreshCw,
  Edit3,
  Save,
  Pill,
  ShieldAlert,
  FileText,
  Clock,
  Sparkles,
  ChevronRight,
  Info,
  Calendar,
  Layers,
  History,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

interface IExtractedData {
  brandName?: string;
  genericSalt?: string;
  dosage?: string;
  batchNumber?: string;
  mfgDate?: string;
  expiryDate?: string;
  confidenceScore: number;
  confidenceLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  isExpired?: boolean;
}

interface IMatchResult {
  matchedPrescriptionDrug?: string;
  prescribedDosage?: string;
  isDosageMatch: boolean;
  isSaltMatch: boolean;
  isBrandMatch: boolean;
  status:
    | 'EXACT_MATCH'
    | 'SALT_MATCH_DIFFERENT_BRAND'
    | 'DOSAGE_MISMATCH'
    | 'NOT_PRESCRIBED'
    | 'NO_PRESCRIPTION_LINKED';
  notes: string;
  warning?: string;
}

interface IVerifiedMedDetails {
  brandName: string;
  genericName: string;
  category: string;
  standardStrengths: string[];
  indications: string[];
  adultDosage: string;
  commonSideEffects: string[];
  warnings: string[];
  storageAdvice: string;
  scheduleType: string;
}

export default function MedicineScannerPage() {
  const [isScanning, setIsScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [rawText, setRawText] = useState('');

  // Scan Results
  const [scanId, setScanId] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<IExtractedData | null>(null);
  const [matchResult, setMatchResult] = useState<IMatchResult | null>(null);
  const [verifiedDetails, setVerifiedDetails] = useState<IVerifiedMedDetails | null>(null);

  // Manual Correction Form State
  const [isEditing, setIsEditing] = useState(false);
  const [editBrand, setEditBrand] = useState('');
  const [editSalt, setEditSalt] = useState('');
  const [editDosage, setEditDosage] = useState('');
  const [editBatch, setEditBatch] = useState('');
  const [editExpiry, setEditExpiry] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [isSavingCorrection, setIsSavingCorrection] = useState(false);

  // Prescription Linking
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [selectedPrescDrug, setSelectedPrescDrug] = useState<string>('Dolo 650');
  const [selectedPrescDose, setSelectedPrescDose] = useState<string>('650mg');

  // History
  const [scanHistory, setScanHistory] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Video Ref for Camera
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Load Prescriptions & History on Mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const pDrug = params.get('prescDrug');
      const pDose = params.get('prescDose');
      if (pDrug) setSelectedPrescDrug(pDrug);
      if (pDose) setSelectedPrescDose(pDose);
    }
    fetchPrescriptions();
    fetchScanHistory();
    return () => {
      stopCamera();
    };
  }, []);

  const fetchPrescriptions = async () => {
    try {
      const res = await fetch('/api/prescriptions');
      const data = await res.json();
      if (data.success && data.prescriptions && data.prescriptions.length > 0) {
        setPrescriptions(data.prescriptions);
        const firstDrug = data.prescriptions[0].parsedDrugs?.[0];
        if (firstDrug) {
          setSelectedPrescDrug(firstDrug.name);
          setSelectedPrescDose(firstDrug.dosage);
        }
      }
    } catch (err) {
      console.warn('Could not load prescriptions:', err);
    }
  };

  const fetchScanHistory = async () => {
    try {
      const res = await fetch('/api/medicine/scan');
      const data = await res.json();
      if (data.success && data.scans) {
        setScanHistory(data.scans);
      }
    } catch (err) {
      console.warn('Could not load scan history:', err);
    }
  };

  // Camera Handling
  const startCamera = async () => {
    try {
      setCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error('Camera access error:', err);
      alert('Unable to access device camera. Please upload an image file instead.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      setImagePreview(dataUrl);
      stopCamera();
      processPackagingScan(dataUrl, '');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setImagePreview(base64);
      processPackagingScan(base64, '');
    };
    reader.readAsDataURL(file);
  };

  // Demo Samples for Immediate Testing
  const runDemoScan = (sampleType: string) => {
    stopCamera();
    let sampleText = '';
    let previewPlaceholder = '';

    if (sampleType === 'dolo650') {
      sampleText =
        'DOLO 650 Tablets\nParacetamol Tablets IP 650 mg\nBatch No: DL-8842A\nMFG: 03/2025\nEXP: 02/2028\nMicro Labs Limited\nKeep in a dry place below 30°C.';
      previewPlaceholder = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><rect width="100%" height="100%" fill="%231e293b"/><text x="50%" y="40%" fill="%2338bdf8" font-size="22" font-family="sans-serif" font-weight="bold" text-anchor="middle">DOLO 650</text><text x="50%" y="65%" fill="%2394a3b8" font-size="14" font-family="sans-serif" text-anchor="middle">Paracetamol 650mg | B.No: DL-8842A</text></svg>';
    } else if (sampleType === 'augmentin') {
      sampleText =
        'Augmentin 625 Duo\nAmoxicillin and Potassium Clavulanate Tablets IP\nAmoxicillin 500mg, Clavulanic Acid 125mg\nBatch: AG7721X\nMFG: 01/2025\nEXP: 12/2026\nGlaxoSmithKline Pharmaceuticals\nSchedule H Prescription Drug';
      previewPlaceholder = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><rect width="100%" height="100%" fill="%230f172a"/><text x="50%" y="40%" fill="%2310b981" font-size="20" font-family="sans-serif" font-weight="bold" text-anchor="middle">AUGMENTIN 625 DUO</text><text x="50%" y="65%" fill="%2394a3b8" font-size="13" font-family="sans-serif" text-anchor="middle">Amoxyclav 625mg | B.No: AG7721X</text></svg>';
    } else if (sampleType === 'pan40') {
      sampleText =
        'Pan 40 Gastro-resistant Tablets\nPantoprazole Sodium IP equivalent to Pantoprazole 40 mg\nBatch: PN-2039\nMFG: 04/2025\nEXP: 03/2027\nAlkem Laboratories\nTake 1 hour before meals';
      previewPlaceholder = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><rect width="100%" height="100%" fill="%231e1b4b"/><text x="50%" y="40%" fill="%23818cf8" font-size="22" font-family="sans-serif" font-weight="bold" text-anchor="middle">PAN 40</text><text x="50%" y="65%" fill="%2394a3b8" font-size="14" font-family="sans-serif" text-anchor="middle">Pantoprazole 40mg | B.No: PN-2039</text></svg>';
    } else if (sampleType === 'dosage_mismatch') {
      sampleText =
        'Calpol 500 Paracetamol Tablets IP\nParacetamol 500 mg\nBatch: CP-4491\nMFG: 02/2025\nEXP: 01/2027\nGlaxoSmithKline\nWarning: Exceeding dose may cause liver damage.';
      previewPlaceholder = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><rect width="100%" height="100%" fill="%23450a0a"/><text x="50%" y="40%" fill="%23f87171" font-size="22" font-family="sans-serif" font-weight="bold" text-anchor="middle">CALPOL 500 (MISMATCH TEST)</text><text x="50%" y="65%" fill="%23fca5a5" font-size="14" font-family="sans-serif" text-anchor="middle">Packaging: 500mg vs Prescribed: 650mg</text></svg>';
    } else if (sampleType === 'expired') {
      sampleText =
        'Dolo 650 Tablets\nParacetamol Tablets IP 650 mg\nBatch No: EX-0012\nMFG: 01/2021\nEXP: 12/2023\nMicro Labs Limited';
      previewPlaceholder = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><rect width="100%" height="100%" fill="%232e1065"/><text x="50%" y="40%" fill="%23e879f9" font-size="20" font-family="sans-serif" font-weight="bold" text-anchor="middle">EXPIRED MEDICINE TEST</text><text x="50%" y="65%" fill="%23cbd5e1" font-size="14" font-family="sans-serif" text-anchor="middle">Expired in 12/2023</text></svg>';
    }

    setImagePreview(previewPlaceholder);
    processPackagingScan('', sampleText);
  };

  const processPackagingScan = async (base64: string, text: string) => {
    setIsScanning(true);
    setIsEditing(false);
    setRawText(text);

    try {
      const res = await fetch('/api/medicine/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64 || undefined,
          rawText: text || undefined,
          prescribedDrugName: selectedPrescDrug,
          prescribedDosage: selectedPrescDose,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setScanId(data.scanId);
        setExtractedData(data.extractedData);
        setMatchResult(data.matchResult);
        setVerifiedDetails(data.verifiedMedicineDetails);

        // Prep edit fields
        setEditBrand(data.extractedData.brandName || '');
        setEditSalt(data.extractedData.genericSalt || '');
        setEditDosage(data.extractedData.dosage || '');
        setEditBatch(data.extractedData.batchNumber || '');
        setEditExpiry(data.extractedData.expiryDate || '');
        setEditNotes('');

        fetchScanHistory();
      } else {
        alert(data.error || 'Failed to process packaging scan');
      }
    } catch (err: any) {
      console.error('Scan error:', err);
      alert('An error occurred while connecting to the OCR scanning service.');
    } finally {
      setIsScanning(false);
    }
  };

  // Submit Manual OCR Correction
  const handleSaveCorrection = async () => {
    if (!scanId) return;
    setIsSavingCorrection(true);

    try {
      const res = await fetch(`/api/medicine/scan/${scanId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brandName: editBrand,
          genericSalt: editSalt,
          dosage: editDosage,
          batchNumber: editBatch,
          expiryDate: editExpiry,
          userNotes: editNotes,
          prescribedDrugName: selectedPrescDrug,
          prescribedDosage: selectedPrescDose,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setExtractedData(prev => ({
          ...prev!,
          brandName: editBrand,
          genericSalt: editSalt,
          dosage: editDosage,
          batchNumber: editBatch,
          expiryDate: editExpiry,
          confidenceScore: 100, // User confirmed
          confidenceLevel: 'HIGH',
        }));
        if (data.scan?.matchResult) {
          setMatchResult(data.scan.matchResult);
        }
        if (data.verifiedDetails) {
          setVerifiedDetails(data.verifiedDetails);
        }
        setIsEditing(false);
        fetchScanHistory();
      } else {
        alert(data.error || 'Failed to save corrections');
      }
    } catch (err) {
      console.error('Error saving corrections:', err);
      alert('Network error while saving corrections');
    } finally {
      setIsSavingCorrection(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl pb-16">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400">
              <ScanLine className="w-6 h-6" />
            </div>
            AI Medicine Identification & Prescription Matching
          </h1>
          <p className="text-sm md:text-base text-slate-400 mt-1.5 leading-relaxed">
            Multi-stage OCR packaging analysis, active salt cross-verification, and dosage mismatch safety checks.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() => setShowHistory(!showHistory)}
            className="border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-slate-200 text-sm gap-2"
          >
            <History className="w-4 h-4 text-blue-400" />
            {showHistory ? 'Hide Scans' : 'Scan Archive'} ({scanHistory.length})
          </Button>
        </div>
      </div>

      {/* Mandatory Clinical Disclaimer Banner */}
      <div className="p-4 md:p-5 rounded-2xl bg-[#0d162b] border border-amber-500/30 shadow-lg shadow-black/20 text-slate-200 flex items-start gap-3.5">
        <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 flex-shrink-0 mt-0.5">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div className="text-sm leading-relaxed space-y-1">
          <div className="font-semibold text-amber-300 text-base flex items-center gap-2">
            Mandatory Medical & Verification Notice
          </div>
          <p className="text-slate-300">
            Image-based OCR identifies packaging text only and{' '}
            <span className="text-amber-200 font-medium">
              cannot physically establish whether a medicine is genuine, counterfeit, or biochemically safe
            </span>
            . Never alter your prescribed dosage without direct physician consultation. Always verify extracted values
            manually.
          </p>
        </div>
      </div>

      {/* Prescription Linking Selector */}
      <Card className="bg-[#0b1329] border-slate-800 shadow-md">
        <CardContent className="p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Compare Packaging Against Active Prescription</h3>
                <p className="text-xs text-slate-400">
                  Select a prescribed drug to detect dosage mismatches or brand substitutions automatically.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-400 font-medium">Prescribed Drug:</label>
                <select
                  value={selectedPrescDrug}
                  onChange={e => {
                    setSelectedPrescDrug(e.target.value);
                    if (e.target.value === 'Dolo 650') setSelectedPrescDose('650mg');
                    else if (e.target.value === 'Augmentin 625 Duo') setSelectedPrescDose('625mg');
                    else if (e.target.value === 'Pan 40') setSelectedPrescDose('40mg');
                    else if (e.target.value === 'Telma 40') setSelectedPrescDose('40mg');
                    else if (e.target.value === 'Glycomet 500') setSelectedPrescDose('500mg');
                  }}
                  aria-label="Prescribed Drug"
                  className="bg-slate-900 border border-slate-700 text-slate-100 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-blue-500"
                >
                  <option value="Dolo 650">Dolo 650 (650mg)</option>
                  <option value="Augmentin 625 Duo">Augmentin 625 Duo (625mg)</option>
                  <option value="Pan 40">Pan 40 (40mg)</option>
                  <option value="Telma 40">Telma 40 (40mg)</option>
                  <option value="Glycomet 500">Glycomet 500 (500mg)</option>
                  <option value="Azithral 500">Azithral 500 (500mg)</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-400 font-medium">Dose:</label>
                <input
                  type="text"
                  value={selectedPrescDose}
                  onChange={e => setSelectedPrescDose(e.target.value)}
                  placeholder="e.g. 650mg"
                  className="bg-slate-900 border border-slate-700 text-slate-100 text-sm rounded-lg px-2.5 py-1.5 w-24 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Grid: Upload/Camera (Left) + OCR & Verification Results (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Image Ingestion (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="bg-[#0b1329] border-slate-800 shadow-xl overflow-hidden">
            <CardHeader className="p-5 pb-3">
              <CardTitle className="text-lg font-bold text-white flex items-center justify-between">
                <span>Capture or Upload Packaging</span>
                <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-normal">
                  OpenCV + Sharp Filter
                </span>
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Snap blister strip, carton box or bottle label.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-5 pt-0 space-y-4">
              {/* Camera or Image Viewport */}
              <div className="relative min-h-[260px] bg-slate-950/80 rounded-2xl border-2 border-dashed border-slate-800 flex flex-col items-center justify-center overflow-hidden">
                {cameraActive ? (
                  <div className="w-full h-full relative">
                    <video ref={videoRef} className="w-full h-[260px] object-cover" autoPlay playsInline />
                    <div className="absolute inset-0 border-2 border-blue-500/50 rounded-2xl pointer-events-none flex items-center justify-center">
                      <div className="w-48 h-32 border border-blue-400/80 rounded-lg flex items-center justify-center text-xs text-blue-300 bg-blue-900/10 font-mono">
                        Center Medicine Strip
                      </div>
                    </div>
                  </div>
                ) : imagePreview ? (
                  <div className="relative w-full h-[260px] flex items-center justify-center p-2 bg-slate-950">
                    <img
                      src={imagePreview}
                      alt="Medicine Packaging Preview"
                      className="max-h-full max-w-full rounded-xl object-contain shadow-md"
                    />
                    <div className="absolute top-3 right-3 flex gap-2">
                      <button
                        onClick={() => {
                          setImagePreview(null);
                          setExtractedData(null);
                          setMatchResult(null);
                        }}
                        className="px-2.5 py-1 bg-slate-900/90 text-slate-300 text-xs rounded-lg hover:bg-slate-800 border border-slate-700"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center p-6 space-y-3">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                      <Pill className="w-8 h-8" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-200">No packaging image loaded</p>
                      <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                        Take a photo with your webcam or upload a clear picture of the medicine packaging.
                      </p>
                    </div>
                  </div>
                )}

                {isScanning && (
                  <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center space-y-3 z-10">
                    <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
                    <div className="text-center">
                      <p className="text-sm font-semibold text-white">Analyzing Packaging Text...</p>
                      <p className="text-xs text-slate-400">Running OCR, salt mapping & dosage checks</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons: Camera & Upload */}
              <div className="grid grid-cols-2 gap-3">
                {cameraActive ? (
                  <Button
                    onClick={capturePhoto}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Snap Photo
                  </Button>
                ) : (
                  <Button
                    onClick={startCamera}
                    variant="outline"
                    className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 text-sm gap-2"
                  >
                    <Camera className="w-4 h-4 text-blue-400" />
                    Webcam
                  </Button>
                )}

                <label className="cursor-pointer">
                  <div className="inline-flex items-center justify-center w-full h-10 px-4 py-2 border border-slate-700 rounded-lg text-sm font-medium bg-slate-900/80 hover:bg-slate-800 text-slate-200 gap-2 transition-colors">
                    <Upload className="w-4 h-4 text-blue-400" />
                    <span>Upload Image</span>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Quick Test Demo Samples */}
              <div className="pt-3 border-t border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
                  <span className="flex items-center gap-1.5 text-blue-400">
                    <Sparkles className="w-3.5 h-3.5" /> Instant Test Samples
                  </span>
                  <span>1-Click Verification</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    onClick={() => runDemoScan('dolo650')}
                    className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-blue-500/50 hover:bg-blue-950/20 text-left transition-all group"
                  >
                    <div className="font-semibold text-slate-200 group-hover:text-blue-300">Dolo 650mg</div>
                    <div className="text-[11px] text-slate-500">Paracetamol • Matching</div>
                  </button>

                  <button
                    onClick={() => runDemoScan('augmentin')}
                    className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-blue-500/50 hover:bg-blue-950/20 text-left transition-all group"
                  >
                    <div className="font-semibold text-slate-200 group-hover:text-blue-300">Augmentin 625</div>
                    <div className="text-[11px] text-slate-500">Amoxyclav • Antibiotic</div>
                  </button>

                  <button
                    onClick={() => runDemoScan('pan40')}
                    className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-blue-500/50 hover:bg-blue-950/20 text-left transition-all group"
                  >
                    <div className="font-semibold text-slate-200 group-hover:text-blue-300">Pan 40 Tablet</div>
                    <div className="text-[11px] text-slate-500">Pantoprazole 40mg</div>
                  </button>

                  <button
                    onClick={() => runDemoScan('dosage_mismatch')}
                    className="p-2.5 rounded-xl bg-red-950/20 border border-red-900/50 hover:border-red-500 hover:bg-red-950/40 text-left transition-all group"
                  >
                    <div className="font-semibold text-red-300 group-hover:text-red-200 flex items-center justify-between">
                      <span>Calpol 500</span>
                      <span className="text-[10px] bg-red-900/60 text-red-300 px-1 rounded">Alert</span>
                    </div>
                    <div className="text-[11px] text-red-400/80">Dosage Mismatch Test</div>
                  </button>

                  <button
                    onClick={() => runDemoScan('expired')}
                    className="col-span-2 p-2.5 rounded-xl bg-purple-950/20 border border-purple-900/40 hover:border-purple-500/60 text-left transition-all group"
                  >
                    <div className="font-semibold text-purple-300 group-hover:text-purple-200 flex items-center justify-between">
                      <span>Expired Medicine Test Strip</span>
                      <span className="text-[10px] bg-purple-900/60 text-purple-300 px-1 rounded">Exp 12/2023</span>
                    </div>
                    <div className="text-[11px] text-purple-400/80">Demonstrates automated date safety triggers</div>
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: OCR Results, Manual Correction, Safety Checks (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {!extractedData && !isScanning ? (
            <Card className="bg-[#0b1329] border-slate-800 p-10 text-center text-slate-400 shadow-md">
              <ScanLine className="w-14 h-14 mx-auto mb-3 text-slate-600 animate-pulse" />
              <h3 className="font-semibold text-lg text-slate-200">No Scan Active</h3>
              <p className="text-sm max-w-md mx-auto mt-1 text-slate-500">
                Upload packaging or click any instant test sample above to inspect OCR identification, confidence
                levels, and dosage safety matching.
              </p>
            </Card>
          ) : extractedData ? (
            <div className="space-y-5">
              {/* 1. Prescription Match & Safety Status Banner */}
              {matchResult && (
                <div
                  className={`p-5 rounded-2xl border shadow-lg ${
                    matchResult.status === 'EXACT_MATCH'
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                      : matchResult.status === 'DOSAGE_MISMATCH'
                      ? 'bg-red-950/40 border-red-500/70 text-red-200'
                      : matchResult.status === 'SALT_MATCH_DIFFERENT_BRAND'
                      ? 'bg-amber-950/30 border-amber-500/50 text-amber-200'
                      : 'bg-slate-900/80 border-slate-700 text-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    {matchResult.status === 'EXACT_MATCH' ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-400 flex-shrink-0 mt-0.5" />
                    ) : matchResult.status === 'DOSAGE_MISMATCH' ? (
                      <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0 mt-0.5 animate-bounce" />
                    ) : (
                      <Info className="w-6 h-6 text-amber-400 flex-shrink-0 mt-0.5" />
                    )}

                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="font-bold text-base md:text-lg tracking-wide uppercase">
                          {matchResult.status === 'EXACT_MATCH' && 'Prescription Drug & Dosage Verified'}
                          {matchResult.status === 'DOSAGE_MISMATCH' && 'CRITICAL DOSAGE MISMATCH DETECTED!'}
                          {matchResult.status === 'SALT_MATCH_DIFFERENT_BRAND' && 'Generic Equivalent (Different Brand)'}
                          {matchResult.status === 'NOT_PRESCRIBED' && 'Medicine Not on Active Prescription'}
                          {matchResult.status === 'NO_PRESCRIPTION_LINKED' && 'Packaging Analyzed (No Prescription Selected)'}
                        </span>

                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider ${
                            matchResult.status === 'EXACT_MATCH'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : matchResult.status === 'DOSAGE_MISMATCH'
                              ? 'bg-red-500/20 text-red-300 border border-red-500/50'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          }`}
                        >
                          {matchResult.status.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <p className="text-sm font-medium leading-relaxed">{matchResult.notes}</p>

                      {matchResult.warning && (
                        <div className="mt-2 p-3 rounded-xl bg-black/40 border border-red-500/30 text-xs md:text-sm font-semibold text-red-300 leading-snug">
                          {matchResult.warning}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Expired Medicine Alert if Detected */}
              {extractedData.isExpired && (
                <div className="p-4 rounded-xl bg-red-950/50 border border-red-600 text-red-200 flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                  <span className="text-sm font-semibold">
                    DANGER: Expiry date ({extractedData.expiryDate}) indicates this medicine has EXPIRED! Do NOT consume
                    expired medication.
                  </span>
                </div>
              )}

              {/* 2. Extracted Packaging Parameters & Manual Correction */}
              <Card className="bg-[#0b1329] border-slate-800 shadow-xl overflow-hidden">
                <CardHeader className="p-5 pb-3 border-b border-slate-800/80 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base md:text-lg font-bold text-white flex items-center gap-2">
                      <span>Identified Packaging Specifications</span>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                          extractedData.confidenceLevel === 'HIGH'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : extractedData.confidenceLevel === 'MEDIUM'
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-red-500/20 text-red-400 border border-red-500/30'
                        }`}
                      >
                        {extractedData.confidenceScore}% Confidence ({extractedData.confidenceLevel})
                      </span>
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-400 mt-1">
                      Always inspect and correct OCR values before clinical verification.
                    </CardDescription>
                  </div>

                  {!isEditing ? (
                    <Button
                      onClick={() => setIsEditing(true)}
                      size="sm"
                      variant="outline"
                      className="border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-slate-200 text-xs gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                      Edit OCR
                    </Button>
                  ) : (
                    <Button
                      onClick={handleSaveCorrection}
                      disabled={isSavingCorrection}
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-500 text-white text-xs gap-1.5"
                    >
                      {isSavingCorrection ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      Save & Re-verify
                    </Button>
                  )}
                </CardHeader>

                <CardContent className="p-5">
                  {!isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                          Brand / Trade Name
                        </span>
                        <span className="font-bold text-base text-white">{extractedData.brandName || 'N/A'}</span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                          Active Chemical Salt
                        </span>
                        <span className="font-bold text-base text-blue-300">
                          {extractedData.genericSalt || 'N/A'}
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                          Strength / Dosage
                        </span>
                        <span className="font-bold text-base text-emerald-300">
                          {extractedData.dosage || 'Not Detected'}
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                          Batch / Lot Number
                        </span>
                        <span className="font-mono font-medium text-slate-200">
                          {extractedData.batchNumber || 'N/A'}
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                          Manufacturing Date
                        </span>
                        <span className="text-slate-300">{extractedData.mfgDate || 'N/A'}</span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                          Expiry Date
                        </span>
                        <span
                          className={`font-semibold ${
                            extractedData.isExpired ? 'text-red-400' : 'text-slate-200'
                          }`}
                        >
                          {extractedData.expiryDate || 'N/A'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    /* Manual OCR Correction Form */
                    <div className="space-y-4">
                      <div className="p-3 rounded-lg bg-blue-950/30 border border-blue-500/20 text-xs text-blue-300">
                        Correct any character or numeral misread by OCR. Re-saving will automatically recalculate
                        prescription matching and dosage alerts.
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="text-slate-400 font-medium block mb-1">Brand Name:</label>
                          <input
                            type="text"
                            value={editBrand}
                            onChange={e => setEditBrand(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div>
                          <label className="text-slate-400 font-medium block mb-1">Active Generic Salt:</label>
                          <input
                            type="text"
                            value={editSalt}
                            onChange={e => setEditSalt(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div>
                          <label className="text-slate-400 font-medium block mb-1">Dosage / Strength:</label>
                          <input
                            type="text"
                            value={editDosage}
                            onChange={e => setEditDosage(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div>
                          <label className="text-slate-400 font-medium block mb-1">Batch Number:</label>
                          <input
                            type="text"
                            value={editBatch}
                            onChange={e => setEditBatch(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div>
                          <label className="text-slate-400 font-medium block mb-1">Expiry Date:</label>
                          <input
                            type="text"
                            value={editExpiry}
                            onChange={e => setEditExpiry(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>

                        <div>
                          <label className="text-slate-400 font-medium block mb-1">Patient Notes:</label>
                          <input
                            type="text"
                            value={editNotes}
                            onChange={e => setEditNotes(e.target.value)}
                            placeholder="e.g. Scanned morning strip"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <Button
                          onClick={() => setIsEditing(false)}
                          variant="ghost"
                          size="sm"
                          className="text-slate-400 hover:text-white"
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleSaveCorrection}
                          disabled={isSavingCorrection}
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-500 text-white font-medium gap-1.5"
                        >
                          {isSavingCorrection ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Save className="w-3.5 h-3.5" />
                          )}
                          Save Corrections
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* 3. Verified Medicine Knowledge & Indications */}
              {verifiedDetails && (
                <Card className="bg-[#0b1329] border-slate-800 shadow-xl overflow-hidden">
                  <CardHeader className="p-5 pb-3 border-b border-slate-800/80">
                    <CardTitle className="text-base md:text-lg font-bold text-white flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Pill className="w-5 h-5 text-blue-400" />
                        <span>Verified Pharmaceutical Reference</span>
                      </div>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20 font-medium">
                        {verifiedDetails.scheduleType}
                      </span>
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-400">
                      Standard clinical uses, adult dosage guidelines, and essential precautions.
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="p-5 space-y-4 text-sm">
                    <div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">
                        Therapeutic Indications / Uses
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {verifiedDetails.indications.map((ind, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-lg bg-blue-950/40 border border-blue-900/60 text-blue-300 text-xs font-medium"
                          >
                            {ind}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1">
                      <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                        Typical Adult Dosage Guidance
                      </span>
                      <p className="text-slate-200 text-xs leading-relaxed">{verifiedDetails.adultDosage}</p>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-amber-400/90 uppercase tracking-wider block">
                        Safety Warnings & Precautions
                      </span>
                      <ul className="space-y-1 text-xs text-slate-300">
                        {verifiedDetails.warnings.map((w, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-amber-400">•</span>
                            <span>{w}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-slate-800/70 text-xs text-slate-400">
                      <span className="font-semibold text-slate-300">Storage Advice: </span>
                      <span>{verifiedDetails.storageAdvice}</span>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* History Modal / Drawer */}
      {showHistory && (
        <Card className="bg-[#0b1329] border-slate-800 shadow-2xl mt-6">
          <CardHeader className="p-5 border-b border-slate-800 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                <History className="w-5 h-5 text-blue-400" />
                <span>Medicine Packaging Scan Archive</span>
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Audited history of scanned packages, user corrections, and prescription cross-verifications.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowHistory(false)}
              className="text-slate-400 hover:text-white"
            >
              Close
            </Button>
          </CardHeader>

          <CardContent className="p-5">
            {scanHistory.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-sm">No previous scans recorded.</div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {scanHistory.map((scan, i) => (
                  <div key={scan._id || i} className="py-3.5 flex items-center justify-between flex-wrap gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-sm">
                          {scan.userCorrectedData?.brandName || scan.extractedData?.brandName || 'Medicine'}
                        </span>
                        <span className="text-xs text-slate-400">
                          ({scan.userCorrectedData?.dosage || scan.extractedData?.dosage || 'Dose N/A'})
                        </span>
                        {scan.isConfirmed && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            User Confirmed
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 flex items-center gap-3">
                        <span>Batch: {scan.userCorrectedData?.batchNumber || scan.extractedData?.batchNumber || 'N/A'}</span>
                        <span>•</span>
                        <span>Exp: {scan.userCorrectedData?.expiryDate || scan.extractedData?.expiryDate || 'N/A'}</span>
                        <span>•</span>
                        <span>{new Date(scan.scannedAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                          scan.matchResult?.status === 'EXACT_MATCH'
                            ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                            : scan.matchResult?.status === 'DOSAGE_MISMATCH'
                            ? 'bg-red-500/10 text-red-300 border border-red-500/30'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {scan.matchResult?.status?.replace(/_/g, ' ') || 'PROCESSED'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

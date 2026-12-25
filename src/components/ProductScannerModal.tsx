import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ScanBarcode,
  Upload,
  X,
  Sparkles,
  CheckCircle2,
  Package,
  Refrigerator,
  Snowflake,
  Leaf,
  RefreshCw,
  AlertCircle,
  Plus,
} from 'lucide-react';
import { PantryItem } from '../types';
import { useI18n } from '../i18n/I18nContext';

interface ProductScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddItem: (item: Omit<PantryItem, 'id' | 'lastUpdated'>) => void;
}

type StorageType = 'placard' | 'frigo' | 'congelateur' | 'epices';

interface ScannedProductDraft {
  name: string;
  brand?: string;
  quantity: number;
  unit: string;
  storageType: StorageType;
  storageReason: string;
  expirationDate?: string;
  barcode?: string;
  source?: string;
}

const STORAGE_META: Record<
  StorageType,
  { label: string; shortLabel: string; badgeClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  placard: {
    label: 'Placard / Épicerie',
    shortLabel: 'Placard',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    Icon: Package,
  },
  frigo: {
    label: 'Réfrigérateur',
    shortLabel: 'Réfrigérateur',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-300',
    Icon: Refrigerator,
  },
  congelateur: {
    label: 'Congélateur',
    shortLabel: 'Congélateur',
    badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    Icon: Snowflake,
  },
  epices: {
    label: 'Épices & Condiments',
    shortLabel: 'Épices',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    Icon: Leaf,
  },
};

export const ProductScannerModal: React.FC<ProductScannerModalProps> = ({
  isOpen,
  onClose,
  onAddItem,
}) => {
  const { language, t } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const barcodeLoopRef = useRef<number | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [manualEan, setManualEan] = useState('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [draft, setDraft] = useState<ScannedProductDraft | null>(null);
  const [notes, setNotes] = useState('');
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const stopCamera = () => {
    if (barcodeLoopRef.current !== null) {
      window.cancelAnimationFrame(barcodeLoopRef.current);
      barcodeLoopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setDraft(null);
      setPreviewImage(null);
      setScanError(null);
      setCameraError(null);
      setSavedToast(null);
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const lookupBarcode = async (ean: string) => {
    const cleanEan = ean.replace(/\D/g, '');
    if (cleanEan.length < 8) {
      setScanError(t('scan.errInvalidEan'));
      return;
    }
    setIsAnalyzing(true);
    setScanError(null);
    stopCamera();

    try {
      const res = await fetch(`/api/pantry/barcode/${encodeURIComponent(cleanEan)}`);
      const json = await res.json();
      if (!res.ok || !json.product) {
        throw new Error(json.error || t('scan.errNotFound'));
      }
      setDraft(json.product);
      setNotes(json.product.brand ? t('scan.brandPrefix', { brand: json.product.brand }) : '');
    } catch (err: any) {
      setScanError(err.message || t('scan.errBarcode'));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const analyzeImageBase64 = async (dataUrl: string, mimeType = 'image/jpeg') => {
    setIsAnalyzing(true);
    setScanError(null);
    setPreviewImage(dataUrl);
    stopCamera();

    try {
      const res = await fetch('/api/pantry/scan-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl, mimeType, language }),
      });
      const json = await res.json();
      if (!res.ok || !json.product) {
        throw new Error(json.error || t('scan.errRecognize'));
      }
      setDraft(json.product);
      setNotes(json.product.brand ? t('scan.brandPrefix', { brand: json.product.brand }) : '');
    } catch (err: any) {
      setScanError(err.message || t('scan.errRecognize'));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    setScanError(null);
    setDraft(null);
    setPreviewImage(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(t('scan.errNoCamera'));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });

      // Live native BarcodeDetector when available (Chrome Android / Desktop)
      const BarcodeDetectorCtor = (window as any).BarcodeDetector;
      if (BarcodeDetectorCtor) {
        try {
          const detector = new BarcodeDetectorCtor({
            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'],
          });
          let detectedOnce = false;
          const scanFrame = async () => {
            if (!streamRef.current || detectedOnce) return;
            const video = videoRef.current;
            if (video && video.readyState >= 2) {
              try {
                const barcodes = await detector.detect(video);
                if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                  detectedOnce = true;
                  lookupBarcode(barcodes[0].rawValue);
                  return;
                }
              } catch {
                // Ignore frame detection errors
              }
            }
            barcodeLoopRef.current = window.requestAnimationFrame(scanFrame);
          };
          barcodeLoopRef.current = window.requestAnimationFrame(scanFrame);
        } catch {
          // BarcodeDetector unsupported format; manual capture photo works for everything
        }
      }
    } catch {
      setCameraError(t('scan.errCameraDenied'));
      setCameraActive(false);
    }
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    analyzeImageBase64(dataUrl, 'image/jpeg');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        analyzeImageBase64(reader.result, file.type || 'image/jpeg');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveDraft = (keepScanning: boolean) => {
    if (!draft || !draft.name.trim()) return;
    const zoneLabel =
      draft.storageType === 'frigo'
        ? t('pantry.zoneFrigo')
        : draft.storageType === 'congelateur'
        ? t('pantry.zoneCongelateur')
        : draft.storageType === 'epices'
        ? t('pantry.zoneEpices')
        : t('pantry.zonePlacard');

    onAddItem({
      name: draft.name.trim(),
      quantity: Number(draft.quantity) || 1,
      unit: draft.unit || t('import.defaultUnit'),
      storageType: draft.storageType,
      expirationDate: draft.expirationDate || undefined,
      notes: notes.trim() || undefined,
      normalizedKey: draft.name.toLowerCase().trim().replace(/\s+/g, '_'),
    });

    if (keepScanning) {
      setSavedToast(t('scan.savedInZone', { name: draft.name, zone: zoneLabel }));
      setDraft(null);
      setPreviewImage(null);
      setNotes('');
      setManualEan('');
      setTimeout(() => setSavedToast(null), 3000);
    } else {
      onClose();
    }
  };

  if (!isOpen) return null;

  const activeStorageMeta = draft ? STORAGE_META[draft.storageType] : null;
  const ActiveStorageIcon = activeStorageMeta?.Icon || Package;

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/65 backdrop-blur-xs overflow-y-auto flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-stone-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 to-emerald-700 px-5 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <ScanBarcode className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">{t('scan.title')}</h2>
              <p className="text-[11px] text-emerald-100">
                {t('scan.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {savedToast && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{savedToast}</span>
            </div>
          )}

          {scanError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{scanError}</span>
            </div>
          )}

          {cameraError && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* STEP 1: SCANNER INPUTS */}
          {!draft && !isAnalyzing && (
            <div className="space-y-4">
              {/* Camera Viewport */}
              {cameraActive ? (
                <div className="relative rounded-2xl overflow-hidden bg-stone-950 aspect-video border border-stone-300">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-56 h-32 border-2 border-amber-300/80 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.28)]" />
                  </div>
                  <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-3 py-2 rounded-xl bg-stone-900/80 text-white text-xs font-bold cursor-pointer"
                    >
                      {t('scan.stopBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={handleCapturePhoto}
                      className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      {t('scan.captureBtn')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={startCamera}
                    className="p-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 hover:border-emerald-400 transition flex flex-col items-center text-center gap-2 cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                      <Camera className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-extrabold text-stone-900">
                      {t('scan.cameraBtn')}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-4 rounded-2xl border-2 border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 hover:border-amber-400 transition flex flex-col items-center text-center gap-2 cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-extrabold text-stone-900">
                      {t('scan.uploadBtn')}
                    </div>
                  </button>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileUpload}
                className="hidden"
              />
              <canvas ref={canvasRef} className="hidden" />

              {/* Manual Barcode Lookup */}
              <div className="pt-3 border-t border-stone-200">
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={manualEan}
                    onChange={(e) => setManualEan(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        lookupBarcode(manualEan);
                      }
                    }}
                    placeholder={t('scan.manualPlaceholder')}
                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => lookupBarcode(manualEan)}
                    className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold cursor-pointer"
                  >
                    {t('scan.lookupBtn')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: LOADING STATE */}
          {isAnalyzing && (
            <div className="py-10 text-center space-y-3">
              {previewImage && (
                <img
                  src={previewImage}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 rounded-2xl object-cover mx-auto border border-stone-200 shadow-xs"
                />
              )}
              <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="text-sm font-bold text-stone-900">
                {t('scan.analyzing')}
              </div>
            </div>
          )}

          {/* STEP 3: RECOGNIZED PRODUCT CONFIRMATION */}
          {draft && !isAnalyzing && (
            <div className="space-y-4">
              {/* Storage Auto-Classification Highlight */}
              {activeStorageMeta && (
                <div
                  className={`p-3.5 rounded-2xl border flex items-start gap-3 ${activeStorageMeta.badgeClass}`}
                >
                  <div className="w-9 h-9 rounded-xl bg-white/80 flex items-center justify-center shrink-0">
                    <ActiveStorageIcon className="w-5 h-5" />
                  </div>
                  <div className="text-xs">
                    <div className="font-extrabold flex items-center gap-1.5 flex-wrap">
                      <span>
                        {t('scan.recommendedZone')}{' '}
                        {draft.storageType === 'frigo'
                          ? t('pantry.zoneFrigo')
                          : draft.storageType === 'congelateur'
                          ? t('pantry.zoneCongelateur')
                          : draft.storageType === 'epices'
                          ? t('pantry.zoneEpices')
                          : t('pantry.zonePlacard')}
                      </span>
                      {draft.source && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/70">
                          {draft.source}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] opacity-90 mt-0.5">{draft.storageReason}</p>
                  </div>
                </div>
              )}

              {/* Storage Picker Pills (User can adjust if needed) */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-stone-600 block mb-1.5">
                  {t('pantry.zoneLabel')}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(Object.keys(STORAGE_META) as StorageType[]).map((stKey) => {
                    const meta = STORAGE_META[stKey];
                    const StIcon = meta.Icon;
                    const active = draft.storageType === stKey;
                    const zoneLabel =
                      stKey === 'frigo'
                        ? t('pantry.zoneFrigo')
                        : stKey === 'congelateur'
                        ? t('pantry.zoneCongelateur')
                        : stKey === 'epices'
                        ? t('pantry.zoneEpices')
                        : t('pantry.zonePlacard');
                    return (
                      <button
                        key={stKey}
                        type="button"
                        onClick={() => setDraft({ ...draft, storageType: stKey })}
                        className={`p-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          active
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500/30'
                            : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <StIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{zoneLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Editable Product Fields */}
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">{t('pantry.nameLabel')}</label>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-semibold"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="font-bold text-stone-700 block mb-1">{t('pantry.qtyLabel')}</label>
                    <input
                      type="number"
                      min={0.1}
                      step="any"
                      value={draft.quantity}
                      onChange={(e) =>
                        setDraft({ ...draft, quantity: Number(e.target.value) || 1 })
                      }
                      className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-bold"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-stone-700 block mb-1">{t('pantry.unitLabel')}</label>
                    <select
                      value={draft.unit}
                      onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-medium"
                    >
                      <option value="g">g</option>
                      <option value="kg">kg</option>
                      <option value="ml">ml</option>
                      <option value="cl">cl</option>
                      <option value="l">l</option>
                      <option value="pcs">pcs</option>
                      <option value="box">box</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-stone-700 block mb-1">{t('pantry.expiryLabel')}</label>
                    <input
                      type="date"
                      value={draft.expirationDate || ''}
                      onChange={(e) =>
                        setDraft({ ...draft, expirationDate: e.target.value })
                      }
                      className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-stone-700 block mb-1">{t('pantry.notesLabel')}</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDraft(null);
                    setPreviewImage(null);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {t('scan.scanAnother')}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveDraft(true)}
                    className="px-3.5 py-2 rounded-xl border border-emerald-600 text-emerald-800 hover:bg-emerald-50 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveDraft(false)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {t('common.save')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

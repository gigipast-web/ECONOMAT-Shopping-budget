import React, { useState } from 'react';
import {
  X,
  MapPin,
  Check,
  Building2,
  CheckCircle2,
  Navigation,
  LocateFixed,
  Loader2,
  Map as MapIcon,
  AlertCircle,
} from 'lucide-react';
import { StoreInfo } from '../types';

interface LocationModalProps {
  currentPostalCode: string;
  currentCity: string;
  stores: StoreInfo[];
  isDetecting?: boolean;
  detectionError?: string | null;
  onClose: () => void;
  onDetectPostalCode: (newCode: string) => Promise<void>;
  onDetectGps: (lat: number, lng: number) => Promise<void>;
  onOpenStoresMap?: () => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({
  currentPostalCode,
  currentCity,
  stores,
  isDetecting = false,
  detectionError,
  onClose,
  onDetectPostalCode,
  onDetectGps,
  onOpenStoresMap,
}) => {
  const [postalInput, setPostalInput] = useState(currentPostalCode);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const presets = [
    { code: '75015', label: 'Paris 15e (Île-de-France)' },
    { code: '69002', label: 'Lyon Presqu’île (Rhône)' },
    { code: '33000', label: 'Bordeaux Centre (Gironde)' },
    { code: '59000', label: 'Lille (Nord)' },
    { code: '44000', label: 'Nantes (Loire-Atlantique)' },
    { code: '31000', label: 'Toulouse (Haute-Garonne)' },
  ];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = postalInput.trim();
    if (!/^\d{5}$/.test(cleaned)) {
      setLocalError('Veuillez entrer un code postal français à 5 chiffres.');
      return;
    }
    setLocalError(null);
    await onDetectPostalCode(cleaned);
  };

  const handleSelectPreset = async (code: string) => {
    setPostalInput(code);
    setLocalError(null);
    await onDetectPostalCode(code);
  };

  const handleGpsClick = () => {
    if (!navigator.geolocation) {
      setLocalError('La géolocalisation n’est pas prise en charge par ce navigateur.');
      return;
    }
    setGpsLoading(true);
    setLocalError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setGpsLoading(false);
        await onDetectGps(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocalError('Autorisation GPS refusée. Saisissez votre code postal ci-dessous.');
        } else {
          setLocalError('Position GPS indisponible. Saisissez votre code postal ci-dessous.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  };

  const displayedError = localError || detectionError;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-lg w-full border border-stone-200 shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-extrabold text-base text-stone-900">
                Zone de localisation & Magasins
              </h2>
              <p className="text-xs text-stone-500">
                Zone active : {currentCity} ({currentPostalCode})
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-100 text-stone-600 flex items-center justify-center hover:bg-stone-200 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* GPS Geolocation CTA */}
        <button
          type="button"
          onClick={handleGpsClick}
          disabled={gpsLoading || isDetecting}
          className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-stone-950 font-extrabold text-xs transition flex items-center justify-center gap-2 shadow-xs"
        >
          {gpsLoading || isDetecting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <LocateFixed className="w-4 h-4" />
          )}
          <span>Détecter les magasins autour de moi (GPS)</span>
        </button>

        {/* Postal code input form */}
        <form onSubmit={handleSave} className="space-y-2.5">
          <label className="text-xs font-semibold text-stone-700 block">
            Ou saisissez votre code postal :
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Navigation className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={postalInput}
                onChange={(e) => setPostalInput(e.target.value)}
                placeholder="Ex: 75015, 33000..."
                className="w-full pl-9 pr-3 py-2 text-xs font-bold rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isDetecting}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1.5"
            >
              {isDetecting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Détecter</span>
            </button>
          </div>
        </form>

        {displayedError && (
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{displayedError}</span>
          </div>
        )}

        {/* Quick presets */}
        <div>
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block mb-2">
            Villes et zones fréquentes :
          </span>
          <div className="grid grid-cols-2 gap-2">
            {presets.map((p) => (
              <button
                key={p.code}
                type="button"
                disabled={isDetecting}
                onClick={() => handleSelectPreset(p.code)}
                className={`p-2 rounded-xl text-xs text-left border transition flex items-center justify-between ${
                  currentPostalCode === p.code
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold'
                    : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                }`}
              >
                <span>{p.label}</span>
                {currentPostalCode === p.code && <Check className="w-3.5 h-3.5 text-emerald-600" />}
              </button>
            ))}
          </div>
        </div>

        {/* Stores identified in current zone */}
        <div className="space-y-2 pt-2 border-t border-stone-100">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
              Magasins détectés ({currentPostalCode}) :
            </span>
            {onOpenStoresMap && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStoresMap();
                }}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Carte & Promos →</span>
              </button>
            )}
          </div>

          <div className="space-y-2">
            {stores.map((s) => (
              <div
                key={s.id}
                className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between text-xs gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <span className="font-bold text-stone-900 block truncate">{s.name}</span>
                    <span className="text-[11px] text-stone-500 block truncate">{s.address}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold text-stone-700">{s.distanceKm} km</span>
                  <div className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1 justify-end">
                    <CheckCircle2 className="w-3 h-3" />
                    {s.source === 'google_places' ? 'Google Places' : 'Open Prices'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-[11px] text-stone-400 text-center">
          Détection en direct via Google Places, Geo API France & Open Prices.
        </div>
      </div>
    </div>
  );
};

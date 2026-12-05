import React, { useEffect, useState } from 'react';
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
  Globe2,
  Languages,
} from 'lucide-react';
import { StoreInfo } from '../types';
import { CountryCode, SUPPORTED_COUNTRIES, getCountryConfig } from '../data/countries';
import { useI18n } from '../i18n/I18nContext';
import { AppLanguage, SUPPORTED_LANGUAGES } from '../i18n/translations';

interface LocationModalProps {
  currentCountryCode: CountryCode;
  currentPostalCode: string;
  currentCity: string;
  stores: StoreInfo[];
  isDetecting?: boolean;
  detectionError?: string | null;
  onClose: () => void;
  onDetectPostalCode: (newCode: string, countryCode?: CountryCode) => Promise<void>;
  onDetectGps: (lat: number, lng: number, countryCode?: CountryCode) => Promise<void>;
  onSelectCountry?: (code: CountryCode) => void;
  onOpenStoresMap?: () => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({
  currentCountryCode,
  currentPostalCode,
  currentCity,
  stores,
  isDetecting = false,
  detectionError,
  onClose,
  onDetectPostalCode,
  onDetectGps,
  onSelectCountry,
  onOpenStoresMap,
}) => {
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(currentCountryCode);
  const [postalInput, setPostalInput] = useState(currentPostalCode);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const { language, setLanguage, t, getCountryName } = useI18n();

  const countryCfg = getCountryConfig(selectedCountry);

  useEffect(() => {
    setSelectedCountry(currentCountryCode);
  }, [currentCountryCode]);

  useEffect(() => {
    setPostalInput(currentPostalCode);
  }, [currentPostalCode]);

  const handleCountryChange = async (newCountry: CountryCode) => {
    setSelectedCountry(newCountry);
    setLocalError(null);
    onSelectCountry?.(newCountry);
    const nextCfg = getCountryConfig(newCountry);
    const defaultPreset = nextCfg.presets[0];
    if (defaultPreset) {
      setPostalInput(defaultPreset.code);
      await onDetectPostalCode(defaultPreset.code, newCountry);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = postalInput.trim();
    if (!cleaned || !/^[A-Za-z0-9\s-]{2,12}$/.test(cleaned)) {
      setLocalError(`Veuillez entrer un ${countryCfg.postalLabel.toLowerCase()} valide.`);
      return;
    }
    setLocalError(null);
    await onDetectPostalCode(cleaned, selectedCountry);
  };

  const handleSelectPreset = async (code: string) => {
    setPostalInput(code);
    setLocalError(null);
    await onDetectPostalCode(code, selectedCountry);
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
        await onDetectGps(pos.coords.latitude, pos.coords.longitude, selectedCountry);
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocalError('Autorisation GPS refusée. Saisissez votre code postal / ZIP ci-dessous.');
        } else {
          setLocalError('Position GPS indisponible. Saisissez votre code postal / ZIP ci-dessous.');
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
                {t('loc.title')}
              </h2>
              <p className="text-xs text-stone-500">
                {t('loc.activeZone')} {countryCfg.flag} {currentCity} ({currentPostalCode}) • {t('loc.currencyLabel')} {countryCfg.currency}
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

        {/* Country + Language selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-7 space-y-1.5">
            <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
              <Globe2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('loc.countryLabel')}</span>
            </label>
            <select
              value={selectedCountry}
              disabled={isDetecting}
              onChange={(e) => handleCountryChange(e.target.value as CountryCode)}
              className="w-full px-3 py-2.5 text-xs font-bold rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-500 focus:outline-none"
            >
              <optgroup label="North America / Amérique du Nord">
                {SUPPORTED_COUNTRIES.filter((c) => c.regionLabel === 'Amérique du Nord').map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {getCountryName(c.code)} ({c.currency})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Europe">
                {SUPPORTED_COUNTRIES.filter((c) => c.regionLabel === 'Europe').map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {getCountryName(c.code)} ({c.currency})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="sm:col-span-5 space-y-1.5">
            <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('loc.langNote')}</span>
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as AppLanguage)}
              className="w-full px-3 py-2.5 text-xs font-bold rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-500 focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.flag} {l.nativeName}
                </option>
              ))}
            </select>
          </div>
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
          <span>{gpsLoading || isDetecting ? t('loc.gpsLoading') : t('loc.gpsBtn')}</span>
        </button>

        {/* Postal / ZIP code input form */}
        <form onSubmit={handleSave} className="space-y-2.5">
          <label className="text-xs font-semibold text-stone-700 block">
            {countryCfg.postalLabel} ({getCountryName(selectedCountry)}) :
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Navigation className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                maxLength={12}
                value={postalInput}
                onChange={(e) => setPostalInput(e.target.value)}
                placeholder={countryCfg.postalPlaceholder}
                className="w-full pl-9 pr-3 py-2 text-xs font-bold rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isDetecting}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-1.5"
            >
              {isDetecting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{t('loc.searchBtn')}</span>
            </button>
          </div>
        </form>

        {displayedError && (
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{displayedError}</span>
          </div>
        )}

        {/* Quick presets for selected country */}
        <div>
          <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block mb-2">
            {t('loc.presetsLabel', { country: `${countryCfg.flag} ${getCountryName(selectedCountry)}` })}
          </span>
          <div className="grid grid-cols-2 gap-2">
            {countryCfg.presets.map((p) => (
              <button
                key={p.code}
                type="button"
                disabled={isDetecting}
                onClick={() => handleSelectPreset(p.code)}
                className={`p-2 rounded-xl text-xs text-left border transition flex items-center justify-between ${
                  currentPostalCode === p.code && currentCountryCode === selectedCountry
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold'
                    : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                }`}
              >
                <span>
                  {p.label} ({p.code})
                </span>
                {currentPostalCode === p.code && currentCountryCode === selectedCountry && (
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Stores identified in current zone */}
        <div className="space-y-2 pt-2 border-t border-stone-100">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
              {t('map.detectedStores', { count: stores.length })} ({currentPostalCode})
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
                <span>{t('loc.viewMapBtn')} →</span>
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
                    {s.source === 'google_places' ? 'Google Places' : 'Référencé'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-[11px] text-stone-400 text-center">
          Détection en direct Europe &amp; États-Unis via Google Places, Zippopotam, Nominatim &amp; Open Prices.
        </div>
      </div>
    </div>
  );
};

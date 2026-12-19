import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  MapPin,
  Building2,
  CheckCircle2,
  Navigation,
  LocateFixed,
  Loader2,
  Map as MapIcon,
  AlertCircle,
  Globe2,
  Languages,
  Search,
} from 'lucide-react';
import { StoreInfo } from '../types';
import {
  COUNTRY_REGIONS,
  CountryCode,
  SUPPORTED_COUNTRIES,
  getCountryConfig,
} from '../data/countries';
import { useI18n } from '../i18n/I18nContext';
import { AppLanguage, SUPPORTED_LANGUAGES } from '../i18n/translations';
import { detectUserCoordinates } from '../utils/geolocation';

interface LocationModalProps {
  currentCountryCode: CountryCode;
  currentPostalCode: string;
  currentCity: string;
  radiusMeters: number;
  stores: StoreInfo[];
  detectedStores?: StoreInfo[];
  isDetecting?: boolean;
  detectionError?: string | null;
  onClose: () => void;
  onRadiusChange?: (
    radiusMeters: number,
    overridePostalCode?: string,
    overrideCountry?: CountryCode
  ) => Promise<void> | void;
  onDetectPostalCode: (newCode: string, countryCode?: CountryCode, radiusMeters?: number) => Promise<void>;
  onDetectGps: (
    lat: number,
    lng: number,
    countryCode?: CountryCode,
    meta?: { postalCode?: string; city?: string; countryCode?: string },
    radiusMeters?: number
  ) => Promise<void>;
  onSelectCountry?: (code: CountryCode) => void;
  onOpenStoresMap?: () => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({
  currentCountryCode,
  currentPostalCode,
  currentCity,
  radiusMeters,
  stores,
  detectedStores = [],
  isDetecting = false,
  detectionError,
  onClose,
  onRadiusChange,
  onDetectPostalCode,
  onDetectGps,
  onSelectCountry,
  onOpenStoresMap,
}) => {
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(currentCountryCode);
  const [countrySearch, setCountrySearch] = useState('');
  const [postalInput, setPostalInput] = useState(currentPostalCode);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [gpsNotice, setGpsNotice] = useState<{ type: 'info' | 'success'; text: string } | null>(null);
  const { language, setLanguage, t, getCountryName } = useI18n();

  const countryCfg = getCountryConfig(selectedCountry);

  useEffect(() => {
    setSelectedCountry(currentCountryCode);
  }, [currentCountryCode]);

  useEffect(() => {
    setPostalInput(currentPostalCode);
  }, [currentPostalCode]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return SUPPORTED_COUNTRIES;
    return SUPPORTED_COUNTRIES.filter((c) => {
      const localName = getCountryName(c.code).toLowerCase();
      return (
        localName.includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.currency.toLowerCase().includes(q) ||
        c.regionLabel.toLowerCase().includes(q)
      );
    });
  }, [countrySearch, getCountryName]);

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
    if (!cleaned || cleaned.length < 2) {
      setLocalError(`Veuillez entrer un code postal ou une ville valide (${getCountryName(selectedCountry)}).`);
      return;
    }
    setLocalError(null);
    await onDetectPostalCode(cleaned, selectedCountry);
  };

  const handleGpsClick = async () => {
    setGpsLoading(true);
    setLocalError(null);
    setGpsNotice(null);
    try {
      const located = await detectUserCoordinates();
      const targetCountry =
        located.countryCode && /^[A-Z]{2}$/i.test(located.countryCode)
          ? (located.countryCode.toUpperCase() as CountryCode)
          : selectedCountry;
      if (targetCountry !== selectedCountry) {
        setSelectedCountry(targetCountry);
      }
      await onDetectGps(located.lat, located.lng, targetCountry, {
        postalCode: located.postalCode,
        city: located.city,
        countryCode: targetCountry,
      });
      if (located.source === 'ip') {
        setGpsNotice({
          type: 'info',
          text: located.city
            ? `Position approximative détectée via votre connexion (${located.city}${located.postalCode ? ` ${located.postalCode}` : ''}). Affinez avec votre ville ou code postal si besoin.`
            : 'Position approximative détectée via votre connexion. Affinez avec votre ville ou code postal si besoin.',
        });
      } else {
        setGpsNotice({
          type: 'success',
          text: 'Position GPS détectée avec succès.',
        });
      }
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Position GPS indisponible. Saisissez votre ville ou code postal ci-dessous.'
      );
    } finally {
      setGpsLoading(false);
    }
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
                {t('loc.activeZone')} {countryCfg.flag}{' '}
                {currentCity
                  ? currentPostalCode && currentPostalCode !== currentCity
                    ? `${currentCity} (${currentPostalCode})`
                    : currentCity
                  : currentPostalCode || 'Ma zone'}{' '}
                • {t('loc.currencyLabel')} {countryCfg.currency} ({countryCfg.currencySymbol})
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

        {/* Country + Search + Language selectors */}
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={countrySearch}
              onChange={(e) => setCountrySearch(e.target.value)}
              placeholder={`Rechercher parmi ${SUPPORTED_COUNTRIES.length} pays ou une devise (ex : Canada, Maroc, JPY, Brésil...)`}
              className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-7 space-y-1.5">
              <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                <Globe2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {t('loc.countryLabel')} ({filteredCountries.length})
                </span>
              </label>
              <select
                value={selectedCountry}
                disabled={isDetecting}
                onChange={(e) => handleCountryChange(e.target.value as CountryCode)}
                className="w-full px-3 py-2.5 text-xs font-bold rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-500 focus:outline-none"
              >
                {COUNTRY_REGIONS.map((region) => {
                  const list = filteredCountries.filter((c) => c.regionLabel === region);
                  if (list.length === 0) return null;
                  return (
                    <optgroup key={region} label={`${region} (${list.length})`}>
                      {list.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.flag} {getCountryName(c.code)} ({c.currency})
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
                {!filteredCountries.some((c) => c.code === selectedCountry) && (
                  <option value={selectedCountry}>
                    {countryCfg.flag} {getCountryName(selectedCountry)} ({countryCfg.currency})
                  </option>
                )}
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

        {/* Postal / City + radius input form */}
        <form onSubmit={handleSave} className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-stone-700 block">
              {countryCfg.postalLabel} ({getCountryName(selectedCountry)}) :
            </label>
            <span className="text-[11px] font-semibold text-emerald-700">
              Rayon : {Math.round(radiusMeters / 1000)} km
            </span>
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Navigation className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                maxLength={60}
                value={postalInput}
                onChange={(e) => setPostalInput(e.target.value)}
                placeholder={countryCfg.postalPlaceholder}
                className="w-full pl-9 pr-3 py-2 text-xs font-bold rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none"
              />
            </div>
            <select
              value={radiusMeters}
              disabled={isDetecting}
              onChange={(e) => {
                const nextRadius = Number(e.target.value);
                const typedPostal = postalInput.trim();
                if (typedPostal && typedPostal !== currentPostalCode) {
                  onRadiusChange?.(nextRadius, typedPostal, selectedCountry);
                } else {
                  onRadiusChange?.(nextRadius);
                }
              }}
              aria-label="Rayon de recherche"
              className="px-2.5 py-2 text-xs font-bold rounded-xl border border-stone-200 bg-stone-50 text-stone-800 focus:outline-none"
            >
              <option value={2000}>2 km</option>
              <option value={5000}>5 km</option>
              <option value={10000}>10 km</option>
              <option value={20000}>20 km</option>
              <option value={30000}>30 km</option>
            </select>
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

        {gpsNotice && !displayedError && (
          <div
            className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
              gpsNotice.type === 'info'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{gpsNotice.text}</span>
          </div>
        )}

        {displayedError && (
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{displayedError}</span>
          </div>
        )}

        {/* Stores identified in current zone */}
        {(() => {
          const displayedStores = (detectedStores.length > 0 ? detectedStores : stores)
            .slice(0, 12);
          return (
            <div className="space-y-2 pt-2 border-t border-stone-100">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
                  {t('map.detectedStores', { count: displayedStores.length })} (
                  {currentPostalCode || currentCity || 'secteur'} • {Math.round(radiusMeters / 1000)} km)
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

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {displayedStores.map((s) => {
                  const hasDistance = s.distanceVerified !== false && s.distanceKm > 0;
                  return (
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
                        <span className="font-bold text-stone-700">
                          {hasDistance ? `${s.distanceKm} km` : 'Hors rayon'}
                        </span>
                        <div className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1 justify-end">
                          <CheckCircle2 className="w-3 h-3" />
                          {s.source === 'openstreetmap' || s.source === 'google_places'
                            ? 'OpenStreetMap'
                            : 'Référencé'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        <div className="text-[11px] text-stone-400 text-center">
          Détection mondiale en direct ({SUPPORTED_COUNTRIES.length} pays) via OpenStreetMap (Photon, Overpass &amp; Nominatim), taux de change &amp; Open Prices.
        </div>
      </div>
    </div>
  );
};

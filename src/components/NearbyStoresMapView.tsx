import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  LocateFixed,
  Search,
  Tag,
  ExternalLink,
  Star,
  Store as StoreIcon,
  ShoppingBag,
  Loader2,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  Globe2,
} from 'lucide-react';
import { LocalPromoItem, StoreBrand, StoreInfo } from '../types';
import { LatLngPoint } from '../hooks/useNearbyStores';
import { CountryCode, SUPPORTED_COUNTRIES, getCountryConfig } from '../data/countries';
import { useI18n } from '../i18n/I18nContext';
import { detectUserCoordinates } from '../utils/geolocation';

interface NearbyStoresMapViewProps {
  countryCode: CountryCode;
  postalCode: string;
  city: string;
  center: LatLngPoint;
  radiusMeters: number;
  allDetectedStores: StoreInfo[];
  brandBestStores: StoreInfo[];
  isDetecting: boolean;
  detectionError: string | null;
  quotaExceeded: boolean;
  onRadiusChange: (radiusMeters: number) => Promise<void> | void;
  onDetectByPostalCode: (postalCode: string, radiusMeters: number, countryCode?: CountryCode) => Promise<void>;
  onDetectByCoordinates: (
    lat: number,
    lng: number,
    radiusMeters: number,
    countryCode?: CountryCode,
    meta?: { postalCode?: string; city?: string; countryCode?: string }
  ) => Promise<void>;
  onSelectCountry?: (code: CountryCode) => void;
  onGoToComparator: () => void;
}

interface BrandPalette {
  bg: string;
  border: string;
  glyph: string;
  badge: string;
}

const DEFAULT_BRAND_PALETTE: BrandPalette = {
  bg: '#059669',
  border: '#065f46',
  glyph: '#ffffff',
  badge: 'bg-emerald-700 text-white border-emerald-800',
};

const BRAND_COLORS: Record<string, BrandPalette> = {
  Lidl: {
    bg: '#facc15',
    border: '#1e3a8a',
    glyph: '#1e3a8a',
    badge: 'bg-yellow-400 text-blue-950 border-yellow-500',
  },
  Aldi: {
    bg: '#075985',
    border: '#0c4a6e',
    glyph: '#ffffff',
    badge: 'bg-sky-800 text-white border-sky-900',
  },
  'E.Leclerc': {
    bg: '#2563eb',
    border: '#1d4ed8',
    glyph: '#ffffff',
    badge: 'bg-blue-600 text-white border-blue-700',
  },
  Carrefour: {
    bg: '#0e7490',
    border: '#155e75',
    glyph: '#ffffff',
    badge: 'bg-cyan-700 text-white border-cyan-800',
  },
  Intermarché: {
    bg: '#dc2626',
    border: '#b91c1c',
    glyph: '#ffffff',
    badge: 'bg-red-600 text-white border-red-700',
  },
  Walmart: {
    bg: '#0071ce',
    border: '#004f9a',
    glyph: '#ffc220',
    badge: 'bg-blue-700 text-white border-blue-800',
  },
  Target: {
    bg: '#cc0000',
    border: '#990000',
    glyph: '#ffffff',
    badge: 'bg-red-600 text-white border-red-700',
  },
  "Trader Joe's": {
    bg: '#b91c1c',
    border: '#7f1d1d',
    glyph: '#fef3c7',
    badge: 'bg-rose-700 text-white border-rose-800',
  },
  'Whole Foods': {
    bg: '#047857',
    border: '#064e3b',
    glyph: '#ffffff',
    badge: 'bg-emerald-800 text-white border-emerald-900',
  },
  Tesco: {
    bg: '#1d4ed8',
    border: '#1e3a8a',
    glyph: '#ffffff',
    badge: 'bg-blue-700 text-white border-blue-800',
  },
  Mercadona: {
    bg: '#15803d',
    border: '#14532d',
    glyph: '#ffffff',
    badge: 'bg-green-700 text-white border-green-800',
  },
  REWE: {
    bg: '#dc2626',
    border: '#991b1b',
    glyph: '#ffffff',
    badge: 'bg-red-600 text-white border-red-700',
  },
  Migros: {
    bg: '#ea580c',
    border: '#c2410c',
    glyph: '#ffffff',
    badge: 'bg-orange-600 text-white border-orange-700',
  },
  Colruyt: {
    bg: '#ea580c',
    border: '#9a3412',
    glyph: '#ffffff',
    badge: 'bg-orange-600 text-white border-orange-700',
  },
};

function getBrandPalette(brand: string): BrandPalette {
  return BRAND_COLORS[brand] || DEFAULT_BRAND_PALETTE;
}

interface StoreMarkerProps {
  store: StoreInfo;
  isSelected: boolean;
  onSelect: (store: StoreInfo, marker: google.maps.marker.AdvancedMarkerElement) => void;
}

const StoreMarkerWithRef: React.FC<StoreMarkerProps> = ({
  store,
  isSelected,
  onSelect,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  if (typeof store.lat !== 'number' || typeof store.lng !== 'number') {
    return null;
  }

  const palette = getBrandPalette(store.brand);

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: store.lat, lng: store.lng }}
      zIndex={isSelected ? 1000 : 10}
      title={`${store.name} (${store.distanceKm} km)`}
      onClick={() => {
        if (marker) {
          onSelect(store, marker);
        }
      }}
    >
      <Pin
        background={palette.bg}
        borderColor={isSelected ? '#059669' : palette.border}
        glyphColor={palette.glyph}
        scale={isSelected ? 1.25 : 1}
      />
    </AdvancedMarker>
  );
};

const MapCameraSync: React.FC<{ lat: number; lng: number; radiusMeters: number }> = ({
  lat,
  lng,
  radiusMeters,
}) => {
  const map = useMap();
  const prevKeyRef = useRef<string>('');

  useEffect(() => {
    if (!map) return;
    const key = `${lat.toFixed(4)}:${lng.toFixed(4)}:${radiusMeters}`;
    if (prevKeyRef.current === key) return;
    prevKeyRef.current = key;

    map.panTo({ lat, lng });
    const targetZoom =
      radiusMeters <= 2500
        ? 14
        : radiusMeters <= 5500
        ? 13
        : radiusMeters <= 12000
        ? 12
        : radiusMeters <= 22000
        ? 11
        : 10;
    map.setZoom(targetZoom);
  }, [map, lat, lng, radiusMeters]);

  return null;
};

export const NearbyStoresMapView: React.FC<NearbyStoresMapViewProps> = ({
  countryCode,
  postalCode,
  city,
  center,
  radiusMeters,
  allDetectedStores,
  brandBestStores,
  isDetecting,
  detectionError,
  quotaExceeded,
  onRadiusChange,
  onDetectByPostalCode,
  onDetectByCoordinates,
  onSelectCountry,
  onGoToComparator,
}) => {
  const [postalInput, setPostalInput] = useState(postalCode);
  const [brandFilter, setBrandFilter] = useState<StoreBrand | 'ALL'>('ALL');
  const [gpsStatus, setGpsStatus] = useState<{
    tone: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);
  const [isLocatingGps, setIsLocatingGps] = useState(false);

  const [selectedStore, setSelectedStore] = useState<StoreInfo | null>(null);
  const [selectedMarker, setSelectedMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);

  const [promos, setPromos] = useState<LocalPromoItem[]>([]);
  const [openPricesCount, setOpenPricesCount] = useState<number>(0);
  const [isLoadingPromos, setIsLoadingPromos] = useState(false);
  const { t, getCountryName } = useI18n();

  const countryCfg = getCountryConfig(countryCode);

  useEffect(() => {
    setPostalInput(postalCode);
    setBrandFilter('ALL');
  }, [postalCode, countryCode]);

  const mapStoresSource =
    allDetectedStores.length > 0 ? allDetectedStores : brandBestStores;

  const displayedBrands: string[] = Array.from(
    new Set([
      ...(countryCode === 'FR' ? ['Lidl', 'Aldi', 'E.Leclerc', 'Carrefour', 'Intermarché'] : []),
      ...mapStoresSource.map((s) => s.brand),
    ])
  ).slice(0, 8);

  const filteredStores =
    brandFilter === 'ALL'
      ? mapStoresSource
      : mapStoresSource.filter((s) => s.brand === brandFilter);

  const mappableStores = filteredStores.filter(
    (s) => typeof s.lat === 'number' && typeof s.lng === 'number'
  );

  // Fetch local promos whenever countryCode, postalCode or city updates
  const lastPromoKeyRef = useRef<string>('');
  useEffect(() => {
    const promoKey = `${countryCode}|${postalCode}|${city}`;
    if (lastPromoKeyRef.current === promoKey) return;
    lastPromoKeyRef.current = promoKey;

    let cancelled = false;
    setIsLoadingPromos(true);

    const url = `/api/promos/local?postalCode=${encodeURIComponent(
      postalCode
    )}&city=${encodeURIComponent(city)}&country=${encodeURIComponent(
      countryCode
    )}&currency=${encodeURIComponent(countryCfg.currency)}`;

    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setPromos(Array.isArray(data.promos) ? data.promos : []);
        setOpenPricesCount(typeof data.openPricesCount === 'number' ? data.openPricesCount : 0);
      })
      .catch(() => {
        // Silent non-blocking fallback
      })
      .finally(() => {
        if (!cancelled) setIsLoadingPromos(false);
      });

    return () => {
      cancelled = true;
    };
  }, [countryCode, countryCfg.currency, postalCode, city]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSelectedStore(null);
    setSelectedMarker(null);
    setGpsStatus(null);
    await onDetectByPostalCode(postalInput, radiusMeters, countryCode);
  };

  const handleGpsLocate = async () => {
    setIsLocatingGps(true);
    setGpsStatus(null);
    setSelectedStore(null);
    setSelectedMarker(null);

    try {
      const located = await detectUserCoordinates();
      const targetCountry =
        located.countryCode && SUPPORTED_COUNTRIES.some((c) => c.code === located.countryCode)
          ? (located.countryCode as CountryCode)
          : countryCode;

      await onDetectByCoordinates(located.lat, located.lng, radiusMeters, targetCountry, {
        postalCode: located.postalCode,
        city: located.city,
        countryCode: targetCountry,
      });

      if (located.source === 'ip') {
        setGpsStatus({
          tone: 'info',
          text: located.city
            ? `Position approximative détectée via votre connexion (${located.city}${located.postalCode ? ` ${located.postalCode}` : ''}). Vous pouvez affiner avec votre code postal.`
            : 'Position approximative détectée via votre connexion. Vous pouvez affiner avec votre code postal.',
        });
      } else {
        setGpsStatus({
          tone: 'success',
          text: 'Position GPS détectée avec succès.',
        });
      }
    } catch (err) {
      setGpsStatus({
        tone: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Impossible d’obtenir votre position GPS. Essayez avec votre code postal.',
      });
    } finally {
      setIsLocatingGps(false);
    }
  };

  const handleMarkerClick = useCallback(
    (store: StoreInfo, marker: google.maps.marker.AdvancedMarkerElement) => {
      setSelectedStore(store);
      setSelectedMarker(marker);
    },
    []
  );

  const visiblePromos =
    brandFilter === 'ALL'
      ? promos
      : promos.filter((p) => p.storeBrand === brandFilter);

  const hasApiKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);

  return (
    <div className="space-y-6">
      {/* Header & Controls Card */}
      <div className="bg-white/95 backdrop-blur-sm rounded-3xl p-5 sm:p-6 border border-amber-200/80 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold uppercase tracking-wider">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              {t('map.title')}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-stone-900">
              {countryCfg.flag}{' '}
              {city
                ? postalCode
                  ? `${city} (${postalCode})`
                  : city
                : postalCode || 'Choisissez votre zone'}
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 max-w-2xl">
              {t('map.subtitle')}
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToComparator}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center gap-2 self-start lg:self-auto transition"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t('map.goComparator')}</span>
          </button>
        </div>

        {/* Country + Search Bar + GPS + Radius */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          <div className="relative shrink-0">
            <Globe2 className="w-4 h-4 text-emerald-600 absolute left-3 top-3 pointer-events-none" />
            <select
              value={countryCode}
              onChange={(e) => {
                const nextCode = e.target.value as CountryCode;
                onSelectCountry?.(nextCode);
                const nextCfg = getCountryConfig(nextCode);
                const firstPreset = nextCfg.presets[0];
                if (firstPreset) {
                  setPostalInput(firstPreset.code);
                  onDetectByPostalCode(firstPreset.code, radiusMeters, nextCode);
                }
              }}
              aria-label={t('loc.countryLabel')}
              className="pl-9 pr-3 py-2.5 text-xs font-bold rounded-xl border border-stone-200 bg-stone-50 text-stone-800 focus:outline-none focus:border-emerald-500 h-full"
            >
              {SUPPORTED_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {getCountryName(c.code)} ({c.currency})
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
              <input
                type="text"
                maxLength={12}
                value={postalInput}
                onChange={(e) => setPostalInput(e.target.value)}
                placeholder={countryCfg.postalPlaceholder}
                className="w-full pl-10 pr-3 py-2.5 text-xs sm:text-sm font-bold rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <select
              value={radiusMeters}
              onChange={(e) => {
                setSelectedStore(null);
                setSelectedMarker(null);
                onRadiusChange(Number(e.target.value));
              }}
              aria-label="Radius"
              className="px-3 py-2.5 text-xs font-bold rounded-xl border border-stone-200 bg-stone-50 text-stone-700 focus:outline-none"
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
              className="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white text-xs font-bold transition flex items-center gap-1.5 shrink-0"
            >
              {isDetecting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              <span>{t('loc.searchBtn')}</span>
            </button>
          </form>

          <button
            type="button"
            onClick={handleGpsLocate}
            disabled={isLocatingGps || isDetecting}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-stone-950 font-extrabold text-xs transition flex items-center justify-center gap-2 shadow-xs shrink-0"
          >
            {isLocatingGps ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LocateFixed className="w-4 h-4" />
            )}
            <span>{t('map.gpsBtn')}</span>
          </button>
        </div>

        {/* Status / Errors */}
        {(gpsStatus || detectionError) && (
          <div
            className={`text-xs px-3.5 py-2.5 rounded-xl border flex items-center gap-2 ${
              detectionError || gpsStatus?.tone === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : gpsStatus?.tone === 'info'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {detectionError || gpsStatus?.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{detectionError || gpsStatus?.text}</span>
          </div>
        )}

        {/* Brand Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setBrandFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              brandFilter === 'ALL'
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
            }`}
          >
            {t('map.allBrands')} ({mapStoresSource.length})
          </button>
          {displayedBrands.map((brand) => {
            const count = mapStoresSource.filter((s) => s.brand === brand).length;
            const active = brandFilter === brand;
            return (
              <button
                key={brand}
                type="button"
                onClick={() => setBrandFilter(brand)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  active
                    ? getBrandPalette(brand).badge
                    : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                }`}
              >
                {brand} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Map + Detected Stores Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Map Column */}
        <div className="lg:col-span-7 bg-white/95 rounded-3xl p-4 border border-amber-200/80 shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs px-1">
            <span className="font-extrabold text-stone-800 flex items-center gap-1.5">
              <StoreIcon className="w-4 h-4 text-emerald-600" />
              Carte interactive des supermarchés
            </span>
            <span className="text-stone-500">
              {allDetectedStores.length > 0
                ? `${allDetectedStores.length} magasin(s) détecté(s) (rayon ${Math.round(radiusMeters / 1000)} km)`
                : `Cliquez sur « Détecter » ou « GPS » (rayon ${Math.round(radiusMeters / 1000)} km)`}
            </span>
          </div>

          {hasApiKey && !quotaExceeded ? (
            <div className="w-full h-[380px] sm:h-[440px] rounded-2xl overflow-hidden border border-stone-200">
              <GoogleMap
                defaultCenter={center}
                defaultZoom={13}
                mapId="DEMO_MAP_ID"
                gestureHandling="greedy"
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                style={{ width: '100%', height: '100%' }}
              >
                <MapCameraSync
                  lat={center.lat}
                  lng={center.lng}
                  radiusMeters={radiusMeters}
                />

                {/* User / Postal Center Marker */}
                <AdvancedMarker
                  position={center}
                  title={`Votre zone : ${city || postalCode || 'Ma zone'}`}
                >
                  <Pin
                    background="#059669"
                    borderColor="#064e3b"
                    glyphColor="#ffffff"
                    scale={1.1}
                  />
                </AdvancedMarker>

                {/* Store Markers */}
                {mappableStores.map((store) => (
                  <StoreMarkerWithRef
                    key={store.id}
                    store={store}
                    isSelected={selectedStore?.id === store.id}
                    onSelect={handleMarkerClick}
                  />
                ))}

                {selectedStore && selectedMarker && (
                  <InfoWindow
                    anchor={selectedMarker}
                    onCloseClick={() => {
                      setSelectedStore(null);
                      setSelectedMarker(null);
                    }}
                  >
                    <div className="p-1 max-w-[230px] space-y-1.5 text-stone-900">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded border ${
                            getBrandPalette(selectedStore.brand).badge
                          }`}
                        >
                          {selectedStore.brand}
                        </span>
                        <span className="text-xs font-extrabold text-emerald-700">
                          {selectedStore.distanceKm} km
                        </span>
                      </div>
                      <div className="font-bold text-xs leading-snug">
                        {selectedStore.name}
                      </div>
                      <div className="text-[11px] text-stone-600">
                        {selectedStore.address}
                      </div>
                      {typeof selectedStore.rating === 'number' && (
                        <div className="flex items-center gap-1 text-[11px] text-amber-600 font-bold">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                          <span>{selectedStore.rating.toFixed(1)}</span>
                          {selectedStore.userRatingCount && (
                            <span className="text-stone-400 font-normal">
                              ({selectedStore.userRatingCount} avis)
                            </span>
                          )}
                        </div>
                      )}
                      {selectedStore.googleMapsUri && (
                        <a
                          href={selectedStore.googleMapsUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline pt-1"
                        >
                          <span>Itinéraire Google Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>
            </div>
          ) : (
            <div className="w-full h-[320px] rounded-2xl border border-dashed border-stone-300 bg-stone-50 flex flex-col items-center justify-center p-6 text-center space-y-2">
              <MapPin className="w-8 h-8 text-amber-600" />
              <p className="text-sm font-bold text-stone-800">
                Carte temporairement indisponible
              </p>
              <p className="text-xs text-stone-500 max-w-sm">
                Vous pouvez toujours consulter la liste de vos magasins de secteur et les promotions locales ci-contre.
              </p>
            </div>
          )}
        </div>

        {/* Store List Column */}
        <div className="lg:col-span-5 bg-white/95 rounded-3xl p-5 border border-amber-200/80 shadow-sm space-y-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-extrabold text-sm text-stone-900">
              {t('map.detectedStores', { count: filteredStores.length })}
            </h2>
            <p className="text-[11px] text-stone-500">
              Distances à vol d’oiseau depuis {city || postalCode || 'votre position'}
              {city && postalCode ? ` (${postalCode})` : ''}
            </p>
          </div>

          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {filteredStores.map((store) => {
              const palette = getBrandPalette(store.brand);
              const isSelected = selectedStore?.id === store.id;

              return (
                <div
                  key={store.id}
                  onClick={() => setSelectedStore(store)}
                  className={`p-3.5 rounded-2xl border transition cursor-pointer flex items-start justify-between gap-3 ${
                    isSelected
                      ? 'bg-emerald-50/70 border-emerald-500 shadow-xs'
                      : 'bg-stone-50/80 border-stone-200 hover:border-amber-400'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded border ${palette.badge}`}
                      >
                        {store.brand}
                      </span>
                      {store.hasDrive && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          Drive / Pickup
                        </span>
                      )}
                      {store.source === 'google_places' && (
                        <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                          GPS
                        </span>
                      )}
                    </div>

                    <div className="font-bold text-xs sm:text-sm text-stone-900 truncate">
                      {store.name}
                    </div>
                    <div className="text-[11px] text-stone-500 line-clamp-1">
                      {store.address}
                    </div>

                    <div className="flex items-center gap-3 pt-0.5 text-[11px]">
                      {typeof store.rating === 'number' && (
                        <span className="flex items-center gap-1 text-amber-600 font-bold">
                          <Star className="w-3 h-3 fill-amber-400" />
                          {store.rating.toFixed(1)}
                        </span>
                      )}
                      {store.googleMapsUri && (
                        <a
                          href={store.googleMapsUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-blue-600 hover:underline font-semibold inline-flex items-center gap-1"
                        >
                          <span>{t('map.openInMaps')}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm font-black text-emerald-700">
                      {store.distanceVerified !== false && store.distanceKm > 0
                        ? `${store.distanceKm} km`
                        : 'Hors rayon'}
                    </div>
                    <div className="text-[10px] text-stone-400">{store.type}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Local Promotions Radar */}
      <div className="bg-white/95 backdrop-blur-sm rounded-3xl p-5 sm:p-6 border border-amber-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
          <div>
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-amber-600" />
              <h2 className="font-extrabold text-base sm:text-lg text-stone-900">
                {t('map.localPromos', { count: visiblePromos.length })} • {city}
              </h2>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Open Prices &amp; weekly deals
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {openPricesCount > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 font-bold flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                Open Prices ({openPricesCount})
              </span>
            )}
          </div>
        </div>

        {isLoadingPromos ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-stone-500">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            <span>{t('map.loadingPromos')}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {visiblePromos.map((promo) => {
              const closestStore = brandBestStores.find(
                (s) => s.brand === promo.storeBrand
              );
              const palette = getBrandPalette(promo.storeBrand);

              return (
                <div
                  key={promo.id}
                  className="bg-stone-50/90 hover:bg-white rounded-2xl p-4 border border-stone-200 hover:border-amber-300 transition flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded border ${palette.badge}`}
                      >
                        {promo.storeBrand}
                      </span>
                      <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                        {promo.discountLabel}
                      </span>
                    </div>

                    <h3 className="font-bold text-xs sm:text-sm text-stone-900 leading-snug line-clamp-2">
                      {promo.productName}
                    </h3>

                    <div className="text-[11px] text-stone-500">
                      {promo.category}
                      {promo.brandName ? ` • ${promo.brandName}` : ''}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-stone-200/70">
                    <div className="flex items-baseline justify-between">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-lg font-black text-emerald-700">
                          {promo.promoPrice.toFixed(2)} {countryCfg.currencySymbol}
                        </span>
                        {promo.originalPrice && (
                          <span className="text-xs text-stone-400 line-through">
                            {promo.originalPrice.toFixed(2)} {countryCfg.currencySymbol}
                          </span>
                        )}
                      </div>
                      {promo.unitPriceLabel && (
                        <span className="text-[10px] font-semibold text-stone-600">
                          {promo.unitPriceLabel}
                        </span>
                      )}
                    </div>

                    {closestStore && closestStore.distanceVerified !== false && closestStore.distanceKm > 0 && (
                      <div className="text-[11px] text-stone-600 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="truncate">
                          À {closestStore.distanceKm} km — {closestStore.name}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[10px] text-stone-400">
                      <span>{promo.source}</span>
                      <span>{promo.validUntil}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  LocateFixed,
  Search,
  Tag,
  ExternalLink,
  Store as StoreIcon,
  ShoppingBag,
  Loader2,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  Globe2,
  RefreshCw,
  Calendar,
  Clock,
  X,
} from 'lucide-react';
import { GroundingSource, LocalPromoItem, StoreBrand, StoreInfo } from '../types';
import { LatLngPoint } from '../hooks/useNearbyStores';
import {
  COUNTRY_REGIONS,
  CountryCode,
  SUPPORTED_COUNTRIES,
  getCountryConfig,
} from '../data/countries';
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
  'Système U': {
    bg: '#0284c7',
    border: '#0369a1',
    glyph: '#ffffff',
    badge: 'bg-sky-600 text-white border-sky-700',
  },
  Auchan: {
    bg: '#e11d48',
    border: '#be123c',
    glyph: '#ffffff',
    badge: 'bg-rose-600 text-white border-rose-700',
  },
  Monoprix: {
    bg: '#be185d',
    border: '#9d174d',
    glyph: '#ffffff',
    badge: 'bg-pink-700 text-white border-pink-800',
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

function getBrandShortLabel(brand: string): string {
  const cleaned = brand.replace(/^E\./i, '').trim();
  return (cleaned.charAt(0) || 'M').toUpperCase();
}

function getZoomForRadius(radiusMeters: number): number {
  if (radiusMeters <= 2500) return 14;
  if (radiusMeters <= 5500) return 13;
  if (radiusMeters <= 12000) return 12;
  if (radiusMeters <= 22000) return 11;
  return 10;
}

function createStorePinIcon(store: StoreInfo, isSelected: boolean): L.DivIcon {
  const palette = getBrandPalette(store.brand);
  const label = getBrandShortLabel(store.brand);
  const size = isSelected ? 38 : 30;
  const ring = isSelected ? 'box-shadow: 0 0 0 4px rgba(16,185,129,0.45), 0 4px 12px rgba(0,0,0,0.35);' : 'box-shadow: 0 2px 6px rgba(0,0,0,0.28);';

  return L.divIcon({
    className: 'economat-osm-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px 9999px 9999px 4px;transform:rotate(-45deg);background:${palette.bg};border:2.5px solid ${isSelected ? '#059669' : palette.border};display:flex;align-items:center;justify-content:center;${ring}transition:transform 0.15s ease;">
      <span style="transform:rotate(45deg);color:${palette.glyph};font-weight:900;font-size:${isSelected ? '13px' : '11px'};font-family:system-ui,sans-serif;line-height:1;">${label}</span>
    </div>`,
  });
}

function createCenterPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'economat-osm-center',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:#059669;border:3px solid #ffffff;box-shadow:0 0 0 4px rgba(5,150,105,0.3),0 2px 6px rgba(0,0,0,0.3);"></div>`,
  });
}

interface OsmInteractiveMapProps {
  center: LatLngPoint;
  radiusMeters: number;
  stores: StoreInfo[];
  selectedStore: StoreInfo | null;
  city: string;
  postalCode: string;
  onSelectStore: (store: StoreInfo) => void;
}

const OsmInteractiveMap: React.FC<OsmInteractiveMapProps> = ({
  center,
  radiusMeters,
  stores,
  selectedStore,
  city,
  postalCode,
  onSelectStore,
}) => {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const prevViewKeyRef = useRef<string>('');
  const prevSelectedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: getZoomForRadius(radiusMeters),
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      circleRef.current = null;
    };
  }, []);

  // Sync map center and radius circle
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (circleRef.current) {
      circleRef.current.remove();
      circleRef.current = null;
    }

    circleRef.current = L.circle([center.lat, center.lng], {
      radius: radiusMeters,
      color: '#059669',
      weight: 1.5,
      opacity: 0.55,
      fillColor: '#10b981',
      fillOpacity: 0.08,
    }).addTo(map);

    const viewKey = `${center.lat.toFixed(4)}:${center.lng.toFixed(4)}:${radiusMeters}`;
    if (prevViewKeyRef.current !== viewKey) {
      prevViewKeyRef.current = viewKey;
      map.setView([center.lat, center.lng], getZoomForRadius(radiusMeters), {
        animate: true,
      });
    }
  }, [center.lat, center.lng, radiusMeters]);

  // Render user center marker + store markers
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    const centerMarker = L.marker([center.lat, center.lng], {
      icon: createCenterPinIcon(),
      zIndexOffset: 200,
    });
    centerMarker.bindTooltip(
      t('map.yourZoneTooltip', { label: city || postalCode || t('map.myPosition') }),
      { direction: 'top', offset: [0, -10] }
    );
    centerMarker.addTo(layerGroup);

    stores.forEach((store) => {
      if (typeof store.lat !== 'number' || typeof store.lng !== 'number') return;
      const isSelected = selectedStore?.id === store.id;
      const marker = L.marker([store.lat, store.lng], {
        icon: createStorePinIcon(store, isSelected),
        zIndexOffset: isSelected ? 1000 : 100,
      });
      marker.bindTooltip(`${store.name} (${store.distanceKm} km)`, {
        direction: 'top',
        offset: [0, -28],
      });
      marker.on('click', () => {
        onSelectStore(store);
      });
      marker.addTo(layerGroup);
    });
  }, [center.lat, center.lng, city, postalCode, stores, selectedStore?.id, onSelectStore, t]);

  // Smooth flyTo when user selects a store from list
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedStore) {
      prevSelectedIdRef.current = null;
      return;
    }
    if (
      prevSelectedIdRef.current !== selectedStore.id &&
      typeof selectedStore.lat === 'number' &&
      typeof selectedStore.lng === 'number'
    ) {
      prevSelectedIdRef.current = selectedStore.id;
      map.flyTo([selectedStore.lat, selectedStore.lng], Math.max(map.getZoom(), 13), {
        duration: 0.45,
      });
    }
  }, [selectedStore]);

  return <div ref={containerRef} className="w-full h-full z-0" />;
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

  const [promos, setPromos] = useState<LocalPromoItem[]>([]);
  const [openPricesCount, setOpenPricesCount] = useState<number>(0);
  const [isLoadingPromos, setIsLoadingPromos] = useState(false);

  const [storeDailyPromos, setStoreDailyPromos] = useState<LocalPromoItem[]>([]);
  const [storeGroundingSources, setStoreGroundingSources] = useState<GroundingSource[]>([]);
  const [storePromosDateLabel, setStorePromosDateLabel] = useState<string>('');
  const [storePromosError, setStorePromosError] = useState<string | null>(null);
  const [isLoadingStorePromos, setIsLoadingStorePromos] = useState(false);
  const storePromosCacheRef = useRef<
    Record<
      string,
      {
        promos: LocalPromoItem[];
        groundingSources: GroundingSource[];
        dateLabel: string;
        geminiError: string | null;
      }
    >
  >({});
  const promosSectionRef = useRef<HTMLDivElement | null>(null);
  const didAutoScanRef = useRef<boolean>(false);

  const { t, getCountryName } = useI18n();
  const countryCfg = getCountryConfig(countryCode);

  useEffect(() => {
    setPostalInput(postalCode);
    setBrandFilter('ALL');
  }, [postalCode, countryCode]);

  // Automatically populate nearby OpenStreetMap supermarkets on first open if none detected yet
  useEffect(() => {
    if (didAutoScanRef.current || isDetecting || allDetectedStores.length > 0) return;
    didAutoScanRef.current = true;
    const targetPostal = postalCode.trim() || countryCfg.presets[0]?.code;
    if (targetPostal) {
      void onDetectByPostalCode(targetPostal, radiusMeters, countryCode);
    } else {
      void onDetectByCoordinates(center.lat, center.lng, radiusMeters, countryCode);
    }
  }, [
    allDetectedStores.length,
    center.lat,
    center.lng,
    countryCfg.presets,
    countryCode,
    isDetecting,
    onDetectByCoordinates,
    onDetectByPostalCode,
    postalCode,
    radiusMeters,
  ]);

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

    const activeBrandNames = Array.from(
      new Set([
        ...countryCfg.popularChains.slice(0, 5),
        ...brandBestStores.map((s) => s.brand).filter(Boolean),
      ])
    ).slice(0, 5);

    const url = `/api/promos/local?postalCode=${encodeURIComponent(
      postalCode
    )}&city=${encodeURIComponent(city)}&country=${encodeURIComponent(
      countryCode
    )}&currency=${encodeURIComponent(countryCfg.currency)}&brands=${encodeURIComponent(
      activeBrandNames.join(',')
    )}`;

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
  }, [countryCode, countryCfg.currency, countryCfg.popularChains, postalCode, city, brandBestStores]);

  const fetchStoreDailyPromos = useCallback(
    async (store: StoreInfo, force = false) => {
      const storeCity = store.city || city || '';
      const cacheKey = `${countryCode}|${countryCfg.currency}|${store.brand}|${storeCity}|${postalCode}`;

      if (!force && storePromosCacheRef.current[cacheKey]) {
        const cached = storePromosCacheRef.current[cacheKey];
        setStoreDailyPromos(cached.promos);
        setStoreGroundingSources(cached.groundingSources);
        setStorePromosDateLabel(cached.dateLabel);
        setStorePromosError(cached.geminiError);
        setIsLoadingStorePromos(false);
        return;
      }

      setIsLoadingStorePromos(true);
      setStorePromosError(null);

      try {
        const params = new URLSearchParams({
          brand: store.brand || store.name,
          storeName: store.name,
          city: storeCity,
          postalCode: store.postalCode || postalCode,
          country: countryCode,
          currency: countryCfg.currency,
        });
        if (force) params.set('force', 'true');

        const res = await fetch(`/api/promos/store?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || t('map.errStorePromosLoad'));
        }

        const nextPromos: LocalPromoItem[] = Array.isArray(data.promos) ? data.promos : [];
        const nextSources: GroundingSource[] = Array.isArray(data.groundingSources)
          ? data.groundingSources
          : [];
        const nextDateLabel: string = data.dateLabel || '';
        const nextGeminiError: string | null = data.geminiError || null;

        setStoreDailyPromos(nextPromos);
        setStoreGroundingSources(nextSources);
        setStorePromosDateLabel(nextDateLabel);
        setStorePromosError(nextGeminiError);

        if (nextPromos.length > 0 && !nextGeminiError) {
          storePromosCacheRef.current[cacheKey] = {
            promos: nextPromos,
            groundingSources: nextSources,
            dateLabel: nextDateLabel,
            geminiError: null,
          };
        }
      } catch (err) {
        setStoreDailyPromos([]);
        setStoreGroundingSources([]);
        setStorePromosError(
          err instanceof Error
            ? err.message
            : t('map.errStorePromosGeneric')
        );
      } finally {
        setIsLoadingStorePromos(false);
      }
    },
    [city, countryCfg.currency, countryCode, postalCode, t]
  );

  useEffect(() => {
    if (!selectedStore) {
      setStoreDailyPromos([]);
      setStoreGroundingSources([]);
      setStorePromosError(null);
      return;
    }
    fetchStoreDailyPromos(selectedStore, false);
  }, [selectedStore, fetchStoreDailyPromos]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSelectedStore(null);
    setGpsStatus(null);
    await onDetectByPostalCode(postalInput, radiusMeters, countryCode);
  };

  const handleGpsLocate = async () => {
    setIsLocatingGps(true);
    setGpsStatus(null);
    setSelectedStore(null);

    try {
      const located = await detectUserCoordinates();
      const targetCountry =
        located.countryCode && /^[A-Z]{2}$/i.test(located.countryCode)
          ? (located.countryCode.toUpperCase() as CountryCode)
          : countryCode;

      await onDetectByCoordinates(located.lat, located.lng, radiusMeters, targetCountry, {
        postalCode: located.postalCode,
        city: located.city,
        countryCode: targetCountry,
      });

      if (located.source === 'ip') {
        const locLabel = `${located.city || ''}${located.postalCode ? ` ${located.postalCode}` : ''}`.trim();
        setGpsStatus({
          tone: 'info',
          text: locLabel
            ? t('map.gpsIpCity', { loc: locLabel })
            : t('map.gpsIpGeneric'),
        });
      } else {
        setGpsStatus({
          tone: 'success',
          text: t('map.gpsSuccess'),
        });
      }
    } catch (err) {
      setGpsStatus({
        tone: 'error',
        text:
          err instanceof Error
            ? err.message
            : t('map.gpsError'),
      });
    } finally {
      setIsLocatingGps(false);
    }
  };

  const visiblePromos =
    brandFilter === 'ALL'
      ? promos
      : promos.filter((p) => p.storeBrand === brandFilter);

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
                : postalCode || t('map.chooseZone')}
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
              className="pl-9 pr-3 py-2.5 text-xs font-bold rounded-xl border border-stone-200 bg-stone-50 text-stone-800 focus:outline-none focus:border-emerald-500 h-full max-w-[230px]"
            >
              {COUNTRY_REGIONS.map((region) => {
                const list = SUPPORTED_COUNTRIES.filter((c) => c.regionLabel === region);
                if (list.length === 0) return null;
                return (
                  <optgroup key={region} label={region}>
                    {list.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {getCountryName(c.code)} ({c.currency})
                      </option>
                    ))}
                  </optgroup>
                );
              })}
            </select>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
              <input
                type="text"
                maxLength={60}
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
                onRadiusChange(Number(e.target.value));
              }}
              aria-label={t('map.radiusAria')}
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

      {/* Interactive OpenStreetMap + Detected Stores Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Map Column */}
        <div className="lg:col-span-7 bg-white/95 rounded-3xl p-4 border border-amber-200/80 shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs px-1">
            <span className="font-extrabold text-stone-800 flex items-center gap-1.5">
              <StoreIcon className="w-4 h-4 text-emerald-600" />
              {t('map.osmTitle')}
            </span>
            <span className="text-stone-500">
              {isDetecting
                ? t('map.detecting')
                : allDetectedStores.length > 0
                ? t('map.detectedRadius', {
                    count: allDetectedStores.length,
                    km: Math.round(radiusMeters / 1000),
                  })
                : t('map.emptyHint', { km: Math.round(radiusMeters / 1000) })}
            </span>
          </div>

          <div className="relative w-full h-[380px] sm:h-[440px] rounded-2xl overflow-hidden border border-stone-200 bg-stone-100">
            <OsmInteractiveMap
              center={center}
              radiusMeters={radiusMeters}
              stores={mappableStores}
              selectedStore={selectedStore}
              city={city}
              postalCode={postalCode}
              onSelectStore={(store) => setSelectedStore(store)}
            />

            {/* Floating Selected Store Card inside Map */}
            {selectedStore && (
              <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-80 z-[500] bg-white/95 backdrop-blur-md rounded-2xl p-3.5 border border-stone-200 shadow-lg space-y-2 text-stone-900">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded border ${
                        getBrandPalette(selectedStore.brand).badge
                      }`}
                    >
                      {selectedStore.brand}
                    </span>
                    <span className="text-xs font-extrabold text-emerald-700">
                      {selectedStore.distanceVerified !== false && selectedStore.distanceKm > 0
                        ? `${selectedStore.distanceKm} km`
                        : t('map.outOfRange')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedStore(null)}
                    aria-label={t('map.closeLabel')}
                    className="text-stone-400 hover:text-stone-700 p-0.5"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <div className="font-bold text-xs leading-snug">{selectedStore.name}</div>
                  <div className="text-[11px] text-stone-600 line-clamp-1">{selectedStore.address}</div>
                  {selectedStore.openingHours && (
                    <div className="text-[10px] text-stone-500 flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span className="truncate">{selectedStore.openingHours}</span>
                    </div>
                  )}
                </div>

                <div className="pt-1.5 border-t border-stone-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      promosSectionRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition flex items-center gap-1"
                  >
                    <Tag className="w-3 h-3" />
                    <span>
                      {isLoadingStorePromos
                        ? t('map.promosLoadingShort')
                        : t('map.promosCountArrow', { count: storeDailyPromos.length })}
                    </span>
                  </button>

                  {selectedStore.googleMapsUri && (
                    <a
                      href={selectedStore.googleMapsUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline"
                    >
                      <span>{t('map.openInMaps')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Store List Column */}
        <div className="lg:col-span-5 bg-white/95 rounded-3xl p-5 border border-amber-200/80 shadow-sm space-y-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-extrabold text-sm text-stone-900">
              {t('map.detectedStores', { count: filteredStores.length })}
            </h2>
            <p className="text-[11px] text-stone-500">
              {t('map.straightLineDesc', { place: city || postalCode || t('map.yourPosition') })}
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
                          {t('map.drivePickup')}
                        </span>
                      )}
                      {store.source === 'openstreetmap' && (
                        <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                          OSM
                        </span>
                      )}
                    </div>

                    <div className="font-bold text-xs sm:text-sm text-stone-900 truncate">
                      {store.name}
                    </div>
                    <div className="text-[11px] text-stone-500 line-clamp-1">
                      {store.address}
                    </div>

                    <div className="flex items-center gap-3 pt-0.5 text-[11px] flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          isSelected ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        <Tag className="w-3 h-3" />
                        {isSelected ? t('map.dailyPromosShown') : t('map.dailyPromosView')}
                      </span>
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
                        : t('map.outOfRange')}
                    </div>
                    <div className="text-[10px] text-stone-400">{store.type}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Store-specific Daily Food Promos OR Local Promotions Radar */}
      <div
        ref={promosSectionRef}
        className="bg-white/95 backdrop-blur-sm rounded-3xl p-5 sm:p-6 border border-amber-200/80 shadow-sm space-y-4"
      >
        {selectedStore ? (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-[11px] font-black px-2.5 py-0.5 rounded-md border ${
                      getBrandPalette(selectedStore.brand).badge
                    }`}
                  >
                    {selectedStore.brand}
                  </span>
                  <h2 className="font-extrabold text-base sm:text-lg text-stone-900 flex items-center gap-1.5">
                    <Tag className="w-4 h-4 text-amber-600" />
                    <span>{t('map.dailyFoodPromosHeading', { name: selectedStore.name })}</span>
                  </h2>
                </div>
                <p className="text-xs text-stone-500 flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                    {storePromosDateLabel || t('map.todayOffers')}
                  </span>
                  {selectedStore.distanceVerified !== false && selectedStore.distanceKm > 0 && (
                    <span>• {t('map.distanceAt', { km: selectedStore.distanceKm })}</span>
                  )}
                  {selectedStore.city && <span>• {selectedStore.city}</span>}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fetchStoreDailyPromos(selectedStore, true)}
                  disabled={isLoadingStorePromos}
                  className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-bold text-xs flex items-center gap-1.5 transition disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isLoadingStorePromos ? 'animate-spin' : ''}`}
                  />
                  <span>{t('map.refresh')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStore(null)}
                  className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs transition"
                >
                  {t('map.allChains')}
                </button>
              </div>
            </div>

            {isLoadingStorePromos ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-stone-600">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                <span>
                  {t('map.searchingStorePromos', { brand: selectedStore.brand })}
                </span>
              </div>
            ) : (
              <>
                {storePromosError && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{storePromosError}</span>
                  </div>
                )}

                {storeDailyPromos.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {storeDailyPromos.map((promo) => {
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

                            <div className="flex items-center justify-between text-[10px] text-stone-400 gap-2">
                              <span className="truncate">{promo.source}</span>
                              <span className="truncate">{promo.validUntil}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-8 text-center text-xs text-stone-500">
                    {t('map.noStorePromos')}
                  </div>
                )}

                {storeGroundingSources.length > 0 && (
                  <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-bold text-stone-600">{t('map.verifiedSources')}</span>
                    {storeGroundingSources.map((src, i) => (
                      <a
                        key={`${src.url}-${i}`}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold transition"
                      >
                        <span className="max-w-[200px] truncate">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
              <div>
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-amber-600" />
                  <h2 className="font-extrabold text-base sm:text-lg text-stone-900">
                    {t('map.localPromos', { count: visiblePromos.length })} • {city}
                  </h2>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  {t('map.openPricesSub')}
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
                              {t('map.distanceStore', {
                                km: closestStore.distanceKm,
                                name: closestStore.name,
                              })}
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
          </>
        )}
      </div>
    </div>
  );
};

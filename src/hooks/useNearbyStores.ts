import { useCallback, useRef, useState } from 'react';
import { StoreBrand, StoreInfo } from '../types';
import { DEFAULT_STORES } from '../data/initialData';
import { SUPPORTED_COUNTRIES, getCountryConfig } from '../data/countries';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface DetectionResult {
  center: LatLngPoint;
  postalCode: string;
  city: string;
  countryCode: string;
  allDetectedStores: StoreInfo[];
  brandBestStores: StoreInfo[];
}

interface RawOsmStore {
  osmId: string;
  name: string;
  brandRaw: string;
  address: string;
  postalCode: string;
  city: string;
  lat: number;
  lng: number;
  openingHours?: string;
  osmUri?: string;
  directionsUri?: string;
  shopType?: string;
}

const FRANCE_TARGET_BRANDS: StoreBrand[] = [
  'Lidl',
  'E.Leclerc',
  'Aldi',
  'Carrefour',
  'Intermarché',
];

function matchStoreBrand(name: string, brandRaw: string, shopType = 'supermarket'): StoreBrand | null {
  const lower = `${brandRaw} ${name}`.toLowerCase();
  if (lower.includes('lidl')) return 'Lidl';
  if (lower.includes('hofer')) return 'HOFER (Aldi)';
  if (lower.includes('aldi')) return 'Aldi';
  if (lower.includes('leclerc')) return 'E.Leclerc';
  if (lower.includes('carrefour')) return 'Carrefour';
  if (lower.includes('intermarch') || lower.includes('intermarche')) return 'Intermarché';
  if (lower.includes('walmart')) return 'Walmart';
  if (lower.includes('target')) return 'Target';
  if (lower.includes('trader joe')) return "Trader Joe's";
  if (lower.includes('whole foods')) return 'Whole Foods';
  if (lower.includes('kroger')) return 'Kroger';
  if (lower.includes('costco')) return 'Costco';
  if (lower.includes('publix')) return 'Publix';
  if (lower.includes('safeway')) return 'Safeway';
  if (lower.includes('colruyt')) return 'Colruyt';
  if (lower.includes('delhaize')) return 'Delhaize';
  if (lower.includes('migros')) return 'Migros';
  if (lower.includes('denner')) return 'Denner';
  if (lower.includes('coop extra')) return 'Coop Extra';
  if (/\bcoop\b/.test(lower)) return 'Coop';
  if (/\brewe\b/.test(lower)) return 'REWE';
  if (lower.includes('edeka')) return 'EDEKA';
  if (lower.includes('kaufland')) return 'Kaufland';
  if (lower.includes('mercadona')) return 'Mercadona';
  if (/\bdia\b/.test(lower)) return 'Dia';
  if (lower.includes('esselunga')) return 'Esselunga';
  if (lower.includes('conad')) return 'Conad';
  if (lower.includes('tesco')) return 'Tesco';
  if (lower.includes('sainsbury')) return "Sainsbury's";
  if (/\basda\b/.test(lower)) return 'Asda';
  if (lower.includes('dunnes')) return 'Dunnes Stores';
  if (lower.includes('supervalu')) return 'SuperValu';
  if (lower.includes('albert heijn')) return 'Albert Heijn';
  if (lower.includes('jumbo')) return 'Jumbo';
  if (lower.includes('continente')) return 'Continente';
  if (lower.includes('pingo doce')) return 'Pingo Doce';
  if (lower.includes('auchan')) return 'Auchan';
  if (
    lower.includes('super u') ||
    lower.includes('hyper u') ||
    lower.includes('système u') ||
    lower.includes('systeme u') ||
    lower.includes('u express') ||
    lower.includes('utile')
  ) {
    return 'Système U';
  }
  if (lower.includes('netto')) return 'Netto';
  if (lower.includes('grand frais')) return 'Grand Frais';
  if (lower.includes('monoprix')) return 'Monoprix';
  if (lower.includes('franprix')) return 'Franprix';
  if (lower.includes('biocoop')) return 'Biocoop';
  if (lower.includes('casino')) return 'Casino';
  if (lower.includes('cora')) return 'Cora';
  if (lower.includes('match')) return 'Match';
  if (lower.includes('picard')) return 'Picard';
  if (lower.includes('cactus')) return 'Cactus';
  if (lower.includes('billa')) return 'BILLA';
  if (/\bspar\b/.test(lower)) return 'SPAR';
  if (lower.includes('biedronka')) return 'Biedronka';
  if (/\bica\b/.test(lower)) return 'ICA';
  if (lower.includes('willys')) return 'Willys';
  if (lower.includes('rema 1000') || /\brema\b/.test(lower)) return 'REMA 1000';
  if (lower.includes('kiwi')) return 'KIWI';
  if (lower.includes('meny')) return 'Meny';
  if (lower.includes('bunnpris')) return 'Bunnpris';
  if (lower.includes('joker')) return 'Joker';
  if (lower.includes('loblaws')) return 'Loblaws';
  if (lower.includes('sobeys')) return 'Sobeys';
  if (/\biga\b/.test(lower)) return 'IGA';
  if (/\bmetro\b/.test(lower)) return 'Metro';
  if (lower.includes('soriana')) return 'Soriana';
  if (lower.includes('chedraui')) return 'Chedraui';
  if (lower.includes('marjane')) return 'Marjane';
  if (lower.includes('aswak assalam')) return 'Aswak Assalam';
  if (/\bbim\b/.test(lower)) return 'BIM';
  if (lower.includes('shoprite')) return 'Shoprite';
  if (lower.includes('pick n pay')) return 'Pick n Pay';
  if (lower.includes('checkers')) return 'Checkers';
  if (lower.includes('woolworths')) return 'Woolworths';
  if (lower.includes('coles')) return 'Coles';
  if (lower.includes('aeon')) return 'AEON';
  if (lower.includes('ito-yokado')) return 'Ito-Yokado';
  if (lower.includes('pão de açúcar') || lower.includes('pao de acucar')) return 'Pão de Açúcar';
  if (lower.includes('atacadão') || lower.includes('atacadao')) return 'Atacadão';
  if (lower.includes('assaí') || lower.includes('assai')) return 'Assaí';
  if (lower.includes('éxito') || lower.includes('exito')) return 'Éxito';
  if (lower.includes('coto')) return 'Coto';
  if (lower.includes('spinneys')) return 'Spinneys';
  if (lower.includes('lulu')) return 'Lulu';
  if (lower.includes('fairprice')) return 'FairPrice';
  if (lower.includes('dmart')) return 'DMart';
  if (lower.includes('big c')) return 'Big C';
  if (lower.includes('lotus')) return "Lotus's";
  if (lower.includes('e-mart') || lower.includes('emart')) return 'E-Mart';
  if (lower.includes('konzum')) return 'Konzum';
  if (lower.includes('mercator')) return 'Mercator';
  if (lower.includes('rimi')) return 'Rimi';
  if (lower.includes('maxima')) return 'Maxima';
  if (lower.includes('sklavenitis')) return 'Sklavenitis';

  if (shopType === 'supermarket' || shopType === 'hypermarket' || shopType === 'organic') {
    const clean = (brandRaw || name).split(/[-–,|]/)[0]?.trim();
    return clean ? clean.slice(0, 26) : 'Supermarché';
  }
  return null;
}

function inferStoreType(name: string, brand: StoreBrand, shopType?: string): StoreInfo['type'] {
  const lower = name.toLowerCase();
  if (lower.includes('drive') || lower.includes('pickup')) return 'Drive';
  if (shopType === 'hypermarket' || lower.includes('hyper') || lower.includes('supercenter')) {
    return 'Hypermarché';
  }
  if (
    lower.includes('market') ||
    lower.includes('city') ||
    lower.includes('express') ||
    lower.includes('contact') ||
    shopType === 'convenience'
  ) {
    return 'Market';
  }
  if (brand === 'E.Leclerc') return 'Drive';
  return 'Supermarché';
}

function haversineKm(a: LatLngPoint, b: LatLngPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function reverseGeocodeCoordinates(
  lat: number,
  lng: number
): Promise<{ postalCode?: string; city?: string; countryCode?: string } | null> {
  try {
    const res = await fetch(
      `/api/geo/reverse?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`
    );
    if (res.ok) {
      const data = await res.json();
      if (data && (data.city || data.postalCode)) {
        return {
          postalCode: data.postalCode || undefined,
          city: data.city || undefined,
          countryCode: data.countryCode ? String(data.countryCode).toUpperCase() : undefined,
        };
      }
    }
  } catch {
    // Fallback below
  }

  // Direct Nominatim fallback
  try {
    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(
        String(lat)
      )}&lon=${encodeURIComponent(String(lng))}&format=json&addressdetails=1`
    );
    if (nomRes.ok) {
      const nom = await nomRes.json();
      const addr = nom?.address;
      if (addr) {
        return {
          postalCode: addr.postcode || undefined,
          city: addr.city || addr.town || addr.village || addr.municipality || undefined,
          countryCode: addr.country_code ? String(addr.country_code).toUpperCase() : undefined,
        };
      }
    }
  } catch {
    // Ignore fallback failure
  }

  return null;
}

async function fetchOsmNearbyDirect(
  lat: number,
  lng: number,
  radiusMeters: number
): Promise<RawOsmStore[]> {
  const km = Math.max(2, Math.min(25, radiusMeters / 1000));
  const dLat = km / 111.32;
  const dLng = km / (111.32 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const bbox = [
    (lng - dLng).toFixed(5),
    (lat - dLat).toFixed(5),
    (lng + dLng).toFixed(5),
    (lat + dLat).toFixed(5),
  ].join(',');

  try {
    const res = await fetch(
      `https://photon.komoot.io/api/?q=supermarket&lat=${encodeURIComponent(
        String(lat)
      )}&lon=${encodeURIComponent(String(lng))}&limit=20&bbox=${encodeURIComponent(
        bbox
      )}&osm_tag=shop`
    );
    if (!res.ok) return [];
    const json = (await res.json()) as { features?: any[] };
    const features = Array.isArray(json?.features) ? json.features : [];

    return features
      .map((f) => {
        const coords = f?.geometry?.coordinates;
        const props = f?.properties || {};
        const rawName = String(props.name || '').trim();
        if (!Array.isArray(coords) || coords.length < 2 || !rawName) return null;
        const elLng = Number(coords[0]);
        const elLat = Number(coords[1]);
        const streetLine = [props.housenumber, props.street].filter(Boolean).join(' ');
        const postal = String(props.postcode || '');
        const cityName = String(props.city || props.locality || '');
        const formattedAddress =
          [streetLine, [postal, cityName].filter(Boolean).join(' ')].filter(Boolean).join(', ') ||
          cityName;
        const osmType = String(props.osm_type || 'N').toUpperCase() === 'W' ? 'way' : 'node';
        const osmId = `${osmType}/${props.osm_id || `${elLat.toFixed(5)}_${elLng.toFixed(5)}`}`;
        return {
          osmId,
          name: rawName,
          brandRaw: rawName,
          address: formattedAddress,
          postalCode: postal,
          city: cityName,
          lat: elLat,
          lng: elLng,
          osmUri: `https://www.openstreetmap.org/${osmId}`,
          directionsUri: `https://www.openstreetmap.org/directions?to=${encodeURIComponent(
            `${elLat},${elLng}`
          )}`,
          shopType: String(props.osm_value || 'supermarket'),
        } as RawOsmStore;
      })
      .filter((x): x is RawOsmStore => x !== null);
  } catch {
    return [];
  }
}

export function useNearbyStores() {
  const [isDetecting, setIsDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlightKeyRef = useRef<string | null>(null);

  const mapOsmToStores = useCallback(
    (
      osmStores: RawOsmStore[],
      origin: LatLngPoint,
      fallbackPostalCode: string,
      fallbackCity: string
    ): StoreInfo[] => {
      const seenIds = new Set<string>();
      const mapped: StoreInfo[] = [];

      for (const item of osmStores) {
        if (seenIds.has(item.osmId)) continue;
        seenIds.add(item.osmId);

        const brand = matchStoreBrand(item.name, item.brandRaw, item.shopType);
        if (!brand) continue;

        const distanceMeters = haversineKm(origin, { lat: item.lat, lng: item.lng }) * 1000;
        const distanceKm = Math.max(0.1, Math.round((distanceMeters / 1000) * 10) / 10);

        mapped.push({
          id: `osm-${item.osmId.replace(/\//g, '-')}`,
          brand,
          name: item.name,
          type: inferStoreType(item.name, brand, item.shopType),
          postalCode: item.postalCode || fallbackPostalCode,
          city: item.city || fallbackCity,
          address: item.address || `${item.city || fallbackCity} (${item.postalCode || fallbackPostalCode})`,
          distanceKm,
          distanceVerified: true,
          hasDrive:
            brand === 'E.Leclerc' ||
            brand === 'Carrefour' ||
            brand === 'Intermarché' ||
            brand === 'Système U' ||
            brand === 'Auchan' ||
            brand === 'Chronodrive' ||
            brand === 'Walmart' ||
            brand === 'Target' ||
            item.name.toLowerCase().includes('drive'),
          lat: item.lat,
          lng: item.lng,
          placeId: item.osmId,
          osmUri: item.osmUri,
          googleMapsUri: item.directionsUri || `https://www.openstreetmap.org/directions?to=${item.lat}%2C${item.lng}`,
          openingHours: item.openingHours,
          source: 'openstreetmap',
        });
      }

      mapped.sort((a, b) => a.distanceKm - b.distanceKm);
      return mapped;
    },
    []
  );

  const buildBrandBestStores = useCallback(
    (
      detected: StoreInfo[],
      postalCode: string,
      city: string,
      countryCode = 'FR',
      radiusMeters = 20000
    ): StoreInfo[] => {
      const radiusKmLabel = Math.max(2, Math.round(radiusMeters / 1000));
      if (countryCode === 'FR') {
        return FRANCE_TARGET_BRANDS.map((brand) => {
          const bestMatch = detected.find((s) => s.brand === brand);
          if (bestMatch) return bestMatch;

          const baseFallback = DEFAULT_STORES.find((d) => d.brand === brand) || DEFAULT_STORES[0];
          return {
            id: `ref-fr-${brand.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
            brand,
            name: `${brand} (réf. nationale)`,
            type: baseFallback.type,
            postalCode,
            city,
            address: `Non détecté dans un rayon de ${radiusKmLabel} km`,
            distanceKm: 0,
            distanceVerified: false,
            hasDrive: baseFallback.hasDrive,
            source: 'default',
          };
        });
      }

      const uniqueByBrand: StoreInfo[] = [];
      const seenBrands = new Set<string>();
      for (const store of detected) {
        if (!seenBrands.has(store.brand)) {
          seenBrands.add(store.brand);
          uniqueByBrand.push(store);
        }
        if (uniqueByBrand.length >= 5) break;
      }

      if (uniqueByBrand.length > 0) {
        return uniqueByBrand;
      }

      const countryCfg = getCountryConfig(countryCode);
      return countryCfg.popularChains.slice(0, 5).map((chainName, idx) => ({
        id: `intl-${countryCode}-${idx}`,
        brand: chainName,
        name: `${chainName} (réf. secteur)`,
        type: 'Supermarché',
        postalCode,
        city,
        address: `Secteur ${city} (${postalCode}) — rayon ${radiusKmLabel} km`,
        distanceKm: 0,
        distanceVerified: false,
        hasDrive: idx % 2 === 0,
        source: 'default',
      }));
    },
    []
  );

  const detectByCoordinates = useCallback(
    async (
      lat: number,
      lng: number,
      radiusMeters = 20000,
      meta?: { postalCode?: string; city?: string; countryCode?: string }
    ): Promise<DetectionResult | null> => {
      const initialCountryCode = (meta?.countryCode || 'FR').toUpperCase();
      const requestKey = `coord:${initialCountryCode}:${lat.toFixed(4)}:${lng.toFixed(4)}:${radiusMeters}`;
      if (inFlightKeyRef.current === requestKey) {
        return null;
      }

      inFlightKeyRef.current = requestKey;
      setIsDetecting(true);
      setError(null);

      try {
        const needsReverseGeo = !meta?.postalCode || !meta?.city;
        const cappedRadius = Math.min(30000, Math.max(1000, radiusMeters));

        const targetCountryCfg = getCountryConfig(initialCountryCode);
        const chainParam = targetCountryCfg.popularChains.slice(0, 5).join(',');

        const [reverseGeo, backendOsmStores] = await Promise.all([
          needsReverseGeo ? reverseGeocodeCoordinates(lat, lng) : Promise.resolve(null),
          (async (): Promise<RawOsmStore[] | null> => {
            try {
              const res = await fetch(
                `/api/stores/nearby?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(
                  String(lng)
                )}&radius=${encodeURIComponent(String(cappedRadius))}&chains=${encodeURIComponent(
                  chainParam
                )}`
              );
              if (res.ok) {
                const payload = await res.json();
                if (Array.isArray(payload?.stores)) {
                  return payload.stores;
                }
              }
            } catch {
              // Fallback to direct Overpass below
            }
            return null;
          })(),
        ]);

        const reverseCountry = reverseGeo?.countryCode?.toUpperCase();
        const isSupportedReverseCountry = Boolean(
          reverseCountry && /^[A-Z]{2}$/.test(reverseCountry)
        );
        const countryCode = isSupportedReverseCountry
          ? (reverseCountry as string)
          : initialCountryCode;

        const countryCfg = getCountryConfig(countryCode);
        const fallbackPostal =
          meta?.postalCode || reverseGeo?.postalCode || countryCfg.presets[0]?.code || '75015';
        const fallbackCity =
          meta?.city || reverseGeo?.city || countryCfg.presets[0]?.label || 'Autour de vous';

        const rawOsmStores =
          backendOsmStores !== null
            ? backendOsmStores
            : await fetchOsmNearbyDirect(lat, lng, cappedRadius);

        const mappedStores = mapOsmToStores(
          rawOsmStores,
          { lat, lng },
          fallbackPostal,
          fallbackCity
        );

        const maxRadiusKm = cappedRadius / 1000 + 0.5;
        const finalStores = mappedStores.filter((s) => s.distanceKm <= maxRadiusKm);

        const resolvedPostal =
          meta?.postalCode || reverseGeo?.postalCode || finalStores[0]?.postalCode || fallbackPostal;
        const resolvedCity =
          meta?.city || reverseGeo?.city || finalStores[0]?.city || fallbackCity;

        return {
          center: { lat, lng },
          postalCode: resolvedPostal,
          city: resolvedCity,
          countryCode,
          allDetectedStores: finalStores,
          brandBestStores: buildBrandBestStores(
            finalStores,
            resolvedPostal,
            resolvedCity,
            countryCode,
            cappedRadius
          ),
        };
      } catch {
        setError('Impossible de détecter les supermarchés OpenStreetMap pour le moment.');
        return null;
      } finally {
        inFlightKeyRef.current = null;
        setIsDetecting(false);
      }
    },
    [mapOsmToStores, buildBrandBestStores]
  );

  const detectByPostalCode = useCallback(
    async (
      postalCodeInput: string,
      radiusMeters = 20000,
      countryCodeInput = 'FR'
    ): Promise<DetectionResult | null> => {
      const cleaned = postalCodeInput.trim();
      const countryCode = countryCodeInput.toUpperCase();
      if (!cleaned || cleaned.length < 2 || cleaned.length > 60) {
        setError('Veuillez saisir un code postal ou un nom de ville valide.');
        return null;
      }

      const requestKey = `postal:${countryCode}:${cleaned}:${radiusMeters}`;
      if (inFlightKeyRef.current === requestKey) {
        return null;
      }

      setIsDetecting(true);
      setError(null);

      try {
        let geoData: {
          postalCode: string;
          city: string;
          countryCode?: string;
          lat: number;
          lng: number;
        } | null = null;
        let serverErrorMsg: string | null = null;

        try {
          const geoRes = await fetch(
            `/api/geo/postal?codePostal=${encodeURIComponent(cleaned)}&country=${encodeURIComponent(
              countryCode
            )}`
          );
          if (geoRes.ok) {
            geoData = await geoRes.json();
          } else {
            const errPayload = await geoRes.json().catch(() => ({}));
            if (errPayload?.error) {
              serverErrorMsg = errPayload.error;
            }
          }
        } catch {
          // Will try client-side fallbacks below
        }

        // Client fallback 1: Direct official French geo API (CORS-enabled)
        if (!geoData && countryCode === 'FR' && /^\d{5}$/.test(cleaned)) {
          try {
            const frRes = await fetch(
              `https://geo.api.gouv.fr/communes?codePostal=${encodeURIComponent(
                cleaned
              )}&fields=nom,code,centre,population&format=json&geometry=centre`
            );
            if (frRes.ok) {
              const communes = (await frRes.json()) as Array<{
                nom?: string;
                population?: number;
                centre?: { coordinates?: [number, number] };
              }>;
              const sorted = Array.isArray(communes)
                ? [...communes].sort((a, b) => (b.population || 0) - (a.population || 0))
                : [];
              const coords = sorted[0]?.centre?.coordinates;
              if (coords && coords.length >= 2) {
                geoData = {
                  postalCode: cleaned,
                  city: sorted[0]?.nom || cleaned,
                  countryCode: 'FR',
                  lng: coords[0],
                  lat: coords[1],
                };
              }
            }
          } catch {
            // Try Nominatim below
          }
        }

        // Client fallback 2: Direct OpenStreetMap Nominatim lookup (postal code or city name)
        if (!geoData) {
          const looksLikePostal = /^[\dA-Za-z\s-]{2,12}$/.test(cleaned) && /\d/.test(cleaned);
          const attemptUrls = looksLikePostal
            ? [
                `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(
                  cleaned
                )}&countrycodes=${encodeURIComponent(countryCode.toLowerCase())}&format=json&limit=1`,
                `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
                  cleaned
                )}&countrycodes=${encodeURIComponent(countryCode.toLowerCase())}&format=json&limit=1`,
              ]
            : [
                `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
                  cleaned
                )}&countrycodes=${encodeURIComponent(countryCode.toLowerCase())}&format=json&limit=1`,
              ];

          for (const url of attemptUrls) {
            try {
              const nomRes = await fetch(url);
              if (nomRes.ok) {
                const nomData = await nomRes.json();
                const first = Array.isArray(nomData) ? nomData[0] : null;
                if (first?.lat && first?.lon) {
                  geoData = {
                    postalCode: looksLikePostal ? cleaned.toUpperCase() : '',
                    city: (first.display_name || cleaned).split(',')[0]?.trim() || cleaned,
                    countryCode,
                    lat: parseFloat(first.lat),
                    lng: parseFloat(first.lon),
                  };
                  break;
                }
              }
            } catch {
              // Try next fallback URL
            }
          }
        }

        if (!geoData) {
          setError(serverErrorMsg || `Code postal ${cleaned} introuvable.`);
          setIsDetecting(false);
          return null;
        }

        const resolvedCountry = geoData.countryCode || countryCode;

        return await detectByCoordinates(geoData.lat, geoData.lng, radiusMeters, {
          postalCode: geoData.postalCode,
          city: geoData.city,
          countryCode: resolvedCountry,
        });
      } catch {
        setError('Erreur réseau lors de la recherche géographique par code postal.');
        setIsDetecting(false);
        return null;
      }
    },
    [detectByCoordinates]
  );

  return {
    isDetecting,
    error,
    clearError: () => setError(null),
    placesReady: true,
    detectByCoordinates,
    detectByPostalCode,
  };
}

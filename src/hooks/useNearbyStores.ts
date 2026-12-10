import { useCallback, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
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

const FRANCE_TARGET_BRANDS: StoreBrand[] = [
  'Lidl',
  'E.Leclerc',
  'Aldi',
  'Carrefour',
  'Intermarché',
];

function matchStoreBrand(name: string, countryCode: string): StoreBrand | null {
  const lower = name.toLowerCase();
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
  if (lower.includes('coop')) return 'Coop';
  if (lower.includes('rewe')) return 'REWE';
  if (lower.includes('edeka')) return 'EDEKA';
  if (lower.includes('kaufland')) return 'Kaufland';
  if (lower.includes('mercadona')) return 'Mercadona';
  if (/\bdia\b/.test(lower)) return 'Dia';
  if (lower.includes('esselunga')) return 'Esselunga';
  if (lower.includes('conad')) return 'Conad';
  if (lower.includes('tesco')) return 'Tesco';
  if (lower.includes('sainsbury')) return "Sainsbury's";
  if (lower.includes('asda')) return 'Asda';
  if (lower.includes('dunnes')) return 'Dunnes Stores';
  if (lower.includes('supervalu')) return 'SuperValu';
  if (lower.includes('albert heijn')) return 'Albert Heijn';
  if (lower.includes('jumbo')) return 'Jumbo';
  if (lower.includes('continente')) return 'Continente';
  if (lower.includes('pingo doce')) return 'Pingo Doce';
  if (lower.includes('auchan')) return 'Auchan';
  if (lower.includes('super u') || lower.includes('hyper u') || lower.includes('système u') || lower.includes('systeme u') || lower.includes('u express')) return 'Système U';
  if (lower.includes('netto')) return 'Netto';
  if (lower.includes('grand frais')) return 'Grand Frais';
  if (lower.includes('monoprix')) return 'Monoprix';
  if (lower.includes('biocoop')) return 'Biocoop';
  if (lower.includes('casino')) return 'Casino';
  if (lower.includes('cactus')) return 'Cactus';
  if (lower.includes('billa')) return 'BILLA';
  if (lower.includes('spar')) return 'SPAR';
  if (lower.includes('biedronka')) return 'Biedronka';
  if (/\bica\b/.test(lower)) return 'ICA';
  if (lower.includes('willys')) return 'Willys';
  if (lower.includes('rema 1000') || /\brema\b/.test(lower)) return 'REMA 1000';
  if (lower.includes('kiwi')) return 'KIWI';
  if (lower.includes('meny')) return 'Meny';
  if (lower.includes('bunnpris')) return 'Bunnpris';
  if (lower.includes('joker')) return 'Joker';

  if (countryCode !== 'FR') {
    const clean = name.split(/[-–,|]/)[0]?.trim();
    return clean ? clean.slice(0, 26) : 'Supermarket';
  }
  return null;
}

function inferStoreType(name: string, brand: StoreBrand): StoreInfo['type'] {
  const lower = name.toLowerCase();
  if (lower.includes('drive') || lower.includes('pickup')) return 'Drive';
  if (lower.includes('hyper') || lower.includes('supercenter')) return 'Hypermarché';
  if (lower.includes('market') || lower.includes('city') || lower.includes('express')) return 'Market';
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

function isQuotaError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
      ? err
      : JSON.stringify(err || '');
  const upper = msg.toUpperCase();
  return (
    upper.includes('429') ||
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('OVER_QUERY_LIMIT') ||
    upper.includes('OVERQUOTAMAPERROR') ||
    upper.includes('QUOTA')
  );
}

function extractPostalFromAddress(address: string, fallback: string): string {
  const ukMatch = address.match(/\b([A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})\b/i);
  if (ukMatch) return ukMatch[1].toUpperCase();
  const ptMatch = address.match(/\b(\d{4}-\d{3})\b/);
  if (ptMatch) return ptMatch[1];
  const match5 = address.match(/\b(\d{5})\b/);
  if (match5) return match5[1];
  const match4 = address.match(/\b(\d{4})\b/);
  if (match4) return match4[1];
  return fallback;
}

function extractCityFromAddress(address: string, fallback: string): string {
  const match = address.match(/\b\d{4,5}\s+([^,]+)/);
  return match && match[1] ? match[1].trim() : fallback;
}

async function reverseGeocodeCoordinates(
  lat: number,
  lng: number
): Promise<{ postalCode?: string; city?: string; countryCode?: string } | null> {
  // 1. Server-side reverse geocoder (api-adresse.data.gouv.fr + Nominatim fallback)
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
    // Try direct browser CORS fallback below
  }

  // 2. Direct browser CORS reverse geocode for France (BAN)
  try {
    const banRes = await fetch(
      `https://api-adresse.data.gouv.fr/reverse/?lon=${encodeURIComponent(String(lng))}&lat=${encodeURIComponent(String(lat))}`
    );
    if (banRes.ok) {
      const banData = await banRes.json();
      const props = banData?.features?.[0]?.properties;
      if (props && (props.city || props.postcode)) {
        return {
          postalCode: props.postcode || undefined,
          city: props.city || props.label || undefined,
          countryCode: 'FR',
        };
      }
    }
  } catch {
    // Ignore fallback failure
  }

  return null;
}

export function useNearbyStores() {
  const placesLib = useMapsLibrary('places');
  const geometryLib = useMapsLibrary('geometry');
  const geocodingLib = useMapsLibrary('geocoding');
  const placesLibRef = useRef(placesLib);
  placesLibRef.current = placesLib;
  const geocodingLibRef = useRef(geocodingLib);
  geocodingLibRef.current = geocodingLib;

  const [isDetecting, setIsDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlightKeyRef = useRef<string | null>(null);

  const mapPlacesToStores = useCallback(
    (
      places: google.maps.places.Place[],
      origin: LatLngPoint,
      fallbackPostalCode: string,
      fallbackCity: string,
      countryCode: string
    ): StoreInfo[] => {
      const seenPlaceIds: Record<string, boolean> = {};
      const mapped: StoreInfo[] = [];

      for (const place of places) {
        const displayName = place.displayName || '';
        const brand = matchStoreBrand(displayName, countryCode);
        if (!brand) continue;

        const pid = place.id || `${brand}-${displayName}`;
        if (seenPlaceIds[pid]) continue;
        seenPlaceIds[pid] = true;

        const loc = place.location;
        if (!loc) continue;
        const storeLat = loc.lat();
        const storeLng = loc.lng();

        let distanceMeters = haversineKm(origin, { lat: storeLat, lng: storeLng }) * 1000;
        if (geometryLib?.spherical && typeof google !== 'undefined' && google.maps?.LatLng) {
          try {
            distanceMeters = geometryLib.spherical.computeDistanceBetween(
              new google.maps.LatLng(origin.lat, origin.lng),
              loc
            );
          } catch {
            // Keep Haversine distance
          }
        }

        const distanceKm = Math.max(0.1, Math.round((distanceMeters / 1000) * 10) / 10);
        const rawAddr = place.shortFormattedAddress || place.formattedAddress || fallbackCity;

        mapped.push({
          id: `gplace-${pid}`,
          brand,
          name: displayName || `${brand}`,
          type: inferStoreType(displayName, brand),
          postalCode: extractPostalFromAddress(place.formattedAddress || rawAddr, fallbackPostalCode),
          city: extractCityFromAddress(place.formattedAddress || rawAddr, fallbackCity),
          address: rawAddr,
          distanceKm,
          distanceVerified: true,
          hasDrive:
            brand === 'E.Leclerc' ||
            brand === 'Carrefour' ||
            brand === 'Intermarché' ||
            brand === 'Walmart' ||
            brand === 'Target' ||
            displayName.toLowerCase().includes('drive'),
          lat: storeLat,
          lng: storeLng,
          placeId: place.id || undefined,
          googleMapsUri: place.googleMapsURI || undefined,
          rating: typeof place.rating === 'number' ? place.rating : undefined,
          userRatingCount:
            typeof place.userRatingCount === 'number' ? place.userRatingCount : undefined,
          source: 'google_places',
        });
      }

      mapped.sort((a, b) => a.distanceKm - b.distanceKm);
      return mapped;
    },
    [geometryLib]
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

      // International (Europe + US): keep unique detected local brands first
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

      // Clean local fallback chains when Places API is unavailable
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
        const [reverseGeo, activePlacesLib] = await Promise.all([
          needsReverseGeo ? reverseGeocodeCoordinates(lat, lng) : Promise.resolve(null),
          (async () => {
            let lib = placesLibRef.current;
            if (!lib && import.meta.env.VITE_GOOGLE_MAPS_API_KEY) {
              for (let attempt = 0; attempt < 10; attempt += 1) {
                await new Promise((r) => setTimeout(r, 250));
                if (placesLibRef.current) {
                  lib = placesLibRef.current;
                  break;
                }
              }
            }
            return lib;
          })(),
        ]);

        const reverseCountry = reverseGeo?.countryCode?.toUpperCase();
        const isSupportedReverseCountry = Boolean(
          reverseCountry && SUPPORTED_COUNTRIES.some((c) => c.code === reverseCountry)
        );
        const countryCode = isSupportedReverseCountry
          ? (reverseCountry as string)
          : initialCountryCode;

        const countryCfg = getCountryConfig(countryCode);
        const fallbackPostal =
          meta?.postalCode || reverseGeo?.postalCode || countryCfg.presets[0]?.code || '75015';
        const fallbackCity =
          meta?.city || reverseGeo?.city || countryCfg.presets[0]?.label || 'Autour de vous';

        if (!activePlacesLib) {
          return {
            center: { lat, lng },
            postalCode: fallbackPostal,
            city: fallbackCity,
            countryCode,
            allDetectedStores: [],
            brandBestStores: buildBrandBestStores(
              [],
              fallbackPostal,
              fallbackCity,
              countryCode,
              radiusMeters
            ),
          };
        }

        const fields = [
          'id',
          'displayName',
          'formattedAddress',
          'shortFormattedAddress',
          'location',
          'googleMapsURI',
          'rating',
          'userRatingCount',
          'types',
          'primaryType',
        ];

        const cappedRadius = Math.min(50000, Math.max(1000, radiusMeters));

        // 1. Primary supermarket search (avoids tiny convenience stores filling the 20-slot cap)
        const nearbyRes = await activePlacesLib.Place.searchNearby({
          fields,
          locationRestriction: {
            center: { lat, lng },
            radius: cappedRadius,
          },
          includedTypes: ['supermarket'],
          maxResultCount: 20,
          rankPreference: activePlacesLib.SearchNearbyRankPreference.DISTANCE,
          language: countryCfg.language || 'fr',
          region: countryCode,
          internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
        });

        let collectedPlaces = [...(nearbyRes.places || [])];
        let mappedStores = mapPlacesToStores(
          collectedPlaces,
          { lat, lng },
          fallbackPostal,
          fallbackCity,
          countryCode
        );

        // 2. If few supermarkets found nearby (e.g. rural towns), also check grocery stores
        if (mappedStores.length < 5) {
          try {
            const groceryRes = await activePlacesLib.Place.searchNearby({
              fields,
              locationRestriction: {
                center: { lat, lng },
                radius: cappedRadius,
              },
              includedTypes: ['grocery_store'],
              maxResultCount: 15,
              rankPreference: activePlacesLib.SearchNearbyRankPreference.DISTANCE,
              language: countryCfg.language || 'fr',
              region: countryCode,
              internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
            });
            collectedPlaces = [...collectedPlaces, ...(groceryRes.places || [])];
            mappedStores = mapPlacesToStores(
              collectedPlaces,
              { lat, lng },
              fallbackPostal,
              fallbackCity,
              countryCode
            );
          } catch (gErr) {
            if (isQuotaError(gErr)) {
              window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            }
          }
        }

        // 3. Targeted search per missing major chain inside the radius so regional hypermarkets are never missed
        const targetBrands =
          countryCode === 'FR' ? FRANCE_TARGET_BRANDS : countryCfg.popularChains.slice(0, 4);
        const foundBrandsSet = new Set(mappedStores.map((s) => s.brand));
        const missingBrands = targetBrands.filter((b) => !foundBrandsSet.has(b)).slice(0, 4);

        if (missingBrands.length > 0 && cappedRadius >= 5000) {
          try {
            const textResults = await Promise.all(
              missingBrands.map((brand) =>
                activePlacesLib.Place.searchByText({
                  fields,
                  textQuery: `${brand} ${fallbackCity}`,
                  includedType: 'supermarket',
                  locationBias: {
                    center: { lat, lng },
                    radius: cappedRadius,
                  },
                  maxResultCount: 5,
                  language: countryCfg.language || 'fr',
                  region: countryCode,
                  internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
                }).catch((textErr) => {
                  if (isQuotaError(textErr)) {
                    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
                  }
                  return { places: [] };
                })
              )
            );

            for (const tr of textResults) {
              if (tr?.places?.length) {
                collectedPlaces.push(...tr.places);
              }
            }
            mappedStores = mapPlacesToStores(
              collectedPlaces,
              { lat, lng },
              fallbackPostal,
              fallbackCity,
              countryCode
            );
          } catch (textErr) {
            if (isQuotaError(textErr)) {
              window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            }
          }
        }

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
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setError(
            'Quota journalier de recherche Google Maps atteint. Les prix comparatifs restent disponibles.'
          );
        } else {
          setError('Impossible de détecter les supermarchés à proximité pour le moment.');
        }
        return null;
      } finally {
        inFlightKeyRef.current = null;
        setIsDetecting(false);
      }
    },
    [mapPlacesToStores, buildBrandBestStores]
  );

  const detectByPostalCode = useCallback(
    async (
      postalCodeInput: string,
      radiusMeters = 20000,
      countryCodeInput = 'FR'
    ): Promise<DetectionResult | null> => {
      const cleaned = postalCodeInput.trim();
      const countryCode = countryCodeInput.toUpperCase();
      if (!cleaned || !/^[A-Za-z0-9\s-]{2,12}$/.test(cleaned)) {
        setError('Veuillez saisir un code postal ou ZIP valide.');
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
            // Try Google Geocoder below
          }
        }

        // Client fallback 2: Google Maps Geocoder
        if (!geoData && geocodingLibRef.current?.Geocoder) {
          try {
            const geocoder = new geocodingLibRef.current.Geocoder();
            const gResult = await geocoder.geocode({
              componentRestrictions: {
                country: countryCode,
                postalCode: cleaned,
              },
            });
            const first = gResult.results?.[0];
            if (first?.geometry?.location) {
              const locality = first.address_components?.find(
                (c) =>
                  c.types.includes('locality') ||
                  c.types.includes('postal_town') ||
                  c.types.includes('administrative_area_level_2')
              );
              geoData = {
                postalCode: cleaned.toUpperCase(),
                city: locality?.long_name || first.formatted_address?.split(',')[0] || cleaned,
                countryCode,
                lat: first.geometry.location.lat(),
                lng: first.geometry.location.lng(),
              };
            }
          } catch {
            // Fall through to error message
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
    placesReady: !!placesLib,
    detectByCoordinates,
    detectByPostalCode,
  };
}

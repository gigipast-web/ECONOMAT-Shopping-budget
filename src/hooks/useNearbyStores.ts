import { useCallback, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { StoreBrand, StoreInfo } from '../types';
import { DEFAULT_STORES } from '../data/initialData';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface DetectionResult {
  center: LatLngPoint;
  postalCode: string;
  city: string;
  allDetectedStores: StoreInfo[];
  brandBestStores: StoreInfo[];
}

const TARGET_BRANDS: StoreBrand[] = [
  'Lidl',
  'E.Leclerc',
  'Aldi',
  'Carrefour',
  'Intermarché',
];

function matchStoreBrand(name: string): StoreBrand | null {
  const lower = name.toLowerCase();
  if (lower.includes('lidl')) return 'Lidl';
  if (lower.includes('aldi')) return 'Aldi';
  if (lower.includes('leclerc')) return 'E.Leclerc';
  if (lower.includes('carrefour')) return 'Carrefour';
  if (lower.includes('intermarch') || lower.includes('intermarche')) return 'Intermarché';
  return null;
}

function inferStoreType(name: string, brand: StoreBrand): StoreInfo['type'] {
  const lower = name.toLowerCase();
  if (lower.includes('drive')) return 'Drive';
  if (lower.includes('hyper')) return 'Hypermarché';
  if (lower.includes('market') || lower.includes('city') || lower.includes('contact')) return 'Market';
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
  const match = address.match(/\b(\d{5})\b/);
  return match ? match[1] : fallback;
}

function extractCityFromAddress(address: string, fallback: string): string {
  const match = address.match(/\b\d{5}\s+([^,]+)/);
  return match && match[1] ? match[1].trim() : fallback;
}

export function useNearbyStores() {
  const placesLib = useMapsLibrary('places');
  const geometryLib = useMapsLibrary('geometry');

  const [isDetecting, setIsDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlightKeyRef = useRef<string | null>(null);

  const mapPlacesToStores = useCallback(
    (
      places: google.maps.places.Place[],
      origin: LatLngPoint,
      fallbackPostalCode: string,
      fallbackCity: string
    ): StoreInfo[] => {
      const seenPlaceIds: Record<string, boolean> = {};
      const mapped: StoreInfo[] = [];

      for (const place of places) {
        const displayName = place.displayName || '';
        const brand = matchStoreBrand(displayName);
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
          name: displayName || `${brand} Drive`,
          type: inferStoreType(displayName, brand),
          postalCode: extractPostalFromAddress(place.formattedAddress || rawAddr, fallbackPostalCode),
          city: extractCityFromAddress(place.formattedAddress || rawAddr, fallbackCity),
          address: rawAddr,
          distanceKm,
          hasDrive:
            brand === 'E.Leclerc' ||
            brand === 'Carrefour' ||
            brand === 'Intermarché' ||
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
      city: string
    ): StoreInfo[] => {
      return TARGET_BRANDS.map((brand) => {
        const bestMatch = detected.find((s) => s.brand === brand);
        if (bestMatch) return bestMatch;

        const baseFallback = DEFAULT_STORES.find((d) => d.brand === brand) || DEFAULT_STORES[0];
        return {
          ...baseFallback,
          postalCode,
          city,
          address: `${baseFallback.address} — secteur ${city}`,
          source: 'default',
        };
      });
    },
    []
  );

  const detectByCoordinates = useCallback(
    async (
      lat: number,
      lng: number,
      radiusMeters = 5000,
      meta?: { postalCode?: string; city?: string }
    ): Promise<DetectionResult | null> => {
      const requestKey = `coord:${lat.toFixed(4)}:${lng.toFixed(4)}:${radiusMeters}`;
      if (inFlightKeyRef.current === requestKey) {
        return null;
      }

      if (!placesLib) {
        setError(
          'Service Google Places en cours de chargement ou clé API absente. Réessayez dans un instant.'
        );
        return null;
      }

      inFlightKeyRef.current = requestKey;
      setIsDetecting(true);
      setError(null);

      const fallbackPostal = meta?.postalCode || '75015';
      const fallbackCity = meta?.city || 'Autour de vous';

      try {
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

        const nearbyRes = await placesLib.Place.searchNearby({
          fields,
          locationRestriction: {
            center: { lat, lng },
            radius: radiusMeters,
          },
          includedTypes: ['supermarket', 'grocery_store'],
          maxResultCount: 20,
          rankPreference: placesLib.SearchNearbyRankPreference.DISTANCE,
          language: 'fr',
          region: 'FR',
          internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
        });

        let collectedPlaces = [...(nearbyRes.places || [])];
        let mappedStores = mapPlacesToStores(
          collectedPlaces,
          { lat, lng },
          fallbackPostal,
          fallbackCity
        );

        const matchedBrandsCount = new Set(mappedStores.map((s) => s.brand)).size;
        if (matchedBrandsCount < 3) {
          try {
            const textRes = await placesLib.Place.searchByText({
              fields,
              textQuery: `Lidl Aldi Leclerc Carrefour Intermarché ${fallbackCity}`,
              includedType: 'supermarket',
              locationBias: {
                center: { lat, lng },
                radius: Math.min(50000, Math.max(radiusMeters, 8000)),
              },
              maxResultCount: 15,
              language: 'fr',
              region: 'FR',
              internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
            });
            collectedPlaces = [...collectedPlaces, ...(textRes.places || [])];
            mappedStores = mapPlacesToStores(
              collectedPlaces,
              { lat, lng },
              fallbackPostal,
              fallbackCity
            );
          } catch (textErr) {
            if (isQuotaError(textErr)) {
              window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            }
          }
        }

        const resolvedPostal = mappedStores[0]?.postalCode || fallbackPostal;
        const resolvedCity = meta?.city || mappedStores[0]?.city || fallbackCity;

        return {
          center: { lat, lng },
          postalCode: resolvedPostal,
          city: resolvedCity,
          allDetectedStores: mappedStores,
          brandBestStores: buildBrandBestStores(mappedStores, resolvedPostal, resolvedCity),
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
    [placesLib, mapPlacesToStores, buildBrandBestStores]
  );

  const detectByPostalCode = useCallback(
    async (postalCodeInput: string, radiusMeters = 5000): Promise<DetectionResult | null> => {
      const cleaned = postalCodeInput.trim();
      if (!/^\d{5}$/.test(cleaned)) {
        setError('Veuillez saisir un code postal français valide à 5 chiffres (ex : 75015, 69002).');
        return null;
      }

      const requestKey = `postal:${cleaned}:${radiusMeters}`;
      if (inFlightKeyRef.current === requestKey) {
        return null;
      }

      setIsDetecting(true);
      setError(null);

      try {
        const geoRes = await fetch(`/api/geo/postal?codePostal=${encodeURIComponent(cleaned)}`);
        if (!geoRes.ok) {
          const errPayload = await geoRes.json().catch(() => ({}));
          setError(errPayload.error || `Code postal ${cleaned} introuvable.`);
          setIsDetecting(false);
          return null;
        }

        const geoData = (await geoRes.json()) as {
          postalCode: string;
          city: string;
          lat: number;
          lng: number;
        };

        if (!placesLib) {
          const fallbackBrands = buildBrandBestStores([], geoData.postalCode, geoData.city);
          setIsDetecting(false);
          return {
            center: { lat: geoData.lat, lng: geoData.lng },
            postalCode: geoData.postalCode,
            city: geoData.city,
            allDetectedStores: [],
            brandBestStores: fallbackBrands,
          };
        }

        return await detectByCoordinates(geoData.lat, geoData.lng, radiusMeters, {
          postalCode: geoData.postalCode,
          city: geoData.city,
        });
      } catch {
        setError('Erreur réseau lors de la recherche géographique par code postal.');
        setIsDetecting(false);
        return null;
      }
    },
    [placesLib, detectByCoordinates, buildBrandBestStores]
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

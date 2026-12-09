export interface LocatedCoordinates {
  lat: number;
  lng: number;
  source: 'gps' | 'ip';
  postalCode?: string;
  city?: string;
  countryCode?: string;
}

function getBrowserPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('GEOLOCATION_UNSUPPORTED'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

async function fetchIpFallback(): Promise<LocatedCoordinates | null> {
  // 1. Direct browser CORS IP lookup first (sees the user's real browser IP even behind preview proxies)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('https://ipwho.is/', { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (data.success !== false && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        return {
          lat: data.latitude,
          lng: data.longitude,
          source: 'ip',
          postalCode: data.postal || undefined,
          city: data.city || undefined,
          countryCode: data.country_code ? String(data.country_code).toUpperCase() : undefined,
        };
      }
    }
  } catch {
    // Fall back to server-side IP lookup (e.g., if blocked by an ad-blocker)
  }

  // 2. Server-side IP geolocation endpoint (uses X-Forwarded-For client IP)
  try {
    const res = await fetch('/api/geo/ip');
    if (res.ok) {
      const data = await res.json();
      if (typeof data.lat === 'number' && typeof data.lng === 'number') {
        return {
          lat: data.lat,
          lng: data.lng,
          source: 'ip',
          postalCode: data.postalCode || undefined,
          city: data.city || undefined,
          countryCode: data.countryCode || undefined,
        };
      }
    }
  } catch {
    // Ignore
  }

  return null;
}

/**
 * Multi-stage geolocation:
 * 1. High-accuracy browser GPS (fast 5s timeout)
 * 2. Coarse/Wi-Fi browser location (enableHighAccuracy: false, 6s timeout)
 * 3. Approximate IP geolocation fallback (works even when GPS is blocked in iframes/desktops)
 */
export async function detectUserCoordinates(): Promise<LocatedCoordinates> {
  let gpsDenied = false;

  if (typeof navigator !== 'undefined' && navigator.geolocation) {
    // Stage 1: High-accuracy GPS
    try {
      const pos = await getBrowserPosition({
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 120000,
      });
      return {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        source: 'gps',
      };
    } catch (err: any) {
      if (err && typeof err.code === 'number' && err.code === 1) {
        gpsDenied = true;
      } else {
        // Stage 2: Coarse Wi-Fi / OS network location (often succeeds on laptops/desktops)
        try {
          const coarsePos = await getBrowserPosition({
            enableHighAccuracy: false,
            timeout: 6000,
            maximumAge: 300000,
          });
          return {
            lat: coarsePos.coords.latitude,
            lng: coarsePos.coords.longitude,
            source: 'gps',
          };
        } catch (coarseErr: any) {
          if (coarseErr && typeof coarseErr.code === 'number' && coarseErr.code === 1) {
            gpsDenied = true;
          }
        }
      }
    }
  }

  // Stage 3: IP geolocation fallback (works inside restricted iframes or devices without GPS)
  const ipCoords = await fetchIpFallback();
  if (ipCoords) {
    return ipCoords;
  }

  if (gpsDenied) {
    throw new Error('Autorisation GPS refusée. Saisissez votre code postal / ZIP ci-dessous.');
  }
  throw new Error('Position GPS indisponible. Saisissez votre code postal / ZIP ci-dessous.');
}

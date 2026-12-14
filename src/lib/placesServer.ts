/**
 * Helper server-only untuk pencarian alamat kos:
 * - Sumber utama: Google Places API (New) — Autocomplete & Place Details
 * - Sumber cadangan otomatis: Photon OpenStreetMap (gratis, tanpa API key)
 *
 * File ini TIDAK BOLEH diimpor di komponen klien.
 */

export const PADANG_CENTER = {
  latitude: -0.9471,
  longitude: 100.4172,
} as const;

export const PADANG_RADIUS_METERS = 30000;

export interface PlaceSuggestionItem {
  id: string;
  name: string;
  address: string;
  needsDetails: boolean;
  latitude?: number;
  longitude?: number;
}

export interface PlaceDetailsResult {
  id: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
  googleMapsUrl: string;
}

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error("placesServer hanya boleh dijalankan di sisi server.");
  }
}

export function buildGoogleMapsCoordUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

// =============================================================================
// Rate limiter in-memory sederhana per pengguna (sliding window)
// =============================================================================
interface RateLimitBucket {
  minuteHits: number[];
  hourHits: number[];
}

const rateLimitStore = new Map<string, RateLimitBucket>();

const RATE_LIMITS = {
  autocomplete: { perMinute: 30, perHour: 200 },
  details: { perMinute: 20, perHour: 100 },
} as const;

export function checkPlacesRateLimit(
  userId: string,
  kind: keyof typeof RATE_LIMITS
): { allowed: boolean; retryAfterSec?: number } {
  assertServerOnly();
  const now = Date.now();
  const oneMinuteAgo = now - 60_000;
  const oneHourAgo = now - 3_600_000;

  const key = `${kind}:${userId}`;
  const bucket = rateLimitStore.get(key) ?? { minuteHits: [], hourHits: [] };

  bucket.minuteHits = bucket.minuteHits.filter((t) => t > oneMinuteAgo);
  bucket.hourHits = bucket.hourHits.filter((t) => t > oneHourAgo);

  const limits = RATE_LIMITS[kind];
  if (bucket.minuteHits.length >= limits.perMinute) {
    const oldest = bucket.minuteHits[0] ?? now;
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((oldest + 60_000 - now) / 1000)),
    };
  }

  if (bucket.hourHits.length >= limits.perHour) {
    const oldest = bucket.hourHits[0] ?? now;
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((oldest + 3_600_000 - now) / 1000)),
    };
  }

  bucket.minuteHits.push(now);
  bucket.hourHits.push(now);
  rateLimitStore.set(key, bucket);

  // Bersihkan entri lama bila map terlalu besar
  if (rateLimitStore.size > 1000) {
    for (const [k, v] of rateLimitStore.entries()) {
      if (v.hourHits.length === 0 || v.hourHits[v.hourHits.length - 1] <= oneHourAgo) {
        rateLimitStore.delete(k);
      }
    }
  }

  return { allowed: true };
}

function getGooglePlacesApiKey(): string | null {
  assertServerOnly();
  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  return key || null;
}

// =============================================================================
// 1. Google Places API (New) — Autocomplete
// =============================================================================
interface GoogleAutocompleteSuggestion {
  placePrediction?: {
    placeId?: string;
    text?: { text?: string };
    structuredFormat?: {
      mainText?: { text?: string };
      secondaryText?: { text?: string };
    };
  };
}

export async function fetchGooglePlacesAutocomplete(
  input: string,
  sessionToken?: string
): Promise<{ ok: boolean; suggestions: PlaceSuggestionItem[] }> {
  assertServerOnly();
  const apiKey = getGooglePlacesApiKey();
  if (!apiKey) {
    return { ok: false, suggestions: [] };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const body: Record<string, unknown> = {
      input,
      includedRegionCodes: ["ID"],
      languageCode: "id",
      locationBias: {
        circle: {
          center: {
            latitude: PADANG_CENTER.latitude,
            longitude: PADANG_CENTER.longitude,
          },
          radius: PADANG_RADIUS_METERS,
        },
      },
    };

    if (sessionToken && sessionToken.trim()) {
      body.sessionToken = sessionToken.trim();
    }

    const res = await fetch(
      "https://places.googleapis.com/v1/places:autocomplete",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat.mainText.text,suggestions.placePrediction.structuredFormat.secondaryText.text",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return { ok: false, suggestions: [] };
    }

    const data = (await res.json()) as {
      suggestions?: GoogleAutocompleteSuggestion[];
    };

    const raw = Array.isArray(data.suggestions) ? data.suggestions : [];
    const items: PlaceSuggestionItem[] = [];

    for (const entry of raw) {
      const pred = entry.placePrediction;
      if (!pred?.placeId) continue;

      const mainText = pred.structuredFormat?.mainText?.text?.trim();
      const secondaryText = pred.structuredFormat?.secondaryText?.text?.trim();
      const fullText = pred.text?.text?.trim();

      const name = mainText || fullText || "";
      const address = secondaryText || fullText || name;

      if (!name) continue;

      items.push({
        id: pred.placeId,
        name,
        address,
        needsDetails: true,
      });
    }

    return { ok: true, suggestions: items.slice(0, 6) };
  } catch {
    return { ok: false, suggestions: [] };
  } finally {
    clearTimeout(timeout);
  }
}

// =============================================================================
// 2. Google Places API (New) — Place Details (minimal field mask)
// =============================================================================
export async function fetchGooglePlaceDetails(
  placeId: string,
  sessionToken?: string
): Promise<PlaceDetailsResult | null> {
  assertServerOnly();
  const apiKey = getGooglePlacesApiKey();
  if (!apiKey) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const params = new URLSearchParams({ languageCode: "id" });
    if (sessionToken && sessionToken.trim()) {
      params.set("sessionToken", sessionToken.trim());
    }

    const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(
      placeId
    )}?${params.toString()}`;

    const res = await fetch(url, {
      method: "GET",
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "id,formattedAddress,location",
      },
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as {
      id?: string;
      formattedAddress?: string;
      location?: { latitude?: number; longitude?: number };
    };

    const lat = data.location?.latitude;
    const lng = data.location?.longitude;
    const formattedAddress = data.formattedAddress?.trim();

    if (
      typeof lat !== "number" ||
      typeof lng !== "number" ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      !formattedAddress
    ) {
      return null;
    }

    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));

    return {
      id: data.id ?? placeId,
      formattedAddress,
      latitude: roundedLat,
      longitude: roundedLng,
      googleMapsUrl: buildGoogleMapsCoordUrl(roundedLat, roundedLng),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

// =============================================================================
// 3. Fallback: Photon OpenStreetMap (gratis, tanpa API key)
// =============================================================================
interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number]; // [lng, lat]
  };
  properties?: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
    postcode?: string;
    country?: string;
    countrycode?: string;
  };
}

function formatPhotonAddress(props: NonNullable<PhotonFeature["properties"]>): {
  name: string;
  address: string;
} {
  const streetLine = [props.street, props.housenumber]
    .filter(Boolean)
    .join(" ")
    .trim();

  const name =
    props.name?.trim() ||
    streetLine ||
    props.district?.trim() ||
    props.locality?.trim() ||
    props.city?.trim() ||
    "";

  const parts = [
    props.name?.trim(),
    streetLine && streetLine !== props.name?.trim() ? streetLine : null,
    props.district?.trim(),
    props.locality?.trim(),
    props.city?.trim() || props.county?.trim(),
    props.state?.trim(),
    props.postcode?.trim(),
    props.country?.trim(),
  ].filter((part): part is string => Boolean(part));

  // Hilangkan duplikat berurutan / identik (case-insensitive)
  const uniqueParts: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueParts.push(part);
    }
  }

  return {
    name,
    address: uniqueParts.join(", ") || name,
  };
}

export async function fetchPhotonAutocomplete(
  input: string
): Promise<{ ok: boolean; suggestions: PlaceSuggestionItem[] }> {
  assertServerOnly();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const params = new URLSearchParams({
      q: input,
      lat: String(PADANG_CENTER.latitude),
      lon: String(PADANG_CENTER.longitude),
      limit: "8",
    });

    const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "PasaPrelove-Padang/1.0",
      },
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      return { ok: false, suggestions: [] };
    }

    const data = (await res.json()) as { features?: PhotonFeature[] };
    const features = Array.isArray(data.features) ? data.features : [];

    // Utamakan hasil dari Indonesia
    const indonesiaFeatures = features.filter((f) => {
      const cc = f.properties?.countrycode?.toUpperCase();
      const country = f.properties?.country?.toLowerCase();
      return cc === "ID" || country === "indonesia";
    });

    const selected = indonesiaFeatures.length > 0 ? indonesiaFeatures : [];
    const items: PlaceSuggestionItem[] = [];

    for (let i = 0; i < selected.length; i++) {
      const feat = selected[i];
      const coords = feat.geometry?.coordinates;
      const props = feat.properties;
      if (!coords || coords.length < 2 || !props) continue;

      const lng = Number(coords[0]);
      const lat = Number(coords[1]);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const { name, address } = formatPhotonAddress(props);
      if (!name) continue;

      items.push({
        id: `photon-${props.osm_type ?? "x"}-${props.osm_id ?? i}-${i}`,
        name,
        address,
        needsDetails: false,
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
      });
    }

    return { ok: true, suggestions: items.slice(0, 6) };
  } catch {
    return { ok: false, suggestions: [] };
  } finally {
    clearTimeout(timeout);
  }
}

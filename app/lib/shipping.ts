// =========================================================
// Helper peta alamat pengiriman (search, marker, polyline rute).
//
// - Titik asal toko diambil dari env (default: Malang, Jawa Timur).
// - Jarak & durasi rute diambil dari OSRM (OpenStreetMap Routing).
// - Alamat tujuan diambil dari Nominatim (OpenStreetMap).
//
// Modul ini HANYA untuk UI peta. Ongkir dihitung RajaOngkir dan
// tidak bergantung pada jarak, durasi, atau geocoding di sini.
// =========================================================

import {
  DEFAULT_PRODUCT_WEIGHT_GRAMS,
  PACKAGING_WEIGHT_GRAMS,
  type ShippingRouteInfo,
} from "./shipping-config";

export const DEFAULT_PREPARATION_MINUTES = 10;

// Koordinat pusat Kota Malang. Ganti lewat env bila ingin memakai
// koordinat persis lokasi toko.
const DEFAULT_ORIGIN: ShippingOrigin = {
  lat: -7.9771308,
  lng: 112.6340265,
  label: "LOVECCO — Malang, Jawa Timur",
};

export interface ShippingOrigin {
  lat: number;
  lng: number;
  label: string;
}

export interface ShippingConfig {
  origin: ShippingOrigin;
  preparationMinutes: number;
  provider: string;
  defaultProductWeightGrams: number;
  packagingWeightGrams: number;
}

export interface ShippingGeoPoint {
  lat: number;
  lng: number;
  address: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
}

export type { ShippingRouteInfo };

export interface ShippingRouteResult {
  destination: ShippingGeoPoint;
  route: ShippingRouteInfo;
}


export class ShippingRouteError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "ShippingRouteError";
    this.status = status;
  }
}

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const routeCache = new Map<string, CacheEntry<ShippingRouteResult>>();
const geocodeCache = new Map<string, CacheEntry<ShippingGeoPoint>>();
const suggestionCache = new Map<string, CacheEntry<ShippingGeoPoint[]>>();
const CACHE_TTL_MS = 5 * 60 * 1000;

function envNumber(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) ? value : fallback;
}

function envString(name: string, fallback: string): string {
  const value = process.env[name]?.trim();
  return value || fallback;
}

function baseUrl(name: string, fallback: string): string {
  return envString(name, fallback).replace(/\/+$/, "");
}

function toNumber(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

export function getShippingConfig(): ShippingConfig {
  const originLat = envNumber("SHIPPING_ORIGIN_LAT", DEFAULT_ORIGIN.lat);
  const originLng = envNumber("SHIPPING_ORIGIN_LNG", DEFAULT_ORIGIN.lng);
  // Tolak koordinat yang jelas tidak valid (mis. latitude/longitude
  // tertukar) lalu pakai titik asal default.
  const originIsValid = isValidCoordinate(originLat, originLng);

  return {
    origin: {
      lat: originIsValid ? originLat : DEFAULT_ORIGIN.lat,
      lng: originIsValid ? originLng : DEFAULT_ORIGIN.lng,
      label: envString("SHIPPING_ORIGIN_LABEL", DEFAULT_ORIGIN.label),
    },
    preparationMinutes: Math.max(
      0,
      Math.round(
        envNumber("SHIPPING_PREPARATION_MINUTES", DEFAULT_PREPARATION_MINUTES)
      )
    ),
    provider: "OpenStreetMap / OSRM",
    defaultProductWeightGrams: Math.max(
      1,
      Math.round(
        envNumber(
          "SHIPPING_DEFAULT_ITEM_WEIGHT_GRAMS",
          DEFAULT_PRODUCT_WEIGHT_GRAMS
        )
      )
    ),
    packagingWeightGrams: Math.max(
      0,
      Math.round(
        envNumber("SHIPPING_PACKAGING_WEIGHT_GRAMS", PACKAGING_WEIGHT_GRAMS)
      )
    ),
  };
}

export function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function coordinateCacheKey(lat: number, lng: number): string {
  return `${lat.toFixed(5)},${lng.toFixed(5)}`;
}

// Cache rute harus menyertakan titik asal. Kalau titik asal berubah
// (mis. koordinat toko dikoreksi lewat env), rute lama tidak boleh
// dipakai lagi.
function routeCacheKey(
  origin: ShippingOrigin,
  lat: number,
  lng: number
): string {
  return `${origin.lat.toFixed(5)},${origin.lng.toFixed(
    5
  )};${coordinateCacheKey(lat, lng)}`;
}

function readCache<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string
): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function writeCache<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
  value: T
): T {
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, value });
  return value;
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": envString(
        "NOMINATIM_USER_AGENT",
        "LOVECCO-Shipping/1.0 (lovecco@gmail.com)"
      ),
      "Accept-Language": "id,en",
    },
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data) {
    throw new ShippingRouteError(
      "Layanan peta sedang tidak dapat dihubungi. Coba lagi sebentar."
    );
  }

  return data;
}

function pickCity(address: Record<string, unknown> | undefined): string | null {
  const candidates = [
    address?.city,
    address?.town,
    address?.village,
    address?.suburb,
    address?.county,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }

  return null;
}

function pickProvince(
  address: Record<string, unknown> | undefined
): string | null {
  const candidates = [address?.state, address?.region, address?.province];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }

  return null;
}

async function reverseGeocode(lat: number, lng: number): Promise<ShippingGeoPoint> {
  const cacheKey = coordinateCacheKey(lat, lng);
  const cached = readCache(geocodeCache, cacheKey);
  if (cached) return cached;

  try {
    const url = new URL(`${baseUrl("NOMINATIM_BASE_URL", "https://nominatim.openstreetmap.org")}/reverse`);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lng));
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("zoom", "18");

    const data = await fetchJson(url.toString());
    const record =
      data && typeof data === "object"
        ? (data as Record<string, unknown>)
        : {};
    const address =
      record.address && typeof record.address === "object"
        ? (record.address as Record<string, unknown>)
        : undefined;

    return writeCache(geocodeCache, cacheKey, {
      lat,
      lng,
      address:
        typeof record.display_name === "string" ? record.display_name : null,
      city: pickCity(address),
      province: pickProvince(address),
      postalCode:
        typeof address?.postcode === "string" ? address.postcode : null,
    });
  } catch {
    // Reverse geocode gagal tidak boleh membatalkan rute. Alamat tetap
    // bisa diisi manual oleh user.
    return {
      lat,
      lng,
      address: null,
      city: null,
      province: null,
      postalCode: null,
    };
  }
}

async function fetchOsrmRoute(
  origin: ShippingOrigin,
  lat: number,
  lng: number
): Promise<{ distance: number; duration: number; geometry: [number, number][] }> {
  const url = new URL(
    `${baseUrl("OSRM_BASE_URL", "https://router.project-osrm.org")}/route/v1/driving/${origin.lng},${origin.lat};${lng},${lat}`
  );
  url.searchParams.set("overview", "full");
  url.searchParams.set("geometries", "geojson");
  url.searchParams.set("steps", "false");

  const data = await fetchJson(url.toString());
  const record =
    data && typeof data === "object"
      ? (data as Record<string, unknown>)
      : {};

  if (
    record.code !== "Ok" ||
    !Array.isArray(record.routes) ||
    !record.routes[0]
  ) {
    throw new ShippingRouteError(
      "Rute pengiriman tidak ditemukan. Coba pilih titik lain pada peta."
    );
  }

  const route = record.routes[0] as Record<string, unknown>;
  const geometry =
    route.geometry && typeof route.geometry === "object"
      ? (route.geometry as Record<string, unknown>)
      : {};
  const coordinates = Array.isArray(geometry.coordinates)
    ? geometry.coordinates
    : [];

  return {
    // OSRM selalu mengembalikan `distance` dalam satuan meter.
    // Jangan dikonversi ke kilometer lalu dikali 1000 lagi.
    distance: toNumber(route.distance),
    duration: toNumber(route.duration),
    geometry: coordinates
      .map((point: unknown) => {
        if (!Array.isArray(point) || point.length < 2) return null;
        const pointLng = Number(point[0]);
        const pointLat = Number(point[1]);
        if (!isValidCoordinate(pointLat, pointLng)) return null;
        return [pointLat, pointLng] as [number, number];
      })
      .filter((point: [number, number] | null): point is [number, number] =>
        Boolean(point)
      ),
  };
}

export async function getRouteForDestination(
  lat: number,
  lng: number
): Promise<ShippingRouteResult> {
  if (!isValidCoordinate(lat, lng)) {
    throw new ShippingRouteError("Koordinat lokasi tujuan tidak valid.", 400);
  }

  const config = getShippingConfig();
  const cacheKey = routeCacheKey(config.origin, lat, lng);
  const cached = readCache(routeCache, cacheKey);
  if (cached) return cached;

  let osrmRoute: Awaited<ReturnType<typeof fetchOsrmRoute>>;

  try {
    osrmRoute = await fetchOsrmRoute(config.origin, lat, lng);
  } catch (error) {
    if (error instanceof ShippingRouteError) throw error;
    throw new ShippingRouteError(
      "Jarak pengiriman belum dapat dihitung. Coba lagi beberapa saat."
    );
  }

  const destination = await reverseGeocode(lat, lng);
  // Nilai dari OSRM sudah meter — tidak ada konversi satuan di sini.
  const distanceMeters = Math.max(0, Math.round(osrmRoute.distance));
  const durationSeconds = Math.max(0, Math.round(osrmRoute.duration));

  const result: ShippingRouteResult = {
    destination,
    route: {
      distanceMeters,
      durationSeconds,
      geometry: osrmRoute.geometry,
    },
  };

  return writeCache(routeCache, cacheKey, result);
}

/**
 * Cari beberapa rekomendasi alamat untuk Place Autocomplete.
 * Nominatim publik dibatasi pemakaiannya, jadi frontend wajib
 * melakukan debounce sebelum memanggil endpoint ini.
 */
export async function searchDestinations(
  query: string
): Promise<ShippingGeoPoint[]> {
  const normalized = query.trim();

  if (normalized.length < 3) return [];

  const cacheKey = `search:${normalized.toLowerCase()}`;
  const cached = readCache(suggestionCache, cacheKey);
  if (cached) return cached;

  const url = new URL(
    `${baseUrl(
      "NOMINATIM_BASE_URL",
      "https://nominatim.openstreetmap.org"
    )}/search`
  );
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("q", normalized);
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "5");
  url.searchParams.set("countrycodes", "id");
  url.searchParams.set("accept-language", "id");

  const data = await fetchJson(url.toString());

  if (!Array.isArray(data)) {
    return writeCache(suggestionCache, cacheKey, []);
  }

  const suggestions: ShippingGeoPoint[] = [];

  for (const raw of data) {
    if (!raw || typeof raw !== "object") continue;

    const item = raw as Record<string, unknown>;
    const lat = Number(item.lat);
    const lng = Number(item.lon);

    if (!isValidCoordinate(lat, lng)) continue;

    const address =
      item.address && typeof item.address === "object"
        ? (item.address as Record<string, unknown>)
        : undefined;

    suggestions.push({
      lat,
      lng,
      address:
        typeof item.display_name === "string" ? item.display_name : null,
      city: pickCity(address),
      province: pickProvince(address),
      postalCode:
        typeof address?.postcode === "string" ? address.postcode : null,
    });
  }

  return writeCache(suggestionCache, cacheKey, suggestions);
}

export async function geocodeDestination(query: string): Promise<ShippingGeoPoint> {
  const normalized = query.trim();
  if (!normalized) {
    throw new ShippingRouteError("Masukkan alamat atau nama lokasi tujuan.", 400);
  }

  const cacheKey = normalized.toLowerCase();
  const cached = readCache(geocodeCache, cacheKey);
  if (cached) return cached;

  const url = new URL(
    `${baseUrl("NOMINATIM_BASE_URL", "https://nominatim.openstreetmap.org")}/search`
  );
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("q", normalized);
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "id");

  const data = await fetchJson(url.toString());

  if (!Array.isArray(data) || !data[0]) {
    throw new ShippingRouteError(
      "Lokasi tidak ditemukan. Coba kata kunci lain atau pilih langsung pada peta.",
      404
    );
  }

  const item = data[0] as Record<string, unknown>;
  const address =
    item.address && typeof item.address === "object"
      ? (item.address as Record<string, unknown>)
      : undefined;
  const lat = Number(item.lat);
  const lng = Number(item.lon);

  if (!isValidCoordinate(lat, lng)) {
    throw new ShippingRouteError("Lokasi hasil pencarian tidak valid.", 400);
  }

  return writeCache(geocodeCache, cacheKey, {
    lat,
    lng,
    address: typeof item.display_name === "string" ? item.display_name : null,
    city: pickCity(address),
    province: pickProvince(address),
    postalCode:
      typeof address?.postcode === "string" ? address.postcode : null,
  });
}

export async function resolveShippingRoute(input: {
  lat?: unknown;
  lng?: unknown;
  query?: unknown;
}): Promise<ShippingRouteResult> {
  let point: ShippingGeoPoint | null = null;

  if (typeof input.query === "string" && input.query.trim()) {
    point = await geocodeDestination(input.query);
  } else {
    const lat = Number(input.lat);
    const lng = Number(input.lng);
    if (!isValidCoordinate(lat, lng)) {
      throw new ShippingRouteError(
        "Pilih lokasi tujuan pada peta terlebih dahulu.",
        400
      );
    }
    point = {
      lat,
      lng,
      address: null,
      city: null,
      province: null,
      postalCode: null,
    };
  }

  const result = await getRouteForDestination(point.lat, point.lng);

  // Hasil pencarian alamat biasanya lebih lengkap daripada reverse geocode.
  if (point.address) {
    result.destination.address = point.address;
  }
  if (point.city) {
    result.destination.city = point.city;
  }
  if (point.province) {
    result.destination.province = point.province;
  }
  if (point.postalCode) {
    result.destination.postalCode = point.postalCode;
  }

  return result;
}

// =========================================================
// Identitas layanan pengiriman & metadata paket.
//
// Harga dan ketersediaan ongkir dihitung SATU-SATUNYA oleh
// RajaOngkir (lihat checkout.ts). Modul ini tidak berisi
// tarif, zona jarak, atau kalkulasi provinsi.
// =========================================================

export const SHIPPING_SERVICE_IDS = [
  "reguler",
  "express",
  "same_day",
  "instant",
] as const;

export type ShippingServiceId = (typeof SHIPPING_SERVICE_IDS)[number];

/** Data rute peta (OSRM). Hanya dipakai UI peta, bukan penentu ongkir. */
export interface ShippingRouteInfo {
  distanceMeters: number;
  durationSeconds: number;
  geometry: [number, number][];
}

export interface ShippingCostResult {
  available: boolean;
  message: string | null;
  service: ShippingServiceId;
  serviceLabel: string;
  serviceDescription: string;
  serviceDescriptionEn: string;
  /** Selalu 0: ongkir RajaOngkir tidak bergantung jarak OSRM. */
  distanceMeters: number;
  distanceKm: number;
  weightGrams: number;
  billableKg: number;
  /** Nama kurir + layanan dari RajaOngkir. */
  zoneLabel: string | null;
  province: string | null;
  /** Seluruh nominal berasal dari RajaOngkir; tidak ada surcharge manual. */
  baseCost: number;
  weightSurcharge: number;
  serviceSurcharge: number;
  shippingCost: number;
  estimatedMinMinutes: number | null;
  estimatedMaxMinutes: number | null;
  estimatedArrivalDate: string | null;
  estimatedArrivalLabel: string | null;
}

export function normalizeShippingService(
  value: unknown
): ShippingServiceId {
  const normalized = String(value ?? "").trim().toLowerCase();

  if (
    (SHIPPING_SERVICE_IDS as readonly string[]).includes(normalized)
  ) {
    return normalized as ShippingServiceId;
  }

  // "distance" adalah nilai lama sebelum layanan marketplace.
  // Diperlakukan sebagai Reguler agar pesanan lama tetap aman.
  return "reguler";
}

export const DEFAULT_PRODUCT_WEIGHT_GRAMS = 500;
export const PACKAGING_WEIGHT_GRAMS = 200;

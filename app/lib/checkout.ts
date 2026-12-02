// =========================================================
// Engine harga checkout.
//
// Semua nominal (harga produk, harga size, biaya kartu, ongkir,
// biaya admin, pajak, diskon) dihitung di server. Ongkir dihitung
// SATU-SATUNYA oleh RajaOngkir; OSRM/Nominatim hanya dipakai UI peta.
// Nilai yang dikirim frontend tidak dipercaya.
// =========================================================

import type { Pool, PoolConnection } from "mysql2/promise";
import { pool } from "./db";
import {
  calculateDiscountAmount,
  getDiscountStatus,
  normalizeVoucherCode,
  type DiscountRow,
  type DiscountStatus,
} from "./discounts";
import { getShippingConfig, isValidCoordinate } from "./shipping";
import {
  DEFAULT_PRODUCT_WEIGHT_GRAMS,
  SHIPPING_SERVICE_IDS,
  normalizeShippingService,
  type ShippingCostResult,
  type ShippingServiceId,
} from "./shipping-config";

type DBExecutor = Pick<Pool | PoolConnection, "query" | "execute">;

export const SHIPPING_METHODS = SHIPPING_SERVICE_IDS;
export type ShippingMethod = ShippingServiceId;

export const SHIPPING_METHOD_LABELS: Record<ShippingMethod, string> = {
  reguler: "Reguler",
  express: "Express",
  same_day: "Same Day",
  instant: "Instant",
};

export const SHIPPING_METHOD_DESCRIPTIONS: Record<ShippingMethod, string> = {
  reguler: "Estimasi 2–3 hari",
  express: "Estimasi 1 hari",
  same_day: "Tiba hari ini (pesan sebelum 15.00)",
  instant: "Diantar secepatnya",
};

export type AdminFeeType = "fixed" | "percentage";

export interface StoreSettings {
  adminFeeType: AdminFeeType;
  adminFeeValue: number;
  taxPercentage: number;
  wrappingPrice: number;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  adminFeeType: "fixed",
  adminFeeValue: 0,
  taxPercentage: 0,
  wrappingPrice: 0,
};

export interface QuoteItemInput {
  cartId?: unknown;
  id?: unknown;
  name?: unknown;
  price?: unknown;
  quantity?: unknown;
  readyForm?: unknown;
  addOnPrice?: unknown;
}

export interface QuoteInput {
  items: QuoteItemInput[];
  shippingMethod?: unknown;
  voucherCode?: unknown;
  destination?: unknown;
}

export interface QuoteLine {
  cartId: string;
  productId: string;
  name: string;
  sizeName: string | null;
  quantity: number;
  unitPrice: number;
  itemSubtotal: number;
  cardEnabled: boolean;
  cardPrice: number;
  wrappingFee: number;
  lineTotal: number;
  stock: number;
  weightGrams: number;
}

export interface QuoteVoucher {
  requested: boolean;
  code: string;
  valid: boolean;
  message: string;
  status: DiscountStatus | null;
  discount: number;
  discountId: string | null;
  discountName: string | null;
}

export interface QuoteSummary {
  itemCount: number;
  quantityTotal: number;
  subtotal: number;
  cardTotal: number;
  wrappingTotal: number;
  addOnTotal: number;
  goodsTotal: number;
  shippingMethod: ShippingMethod;
  shippingLabel: string;
  shippingCost: number;
  shippingAvailable: boolean;
  shippingMessage: string | null;
  shippingDistanceMeters: number | null;
  shippingDurationSeconds: number | null;
  shippingWeightGrams: number;
  shippingBillableKg: number;
  shippingZoneLabel: string | null;
  shippingProvince: string | null;
  shippingBaseCost: number;
  shippingWeightSurcharge: number;
  shippingServiceSurcharge: number;
  shippingEstimatedMinMinutes: number | null;
  shippingEstimatedMaxMinutes: number | null;
  shippingEtaDate: string | null;
  shippingEtaLabel: string | null;
  adminFeeType: AdminFeeType;
  adminFeeValue: number;
  adminFee: number;
  taxPercentage: number;
  tax: number;
  discount: number;
  discountId: string | null;
  discountName: string | null;
  voucherCode: string | null;
  total: number;
}

export interface QuoteResult {
  lines: QuoteLine[];
  settings: StoreSettings;
  cardPrice: number;
  summary: QuoteSummary;
  voucher: QuoteVoucher;
  shippingOptions: ShippingCostResult[];
}

export class CheckoutError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "CheckoutError";
    this.status = status;
  }
}

function toNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function toStr(value: unknown): string {
  return value == null ? "" : String(value).trim();
}

function round(value: number): number {
  return Math.round(Number.isFinite(value) ? value : 0);
}

export function isShippingMethod(value: unknown): value is ShippingMethod {
  const normalized = String(value ?? "").trim().toLowerCase();

  // "distance" adalah nilai lama dari checkout sebelum sistem layanan.
  if (normalized === "distance") return true;

  return (SHIPPING_METHODS as readonly string[]).includes(normalized);
}

export function formatRupiah(value: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(round(value))}`;
}

interface ParsedShippingDestination {
  /** Koordinat hanya diteruskan untuk kebutuhan UI/arsip, bukan harga. */
  lat?: number;
  lng?: number;
  query?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  province?: string;
  district?: string;
  subdistrict?: string;
}

function parseShippingDestination(
  value: unknown
): ParsedShippingDestination | null {
  if (!value || typeof value !== "object") return null;

  const destination = value as Record<string, unknown>;
  const rawLat = destination.lat ?? destination.latitude;
  const rawLng = destination.lng ?? destination.longitude;
  const hasCoordinate =
    rawLat !== undefined &&
    rawLat !== null &&
    rawLat !== "" &&
    rawLng !== undefined &&
    rawLng !== null &&
    rawLng !== "";

  const lat = Number(rawLat);
  const lng = Number(rawLng);

  // Checkout UI mengirim lat/lng. Kalau dikirim, nilainya harus valid,
  // tetapi ongkir sendiri tidak memerlukan koordinat atau rute OSRM.
  if (hasCoordinate && !isValidCoordinate(lat, lng)) return null;

  return {
    ...(hasCoordinate ? { lat, lng } : {}),
    query: toStr(destination.query),
    address: toStr(destination.address),
    city: toStr(destination.city),
    postalCode: toStr(
      destination.postalCode ??
        destination.postal_code ??
        destination.zipCode ??
        destination.zip_code
    ),
    province: toStr(destination.province ?? destination.province_name),
    district: toStr(destination.district ?? destination.district_name),
    subdistrict: toStr(
      destination.subdistrict ?? destination.subdistrict_name
    ),
  };
}

interface RajaDestination {
  id: number;
  label: string;
  province_name?: string;
  city_name?: string;
  district_name?: string;
  subdistrict_name?: string;
  zip_code?: string;
}

interface RajaCostRow {
  name?: string;
  code?: string;
  service?: string;
  description?: string;
  cost?: number | string;
  etd?: string;
}

function getRajaOngkirApiKey(): string {
  const apiKey = process.env.RAJAONGKIR_API_KEY?.trim();

  if (!apiKey) {
    throw new CheckoutError(
      "RAJAONGKIR_API_KEY belum tersedia di server.",
      500
    );
  }

  return apiKey;
}

function getRajaOngkirOriginId(): number {
  const originId = Number(process.env.RAJAONGKIR_ORIGIN_ID);

  if (!Number.isInteger(originId) || originId <= 0) {
    throw new CheckoutError(
      "RAJAONGKIR_ORIGIN_ID belum diatur atau tidak valid.",
      500
    );
  }

  return originId;
}

async function searchRajaOngkirDestination(
  query: string,
  apiKey: string
): Promise<RajaDestination | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const params = new URLSearchParams({
    search: trimmed,
    limit: "10",
    offset: "0",
  });

  const response = await fetch(
    `https://rajaongkir.komerce.id/api/v1/destination/domestic-destination?${params.toString()}`,
    {
      method: "GET",
      headers: { key: apiKey },
      cache: "no-store",
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new CheckoutError(
      data?.meta?.message || "Gagal mencari tujuan pengiriman di RajaOngkir.",
      response.status
    );
  }

  const rows = Array.isArray(data?.data) ? data.data : [];
  if (rows.length === 0) return null;

  return rows[0] as RajaDestination;
}

function buildRajaDestinationQuery(
  destination: ParsedShippingDestination
): string {
  // Hanya field tujuan dari checkout. Tidak ada hasil Nominatim/OSRM
  // yang boleh menentukan tujuan (dan dengan demikian harga) ongkir.
  return (
    destination.postalCode ||
    destination.subdistrict ||
    destination.district ||
    destination.city ||
    destination.province ||
    destination.query ||
    destination.address ||
    ""
  );
}

function parseEtdToMinutes(etd: string | undefined): {
  min: number | null;
  max: number | null;
} {
  if (!etd) return { min: null, max: null };

  const text = etd.toLowerCase().trim();
  const numbers = text.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  if (numbers.length === 0) return { min: null, max: null };

  const isHour = /jam|hour|hours|hr/.test(text);
  const multiplier = isHour ? 60 : 24 * 60;

  return {
    min: Math.round(numbers[0] * multiplier),
    max: Math.round((numbers[1] ?? numbers[0]) * multiplier),
  };
}

function addMinutesToDateLabel(minutes: number | null): string | null {
  if (minutes == null) return null;

  const date = new Date(Date.now() + minutes * 60 * 1000);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function makeShippingOption(
  service: ShippingMethod,
  row: RajaCostRow | null,
  weightGrams: number,
  province: string | null,
  unavailableMessage: string
): ShippingCostResult {
  const available = Boolean(row);
  const cost = available ? round(toNumber(row?.cost)) : 0;
  const etd = row?.etd?.trim() || "";
  const eta = parseEtdToMinutes(etd);
  const rajaLabel = available
    ? `${row?.name ?? "Courier"} ${row?.service ?? ""}`.trim()
    : unavailableMessage;

  return {
    available,
    message: available ? null : unavailableMessage,
    service,
    serviceLabel: SHIPPING_METHOD_LABELS[service],
    serviceDescription: rajaLabel,
    serviceDescriptionEn: rajaLabel,
    // Tidak ada rute OSRM yang dipakai untuk harga, jadi jarak = 0.
    distanceMeters: 0,
    distanceKm: 0,
    weightGrams,
    billableKg: Math.max(1, Math.ceil(weightGrams / 1000)),
    zoneLabel: available ? rajaLabel : null,
    province: province || null,
    baseCost: cost,
    weightSurcharge: 0,
    serviceSurcharge: 0,
    shippingCost: cost,
    estimatedMinMinutes: eta.min,
    estimatedMaxMinutes: eta.max,
    estimatedArrivalDate: addMinutesToDateLabel(eta.max),
    estimatedArrivalLabel: available
      ? etd || "Estimasi dari RajaOngkir"
      : null,
  };
}

async function calculateRajaOngkirShippingOptions({
  destination,
  weightGrams,
}: {
  destination: ParsedShippingDestination;
  weightGrams: number;
}): Promise<ShippingCostResult[]> {
  const apiKey = getRajaOngkirApiKey();
  const originId = getRajaOngkirOriginId();
  const destinationQuery = buildRajaDestinationQuery(destination);

  if (!destinationQuery) {
    throw new CheckoutError(
      "Lokasi tujuan belum cukup lengkap untuk mencari tujuan RajaOngkir."
    );
  }

  const rajaDestination = await searchRajaOngkirDestination(
    destinationQuery,
    apiKey
  );

  if (!rajaDestination?.id) {
    throw new CheckoutError(
      `Tujuan "${destinationQuery}" tidak ditemukan di RajaOngkir.`
    );
  }

  const province =
    toStr(rajaDestination.province_name) || destination.province || null;

  const formData = new URLSearchParams();
  formData.set("origin", String(originId));
  formData.set("destination", String(rajaDestination.id));
  formData.set("weight", String(Math.max(1, Math.round(weightGrams))));
  formData.set(
    "courier",
    process.env.RAJAONGKIR_COURIERS?.trim() ||
      "jne:sicepat:ide:sap:jnt:ninja:tiki:lion:anteraja:pos:ncs:rex:rpx:sentral:star:wahana:spx"
  );
  formData.set("price", "lowest");

  const response = await fetch(
    "https://rajaongkir.komerce.id/api/v1/calculate/domestic-cost",
    {
      method: "POST",
      headers: {
        key: apiKey,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
      cache: "no-store",
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new CheckoutError(
      data?.meta?.message || "Gagal menghitung ongkos kirim dari RajaOngkir.",
      response.status
    );
  }

  const rows: RajaCostRow[] = Array.isArray(data?.data) ? data.data : [];

  if (rows.length === 0) {
    throw new CheckoutError(
      "RajaOngkir tidak menyediakan layanan pengiriman untuk lokasi ini."
    );
  }

  const normalized = rows
    .filter((row) => toNumber(row.cost) > 0)
    .sort((a, b) => toNumber(a.cost) - toNumber(b.cost));

  const regular = normalized[0] ?? null;
  const expressCandidates = normalized
    .filter((row) => row !== regular)
    .sort((a, b) => {
      const aEta = parseEtdToMinutes(a.etd);
      const bEta = parseEtdToMinutes(b.etd);
      return (aEta.max ?? Number.MAX_SAFE_INTEGER) -
        (bEta.max ?? Number.MAX_SAFE_INTEGER);
    });
  const express = expressCandidates[0] ?? regular;

  const sameDay =
    normalized.find((row) =>
      /same[ -]?day|sameday/.test(
        `${row.name ?? ""} ${row.service ?? ""} ${row.description ?? ""}`.toLowerCase()
      )
    ) ?? null;

  const instant =
    normalized.find((row) =>
      /instant/.test(
        `${row.name ?? ""} ${row.service ?? ""} ${row.description ?? ""}`.toLowerCase()
      )
    ) ?? null;

  return [
    makeShippingOption(
      "reguler",
      regular,
      weightGrams,
      province,
      "Layanan reguler tidak tersedia."
    ),
    makeShippingOption(
      "express",
      express,
      weightGrams,
      province,
      "Layanan express tidak tersedia."
    ),
    makeShippingOption(
      "same_day",
      sameDay,
      weightGrams,
      province,
      "Layanan same day tidak tersedia untuk tujuan ini."
    ),
    makeShippingOption(
      "instant",
      instant,
      weightGrams,
      province,
      "Layanan instant tidak tersedia untuk tujuan ini."
    ),
  ];
}

export async function getStoreSettings(
  executor: DBExecutor = pool
): Promise<StoreSettings> {
  try {
    const [rows] = await executor.query(
      `SELECT admin_fee_type, admin_fee_value, tax_percentage, wrapping_price
       FROM store_settings WHERE id = 1 LIMIT 1`
    );

    const row = (rows as any[])[0];
    if (!row) return { ...DEFAULT_STORE_SETTINGS };

    return {
      adminFeeType:
        row.admin_fee_type === "percentage" ? "percentage" : "fixed",
      adminFeeValue: toNumber(row.admin_fee_value),
      taxPercentage: toNumber(row.tax_percentage),
      wrappingPrice: toNumber(row.wrapping_price),
    };
  } catch (err) {
    // Kalau tabel store_settings belum ada (mis. migrasi belum jalan),
    // checkout tetap memakai nilai default supaya halaman lama tidak rusak.
    console.error("getStoreSettings error:", err);
    return { ...DEFAULT_STORE_SETTINGS };
  }
}

async function getCardPrice(executor: DBExecutor = pool): Promise<number> {
  try {
    const [rows] = await executor.query(
      `SELECT card_price FROM ready_form_settings WHERE id = 1 LIMIT 1`
    );
    const row = (rows as any[])[0];
    return row ? toNumber(row.card_price) : 10000;
  } catch (err) {
    console.error("getCardPrice error:", err);
    return 0;
  }
}

// =========================================================
// QUOTE CHECKOUT
// =========================================================

export async function quoteCheckout(
  input: QuoteInput,
  executor: DBExecutor = pool
): Promise<QuoteResult> {
  const rawItems = Array.isArray(input.items) ? input.items : [];

  if (rawItems.length === 0) {
    throw new CheckoutError("Tidak ada item untuk dipesan.");
  }

  const productIds = Array.from(
    new Set(rawItems.map((item) => toStr(item.id)).filter(Boolean))
  );

  if (productIds.length === 0) {
    throw new CheckoutError("Ada item pesanan yang tidak valid.");
  }

  const placeholders = productIds.map(() => "?").join(", ");

  // weight_grams ditambahkan lewat database-shipping.sql. Query
  // fallback menjaga checkout tetap jalan kalau migrasi belum dijalankan.
  let productRows: any[] = [];

  try {
    const [rows] = await executor.query(
      `SELECT id, name, price, stock, is_active, weight_grams
       FROM products WHERE id IN (${placeholders})`,
      productIds
    );
    productRows = rows as any[];
  } catch {
    const [rows] = await executor.query(
      `SELECT id, name, price, stock, is_active
       FROM products WHERE id IN (${placeholders})`,
      productIds
    );
    productRows = rows as any[];
  }

  const productMap = new Map<string, any>();
  (productRows as any[]).forEach((row) => productMap.set(row.id, row));

  const [sizeRows] = await executor.query(
    `SELECT product_id, name, price
     FROM product_sizes WHERE product_id IN (${placeholders})`,
    productIds
  );

  const sizeMap = new Map<string, number>();
  (sizeRows as any[]).forEach((row) => {
    const key = `${row.product_id}::${String(row.name ?? "").toLowerCase()}`;
    sizeMap.set(key, toNumber(row.price));
  });

  const settings = await getStoreSettings(executor);
  const cardPrice = await getCardPrice(executor);

  const lines: QuoteLine[] = [];

  rawItems.forEach((rawItem, index) => {
    const productId = toStr(rawItem.id);
    const product = productMap.get(productId);

    if (!product || Number(product.is_active) !== 1) {
      throw new CheckoutError(
        `Produk "${toStr(rawItem.name) || productId}" tidak ditemukan atau sudah tidak aktif.`
      );
    }

    const quantity = Math.floor(toNumber(rawItem.quantity));
    if (quantity <= 0) {
      throw new CheckoutError(`Jumlah produk "${product.name}" tidak valid.`);
    }

    const readyForm =
      rawItem.readyForm && typeof rawItem.readyForm === "object"
        ? (rawItem.readyForm as Record<string, unknown>)
        : {};

    const sizeName = toStr(readyForm.size);
    const sizePrice = sizeName
      ? sizeMap.get(`${productId}::${sizeName.toLowerCase()}`)
      : undefined;

    const unitPrice =
      sizePrice !== undefined ? sizePrice : toNumber(product.price);

    const cardEnabled =
      toStr(readyForm.card).toLowerCase() === "gunakan card";

    const lineCardPrice = cardEnabled ? cardPrice : 0;

    const wrappingText = toStr(readyForm.wrapping).toLowerCase();
    const wrappingSelected = wrappingText.length > 0 && !wrappingText.includes("tanpa");

    const lineWrappingFee = wrappingSelected ? settings.wrappingPrice : 0;
    const itemSubtotal = round(unitPrice * quantity);
    const unitWeightGrams =
      Math.max(0, Math.round(toNumber(product.weight_grams))) ||
      DEFAULT_PRODUCT_WEIGHT_GRAMS;
    const lineWeightGrams = unitWeightGrams * quantity;

    lines.push({
      cartId: toStr(rawItem.cartId) || `${productId}-${index}`,
      productId,
      name: toStr(product.name),
      sizeName: sizeName || null,
      quantity,
      unitPrice,
      itemSubtotal,
      cardEnabled,
      cardPrice: lineCardPrice,
      wrappingFee: lineWrappingFee,
      lineTotal: itemSubtotal + lineCardPrice + lineWrappingFee,
      stock: toNumber(product.stock),
      weightGrams: lineWeightGrams,
    });
  });

  // Validasi stok berdasarkan total quantity per produk.
  const quantityByProduct = new Map<string, number>();
  lines.forEach((line) => {
    quantityByProduct.set(
      line.productId,
      (quantityByProduct.get(line.productId) ?? 0) + line.quantity
    );
  });

  for (const [productId, totalQty] of quantityByProduct.entries()) {
    const product = productMap.get(productId);
    const stock = toNumber(product?.stock);

    if (stock <= 0 || totalQty > stock) {
      throw new CheckoutError(
        `Stok "${product?.name ?? productId}" tidak mencukupi (sisa ${stock} pcs). Kurangi jumlah pesanan atau hubungi admin.`
      );
    }
  }

  let shippingMethod = normalizeShippingService(input.shippingMethod);
  const shippingConfig = getShippingConfig();

  // Berat total paket = berat seluruh item + berat kemasan.
  // Berat produk disimpan dalam gram agar tidak ada konversi berulang.
  const packageWeightGrams =
    lines.reduce((sum, line) => sum + line.weightGrams, 0) +
    (lines.length > 0 ? shippingConfig.packagingWeightGrams : 0);

  const destination = parseShippingDestination(input.destination);
  let shippingOptions: ShippingCostResult[] = [];
  let shippingCalculation: ShippingCostResult | null = null;
  let shippingMessage: string | null = null;

  if (input.destination != null) {
    if (!destination) {
      throw new CheckoutError("Data lokasi tujuan tidak valid.");
    }

    // RajaOngkir adalah satu-satunya penentu harga & ketersediaan ongkir.
    // Tidak ada pemanggilan OSRM/Nominatim di jalur harga checkout.
    shippingOptions = await calculateRajaOngkirShippingOptions({
      destination,
      weightGrams: packageWeightGrams,
    });

    shippingCalculation =
      shippingOptions.find((option) => option.service === shippingMethod) ??
      null;

    // Layanan yang tidak tersedia tidak boleh dipakai. Fallback ke
    // layanan pertama yang tersedia dari hasil RajaOngkir.
    if (!shippingCalculation?.available) {
      const fallback = shippingOptions.find((option) => option.available);

      if (fallback) {
        shippingMessage = shippingCalculation?.message ?? null;
        shippingMethod = fallback.service;
        shippingCalculation = fallback;
      } else {
        shippingMessage =
          shippingCalculation?.message ??
          "Ongkir belum dapat dihitung untuk lokasi ini.";
      }
    }
  } else {
    shippingMessage =
      "Pilih alamat pengiriman terlebih dahulu agar ongkir dapat dihitung.";
  }

  const shippingAvailable = Boolean(shippingCalculation?.available);
  const shippingCost = shippingAvailable
    ? shippingCalculation?.shippingCost ?? 0
    : 0;

  const subtotal = round(lines.reduce((sum, line) => sum + line.itemSubtotal, 0));
  const cardTotal = round(lines.reduce((sum, line) => sum + line.cardPrice, 0));
  const wrappingTotal = round(
    lines.reduce((sum, line) => sum + line.wrappingFee, 0)
  );
  const goodsTotal = subtotal + cardTotal + wrappingTotal;

  const adminFee =
    settings.adminFeeType === "percentage"
      ? round((goodsTotal * settings.adminFeeValue) / 100)
      : round(settings.adminFeeValue);

  const tax = round(
    ((goodsTotal + shippingCost + adminFee) * settings.taxPercentage) / 100
  );

  // -------------------------------------------------------
  // VOUCHER
  // -------------------------------------------------------
  const voucherCode = normalizeVoucherCode(input.voucherCode);

  const voucher: QuoteVoucher = {
    requested: voucherCode.length > 0,
    code: voucherCode,
    valid: false,
    message: "",
    status: null,
    discount: 0,
    discountId: null,
    discountName: null,
  };

  if (voucherCode) {
    const [discountRows] = await executor.query(
      `SELECT id, name, code, type, value, min_purchase, max_discount,
              start_at, end_at, is_active
       FROM discounts WHERE UPPER(code) = ? LIMIT 1`,
      [voucherCode]
    );

    const discount = (discountRows as any[])[0] as DiscountRow | undefined;

    if (!discount) {
      voucher.message = "Kode voucher tidak ditemukan.";
    } else {
      const status = getDiscountStatus(discount);
      voucher.status = status;
      voucher.discountId = discount.id;
      voucher.discountName = discount.name;

      if (status === "inactive") {
        voucher.message = "Voucher sedang nonaktif.";
      } else if (status === "scheduled") {
        voucher.message = "Voucher belum berlaku.";
      } else if (status === "expired") {
        voucher.message = "Voucher sudah kedaluwarsa.";
      } else if (goodsTotal < toNumber(discount.min_purchase)) {
        voucher.message = `Minimal pembelian ${formatRupiah(
          toNumber(discount.min_purchase)
        )} untuk memakai voucher ini.`;
      } else {
        const amount = calculateDiscountAmount(discount, goodsTotal);

        if (amount <= 0) {
          voucher.message = "Voucher tidak dapat digunakan untuk pesanan ini.";
        } else {
          voucher.valid = true;
          voucher.message = "Voucher berhasil digunakan.";
          voucher.discount = amount;
        }
      }
    }
  }

  const discountAmount = voucher.valid ? voucher.discount : 0;

  const total = Math.max(
    0,
    round(subtotal + cardTotal + wrappingTotal + shippingCost + adminFee + tax - discountAmount)
  );

  return {
    lines,
    settings,
    cardPrice,
    summary: {
      itemCount: lines.length,
      quantityTotal: lines.reduce((sum, line) => sum + line.quantity, 0),
      subtotal,
      cardTotal,
      wrappingTotal,
      addOnTotal: cardTotal + wrappingTotal,
      goodsTotal,
      shippingMethod,
      shippingLabel: SHIPPING_METHOD_LABELS[shippingMethod],
      shippingCost,
      shippingAvailable,
      shippingMessage,
      // Field lama dikembalikan null agar konsumen response tidak rusak.
      // Jarak/durasi OSRM tidak lagi berhubungan dengan ongkir.
      shippingDistanceMeters: null,
      shippingDurationSeconds: null,
      shippingWeightGrams: packageWeightGrams,
      shippingBillableKg: Math.max(1, Math.ceil(packageWeightGrams / 1000)),
      shippingZoneLabel: shippingCalculation?.zoneLabel ?? null,
      shippingProvince: shippingCalculation?.province ?? null,
      shippingBaseCost: shippingCalculation?.baseCost ?? 0,
      shippingWeightSurcharge: shippingCalculation?.weightSurcharge ?? 0,
      shippingServiceSurcharge:
        shippingCalculation?.serviceSurcharge ?? 0,
      shippingEstimatedMinMinutes:
        shippingCalculation?.estimatedMinMinutes ?? null,
      shippingEstimatedMaxMinutes:
        shippingCalculation?.estimatedMaxMinutes ?? null,
      shippingEtaDate: shippingCalculation?.estimatedArrivalDate ?? null,
      shippingEtaLabel: shippingCalculation?.estimatedArrivalLabel ?? null,
      adminFeeType: settings.adminFeeType,
      adminFeeValue: settings.adminFeeValue,
      adminFee,
      taxPercentage: settings.taxPercentage,
      tax,
      discount: discountAmount,
      discountId: voucher.valid ? voucher.discountId : null,
      discountName: voucher.valid ? voucher.discountName : null,
      voucherCode: voucher.valid ? voucher.code : null,
      total,
    },
    voucher,
    shippingOptions,
  };
}

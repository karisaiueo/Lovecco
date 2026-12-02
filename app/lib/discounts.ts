// =========================================================
// Helper diskon / voucher.
// Dipakai oleh API admin (CRUD) dan engine harga checkout.
// =========================================================

export type DiscountType = "percentage" | "nominal";

export type DiscountStatus = "active" | "inactive" | "scheduled" | "expired";

export interface DiscountRow {
  id: string;
  name: string;
  code: string | null;
  type: DiscountType;
  value: number;
  min_purchase: number;
  max_discount: number | null;
  start_at: Date | string;
  end_at: Date | string;
  is_active: number | boolean;
  created_at?: Date | string;
  updated_at?: Date | string;
}

// Label status promo yang ditampilkan di halaman admin.
// "active" = sedang berjalan, "scheduled" = belum mulai,
// "expired" = sudah lewat, "inactive" = dimatikan admin.
export const DISCOUNT_STATUS_LABELS: Record<DiscountStatus, string> = {
  active: "Aktif",
  inactive: "Nonaktif",
  scheduled: "Terjadwal",
  expired: "Kedaluwarsa",
};

export function normalizeVoucherCode(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toUpperCase();
}

export function getDiscountStatus(
  row: Pick<DiscountRow, "is_active" | "start_at" | "end_at">,
  now: Date = new Date()
): DiscountStatus {
  if (!row.is_active) return "inactive";

  const start = new Date(row.start_at).getTime();
  const end = new Date(row.end_at).getTime();
  const current = now.getTime();

  if (Number.isFinite(start) && current < start) return "scheduled";
  if (Number.isFinite(end) && current > end) return "expired";

  return "active";
}

// Ubah nilai dari input datetime-local / ISO menjadi format MySQL
// DATETIME ("YYYY-MM-DD HH:mm:ss"). Return null kalau tidak valid.
export function toMysqlDateTime(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;

  // Dukung "YYYY-MM-DD", "YYYY-MM-DDTHH:mm", "YYYY-MM-DD HH:mm:ss"
  const match = raw.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/
  );

  if (!match) return null;

  const [, year, month, day, hour, minute, second] = match;

  return `${year}-${month}-${day} ${hour ?? "00"}:${minute ?? "00"}:${
    second ?? "00"
  }`;
}

export interface NormalizedDiscountInput {
  name: string;
  code: string | null;
  type: DiscountType;
  value: number;
  minPurchase: number;
  maxDiscount: number | null;
  startAt: string;
  endAt: string;
  isActive: boolean;
}

// Validasi payload dari form admin. Dipakai untuk POST dan PATCH
// (PATCH menggabungkan data lama + perubahan lalu divalidasi ulang).
export function parseDiscountPayload(
  body: Record<string, unknown>
): { data: NormalizedDiscountInput } | { error: string } {
  const name = String(body.name ?? "").trim();

  if (!name) return { error: "Nama diskon wajib diisi." };
  if (name.length > 150) {
    return { error: "Nama diskon maksimal 150 karakter." };
  }

  const rawCode = normalizeVoucherCode(body.code);
  if (rawCode.length > 50) {
    return { error: "Kode voucher maksimal 50 karakter." };
  }
  if (rawCode && !/^[A-Z0-9_-]+$/.test(rawCode)) {
    return {
      error:
        "Kode voucher hanya boleh berisi huruf, angka, tanda minus, atau garis bawah.",
    };
  }

  const type = String(body.type ?? "").toLowerCase();
  if (type !== "percentage" && type !== "nominal") {
    return { error: "Jenis diskon tidak valid." };
  }

  const value = Number(body.value);
  if (!Number.isFinite(value) || value <= 0) {
    return { error: "Besaran diskon harus lebih dari 0." };
  }
  if (type === "percentage" && value > 100) {
    return { error: "Diskon persentase maksimal 100%." };
  }

  const minPurchaseRaw = Number(body.minPurchase ?? 0);
  const minPurchase =
    Number.isFinite(minPurchaseRaw) && minPurchaseRaw > 0
      ? Math.round(minPurchaseRaw)
      : 0;

  const maxDiscountRaw =
    body.maxDiscount === null || body.maxDiscount === undefined
      ? null
      : Number(body.maxDiscount);

  let maxDiscount: number | null = null;
  if (maxDiscountRaw !== null && maxDiscountRaw !== undefined) {
    if (!Number.isFinite(maxDiscountRaw) || maxDiscountRaw < 0) {
      return { error: "Maksimal potongan tidak valid." };
    }
    maxDiscount = maxDiscountRaw > 0 ? Math.round(maxDiscountRaw) : null;
  }

  const startAt = toMysqlDateTime(body.startAt);
  const endAt = toMysqlDateTime(body.endAt);

  if (!startAt) return { error: "Tanggal mulai tidak valid." };
  if (!endAt) return { error: "Tanggal berakhir tidak valid." };

  if (new Date(endAt).getTime() < new Date(startAt).getTime()) {
    return { error: "Tanggal berakhir tidak boleh sebelum tanggal mulai." };
  }

  return {
    data: {
      name,
      code: rawCode || null,
      type,
      value: Math.round(value * 100) / 100,
      minPurchase,
      maxDiscount,
      startAt,
      endAt,
      isActive: body.isActive === undefined ? true : Boolean(body.isActive),
    },
  };
}

// Hitung nominal potongan dari sebuah diskon, dibatasi agar tidak
// melebihi total belanja yang memenuhi syarat.
export function calculateDiscountAmount(
  row: Pick<DiscountRow, "type" | "value" | "max_discount">,
  eligibleTotal: number
): number {
  if (!Number.isFinite(eligibleTotal) || eligibleTotal <= 0) return 0;

  let amount =
    row.type === "percentage"
      ? (eligibleTotal * Number(row.value ?? 0)) / 100
      : Number(row.value ?? 0);

  if (row.max_discount !== null && row.max_discount !== undefined) {
    const cap = Number(row.max_discount);
    if (Number.isFinite(cap) && cap > 0) {
      amount = Math.min(amount, cap);
    }
  }

  return Math.max(0, Math.min(Math.round(amount), Math.round(eligibleTotal)));
}

export function isValidDiscountStatus(status: DiscountStatus): boolean {
  return status === "active";
}

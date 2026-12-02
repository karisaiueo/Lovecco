// Status operasional pesanan yang dikelola admin.
// `delivered` (Selesai) hanya dapat dicapai setelah pembeli mengonfirmasi
// bahwa pesanan sudah diterima (status `arrived`).
export const ORDER_STATUSES = [
  "pending",
  "paid",
  "processing",
  "packing",
  "shipped",
  "arrived",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<
  OrderStatus,
  { id: string; en: string }
> = {
  pending: { id: "Menunggu Pembayaran", en: "Awaiting Payment" },
  paid: { id: "Pembayaran Berhasil", en: "Payment Successful" },
  processing: { id: "Sedang Diproses", en: "Processing" },
  packing: { id: "Sedang Dikemas", en: "Packing" },
  shipped: { id: "Dikirim", en: "Shipped" },
  arrived: {
    id: "Sampai Tujuan / Menunggu Konfirmasi Penerimaan",
    en: "Arrived / Awaiting Delivery Confirmation",
  },
  delivered: { id: "Selesai", en: "Completed" },
  cancelled: { id: "Dibatalkan", en: "Cancelled" },
};

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export function getOrderStatusLabel(
  status: string,
  lang: "id" | "en" = "id"
): string {
  return ORDER_STATUS_LABELS[status as OrderStatus]?.[lang] ?? status;
}

// Label versi Indonesia untuk API & data lama yang tersimpan di database.
export const ORDER_STATUS_LABELS_ID: Record<string, string> =
  Object.fromEntries(
    ORDER_STATUSES.map((status) => [status, ORDER_STATUS_LABELS[status].id])
  );

export const ORDER_STATUS_DESCRIPTIONS: Record<string, string> = {
  pending: "Pesanan dibuat, menunggu pembayaran.",
  paid: "Pembayaran pesanan telah berhasil.",
  processing: "Pesanan sedang diproses.",
  packing: "Pesanan sedang dikemas oleh florist.",
  shipped: "Pesanan sedang dikirim.",
  arrived:
    "Pesanan sampai tujuan, menunggu konfirmasi penerimaan dari pembeli.",
  delivered:
    "Pesanan selesai dan telah dikonfirmasi diterima oleh pembeli.",
  cancelled: "Pesanan dibatalkan.",
};

// Transisi status yang boleh dilakukan admin. Admin tidak dapat menandai
// pesanan menjadi `delivered`; status itu hanya dari konfirmasi pembeli.
export const ADMIN_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ["paid", "cancelled"],
  paid: ["processing", "cancelled"],
  processing: ["packing", "cancelled"],
  packing: ["shipped"],
  shipped: ["arrived"],
  arrived: [],
  delivered: [],
  cancelled: [],
};

export const NEXT_ADMIN_STATUS: Record<string, string | null> = {
  pending: "paid",
  paid: "processing",
  processing: "packing",
  packing: "shipped",
  shipped: "arrived",
  arrived: null,
  delivered: null,
  cancelled: null,
};

export const CANCEL_ALLOWED_STATUSES = ["pending", "paid", "processing"];

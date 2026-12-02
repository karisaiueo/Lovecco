"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  CreditCard,
  Package,
  Trash2,
  Loader2,
  Clock,
  User,
} from "lucide-react";
import { useRouter, useParams } from "next/navigation";

import Sidebar from "../../components/sidebar";
import Navbar from "../../components/navbar";
import { useLang } from "../../../lib/lang";
import { ADMIN_STATUS_TRANSITIONS } from "../../../lib/order-status";

interface Customization {
  size_name: string | null;
  size_quantity: number | null;
  size_price: number;
  flower_name: string | null;
  color_name: string | null;
  flower_price: number;
  card_enabled: boolean;
  card_message: string | null;
  card_price: number;
  wrapping: boolean;
  notes: string | null;
}

interface OrderItem {
  id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  customization: Customization | null;
}

interface StatusHistory {
  id: string;
  status: string;
  status_label: string;
  description: string | null;
  created_at: string;
}

interface OrderDetail {
  id: string;
  order_code: string;
  status: string;
  status_label: string;
  tracking_number: string | null;
  confirmed_at: string | null;
  confirmed_by_name: string | null;
  cancellation_reason: string | null;
  cancelled_by: string | null;
  cancelled_at: string | null;
  full_name: string;
  phone: string;
  address: string;
  city: string;
  postal_code: string;
  subtotal: number;
  card_total: number;
  shipping_cost: number;
  discount: number;
  total: number;
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
  shipping_method: string | null;
  shipping_service_label: string | null;
  shipping_distance_meters: number | null;
  shipping_duration_seconds: number | null;
  shipping_eta_label: string | null;
  shipping_eta_date: string | null;
  shipping_zone_label: string | null;
  shipping_province: string | null;
  shipping_weight_grams: number | null;
  created_at: string;
  updated_at: string;
  user: { id: string; name: string; email: string } | null;
  payment: {
    payment_method: string | null;
    payment_status: string | null;
    amount: number;
    transaction_id: string | null;
    paid_at: string | null;
  } | null;
  items: OrderItem[];
  status_history: StatusHistory[];
}

const TRANSITION_KEYS = ADMIN_STATUS_TRANSITIONS;

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-100/80 border-amber-300 text-amber-800",
  paid: "bg-sky-100/80 border-sky-300 text-sky-800",
  processing: "bg-[#D8B4B4]/60 border-[#D8B4B4] text-[#5A121D]",
  packing: "bg-[#E4C89A]/60 border-[#E4C89A] text-[#694713]",
  shipped: "bg-emerald-100/70 border-emerald-300 text-emerald-800",
  arrived: "bg-violet-100/70 border-violet-300 text-violet-800",
  delivered: "bg-stone-200/80 border-stone-300 text-stone-700",
  cancelled: "bg-red-100/80 border-red-200 text-red-700",
};

export default function OrderDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { lang } = useLang();

  const dict = {
    id: {
      navbarTitle: (code: string) => `Pesanan ${code}`,
      loadingDetail: "Memuat detail pesanan...",
      orderNotFound: "Pesanan tidak ditemukan.",
      backToList: "Kembali ke Daftar Pesanan",
      createdAt: (date: string) => `Dibuat ${date}`,
      deleteButton: "Hapus",
      changeStatus: "Ubah Status:",
      transitions: {
        "pending:paid": "Tandai Pembayaran Berhasil",
        "pending:cancelled": "Batalkan Pesanan",
        "paid:processing": "Proses Pesanan",
        "paid:cancelled": "Batalkan Pesanan",
        "processing:packing": "Kemas Pesanan",
        "processing:cancelled": "Batalkan Pesanan",
        "packing:shipped": "Tandai Dikirim",
        "shipped:arrived": "Tandai Sampai Tujuan",
      } as Record<string, string>,
      itemsTitle: (n: number) => `Items (${n})`,
      qtyLine: (q: number, price: string) => `Qty: ${q} × ${price}`,
      stems: (n: number) => `${n} tangkai`,
      withoutWrapping: "Tanpa Wrapping",
      cardMessage: (msg: string) => `Pesan di card: ${msg}`,
      notesLabel: (notes: string) => `Catatan: ${notes}`,
      statusHistoryTitle: "Riwayat Status",
      latest: "Terkini",
      customerDeliveryTitle: "Pelanggan & Pengiriman",
      recipientName: "Nama Penerima",
      phoneField: "Telepon",
      addressField: "Alamat",
      cityField: "Kota",
      postalCodeField: "Kode Pos",
      coordinatesField: "Koordinat",
      shippingServiceField: "Layanan Pengiriman",
      shippingEtaField: "Estimasi Tiba",
      shippingDistanceField: "Jarak Tempuh",
      shippingZoneField: "Zona",
      shippingProvinceField: "Provinsi",
      shippingWeightField: "Berat Total",
      deliveryNotesField: "Catatan Pengiriman",
      buyerAccount: "Akun pemesan:",
      notesField: "Catatan",
      paymentTitle: "Pembayaran",
      methodField: "Metode",
      paymentStatusField: "Status Pembayaran",
      referenceField: "Referensi",
      subtotalProducts: "Subtotal Produk",
      shippingField: "Ongkir",
      discountField: "Diskon",
      totalField: "Total",
      statusLabels: {
        pending: "Menunggu Pembayaran",
        paid: "Pembayaran Berhasil",
        processing: "Sedang Diproses",
        packing: "Sedang Dikemas",
        shipped: "Dikirim",
        arrived: "Sampai Tujuan / Menunggu Konfirmasi Penerimaan",
        delivered: "Selesai",
        cancelled: "Dibatalkan",
      } as Record<string, string>,
      paymentStatuses: {
        paid: "Lunas",
        pending: "Menunggu",
        failed: "Gagal",
      } as Record<string, string>,
      cancelOrderConfirm: (code: string) =>
        `Batalkan pesanan ${code}? Aksi ini tidak dapat dibatalkan.`,
      confirmStatusTitle: "Ubah Status Pesanan?",
      confirmStatusBody: (from: string, to: string) =>
        `Status akan diubah dari "${from}" menjadi "${to}".`,
      confirmStatusAction: "Ya, Perbarui Status",
      cancelledInfoTitle: "Alasan Pembatalan",
      cancelledByLabel: "Oleh",
      errorUpdateStatus: "Gagal memperbarui status.",
      errorLoadDetail: "Gagal mengambil detail pesanan.",
      trackingTitle: "Nomor Resi",
      trackingPlaceholder: "Masukkan nomor resi pengiriman",
      saveTracking: "Simpan Resi",
      savingTracking: "Menyimpan...",
      trackingSaved: "Nomor resi berhasil disimpan.",
      errorSaveTracking: "Gagal menyimpan nomor resi.",
      confirmedTitle: "Konfirmasi Penerimaan",
      confirmedAt: "Dikonfirmasi pada",
      confirmedBy: "Dikonfirmasi oleh",
      awaitingConfirmation:
        "Menunggu pembeli mengonfirmasi bahwa pesanan sudah diterima.",
      deleteTitle: "Hapus Pesanan?",
      deleteBody: (code: string) =>
        `Pesanan ${code} akan dihapus permanen beserta item, pembayaran, dan riwayatnya. Tindakan ini tidak dapat dibatalkan.`,
      cancel: "Batal",
      deleting: "Menghapus...",
      delete: "Hapus",
    },
    en: {
      navbarTitle: (code: string) => `Order ${code}`,
      loadingDetail: "Loading order details...",
      orderNotFound: "Order not found.",
      backToList: "Back to Orders",
      createdAt: (date: string) => `Created ${date}`,
      deleteButton: "Delete",
      changeStatus: "Change Status:",
      transitions: {
        "pending:paid": "Mark Payment Successful",
        "pending:cancelled": "Cancel Order",
        "paid:processing": "Process Order",
        "paid:cancelled": "Cancel Order",
        "processing:packing": "Pack Order",
        "processing:cancelled": "Cancel Order",
        "packing:shipped": "Mark Shipped",
        "shipped:arrived": "Mark Arrived",
      } as Record<string, string>,
      itemsTitle: (n: number) => `Items (${n})`,
      qtyLine: (q: number, price: string) => `Qty: ${q} × ${price}`,
      stems: (n: number) => `${n} stems`,
      withoutWrapping: "Without Wrapping",
      cardMessage: (msg: string) => `Card message: ${msg}`,
      notesLabel: (notes: string) => `Notes: ${notes}`,
      statusHistoryTitle: "Status History",
      latest: "Latest",
      customerDeliveryTitle: "Customer & Delivery",
      recipientName: "Recipient Name",
      phoneField: "Phone",
      addressField: "Address",
      cityField: "City",
      postalCodeField: "Postal Code",
      coordinatesField: "Coordinates",
      shippingServiceField: "Shipping Service",
      shippingEtaField: "Estimated Arrival",
      shippingDistanceField: "Distance",
      shippingZoneField: "Zone",
      shippingProvinceField: "Province",
      shippingWeightField: "Total Weight",
      deliveryNotesField: "Delivery Notes",
      buyerAccount: "Ordered by:",
      notesField: "Notes",
      paymentTitle: "Payment",
      methodField: "Method",
      paymentStatusField: "Payment Status",
      referenceField: "Reference",
      subtotalProducts: "Product Subtotal",
      shippingField: "Shipping",
      discountField: "Discount",
      totalField: "Total",
      statusLabels: {
        pending: "Awaiting Payment",
        paid: "Payment Successful",
        processing: "Processing",
        packing: "Packing",
        shipped: "Shipped",
        arrived: "Arrived / Awaiting Confirmation",
        delivered: "Completed",
        cancelled: "Cancelled",
      } as Record<string, string>,
      paymentStatuses: {
        paid: "Paid",
        pending: "Pending",
        failed: "Failed",
      } as Record<string, string>,
      cancelOrderConfirm: (code: string) =>
        `Cancel order ${code}? This action cannot be undone.`,
      confirmStatusTitle: "Change Order Status?",
      confirmStatusBody: (from: string, to: string) =>
        `Status will be changed from "${from}" to "${to}".`,
      confirmStatusAction: "Yes, Update Status",
      cancelledInfoTitle: "Cancellation Reason",
      cancelledByLabel: "By",
      errorUpdateStatus: "Failed to update status.",
      errorLoadDetail: "Failed to load order details.",
      trackingTitle: "Tracking Number",
      trackingPlaceholder: "Enter the shipment tracking number",
      saveTracking: "Save Tracking",
      savingTracking: "Saving...",
      trackingSaved: "Tracking number saved successfully.",
      errorSaveTracking: "Failed to save tracking number.",
      confirmedTitle: "Delivery Confirmation",
      confirmedAt: "Confirmed on",
      confirmedBy: "Confirmed by",
      awaitingConfirmation:
        "Waiting for the customer to confirm the order has been received.",
      deleteTitle: "Delete Order?",
      deleteBody: (code: string) =>
        `Order ${code} will be permanently deleted along with its items, payment, and history. This action cannot be undone.`,
      cancel: "Cancel",
      deleting: "Deleting...",
      delete: "Delete",
    },
  };

  const t = dict[lang];

  const [activeMenu, setActiveMenu] = useState("orders");

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusTarget, setStatusTarget] = useState<string | null>(null);

  async function fetchOrder() {
    if (!params?.id) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/admin/orders/${params.id}`, {
        cache: "no-store",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || t.errorLoadDetail);
      }

      setOrder(data.data ?? null);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.id]);

  const handleStatus = (status: string) => {
    if (!order || updating) return;
    if (status === order.status) return;
    setStatusTarget(status);
  };

  const confirmStatusChange = async () => {
    if (!order || !statusTarget || updating) return;

    const status = statusTarget;
    setStatusTarget(null);
    setUpdating(status);

    try {
      const res = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || t.errorUpdateStatus);
      }

      await fetchOrder();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setUpdating(null);
    }
  };



  const handleDelete = async () => {
    if (!order || deleting) return;

    setDeleting(true);

    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ confirmed: true }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || t.errorLoadDetail);
      }

      setConfirmDelete(false);
      router.push("/admin/orders");
    } catch (err: any) {
      alert(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (value: string) => {
    if (!value) return "-";

    const date = new Date(value);

    if (isNaN(date.getTime())) return value;

    return date.toLocaleString(lang === "id" ? "id-ID" : "en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatIDR = (value: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(value || 0);

  const formatDistance = (value: number | null) => {
    if (value == null) return "-";
    if (value < 1000) return `${value} m`;
    return `${new Intl.NumberFormat(lang === "id" ? "id-ID" : "en-US", {
      maximumFractionDigits: 1,
    }).format(value / 1000)} km`;
  };

  const formatWeight = (value: number | null) => {
    if (value == null) return "-";
    if (value < 1000) return `${value} g`;
    return `${new Intl.NumberFormat(lang === "id" ? "id-ID" : "en-US", {
      maximumFractionDigits: 2,
    }).format(value / 1000)} kg`;
  };

  const statusLabel = (key: string, fallback: string) =>
    t.statusLabels[key] ?? fallback;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFFBEF] text-[#5A121D] font-poppins flex flex-col md:flex-row overflow-hidden">
        <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />
        <div className="flex-1 flex items-center justify-center text-xs text-[#2a2a2a]">
          {t.loadingDetail}
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#FFFBEF] text-[#5A121D] font-poppins flex flex-col md:flex-row overflow-hidden">
        <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-xs text-[#2a2a2a] p-6">
          <p>{error || t.orderNotFound}</p>
          <button
            onClick={() => router.push("/admin/orders")}
            className="px-4 py-2 bg-[#5A121D] text-white rounded-xl text-xs font-medium cursor-pointer"
          >
            {t.backToList}
          </button>
        </div>
      </div>
    );
  }

  const allowedTransitionKeys = (TRANSITION_KEYS[order.status] ?? []).filter(
    (key) =>
      !(
        key === "cancelled" &&
        order.status === "paid" &&
        order.payment?.payment_method === "qris"
      )
  );

  return (
    <div className="min-h-screen bg-[#FFFBEF] text-[#5A121D] font-poppins flex flex-col md:flex-row overflow-hidden">
      <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />

      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        <div className="bg-[#FFFBEF]/90 backdrop-blur-md px-6 md:px-8 pt-4 md:pt-5 z-25 sticky top-0">
          <Navbar title={t.navbarTitle(order.order_code)} />
        </div>

        <motion.main
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex-1 px-6 md:px-8 pb-12 overflow-y-auto"
        >
          {/* HEADER */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.push("/admin/orders")}
                className="w-9 h-9 flex items-center justify-center rounded-xl bg-[#F5EFE0]/60 border border-[#E8E2D5] text-[#5A121D] hover:bg-[#D8B4B4]/30 transition cursor-pointer"
              >
                <ArrowLeft size={16} />
              </button>

              <div>
                <h2 className="font-cormorant-garamond text-3xl font-normal text-[#5A121D] mb-1">
                  {order.order_code}
                </h2>
                <p className="text-xs text-[#2a2a2a]">
                  {t.createdAt(formatDate(order.created_at))} ·{" "}
                  {order.payment?.payment_method?.toUpperCase() ?? "-"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`inline-block px-3 py-1 rounded-full text-[10px] font-medium border ${
                  STATUS_BADGE[order.status] ?? STATUS_BADGE.pending
                }`}
              >
                {statusLabel(order.status, order.status_label)}
              </span>

              <button
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-xl text-xs text-[#2a2a2a] hover:text-rose-600 hover:bg-rose-100/50 transition cursor-pointer"
              >
                <Trash2 size={13} />
                {t.deleteButton}
              </button>
            </div>
          </div>

          {/* STATUS TRANSITION BUTTONS */}
          {allowedTransitionKeys.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 mb-8">
              <p className="text-xs text-[#2a2a2a] font-medium mr-1">
                {t.changeStatus}
              </p>

              {allowedTransitionKeys.map((key) => (
                <button
                  key={key}
                  onClick={() => handleStatus(key)}
                  disabled={updating !== null}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition cursor-pointer disabled:opacity-60 ${
                    key === "cancelled"
                      ? "bg-rose-600 text-white hover:bg-rose-700"
                      : key === "processing"
                      ? "bg-[#D8B4B4]/60 text-[#5A121D] hover:bg-[#D8B4B4]/80"
                      : key === "shipped"
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "bg-[#5A121D] text-white hover:bg-[#400c14]"
                  }`}
                >
                  {updating === key && (
                    <Loader2 size={13} className="animate-spin" />
                  )}
                  {t.transitions[`${order.status}:${key}`] ?? key}
                </button>
              ))}
            </div>
          )}

          {order.status === "cancelled" &&
            order.cancellation_reason && (
            <div className="flex items-start gap-3 mb-8 bg-rose-50 border border-rose-200 rounded-2xl p-4">
              <Trash2 size={16} className="text-rose-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-semibold text-rose-700 mb-0.5">
                  {t.cancelledInfoTitle}
                </p>
                <p className="text-xs text-[#2a2a2a]">
                  {order.cancellation_reason}
                </p>
                {(order.cancelled_at || order.cancelled_by) && (
                  <p className="text-[10px] text-[#2a2a2a]/70 mt-1">
                    {order.cancelled_at
                      ? `${formatDate(order.cancelled_at)}`
                      : ""}
                    {order.cancelled_by
                      ? ` · ${t.cancelledByLabel}: ${order.cancelled_by}`
                      : ""}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* KIRI — ITEMS + STATUS */}
            <div className="lg:col-span-7 space-y-6">
              {/* ITEMS */}
              <section className="bg-[#F5EFE0]/50 border border-[#E8E2D5] rounded-2xl p-5 sm:p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-9 h-9 rounded-full bg-[#5A121D]/10 flex items-center justify-center text-[#5A121D]">
                    <Package size={17} />
                  </div>
                  <div>
                    <h3 className="font-cormorant-garamond text-xl text-[#5A121D]">
                      {t.itemsTitle(order.items.length)}
                    </h3>
                  </div>
                </div>

                <div className="space-y-4">
                  {order.items.map((item) => {
                    const cust = item.customization;

                    return (
                      <div
                        key={item.id}
                        className="bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl p-4"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-xs font-semibold text-[#5A121D]">
                            {item.product_name}
                          </p>
                          <p className="text-xs font-semibold text-[#5A121D]">
                            {formatIDR(item.subtotal)}
                          </p>
                        </div>

                        <p className="text-[10px] text-[#2a2a2a] mb-2">
                          {t.qtyLine(item.quantity, formatIDR(item.unit_price))}
                        </p>

                        {cust && (
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {cust.size_name && (
                              <span className="px-2 py-0.5 bg-[#D8B4B4]/30 rounded-full text-[9px] text-[#5A121D]">
                                {cust.size_name}
                                {cust.size_quantity
                                  ? ` · ${t.stems(cust.size_quantity)}`
                                  : ""}
                              </span>
                            )}
                            {cust.flower_name && (
                              <span className="px-2 py-0.5 bg-[#D8B4B4]/30 rounded-full text-[9px] text-[#5A121D]">
                                {cust.flower_name}
                              </span>
                            )}
                            {cust.color_name && (
                              <span className="px-2 py-0.5 bg-[#D8B4B4]/30 rounded-full text-[9px] text-[#5A121D]">
                                {cust.color_name}
                              </span>
                            )}
                            {cust.card_enabled && (
                              <span className="px-2 py-0.5 bg-[#B4D8C2]/60 rounded-full text-[9px] text-[#1F5434]">
                                Card
                              </span>
                            )}
                            <span className="px-2 py-0.5 bg-[#EAE1D0] rounded-full text-[9px] text-[#6B625E]">
                              {cust.wrapping
                                ? "Wrapping"
                                : t.withoutWrapping}
                            </span>
                          </div>
                        )}

                        {cust?.card_enabled && cust.card_message && (
                          <p className="text-[10px] italic text-[#2a2a2a] mt-2 bg-[#F5EFE0]/60 rounded-lg p-2 whitespace-pre-line">
                            {t.cardMessage(cust.card_message)}
                          </p>
                        )}

                        {cust?.notes && (
                          <p className="text-[10px] text-[#2a2a2a] mt-1.5 bg-[#F5EFE0]/60 rounded-lg p-2">
                            {t.notesLabel(cust.notes)}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* RIWAYAT STATUS */}
              <section className="bg-[#F5EFE0]/50 border border-[#E8E2D5] rounded-2xl p-5 sm:p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-9 h-9 rounded-full bg-[#5A121D]/10 flex items-center justify-center text-[#5A121D]">
                    <Clock size={17} />
                  </div>
                  <div>
                    <h3 className="font-cormorant-garamond text-xl text-[#5A121D]">
                      {t.statusHistoryTitle}
                    </h3>
                  </div>
                </div>

                <div className="relative pl-5 border-l border-[#E8E2D5] ml-2 space-y-4">
                  {[...order.status_history].reverse().map((h, idx) => {
                    const isLatest = idx === 0;

                    return (
                      <div key={h.id} className="relative">
                        <span
                          className={`absolute -left-[26px] top-0.5 w-3 h-3 rounded-full border-2 border-[#FFFBEF] ${
                            isLatest ? "bg-[#5A121D]" : "bg-[#D8B4B4]"
                          }`}
                        />

                        <p className="text-xs font-semibold text-[#5A121D]">
                          {statusLabel(h.status, h.status_label)}
                          {isLatest && (
                            <span className="ml-2 text-[9px] text-[#B45309] font-medium">
                              {t.latest}
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-[#2a2a2a]">
                          {formatDate(h.created_at)}
                          {h.description ? ` · ${h.description}` : ""}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* KANAN — INFO + SUMMARY */}
            <div className="lg:col-span-5 space-y-6">
              {/* INFORMASI PELANGGAN */}
              <section className="bg-[#F5EFE0]/50 border border-[#E8E2D5] rounded-2xl p-5 sm:p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-9 h-9 rounded-full bg-[#5A121D]/10 flex items-center justify-center text-[#5A121D]">
                    <User size={17} />
                  </div>
                  <div>
                    <h3 className="font-cormorant-garamond text-xl text-[#5A121D]">
                      {t.customerDeliveryTitle}
                    </h3>
                  </div>
                </div>

                <div className="space-y-3 text-xs text-[#2a2a2a]">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70 mb-0.5">
                      {t.recipientName}
                    </p>
                    <p className="font-medium text-[#5A121D]">
                      {order.full_name}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70 mb-0.5">
                      {t.phoneField}
                    </p>
                    <p className="font-medium text-[#5A121D]">{order.phone}</p>
                  </div>

                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70 mb-0.5">
                      {t.addressField}
                    </p>
                    <p>{order.address}</p>
                  </div>

                  <div className="flex gap-4">
                    <div className="flex-1">
                      <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70 mb-0.5">
                        {t.cityField}
                      </p>
                      <p className="font-medium text-[#5A121D]">{order.city}</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70 mb-0.5">
                        {t.postalCodeField}
                      </p>
                      <p className="font-medium text-[#5A121D]">
                        {order.postal_code}
                      </p>
                    </div>
                  </div>

                  {order.latitude != null && order.longitude != null && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70 mb-0.5">
                        {t.coordinatesField}
                      </p>
                      <p className="font-medium text-[#5A121D]">
                        {Number(order.latitude).toFixed(6)},{" "}
                        {Number(order.longitude).toFixed(6)}
                      </p>
                    </div>
                  )}

                  {(order.shipping_service_label ||
                    order.shipping_method ||
                    order.shipping_eta_label ||
                    order.shipping_distance_meters != null) && (
                    <div className="pt-3 border-t border-[#E8E2D5] space-y-2">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70 mb-0.5">
                          {t.shippingServiceField}
                        </p>
                        <p className="font-medium text-[#5A121D]">
                          {order.shipping_service_label ??
                            order.shipping_method ??
                            "-"}
                        </p>
                      </div>

                      <div className="flex gap-4">
                        <div className="flex-1">
                          <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70 mb-0.5">
                            {t.shippingEtaField}
                          </p>
                          <p className="font-medium text-[#5A121D]">
                            {order.shipping_eta_label ?? "-"}
                          </p>
                        </div>
                        <div className="flex-1">
                          <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70 mb-0.5">
                            {t.shippingDistanceField}
                          </p>
                          <p className="font-medium text-[#5A121D]">
                            {formatDistance(order.shipping_distance_meters)}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-4">
                        <div className="flex-1">
                          <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70 mb-0.5">
                            {t.shippingZoneField}
                          </p>
                          <p className="font-medium text-[#5A121D]">
                            {order.shipping_zone_label ?? "-"}
                          </p>
                        </div>
                        <div className="flex-1">
                          <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70 mb-0.5">
                            {t.shippingWeightField}
                          </p>
                          <p className="font-medium text-[#5A121D]">
                            {formatWeight(order.shipping_weight_grams)}
                          </p>
                        </div>
                      </div>

                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70 mb-0.5">
                          {t.shippingProvinceField}
                        </p>
                        <p className="font-medium text-[#5A121D]">
                          {order.shipping_province ?? "-"}
                        </p>
                      </div>
                    </div>
                  )}

                  {order.user && (
                    <div className="pt-3 border-t border-[#E8E2D5]">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70">
                          {t.buyerAccount}
                        </span>
                        <span className="font-medium text-[#5A121D]">
                          {order.user.name || order.user.email}
                        </span>
                      </div>
                    </div>
                  )}

                  {order.notes && (
                    <div className="pt-3 border-t border-[#E8E2D5]">
                      <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]/70 mb-0.5">
                        {order.shipping_service_label ||
                        order.shipping_method
                          ? t.deliveryNotesField
                          : t.notesField}
                      </p>
                      <p>{order.notes}</p>
                    </div>
                  )}
                </div>
              </section>

              {/* PEMBAYARAN */}
              <section className="bg-[#F5EFE0]/50 border border-[#E8E2D5] rounded-2xl p-5 sm:p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-9 h-9 rounded-full bg-[#5A121D]/10 flex items-center justify-center text-[#5A121D]">
                    <CreditCard size={17} />
                  </div>
                  <div>
                    <h3 className="font-cormorant-garamond text-xl text-[#5A121D]">
                      {t.paymentTitle}
                    </h3>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#2a2a2a]">{t.methodField}</span>
                    <span className="font-semibold uppercase text-[#5A121D]">
                      {order.payment?.payment_method ?? "-"}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-[#2a2a2a]">{t.paymentStatusField}</span>
                    <span
                      className={`font-semibold ${
                        order.payment?.payment_status === "paid"
                          ? "text-emerald-700"
                          : order.payment?.payment_status === "failed"
                          ? "text-rose-600"
                          : "text-[#B45309]"
                      }`}
                    >
                      {order.payment?.payment_status
                        ? t.paymentStatuses[order.payment.payment_status] ??
                          order.payment.payment_status
                        : "-"}
                    </span>
                  </div>

                  {order.payment?.transaction_id && (
                    <div className="flex justify-between">
                      <span className="text-[#2a2a2a]">{t.referenceField}</span>
                      <span className="font-semibold text-[#5A121D]">
                        {order.payment.transaction_id}
                      </span>
                    </div>
                  )}

                  <div className="pt-3 border-t border-[#E8E2D5] space-y-1.5 mt-3">
                    <div className="flex justify-between">
                      <span className="text-[#2a2a2a]">
                        {t.subtotalProducts}
                      </span>
                      <span className="text-[#5A121D]">
                        {formatIDR(order.subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#2a2a2a]">Card</span>
                      <span className="text-[#5A121D]">
                        {formatIDR(order.card_total)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#2a2a2a]">{t.shippingField}</span>
                      <span className="text-[#5A121D]">
                        {formatIDR(order.shipping_cost)}
                      </span>
                    </div>
                    {order.discount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#2a2a2a]">
                          {t.discountField}
                        </span>
                        <span className="text-rose-600">
                          -{formatIDR(order.discount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-2 border-t border-[#E8E2D5]">
                      <span className="font-semibold text-[#2a2a2a]">
                        {t.totalField}
                      </span>
                      <span className="font-bold text-lg text-[#5A121D]">
                        {formatIDR(order.total)}
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </motion.main>
      </div>

      {/* MODAL KONFIRMASI STATUS */}
      <AnimatePresence>
        {statusTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={() => setStatusTarget(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FFFBEF] rounded-2xl p-6 w-full max-w-sm shadow-xl text-center"
            >
              <div className="w-12 h-12 rounded-full bg-[#F5EFE0] text-[#5A121D] flex items-center justify-center mx-auto mb-4">
                <Package size={20} />
              </div>

              <h3 className="font-cormorant-garamond text-xl font-semibold text-[#5A121D] mb-2">
                {t.confirmStatusTitle}
              </h3>

              <p className="text-xs text-[#2a2a2a] mb-6">
                {t.confirmStatusBody(
                  statusLabel(order.status, order.status_label),
                  statusLabel(statusTarget, statusTarget),
                )}
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => setStatusTarget(null)}
                  className="flex-1 py-2.5 border border-[#E8E2D5] rounded-xl text-xs font-medium text-[#5A121D] hover:bg-[#F5EFE0] transition cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  onClick={confirmStatusChange}
                  className="flex-1 py-2.5 rounded-xl text-xs font-medium text-white bg-[#5A121D] hover:bg-[#400c14] transition cursor-pointer"
                >
                  {t.confirmStatusAction}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL HAPUS */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={() => !deleting && setConfirmDelete(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FFFBEF] rounded-2xl p-6 w-full max-w-sm shadow-xl text-center"
            >
              <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
                <Trash2 size={20} />
              </div>

              <h3 className="font-cormorant-garamond text-xl font-semibold text-[#5A121D] mb-2">
                {t.deleteTitle}
              </h3>

              <p className="text-xs text-[#2a2a2a] mb-6">
                {t.deleteBody(order.order_code)}
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmDelete(false)}
                  disabled={deleting}
                  className="flex-1 py-2.5 border border-[#E8E2D5] rounded-xl text-xs font-medium text-[#5A121D] hover:bg-[#F5EFE0] transition cursor-pointer disabled:opacity-50"
                >
                  {t.cancel}
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex-1 py-2.5 rounded-xl text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 transition cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
                >
                  {deleting && <Loader2 size={14} className="animate-spin" />}
                  {deleting ? t.deleting : t.delete}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
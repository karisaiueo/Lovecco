"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  Hourglass,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  ChevronDown,
  Eye,
  Trash2,
  Loader2,
  Package,
  FileDown,
} from "lucide-react";
import { useRouter } from "next/navigation";

import Sidebar from "../components/sidebar";
import Navbar from "../components/navbar";
import { useLang } from "../../lib/lang";
import {
  CANCEL_ALLOWED_STATUSES,
  NEXT_ADMIN_STATUS,
  ORDER_STATUSES,
} from "../../lib/order-status";

const STATUS_ORDER = ORDER_STATUSES.filter((status) => status !== "cancelled");

const STATUS_FILTER_KEYS = ["", ...ORDER_STATUSES];

const CANCEL_ALLOWED: string[] = [...CANCEL_ALLOWED_STATUSES];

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

interface OrderRow {
  id: string;
  order_code: string;
  full_name: string;
  phone: string;
  city: string;
  total: number;
  status: string;
  status_label: string;
  created_at: string;
  payment_method: string | null;
  payment_status: string | null;
  shipping_cost: number;
  shipping_method: string | null;
  shipping_service_label: string | null;
  shipping_distance_meters: number | null;
  shipping_eta_label: string | null;
  shipping_weight_grams: number | null;
  user: { id: string; name: string; email: string } | null;
}

const PAGE_SIZE = 10;

export default function OrderManagementPage() {
  const router = useRouter();
  const { lang } = useLang();

  const dict = {
    id: {
      navbarTitle: "Pesanan",
      pageTitle: "Manajemen Pesanan",
      pageSubtitle: "Kelola dan proses pesanan pelanggan.",
      totalOrders: "Total Pesanan",
      pendingLabel: "Menunggu Pembayaran",
      processingLabel: "Sedang Dikemas",
      deliveredLabel: "Selesai",
      allStatuses: "Semua Status",
      statusLabels: {
        "": "Semua Status",
        pending: "Menunggu Pembayaran",
        paid: "Pembayaran Berhasil",
        processing: "Sedang Diproses",
        packing: "Sedang Dikemas",
        shipped: "Dikirim",
        arrived: "Sampai Tujuan / Menunggu Konfirmasi Penerimaan",
        delivered: "Selesai",
        cancelled: "Dibatalkan",
      } as Record<string, string>,
      searchPlaceholder: "Cari ID Pesanan atau Pembeli...",
      search: "Cari",
      thOrderId: "ID Pesanan",
      thCustomer: "Pembeli",
      thDateTime: "Tanggal & Waktu",
      thPayment: "Pembayaran",
      thShipping: "Pengiriman",
      thTotal: "Total",
      thStatus: "Status",
      thActions: "Aksi",
      loadingOrders: "Memuat pesanan...",
      noOrders: "Tidak ada pesanan ditemukan.",
      titleViewDetail: "Lihat Detail",
      titleDeleteOrder: "Hapus Pesanan",
      showing: (from: number, to: number, total: number) =>
        `Menampilkan ${from} sampai ${to} dari ${total} pesanan`,
      deleteTitle: "Hapus Pesanan?",
      deleteBody: (code: string, name: string) =>
        `Pesanan ${code} milik ${name} akan dihapus permanen bersama item dan riwayatnya. Tindakan ini tidak dapat dibatalkan.`,
      cancel: "Batal",
      deleting: "Menghapus...",
      delete: "Hapus",
      cancelOrderConfirm: (code: string) =>
        `Batalkan pesanan ${code}? Aksi ini tidak dapat dibatalkan.`,
      errorLoadOrders: "Gagal mengambil pesanan.",
      errorDeleteOrder: "Gagal menghapus pesanan.",
      errorUpdateStatus: "Gagal memperbarui status.",
      confirmStatusTitle: "Ubah Status Pesanan?",
      confirmStatusBody: (code: string, from: string, to: string) =>
        `Pesanan ${code} akan diubah dari "${from}" menjadi "${to}".`,
      confirmStatusAction: "Ya, Perbarui Status",
      exportPdf: "Unduh PDF",
      exporting: "Menyiapkan...",
      exportTitle: "Unduh laporan transaksi sebagai PDF",
      exportEmpty: "Tidak ada pesanan untuk diekspor pada filter ini.",
      exportError: "Gagal membuat laporan PDF. Coba lagi.",
    },
    en: {
      navbarTitle: "Orders",
      pageTitle: "Order Management",
      pageSubtitle: "Manage and process customer orders.",
      totalOrders: "Total Orders",
      pendingLabel: "Awaiting Payment",
      processingLabel: "Packing",
      deliveredLabel: "Completed",
      allStatuses: "All Statuses",
      statusLabels: {
        "": "All Statuses",
        pending: "Awaiting Payment",
        paid: "Payment Successful",
        processing: "Processing",
        packing: "Packing",
        shipped: "Shipped",
        arrived: "Arrived / Awaiting Confirmation",
        delivered: "Completed",
        cancelled: "Cancelled",
      } as Record<string, string>,
      searchPlaceholder: "Search Order ID or Customer...",
      search: "Search",
      thOrderId: "Order ID",
      thCustomer: "Customer",
      thDateTime: "Date & Time",
      thPayment: "Payment",
      thShipping: "Shipping",
      thTotal: "Total",
      thStatus: "Status",
      thActions: "Actions",
      loadingOrders: "Loading orders...",
      noOrders: "No orders found.",
      titleViewDetail: "View Details",
      titleDeleteOrder: "Delete Order",
      showing: (from: number, to: number, total: number) =>
        `Showing ${from} to ${to} of ${total} orders`,
      deleteTitle: "Delete Order?",
      deleteBody: (code: string, name: string) =>
        `Order ${code} from ${name} will be permanently deleted along with its items and history. This action cannot be undone.`,
      cancel: "Cancel",
      deleting: "Deleting...",
      delete: "Delete",
      cancelOrderConfirm: (code: string) =>
        `Cancel order ${code}? This action cannot be undone.`,
      errorLoadOrders: "Failed to load orders.",
      errorDeleteOrder: "Failed to delete order.",
      errorUpdateStatus: "Failed to update status.",
      confirmStatusTitle: "Change Order Status?",
      confirmStatusBody: (code: string, from: string, to: string) =>
        `Order ${code} will be changed from "${from}" to "${to}".`,
      confirmStatusAction: "Yes, Update Status",
      exportPdf: "Download PDF",
      exporting: "Preparing...",
      exportTitle: "Download the transaction report as PDF",
      exportEmpty: "There are no orders to export with this filter.",
      exportError: "Failed to generate the PDF report. Please try again.",
    },
  };

  const t = dict[lang];

  const [activeMenu, setActiveMenu] = useState("orders");

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    paid: 0,
    processing: 0,
    packing: 0,
    shipped: 0,
    arrived: 0,
    delivered: 0,
    cancelled: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<OrderRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [statusTarget, setStatusTarget] = useState<{
    order: OrderRow;
    target: string;
  } | null>(null);

  async function fetchOrders() {
    setLoading(true);

    try {
      const params = new URLSearchParams();

      if (statusFilter) params.set("status", statusFilter);

      const q = search.trim();
      if (q) params.set("q", q);

      const res = await fetch(`/api/admin/orders?${params.toString()}`, {
        cache: "no-store",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || t.errorLoadOrders);
      }

      setOrders(Array.isArray(data.data) ? data.data : []);
      setStats(data.stats || {});
    } catch (error: any) {
      console.error("Gagal ambil orders:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const applySearch = () => {
    setPage(1);
    fetchOrders();
  };

  // Ekspor laporan transaksi ke PDF. Data yang diekspor adalah seluruh
  // hasil filter saat ini, bukan hanya 10 baris pada halaman tabel.
  const handleExportPdf = async () => {
    if (exporting || loading) return;

    if (orders.length === 0) {
      alert(t.exportEmpty);
      return;
    }

    setExporting(true);

    try {
      const { downloadTransactionReportPdf } = await import(
        "./transaction-report-pdf"
      );

      await downloadTransactionReportPdf({
        orders,
        lang,
        statusLabel: t.statusLabels[statusFilter] ?? t.allStatuses,
        searchTerm: search.trim(),
        statusLabels: t.statusLabels,
      });
    } catch (error) {
      console.error("Gagal membuat laporan transaksi PDF:", error);
      alert(t.exportError);
    } finally {
      setExporting(false);
    }
  };

  const filteredCount = orders.length;
  const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));
  const pagedOrders = orders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;

    setDeleting(true);

    try {
      const res = await fetch(`/api/admin/orders/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ confirmed: true }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || t.errorDeleteOrder);
      }

      setDeleteTarget(null);
      await fetchOrders();
    } catch (error: any) {
      console.error("Gagal hapus order:", error);
      alert(error.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleQuickStatus = async (order: OrderRow, target: string) => {
    if (!order || target === order.status || updatingId) return;

    setUpdatingId(order.id);

    try {
      const res = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: target }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || t.errorUpdateStatus);
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? { ...o, status: target, status_label: t.statusLabels[target] ?? target }
            : o
        )
      );

      setStats((prev) => {
        const next = { ...prev };

        if ((prev as Record<string, number>)[order.status] !== undefined) {
          (next as Record<string, number>)[order.status] = Math.max(
            0,
            (next as Record<string, number>)[order.status] - 1
          );
        }

        if ((next as Record<string, number>)[target] !== undefined) {
          (next as Record<string, number>)[target] += 1;
        }

        return next;
      });
    } catch (error: any) {
      alert(error.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStatusAction = (order: OrderRow, target: string) => {
    if (updatingId) return;
    if (!order || target === order.status) return;

    if (NEXT_ADMIN_STATUS[order.status] !== target && target !== "cancelled") {
      return;
    }

    if (target === "cancelled" && !CANCEL_ALLOWED.includes(order.status)) {
      return;
    }

    if (
      target === "cancelled" &&
      order.status === "paid" &&
      order.payment_method === "qris"
    ) {
      return;
    }

    setStatusTarget({ order, target });
  };

  const confirmStatusChange = async () => {
    if (!statusTarget || updatingId) return;

    const { order, target } = statusTarget;
    setStatusTarget(null);
    setUpdatingId(order.id);

    try {
      const res = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: target }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || t.errorUpdateStatus);
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? { ...o, status: target, status_label: t.statusLabels[target] ?? target }
            : o
        )
      );

      setStats((prev) => {
        const next = { ...prev };

        if ((prev as Record<string, number>)[order.status] !== undefined) {
          (next as Record<string, number>)[order.status] = Math.max(
            0,
            (next as Record<string, number>)[order.status] - 1
          );
        }

        if ((next as Record<string, number>)[target] !== undefined) {
          (next as Record<string, number>)[target] += 1;
        }

        return next;
      });
    } catch (error: any) {
      alert(error.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const initials = (name: string) =>
    name
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase();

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

  return (
    <div className="min-h-screen bg-[#FFFBEF] text-[#5A121D] font-poppins flex flex-col md:flex-row overflow-hidden">
      {/* 1. Sidebar Kiri */}
      <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />

      {/* 2. Area Konten Kanan */}
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        {/* Navbar Fixed di Atas */}
        <div className="bg-[#FFFBEF]/90 backdrop-blur-md px-6 md:px-8 pt-4 md:pt-5 z-25 sticky top-0">
          <Navbar title={t.navbarTitle} />
        </div>

        <motion.main
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex-1 px-6 md:px-8 pb-12 overflow-y-auto"
        >
          {/* Header Title */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
            </div>
          </div>

          {/* 4 Statistik Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4"
            >
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#5A121D] flex-shrink-0">
                <FileText size={20} />
              </div>
              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">{t.totalOrders}</p>
                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : stats.total}
                </h3>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.15 }}
              className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4"
            >
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#B45309] flex-shrink-0">
                <Hourglass size={20} />
              </div>
              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">{t.pendingLabel}</p>
                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : stats.pending}
                </h3>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4"
            >
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#047857] flex-shrink-0">
                <Package size={20} />
              </div>
              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">{t.processingLabel}</p>
                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : stats.packing}
                </h3>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.25 }}
              className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4"
            >
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#5A121D] flex-shrink-0">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">{t.deliveredLabel}</p>
                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : stats.delivered}
                </h3>
              </div>
            </motion.div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-6">
            <div className="relative">
              <button
                onClick={() => setIsFilterOpen((v) => !v)}
                className="flex items-center justify-between gap-4 px-4 py-2 bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-xl text-xs text-[#5A121D] font-medium cursor-pointer min-w-40"
              >
                <span>
                  {t.statusLabels[statusFilter] ?? t.allStatuses}
                </span>
                <ChevronDown size={14} />
              </button>

              {isFilterOpen && (
                <div className="absolute left-0 mt-2 w-44 bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl shadow-lg overflow-hidden z-20">
                  {STATUS_FILTER_KEYS.map((key) => (
                    <button
                      key={key}
                      onClick={() => {
                        setStatusFilter(key);
                        setPage(1);
                        setIsFilterOpen(false);
                      }}
                      className={`block w-full text-left px-4 py-2 text-xs font-poppins transition cursor-pointer ${
                        statusFilter === key
                          ? "bg-[#D8B4B4]/30 text-[#5A121D] font-semibold"
                          : "text-[#2a2a2a] hover:bg-[#F5EFE0]/70"
                      }`}
                    >
                      {t.statusLabels[key] ?? t.allStatuses}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Search Box Filter + Export PDF */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
              <div className="flex items-center gap-2 w-full md:w-80">
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#2a2a2a]/60">
                    <Search size={14} />
                  </span>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      if (e.target.value === "") {
                        setPage(1);
                        fetchOrders();
                      }
                    }}
                    onKeyDown={(e) => e.key === "Enter" && applySearch()}
                    placeholder={t.searchPlaceholder}
                    className="w-full pl-9 pr-4 py-2 text-xs bg-[#F5EFE0]/50 border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D] placeholder:text-[#2a2a2a]/50 transition"
                  />
                </div>

                <button
                  onClick={applySearch}
                  className="px-4 py-2 bg-[#5A121D] text-white rounded-xl text-xs font-medium hover:bg-[#400c14] transition cursor-pointer"
                >
                  {t.search}
                </button>
              </div>

              <button
                onClick={handleExportPdf}
                disabled={exporting || loading}
                title={t.exportTitle}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-xl text-xs font-medium text-[#5A121D] hover:bg-[#D8B4B4]/30 transition cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {exporting ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <FileDown size={14} />
                )}
                {exporting ? t.exporting : t.exportPdf}
              </button>
            </div>
          </div>

          {/* Tabel Order Management */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="bg-[#F5EFE0]/40 border border-[#E8E2D5] rounded-2xl overflow-hidden shadow-sm mb-12"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8E2D5] text-[10px] tracking-widest uppercase text-[#2a2a2a] font-semibold bg-[#F5EFE0]/60">
                    <th className="py-3 px-6">{t.thOrderId}</th>
                    <th className="py-3 px-6">{t.thCustomer}</th>
                    <th className="py-3 px-6">{t.thDateTime}</th>
                    <th className="py-3 px-6">{t.thPayment}</th>
                    <th className="py-3 px-6">{t.thShipping}</th>
                    <th className="py-3 px-6">{t.thTotal}</th>
                    <th className="py-3 px-6">{t.thStatus}</th>
                    <th className="py-3 px-6 text-right">{t.thActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E2D5]/60 text-xs">
                  {loading && (
                    <tr>
                      <td colSpan={8} className="py-10 px-6 text-center text-[#2a2a2a]">
                        {t.loadingOrders}
                      </td>
                    </tr>
                  )}

                  {!loading && pagedOrders.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-10 px-6 text-center text-[#2a2a2a]">
                        {t.noOrders}
                      </td>
                    </tr>
                  )}

                  {pagedOrders.map((order) => (
                    <tr key={order.id} className="transition-colors hover:bg-[#F5EFE0]/80">
                      <td className="py-4 px-6 font-semibold text-[#5A121D]">
                        {order.order_code}
                      </td>

                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#D8B4B4]/40 border border-[#D8B4B4] flex items-center justify-center text-[11px] font-semibold text-[#5A121D] flex-shrink-0">
                            {initials(order.full_name)}
                          </div>
                          <div className="min-w-0">
                            <span className="font-medium text-[#5A121D] block truncate">
                              {order.full_name}
                            </span>
                            <span className="text-[10px] text-[#2a2a2a]">
                              {order.phone}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-6 text-[#2a2a2a]">
                        {formatDate(order.created_at)}
                      </td>

                      <td className="py-4 px-6">
                        <span className="text-[11px] uppercase font-medium text-[#5A121D]">
                          {order.payment_method ?? "-"}
                        </span>
                      </td>

                      <td className="py-4 px-6">
                        <div className="min-w-[150px]">
                          <span className="block text-[11px] font-medium text-[#5A121D]">
                            {order.shipping_service_label ??
                              order.shipping_method ??
                              "-"}
                          </span>
                          <span className="block text-[10px] text-[#2a2a2a]">
                            {order.shipping_eta_label ?? "-"}
                            {order.shipping_distance_meters != null
                              ? ` · ${formatDistance(order.shipping_distance_meters)}`
                              : ""}
                          </span>
                          <span className="block text-[10px] text-[#2a2a2a]">
                            {formatIDR(order.shipping_cost)}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-6 font-semibold text-[#5A121D]">
                        {formatIDR(order.total)}
                      </td>

                      <td className="py-4 px-6">
                        {(() => {
                          const stepIdx = STATUS_ORDER.indexOf(
                            order.status as (typeof STATUS_ORDER)[number]
                          );
                          const isCancelled = order.status === "cancelled";

                          return (
                            <div className="min-w-[180px]">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-3 py-1 rounded-full border text-[10px] font-medium ${
                                    STATUS_BADGE[order.status] ??
                                    STATUS_BADGE.pending
                                  }`}
                                >
                                  {t.statusLabels[order.status] ?? order.status}
                                </span>

                                {updatingId === order.id ? (
                                  <Loader2
                                    size={14}
                                    className="animate-spin text-[#5A121D]"
                                  />
                                ) : (
                                  <>
                                    {NEXT_ADMIN_STATUS[order.status] && (
                                      <motion.button
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={() =>
                                          handleStatusAction(
                                            order,
                                            NEXT_ADMIN_STATUS[order.status]!
                                          )
                                        }
                                        className="px-3 py-1 rounded-full bg-[#5A121D] text-[#FFFBEF] text-[10px] font-medium hover:bg-[#400c14] transition cursor-pointer"
                                      >
                                        {t.statusLabels[
                                          NEXT_ADMIN_STATUS[order.status]!
                                        ] ?? NEXT_ADMIN_STATUS[order.status]}
                                      </motion.button>
                                    )}

                                    {CANCEL_ALLOWED.includes(order.status) &&
                                      !(
                                        order.status === "paid" &&
                                        order.payment_method === "qris"
                                      ) && (
                                        <motion.button
                                          whileHover={{ scale: 1.05 }}
                                          whileTap={{ scale: 0.95 }}
                                          onClick={() =>
                                            handleStatusAction(order, "cancelled")
                                          }
                                          className="px-3 py-1 rounded-full border border-rose-300 text-rose-700 text-[10px] font-medium hover:bg-rose-100/50 transition cursor-pointer"
                                        >
                                          ✕
                                        </motion.button>
                                      )}
                                  </>
                                )}
                              </div>

                              <div
                                className="flex items-center gap-1 mt-1.5"
                                aria-hidden="true"
                              >
                                {STATUS_ORDER.map((step, idx) => {
                                  const reached =
                                    !isCancelled && stepIdx >= 0 && idx <= stepIdx;
                                  const isCurrent =
                                    !isCancelled && idx === stepIdx;

                                  return (
                                    <span
                                      key={step}
                                      title={t.statusLabels[step] ?? step}
                                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                                        isCancelled
                                          ? "bg-red-200/70"
                                          : isCurrent
                                            ? "bg-[#5A121D]"
                                            : reached
                                              ? "bg-[#5A121D]/45"
                                              : "bg-[#E8E2D5]"
                                      }`}
                                    />
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()}
                      </td>

                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            title={t.titleViewDetail}
                            onClick={() => router.push(`/admin/orders/${order.id}`)}
                            className="p-1.5 bg-[#F5EFE0] border border-[#E8E2D5] rounded-lg text-[#2a2a2a] hover:text-[#5A121D] hover:bg-[#D8B4B4]/30 cursor-pointer"
                          >
                            <Eye size={14} />
                          </motion.button>

                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            title={t.titleDeleteOrder}
                            onClick={() => setDeleteTarget(order)}
                            className="p-1.5 bg-[#F5EFE0] border border-[#E8E2D5] rounded-lg text-[#2a2a2a] hover:text-rose-600 hover:bg-rose-100/50 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </motion.button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {filteredCount > PAGE_SIZE && (
              <div className="flex items-center justify-between p-4 px-6 border-t border-[#E8E2D5] text-xs text-[#2a2a2a] bg-[#F5EFE0]/60">
                <span>
                  {t.showing(
                    (page - 1) * PAGE_SIZE + 1,
                    Math.min(page * PAGE_SIZE, filteredCount),
                    filteredCount,
                  )}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#E8E2D5] hover:bg-[#D8B4B4]/30 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="px-2">
                    {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#E8E2D5] hover:bg-[#D8B4B4]/30 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.main>
      </div>

      {/* MODAL KONFIRMASI PERUBAHAN STATUS */}
      {statusTarget && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={() => setStatusTarget(null)}
        >
          <div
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
                statusTarget.order.order_code,
                t.statusLabels[statusTarget.order.status] ??
                  statusTarget.order.status,
                t.statusLabels[statusTarget.target] ?? statusTarget.target,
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
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS */}
      {deleteTarget && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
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
              {t.deleteBody(deleteTarget.order_code, deleteTarget.full_name)}
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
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
          </div>
        </div>
      )}
    </div>
  );
}
"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X } from "lucide-react";

import MyReviews from "./myreviews";
import { useLang } from "../../lib/lang";
import {
  CANCEL_ALLOWED_STATUSES,
  getOrderStatusLabel,
  ORDER_STATUSES,
} from "../../lib/order-status";

interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  title: string;
  date: string;
  price: string;
  totalValue: number;
  createdAt: string;
  status: string;
  statusLabel: string;
  paymentMethod: string;
  image: string;
  shippingService?: string | null;
  shippingEta?: string | null;
  shippingDistanceMeters?: number | null;
  shippingCost?: number;
}

interface UserOrderItem {
  product_name: string;
  product_id: string | null;
  order_item_id: string;
  image_url?: string | null;
  reviewed: boolean;
}

interface UserOrder {
  id: string;
  order_code: string;
  status: string;
  status_label: string;
  payment_method: string;
  total: number;
  shipping_cost: number;
  shipping_service_label: string | null;
  shipping_eta_label: string | null;
  shipping_distance_meters: number | null;
  shipping_weight_grams: number | null;
  shipping_zone_label: string | null;
  shipping_province: string | null;
  created_at: string;
  items: UserOrderItem[];
  item_count: number;
}

interface MyOrdersProps {
  onTrackOrder?: (orderId: string) => void;
}

const dict = {
  id: {
    tabAll: "Semua",
    tabPending: "Menunggu Pembayaran",
    tabPaid: "Pembayaran Berhasil",
    tabProcessing: "Sedang Diproses",
    tabPacking: "Sedang Dikemas",
    tabShipped: "Dikirim",
    tabArrived: "Sampai Tujuan",
    tabDelivered: "Selesai",
    tabCancelled: "Dibatalkan",
    tabReviews: "My Reviews",
    titleAll: "Pesanan Saya",
    descAll: "Kelola dan lacak status pesanan bunga Anda.",
    descPending: "Pesanan yang menunggu pembayaran.",
    descPaid: "Pesanan dengan pembayaran berhasil.",
    descProcessing: "Pesanan yang sedang diproses oleh kami.",
    descPacking: "Pesanan yang sedang dikemas oleh florist.",
    descShipped: "Pesanan yang sedang dalam perjalanan.",
    descArrived:
      "Pesanan sudah sampai. Konfirmasi bahwa pesanan sudah Anda terima.",
    descDelivered: "Riwayat pesanan yang telah selesai.",
    descCancelled: "Riwayat pesanan yang telah dibatalkan.",
    descReviews: "Lihat dan kelola ulasan yang pernah kamu berikan.",
    searchPlaceholder: "Cari pesanan...",
    sortNewest: "Terbaru",
    sortOldest: "Terlama",
    sortTotalDesc: "Total: Tertinggi",
    sortTotalAsc: "Total: Terendah",
    orderId: "ID Pesanan",
    deliveredBadge: "Selesai",
    processingBadge: "Sedang Diproses",
    packingBadge: "Sedang Dikemas",
    shippedBadge: "Dikirim",
    paidBadge: "Pembayaran Berhasil",
    arrivedBadge: "Sampai Tujuan",
    pendingBadge: "Menunggu Pembayaran",
    cancelledBadge: "Dibatalkan",
    detailBtn: "Detail",
    trackBtn: "Lacak",
    cancelBtn: "Batalkan Pesanan",
    loadingTitle: "Memuat pesanan...",
    loadingSub: "Mengambil data pesanan dari server...",
    emptyTitle: "Tidak ada pesanan",
    emptySub: "Tidak ada pesanan yang sesuai dengan pencarianmu.",
    postalOrder: "Pesanan",
    cancelTitle: "Batalkan Pesanan?",
    cancelSub:
      "Pilih alasan pembatalan pesanan ini. Pembatalan hanya berlaku untuk pesanan dengan metode COD.",
    cancelReasonChanged: "Berubah pikiran",
    cancelReasonMistake: "Salah memasukkan pesanan",
    cancelReasonEdit: "Ingin mengubah pesanan",
    cancelReasonSlow: "Pengiriman terlalu lama",
    cancelReasonOther: "Lainnya",
    cancelOtherPlaceholder: "Tulis alasan lain...",
    cancelConfirm: "Konfirmasi Pembatalan",
    cancelGoBack: "Tutup",
    cancelProcessing: "Membatalkan...",
    cancelReasonRequired: "Silakan tulis alasan pembatalan.",
    cancelSuccess: "Pesanan berhasil dibatalkan.",
    cancelFailed: "Gagal membatalkan pesanan. Silakan coba lagi.",
    ratingOf: "dari 5",
    shippingServiceLabel: "Layanan",
    shippingEtaLabel: "Estimasi",
    shippingDistanceLabel: "Jarak",
    shippingCostLabel: "Ongkir",
  },
  en: {
    tabAll: "All",
    tabPending: "Awaiting Payment",
    tabPaid: "Payment Successful",
    tabProcessing: "Processing",
    tabPacking: "Packing",
    tabShipped: "Shipped",
    tabArrived: "Arrived",
    tabDelivered: "Completed",
    tabCancelled: "Cancelled",
    tabReviews: "My Reviews",
    titleAll: "My Orders",
    descAll: "Manage and track the status of your flower orders.",
    descPending: "Orders awaiting payment.",
    descPaid: "Orders with a successful payment.",
    descProcessing: "Orders that are being processed by us.",
    descPacking: "Orders that are being packed by the florist.",
    descShipped: "Orders that are on their way.",
    descArrived:
      "Your order has arrived. Please confirm that you have received it.",
    descDelivered: "History of completed orders.",
    descCancelled: "History of cancelled orders.",
    descReviews: "View and manage the reviews you have given.",
    searchPlaceholder: "Search orders...",
    sortNewest: "Newest",
    sortOldest: "Oldest",
    sortTotalDesc: "Total: High to Low",
    sortTotalAsc: "Total: Low to High",
    orderId: "Order ID",
    deliveredBadge: "Completed",
    processingBadge: "Processing",
    packingBadge: "Packing",
    shippedBadge: "Shipped",
    paidBadge: "Payment Successful",
    arrivedBadge: "Arrived",
    pendingBadge: "Awaiting Payment",
    cancelledBadge: "Cancelled",
    detailBtn: "Detail",
    trackBtn: "Track",
    cancelBtn: "Cancel Order",
    loadingTitle: "Loading orders...",
    loadingSub: "Fetching order data from the server...",
    emptyTitle: "No orders found",
    emptySub: "No orders match your search.",
    postalOrder: "Order",
    cancelTitle: "Cancel Order?",
    cancelSub:
      "Choose a reason to cancel this order. Cancellation only applies to orders with cash on delivery (COD).",
    cancelReasonChanged: "Changed my mind",
    cancelReasonMistake: "Ordered by mistake",
    cancelReasonEdit: "Need to change the order",
    cancelReasonSlow: "Delivery takes too long",
    cancelReasonOther: "Other",
    cancelOtherPlaceholder: "Write another reason...",
    cancelConfirm: "Confirm Cancellation",
    cancelGoBack: "Close",
    cancelProcessing: "Cancelling...",
    cancelReasonRequired: "Please write a reason for cancellation.",
    cancelSuccess: "Order cancelled successfully.",
    cancelFailed: "Failed to cancel the order. Please try again.",
    ratingOf: "of 5",
    shippingServiceLabel: "Service",
    shippingEtaLabel: "ETA",
    shippingDistanceLabel: "Distance",
    shippingCostLabel: "Shipping",
  },
};

const CANCEL_REASONS: { key: string; field: string }[] = [
  { key: "changed", field: "cancelReasonChanged" },
  { key: "mistake", field: "cancelReasonMistake" },
  { key: "edit", field: "cancelReasonEdit" },
  { key: "slow", field: "cancelReasonSlow" },
  { key: "other", field: "cancelReasonOther" },
];

export default function MyOrders({
  onTrackOrder,
}: MyOrdersProps) {
  const router = useRouter();
  const { lang } = useLang();
  const t = dict[lang];

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "totalDesc" | "totalAsc">("newest");

  // =========================
  // ORDERS DATA
  // =========================

  const [orders, setOrders] = useState<UserOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const cancelledRef = useRef(false);

  const statusLabel = (status: string): string =>
    getOrderStatusLabel(status, lang);

  const loadOrders = async () => {
    try {
      const res = await fetch("/api/user/orders", {
        cache: "no-store",
        credentials: "include",
      });
      const json = await res.json();

      if (!res.ok || !Array.isArray(json.data)) {
        throw new Error(json.message || "Gagal mengambil pesanan.");
      }

      if (!cancelledRef.current) {
        setOrders(json.data);
      }
    } catch (error) {
      if (!cancelledRef.current) {
        console.error("Gagal ambil orders:", error);
      }
    } finally {
      if (!cancelledRef.current) setOrdersLoading(false);
    }
  };

  useEffect(() => {
    cancelledRef.current = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Initial order fetch.
    loadOrders();

    return () => {
      cancelledRef.current = true;
    };
  }, []);

  const formatIDR = (value: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(value || 0);

  const formatDate = (value: string) => {
    if (!value) return "-";
    const date = new Date(value);
    if (isNaN(date.getTime())) return value;
    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatDistance = (value: number | null | undefined) => {
    if (value == null) return "-";
    if (value < 1000) return `${value} m`;
    return `${new Intl.NumberFormat(lang === "id" ? "id-ID" : "en-US", {
      maximumFractionDigits: 1,
    }).format(value / 1000)} km`;
  };

  const orderItems: OrderItem[] = orders.map((order) => ({
    id: order.id,
    orderId: order.order_code,
    productId: order.items[0]?.product_id ?? "",
    title:
      order.items[0]?.product_name ||
      `${t.postalOrder} ${order.order_code}`,
    date: formatDate(order.created_at),
    price: formatIDR(order.total),
    totalValue: Number(order.total ?? 0),
    createdAt: order.created_at ?? "",
    status: order.status,
    statusLabel: statusLabel(order.status),
    paymentMethod: order.payment_method || "",
    image: order.items[0]?.image_url || "",
    shippingService: order.shipping_service_label,
    shippingEta: order.shipping_eta_label,
    shippingDistanceMeters: order.shipping_distance_meters,
    shippingCost: order.shipping_cost,
  }));

  // =========================
  // CANCEL STATE
  // =========================

  const [cancelOrder, setCancelOrder] = useState<OrderItem | null>(null);
  const [cancelChoice, setCancelChoice] = useState("");
  const [cancelOtherText, setCancelOtherText] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const handleOpenCancel = (order: OrderItem) => {
    setCancelOrder(order);
    setCancelChoice("");
    setCancelOtherText("");
    setCancelError("");
  };

  const handleCloseCancel = () => {
    if (isCancelling) return;
    setCancelOrder(null);
    setCancelError("");
  };

  const handleSubmitCancel = async () => {
    if (!cancelOrder) return;

    let reason = "";
    const choice = CANCEL_REASONS.find(
      (r) => r.key === cancelChoice
    );

    if (cancelChoice === "other") {
      if (!cancelOtherText.trim()) {
        setCancelError(t.cancelReasonRequired);
        return;
      }
      reason = cancelOtherText.trim();
    } else if (choice) {
      reason = t[choice.field as keyof typeof t] as string;
    } else {
      setCancelError(t.cancelReasonRequired);
      return;
    }

    setIsCancelling(true);
    setCancelError("");

    try {
      const res = await fetch(
        `/api/user/orders/${cancelOrder.id}/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ reason }),
        }
      );

      const result = await res.json().catch(() => null);

      if (!res.ok) {
        setCancelError(result?.message || t.cancelFailed);
        setIsCancelling(false);
        return;
      }

      alert(result?.message || t.cancelSuccess);
      setIsCancelling(false);
      setCancelOrder(null);
      loadOrders();
    } catch {
      setCancelError(t.cancelFailed);
      setIsCancelling(false);
    }
  };

  // =========================
  // FILTER ORDERS
  // =========================

  const tabs = ["all", ...ORDER_STATUSES, "reviews"] as const;

  const getTabLabel = (key: string): string => {
    const map: Record<string, string> = {
      all: t.tabAll,
      pending: t.tabPending,
      paid: t.tabPaid,
      processing: t.tabProcessing,
      packing: t.tabPacking,
      shipped: t.tabShipped,
      arrived: t.tabArrived,
      delivered: t.tabDelivered,
      cancelled: t.tabCancelled,
      reviews: t.tabReviews,
    };

    return map[key] ?? key;
  };

  const filteredOrders = orderItems
    .filter((order) => {
      const keyword = searchQuery.toLowerCase().trim();

      const matchesSearch =
        order.title.toLowerCase().includes(keyword) ||
        order.orderId.toLowerCase().includes(keyword) ||
        order.date.toLowerCase().includes(keyword) ||
        order.price.toLowerCase().includes(keyword) ||
        order.statusLabel.toLowerCase().includes(keyword);

      if (activeTab === "all" || activeTab === "reviews") {
        return matchesSearch;
      }

      return order.status === activeTab && matchesSearch;
    })
    .sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;

      switch (sortBy) {
        case "oldest":
          return dateA - dateB;
        case "totalDesc":
          return b.totalValue - a.totalValue;
        case "totalAsc":
          return a.totalValue - b.totalValue;
        case "newest":
        default:
          return dateB - dateA;
      }
    });

  // =========================
  // PAGE TITLE
  // =========================

  const getPageTitle = () => {
    if (activeTab === "reviews") return t.tabReviews;
    if (activeTab === "all") return t.titleAll;
    return statusLabel(activeTab);
  };

  const getPageDescription = () => {
    const desc: Record<string, string> = {
      pending: t.descPending,
      paid: t.descPaid,
      processing: t.descProcessing,
      packing: t.descPacking,
      shipped: t.descShipped,
      arrived: t.descArrived,
      delivered: t.descDelivered,
      cancelled: t.descCancelled,
    };

    if (activeTab === "reviews") return t.descReviews;
    if (activeTab === "all") return t.descAll;

    return desc[activeTab] ?? "";
  };

  // =========================
  // PRODUCT DETAIL
  // =========================

  const handleViewDetail = (order: OrderItem) => {
    router.push(`/?tab=detail&product=${order.productId}`);
  };


  const showBadge = (order: OrderItem) => {
    switch (order.status) {
      case "delivered":
        return (
          <span className="bg-[#B4D8C2]/60 text-[#1F5434] text-[10px] tracking-wider px-3 py-0.5 rounded-full font-medium inline-block">
            {t.deliveredBadge}
          </span>
        );
      case "arrived":
        return (
          <span className="bg-violet-100 text-violet-800 text-[10px] tracking-wider px-3 py-0.5 rounded-full font-medium inline-block">
            {t.arrivedBadge}
          </span>
        );
      case "shipped":
        return (
          <span className="bg-[#D8B4B4]/60 text-[#5A121D] text-[10px] tracking-wider px-3 py-0.5 rounded-full font-medium inline-block">
            {t.shippedBadge}
          </span>
        );
      case "packing":
        return (
          <span className="bg-[#E4C89A]/60 text-[#694713] text-[10px] tracking-wider px-3 py-0.5 rounded-full font-medium inline-block">
            {t.packingBadge}
          </span>
        );
      case "processing":
        return (
          <span className="bg-[#E4C89A]/60 text-[#694713] text-[10px] tracking-wider px-3 py-0.5 rounded-full font-medium inline-block">
            {t.processingBadge}
          </span>
        );
      case "paid":
        return (
          <span className="bg-sky-100 text-sky-800 text-[10px] tracking-wider px-3 py-0.5 rounded-full font-medium inline-block">
            {t.paidBadge}
          </span>
        );
      case "pending":
        return (
          <span className="bg-[#EAE1D0] text-[#6B625E] text-[10px] tracking-wider px-3 py-0.5 rounded-full font-medium inline-block">
            {t.pendingBadge}
          </span>
        );
      case "cancelled":
        return (
          <span className="bg-[#F0C4C4]/60 text-[#7A1D1D] text-[10px] tracking-wider px-3 py-0.5 rounded-full font-medium inline-block">
            {t.cancelledBadge}
          </span>
        );
      default:
        return null;
    }
  };

  const canCancel = (order: OrderItem) =>
    order.paymentMethod === "cod" &&
    CANCEL_ALLOWED_STATUSES.includes(order.status);

  return (
    <>
      <motion.main
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="flex-1 min-w-0 h-full overflow-y-auto pr-2 font-poppins"
      >
        {/* ================= HEADER ================= */}

        <div className="sticky top-0 bg-[#FFFBEF] z-20 pt-1 pb-3">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="min-w-0">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                >
                  <h4 className="font-cormorant-garamond text-4xl text-[#5A121D] font-normal leading-tight">
                    {getPageTitle()}
                  </h4>
                  <p className="font-poppins text-xs text-[#6B625E] mt-1">
                    {getPageDescription()}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="flex w-full lg:w-auto flex-shrink-0 gap-2">
              <div className="relative flex-1 lg:w-[280px]">
                <Search
                  size={15}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8A7D76]"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full h-10 pl-10 pr-4 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/50 font-poppins text-xs text-[#6B625E] outline-none placeholder:text-[#9A8E87] focus:border-[#D8B4B4] focus:bg-[#FFFBEF] transition"
                />
              </div>

              {activeTab !== "reviews" && (
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as "newest" | "oldest" | "totalDesc" | "totalAsc")
                  }
                  className="h-10 px-3 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/50 font-poppins text-xs text-[#6B625E] outline-none focus:border-[#D8B4B4] focus:bg-[#FFFBEF] transition cursor-pointer"
                  aria-label={lang === "id" ? "Urutkan pesanan" : "Sort orders"}
                >
                  <option value="newest">{t.sortNewest}</option>
                  <option value="oldest">{t.sortOldest}</option>
                  <option value="totalDesc">{t.sortTotalDesc}</option>
                  <option value="totalAsc">{t.sortTotalAsc}</option>
                </select>
              )}
            </div>
          </div>

          {/* ================= NAVBAR / FILTER ================= */}

          <div className="mt-5 border-b border-[#E8E2D5]">
            <div className="flex gap-2 sm:gap-6 overflow-x-auto no-scrollbar">
              {tabs.map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`
                      relative
                      pb-3
                      text-[12px]
                      tracking-wide
                      whitespace-nowrap
                      px-1
                      transition-colors
                      duration-200
                      cursor-pointer
                      ${
                        isActive
                          ? "font-semibold text-[#5A121D]"
                          : "text-[#6B625E] hover:text-[#5A121D]"
                      }
                    `}
                  >
                    {getTabLabel(tab)}
                    {isActive && (
                      <motion.div
                        layoutId="activeOrderTab"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, ease: "easeOut" }}
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#5A121D]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ================= MY REVIEWS ================= */}

        {activeTab === "reviews" ? (
          <motion.div
            key="reviews"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="pt-3 pb-8"
          >
            <MyReviews searchQuery={searchQuery} />
          </motion.div>
        ) : (
          <div className="space-y-4 pt-3 pb-8">
            <AnimatePresence mode="popLayout">
              {filteredOrders.length > 0 ? (
                filteredOrders.map((order, index) => (
                  <motion.div
                    key={order.id}
                    layout
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.3, delay: index * 0.06 }}
                    className="
                      bg-[#F5EFE0]/60
                      p-5
                      rounded-2xl
                      flex
                      flex-col
                      sm:flex-row
                      gap-5
                      items-start
                      sm:items-center
                      justify-between
                      border
                      border-[#E8E2D5]/60
                      hover:border-[#D8B4B4]
                      transition
                      duration-300
                    "
                  >
                    {/* ================= PRODUCT ================= */}

                    <div className="flex gap-4 sm:gap-6 items-center flex-1 min-w-0">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden flex-shrink-0 border border-[#5A121D]/10">
                        <img
                          src={order.image}
                          alt={order.title}
                          className="w-full h-full object-cover hover:scale-105 transition duration-500"
                        />
                      </div>

                      <div className="space-y-1.5 min-w-0">
                        <h4 className="font-cormorant-garamond text-2xl font-semibold text-[#5A121D] leading-tight">
                          {order.title}
                        </h4>
                        <p className="font-poppins text-[11px] text-[#6B625E]">
                          {t.orderId}: {order.orderId}
                        </p>
                        <p className="font-poppins text-[11px] text-[#6B625E] flex items-center gap-2">
                          <span>{order.date}</span>
                          <span>•</span>
                          <span className="font-medium text-[#5A121D]">
                            {order.price}
                          </span>
                        </p>
                        {(order.shippingService ||
                          order.shippingEta ||
                          order.shippingDistanceMeters != null) && (
                          <p className="font-poppins text-[11px] text-[#6B625E] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            {order.shippingService && (
                              <span>
                                {t.shippingServiceLabel}:{" "}
                                <span className="font-medium text-[#5A121D]">
                                  {order.shippingService}
                                </span>
                              </span>
                            )}
                            {order.shippingEta && (
                              <span>
                                • {t.shippingEtaLabel}:{" "}
                                <span className="font-medium text-[#5A121D]">
                                  {order.shippingEta}
                                </span>
                              </span>
                            )}
                            {order.shippingDistanceMeters != null && (
                              <span>
                                • {t.shippingDistanceLabel}:{" "}
                                <span className="font-medium text-[#5A121D]">
                                  {formatDistance(order.shippingDistanceMeters)}
                                </span>
                              </span>
                            )}
                            {order.shippingCost != null && (
                              <span>
                                • {t.shippingCostLabel}:{" "}
                                <span className="font-medium text-[#5A121D]">
                                  {formatIDR(order.shippingCost)}
                                </span>
                              </span>
                            )}
                          </p>
                        )}
                        <div className="pt-1">{showBadge(order)}</div>
                      </div>
                    </div>

                    {/* ================= BUTTONS ================= */}

                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E8E2D5]">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleViewDetail(order)}
                        className="
                          px-5
                          py-2
                          rounded-xl
                          border
                          border-[#D8B4B4]
                          text-[12px]
                          text-[#5A121D]
                          hover:bg-[#FFFBEF]
                          transition
                          cursor-pointer
                          bg-[#FFFBEF]
                        "
                      >
                        {t.detailBtn}
                      </motion.button>

                      {/* LACAK */}
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() =>
                          onTrackOrder?.(order.orderId)
                        }
                        className="
                          px-5
                          py-2
                          rounded-xl
                          bg-[#5A121D]
                          text-[#FFFBEF]
                          text-[12px]
                          hover:bg-[#3d0b13]
                          transition
                          cursor-pointer
                        "
                      >
                        {t.trackBtn}
                      </motion.button>

                      {/* BATAL */}
                      {canCancel(order) && (
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleOpenCancel(order)}
                          className="
                            px-5
                            py-2
                            rounded-xl
                            border
                            border-[#D88484]
                            text-[#7A1D1D]
                            text-[12px]
                            font-medium
                            hover:bg-[#F0C4C4]/30
                            transition
                            cursor-pointer
                            bg-[#FFFBEF]
                          "
                        >
                          {t.cancelBtn}
                        </motion.button>
                      )}
                    </div>
                  </motion.div>
                ))
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="
                    bg-[#F5EFE0]/50
                    border
                    border-[#E8E2D5]
                    p-10
                    rounded-2xl
                    text-center
                  "
                >
                  <p className="font-cormorant-garamond text-2xl text-[#5A121D]">
                    {ordersLoading ? t.loadingTitle : t.emptyTitle}
                  </p>
                  <p className="font-poppins text-xs text-[#6B625E] mt-1">
                    {ordersLoading ? t.loadingSub : t.emptySub}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </motion.main>

      {/* ================================================= */}
      {/* CANCEL ORDER MODAL                                */}
      {/* ================================================= */}

      <AnimatePresence>
        {cancelOrder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="
              fixed
              inset-0
              z-50
              bg-[#5A121D]/30
              backdrop-blur-[3px]
              flex
              items-center
              justify-center
              p-4
            "
            onClick={handleCloseCancel}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 15 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="
                w-full
                max-w-[480px]
                bg-[#FFFBEF]
                rounded-2xl
                border
                border-[#E8E2D5]
                shadow-xl
                p-6
                sm:p-7
              "
            >
              <div className="flex items-start justify-between mb-5">
                <div>
                  <h3 className="font-cormorant-garamond text-3xl text-[#5A121D]">
                    {t.cancelTitle}
                  </h3>
                  <p className="font-poppins text-xs text-[#7A635A] mt-1">
                    {t.cancelSub}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseCancel}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#7A635A] hover:bg-[#F5EFE0] hover:text-[#5A121D] transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="
                flex
                items-center
                gap-4
                p-3
                rounded-xl
                bg-[#F5EFE0]/70
                border
                border-[#E8E2D5]
                mb-6
              ">
                <div className="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0">
                  <img
                    src={cancelOrder.image}
                    alt={cancelOrder.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <h4 className="font-cormorant-garamond text-lg text-[#5A121D] truncate">
                    {cancelOrder.title}
                  </h4>
                  <p className="font-poppins text-[10px] text-[#7A635A]">
                    {t.orderId}: {cancelOrder.orderId}
                  </p>
                </div>
              </div>

              <div className="space-y-2 mb-5">
                {CANCEL_REASONS.map((reason) => {
                  const selected = cancelChoice === reason.key;
                  return (
                    <button
                      key={reason.key}
                      type="button"
                      onClick={() => setCancelChoice(reason.key)}
                      className={`
                        w-full
                        text-left
                        px-4
                        py-2.5
                        rounded-xl
                        border
                        text-xs
                        transition
                        cursor-pointer
                        ${
                          selected
                            ? "border-[#5A121D] bg-[#F5EFE0] text-[#5A121D] font-medium"
                            : "border-[#E8E2D5] text-[#6B625E] hover:border-[#D8B4B4] hover:bg-[#F5EFE0]/40"
                        }
                      `}
                    >
                      {t[reason.field as keyof typeof t] as string}
                    </button>
                  );
                })}

                {cancelChoice === "other" && (
                  <motion.textarea
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    value={cancelOtherText}
                    onChange={(e) => {
                      if (e.target.value.length <= 500) {
                        setCancelOtherText(e.target.value);
                      }
                    }}
                    placeholder={t.cancelOtherPlaceholder}
                    rows={3}
                    className="
                      w-full
                      resize-none
                      rounded-xl
                      border
                      border-[#E8E2D5]
                      bg-[#F5EFE0]/40
                      px-4
                      py-3
                      font-poppins
                      text-xs
                      text-[#5A121D]
                      placeholder:text-[#9A8E87]
                      outline-none
                      focus:border-[#D8B4B4]
                      focus:bg-[#FFFBEF]
                      transition
                    "
                  />
                )}
              </div>

              {cancelError && (
                <p className="text-xs text-red-700 mb-4">
                  {cancelError}
                </p>
              )}

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCloseCancel}
                  disabled={isCancelling}
                  className="px-5 py-2.5 rounded-xl border border-[#D8B4B4] text-[#5A121D] text-xs hover:bg-[#F5EFE0] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t.cancelGoBack}
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSubmitCancel}
                  disabled={isCancelling}
                  className="px-6 py-2.5 rounded-xl bg-[#7A1D1D] text-[#FFFBEF] text-xs font-medium hover:bg-[#5A121D] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCancelling ? t.cancelProcessing : t.cancelConfirm}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
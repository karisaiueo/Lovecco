"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Package,
  Truck,
  MapPin,
  CheckCircle2,
  Clock3,
} from "lucide-react";

import { useLang } from "../../lib/lang";

interface TrackOrderProps {
  orderId?: string;
}

type OrderStatus =
  | "Belum Bayar"
  | "Dikemas"
  | "Dikirim"
  | "Selesai"
  | "Dibatalkan";

interface OrderData {
  title: string;
  status: OrderStatus;
  date: string;
  estimated: string;
  image: string;
  quantity: number;
  size: string;
  flower: string;
  color: string;
  card: string;
  flowerPrice: number;
  sizePrice: number;
  cardPrice: number;
  finalPrice: number;
  fullName: string;
  phoneNumber: string;
  address: string;
  city: string;
  postalCode: string;
}

interface UserOrderItem {
  product_name: string;
  quantity: number;
  unit_price: number;
  image_url?: string | null;
  customization: {
    size_name: string | null;
    size_quantity: number | null;
    flower_name: string | null;
    color_name: string | null;
    card_enabled: boolean;
    card_price: number;
    wrapping: boolean;
    notes: string | null;
  } | null;
}

interface TrackedOrder {
  id: string;
  order_code: string;
  status: string;
  status_label: string;
  created_at: string;
  total: number;
  full_name: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  postal_code: string | null;
  items: UserOrderItem[];
}

const dict = {
  id: {
    title: "Lacak Pesanan",
    subtitle: "Pantau perjalanan pesanan bunga Anda hingga sampai di tujuan.",
    loadingTitle: "Memuat pesanan...",
    orderIdLabel: "Order ID",
    statusLabel: "Status",
    statusPending: "Belum Bayar",
    statusProcessing: "Dikemas",
    statusShipped: "Dikirim",
    statusDelivered: "Selesai",
    statusCancelled: "Dibatalkan",
    orderPrefix: "Pesanan",
    createdOn: "Pesanan dibuat pada",
    detailTitle: "Detail Pesanan",
    detailSubtitle: "Rincian produk dan harga yang termasuk dalam pembayaran Anda.",
    stems: "tangkai",
    sizeLabel: "Size",
    colorLabel: "Warna",
    cardLabel: "Card",
    quantityLabel: "Jumlah",
    flowerPriceLabel: "Harga bunga",
    sizeAddLabel: "Tambahan Size",
    totalPaidLabel: "Total Dibayar",
    shippingInfoLabel: "Informasi Pengiriman",
    trackingTitle: "Perjalanan Pesanan",
    trackingSubtitle: "Status terbaru dari pesanan Anda.",
    currentStatusBadge: "STATUS SAAT INI",
    completedBadge: "SELESAI",
    recipientInfoLabel: "Informasi Penerima",
    recipientSubtitle: "Data penerima pesanan",
    fullNameLabel: "Full Name",
    phoneLabel: "Phone Number",
    addressLabel: "Address",
    cityLabel: "City",
    postalCodeLabel: "Postal Code",
    notFoundTitle: "Pesanan tidak ditemukan",
    notFoundSubtitle: "Order ID pesanan tidak tersedia.",
    estPending: "Menunggu pembayaran.",
    estProcessing: "Sedang dipersiapkan oleh florist.",
    estShipped: "Pesanan sedang dalam perjalanan.",
    estDelivered: "Pesanan telah sampai.",
    estCancelled: "Pesanan telah dibatalkan.",
    estFallback: "Menunggu pembaruan status.",
    cardYes: "Gunakan Card",
    cardNo: "Tanpa Card",
    stepProcessTitle: "Pesanan Dikemas",
    stepProcessDesc: "Pesanan sedang dipersiapkan oleh florist.",
    stepShipTitle: "Pesanan Dikirim",
    stepShipDesc: "Pesanan sedang dalam perjalanan.",
    stepDeliverTitle: "Pesanan Selesai",
    stepDeliverDesc: "Pesanan telah sampai di tujuan.",
  },
  en: {
    title: "Track Order",
    subtitle: "Track the journey of your flower order until it arrives.",
    loadingTitle: "Loading order...",
    orderIdLabel: "Order ID",
    statusLabel: "Status",
    statusPending: "Pending Payment",
    statusProcessing: "Processing",
    statusShipped: "Shipped",
    statusDelivered: "Delivered",
    statusCancelled: "Cancelled",
    orderPrefix: "Order",
    createdOn: "Order placed on",
    detailTitle: "Order Details",
    detailSubtitle: "Breakdown of the products and prices included in your payment.",
    stems: "stems",
    sizeLabel: "Size",
    colorLabel: "Color",
    cardLabel: "Card",
    quantityLabel: "Quantity",
    flowerPriceLabel: "Flower price",
    sizeAddLabel: "Size Add-on",
    totalPaidLabel: "Total Paid",
    shippingInfoLabel: "Shipping Information",
    trackingTitle: "Order Journey",
    trackingSubtitle: "Latest status of your order.",
    currentStatusBadge: "CURRENT STATUS",
    completedBadge: "COMPLETED",
    recipientInfoLabel: "Recipient Information",
    recipientSubtitle: "Recipient order data",
    fullNameLabel: "Full Name",
    phoneLabel: "Phone Number",
    addressLabel: "Address",
    cityLabel: "City",
    postalCodeLabel: "Postal Code",
    notFoundTitle: "Order not found",
    notFoundSubtitle: "The order ID is not available.",
    estPending: "Awaiting payment.",
    estProcessing: "Being prepared by the florist.",
    estShipped: "Your order is on its way.",
    estDelivered: "Your order has arrived.",
    estCancelled: "Your order has been cancelled.",
    estFallback: "Awaiting a status update.",
    cardYes: "Use Card",
    cardNo: "Without Card",
    stepProcessTitle: "Order Being Packed",
    stepProcessDesc: "Your order is being prepared by the florist.",
    stepShipTitle: "Order Shipped",
    stepShipDesc: "Your order is on its way.",
    stepDeliverTitle: "Order Delivered",
    stepDeliverDesc: "Your order has reached its destination.",
  },
};

export default function TrackOrder({ orderId = "" }: TrackOrderProps) {
  const { lang } = useLang();
  const t = dict[lang];

  const [searchedOrder, setSearchedOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(false);

  const STATUS_ESTIMATED: Record<string, string> = {
    pending: t.estPending,
    processing: t.estProcessing,
    shipped: t.estShipped,
    delivered: t.estDelivered,
    cancelled: t.estCancelled,
  };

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

  const mapToOrderData = (
    order: TrackedOrder,
    items: UserOrderItem[]
  ): OrderData | null => {
    const first = items[0];

    return {
      title: first?.product_name || `${t.orderPrefix} ${order.order_code}`,
      status: (order.status_label as OrderStatus) || "Belum Bayar",
      date: formatDate(order.created_at),
      estimated:
        STATUS_ESTIMATED[order.status] || t.estFallback,
      image: first?.image_url || "",
      quantity: first?.quantity ?? 1,
      size: first?.customization?.size_name || "Standard",
      flower: first?.customization?.flower_name || first?.product_name || "-",
      color: first?.customization?.color_name || "-",
      card: first?.customization?.card_enabled
        ? t.cardYes
        : t.cardNo,
      flowerPrice: first?.unit_price ?? 0,
      sizePrice: 0,
      cardPrice: first?.customization?.card_price ?? 0,
      finalPrice: Number(order.total ?? 0),
      fullName: order.full_name || "-",
      phoneNumber: order.phone || "-",
      address: order.address || "-",
      city: order.city || "-",
      postalCode: order.postal_code || "-",
    };
  };

  useEffect(() => {
    if (!orderId) {
      setSearchedOrder(null);
      return;
    }

    let cancelled = false;
    setLoading(true);

    fetch(`/api/user/orders/${encodeURIComponent(orderId)}`, {
      cache: "no-store",
      credentials: "include",
    })
      .then(async (res) => {
        const json = await res.json();

        if (!res.ok || !json.data) {
          throw new Error(json.message || "Pesanan tidak ditemukan.");
        }

        const order = json.data;
        const mapped = mapToOrderData(order, order.items ?? []);

        if (!cancelled) setSearchedOrder(mapped);
      })
      .catch((error) => {
        console.error("Gagal lacak order:", error);
        if (!cancelled) setSearchedOrder(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const formatPrice = (value: unknown) => {
    const numeric =
      typeof value === "number" && Number.isFinite(value) ? value : 0;
    return `Rp ${numeric.toLocaleString("id-ID")}`;
  };

  const getStepStatus = (
    stepKey: "Dikemas" | "Dikirim" | "Selesai"
  ) => {
    if (!searchedOrder) return "waiting";

    let currentStep = 0;
    if (searchedOrder.status === "Dikemas") currentStep = 1;
    else if (searchedOrder.status === "Dikirim") currentStep = 2;
    else if (searchedOrder.status === "Selesai") currentStep = 3;
    else if (searchedOrder.status === "Dibatalkan") return "waiting";

    const targetStep = stepKey === "Dikemas" ? 1 : stepKey === "Dikirim" ? 2 : 3;

    if (currentStep > targetStep) return "done";
    if (currentStep === targetStep) return "active";
    return "waiting";
  };

  const steps = [
    {
      title: t.stepProcessTitle,
      description: t.stepProcessDesc,
      icon: Package,
      key: "Dikemas" as const,
    },
    {
      title: t.stepShipTitle,
      description: t.stepShipDesc,
      icon: Truck,
      key: "Dikirim" as const,
    },
    {
      title: t.stepDeliverTitle,
      description: t.stepDeliverDesc,
      icon: CheckCircle2,
      key: "Selesai" as const,
    },
  ];

  return (
    <motion.main
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="flex-1 space-y-6 h-full overflow-y-auto pr-2 font-poppins"
    >
      <div>
        <h4 className="font-cormorant-garamond text-4xl text-[#5A121D] font-normal leading-tight">
          {t.title}
        </h4>
        <p className="text-xs text-[#2a2a2a] mt-1">
          {t.subtitle}
        </p>
      </div>

      {loading ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-[#F5EFE0]/60 border border-[#E8E2D5]/40 rounded-2xl p-10 text-center"
        >
          <Package size={35} className="mx-auto text-[#2a2a2a]/50 mb-3" />
          <p className="text-sm font-medium text-[#5A121D]">
            {t.loadingTitle}
          </p>
        </motion.div>
      ) : searchedOrder ? (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-[#F5EFE0]/60 border border-[#E8E2D5]/40 rounded-2xl overflow-hidden"
        >
          {/* ORDER SUMMARY */}
          <div className="p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-[#2a2a2a] mb-1">
                  {t.orderIdLabel}
                </p>
                <p className="font-poppins text-sm font-semibold text-[#5A121D]">
                  {orderId.toUpperCase()}
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-[10px] uppercase tracking-widest text-[#2a2a2a] mb-1">
                  {t.statusLabel}
                </p>
                <span className="inline-block bg-[#D8B4B4]/60 text-[#5A121D] text-[10px] tracking-wider px-3 py-1 rounded-full font-medium">
                  {searchedOrder.status === "Selesai"
                    ? t.statusDelivered
                    : searchedOrder.status === "Dikirim"
                    ? t.statusShipped
                    : searchedOrder.status === "Dikemas"
                    ? t.statusProcessing
                    : searchedOrder.status === "Dibatalkan"
                    ? t.statusCancelled
                    : t.statusPending}
                </span>
              </div>
            </div>

            <div className="border-t border-[#E8E2D5] my-5" />

            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-[#D8B4B4]/40 flex items-center justify-center flex-shrink-0">
                <Package size={23} className="text-[#5A121D]" />
              </div>
              <div>
                <h5 className="font-cormorant-garamond text-2xl font-semibold text-[#5A121D]">
                  {searchedOrder.title}
                </h5>
                <p className="text-[11px] text-[#2a2a2a] mt-1">
                  {t.createdOn} {searchedOrder.date}
                </p>
              </div>
            </div>
          </div>

          {/* ORDER DETAILS */}
          <div className="border-t border-[#E8E2D5] p-5 sm:p-6">
            <div className="mb-5">
              <h5 className="font-cormorant-garamond text-2xl font-semibold text-[#5A121D]">
                {t.detailTitle}
              </h5>
              <p className="text-[11px] text-[#2a2a2a] mt-1">
                {t.detailSubtitle}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-5">
              <div className="w-full sm:w-24 h-24 rounded-xl overflow-hidden bg-[#EAE1D0] flex-shrink-0">
                <img
                  src={searchedOrder.image}
                  alt={searchedOrder.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <h6 className="font-cormorant-garamond text-xl font-semibold text-[#5A121D]">
                      {searchedOrder.title}
                    </h6>
                    <p className="text-[11px] text-[#2a2a2a] mt-1">
                      {searchedOrder.quantity} {t.stems} · {searchedOrder.flower} · {searchedOrder.color}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-[#5A121D]">
                    {formatPrice(searchedOrder.flowerPrice)}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-[#E8E2D5]">
                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">{t.sizeLabel}</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">{searchedOrder.size}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">{t.colorLabel}</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">{searchedOrder.color}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">{t.cardLabel}</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">{searchedOrder.card}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">{t.quantityLabel}</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">{searchedOrder.quantity}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E8E2D5] max-w-md ml-auto space-y-2">
              <div className="flex justify-between gap-4 text-xs text-[#2a2a2a]">
                <span>{t.flowerPriceLabel}</span>
                <span>{formatPrice(searchedOrder.flowerPrice)}</span>
              </div>
              <div className="flex justify-between gap-4 text-xs text-[#2a2a2a]">
                <span>{t.sizeAddLabel} {searchedOrder.size}</span>
                <span>{formatPrice(searchedOrder.sizePrice)}</span>
              </div>
              <div className="flex justify-between gap-4 text-xs text-[#2a2a2a]">
                <span>{t.cardLabel}</span>
                <span>{formatPrice(searchedOrder.cardPrice)}</span>
              </div>
              <div className="border-t border-[#E8E2D5] pt-3 mt-3 flex justify-between gap-4">
                <span className="text-sm font-semibold text-[#5A121D]">{t.totalPaidLabel}</span>
                <span className="text-base font-semibold text-[#5A121D]">
                  {formatPrice(searchedOrder.finalPrice)}
                </span>
              </div>
            </div>
          </div>

          {/* ESTIMATED */}
          <div className="border-t border-[#E8E2D5] bg-[#D8B4B4]/10 p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#D8B4B4]/40 flex items-center justify-center flex-shrink-0">
              <Clock3 size={19} className="text-[#5A121D]" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]">
                {t.shippingInfoLabel}
              </p>
              <p className="text-xs font-medium text-[#5A121D] mt-1">
                {searchedOrder.estimated}
              </p>
            </div>
          </div>

          {/* TRACKING */}
          <div className="border-t border-[#E8E2D5] p-5 sm:p-7">
            <div className="mb-6">
              <h5 className="font-cormorant-garamond text-2xl font-semibold text-[#5A121D]">
                {t.trackingTitle}
              </h5>
              <p className="text-[11px] text-[#2a2a2a] mt-1">
                {t.trackingSubtitle}
              </p>
            </div>

            <div className="relative">
              {steps.map((step, index) => {
                const Icon = step.icon;
                const status = getStepStatus(step.key);

                return (
                  <div key={step.key} className="relative flex gap-4 pb-7 last:pb-0">
                    {index < steps.length - 1 && (
                      <div
                        className={`absolute left-[19px] top-10 w-[2px] h-[calc(100%-20px)] ${
                          status === "done" ? "bg-[#5A121D]" : "bg-[#E8E2D5]"
                        }`}
                      />
                    )}

                    <div
                      className={`relative z-10 w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        status === "done"
                          ? "bg-[#5A121D] text-[#FFFBEF]"
                          : status === "active"
                          ? "bg-[#D8B4B4] text-[#5A121D]"
                          : "bg-[#EAE1D0] text-[#2a2a2a]"
                      }`}
                    >
                      <Icon size={19} />
                    </div>

                    <div className="pt-0.5">
                      <p
                        className={`text-sm font-medium ${
                          status === "waiting" ? "text-[#2a2a2a]" : "text-[#5A121D]"
                        }`}
                      >
                        {step.title}
                      </p>
                      <p className="text-[11px] text-[#2a2a2a] mt-1 leading-relaxed">
                        {step.description}
                      </p>

                      {status === "active" && (
                        <span className="inline-block mt-2 bg-[#D8B4B4]/40 text-[#5A121D] text-[9px] px-2.5 py-1 rounded-full tracking-wider">
                          {t.currentStatusBadge}
                        </span>
                      )}
                      {status === "done" && (
                        <span className="inline-block mt-2 bg-[#B4D8C2]/60 text-[#1F5434] text-[9px] px-2.5 py-1 rounded-full tracking-wider">
                          {t.completedBadge}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RECIPIENT INFORMATION */}
          <div className="border-t border-[#E8E2D5] p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#EAE1D0] flex items-center justify-center flex-shrink-0">
                <MapPin size={19} className="text-[#5A121D]" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="mb-5">
                  <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]">
                    {t.recipientInfoLabel}
                  </p>
                  <p className="text-sm font-medium text-[#5A121D] mt-1">
                    {t.recipientSubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">{t.fullNameLabel}</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">
                      {searchedOrder.fullName}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">{t.phoneLabel}</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">
                      {searchedOrder.phoneNumber}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-[10px] text-[#2a2a2a]">{t.addressLabel}</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1 leading-relaxed">
                      {searchedOrder.address}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">{t.cityLabel}</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">
                      {searchedOrder.city}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">{t.postalCodeLabel}</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">
                      {searchedOrder.postalCode}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      ) : (
        orderId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-[#F5EFE0]/60 border border-[#E8E2D5]/40 rounded-2xl p-10 text-center"
          >
            <Package size={35} className="mx-auto text-[#2a2a2a]/50 mb-3" />
            <p className="text-sm font-medium text-[#5A121D]">
              {t.notFoundTitle}
            </p>
            <p className="text-[11px] text-[#2a2a2a] mt-1">
              {t.notFoundSubtitle}
            </p>
          </motion.div>
        )
      )}
    </motion.main>
  );
}
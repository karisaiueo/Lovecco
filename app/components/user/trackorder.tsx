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

export default function TrackOrder({ orderId = "" }: TrackOrderProps) {
  const [searchedOrder, setSearchedOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(false);

  const STATUS_ESTIMATED: Record<string, string> = {
    pending: "Menunggu pembayaran.",
    processing: "Sedang dipersiapkan oleh florist.",
    shipped: "Pesanan sedang dalam perjalanan.",
    delivered: "Pesanan telah sampai.",
    cancelled: "Pesanan telah dibatalkan.",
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
      title: first?.product_name || `Pesanan ${order.order_code}`,
      status: (order.status_label as OrderStatus) || "Belum Bayar",
      date: formatDate(order.created_at),
      estimated: STATUS_ESTIMATED[order.status] || "Menunggu pembaruan status.",
      image: first?.image_url || "",
      quantity: first?.quantity ?? 1,
      size: first?.customization?.size_name || "Standard",
      flower: first?.customization?.flower_name || first?.product_name || "-",
      color: first?.customization?.color_name || "-",
      card: first?.customization?.card_enabled ? "Gunakan Card" : "Tanpa Card",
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
      title: "Pesanan Dikemas",
      description: "Pesanan sedang dipersiapkan oleh florist.",
      icon: Package,
      key: "Dikemas" as const,
    },
    {
      title: "Pesanan Dikirim",
      description: "Pesanan sedang dalam perjalanan.",
      icon: Truck,
      key: "Dikirim" as const,
    },
    {
      title: "Pesanan Selesai",
      description: "Pesanan telah sampai di tujuan.",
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
          Lacak Pesanan
        </h4>
        <p className="text-xs text-[#2a2a2a] mt-1">
          Pantau perjalanan pesanan bunga Anda hingga sampai di tujuan.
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
            Memuat pesanan...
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
                  Order ID
                </p>
                <p className="font-poppins text-sm font-semibold text-[#5A121D]">
                  {orderId.toUpperCase()}
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-[10px] uppercase tracking-widest text-[#2a2a2a] mb-1">
                  Status
                </p>
                <span className="inline-block bg-[#D8B4B4]/60 text-[#5A121D] text-[10px] tracking-wider px-3 py-1 rounded-full font-medium">
                  {searchedOrder.status === "Selesai"
                    ? "Delivered"
                    : searchedOrder.status === "Dikirim"
                    ? "Shipped"
                    : searchedOrder.status === "Dikemas"
                    ? "Processing"
                    : searchedOrder.status === "Dibatalkan"
                    ? "Cancelled"
                    : "Pending Payment"}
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
                  Pesanan dibuat pada {searchedOrder.date}
                </p>
              </div>
            </div>
          </div>

          {/* ORDER DETAILS */}
          <div className="border-t border-[#E8E2D5] p-5 sm:p-6">
            <div className="mb-5">
              <h5 className="font-cormorant-garamond text-2xl font-semibold text-[#5A121D]">
                Detail Pesanan
              </h5>
              <p className="text-[11px] text-[#2a2a2a] mt-1">
                Rincian produk dan harga yang termasuk dalam pembayaran Anda.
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
                      {searchedOrder.quantity} tangkai · {searchedOrder.flower} · {searchedOrder.color}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-[#5A121D]">
                    {formatPrice(searchedOrder.flowerPrice)}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-[#E8E2D5]">
                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">Size</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">{searchedOrder.size}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">Warna</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">{searchedOrder.color}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">Card</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">{searchedOrder.card}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">Jumlah</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">{searchedOrder.quantity}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E8E2D5] max-w-md ml-auto space-y-2">
              <div className="flex justify-between gap-4 text-xs text-[#2a2a2a]">
                <span>Harga bunga</span>
                <span>{formatPrice(searchedOrder.flowerPrice)}</span>
              </div>
              <div className="flex justify-between gap-4 text-xs text-[#2a2a2a]">
                <span>Tambahan Size {searchedOrder.size}</span>
                <span>{formatPrice(searchedOrder.sizePrice)}</span>
              </div>
              <div className="flex justify-between gap-4 text-xs text-[#2a2a2a]">
                <span>Card</span>
                <span>{formatPrice(searchedOrder.cardPrice)}</span>
              </div>
              <div className="border-t border-[#E8E2D5] pt-3 mt-3 flex justify-between gap-4">
                <span className="text-sm font-semibold text-[#5A121D]">Total Dibayar</span>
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
                Informasi Pengiriman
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
                Perjalanan Pesanan
              </h5>
              <p className="text-[11px] text-[#2a2a2a] mt-1">
                Status terbaru dari pesanan Anda.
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
                          CURRENT STATUS
                        </span>
                      )}
                      {status === "done" && (
                        <span className="inline-block mt-2 bg-[#B4D8C2]/60 text-[#1F5434] text-[9px] px-2.5 py-1 rounded-full tracking-wider">
                          COMPLETED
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
                    Informasi Penerima
                  </p>
                  <p className="text-sm font-medium text-[#5A121D] mt-1">
                    Data penerima pesanan
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">Full Name</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">
                      {searchedOrder.fullName}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">Phone Number</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">
                      {searchedOrder.phoneNumber}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-[10px] text-[#2a2a2a]">Address</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1 leading-relaxed">
                      {searchedOrder.address}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">City</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">
                      {searchedOrder.city}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">Postal Code</p>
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
              Pesanan tidak ditemukan
            </p>
            <p className="text-[11px] text-[#2a2a2a] mt-1">
              Order ID pesanan tidak tersedia.
            </p>
          </motion.div>
        )
      )}
    </motion.main>
  );
}
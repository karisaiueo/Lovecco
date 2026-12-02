"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Wallet, Package, Truck, Star, ArrowRight } from "lucide-react";

import { useLang } from "../../lib/lang";

interface DashboardContentProps {
  onNavigateToHistory?: () => void;
}

interface UserOrderItem {
  product_name: string;
  product_id: string | null;
  image_url?: string | null;
}

interface UserOrder {
  id: string;
  order_code: string;
  status: string;
  status_label: string;
  total: number;
  created_at: string;
  items: UserOrderItem[];
  item_count: number;
}

const dict = {
  id: {
    statusPending: "Belum Bayar",
    statusProcessing: "Dikemas",
    statusShipped: "Dikirim",
    statusDelivered: "Penilaian",
    welcomeTitle: "Halo, Selamat Datang",
    welcomeDesc:
      "Siap mencerahkan hari seseorang dengan buket bunga segar dan artisan kami?",
    bouquetAlt: "Buket Artisan",
    recentOrdersTitle: "Pesanan Terbaru",
    viewAll: "Lihat Semua",
    emptyOrders: "Belum ada pesanan. Yuk mulai berbelanja!",
    orderPrefix: "Pesanan",
    itemsSingle: "item",
    itemsPlural: "item",
    deliveredBadge: "SELESAI",
    processingBadge: "DIPROSES",
  },
  en: {
    statusPending: "Pending Payment",
    statusProcessing: "Processing",
    statusShipped: "Shipped",
    statusDelivered: "Review",
    welcomeTitle: "Hello, Welcome",
    welcomeDesc:
      "Ready to brighten someone's day with our fresh, artisanal bouquets?",
    bouquetAlt: "Artisanal Bouquet",
    recentOrdersTitle: "Recent Orders",
    viewAll: "View All",
    emptyOrders: "No orders yet. Let's start shopping!",
    orderPrefix: "Order",
    itemsSingle: "item",
    itemsPlural: "items",
    deliveredBadge: "DELIVERED",
    processingBadge: "PROCESSING",
  },
};

export default function DashboardContent({
  onNavigateToHistory,
}: DashboardContentProps) {
  const { lang } = useLang();
  const t = dict[lang];

  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<UserOrder[]>([]);

  useEffect(() => {
    fetch("/api/user/orders", {
      cache: "no-store",
      credentials: "include",
    })
      .then((res) => res.json())
      .then((json) => {
        if (Array.isArray(json.data)) setOrders(json.data);
      })
      .catch((error) => console.error("Gagal ambil orders dashboard:", error))
      .finally(() => setLoading(false));
  }, []);

  const statusCards = [
    { key: "pending", title: t.statusPending, icon: Wallet },
    { key: "processing", title: t.statusProcessing, icon: Package },
    { key: "shipped", title: t.statusShipped, icon: Truck },
    { key: "delivered", title: t.statusDelivered, icon: Star },
  ].map((card) => ({
    ...card,
    count: orders.filter((order) => order.status === card.key).length,
  }));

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

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  };

  const recentOrders = orders.slice(0, 3).map((order) => ({
    id: order.order_code,
    title: order.items[0]?.product_name || `${t.orderPrefix} ${order.order_code}`,
    items: `${order.item_count} ${order.item_count > 1 ? t.itemsPlural : t.itemsSingle}`,
    status: order.status === "delivered" ? "DELIVERED" : "PROCESSING",
    date: formatDate(order.created_at),
    price: formatIDR(order.total),
    image:
      order.items[0]?.image_url ||
      "https://i.pinimg.com/736x/4b/ae/27/4bae27ceae3d189d6dc78b00647d99c3.jpg",
  }));

  return (
    <motion.main
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="flex-1 space-y-6 h-full overflow-y-auto pr-2 font-poppins"
    >
      {/* BANNER WELCOME */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#D8B4B4]/70 via-[#EAE1D0]/80 to-[#F5EFE0] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between border border-[#5A121D]/10 shadow-sm"
      >
        <div className="z-10 max-w-lg space-y-2 text-left">
          <h4 className="font-cormorant-garamond text-3xl sm:text-4xl text-[#5A121D] font-bold">
            {t.welcomeTitle}
          </h4>
          <p className="text-[12px] text-[#2a2a2a] leading-relaxed">
            {t.welcomeDesc}
          </p>
        </div>

        {/* Decorative Floral Graphic Preview */}
        <div className="mt-4 md:mt-0 z-10">
          <motion.div
            whileHover={{ scale: 1.03 }}
            className="w-48 h-24 rounded-xl overflow-hidden border border-[#FFFBEF] shadow-md"
          >
            <img
              src="https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&q=80&w=400"
              alt={t.bouquetAlt}
              className="w-full h-full object-cover"
            />
          </motion.div>
        </div>
      </motion.div>

      {/* STATUS PESANAN SECTION */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statusCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.key}
              className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-xs flex items-center"
            >
              <div className="flex items-center gap-4">
                {/* Icon */}
                <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#5A121D]">
                  <Icon size={20} />
                </div>

                {/* Text */}
                <div>
                  <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">
                    {card.title}
                  </p>

                  <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                    {loading ? "..." : card.count}
                  </h3>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* PESANAN TERBARU SECTION */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h4 className="font-cormorant-garamond text-2xl text-[#5A121D] font-semibold">
            {t.recentOrdersTitle}
          </h4>
          <button
            onClick={onNavigateToHistory}
            className="text-[12px] font-medium text-[#5A121D] hover:underline flex items-center gap-1 cursor-pointer"
          >
            {t.viewAll} <ArrowRight size={12} />
          </button>
        </div>

        <div className="space-y-3">
          {!loading && recentOrders.length === 0 && (
            <div className="bg-[#F5EFE0]/60 p-6 rounded-2xl border border-[#E8E2D5]/40 text-center text-xs text-[#2a2a2a]">
              {t.emptyOrders}
            </div>
          )}

          {recentOrders.map((order, idx) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 + idx * 0.1 }}
              className="bg-[#F5EFE0]/60 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-[#E8E2D5]/40 hover:border-[#D8B4B4] transition"
            >
              <div className="flex items-center gap-4">
                <img
                  src={order.image}
                  alt={order.title}
                  className="w-16 h-16 rounded-xl object-cover border border-[#5A121D]/10"
                />
                <div className="space-y-1">
                  <h5 className="font-poppins font-semibold text-sm text-[#5A121D]">
                    {order.title}
                  </h5>
                  <p className="text-[11px] text-[#2a2a2a]">
                    {order.id} • {order.items}
                  </p>
                  <div className="flex items-center gap-2 pt-0.5">
                    {order.status === "DELIVERED" ? (
                      <span className="bg-[#B4D8C2]/60 text-[#1F5434] text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wider">
                        {t.deliveredBadge}
                      </span>
                    ) : (
                      <span className="bg-[#E4C89A]/60 text-[#694713] text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wider">
                        {t.processingBadge}
                      </span>
                    )}
                    <span className="text-[10px] text-[#2a2a2a]">
                      {order.date}
                    </span>
                  </div>
                </div>
              </div>

              <div className="self-end sm:self-center text-right">
                {/* Harga menggunakan font Poppins */}
                <span className="font-poppins text-base font-bold text-[#5A121D]">
                  {order.price}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.main>
  );
}
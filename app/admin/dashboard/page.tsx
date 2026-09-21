"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { 
  Calendar, 
  TrendingUp, 
  DollarSign, 
  ShoppingBag, 
  Users, 
  ArrowUpRight, 
  Clock, 
  AlertCircle,
  Sparkles
} from "lucide-react";

import Sidebar from "../components/sidebar";
import Navbar from "../components/navbar";
import { useLang } from "../../lib/lang";

// (2) Bentuk data order yang kita ambil dari API (MySQL)
interface RecentOrder {
  id: string;
  order_code: string;
  full_name: string;
  total: number;
  status: string;
}

export default function DashboardPage() {
  const [activeMenu, setActiveMenu] = useState("dashboard");

  const { lang } = useLang();

  const dict = {
    id: {
      navbarTitle: "Ringkasan Dasbor",
      greeting: (name: string) => `Hai, ${name}!`,
      typingNotif: "Memuat notifikasi...",
      intro:
        "Berikut yang terjadi di butik botani Anda hari ini.",
      summary: (pending: number, unread: number) =>
        `${pending} pesanan menunggu proses dan ${unread} notifikasi belum dibaca.`,
      checkSchedule: "Cek Jadwal",
      processOrders: "Proses Pesanan",
      manageStaff: "Kelola Staf",
      notifications: "Notifikasi",
      newCount: (n: number) => `${n} Baru`,
      noNotifications: "Belum ada notifikasi.",
      viewAllActivity: "Lihat Semua Aktivitas",
      totalRevenue: "Total Pendapatan",
      totalOrders: "Total Pesanan",
      activeCustomers: "Pelanggan Aktif",
      conversionRate: "Tingkat Konversi",
      completedCount: (n: number) => `${n} selesai`,
      pendingCount: (n: number) => `${n} menunggu`,
      recentOrders: "Pesanan Butik Terbaru",
      recentOrdersSub:
        "Permintaan masuk langsung dari para pecinta bunga.",
      viewAllOrders: "Lihat Semua Pesanan",
      thOrderId: "ID Pesanan",
      thCustomer: "Pembeli",
      thArrangement: "Rangkaian",
      thTotal: "Total",
      thStatus: "Status",
      loadingOrders: "Memuat data order...",
      noOrders: "Belum ada order masuk.",
      status: {
        pending: "Menunggu",
        processing: "Dikemas",
        shipped: "Dikirim",
        delivered: "Selesai",
        cancelled: "Dibatalkan",
      } as Record<string, string>,
    },
    en: {
      navbarTitle: "Dashboard Overview",
      greeting: (name: string) => `Hi, ${name}!`,
      typingNotif: "Loading notifications...",
      intro:
        "Here is what is happening across your botanical boutique today.",
      summary: (pending: number, unread: number) =>
        `${pending} orders waiting to be processed and ${unread} unread notifications.`,
      checkSchedule: "Check Schedule",
      processOrders: "Process Orders",
      manageStaff: "Manage Staff",
      notifications: "Notifications",
      newCount: (n: number) => `${n} New`,
      noNotifications: "No notifications yet.",
      viewAllActivity: "View All Activity",
      totalRevenue: "Total Revenue",
      totalOrders: "Total Orders",
      activeCustomers: "Active Customers",
      conversionRate: "Conversion Rate",
      completedCount: (n: number) => `${n} completed`,
      pendingCount: (n: number) => `${n} waiting`,
      recentOrders: "Recent Boutique Orders",
      recentOrdersSub:
        "Live incoming requests from flower enthusiasts.",
      viewAllOrders: "View All Orders",
      thOrderId: "Order ID",
      thCustomer: "Customer",
      thArrangement: "Arrangement",
      thTotal: "Total",
      thStatus: "Status",
      loadingOrders: "Loading orders...",
      noOrders: "No orders yet.",
      status: {
        pending: "Pending",
        processing: "Packing",
        shipped: "Shipped",
        delivered: "Completed",
        cancelled: "Cancelled",
      } as Record<string, string>,
    },
  };

  const t = dict[lang];

  // (3) State untuk data asli dari database
  const [totalOrders, setTotalOrders] = useState<number | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const [adminName, setAdminName] = useState<string>("");

  const [summary, setSummary] = useState<{
    total_revenue: number;
    paid_revenue: number;
    total_orders: number;
    completed_orders: number;
    total_customers: number;
    conversion_rate: number;
    revenue_growth: number;
    order_growth: number;
  } | null>(null);

  const [notificationList, setNotificationList] = useState<
    Array<{ id: string; type: string; title: string; message: string; is_read: boolean }>
  >([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // (4) Ambil data begitu halaman dibuka
  useEffect(() => {
    async function fetchDashboardData() {
      setLoading(true);

      try {
        const res = await fetch("/api/dashboard", { cache: "no-store" });
        const json = await res.json();

        if (!res.ok) {
          console.error("Gagal ambil data dashboard:", json.error);
        } else {
          setTotalOrders(json.data.totalOrders ?? 0);
          setRecentOrders(json.data.recentOrders ?? []);
        }
      } catch (err) {
        console.error("Gagal ambil data dashboard:", err);
      }

      setLoading(false);
    }

    function fetchAnalytics() {
      fetch("/api/admin/analytics", { cache: "no-store", credentials: "include" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => setSummary(json?.data?.summary ?? null))
        .catch(() => {});
    }

    function fetchNotifications() {
      fetch("/api/admin/notifications", { cache: "no-store", credentials: "include" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          setNotificationList(Array.isArray(json?.data) ? json.data.slice(0, 2) : []);
          setUnreadCount(Number(json?.unread_count ?? 0));
        })
        .catch(() => {});
    }

    function fetchAdmin() {
      fetch("/api/auth/me", { cache: "no-store", credentials: "include" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => setAdminName(json?.user?.name ?? ""))
        .catch(() => {});
    }

    fetchDashboardData();
    fetchAnalytics();
    fetchNotifications();
    fetchAdmin();
  }, []);

  // (5) Helper: warna badge status, sesuai status di database
  function statusBadgeClass(status: string) {
    switch (status) {
      case "pending":
        return "bg-amber-100 text-amber-800";
      case "processing":
        return "bg-blue-100 text-blue-800";
      case "shipped":
        return "bg-purple-100 text-purple-800";
      case "delivered":
        return "bg-emerald-100 text-emerald-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  }

  const todayLabel = React.useMemo(() => {
    return new Date().toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }, [lang]);

  const formatIDR = (value: number) =>
    "Rp" + Number(value || 0).toLocaleString("id-ID");

  const pendingCount =
    (summary?.total_orders ?? 0) - (summary?.completed_orders ?? 0);

  function notificationBadgeClass(type: string) {
    switch (type) {
      case "order":
        return "bg-amber-100 text-amber-800";
      case "message":
        return "bg-emerald-100 text-emerald-800";
      default:
        return "bg-[#D8B4B4]/50 text-[#5A121D]";
    }
  }

  return (
    <div className="min-h-screen bg-[#FFFBEF] text-[#5A121D] font-poppins flex flex-col md:flex-row overflow-hidden">
      
      {/* 1. Sidebar Kiri */}
      <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />

      {/* 2. Area Konten Kanan */}
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        
        {/* Navbar */}
        <div className="bg-[#FFFBEF]/90 backdrop-blur-md px-6 md:px-8 pt-4 md:pt-5 z-25 sticky top-0">
          <Navbar title={t.navbarTitle} />
        </div>

        {/* Konten Utama */}
        <motion.main 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex-1 px-6 md:px-8 pb-12 overflow-y-auto font-poppins"
        >
          
          {/* Banner Hero / Greeting dengan Karakter Estetik */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            
            {/* Kotak Sapaan Utama (Lebar 2 Kolom) */}
            <div className="lg:col-span-2 bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-3xl p-8 relative overflow-hidden flex flex-col justify-between shadow-xs">
              <div className="absolute right-[-20px] bottom-[-20px] opacity-10 pointer-events-none">
                <Sparkles size={200} className="text-[#5A121D]" />
              </div>
              
              <div>
                <div className="flex items-center gap-2 text-xs text-[#2a2a2a] mb-2">
                  <Calendar size={14} />
                  <span>{todayLabel}</span>
                </div>
                <h2 className="font-cormorant-garamond text-4xl md:text-5xl font-normal text-[#5A121D] mb-2">
                  {t.greeting(adminName ? adminName.split(" ")[0] : "Admin")}
                </h2>
                <p className="text-xs text-[#2a2a2a] max-w-md leading-relaxed">
                  {t.intro}{" "}
                  {loading
                    ? "..."
                    : t.summary(pendingCount, unreadCount)}
                </p>
              </div>

              {/* Quick Actions / Shortcuts */}
              <div className="mt-8 pt-6 border-t border-[#E8E2D5]/60 flex flex-wrap gap-3">
                <button className="px-4 py-2 bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl text-xs font-medium text-[#5A121D] hover:bg-[#D8B4B4]/30 transition cursor-pointer flex items-center gap-2">
                  <Clock size={14} className="text-[#2a2a2a]" />
                  <span>{t.checkSchedule}</span>
                </button>
                <button className="px-4 py-2 bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl text-xs font-medium text-[#5A121D] hover:bg-[#D8B4B4]/30 transition cursor-pointer flex items-center gap-2">
                  <ShoppingBag size={14} className="text-[#2a2a2a]" />
                  <span>{t.processOrders}</span>
                </button>
                <button className="px-4 py-2 bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl text-xs font-medium text-[#5A121D] hover:bg-[#D8B4B4]/30 transition cursor-pointer flex items-center gap-2">
                  <Users size={14} className="text-[#2a2a2a]" />
                  <span>{t.manageStaff}</span>
                </button>
              </div>
            </div>

            {/* Kotak Notifikasi / Aktivitas Terbaru */}
            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5A121D]">{t.notifications}</h3>
                  <span className="text-[10px] bg-[#D8B4B4]/50 px-2 py-0.5 rounded-full text-[#5A121D] font-medium">
                    {t.newCount(unreadCount)}
                  </span>
                </div>

                <div className="space-y-3">
                  {loading && (
                    <p className="text-[10px] text-[#2a2a2a] py-2">
                      {t.typingNotif}
                    </p>
                  )}

                  {!loading && notificationList.length === 0 && (
                    <p className="text-[10px] text-[#2a2a2a] py-2">
                      {t.noNotifications}
                    </p>
                  )}

                  {notificationList.map((item) => (
                    <div key={item.id} className="p-3 bg-[#FFFBEF] border border-[#E8E2D5] rounded-2xl flex items-start gap-3">
                      <div className={`p-2 ${notificationBadgeClass(item.type)} rounded-xl mt-0.5`}>
                        <AlertCircle size={14} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#5A121D]">{item.title}</p>
                        <p className="text-[10px] text-[#2a2a2a] break-words">{item.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => window.location.href = '/admin/notifications'}
                className="w-full mt-4 py-2 bg-[#5A121D] text-white rounded-xl text-xs font-medium hover:bg-[#400c14] transition cursor-pointer">
                {t.viewAllActivity}
              </button>
            </div>

          </div>

          {/* 4 Statistik Cards Bergaya Estetik */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            
            {/* Card 1 */}
            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#5A121D]">
                  <DollarSign size={20} />
                </div>
                <div>
                  <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">{t.totalRevenue}</p>
                  <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                    {summary ? formatIDR(summary.total_revenue) : "..."}
                  </h3>
                </div>
              </div>
              {summary ? (
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium flex items-center gap-0.5 ${summary.revenue_growth >= 0 ? "text-emerald-700 bg-emerald-100" : "text-rose-700 bg-rose-100"}`}>
                  <ArrowUpRight size={12} /> {summary.revenue_growth >= 0 ? "+" : ""}{summary.revenue_growth.toFixed(1)}%
                </span>
              ) : null}
            </div>

            {/* Card 2 */}
            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#5A121D]">
                  <ShoppingBag size={20} />
                </div>
                <div>
                  <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">{t.totalOrders}</p>
                  <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                    {loading ? "..." : (summary?.total_orders ?? totalOrders ?? 0).toLocaleString("id-ID")}
                  </h3>
                </div>
              </div>
              {summary ? (
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium flex items-center gap-0.5 ${summary.order_growth >= 0 ? "text-emerald-700 bg-emerald-100" : "text-rose-700 bg-rose-100"}`}>
                  <ArrowUpRight size={12} /> {summary.order_growth >= 0 ? "+" : ""}{summary.order_growth.toFixed(1)}%
                </span>
              ) : null}
            </div>

            {/* Card 3 */}
            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#5A121D]">
                  <Users size={20} />
                </div>
                <div>
                  <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">{t.activeCustomers}</p>
                  <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                    {summary ? summary.total_customers.toLocaleString("id-ID") : "..."}
                  </h3>
                </div>
              </div>
              {summary ? (
                <span className="text-[10px] text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full font-medium flex items-center gap-0.5">
                  <ArrowUpRight size={12} /> {t.completedCount(summary.completed_orders)}
                </span>
              ) : null}
            </div>

            {/* Card 4 */}
            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#5A121D]">
                  <TrendingUp size={20} />
                </div>
                <div>
                  <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">{t.conversionRate}</p>
                  <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                    {summary ? `${summary.conversion_rate.toFixed(1)}%` : "..."}
                  </h3>
                </div>
              </div>
              <span className="text-[10px] text-[#2a2a2a] bg-[#F5EFE0] px-2 py-0.5 rounded-full font-medium">
                {summary ? t.pendingCount(pendingCount) : ""}
              </span>
            </div>

          </div>

          {/* Quick Summary Table / Recent Orders Preview */}
          <div className="bg-[#F5EFE0]/40 border border-[#E8E2D5] rounded-2xl p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-cormorant-garamond text-xl font-semibold text-[#5A121D]">{t.recentOrders}</h3>
                <p className="text-xs text-[#2a2a2a]">{t.recentOrdersSub}</p>
              </div>
              <button 
                onClick={() => window.location.href = '/admin/orders'} 
                className="text-xs font-medium text-[#5A121D] hover:underline cursor-pointer"
              >
                {t.viewAllOrders} &rarr;
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8E2D5] text-[10px] tracking-widest uppercase text-[#2a2a2a] font-semibold">
                    <th className="py-3 px-4">{t.thOrderId}</th>
                    <th className="py-3 px-4">{t.thCustomer}</th>
                    <th className="py-3 px-4">{t.thArrangement}</th>
                    <th className="py-3 px-4">{t.thTotal}</th>
                    <th className="py-3 px-4 text-right">{t.thStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E2D5]/60 text-xs">
                  {loading && (
                    <tr>
                      <td colSpan={5} className="py-6 px-4 text-center text-[#2a2a2a]">
                        {t.loadingOrders}
                      </td>
                    </tr>
                  )}

                  {!loading && recentOrders.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 px-4 text-center text-[#2a2a2a]">
                        {t.noOrders}
                      </td>
                    </tr>
                  )}

                  {!loading && recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="py-3 px-4 font-semibold text-[#5A121D]">
                        #{order.order_code}
                      </td>
                      <td className="py-3 px-4 text-[#2a2a2a]">{order.full_name}</td>
                      <td className="py-3 px-4 text-[#5A121D]">-</td>
                      <td className="py-3 px-4 text-[#5A121D]">
                        Rp{Number(order.total).toLocaleString("id-ID")}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-medium capitalize ${statusBadgeClass(
                            order.status
                          )}`}
                        >
                          {t.status[order.status] ?? order.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </motion.main>
      </div>

    </div>
  );
}
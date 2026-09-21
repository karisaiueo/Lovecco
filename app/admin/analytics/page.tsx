"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Users,
  Calendar,
  BarChart2,
  Loader2,
} from "lucide-react";

import Sidebar from "@/app/admin/components/sidebar";
import Navbar from "@/app/admin/components/navbar";
import { useLang } from "@/app/lib/lang";

interface AnalyticsData {
  summary: {
    total_revenue: number;
    paid_revenue: number;
    total_orders: number;
    completed_orders: number;
    total_customers: number;
    conversion_rate: number;
    revenue_growth: number;
    order_growth: number;
  };
  revenue_weeks: { label: string; amount: number; percent: number }[];
  top_products: { name: string; sales: number; revenue: number; growth: string }[];
}

export default function AnalyticsPage() {
  const [activeMenu, setActiveMenu] = useState("analytics");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<AnalyticsData | null>(null);

  const { lang } = useLang();

  const dict = {
    id: {
      navbarTitle: "Analitik Performa",
      pageTitle: "Wawasan & Pertumbuhan Toko",
      pageSubtitle:
        "Analisis metrik keuangan, tren penjualan, dan gambaran akuisisi pelanggan.",
      thisMonth: "Bulan Ini",
      loadingData: "Memuat data analitik...",
      noData: "Belum ada data analitik.",
      noDataHint: "Data akan tampil setelah ada pesanan masuk.",
      totalRevenue: "Total Pendapatan",
      totalOrders: "Total Pesanan",
      activeCustomers: "Pelanggan Aktif",
      conversionRate: "Tingkat Konversi",
      fromLastMonth: (pct: string) => `${pct}% dari bulan lalu`,
      completedOrders: (n: number) => `${n} pesanan selesai`,
      ordersNotCancelled: "pesanan tidak dibatalkan",
      revenueBreakdown: "Rincian Pendapatan",
      revenueBreakdownSub:
        "Distribusi pendapatan mingguan selama 4 minggu terakhir.",
      weekFallback: "Minggu 1",
      total: "Total",
      vsLastMonth: (pct: string) => `${pct}% vs bulan lalu`,
      topProducts: "Produk Terlaris",
      topProductsSub:
        "Rangkaian bunga terlaris yang menyumbang pendapatan tertinggi.",
      thProductName: "Nama Produk",
      thUnitsSold: "Unit Terjual",
      thRevenue: "Pendapatan",
      thShare: "Pangsa",
      noProductsSold: "Belum ada produk terjual.",
      pcs: (n: string) => `${n} pcs`,
      errorLoad: "Gagal mengambil data.",
    },
    en: {
      navbarTitle: "Performance Analytics",
      pageTitle: "Store Insights & Growth",
      pageSubtitle:
        "Analyze financial metrics, sales trends, and customer acquisition overview.",
      thisMonth: "This Month",
      loadingData: "Loading analytics data...",
      noData: "No analytics data yet.",
      noDataHint: "Data will appear once orders start coming in.",
      totalRevenue: "Total Revenue",
      totalOrders: "Total Orders",
      activeCustomers: "Active Customers",
      conversionRate: "Conversion Rate",
      fromLastMonth: (pct: string) => `${pct}% from last month`,
      completedOrders: (n: number) => `${n} completed orders`,
      ordersNotCancelled: "orders not cancelled",
      revenueBreakdown: "Revenue Breakdown",
      revenueBreakdownSub:
        "Weekly revenue distribution for the last 4 weeks.",
      weekFallback: "Week 1",
      total: "Total",
      vsLastMonth: (pct: string) => `${pct}% vs last month`,
      topProducts: "Top Performing Products",
      topProductsSub:
        "Best-selling flower arrangements contributing to highest revenue.",
      thProductName: "Product Name",
      thUnitsSold: "Units Sold",
      thRevenue: "Revenue",
      thShare: "Share",
      noProductsSold: "No products sold yet.",
      pcs: (n: string) => `${n} pcs`,
      errorLoad: "Failed to load data.",
    },
  };

  const t = dict[lang];

  useEffect(() => {
    fetch("/api/admin/analytics", {
      cache: "no-store",
      credentials: "include",
    })
      .then((res) => res.json())
      .then((json) => {
        if (!json.data) throw new Error(json.message || t.errorLoad);
        setData(json.data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const formatIDR = (value: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(value || 0);

  const formatNumber = (value: number) =>
    new Intl.NumberFormat("id-ID").format(value || 0);

  const summary = data?.summary;

  const statsCards = [
    {
      title: t.totalRevenue,
      value: summary ? formatIDR(summary.total_revenue) : "-",
      change: summary
        ? t.fromLastMonth(
            `${summary.revenue_growth >= 0 ? "+" : ""}${summary.revenue_growth.toFixed(1)}`
          )
        : "",
      isPositive: (summary?.revenue_growth ?? 0) >= 0,
      icon: DollarSign,
    },
    {
      title: t.totalOrders,
      value: summary ? formatNumber(summary.total_orders) : "-",
      change: summary
        ? t.fromLastMonth(
            `${summary.order_growth >= 0 ? "+" : ""}${summary.order_growth.toFixed(1)}`
          )
        : "",
      isPositive: (summary?.order_growth ?? 0) >= 0,
      icon: ShoppingBag,
    },
    {
      title: t.activeCustomers,
      value: summary ? formatNumber(summary.total_customers) : "-",
      change: `${t.completedOrders(summary?.completed_orders ?? 0)}`,
      isPositive: true,
      icon: Users,
    },
    {
      title: t.conversionRate,
      value: summary ? `${summary.conversion_rate.toFixed(1)}%` : "-",
      change: t.ordersNotCancelled,
      isPositive: true,
      icon: TrendingUp,
    },
  ];

  const maxPercent = Math.max(
    1,
    ...(data?.revenue_weeks.map((w) => w.percent) ?? [1])
  );

  return (
    <div className="min-h-screen bg-[#FFFBEF] text-[#5A121D] font-poppins flex flex-col md:flex-row overflow-hidden">
      <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />

      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        <div className="bg-[#FFFBEF]/90 backdrop-blur-md px-6 md:px-8 pt-4 md:pt-5 z-25 sticky top-0">
          <Navbar title={t.navbarTitle} />
        </div>

        <motion.main
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex-1 px-6 md:px-8 pb-12 overflow-y-auto space-y-6"
        >
          {/* Header & Filter */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="font-cormorant-garamond text-3xl font-normal text-[#5A121D] mb-1">
                {t.pageTitle}
              </h2>
              <p className="text-xs text-[#2a2a2a]">
                {t.pageSubtitle}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3.5 py-2 bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-xl text-xs font-medium text-[#5A121D]">
                <Calendar size={14} />
                <span>{t.thisMonth}</span>
              </div>
            </div>
          </div>

          {loading && (
            <div className="flex items-center justify-center py-16 text-xs text-[#2a2a2a] gap-2">
              <Loader2 size={14} className="animate-spin" />
              {t.loadingData}
            </div>
          )}

          {!loading && !data && (
            <div className="py-16 text-center text-xs text-[#2a2a2a]">
              <p className="mb-3">{error || t.noData}</p>
              <p>{t.noDataHint}</p>
            </div>
          )}

          {!loading && data && (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {statsCards.map((stat, idx) => {
                  const Icon = stat.icon;

                  return (
                    <div
                      key={idx}
                      className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-xs"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs text-[#2a2a2a] font-medium">
                          {stat.title}
                        </span>
                        <div className="p-2 bg-[#D8B4B4]/40 text-[#5A121D] rounded-xl">
                          <Icon size={16} />
                        </div>
                      </div>
                      <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] mb-1">
                        {stat.value}
                      </h3>
                      <p
                        className={`text-[11px] font-medium flex items-center gap-1 ${
                          stat.isPositive ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        <TrendingUp size={13} />
                        <span>{stat.change}</span>
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Section Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Revenue Breakdown */}
                <div className="lg:col-span-5 bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-cormorant-garamond text-2xl font-normal text-[#5A121D]">
                        {t.revenueBreakdown}
                      </h3>
                      <div className="p-1.5 bg-[#D8B4B4]/40 text-[#5A121D] rounded-lg">
                        <BarChart2 size={16} />
                      </div>
                    </div>
                    <p className="text-xs text-[#2a2a2a] mb-6">
                      {t.revenueBreakdownSub}
                    </p>
                  </div>

                  <div className="h-48 flex items-end justify-between gap-3 pt-6 px-2 border-b border-[#E8E2D5]">
                    {(data.revenue_weeks.length ? data.revenue_weeks : [{ label: t.weekFallback, amount: 0, percent: 0 }]).map(
                      (item, idx) => (
                        <div
                          key={idx}
                          className="flex-1 flex flex-col items-center gap-2 h-full justify-end group"
                        >
                          <span className="text-[10px] text-[#2a2a2a] opacity-0 group-hover:opacity-100 transition font-medium">
                            {formatIDR(item.amount)}
                          </span>
                          <div className="w-full bg-[#E8E2D5]/60 rounded-t-lg overflow-hidden h-full flex items-end">
                            <div
                              style={{
                                height: `${Math.max(4, (item.percent / maxPercent) * 100)}%`,
                              }}
                              className="w-full bg-[#5A121D] rounded-t-lg transition-all duration-500 group-hover:bg-[#7b1827]"
                            ></div>
                          </div>
                          <span className="text-[11px] font-medium text-[#2a2a2a]">
                            {item.label}
                          </span>
                        </div>
                      )
                    )}
                  </div>

                  <div className="flex justify-between items-center pt-4 text-xs">
                    <span className="text-[#2a2a2a]">
                      {t.total}:{" "}
                      <strong className="text-[#5A121D]">
                        {formatIDR(summary?.total_revenue ?? 0)}
                      </strong>
                    </span>
                    <span
                      className={`font-medium ${
                        (summary?.revenue_growth ?? 0) >= 0
                          ? "text-emerald-700"
                          : "text-rose-700"
                      }`}
                    >
                      {t.vsLastMonth(
                        `${(summary?.revenue_growth ?? 0) >= 0 ? "+" : ""}${(summary?.revenue_growth ?? 0).toFixed(1)}`
                      )}
                    </span>
                  </div>
                </div>

                {/* Top Performing Products */}
                <div className="lg:col-span-7 bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-6 shadow-xs">
                  <h3 className="font-cormorant-garamond text-2xl font-normal text-[#5A121D] mb-1">
                    {t.topProducts}
                  </h3>
                  <p className="text-xs text-[#2a2a2a] mb-4">
                    {t.topProductsSub}
                  </p>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#E8E2D5] text-[11px] text-[#2a2a2a] uppercase tracking-wider">
                          <th className="py-3 px-3 font-semibold">{t.thProductName}</th>
                          <th className="py-3 px-3 font-semibold">{t.thUnitsSold}</th>
                          <th className="py-3 px-3 font-semibold">{t.thRevenue}</th>
                          <th className="py-3 px-3 font-semibold text-right">{t.thShare}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E8E2D5]/50 text-xs">
                        {data.top_products.length === 0 && (
                          <tr>
                            <td
                              colSpan={4}
                              className="py-6 px-3 text-center text-[#2a2a2a]"
                            >
                              {t.noProductsSold}
                            </td>
                          </tr>
                        )}

                        {data.top_products.map((item, idx) => (
                          <tr key={idx} className="hover:bg-[#FFFBEF]/40 transition">
                            <td className="py-3.5 px-3 font-semibold text-[#5A121D]">
                              {item.name}
                            </td>
                            <td className="py-3.5 px-3 text-[#2a2a2a]">
                              {t.pcs(formatNumber(item.sales))}
                            </td>
                            <td className="py-3.5 px-3 font-medium text-[#5A121D]">
                              {formatIDR(item.revenue)}
                            </td>
                            <td className="py-3.5 px-3 text-right font-medium text-emerald-700">
                              {item.growth}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}
        </motion.main>
      </div>
    </div>
  );
}
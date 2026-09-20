"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bell, Package, Truck, CheckCircle2, Clock } from "lucide-react";
import { useLang } from "../../lib/lang";

interface NotificationItem {
  id: string;
  title: string;
  title_en: string | null;
  message: string;
  message_en: string | null;
  type: string;
  is_read: boolean;
  created_at: string;
}

function formatTime(value: string, lang: "id" | "en") {
  const date = new Date(value.includes("T") ? value : value.replace(" ", "T") + "Z");

  if (isNaN(date.getTime())) return value;

  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);

  if (lang === "id") {
    if (minutes < 1) return "Baru saja";
    if (minutes < 60) return `${minutes} menit yang lalu`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} jam yang lalu`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} hari yang lalu`;
  } else {
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} minutes ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} days ago`;
  }

  return date.toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getIcon(type: string) {
  const normalized = String(type || "").toLowerCase();

  if (normalized.includes("pack") || normalized.includes("proses")) {
    return <Package className="text-[#5A121D]" size={20} />;
  }

  if (normalized.includes("ship") || normalized.includes("kirim")) {
    return <Truck className="text-[#5A121D]" size={20} />;
  }

  if (normalized.includes("success") || normalized.includes("selesai")) {
    return <CheckCircle2 className="text-[#5A121D]" size={20} />;
  }

  return <Clock className="text-[#5A121D]" size={20} />;
}

const dict = {
  id: {
    title: "Notifikasi",
    subtitle:
      "Pantau status pesanan dan update terbaru dari toko kami di sini.",
    markAll: "Tandai semua dibaca",
    markingAll: "Menandai...",
    loading: "Memuat notifikasi...",
    emptyTitle: "Belum ada notifikasi",
    emptySub:
      "Kami akan memberi tahu Anda jika ada pembaruan status pesanan.",
    unreadBadge: "BELUM DIBACA",
    loadError: "Gagal mengambil notifikasi.",
  },
  en: {
    title: "Notifications",
    subtitle:
      "Monitor your order status and the latest updates from our store here.",
    markAll: "Mark all as read",
    markingAll: "Marking...",
    loading: "Loading notifications...",
    emptyTitle: "No notifications yet",
    emptySub:
      "We will let you know when there is an update on your order status.",
    unreadBadge: "UNREAD",
    loadError: "Failed to load notifications.",
  },
};

export default function Notifications() {
  const { lang } = useLang();
  const t = dict[lang];

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/user/notifications", { cache: "no-store" });
      const json = await res.json().catch(() => null);

      if (!res.ok || !Array.isArray(json?.data)) {
        throw new Error(json?.message || t.loadError);
      }

      setNotifications(
        (json.data as NotificationItem[]).map((n) => ({
          id: n.id,
          title: n.title,
          title_en: n.title_en ?? null,
          message: n.message,
          message_en: n.message_en ?? null,
          type: n.type,
          is_read: Boolean(n.is_read),
          created_at: n.created_at,
        }))
      );
    } catch (error) {
      console.error("USER_NOTIFICATIONS_LOAD_ERROR", error);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [t.loadError]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id: string) => {
    setNotifications((current) =>
      current.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );

    try {
      await fetch(`/api/user/notifications/${encodeURIComponent(id)}`, {
        method: "PATCH",
      });
    } catch (error) {
      console.error("USER_NOTIFICATION_READ_ERROR", error);
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll) return;

    const allRead = notifications.every((n) => n.is_read);
    if (allRead) return;

    setMarkingAll(true);
    setNotifications((current) =>
      current.map((n) => ({ ...n, is_read: true }))
    );

    try {
      await fetch("/api/user/notifications", { method: "PUT" });
    } catch (error) {
      console.error("USER_NOTIFICATION_READ_ALL_ERROR", error);
    } finally {
      setMarkingAll(false);
    }
  };

  const hasUnread = notifications.some((n) => !n.is_read);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="w-full text-[#2a2a2a] font-poppins"
    >
      {/* Header Halaman (Senada dengan Dashboard) */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-cormorant-garamond text-3xl md:text-4xl font-normal text-[#5A121D]">
            {t.title}
          </h2>
          <p className="text-xs text-[#2a2a2a] mt-1">
            {t.subtitle}
          </p>
        </div>

        {!loading && notifications.length > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={!hasUnread || markingAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#D8B4B4] bg-[#FFFBEF] text-[#5A121D] text-[11px] font-medium hover:bg-[#F5EFE0] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CheckCircle2 size={14} />
            {markingAll ? t.markingAll : t.markAll}
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-16 bg-[#F5EFE0]/40 rounded-2xl border border-[#E8E2D5] shadow-sm">
          <Bell size={40} className="mx-auto text-[#2a2a2a]/40 mb-3 animate-pulse" />
          <h4 className="font-cormorant-garamond text-2xl text-[#5A121D] mb-1 font-normal">
            {t.loading}
          </h4>
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-16 bg-[#F5EFE0]/40 rounded-2xl border border-[#E8E2D5] shadow-sm">
          <Bell size={40} className="mx-auto text-[#2a2a2a]/40 mb-3" />
          <h4 className="font-cormorant-garamond text-2xl text-[#5A121D] mb-1 font-normal">
            {t.emptyTitle}
          </h4>
          <p className="text-xs text-[#2a2a2a]">
            {t.emptySub}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {notifications.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => !item.is_read && handleMarkRead(item.id)}
              className={`bg-[#F5EFE0]/60 border rounded-xl p-5 flex items-start gap-4 shadow-sm hover:border-[#5A121D]/30 transition cursor-pointer ${
                item.is_read ? "border-[#E8E2D5]" : "border-[#D8B4B4]/70"
              }`}
            >
              <div className="p-3 bg-[#D8B4B4]/30 rounded-full flex-shrink-0 border border-[#D8B4B4]/50">
                {getIcon(item.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-3 mb-1">
                  <h4
                    className={`font-cormorant-garamond text-lg md:text-xl font-semibold text-[#5A121D] ${
                      item.is_read ? "opacity-80" : ""
                    }`}
                  >
                    {lang === "en" && item.title_en
                      ? item.title_en
                      : item.title}
                  </h4>
                  <span className="text-[10px] text-[#2a2a2a]/70 font-medium whitespace-nowrap">
                    {formatTime(item.created_at, lang)}
                  </span>
                </div>
                <p className="text-xs text-[#2a2a2a] leading-relaxed">
                  {lang === "en" && item.message_en
                    ? item.message_en
                    : item.message}
                </p>
                {!item.is_read && (
                  <span className="inline-block mt-2 bg-[#5A121D] text-[#FFFBEF] text-[9px] px-2 py-0.5 rounded-full tracking-wider font-medium">
                    {t.unreadBadge}
                  </span>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
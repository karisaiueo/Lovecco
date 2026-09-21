"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  ShoppingBag,
  Mail,
  AlertCircle,
  CheckCheck,
  Trash2,
  Clock,
  Search,
  Loader2,
} from "lucide-react";
import { useRouter } from "next/navigation";

import Sidebar from "../components/sidebar";
import Navbar from "../components/navbar";
import { useLang } from "../../lib/lang";

interface AdminNotification {
  id: string;
  type: string;
  title: string;
  title_en: string | null;
  message: string;
  message_en: string | null;
  order_id: string | null;
  is_read: number;
  created_at: string;
}

const TYPE_META: Record<
  string,
  { icon: typeof Bell; color: string }
> = {
  order: {
    icon: ShoppingBag,
    color: "bg-blue-100 text-blue-800",
  },
  message: {
    icon: Mail,
    color: "bg-emerald-100 text-emerald-800",
  },
  alert: {
    icon: AlertCircle,
    color: "bg-amber-100 text-amber-800",
  },
};

function formatRelativeTime(value: string, lang: "id" | "en"): string {
  if (!value) return "-";

  const date = new Date(value);

  if (isNaN(date.getTime())) return value;

  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);

  if (lang === "id") {
    if (minutes < 1) return "baru saja";
    if (minutes < 60) return `${minutes} menit lalu`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} jam lalu`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} hari lalu`;

    return date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minutes ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hours ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} days ago`;

  return date.toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function NotificationsPage() {
  const router = useRouter();
  const { lang } = useLang();

  const dict = {
    id: {
      navbarTitle: "Pusat Notifikasi",
      pageTitle: "Notifikasi & Aktivitas",
      pageSubtitle: "Notifikasi pesanan baru dan mail masuk.",
      unreadSuffix: (n: number) => `(${n} belum dibaca)`,
      searchPlaceholder: "Cari notifikasi...",
      markAllRead: "Tandai semua dibaca",
      loading: "Memuat notifikasi...",
      deleteTitle: "Hapus notifikasi",
      noMatch: "Tidak ada notifikasi yang cocok.",
      noNotifications: "Belum ada notifikasi.",
    },
    en: {
      navbarTitle: "Notifications Center",
      pageTitle: "Notifications & Activity",
      pageSubtitle: "New order and incoming mail notifications.",
      unreadSuffix: (n: number) => `(${n} unread)`,
      searchPlaceholder: "Search notifications...",
      markAllRead: "Mark all as read",
      loading: "Loading notifications...",
      deleteTitle: "Delete notification",
      noMatch: "No matching notifications.",
      noNotifications: "No notifications yet.",
    },
  };

  const t = dict[lang];

  const [activeMenu, setActiveMenu] = useState("notifications");
  const [searchQuery, setSearchQuery] = useState("");
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/notifications", {
        cache: "no-store",
        credentials: "include",
      });

      const data = await res.json();

      if (res.ok && Array.isArray(data.data)) {
        setNotifications(data.data);
      }
    } catch {
      // abaikan
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (item: AdminNotification) => {
    if (item.is_read) return;

    if (item.type === "order" && item.order_id) {
      router.push(`/admin/orders/${item.order_id}`);
    } else if (item.type === "message") {
      router.push("/admin/mail");
    }

    setMarking(item.id);

    try {
      await fetch(`/api/admin/notifications/${item.id}`, {
        method: "PUT",
        credentials: "include",
      });
    } catch {
      // abaikan
    } finally {
      setMarking(null);
    }

    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, is_read: 1 } : n))
    );
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch("/api/admin/notifications/read-all", {
        method: "PUT",
        credentials: "include",
      });

      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      }
    } catch {
      // abaikan
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/notifications/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (res.ok) {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
      }
    } catch {
      // abaikan
    }
  };

  const filteredNotifications = notifications.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.message.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const unreadCount = notifications.filter((n) => !n.is_read).length;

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
          className="flex-1 px-6 md:px-8 pb-12 overflow-y-auto"
        >
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div>
              <h2 className="font-cormorant-garamond text-3xl font-normal text-[#5A121D] mb-1">
                {t.pageTitle}
              </h2>
              <p className="text-xs text-[#2a2a2a]">
                {t.pageSubtitle}
                {unreadCount > 0 && (
                  <span className="ml-1 font-semibold text-[#5A121D]">
                    {t.unreadSuffix(unreadCount)}
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-start md:justify-end">
              <div className="relative w-full sm:w-56">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#2a2a2a]/60">
                  <Search size={13} />
                </span>
                <input
                  type="text"
                  placeholder={t.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D] placeholder:text-[#2a2a2a]/50 transition shadow-xs"
                />
              </div>

              <button
                onClick={handleMarkAllRead}
                disabled={unreadCount === 0 || loading}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-xl text-xs font-medium text-[#5A121D] hover:bg-[#D8B4B4]/30 transition cursor-pointer disabled:opacity-50 shadow-xs"
              >
                <CheckCheck size={14} />
                <span>{t.markAllRead}</span>
              </button>
            </div>
          </div>

          <div className="space-y-3 w-full">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-[#2a2a2a]">
                <Loader2 size={14} className="animate-spin" />
                {t.loading}
              </div>
            ) : filteredNotifications.length > 0 ? (
              filteredNotifications.map((item) => {
                const meta = TYPE_META[item.type] ?? TYPE_META.alert;
                const IconComponent = meta.icon;

                return (
                  <motion.div
                    key={item.id}
                    whileHover={{ y: -1 }}
                    className={`p-4 rounded-2xl border transition-all flex items-start gap-4 shadow-xs w-full cursor-pointer ${
                      item.is_read
                        ? "bg-[#F5EFE0]/30 border-[#E8E2D5]/70 opacity-80"
                        : "bg-[#F5EFE0]/80 border-[#E8E2D5] shadow-sm"
                    }`}
                    onClick={() => handleMarkRead(item)}
                  >
                    <div className={`p-2.5 rounded-xl mt-0.5 ${meta.color}`}>
                      <IconComponent size={18} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1 gap-2">
                        <h4 className="text-xs font-semibold text-[#5A121D]">
                          {item.title}
                        </h4>
                        <span className="text-[10px] text-[#2a2a2a] flex items-center gap-1 flex-shrink-0">
                          <Clock size={11} />
                          {formatRelativeTime(item.created_at, lang)}
                        </span>
                      </div>

                      <p className="text-xs text-[#2a2a2a] leading-relaxed">
                        {item.message}
                      </p>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(item.id);
                      }}
                      title={t.deleteTitle}
                      className="p-1.5 text-[#2a2a2a]/60 hover:text-rose-600 transition cursor-pointer flex-shrink-0"
                    >
                      <Trash2 size={13} />
                    </button>

                    {marking === item.id && (
                      <Loader2 size={14} className="animate-spin self-center" />
                    )}

                    {!item.is_read && (
                      <div className="w-2 h-2 rounded-full bg-[#5A121D] self-center flex-shrink-0"></div>
                    )}
                  </motion.div>
                );
              })
            ) : (
              <div className="text-center py-12 bg-[#F5EFE0]/30 border border-[#E8E2D5] rounded-2xl">
                <Bell size={20} className="mx-auto mb-2 text-[#5A121D]/40" />
                <p className="text-xs text-[#2a2a2a]">
                  {searchQuery
                    ? t.noMatch
                    : t.noNotifications}
                </p>
              </div>
            )}
          </div>
        </motion.main>
      </div>
    </div>
  );
}
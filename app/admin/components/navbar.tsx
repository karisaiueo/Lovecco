"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, LogOut, Menu } from "lucide-react";

import { useLang } from "../../lib/lang";

interface NavbarProps {
  title: string;
}

function getInitials(name?: string): string {
  if (!name) return "CV";

  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "CV";

  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Navbar({ title }: NavbarProps) {
  const router = useRouter();

  const { lang, setLang } = useLang();

  const [unreadCount, setUnreadCount] = useState(0);
  const [adminName, setAdminName] = useState<string>("");
  const [adminInitials, setAdminInitials] = useState("CV");
  const [loggingOut, setLoggingOut] = useState(false);

  const dict = {
    id: {
      welcomeBack: "Selamat datang kembali di pusat kendali butik Anda.",
      notifications: "Notifikasi",
      logout: "Keluar",
      confirmLogout: "Yakin ingin keluar dari dasbor admin?",
      profile: "Pengaturan Profil",
      idButton: "Bahasa Indonesia",
      enButton: "English",
      openMenu: "Buka Menu",
    },
    en: {
      welcomeBack: "Welcome back to your boutique command center.",
      notifications: "Notifications",
      logout: "Logout",
      confirmLogout:
        "Are you sure you want to sign out of the admin dashboard?",
      profile: "Profile Settings",
      idButton: "Indonesian",
      enButton: "Bahasa Inggris",
      openMenu: "Open Menu",
    },
  };

  const t = dict[lang];

  useEffect(() => {
    fetch("/api/auth/me", {
      cache: "no-store",
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const name = data?.user?.name ?? "";
        if (name) {
          setAdminName(name);
          setAdminInitials(getInitials(name));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const loadUnread = () => {
      fetch("/api/admin/notifications", {
        cache: "no-store",
        credentials: "include",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          setUnreadCount(Number(data?.unread_count ?? 0));
        })
        .catch(() => {});
    };

    loadUnread();
    const timer = setInterval(loadUnread, 30000);

    return () => clearInterval(timer);
  }, []);

  const handleLogout = async () => {
    if (!window.confirm(t.confirmLogout)) return;

    setLoggingOut(true);

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      router.push("/?tab=login");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  };

  return (
    <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#E8E2D5] mb-6 font-poppins">
      <div className="flex items-center gap-3">
        {/* HAMBURGER (MOBILE) */}
        <button
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("lovecco:admin-open-menu")
            )
          }
          title={t.openMenu}
          aria-label={t.openMenu}
          className="md:hidden text-[#5A121D] hover:text-[#2a2a2a] transition cursor-pointer p-0.5"
        >
          <Menu size={22} />
        </button>

        <div>
          <h2 className="font-cormorant-garamond text-3xl font-semibold text-[#5A121D]">
            {title}
          </h2>
          <p className="text-xs text-[#2a2a2a]">{t.welcomeBack}</p>
        </div>
      </div>

      <div className="flex items-center gap-4 w-full sm:w-auto justify-end">
        <div className="flex items-center border border-[#E8E2D5] rounded-full p-0.5">
          <button
            onClick={() => setLang("id")}
            title={t.idButton}
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold leading-none transition cursor-pointer ${
              lang === "id"
                ? "bg-[#5A121D] text-[#FFFBEF]"
                : "text-[#2a2a2a] hover:text-[#5A121D]"
            }`}
          >
            ID
          </button>
          <button
            onClick={() => setLang("en")}
            title={t.enButton}
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold leading-none transition cursor-pointer ${
              lang === "en"
                ? "bg-[#5A121D] text-[#FFFBEF]"
                : "text-[#2a2a2a] hover:text-[#5A121D]"
            }`}
          >
            EN
          </button>
        </div>

        {/* Tombol Lonceng (Notifications) */}
        <button 
          onClick={() => router.push("/admin/notifications")}
          title={t.notifications}
          className="relative text-[#5A121D] hover:text-[#2a2a2a] transition cursor-pointer p-1"
        >
          <Bell size={20} />
          {unreadCount > 0 ? (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#5A121D] text-[#FFFBEF] text-[9px] font-semibold flex items-center justify-center">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          ) : (
            <span className="absolute top-0.5 right-0.5 w-2 h-2 bg-[#5A121D] rounded-full"></span>
          )}
        </button>

        {/* Tombol Logout */}
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          title={t.logout}
          className="text-[#5A121D] hover:text-[#2a2a2a] transition cursor-pointer p-1 disabled:opacity-50"
        >
          {loggingOut ? (
            <span className="block w-5 h-5 rounded-full border-2 border-[#D8B4B4] border-t-[#5A121D] animate-spin"></span>
          ) : (
            <LogOut size={20} />
          )}
        </button>

        {/* User Profile Avatar Link ke /admin/profile */}
        <div className="pl-3 border-l border-[#E8E2D5]">
          <div 
            onClick={() => router.push("/admin/profile")}
            title={adminName || t.profile}
            className="w-8 h-8 rounded-full bg-[#D8B4B4] flex items-center justify-center text-[#5A121D] font-semibold text-xs border border-[#E8E2D5] cursor-pointer hover:opacity-90 transition"
          >
            {adminInitials}
          </div>
        </div>
      </div>
    </header>
  );
}
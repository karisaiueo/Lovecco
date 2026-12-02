"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

import {
  Package,
  ShoppingBag,
  Users,
  MessageSquare,
  Mail,
  Bell,
  UserRound,
  BarChart3,
  LayoutDashboard,
  BadgePercent,
  LucideIcon,
  Menu,
  X,
} from "lucide-react";

interface SidebarProps {
  activeMenu: string;
  setActiveMenu: (menu: string) => void;
}

interface MenuItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
}

// =====================================================
// MENU UTAMA
// =====================================================

const MAIN_MENU: MenuItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    path: "/admin/dashboard",
    icon: BarChart3,
  },
  {
    id: "analytics",
    label: "Analytics",
    path: "/admin/analytics",
    icon: LayoutDashboard,
  },
];

// =====================================================
// MENU SETELAH ORDER FORMS
// =====================================================

const MAIN_MENU_AFTER_FORMS: MenuItem[] = [
  {
    id: "inventory",
    label: "Product",
    path: "/admin",
    icon: Package,
  },
  {
    id: "orders",
    label: "Orders",
    path: "/admin/orders",
    icon: ShoppingBag,
  },
  {
    id: "discounts",
    label: "Diskon",
    path: "/admin/discounts",
    icon: BadgePercent,
  },
  {
    id: "management",
    label: "Users",
    path: "/admin/management",
    icon: Users,
  },
  {
    id: "reviews",
    label: "Reviews",
    path: "/admin/reviews",
    icon: MessageSquare,
  },
  {
    id: "mail",
    label: "Mail & Messages",
    path: "/admin/mail",
    icon: Mail,
  },
];

// =====================================================
// GENERAL MENU
// =====================================================

const GENERAL_MENU: MenuItem[] = [
  {
    id: "notifications",
    label: "Notifications",
    path: "/admin/notifications",
    icon: Bell,
  },
  {
    id: "profile",
    label: "Profile Settings",
    path: "/admin/profile",
    icon: UserRound,
  },
];

// =====================================================
// SIDEBAR
// =====================================================

export default function Sidebar({
  activeMenu,
  setActiveMenu,
}: SidebarProps) {
  const router = useRouter();

  // Jumlah notifikasi admin yang belum dibaca
  const [unreadCount, setUnreadCount] = useState(0);

  // Jumlah pesan (mail) admin yang belum dibaca
  const [mailUnreadCount, setMailUnreadCount] = useState(0);

  // Drawer (hamburger) untuk layar kecil
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    const openFromNavbar = () => setIsMobileOpen(true);
    window.addEventListener(
      "lovecco:admin-open-menu",
      openFromNavbar
    );

    return () =>
      window.removeEventListener(
        "lovecco:admin-open-menu",
        openFromNavbar
      );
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

      fetch("/api/admin/messages", {
        cache: "no-store",
        credentials: "include",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const all = Array.isArray(data?.data) ? data.data : [];
          setMailUnreadCount(
            all.filter(
              (message: any) => message.status === "unread"
            ).length
          );
        })
        .catch(() => {});
    };

    loadUnread();
    const timer = setInterval(loadUnread, 30000);

    return () => clearInterval(timer);
  }, []);

  // =====================================================
  // HANDLE MENU CLICK
  // =====================================================

  const handleMenuClick = (id: string, path: string) => {
    setActiveMenu(id);
    setIsMobileOpen(false);
    router.push(path);
  };

  // =====================================================
  // MENU BUTTON
  // =====================================================

  const renderMenuButton = ({
    id,
    label,
    path,
    icon: Icon,
  }: MenuItem) => (
    <button
      key={id}
      onClick={() => handleMenuClick(id, path)}
      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition cursor-pointer ${
        activeMenu === id
          ? "bg-[#D8B4B4]/50 text-[#5A121D] font-semibold shadow-xs"
          : "text-[#2a2a2a] hover:bg-[#F5EFE0] hover:text-[#5A121D]"
      }`}
    >
      <Icon
        size={17}
        className={
          activeMenu === id
            ? "text-[#5A121D]"
            : "text-[#2a2a2a]"
        }
      />

      <span>{label}</span>

      {id === "notifications" && unreadCount > 0 && (
        <span className="ml-auto flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full bg-[#5A121D] text-[#FFFBEF] text-[10px] font-semibold">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}

      {id === "mail" && mailUnreadCount > 0 && (
        <span className="ml-auto flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full bg-[#5A121D] text-[#FFFBEF] text-[10px] font-semibold">
          {mailUnreadCount > 99 ? "99+" : mailUnreadCount}
        </span>
      )}
    </button>
  );

  // =====================================================
  // RETURN
  // =====================================================

  const renderSidebarBody = (
    <>
      <div className="flex-1 overflow-y-auto px-6 py-6 pr-1">
        {/* =================================================
            BRAND
        ================================================= */}

        <div className="flex items-center gap-3 mb-8">
          <div>
            <h2 className="font-cormorant-garamond text-[35px] font-bold tracking-wide text-[#5A121D] leading-tight">
              Loveccoo
            </h2>

            <p className="text-[10px] text-[#2a2a2a] tracking-wider uppercase">
              Admin Dashboard
            </p>
          </div>
        </div>

        {/* =================================================
            MENU
        ================================================= */}

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2a2a2a]/70 mb-2 px-3">
            Menu
          </p>

          <nav className="space-y-1">
            {/* Dashboard + Analytics */}
            {MAIN_MENU.map(renderMenuButton)}

            {/* =================================================
                PRODUCT, STOCK, ORDERS, USERS, DLL
            ================================================= */}

            {MAIN_MENU_AFTER_FORMS.map(
              renderMenuButton
            )}
          </nav>
        </div>

        {/* =================================================
            GENERAL
        ================================================= */}

        <div className="mt-7">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2a2a2a]/70 mb-2 px-3">
            General
          </p>

          <nav className="space-y-1">
            {GENERAL_MENU.map(renderMenuButton)}
          </nav>
        </div>
      </div>

      {/* =================================================
          FOOTER
      ================================================= */}

      <div className="px-6 pb-6 pt-4 border-t border-[#E8E2D5]/60 flex-shrink-0">
        <p className="text-[10px] text-[#2a2a2a] text-center">
          &copy; 2026 Petals &amp; Poetry
        </p>
      </div>
    </>
  );

  return (
    <>
      {/* =================================================
          DESKTOP SIDEBAR (>= md)
      ================================================= */}
      <aside className="hidden md:flex md:w-64 bg-[#FFFBEF] border-r border-[#E8E2D5] flex flex-col flex-shrink-0 font-poppins h-screen sticky top-0">
        {renderSidebarBody}
      </aside>

      {/* =================================================
          MOBILE DRAWER SIDEBAR (< md)
      ================================================= */}
      <AnimatePresence>
        {isMobileOpen && (
          <div className="fixed inset-0 z-[70] md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsMobileOpen(false)}
              className="absolute inset-0 bg-[#2a2a2a]/50"
            />

            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{
                type: "tween",
                duration: 0.3,
                ease: "easeOut",
              }}
              className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-[#FFFBEF] shadow-2xl flex flex-col font-poppins"
            >
              <button
                onClick={() => setIsMobileOpen(false)}
                aria-label="Tutup menu"
                className="absolute top-4 right-4 z-10 text-[#2a2a2a] hover:text-[#5A121D] transition cursor-pointer p-1"
              >
                <X size={18} />
              </button>

              <div className="h-full">{renderSidebarBody}</div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LogOut, Menu, X } from "lucide-react";

interface SidebarUser {
  id: string;
  name: string;
  username?: string | null;
  email: string;
  profile_image?: string | null;
  role: "customer" | "admin";
}

interface SidebarProps {
  user?: SidebarUser;
  activeTab: "dashboard" | "profile" | "orders" | "trackorder";
  setActiveTab: (
    tab: "dashboard" | "profile" | "orders" | "trackorder"
  ) => void;
  onLogout?: () => void;
}

export default function Sidebar({
  user,
  activeTab,
  setActiveTab,
  onLogout,
}: SidebarProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const menuItems = [
    { id: "dashboard", label: "Dashboard" },
    { id: "profile", label: "Profile" },
    { id: "orders", label: "My Orders" },
  ];

  const initials = (user?.name || "U")
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const goToTab = (tab: "dashboard" | "profile" | "orders" | "trackorder") => {
    setIsMobileOpen(false);
    setActiveTab(tab);
  };

  const renderBody = (
    <>
      <div>
        {/* USER INFO */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-24 h-24 mb-4 relative">
            <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#5A121D]/20 bg-[#D8B4B4]/40">
              {user?.profile_image ? (
                <img
                  src={user.profile_image}
                  alt="Profile Avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#5A121D] font-semibold text-2xl">
                  {initials}
                </div>
              )}
            </div>
          </div>

          <span className="text-[12px] tracking-wide text-[#2a2a2a]">
            @{user?.username || "user"}
          </span>

          <h4 className="font-cormorant-garamond text-[24px] text-[#5A121D] leading-tight mt-0.5">
            {user?.name || "User"}
          </h4>
        </div>

        {/* NAVIGATION */}
        <nav className="space-y-1.5">
          {menuItems.map((item) => {
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() =>
                  goToTab(
                    item.id as
                      | "dashboard"
                      | "profile"
                      | "orders"
                      | "trackorder"
                  )
                }
                className={`relative w-full text-left px-4 py-2.5 rounded-lg text-[12px] tracking-wide transition-colors duration-200 cursor-pointer z-10 ${
                  isActive
                    ? "font-semibold text-[#5A121D]"
                    : "text-[#2a2a2a] hover:text-[#5A121D]"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebarActiveBackground"
                    className="absolute inset-0 bg-[#D8B4B4] rounded-lg -z-10"
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 30,
                    }}
                  />
                )}

                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* LOG OUT */}
      <motion.button
        whileHover={{
          x: 3,
          backgroundColor: "rgba(90, 18, 29, 0.08)",
        }}
        whileTap={{ scale: 0.98 }}
        onClick={onLogout}
        className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-[12px] font-medium tracking-wide text-[#5A121D] bg-[#D8B4B4]/30 border border-[#5A121D]/15 transition cursor-pointer mt-auto pt-4 shadow-sm"
      >
        <LogOut size={16} className="text-[#5A121D]" />
        <span>Log Out</span>
      </motion.button>
    </>
  );

  return (
    <>
      {/* =================================================
          MOBILE TOGGLE (hamburger)
      ================================================= */}
      <button
        onClick={() => setIsMobileOpen(true)}
        className="md:hidden w-full flex items-center justify-between px-4 py-3 bg-[#F5EFE0]/60 rounded-2xl border border-[#E8E2D5] text-[#5A121D] cursor-pointer transition hover:bg-[#F5EFE0]"
        aria-label="Buka menu akun"
      >
        <span className="font-cormorant-garamond text-xl text-[#5A121D] font-semibold">
          {user?.name || "My Account"}
        </span>
        <Menu size={20} />
      </button>

      {/* =================================================
          DESKTOP SIDEBAR (>= md)
      ================================================= */}
      <motion.aside
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="hidden md:flex md:w-64 flex-shrink-0 bg-[#F5EFE0]/60 p-6 rounded-2xl flex flex-col justify-between h-full overflow-y-auto font-poppins"
      >
        {renderBody}
      </motion.aside>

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
              className="absolute inset-0 bg-[#2a2a2a]/45"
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
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8E2D5] flex-shrink-0">
                <span className="font-cormorant-garamond text-2xl font-semibold text-[#5A121D]">
                  {user?.name || "Account"}
                </span>
                <button
                  onClick={() => setIsMobileOpen(false)}
                  className="text-[#2a2a2a] hover:text-[#5A121D] transition cursor-pointer"
                  aria-label="Tutup menu"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5 h-full">
                {renderBody}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
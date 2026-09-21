"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useLang } from "../../lib/lang";

import {
  Search,
  User,
  ShoppingBag,
  Bell,
  X,
  Flower2,
  Menu,
} from "lucide-react";

type TabType =
  | "home"
  | "collection"
  | "about"
  | "login"
  | "cart"
  | "checkout"
  | "notifications"
  | "contact"
  | "buynow"
  | "detail";

interface NavbarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

const NAV_LINKS: {
  tab: TabType;
  labelKey: "home" | "collection" | "about";
}[] = [
  { tab: "home", labelKey: "home" },
  { tab: "collection", labelKey: "collection" },
  { tab: "about", labelKey: "about" },
];

const NAV_ICONS = [
  {
    tab: "login" as TabType,
    icon: User,
    ariaLabelKey: "profile" as const,
  },
  {
    tab: "notifications" as TabType,
    icon: Bell,
    ariaLabelKey: "notifications" as const,
  },
  {
    tab: "cart" as TabType,
    icon: ShoppingBag,
    ariaLabelKey: "cart" as const,
  },
];

const dict = {
  id: {
    home: "Beranda",
    collection: "Koleksi",
    about: "Tentang Kami",
    contact: "Kontak",
    profile: "Profil",
    notifications: "Notifikasi",
    cart: "Keranjang",
    search: "Cari",
    searchPlaceholder: "Cari bunga, buket, atau kesempatan...",
    closeSearch: "Tutup pencarian",
    searching: "Mencari produk...",
    noProducts: "Tidak ada produk ditemukan.",
    floralFallback: "Aransemen bunga yang indah",
    btnId: "Bahasa Indonesia",
    btnEn: "English",
    openMenu: "Buka menu",
    closeMenu: "Tutup menu",
    myAccount: "Akun Saya",
  },
  en: {
    home: "Home",
    collection: "Collection",
    about: "About Us",
    contact: "Contact",
    profile: "Profile",
    notifications: "Notifications",
    cart: "Cart",
    search: "Search",
    searchPlaceholder: "Search for flowers, bouquets, or occasions...",
    closeSearch: "Close search",
    searching: "Searching products...",
    noProducts: "No products found.",
    floralFallback: "Beautiful floral arrangement",
    btnId: "Indonesian",
    btnEn: "Bahasa Inggris",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    myAccount: "My Account",
  },
};

interface SearchResult {
  id: string;
  name: string;
  description: string | null;
  price: number | string;
  image_url: string | null;
}

export default function Navbar({
  activeTab,
  onTabChange,
}: NavbarProps) {
  const router = useRouter();
  const { lang, setLang } = useLang();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const t = dict[lang];

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(searchQuery.trim())}`
        );

        const json = await res.json();

        const data = Array.isArray(json.data) ? json.data : [];

        setSearchResults(data);
      } catch (error) {
        console.error("Search error:", error);
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const formatSearchPrice = (value: number | string) =>
    "Rp " + Number(value ?? 0).toLocaleString("id-ID");

  const openSearchResult = (result: SearchResult) => {
    setIsSearchOpen(false);
    setSearchQuery("");
    router.push(
      `/?tab=detail&product=${encodeURIComponent(result.id)}`
    );
  };

  const goToTab = (tab: TabType) => {
    setIsSearchOpen(false);
    onTabChange(tab);
  };

  const goToTabFromMenu = (tab: TabType) => {
    setIsMobileMenuOpen(false);
    goToTab(tab);
  };

  return (
    <>
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#FFFBEF]/90 backdrop-blur-md border-b border-[#E8E2D5]/60">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between font-poppins text-[12px] tracking-wide">

        {/* MENU KIRI */}
        <div className="flex items-center gap-5 sm:gap-8 text-[#2a2a2a]">

          {/* HAMBURGER (MOBILE) */}
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="md:hidden cursor-pointer transition-colors duration-200 hover:text-[#5A121D]"
            aria-label={t.openMenu}
            title={t.openMenu}
          >
            <Menu size={22} />
          </button>

          <div className="hidden md:flex items-center gap-5 sm:gap-8">
          {NAV_LINKS.map(({ tab, labelKey }) => {
            const isActive = activeTab === tab;

            return (
              <button
                key={tab}
                onClick={() => goToTab(tab)}
                className={`
                  relative py-1 cursor-pointer
                  transition-colors duration-200
                  ${
                    isActive
                      ? "text-[#5A121D] font-semibold"
                      : "text-[#2a2a2a] hover:text-[#5A121D]"
                  }
                `}
              >
                {t[labelKey]}

                {isActive && (
                  <span
                    className="
                      absolute
                      left-0
                      right-0
                      bottom-0
                      h-[2px]
                      bg-[#5A121D]
                      origin-bottom
                      animate-underlineUp
                    "
                  />
                )}
              </button>
            );
          })}

          {/* CONTACT */}
          <button
            onClick={() => goToTab("contact")}
            className={`
              relative py-1
              transition-colors duration-200
              cursor-pointer
              ${
                activeTab === "contact"
                  ? "text-[#5A121D] font-semibold"
                  : "text-[#2a2a2a] hover:text-[#5A121D]"
              }
            `}
          >
            {t.contact}

            {activeTab === "contact" && (
              <span
                className="
                  absolute
                  left-0
                  right-0
                  bottom-0
                  h-[2px]
                  bg-[#5A121D]
                  origin-bottom
                  animate-underlineUp
                "
              />
            )}
          </button>
          </div>
        </div>

        {/* ICON KANAN */}
        <div className="flex items-center gap-4 sm:gap-5 text-[#2a2a2a]">

          {/* SEARCH */}
          <button
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            className={`
              relative
              cursor-pointer
              transition-colors duration-200
              hover:text-[#5A121D]
              ${isSearchOpen ? "text-[#5A121D]" : ""}
            `}
            aria-label={t.search}
          >
            <Search size={18} />
          </button>

          {/* USER / NOTIFICATION / CART */}
          {NAV_ICONS.map(
            ({ tab, icon: Icon, ariaLabelKey }) => {
              const isActive = activeTab === tab;

              return (
                <React.Fragment key={tab}>
                  {tab === "notifications" && (
                    <div className="flex items-center border border-[#E8E2D5] rounded-full p-0.5">
                      <button
                        onClick={() => setLang("id")}
                        title={t.btnId}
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
                        title={t.btnEn}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold leading-none transition cursor-pointer ${
                          lang === "en"
                            ? "bg-[#5A121D] text-[#FFFBEF]"
                            : "text-[#2a2a2a] hover:text-[#5A121D]"
                        }`}
                      >
                        EN
                      </button>
                    </div>
                  )}

                  <button
                    onClick={() => goToTab(tab)}
                  aria-label={t[ariaLabelKey]}
                  className={`
                    relative
                    py-1
                    cursor-pointer
                    transition-colors duration-200
                    ${
                      isActive
                        ? "text-[#5A121D]"
                        : "text-[#2a2a2a] hover:text-[#5A121D]"
                    }
                  `}
                >
                  <Icon size={18} />

                  {isActive && (
                    <span
                      className="
                        absolute
                        left-0
                        right-0
                        bottom-0
                        h-[2px]
                        bg-[#5A121D]
                        origin-bottom
                        animate-underlineUp
                      "
                    />
                  )}

                  {tab === "notifications" && (
                    <span
                      className="
                        absolute
                        -top-0.5
                        -right-0.5
                        w-1.5
                        h-1.5
                        bg-[#5A121D]
                        rounded-full
                      "
                    />
                  )}
                </button>
                </React.Fragment>
              );
            }
          )}
        </div>
      </nav>

      {/* SEARCH DROPDOWN */}
      {isSearchOpen && (
        <div
          className="
            border-t
            border-[#E8E2D5]
            bg-[#FFFBEF]
            shadow-sm
            animate-searchDown
          "
        >
          <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
            <Search
              size={18}
              className="text-[#2a2a2a] flex-shrink-0"
            />

            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="
                w-full
                bg-transparent
                font-poppins
                text-xs
                text-[#5A121D]
                placeholder:text-[#2a2a2a]/60
                outline-none
              "
            />

            <button
              onClick={() => setIsSearchOpen(false)}
              className="
                text-[#2a2a2a]
                hover:text-[#5A121D]
                transition
                cursor-pointer
              "
              aria-label={t.closeSearch}
            >
              <X size={18} />
            </button>
          </div>

          {searchQuery.trim() && (
            <div className="max-w-3xl mx-auto px-4 pb-4">
              {searching ? (
                <p className="font-poppins text-[11px] text-[#2a2a2a]/60">
{t.searching}
                </p>
              ) : searchResults.length === 0 ? (
                <p className="font-poppins text-[11px] text-[#2a2a2a]/60">
{t.noProducts}
                </p>
              ) : (
                <ul className="max-h-[320px] overflow-y-auto divide-y divide-[#E8E2D5]/60 border border-[#E8E2D5] bg-[#FFFBEF] rounded-lg shadow-sm">
                  {searchResults.map((result) => (
                    <li key={result.id}>
                      <button
                        type="button"
                        onClick={() => openSearchResult(result)}
                        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-[#F5EFE0] transition cursor-pointer group"
                      >
                        <div className="w-11 h-11 rounded-[5px] overflow-hidden bg-[#EAE1D0] shrink-0 flex items-center justify-center text-[#5A121D]/15">
                          {result.image_url ? (
                            <img
                              src={result.image_url}
                              alt={result.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Flower2 size={20} strokeWidth={1} />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="font-poppins text-xs text-[#5A121D] font-medium truncate">
                            {result.name}
                          </p>

                          <p className="font-poppins text-[10px] text-[#2a2a2a] mt-0.5 line-clamp-1 break-words">
                            {result.description || t.floralFallback}
                          </p>
                        </div>

                        <span className="font-poppins text-[11px] text-[#5A121D] font-medium whitespace-nowrap">
                          {formatSearchPrice(result.price)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </header>

    {/* ======================================================
        MOBILE DRAWER SIDEBAR
    ====================================================== */}
    <AnimatePresence>
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[70] md:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsMobileMenuOpen(false)}
            className="absolute inset-0 bg-[#2a2a2a]/45"
          />

          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "tween", duration: 0.3, ease: "easeOut" }}
            className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-[#FFFCF2] shadow-2xl flex flex-col font-poppins"
          >
            {/* HEADER DRAWER */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8E2D5]">
              <span className="font-cormorant-garamond text-3xl text-[#5A121D] tracking-wide">
                LOVECCO
              </span>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-[#2a2a2a] hover:text-[#5A121D] transition cursor-pointer"
                aria-label={t.closeMenu}
                title={t.closeMenu}
              >
                <X size={20} />
              </button>
            </div>

            {/* NAV DRAWER */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-1">
              {NAV_LINKS.map(({ tab, labelKey }) => {
                const isActive = activeTab === tab;

                return (
                  <button
                    key={tab}
                    onClick={() => goToTabFromMenu(tab)}
                    className={`w-full text-left px-3 py-3 rounded-xl text-sm transition-colors duration-200 cursor-pointer ${
                      isActive
                        ? "bg-[#D8B4B4]/40 font-semibold text-[#5A121D]"
                        : "text-[#2a2a2a] hover:bg-[#F5EFE0] hover:text-[#5A121D]"
                    }`}
                  >
                    {t[labelKey]}
                  </button>
                );
              })}

              <button
                onClick={() => goToTabFromMenu("contact")}
                className={`w-full text-left px-3 py-3 rounded-xl text-sm transition-colors duration-200 cursor-pointer ${
                  activeTab === "contact"
                    ? "bg-[#D8B4B4]/40 font-semibold text-[#5A121D]"
                    : "text-[#2a2a2a] hover:bg-[#F5EFE0] hover:text-[#5A121D]"
                }`}
              >
                {t.contact}
              </button>

              <div className="h-px bg-[#E8E2D5] my-3" />

              {NAV_ICONS.map(({ tab, icon: Icon, ariaLabelKey }) => (
                <button
                  key={tab}
                  onClick={() => goToTabFromMenu(tab)}
                  className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition-colors duration-200 cursor-pointer ${
                    activeTab === tab
                      ? "bg-[#D8B4B4]/40 font-semibold text-[#5A121D]"
                      : "text-[#2a2a2a] hover:bg-[#F5EFE0] hover:text-[#5A121D]"
                  }`}
                >
                  <Icon size={17} />
                  {t[ariaLabelKey]}
                </button>
              ))}
            </div>

            {/* FOOTER DRAWER: BAHASA */}
            <div className="px-5 py-4 border-t border-[#E8E2D5] flex items-center justify-between">
              <span className="text-xs text-[#2a2a2a]">
                {t.myAccount}
              </span>
              <div className="flex items-center border border-[#E8E2D5] rounded-full p-0.5">
                <button
                  onClick={() => setLang("id")}
                  title={t.btnId}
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
                  title={t.btnEn}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold leading-none transition cursor-pointer ${
                    lang === "en"
                      ? "bg-[#5A121D] text-[#FFFBEF]"
                      : "text-[#2a2a2a] hover:text-[#5A121D]"
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
    </>
  );
}
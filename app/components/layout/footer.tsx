"use client";

import React from "react";

import Button from "../ui/Button";
import { useLang } from "../../lib/lang";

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

interface FooterProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export default function Footer({
  activeTab,
  onTabChange,
}: FooterProps) {
  const goToTab = (tab: TabType) => {
    onTabChange(tab);
  };

  const { lang } = useLang();

  const dict = {
    id: {
      connect: "Terhubung",
      address: (
        <>
          Red Roses, Canggu, Badung
          <br />
          Regency, Bali
        </>
      ),
      phone: "(+62) 879 1021 3456",
      email: "lovecco@gmail.com",
      connectBlock:
        "Terhubung dengan kami melalui email, telepon, atau media sosial kami.",
      tagline:
        "LOVECCO menghadirkan bunga yang dirangkai dengan penuh perhatian untuk setiap momen berharga Anda.",
      navigate: "Navigasi",
      navHome: "Beranda",
      navCollection: "Koleksi",
      navAbout: "Tentang Kami",
      navContact: "Kontak",
      rights: "© 2026 LOVECCO. Semua hak cipta dilindungi.",
    },
    en: {
      connect: "Connect",
      address: (
        <>
          Red Roses, Canggu, Badung
          <br />
          Regency, Bali
        </>
      ),
      phone: "(+62) 879 1021 3456",
      email: "lovecco@gmail.com",
      connectBlock:
        "Reach out to us by email, phone, or through our social media channels.",
      tagline:
        "LOVECCO brings thoughtfully arranged flowers for every meaningful moment.",
      navigate: "Navigate",
      navHome: "Home",
      navCollection: "Collection",
      navAbout: "About Us",
      navContact: "Contact",
      rights: "© 2026 LOVECCO. All rights reserved.",
    },
  } as const;

  const t = dict[lang];

  return (
    <footer className="bg-[#5A121D] text-[#FFFBEF] font-poppins">
      <div className="max-w-7xl mx-auto px-6 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-16 items-start">

          {/* ================= CONNECT ================= */}
          <div>
            <h2 className="font-cormorant-garamond text-3xl font-normal mb-5">
              {t.connect}
            </h2>

            <div className="space-y-3">
              <p className="text-xs text-[#EAE1D0] leading-relaxed">
                {t.address}
              </p>

              <p className="text-xs text-[#EAE1D0]">
                {t.phone}
              </p>

              <p className="text-xs text-[#EAE1D0]">
                {t.email}
              </p>
            </div>
          </div>

          {/* ================= LOGO / CENTER ================= */}
          <div className="text-center">
            <button
              onClick={() => goToTab("home")}
              className="font-cormorant-garamond text-5xl md:text-6xl tracking-wide cursor-pointer"
            >
              LOVECCO
            </button>

            <p className="font-poppins text-xs text-[#EAE1D0]/80 leading-relaxed max-w-xs mx-auto mt-4">
              {t.tagline}
            </p>

            {/* SOCIAL BUTTONS */}
            <div className="flex justify-center items-center gap-3 mt-6">

              {/* INSTAGRAM */}
              <Button
                variant="outline"
                size="sm"
                className="
                  !w-10
                  !h-10
                  !p-0
                  !rounded-full
                  !border-[#FFFBEF]
                  !text-[#FFFBEF]
                  hover:!bg-[#FFFBEF]
                  hover:!text-[#5A121D]
                  font-poppins
                  text-[10px]
                "
                onClick={() =>
                  window.open(
                    "https://instagram.com/",
                    "_blank"
                  )
                }
                aria-label="Instagram"
              >
                IG
              </Button>

              {/* TELEGRAM */}
              <Button
                variant="outline"
                size="sm"
                className="
                  !w-10
                  !h-10
                  !p-0
                  !rounded-full
                  !border-[#FFFBEF]
                  !text-[#FFFBEF]
                  hover:!bg-[#FFFBEF]
                  hover:!text-[#5A121D]
                  font-poppins
                  text-[10px]
                "
                onClick={() =>
                  window.open(
                    "https://t.me/",
                    "_blank"
                  )
                }
                aria-label="Telegram"
              >
                TG
              </Button>

              {/* X / TWITTER */}
              <Button
                variant="outline"
                size="sm"
                className="
                  !w-10
                  !h-10
                  !p-0
                  !rounded-full
                  !border-[#FFFBEF]
                  !text-[#FFFBEF]
                  hover:!bg-[#FFFBEF]
                  hover:!text-[#5A121D]
                  font-poppins
                  text-[10px]
                "
                onClick={() =>
                  window.open(
                    "https://x.com/",
                    "_blank"
                  )
                }
                aria-label="X"
              >
                X
              </Button>
            </div>
          </div>

          {/* ================= NAVIGATE ================= */}
          <div className="md:text-right">
            <h2 className="font-cormorant-garamond text-3xl font-normal mb-5">
              {t.navigate}
            </h2>

            <div className="flex flex-col gap-3 md:items-end">

              {/* HOME */}
              <button
                onClick={() => goToTab("home")}
                className={`
                  font-cormorant-garamond
                  text-lg
                  transition
                  cursor-pointer
                  ${
                    activeTab === "home"
                      ? "text-white"
                      : "text-[#EAE1D0]/80 hover:text-white"
                  }
                `}
              >
                {t.navHome}
              </button>

              {/* COLLECTION */}
              <button
                onClick={() => goToTab("collection")}
                className={`
                  font-cormorant-garamond
                  text-lg
                  transition
                  cursor-pointer
                  ${
                    activeTab === "collection"
                      ? "text-white"
                      : "text-[#EAE1D0]/80 hover:text-white"
                  }
                `}
              >
                {t.navCollection}
              </button>

              {/* ABOUT */}
              <button
                onClick={() => goToTab("about")}
                className={`
                  font-cormorant-garamond
                  text-lg
                  transition
                  cursor-pointer
                  ${
                    activeTab === "about"
                      ? "text-white"
                      : "text-[#EAE1D0]/80 hover:text-white"
                  }
                `}
              >
                {t.navAbout}
              </button>

              {/* CONTACT */}
              <button
                onClick={() => goToTab("contact")}
                className={`
                  font-cormorant-garamond
                  text-lg
                  transition
                  cursor-pointer
                  ${
                    activeTab === "contact"
                      ? "text-white"
                      : "text-[#EAE1D0]/80 hover:text-white"
                  }
                `}
              >
                {t.navContact}
              </button>

            </div>
          </div>
        </div>

        {/* ================= BOTTOM ================= */}
        <div className="border-t border-[#EAE1D0]/20 mt-12 pt-5">
          <p className="font-poppins text-[10px] text-[#EAE1D0]/60 text-center">
            {t.rights}
          </p>
        </div>
      </div>
    </footer>
  );
}
"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";

import {
  Flower2,
  Sparkles,
  Truck,
  Heart,
  Leaf,
  Quote,
  MessageCircle,
  ArrowRight,
} from "lucide-react";

import FadeIn from "../layout/FadeIn";
import Button from "../ui/Button";

const VALUES = [
  {
    number: "01",
    label: "Ekspresi",
    icon: <Heart size={20} />,
    description:
      "Satu karangan bunga bisa menyampaikan apa yang sering sulit diucapkan. Kami merangkai setiap sentuhan warna dan bentuk agar pesan Anda tersampaikan dengan tepat.",
  },
  {
    number: "02",
    label: "Keahlian",
    icon: <Sparkles size={20} />,
    description:
      "Setiap tangkai diseleksi dan ditata oleh floris kami dengan ketelitian tinggi, memastikan harmoni warna, tekstur, dan bentuk di setiap gubahan.",
  },
  {
    number: "03",
    label: "Standar",
    icon: <Leaf size={20} />,
    description:
      "Dari kemasan hingga kartu ucapan, kami konsisten menjaga kualitas premium di setiap proses.",
  },
];

const PROCESS = [
  {
    number: "01",
    label: "Pilih & Pesan",
    icon: <Flower2 size={20} />,
    description:
      "Pilih rangkaian favorit dari koleksi kami, atau konsultasikan custom order untuk momen spesial Anda.",
    tone: "dark",
  },
  {
    number: "02",
    label: "Dirakit Untukmu",
    icon: <Sparkles size={20} />,
    description:
      "Floris kami menata setiap helai dengan penuh perhatian, memastikan rangkaian sempurna sebelum dikirim.",
    tone: "beige",
  },
  {
    number: "03",
    label: "Dikirim Tepat Waktu",
    icon: <Truck size={20} />,
    description:
      "Rangkaian diantar tepat waktu dan tiba dalam keadaan segar, siap menyampaikan pesan Anda.",
    tone: "cream",
  },
];

export default function AboutUsPage() {
  const whatsappNumber = "6287910213456";

  const whatsappMessage = encodeURIComponent(
    "Halo LOVECCO, saya ingin bertanya mengenai pesanan bunga."
  );

  const whatsappLink = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;

  return (
    <motion.main
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="about-page flex-1"
    >
      {/* =========================
          HERO
      ========================= */}
      <section className="w-full">
        <div className="max-w-[1700px] mx-auto px-4 sm:px-0 pt-28 pb-20 md:pt-32 md:pb-24">
          <div className="flex flex-col items-center justify-center text-center">
            <span className="font-poppins text-[10px] tracking-[0.3em] uppercase text-[#C28E62]">
              Our Story
            </span>

            <h1 className="about-heading text-5xl sm:text-6xl md:text-[4.2rem] leading-tight tracking-wide mt-4">
              About Us
            </h1>

            <div className="w-32 h-[1px] bg-[#C28E62] mt-7" />

            <p className="about-paragraph font-cormorant-garamond text-lg md:text-xl italic !text-[#8A6A5E] mt-8">
              “Every flower carries a story, and we’re here to help you tell
              it.”
            </p>
          </div>
        </div>
      </section>

      {/* =========================
          OUR STORY
      ========================= */}
      <FadeIn>
        <section
          id="our-story"
          className="max-w-5xl mx-auto px-4 sm:px-6 py-10 md:py-14"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div>
              <span className="font-poppins text-[10px] tracking-[0.3em] uppercase text-[#C28E62] block mb-3">
                Tentang Kami
              </span>

              <h2 className="about-heading text-3xl md:text-4xl leading-tight">
                Dari Malang,
                <br />
                Untuk Rasa
              </h2>

              <div className="h-4" />

              <p className="about-paragraph mb-5">
                LOVECCO lahir di Malang pada 2026 dari sebuah keyakinan
                sederhana: bahwa keindahan alam mampu merangkai kedekatan
                antarmanusia. Kami tidak sekadar menjual bunga — kami merangkai
                medium bagi perasaan yang sulit diungkapkan oleh kata-kata.
              </p>

              <p className="about-paragraph">
                Dari pemilihan tangkai hingga goresan kartu ucapan, setiap
                detail kami kerjakan dengan penuh kesungguhan. Setiap rangkaian
                adalah percakapan kecil yang kami tata untuk Anda sampaikan.
              </p>
            </div>

            {/* CONTAINER MERAH */}
            <div className="relative">
              <div
                aria-hidden
                className="absolute inset-0 -translate-x-3 -translate-y-3 border border-[#C28E62]/60 rounded-[12px]"
              />

              <div className="about-red-container rounded-[12px] px-8 sm:px-10 py-10 md:py-12">
                <Quote
                  size={28}
                  strokeWidth={1}
                  className="about-red-icon"
                />

                <p className="about-red-quote about-paragraph !text-2xl md:!text-[1.7rem] !font-cormorant-garamond !font-light italic !leading-relaxed mt-4">
                  “Menghadirkan rangkaian bunga yang bukan sekadar indah,
                  tetapi ikut berbicara — tentang cinta, terima kasih, duka,
                  dan perayaan.”
                </p>

                <p className="about-red-text font-poppins text-[10px] tracking-[0.2em] uppercase mt-5">
                  Misi Kami
                </p>
              </div>
            </div>
          </div>
        </section>
      </FadeIn>

      {/* =========================
          VALUES
      ========================= */}
      <FadeIn>
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 md:py-14">
          <div className="text-center mb-10 md:mb-14">
            <span className="font-poppins text-[10px] tracking-[0.3em] uppercase text-[#C28E62] block mb-3">
              Filosofi Kami
            </span>

            <h2 className="about-heading text-3xl md:text-4xl">
              Nilai Yang Kami Pegang
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {VALUES.map((value) => (
              <div
                key={value.number}
                className="bg-[#F0EBDC] rounded-xl p-6 md:p-8"
              >
                <div className="w-11 h-11 rounded-full bg-[#FFFBEF] flex items-center justify-center mb-4 text-[#5A121D]">
                  {value.icon}
                </div>

                <span className="font-poppins text-[10px] tracking-[0.2em] uppercase text-[#C28E62]">
                  {value.number}
                </span>

                <h3 className="about-heading text-xl md:text-2xl mt-1 mb-2">
                  {value.label}
                </h3>

                <p className="about-paragraph">
                  {value.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </FadeIn>

      {/* =========================
          PROCESS
      ========================= */}
      <FadeIn>
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 md:py-14">
          <div className="text-center mb-10 md:mb-14">
            <span className="font-poppins text-[10px] tracking-[0.3em] uppercase text-[#C28E62] block mb-3">
              Cara Pemesanan
            </span>

            <h2 className="about-heading text-3xl md:text-4xl">
              Dari Bunga Menjadi Pesan
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {PROCESS.map((step) => {
              const isDark = step.tone === "dark";

              return (
                <div
                  key={step.number}
                  className={`rounded-xl p-6 md:p-8 ${
                    isDark
                      ? "about-red-container"
                      : step.tone === "beige"
                        ? "bg-[#F0EBDC]"
                        : "bg-[#FFFBEF] border border-[#5A121D]"
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className={`font-poppins text-3xl md:text-4xl font-normal ${
                        isDark ? "text-[#FFFBEF]" : "text-[#C28E62]"
                      }`}
                    >
                      {step.number}
                    </span>

                    <div className="w-11 h-11 rounded-full bg-[#FFFBEF] flex items-center justify-center text-[#5A121D]">
                      {step.icon}
                    </div>
                  </div>

                  <h3
                    className={`font-cormorant-garamond text-xl md:text-2xl font-normal mt-1 mb-2 ${
                      isDark ? "text-[#FFFBEF]" : "text-[#5A121D]"
                    }`}
                  >
                    {step.label}
                  </h3>

                  <p
                    className={`about-paragraph ${
                      isDark ? "!text-[#EAE1D0]" : ""
                    }`}
                  >
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </FadeIn>

      {/* =========================
          QUOTE
      ========================= */}
      <FadeIn>
        <section className="max-w-3xl mx-auto px-6 py-12 md:py-16 text-center">
          <div className="w-24 h-[1px] bg-[#C28E62] mx-auto" />

          <Quote
            size={30}
            strokeWidth={1}
            className="text-[#C28E62] mx-auto mt-6"
          />

          <p className="about-heading !text-2xl md:!text-3xl !font-light italic leading-relaxed mt-5 text-justify">
            “Bunga tidak butuh banyak kata. Ia sudah tahu caranya menyampaikan
            perasaan.”
          </p>

          <p className="font-poppins text-[10px] tracking-[0.25em] uppercase text-[#2C3E50] mt-5">
            — Tim LOVECCO
          </p>

          <div className="w-24 h-[1px] bg-[#C28E62] mx-auto mt-6" />
        </section>
      </FadeIn>

      {/* =========================
          CTA MERAH
      ========================= */}
      <FadeIn>
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-20">
          <div className="relative">
            <div
              aria-hidden
              className="absolute inset-0 translate-x-3 translate-y-3 border border-[#C28E62]/60 rounded-[12px]"
            />

            <div className="about-red-container rounded-[12px] px-8 sm:px-12 py-12 md:py-14 text-center">
              <p className="about-red-text font-poppins text-[10px] tracking-[0.3em] uppercase">
                Mulai Percakapan
              </p>

              <h2 className="about-red-heading font-cormorant-garamond text-2xl sm:text-3xl md:text-4xl font-normal mt-3">
                Siap Membuat Momen Spesial?
              </h2>

              <p className="about-red-text about-paragraph max-w-md mx-auto mt-3 mb-7">
                Ceritakan apa yang ingin Anda sampaikan, dan biarkan kami
                mewujudkannya dalam rangkaian yang indah.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button
                    variant="outline"
                    size="md"
                    className="!rounded-full !border-[#EAE1D0] !text-[#FFFBEF] hover:!bg-[#FFFBEF] hover:!text-[#5A121D]"
                  >
                    <MessageCircle size={15} />
                    Chat via WhatsApp
                    <ArrowRight size={13} />
                  </Button>
                </a>

                <Link
                  href="/?tab=contact"
                  className="about-red-text inline-flex items-center gap-1 font-poppins text-xs underline underline-offset-4 hover:text-[#FFFBEF] transition-colors"
                >
                  Atau kunjungi halaman Contact
                  <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </FadeIn>
    </motion.main>
  );
}
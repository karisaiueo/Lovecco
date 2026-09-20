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
import { useLang } from "../../lib/lang";

const dict = {
  id: {
    heroBadge: "Cerita Kami",
    aboutTitle: "Tentang Kami",
    heroQuote:
      "“Setiap bunga menyimpan cerita, dan kami hadir untuk membantu Anda menyampaikannya.”",
    storyBadge: "Tentang Kami",
    storyHeadingA: "Dari Malang,",
    storyHeadingB: "Untuk Rasa",
    storyP1:
      "LOVECCO lahir di Malang pada 2026 dari sebuah keyakinan sederhana: bahwa keindahan alam mampu merangkai kedekatan antarmanusia. Kami tidak sekadar menjual bunga — kami merangkai medium bagi perasaan yang sulit diungkapkan oleh kata-kata.",
    storyP2:
      "Dari pemilihan tangkai hingga goresan kartu ucapan, setiap detail kami kerjakan dengan penuh kesungguhan. Setiap rangkaian adalah percakapan kecil yang kami tata untuk Anda sampaikan.",
    redQuote:
      "“Menghadirkan rangkaian bunga yang bukan sekadar indah, tetapi ikut berbicara — tentang cinta, terima kasih, duka, dan perayaan.”",
    missionLabel: "Misi Kami",
    valuesBadge: "Filosofi Kami",
    valuesTitle: "Nilai Yang Kami Pegang",
    value1Label: "Ekspresi",
    value1Desc:
      "Satu karangan bunga bisa menyampaikan apa yang sering sulit diucapkan. Kami merangkai setiap sentuhan warna dan bentuk agar pesan Anda tersampaikan dengan tepat.",
    value2Label: "Keahlian",
    value2Desc:
      "Setiap tangkai diseleksi dan ditata oleh floris kami dengan ketelitian tinggi, memastikan harmoni warna, tekstur, dan bentuk di setiap gubahan.",
    value3Label: "Standar",
    value3Desc:
      "Dari kemasan hingga kartu ucapan, kami konsisten menjaga kualitas premium di setiap proses.",
    processBadge: "Cara Pemesanan",
    processTitle: "Dari Bunga Menjadi Pesan",
    process1Label: "Pilih & Pesan",
    process1Desc:
      "Pilih rangkaian favorit dari koleksi kami, atau konsultasikan custom order untuk momen spesial Anda.",
    process2Label: "Dirakit Untukmu",
    process2Desc:
      "Floris kami menata setiap helai dengan penuh perhatian, memastikan rangkaian sempurna sebelum dikirim.",
    process3Label: "Dikirim Tepat Waktu",
    process3Desc:
      "Rangkaian diantar tepat waktu dan tiba dalam keadaan segar, siap menyampaikan pesan Anda.",
    closingQuote:
      "“Bunga tidak butuh banyak kata. Ia sudah tahu caranya menyampaikan perasaan.”",
    teamTag: "— Tim LOVECCO",
    ctaBadge: "Mulai Percakapan",
    ctaTitle: "Siap Membuat Momen Spesial?",
    ctaDesc:
      "Ceritakan apa yang ingin Anda sampaikan, dan biarkan kami mewujudkannya dalam rangkaian yang indah.",
    chatWhatsapp: "Chat via WhatsApp",
    contactLink: "Atau kunjungi halaman Contact",
    waMessage: "Halo LOVECCO, saya ingin bertanya mengenai pesanan bunga.",
  },
  en: {
    heroBadge: "Our Story",
    aboutTitle: "About Us",
    heroQuote:
      "“Every flower carries a story, and we’re here to help you tell it.”",
    storyBadge: "About Us",
    storyHeadingA: "From Malang,",
    storyHeadingB: "For Feeling",
    storyP1:
      "LOVECCO was born in Malang in 2026 from a simple belief: that nature’s beauty can draw people closer together. We don’t just sell flowers — we craft a medium for feelings that words struggle to express.",
    storyP2:
      "From selecting each stem to writing every greeting card, we pour our full dedication into every detail. Each arrangement is a small conversation we prepare for you to share.",
    redQuote:
      "“Presenting flower arrangements that aren’t just beautiful, but speak too — of love, gratitude, grief, and celebration.”",
    missionLabel: "Our Mission",
    valuesBadge: "Our Philosophy",
    valuesTitle: "The Values We Hold",
    value1Label: "Expression",
    value1Desc:
      "A single arrangement can convey what is often hard to put into words. We craft every touch of color and form so your message lands just right.",
    value2Label: "Expertise",
    value2Desc:
      "Every stem is selected and arranged by our florists with great precision, ensuring harmony of color, texture, and form in each creation.",
    value3Label: "Standard",
    value3Desc:
      "From packaging to greeting cards, we remain consistently devoted to premium quality at every step.",
    processBadge: "How to Order",
    processTitle: "From Flowers to a Message",
    process1Label: "Choose & Order",
    process1Desc:
      "Pick your favorite arrangement from our collection, or consult a custom order for your special moment.",
    process2Label: "Crafted for You",
    process2Desc:
      "Our florists arrange every stem with care, making sure the arrangement is perfect before it ships.",
    process3Label: "Delivered on Time",
    process3Desc:
      "Arrangements are delivered on time and arrive fresh, ready to convey your message.",
    closingQuote:
      "“Flowers don’t need many words. They already know how to express feelings.”",
    teamTag: "— The LOVECCO Team",
    ctaBadge: "Start a Conversation",
    ctaTitle: "Ready to Create a Special Moment?",
    ctaDesc:
      "Tell us what you want to say, and let us bring it to life in a beautiful arrangement.",
    chatWhatsapp: "Chat via WhatsApp",
    contactLink: "Or visit the Contact page",
    waMessage: "Hello LOVECCO, I would like to ask about a flower order.",
  },
};

export default function AboutUsPage() {
  const { lang } = useLang();
  const t = dict[lang];

  const values = [
    {
      number: "01",
      label: t.value1Label,
      icon: <Heart size={20} />,
      description: t.value1Desc,
    },
    {
      number: "02",
      label: t.value2Label,
      icon: <Sparkles size={20} />,
      description: t.value2Desc,
    },
    {
      number: "03",
      label: t.value3Label,
      icon: <Leaf size={20} />,
      description: t.value3Desc,
    },
  ];

  const processSteps = [
    {
      number: "01",
      label: t.process1Label,
      icon: <Flower2 size={20} />,
      description: t.process1Desc,
      tone: "dark",
    },
    {
      number: "02",
      label: t.process2Label,
      icon: <Sparkles size={20} />,
      description: t.process2Desc,
      tone: "beige",
    },
    {
      number: "03",
      label: t.process3Label,
      icon: <Truck size={20} />,
      description: t.process3Desc,
      tone: "cream",
    },
  ];

  const whatsappNumber = "6287910213456";

  const whatsappMessage = encodeURIComponent(t.waMessage);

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
              {t.heroBadge}
            </span>

            <h1 className="about-heading text-5xl sm:text-6xl md:text-[4.2rem] leading-tight tracking-wide mt-4">
              {t.aboutTitle}
            </h1>

            <div className="w-32 h-[1px] bg-[#C28E62] mt-7" />

            <p className="about-paragraph font-cormorant-garamond text-lg md:text-xl italic !text-[#8A6A5E] mt-8">
              {t.heroQuote}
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
                {t.storyBadge}
              </span>

              <h2 className="about-heading text-3xl md:text-4xl leading-tight">
                {t.storyHeadingA}
                <br />
                {t.storyHeadingB}
              </h2>

              <div className="h-4" />

              <p className="about-paragraph mb-5">
                {t.storyP1}
              </p>

              <p className="about-paragraph">
                {t.storyP2}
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
                  {t.redQuote}
                </p>

                <p className="about-red-text font-poppins text-[10px] tracking-[0.2em] uppercase mt-5">
                  {t.missionLabel}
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
              {t.valuesBadge}
            </span>

            <h2 className="about-heading text-3xl md:text-4xl">
              {t.valuesTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {values.map((value) => (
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
              {t.processBadge}
            </span>

            <h2 className="about-heading text-3xl md:text-4xl">
              {t.processTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {processSteps.map((step) => {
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
            {t.closingQuote}
          </p>

          <p className="font-poppins text-[10px] tracking-[0.25em] uppercase text-[#2C3E50] mt-5">
            {t.teamTag}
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
                {t.ctaBadge}
              </p>

              <h2 className="about-red-heading font-cormorant-garamond text-2xl sm:text-3xl md:text-4xl font-normal mt-3">
                {t.ctaTitle}
              </h2>

              <p className="about-red-text about-paragraph max-w-md mx-auto mt-3 mb-7">
                {t.ctaDesc}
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
                    {t.chatWhatsapp}
                    <ArrowRight size={13} />
                  </Button>
                </a>

                <Link
                  href="/?tab=contact"
                  className="about-red-text inline-flex items-center gap-1 font-poppins text-xs underline underline-offset-4 hover:text-[#FFFBEF] transition-colors"
                >
                  {t.contactLink}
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
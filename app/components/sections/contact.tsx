"use client";

import React, { useState } from "react";
import {
  MessageCircle,
  Clock,
  MapPin,
  Mail,
  ArrowRight,
  Camera,
  ArrowUpRight,
  Send,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import Button from "../ui/Button";
import { useLang } from "../../lib/lang";

export const STORE_WHATSAPP_NUMBER = "6287910213456";
export const STORE_WHATSAPP_DISPLAY = "+62 879-1021-3456";
export const STORE_EMAIL = "hello@lovecco.com";

interface InfoItemProps {
  number: string;
  label: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  children?: React.ReactNode;
}

function InfoItem({
  number,
  label,
  title,
  description,
  icon,
  children,
}: InfoItemProps) {
  return (
    <div className="py-8 md:py-9 border-b border-[#C28E62]/30">
      <span className="font-poppins text-[10px] tracking-[0.25em] uppercase text-[#C28E62] font-medium">
        {number} / {label}
      </span>

      <div className="flex items-start gap-4 sm:gap-5 mt-5">
        <div className="w-11 h-11 rounded-full bg-[#F0EBDC] flex items-center justify-center shrink-0">
          {icon}
        </div>

        <div className="min-w-0">
          <h3 className="font-cormorant-garamond text-xl md:text-2xl text-[#5A121D] font-normal leading-tight">
            {title}
          </h3>

          <p className="font-poppins text-xs text-[#2a2a2a] leading-relaxed mt-1">
            {description}
          </p>

          {children && <div className="mt-3">{children}</div>}
        </div>
      </div>
    </div>
  );
}

function ContactLink({
  href,
  children,
  external = false,
}: {
  href: string;
  children: React.ReactNode;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      {...(external
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
      className="inline-flex items-center gap-1 font-poppins text-xs font-medium text-[#8A1828] hover:text-[#5A121D] transition-colors"
    >
      {children}
      <ArrowRight size={12} />
    </a>
  );
}

const dict = {
  id: {
    getInTouch: "Hubungi Kami",
    contactTitle: "Kontak",
    tagline:
      "Setiap rangkaian indah dimulai dari sebuah percakapan.",
    waLabel: "WhatsApp",
    waTitle: "Chat Dengan Kami",
    waDesc:
      "Cara tercepat untuk menghubungi tim kami untuk pesanan, bunga custom, atau pertanyaan lainnya.",
    emailLabel: "Email",
    emailTitle: "Kirim Pesan",
    emailDesc:
      "Lebih suka menulis? Kirim email dan kami akan merespons dalam sehari.",
    studioLabel: "Studio",
    studioTitle: "Kunjungi Kami",
    studioDesc:
      "Lihat bunga kami secara langsung — studio kami terbuka untuk berkeliling dan konsultasi.",
    hoursLabel: "Jam Buka",
    hoursTitle: "Kapan Kami Tersedia",
    hoursDesc: "Tim kami siap membantu Anda membuat rangkaian yang sempurna.",
    monSat: "Senin – Sabtu",
    sunday: "Minggu",
    followIg: "Ikuti bunga terbaru kami di Instagram",
    mailTitle: "Kirim Pesan",
    mailSub: "Tulis pesan Anda, kami akan membalas melalui email.",
    nameLabel: "Nama",
    namePlaceholder: "Nama Anda",
    emailLabelF: "Email",
    emailPlaceholder: "email@contoh.com",
    messageLabel: "Pesan",
    messagePlaceholder: "Tulis pesan Anda di sini...",
    sendLabel: "Kirim Pesan",
    sendingLabel: "Mengirim...",
    successMsg: "Pesan berhasil dikirim. Terima kasih!",
    nameRequired: "Nama wajib diisi.",
    emailRequired: "Email wajib diisi.",
    emailInvalid: "Format email tidak valid.",
    messageRequired: "Isi pesan wajib diisi.",
    sendFailed: "Gagal mengirim pesan.",
    connectionError: "Gagal terhubung ke server.",
    waMessage:
      "Halo LOVECCO, saya ingin bertanya mengenai pesanan bunga.",
    needHelp: "Butuh Bantuan?",
    ctaTitle: "Mari Buat Sesuatu yang Indah",
    ctaDesc:
      "Ceritakan apa yang ada di benak Anda dan kami akan membantu mewujudkannya.",
    talkToUs: "Bicara Dengan Kami",
  },
  en: {
    getInTouch: "Get In Touch",
    contactTitle: "Contact",
    tagline:
      "\u201CEvery beautiful arrangement begins with a conversation.\u201D",
    waLabel: "WhatsApp",
    waTitle: "Chat With Us",
    waDesc:
      "The fastest way to reach our team for orders, custom flowers, or any questions.",
    emailLabel: "Email",
    emailTitle: "Send Us A Note",
    emailDesc:
      "Prefer to write things down? Send us an email and we\u2019ll get back to you within a day.",
    studioLabel: "Studio",
    studioTitle: "Visit Us In Person",
    studioDesc:
      "Come see our flowers up close \u2014 our atelier is open to browse and consult.",
    hoursLabel: "Hours",
    hoursTitle: "When We\u2019re Available",
    hoursDesc: "Our team is on hand to help you craft the perfect arrangement.",
    monSat: "Monday \u2013 Saturday",
    sunday: "Sunday",
    followIg: "Follow our latest blooms on Instagram",
    mailTitle: "Send Us A Message",
    mailSub:
      "Write us a message and we will reply by email.",
    nameLabel: "Name",
    namePlaceholder: "Your Name",
    emailLabelF: "Email",
    emailPlaceholder: "you@example.com",
    messageLabel: "Message",
    messagePlaceholder: "Write your message here...",
    sendLabel: "Send Message",
    sendingLabel: "Sending...",
    successMsg: "Message sent successfully. Thank you!",
    nameRequired: "Name is required.",
    emailRequired: "Email is required.",
    emailInvalid: "Email format is invalid.",
    messageRequired: "Message is required.",
    sendFailed: "Failed to send message.",
    connectionError: "Unable to connect to the server.",
    waMessage:
      "Hello LOVECCO, I would like to ask about a flower order.",
    needHelp: "Need Help?",
    ctaTitle: "Let\u2019s Create Something Beautiful",
    ctaDesc:
      "Tell us what you have in mind and we\u2019ll help bring your idea to life.",
    talkToUs: "Talk To Us",
  },
};

export default function Contact() {
  const { lang } = useLang();
  const t = dict[lang];

  const whatsappMessage = encodeURIComponent(t.waMessage);
  const whatsappLink = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${whatsappMessage}`;

  // ===================== FORM MAIL =====================
  const [mailName, setMailName] = useState("");
  const [mailEmail, setMailEmail] = useState("");
  const [mailMessage, setMailMessage] = useState("");
  const [mailSending, setMailSending] = useState(false);
  const [mailError, setMailError] = useState("");
  const [mailSuccess, setMailSuccess] = useState(false);

  const handleSendMail = async (e: React.FormEvent) => {
    e.preventDefault();
    setMailError("");
    setMailSuccess(false);

    const trimmedName = mailName.trim();
    const trimmedEmail = mailEmail.trim().toLowerCase();
    const trimmedMessage = mailMessage.trim();

    if (!trimmedName) {
      setMailError(t.nameRequired);
      return;
    }

    if (!trimmedEmail) {
      setMailError(t.emailRequired);
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setMailError(t.emailInvalid);
      return;
    }

    if (!trimmedMessage) {
      setMailError(t.messageRequired);
      return;
    }

    setMailSending(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          message: trimmedMessage,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMailError(data.message || t.sendFailed);
        return;
      }

      setMailName("");
      setMailEmail("");
      setMailMessage("");
      setMailSuccess(true);
    } catch {
      setMailError(t.connectionError);
    } finally {
      setMailSending(false);
    }
  };

  return (
    <section className="w-full bg-[#FFFBEF] text-[#2a2a2a] font-poppins">
      {/* HEADER EDITORIAL */}
      <div className="max-w-3xl mx-auto px-6 text-center pt-10 pb-12 md:pt-14 md:pb-16">
        <span className="font-poppins text-[10px] tracking-[0.3em] uppercase text-[#C28E62] block mb-4">
          {t.getInTouch}
        </span>

        <h1 className="font-cormorant-sc text-5xl md:text-6xl font-normal text-[#5A121D] tracking-wide">
          {t.contactTitle}
        </h1>

        <div className="w-24 h-[1px] bg-[#C28E62] mx-auto my-6"></div>

        <p className="font-cormorant-garamond text-xl md:text-2xl font-light italic text-[#5A121D] max-w-xl mx-auto leading-relaxed">
          {t.tagline}
        </p>
      </div>

      {/* INFO KONTAK EDITORIAL */}
      <div className="max-w-5xl mx-auto px-6 pb-14 md:pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-16">
          {/* LEFT COLUMN */}
          <div>
            <InfoItem
              number="01"
              label={t.waLabel}
              title={t.waTitle}
              description={t.waDesc}
              icon={<MessageCircle size={18} className="text-[#5A121D]" />}
            >
              <ContactLink href={whatsappLink} external>
                {STORE_WHATSAPP_DISPLAY}
              </ContactLink>
            </InfoItem>

            <InfoItem
              number="02"
              label={t.emailLabel}
              title={t.emailTitle}
              description={t.emailDesc}
              icon={<Mail size={18} className="text-[#5A121D]" />}
            >
              <ContactLink href={`mailto:${STORE_EMAIL}`}>
                {STORE_EMAIL}
              </ContactLink>
            </InfoItem>
          </div>

          {/* RIGHT COLUMN */}
          <div className="md:border-l md:border-[#C28E62]/30 md:pl-16">
            <InfoItem
              number="03"
              label={t.studioLabel}
              title={t.studioTitle}
              description={t.studioDesc}
              icon={<MapPin size={18} className="text-[#5A121D]" />}
            >
              <ContactLink
                href="https://www.google.com/maps/search/?api=1&query=Malang,+East+Java"
                external
              >
                Malang, East Java
              </ContactLink>
            </InfoItem>

            <InfoItem
              number="04"
              label={t.hoursLabel}
              title={t.hoursTitle}
              description={t.hoursDesc}
              icon={<Clock size={18} className="text-[#5A121D]" />}
            >
              <p className="font-poppins text-xs text-[#2a2a2a] leading-relaxed space-y-0.5">
                <span className="block">
                  <span className="font-medium text-[#5A121D]">
                    {t.monSat}:
                  </span>{" "}
                  09.00 {"\u2013"} 20.00
                </span>
                <span className="block">
                  <span className="font-medium text-[#5A121D]">
                    {t.sunday}:
                  </span>{" "}
                  10.00 {"\u2013"} 18.00
                </span>
              </p>
            </InfoItem>
          </div>
        </div>

        {/* INSTAGRAM STRIP */}
        <div className="flex items-center justify-center gap-2.5 flex-wrap pt-10 md:pt-12">
          <Camera size={15} className="text-[#8A1828]" />

          <p className="font-poppins text-xs text-[#2a2a2a]">
            {t.followIg}
          </p>

          <a
            href="https://www.instagram.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-cormorant-garamond text-base text-[#5A121D] hover:text-[#8A1828] transition-colors"
          >
            @lovecco
            <ArrowUpRight size={13} />
          </a>
        </div>
      </div>

      {/* MAIL FORM */}
      <div className="max-w-5xl mx-auto px-6 pb-16">
        <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-6 sm:p-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-full bg-[#D8B4B4]/40 flex items-center justify-center text-[#5A121D]">
              <Mail size={16} />
            </div>

            <div>
              <h2 className="font-cormorant-garamond text-2xl text-[#5A121D]">
                {t.mailTitle}
              </h2>

              <p className="font-poppins text-[10px] text-[#2a2a2a]">
                {t.mailSub}
              </p>
            </div>
          </div>

          <form onSubmit={handleSendMail} className="mt-6 space-y-4">
            {mailSuccess && (
              <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-xs text-green-800">
                <CheckCircle2 size={15} />
                {t.successMsg}
              </div>
            )}

            {mailError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                {mailError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-1.5">
                  {t.nameLabel}
                </label>

                <input
                  type="text"
                  value={mailName}
                  onChange={(e) => setMailName(e.target.value)}
                  placeholder={t.namePlaceholder}
                  className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition"
                />
              </div>

              <div>
                <label className="block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-1.5">
                  {t.emailLabelF}
                </label>

                <input
                  type="email"
                  value={mailEmail}
                  onChange={(e) => setMailEmail(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition"
                />
              </div>
            </div>

            <div>
              <label className="block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-1.5">
                {t.messageLabel}
              </label>

              <textarea
                rows={5}
                value={mailMessage}
                onChange={(e) => setMailMessage(e.target.value)}
                placeholder={t.messagePlaceholder}
                className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition resize-none"
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={mailSending}
              >
                {mailSending ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    {t.sendingLabel}
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    {t.sendLabel}
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* CTA BANNER — kontras ditingkatkan */}
      <div className="max-w-5xl mx-auto px-6 pb-20">
        <div className="bg-gradient-to-br from-[#5A121D] to-[#3d0b13] rounded-2xl shadow-xl ring-1 ring-[#EAE1D0]/20 px-6 sm:px-12 py-10 sm:py-12 flex flex-col md:flex-row items-center justify-between gap-6 md:gap-10">
          <div className="text-center md:text-left max-w-md">
            <p className="font-poppins text-[10px] tracking-[0.25em] uppercase text-[#F3D2A8] font-semibold">
              {t.needHelp}
            </p>

            <h2 className="font-cormorant-garamond text-2xl sm:text-3xl text-[#FFFBEF] font-normal mt-2 leading-tight">
              {t.ctaTitle}
            </h2>

            <p className="font-poppins text-xs text-[#EAE1D0] mt-2 leading-relaxed">
              {t.ctaDesc}
            </p>
          </div>

          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0"
          >
            <Button
              variant="outline"
              size="md"
              className="!rounded-full !border-[#F3D2A8] !bg-[#FFFBEF] !text-[#5A121D] shadow-md hover:!bg-[#F3D2A8] hover:!text-[#3d0b13] !font-semibold"
            >
              <MessageCircle size={15} />
              {t.talkToUs}
              <ArrowRight size={13} />
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
}
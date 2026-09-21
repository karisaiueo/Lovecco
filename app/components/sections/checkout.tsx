"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  CreditCard,
  ShoppingBag,
} from "lucide-react";
import Button from "../ui/Button";
import { useLang } from "../../lib/lang";

// Bentuk item ini sama seperti CartItem (cart.tsx) & BuyNowItem
// (buynow.tsx) — Checkout tinggal membaca, bukan membuat ulang.
interface CheckoutItem {
  cartId: string;
  id: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
  image: string;
  readyForm: Record<string, string>;
  cardMessage: string;
  notes: string;
  addOnPrice?: number;
}

function isValidCheckoutItem(item: unknown): item is CheckoutItem {
  if (!item || typeof item !== "object") return false;
  const i = item as Record<string, unknown>;
  return (
    typeof i.cartId === "string" &&
    typeof i.name === "string" &&
    typeof i.price === "number" &&
    typeof i.quantity === "number"
  );
}

const dict = {
  id: {
    checkoutTitle: "Checkout",
    buyNowSubtitle: "Beli langsung — lengkapi data pengiriman dan pembayaran.",
    checkoutSubtitle:
      "Selesaikan pesanan Anda dan biarkan kami menyiapkan sesuatu yang indah untuk Anda.",
    deliveryTitle: "Informasi Pengiriman",
    deliverySubtitle: "Ke mana kami harus mengirim bunga Anda?",
    fullNameLabel: "Nama Lengkap",
    fullNamePlaceholder: "Nama lengkap Anda",
    phoneLabel: "Nomor Telepon",
    addressLabel: "Alamat",
    addressPlaceholder: "Masukkan alamat pengiriman lengkap Anda...",
    cityLabel: "Kota",
    postalLabel: "Kode Pos",
    paymentTitle: "Metode Pembayaran",
    paymentSubtitle: "Pilih metode pembayaran yang Anda inginkan.",
    qrisDesc: "Pindai QR untuk menyelesaikan pembayaran",
    codTitle: "Bayar di Tempat",
    codDesc: "Bayar saat pesanan Anda tiba",
    orderSummaryTitle: "Pesanan Anda",
    orderSummaryBuyNow: "1 produk — Buy Now",
    orderSummarySubtitle: "Tinjau bunga pilihan Anda.",
    qty: "Jumlah:",
    card: "Kartu",
    subtotal: "Subtotal",
    delivery: "Pengiriman",
    total: "Total",
    deliveryInfoError: "Lengkapi informasi pengiriman Anda.",
    placingOrder: "Memproses Pesanan...",
    placeOrder: "Buat Pesanan",
    termsNote:
      "Dengan membuat pesanan, Anda menyetujui syarat dan ketentuan kami.",
    orderConfirmed: "Pesanan Dikonfirmasi",
    successPrefix: "Pesanan Anda",
    successSuffix:
      "telah dibuat. Karangan bunga indah Anda kini sedang disiapkan dengan penuh perhatian.",
    orderCodeLabel: "Kode Pesanan",
    paymentLabel: "Pembayaran",
    statusLabel: "Status",
    statusUnpaid: "Belum Bayar",
    codNote:
      "Pembayaran dilakukan saat pesanan tiba (Cash on Delivery).",
    qrisNoteA: "Segera selesaikan pembayaran via QRIS. Nomor order:",
    backHome: "Kembali ke Beranda",
    emptyTitle: "Belum ada pesanan untuk di-checkout",
    emptyDesc:
      "Pilih bunga dari Collection lewat Add Cart atau Buy Now terlebih dahulu.",
    browseCollection: "Jelajahi Koleksi",
    orderFailed: "Gagal membuat pesanan.",
    connectionError: "Gagal terhubung ke server. Silakan coba lagi.",
  },
  en: {
    checkoutTitle: "Checkout",
    buyNowSubtitle:
      "Buy directly — complete your delivery and payment details.",
    checkoutSubtitle:
      "Complete your order and let us prepare something beautiful for you.",
    deliveryTitle: "Delivery Information",
    deliverySubtitle: "Where should we send your flowers?",
    fullNameLabel: "Full Name",
    fullNamePlaceholder: "Your full name",
    phoneLabel: "Phone Number",
    addressLabel: "Address",
    addressPlaceholder: "Enter your complete delivery address...",
    cityLabel: "City",
    postalLabel: "Postal Code",
    paymentTitle: "Payment Method",
    paymentSubtitle: "Choose your preferred payment method.",
    qrisDesc: "Scan QR to complete payment",
    codTitle: "Cash on Delivery",
    codDesc: "Pay when your order arrives",
    orderSummaryTitle: "Your Order",
    orderSummaryBuyNow: "1 product — Buy Now",
    orderSummarySubtitle: "Review your selected flowers.",
    qty: "Qty:",
    card: "Card",
    subtotal: "Subtotal",
    delivery: "Delivery",
    total: "Total",
    deliveryInfoError: "Please complete your delivery information.",
    placingOrder: "Placing Order...",
    placeOrder: "Place Order",
    termsNote:
      "By placing your order, you agree to our terms and conditions.",
    orderConfirmed: "Order Confirmed",
    successPrefix: "Your order",
    successSuffix:
      "has been placed. Your beautiful blooms are now being prepared with care.",
    orderCodeLabel: "Order Code",
    paymentLabel: "Payment",
    statusLabel: "Status",
    statusUnpaid: "Unpaid",
    codNote: "Payment is made when the order arrives (Cash on Delivery).",
    qrisNoteA: "Please complete payment via QRIS soon. Order number:",
    backHome: "Back to Home",
    emptyTitle: "No orders to check out yet",
    emptyDesc:
      "Choose flowers from the Collection via Add Cart or Buy Now first.",
    browseCollection: "Browse Collection",
    orderFailed: "Failed to create the order.",
    connectionError: "Failed to connect to the server. Please try again.",
  },
};

export default function Checkout() {
  const router = useRouter();
  const { lang } = useLang();
  const t = dict[lang];

  const [mounted, setMounted] = useState(false);
  const [items, setItems] = useState<CheckoutItem[]>([]);
  // Dari mana order ini berasal, supaya kita tahu key localStorage mana
  // yang harus dibersihkan setelah "Place Order" berhasil.
  const [source, setSource] = useState<"buynow" | "cart" | null>(null);

  const [paymentMethod, setPaymentMethod] = useState("qris");
  const [isSuccess, setIsSuccess] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState("");
  const [orderCode, setOrderCode] = useState("");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");

  /* =====================================================
     LOAD ORDER DATA
     Prioritas: "Buy Now" (1 produk, key "lovecco-buynow")
     dulu kalau ada, kalau tidak baru baca keranjang biasa
     (key "lovecco-cart").
  ===================================================== */
  useEffect(() => {
    const buyNowRaw = localStorage.getItem("lovecco-buynow");

    if (buyNowRaw) {
      try {
        const parsed = JSON.parse(buyNowRaw);
        if (isValidCheckoutItem(parsed)) {
          setItems([parsed]);
          setSource("buynow");
          setMounted(true);
          return;
        }
      } catch {
        // data buynow rusak, lanjut coba baca cart di bawah
      }
    }

    const cartRaw = localStorage.getItem("lovecco-cart");

    if (cartRaw) {
      try {
        const parsed = JSON.parse(cartRaw);
        const valid = Array.isArray(parsed)
          ? parsed.filter(isValidCheckoutItem)
          : [];
        setItems(valid);
        setSource(valid.length > 0 ? "cart" : null);
      } catch {
        setItems([]);
      }
    }

    setMounted(true);
  }, []);

  /* =====================================================
     CALCULATION
  ===================================================== */

  const itemTotal = (item: CheckoutItem) =>
    Number(item.price) * Number(item.quantity) + (Number(item.addOnPrice) || 0);

  const subtotal = items.reduce(
    (total, item) => total + itemTotal(item),
    0,
  );

  const shipping = items.length > 0 ? 25000 : 0;
  const total = subtotal + shipping;

  const formatIDR = (value: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(value);
  };

  /* =====================================================
     PLACE ORDER
  ===================================================== */

  const handlePlaceOrder = async () => {
    if (items.length === 0 || placing) return;

    setPlaceError("");

    if (
      !fullName.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !city.trim() ||
      !postalCode.trim()
    ) {
      setPlaceError(t.deliveryInfoError);
      return;
    }

    setPlacing(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          delivery: {
            fullName: fullName.trim(),
            phone: phone.trim(),
            address: address.trim(),
            city: city.trim(),
            postalCode: postalCode.trim(),
          },
          items: items.map((item) => ({
            cartId: item.cartId,
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            readyForm: item.readyForm ?? {},
            cardMessage: item.cardMessage,
            notes: item.notes,
            addOnPrice: item.addOnPrice ?? 0,
          })),
          paymentMethod,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setPlaceError(data.message || t.orderFailed);
        return;
      }

      // Detail Card/Wrap sudah dipilih di langkah sebelumnya
      // (Ready Form di Cart / Buy Now), jadi di sini tidak perlu
      // divalidasi ulang.

      // Bersihkan sumber data pesanan ini setelah berhasil, supaya
      // tidak nyangkut dan muncul lagi di checkout berikutnya.
      if (source === "buynow") {
        localStorage.removeItem("lovecco-buynow");
      } else if (source === "cart") {
        localStorage.removeItem("lovecco-cart");
      }

      setOrderCode(data.data?.order_code ?? "");
      setIsSuccess(true);
    } catch {
      setPlaceError(t.connectionError);
    } finally {
      setPlacing(false);
    }
  };

  const goBackToCollection = () => {
    router.push("/?tab=collection");
  };

  if (!mounted) return null;

  /* =====================================================
     SUCCESS
  ===================================================== */

  if (isSuccess) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="min-h-[calc(100dvh-60px)] flex items-center justify-center px-4 py-12 font-poppins bg-[#FFFBEF]"
      >
        <div className="w-full max-w-md text-center bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-8 shadow-sm">
          <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#5A121D]/10 flex items-center justify-center text-[#5A121D]">
            <CheckCircle2 size={28} />
          </div>

          <h1 className="font-cormorant-garamond text-3xl text-[#5A121D] mb-2">
            {t.orderConfirmed}
          </h1>

          <p className="font-poppins text-xs text-[#2a2a2a] leading-relaxed mb-6">
            {t.successPrefix}{" "}
            <strong className="text-[#5A121D]">{orderCode}</strong>{" "}
            {t.successSuffix}
          </p>

          <div className="bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl p-4 mb-6 text-left">
            <div className="flex justify-between items-center mb-2">
              <span className="font-poppins text-[10px] uppercase tracking-widest text-[#2a2a2a]">
                {t.orderCodeLabel}
              </span>

              <span className="font-poppins text-xs font-semibold text-[#5A121D]">
                {orderCode || "-"}
              </span>
            </div>

            <div className="flex justify-between items-center mb-2">
              <span className="font-poppins text-[10px] uppercase tracking-widest text-[#2a2a2a]">
                {t.paymentLabel}
              </span>

              <span className="font-poppins text-xs font-semibold text-[#5A121D] uppercase">
                {paymentMethod}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="font-poppins text-[10px] uppercase tracking-widest text-[#2a2a2a]">
                {t.statusLabel}
              </span>

              <span className="font-poppins text-xs font-semibold text-[#B45309]">
                {t.statusUnpaid}
              </span>
            </div>
          </div>

          {paymentMethod === "cod" && (
            <p className="font-poppins text-[10px] text-[#2a2a2a]/70 mb-4">
              {t.codNote}
            </p>
          )}

          {paymentMethod === "qris" && (
            <p className="font-poppins text-[10px] text-[#2a2a2a]/70 mb-4">
              {t.qrisNoteA} {orderCode}.
            </p>
          )}

          <Button
            variant="primary"
            size="md"
            fullWidth
            onClick={() => router.push("/?tab=home")}
          >
            {t.backHome}
          </Button>
        </div>
      </motion.div>
    );
  }

  /* =====================================================
     EMPTY STATE
     Nggak ada pesanan Buy Now maupun isi keranjang.
  ===================================================== */

  if (items.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="min-h-[calc(100dvh-60px)] flex items-center justify-center px-4 py-12 font-poppins bg-[#FFFBEF]"
      >
        <div className="w-full max-w-md text-center bg-[#F5EFE0]/40 rounded-2xl border border-[#E8E2D5] shadow-sm p-8">
          <ShoppingBag size={40} className="mx-auto text-[#2a2a2a]/40 mb-3" />

          <h2 className="font-cormorant-garamond text-2xl text-[#5A121D] mb-2 font-normal">
            {t.emptyTitle}
          </h2>

          <p className="font-poppins text-xs text-[#2a2a2a] mb-5">
            {t.emptyDesc}
          </p>

          <Button variant="primary" size="md" fullWidth onClick={goBackToCollection}>
            {t.browseCollection}
          </Button>
        </div>
      </motion.div>
    );
  }

  /* =====================================================
     MAIN CHECKOUT
  ===================================================== */

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="w-full min-h-[calc(100dvh-60px)] bg-[#FFFBEF] text-[#2a2a2a] font-poppins px-4 sm:px-6 py-8"
    >
      <div className="max-w-7xl mx-auto">
        {/* HEADER */}
        <div className="mb-8">

          <h2 className="font-cormorant-garamond text-3xl sm:text-4xl font-normal text-[#5A121D]">
            {t.checkoutTitle}
          </h2>

          <p className="font-poppins text-xs text-[#2a2a2a] mt-1">
            {source === "buynow"
              ? t.buyNowSubtitle
              : t.checkoutSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* =================================================
              LEFT
          ================================================= */}
          <div className="lg:col-span-7 space-y-6">
            {/* =================================================
                DELIVERY INFORMATION
            ================================================= */}
            <section className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 sm:p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-full bg-[#5A121D]/10 flex items-center justify-center text-[#5A121D]">
                  <MapPin size={17} />
                </div>

                <div>
                  <h2 className="font-cormorant-garamond text-xl text-[#5A121D]">
                    {t.deliveryTitle}
                  </h2>

                  <p className="font-poppins text-[10px] text-[#2a2a2a]">
                    {t.deliverySubtitle}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-1.5">
                    {t.fullNameLabel}
                  </label>

                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t.fullNamePlaceholder}
                    className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition"
                  />
                </div>

                <div>
                  <label className="block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-1.5">
                    {t.phoneLabel}
                  </label>

                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-1.5">
                    {t.addressLabel}
                  </label>

                  <textarea
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={t.addressPlaceholder}
                    className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition resize-none"
                  />
                </div>

                <div>
                  <label className="block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-1.5">
                    {t.cityLabel}
                  </label>

                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Malang"
                    className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition"
                  />
                </div>

                <div>
                  <label className="block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-1.5">
                    {t.postalLabel}
                  </label>

                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="651xx"
                    className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition"
                  />
                </div>
              </div>
            </section>

            {/* =================================================
                PAYMENT
            ================================================= */}
            <section className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 sm:p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-full bg-[#5A121D]/10 flex items-center justify-center text-[#5A121D]">
                  <CreditCard size={17} />
                </div>

                <div>
                  <h2 className="font-cormorant-garamond text-xl text-[#5A121D]">
                    {t.paymentTitle}
                  </h2>

                  <p className="font-poppins text-[10px] text-[#2a2a2a]">
                    {t.paymentSubtitle}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* QRIS */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod("qris")}
                  className={`w-full text-left p-4 rounded-xl border transition cursor-pointer ${
                    paymentMethod === "qris"
                      ? "border-[#5A121D] bg-[#FFFBEF]"
                      : "border-[#E8E2D5] bg-[#FFFBEF]/50 hover:border-[#D8B4B4]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-poppins text-xs font-semibold text-[#5A121D]">
                        QRIS
                      </p>

                      <p className="font-poppins text-[10px] text-[#2a2a2a] mt-0.5">
                        {t.qrisDesc}
                      </p>
                    </div>

                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        paymentMethod === "qris"
                          ? "border-[#5A121D]"
                          : "border-[#2a2a2a]/40"
                      }`}
                    >
                      {paymentMethod === "qris" && (
                        <div className="w-2 h-2 rounded-full bg-[#5A121D]" />
                      )}
                    </div>
                  </div>
                </button>

                {/* COD */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cod")}
                  className={`w-full text-left p-4 rounded-xl border transition cursor-pointer ${
                    paymentMethod === "cod"
                      ? "border-[#5A121D] bg-[#FFFBEF]"
                      : "border-[#E8E2D5] bg-[#FFFBEF]/50 hover:border-[#D8B4B4]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-poppins text-xs font-semibold text-[#5A121D]">
                        {t.codTitle}
                      </p>

                      <p className="font-poppins text-[10px] text-[#2a2a2a] mt-0.5">
                        {t.codDesc}
                      </p>
                    </div>

                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        paymentMethod === "cod"
                          ? "border-[#5A121D]"
                          : "border-[#2a2a2a]/40"
                      }`}
                    >
                      {paymentMethod === "cod" && (
                        <div className="w-2 h-2 rounded-full bg-[#5A121D]" />
                      )}
                    </div>
                  </div>
                </button>
              </div>
            </section>
          </div>

          {/* =================================================
              RIGHT — ORDER SUMMARY / STRUK
          ================================================= */}
          <div className="lg:col-span-5">
            <section className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 sm:p-6 lg:sticky lg:top-24">
              {/* TITLE */}
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-full bg-[#5A121D]/10 flex items-center justify-center text-[#5A121D]">
                  <ShoppingBag size={17} />
                </div>

                <div>
                  <h2 className="font-cormorant-garamond text-xl text-[#5A121D]">
                    {t.orderSummaryTitle}
                  </h2>

                  <p className="font-poppins text-[10px] text-[#2a2a2a]">
                    {source === "buynow"
                      ? t.orderSummaryBuyNow
                      : t.orderSummarySubtitle}
                  </p>
                </div>
              </div>

              {/* PRODUCTS */}
              <div className="space-y-4 mb-5">
                {items.map((item) => (
                  <div key={item.cartId} className="flex gap-3 items-start">
                    <div className="w-14 h-14 rounded-lg overflow-hidden border border-[#E8E2D5] bg-[#FFFBEF] flex-shrink-0 flex items-center justify-center">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ShoppingBag size={20} className="text-[#5A121D]/20" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-cormorant-garamond text-lg text-[#5A121D] truncate">
                        {item.name}
                      </h3>

                      <p className="font-poppins text-[10px] text-[#2a2a2a] truncate">
                        {item.category}
                      </p>

                      <p className="font-poppins text-[10px] text-[#2a2a2a] mt-0.5">
                        {t.qty} {item.quantity}
                        {item.readyForm?.flower && ` · ${item.readyForm.flower}`}
                        {item.readyForm?.color && ` · ${item.readyForm.color}`}
                        {item.readyForm?.card === "Gunakan Card" &&
                          ` · ${t.card}`}
                      </p>
                    </div>

                    <span className="font-poppins text-xs font-semibold text-[#5A121D] whitespace-nowrap">
                      {formatIDR(itemTotal(item))}
                    </span>
                  </div>
                ))}
              </div>

              {/* SUMMARY */}
              <div className="border-t border-[#E8E2D5] pt-4 space-y-2">
                <div className="flex justify-between">
                  <span className="font-poppins text-xs text-[#2a2a2a]">
                    {t.subtotal}
                  </span>

                  <span className="font-poppins text-xs text-[#5A121D]">
                    {formatIDR(subtotal)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="font-poppins text-xs text-[#2a2a2a]">
                    {t.delivery}
                  </span>

                  <span className="font-poppins text-xs text-[#5A121D]">
                    {formatIDR(shipping)}
                  </span>
                </div>

                <div className="border-t border-[#E8E2D5] pt-3 mt-3 flex justify-between items-center">
                  <span className="font-poppins text-xs uppercase tracking-widest font-medium text-[#2a2a2a]">
                    {t.total}
                  </span>

                  <span className="font-poppins text-lg font-bold text-[#5A121D]">
                    {formatIDR(total)}
                  </span>
                </div>
              </div>

              {/* CHECKOUT BUTTON */}
              {placeError && (
                <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800">
                  {placeError}
                </div>
              )}

              <div className="mt-5">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={placing}
                  onClick={handlePlaceOrder}
                >
                  {placing ? t.placingOrder : t.placeOrder}
                  {!placing && <span className="ml-2">→</span>}
                </Button>
              </div>

              <p className="font-poppins text-[9px] text-[#2a2a2a]/70 text-center mt-3 leading-relaxed">
                {t.termsNote}
              </p>
            </section>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
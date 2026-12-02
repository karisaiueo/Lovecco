"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Minus,
  Pencil,
  Plus,
  ShoppingBag,
  Tag,
  Truck,
  X,
} from "lucide-react";
import Button from "../ui/Button";
import { useLang } from "../../lib/lang";
import CheckoutAddressModal, {
  type CheckoutAddress,
} from "./checkout-address-modal";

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

type ShippingMethod = "reguler" | "express" | "same_day" | "instant";

interface StoreSettings {
  adminFeeType: "fixed" | "percentage";
  adminFeeValue: number;
  taxPercentage: number;
  wrappingPrice: number;
}

interface ShippingConfig {
  origin: {
    lat: number;
    lng: number;
    label: string;
  };
}

interface CheckoutConfig {
  settings: StoreSettings;
  cardPrice: number;
  shipping?: ShippingConfig;
}

interface QuoteSummary {
  itemCount: number;
  quantityTotal: number;
  subtotal: number;
  cardTotal: number;
  wrappingTotal: number;
  addOnTotal: number;
  goodsTotal: number;
  shippingMethod: ShippingMethod;
  shippingLabel: string;
  shippingCost: number;
  shippingAvailable: boolean;
  shippingMessage: string | null;
  shippingDistanceMeters: number | null;
  shippingDurationSeconds: number | null;
  shippingWeightGrams: number;
  shippingBillableKg: number;
  shippingZoneLabel: string | null;
  shippingProvince: string | null;
  shippingBaseCost: number;
  shippingWeightSurcharge: number;
  shippingServiceSurcharge: number;
  shippingEstimatedMinMinutes: number | null;
  shippingEstimatedMaxMinutes: number | null;
  shippingEtaDate: string | null;
  shippingEtaLabel: string | null;
  adminFeeType: "fixed" | "percentage";
  adminFeeValue: number;
  adminFee: number;
  taxPercentage: number;
  tax: number;
  discount: number;
  discountId: string | null;
  discountName: string | null;
  voucherCode: string | null;
  total: number;
}

interface QuoteVoucher {
  requested: boolean;
  code: string;
  valid: boolean;
  message: string;
  status: string | null;
  discount: number;
  discountId: string | null;
  discountName: string | null;
}

interface QuoteLine {
  cartId: string;
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  itemSubtotal: number;
  cardPrice: number;
  wrappingFee: number;
  lineTotal: number;
}

interface ShippingQuoteOption {
  available: boolean;
  message: string | null;
  service: ShippingMethod;
  serviceLabel: string;
  serviceDescription: string;
  serviceDescriptionEn: string;
  distanceMeters: number;
  distanceKm: number;
  weightGrams: number;
  billableKg: number;
  zoneLabel: string | null;
  baseCost: number;
  weightSurcharge: number;
  serviceSurcharge: number;
  shippingCost: number;
  estimatedMinMinutes: number | null;
  estimatedMaxMinutes: number | null;
  estimatedArrivalDate: string | null;
  estimatedArrivalLabel: string | null;
}

interface QuoteResult {
  lines: QuoteLine[];
  summary: QuoteSummary;
  voucher: QuoteVoucher;
  shippingOptions: ShippingQuoteOption[];
}

const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  origin: {
    lat: -7.9771308,
    lng: 112.6340265,
    label: "LOVECCO — Malang, Jawa Timur",
  },
};

const DEFAULT_SETTINGS: StoreSettings = {
  adminFeeType: "fixed",
  adminFeeValue: 0,
  taxPercentage: 0,
  wrappingPrice: 0,
};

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
    addressTitle: "Alamat Pengiriman",
    addressSubtitle: "Alamat tujuan yang dipakai untuk menghitung ongkir.",
    addressEmpty: "Belum ada alamat pengiriman dipilih.",
    chooseAddress: "Pilih Alamat",
    changeAddress: "Ubah",
    dropoffNotes: "Catatan pengiriman",
    productsTitle: "Produk",
    productsSubtitle: "Periksa produk, jumlah, dan subtotal pesanan Anda.",
    perItem: "per item",
    itemSubtotal: "Subtotal",
    shippingTitle: "Opsi Pengiriman",
    shippingSubtitle:
      "Pilih layanan pengiriman. Semakin cepat, semakin tinggi tarifnya.",
    shippingOptionsPrompt:
      "Pilih alamat pengiriman untuk melihat opsi dan tarif pengiriman.",
    shippingOptionsLoading: "Menghitung opsi pengiriman...",
    shippingOptionUnavailable: "Tidak tersedia",
    shippingWeight: "Berat paket",
    shippingEta: "Estimasi tiba",
    shippingEtaUnknown: "Belum tersedia",
    shippingEtaUnit: "menit",
    paymentTitle: "Metode Pembayaran",
    paymentSubtitle: "Pilih metode pembayaran yang Anda inginkan.",
    qrisDesc: "Pindai QR untuk menyelesaikan pembayaran",
    codTitle: "Bayar di Tempat",
    codDesc: "Bayar saat pesanan Anda tiba",
    orderSummaryTitle: "Ringkasan Pembayaran",
    orderSummaryBuyNow: "1 produk — Buy Now",
    orderSummarySubtitle: "Rincian biaya pesanan Anda.",
    qty: "Jumlah:",
    card: "Kartu",
    total: "Total",
    productSubtotal: "Subtotal Produk",
    itemQuantity: "Jumlah Produk",
    wrappingFee: "Biaya Wrapping",
    cardFee: "Biaya Kartu Ucapan",
    shippingFee: "Ongkos Kirim",
    adminFee: "Biaya Admin",
    tax: "Pajak",
    discount: "Diskon",
    voucherTitle: "Kode Voucher",
    voucherSubtitle: "Punya kode promo? Gunakan di sini.",
    voucherPlaceholder: "Masukkan kode voucher",
    applyVoucher: "Gunakan",
    removeVoucher: "Hapus",
    voucherEmpty: "Masukkan kode voucher terlebih dahulu.",
    voucherInvalid: "Kode voucher tidak valid.",
    voucherApplied: "Voucher berhasil digunakan.",
    calculating: "Menghitung...",
    deliveryInfoError: "Lengkapi alamat pengiriman Anda.",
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
    addressTitle: "Delivery Address",
    addressSubtitle: "The destination address used to calculate shipping.",
    addressEmpty: "No delivery address selected yet.",
    chooseAddress: "Choose Address",
    changeAddress: "Change",
    dropoffNotes: "Delivery notes",
    productsTitle: "Products",
    productsSubtitle: "Review your products, quantity, and subtotal.",
    perItem: "per item",
    itemSubtotal: "Subtotal",
    shippingTitle: "Shipping Options",
    shippingSubtitle:
      "Choose a delivery service. The faster the service, the higher the rate.",
    shippingOptionsPrompt:
      "Choose a delivery address to see shipping options and rates.",
    shippingOptionsLoading: "Calculating shipping options...",
    shippingOptionUnavailable: "Unavailable",
    shippingWeight: "Package weight",
    shippingEta: "Estimated arrival",
    shippingEtaUnknown: "Not available",
    shippingEtaUnit: "minutes",
    paymentTitle: "Payment Method",
    paymentSubtitle: "Choose your preferred payment method.",
    qrisDesc: "Scan QR to complete payment",
    codTitle: "Cash on Delivery",
    codDesc: "Pay when your order arrives",
    orderSummaryTitle: "Payment Summary",
    orderSummaryBuyNow: "1 product — Buy Now",
    orderSummarySubtitle: "The cost breakdown of your order.",
    qty: "Qty:",
    card: "Card",
    total: "Total",
    productSubtotal: "Product Subtotal",
    itemQuantity: "Product Quantity",
    wrappingFee: "Wrapping Fee",
    cardFee: "Greeting Card Fee",
    shippingFee: "Shipping Cost",
    adminFee: "Admin Fee",
    tax: "Tax",
    discount: "Discount",
    voucherTitle: "Voucher Code",
    voucherSubtitle: "Have a promo code? Use it here.",
    voucherPlaceholder: "Enter voucher code",
    applyVoucher: "Apply",
    removeVoucher: "Remove",
    voucherEmpty: "Please enter a voucher code first.",
    voucherInvalid: "Invalid voucher code.",
    voucherApplied: "Voucher applied successfully.",
    calculating: "Calculating...",
    deliveryInfoError: "Please complete your delivery address.",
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

declare global {
  interface Window {
    snap?: {
      pay: (token: string, options?: Record<string, unknown>) => void;
    };
  }
}

// Muat snap.js Midtrans sekali saja.
function loadSnapScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.snap) return resolve();

    const existing = document.getElementById("midtrans-snap");
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("snap.js gagal dimuat")));
      return;
    }

    const script = document.createElement("script");
    script.id = "midtrans-snap";
    script.src = "https://app.sandbox.midtrans.com/snap/snap.js"; // production: https://app.midtrans.com/snap/snap.js
    script.setAttribute("data-client-key", process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? "");
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("snap.js gagal dimuat"));
    document.body.appendChild(script);
  });
}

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
  const [shippingMethod, setShippingMethod] =
    useState<ShippingMethod>("reguler");
  const [selectedAddress, setSelectedAddress] =
    useState<CheckoutAddress | null>(null);
  const [addressModalOpen, setAddressModalOpen] = useState(false);

  const [isSuccess, setIsSuccess] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState("");
  const [orderCode, setOrderCode] = useState("");
  const [orderId, setOrderId] = useState("");
  const [payError, setPayError] = useState("");

  const [config, setConfig] = useState<CheckoutConfig | null>(null);
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState("");

  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState("");
  const [voucherError, setVoucherError] = useState("");
  const [voucherSuccess, setVoucherSuccess] = useState("");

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
     LOAD CHECKOUT CONFIG (ongkir, biaya admin, pajak, wrapping)
  ===================================================== */
  useEffect(() => {
    let cancelled = false;

    fetch("/api/checkout/config", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json?.data) return;
        setConfig(json.data);
      })
      .catch(() => {
        // Pakai nilai default kalau config gagal dimuat.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /* =====================================================
     HITUNG ULANG DI SERVER SAAT ITEM / ALAMAT / LAYANAN / VOUCHER BERUBAH
  ===================================================== */
  useEffect(() => {
    if (!mounted || items.length === 0) return;

    let cancelled = false;

    const timer = setTimeout(async () => {
      setQuoteLoading(true);
      setQuoteError("");

      try {
        const res = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            items: items.map((item) => ({
              cartId: item.cartId,
              id: item.id,
              name: item.name,
              quantity: item.quantity,
              readyForm: item.readyForm ?? {},
            })),
            shippingMethod,
            voucherCode: appliedVoucher,
            destination: selectedAddress
              ? {
                  lat: selectedAddress.latitude,
                  lng: selectedAddress.longitude,
                  address: selectedAddress.address,
                  city: selectedAddress.city,
                  postalCode: selectedAddress.postalCode,
                }
              : null,
          }),
        });

        const data = await res.json().catch(() => null);

        if (cancelled) return;

        if (!res.ok) {
          setQuoteError(data?.message ?? t.orderFailed);
          return;
        }

        const nextQuote: QuoteResult | null = data?.data ?? null;
        setQuote(nextQuote);

        if (appliedVoucher && nextQuote?.voucher) {
          if (!nextQuote.voucher.valid) {
            setVoucherError(nextQuote.voucher.message);
            setVoucherSuccess("");
            setAppliedVoucher("");
          } else {
            setVoucherError("");
            setVoucherSuccess(nextQuote.voucher.message);
          }
        }
      } catch {
        if (!cancelled) setQuoteError(t.connectionError);
      } finally {
        if (!cancelled) setQuoteLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    items,
    appliedVoucher,
    mounted,
    shippingMethod,
    selectedAddress?.latitude,
    selectedAddress?.longitude,
    selectedAddress?.address,
    selectedAddress?.city,
    selectedAddress?.postalCode,
  ]);

  /* =====================================================
     CALCULATION (fallback lokal sebelum quote datang)
  ===================================================== */

  const settings = config?.settings ?? DEFAULT_SETTINGS;
  const shippingConfig = config?.shipping ?? DEFAULT_SHIPPING_CONFIG;

  const itemTotal = (item: CheckoutItem) =>
    Number(item.price) * Number(item.quantity) + (Number(item.addOnPrice) || 0);

  const localSubtotal = items.reduce(
    (total, item) => total + Number(item.price) * Number(item.quantity),
    0
  );

  const localCardTotal = items.reduce(
    (total, item) => total + (Number(item.addOnPrice) || 0),
    0
  );

  const localWrappingTotal = items.reduce((total, item) => {
    const wrappingText = String(item.readyForm?.wrapping ?? "").toLowerCase();
    const wrappingSelected =
      wrappingText.length > 0 && !wrappingText.includes("tanpa");

    return total + (wrappingSelected ? Number(settings.wrappingPrice) || 0 : 0);
  }, 0);

  const localGoodsTotal = localSubtotal + localCardTotal + localWrappingTotal;
  const localAdminFee =
    settings.adminFeeType === "percentage"
      ? Math.round((localGoodsTotal * settings.adminFeeValue) / 100)
      : Math.round(settings.adminFeeValue);
  const localTax = Math.round(
    ((localGoodsTotal + localAdminFee) * settings.taxPercentage) / 100
  );

  const summary = quote?.summary;
  const shippingOptions = quote?.shippingOptions ?? [];
  const effectiveShippingMethod = summary?.shippingMethod ?? shippingMethod;

  const displaySubtotal = summary?.subtotal ?? localSubtotal;
  const displayCardTotal = summary?.cardTotal ?? localCardTotal;
  const displayWrappingTotal = summary?.wrappingTotal ?? localWrappingTotal;
  const displayQuantity =
    summary?.quantityTotal ??
    items.reduce((total, item) => total + Number(item.quantity), 0);
  const displayShippingCost = summary?.shippingCost ?? 0;
  const displayShippingAvailable = summary?.shippingAvailable ?? false;
  const displayWeightGrams = summary?.shippingWeightGrams ?? null;
  const displayEtaLabel =
    summary?.shippingEtaLabel ??
    shippingOptions.find((option) => option.service === effectiveShippingMethod)
      ?.estimatedArrivalLabel ??
    null;
  const displayAdminFee = summary?.adminFee ?? localAdminFee;
  const displayTax = summary?.tax ?? localTax;
  const displayTaxPercentage = summary?.taxPercentage ?? settings.taxPercentage;
  const displayDiscount = summary?.discount ?? 0;
  const displayTotal =
    summary?.total ?? localGoodsTotal + localAdminFee + localTax;

  const lineTotalFor = (item: CheckoutItem) => {
    const line = quote?.lines?.find((entry) => entry.cartId === item.cartId);
    return line ? line.lineTotal : itemTotal(item);
  };

  const formatIDR = (value: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(value);
  };

  const formatWeight = (grams: number | null) => {
    if (grams == null) return t.shippingEtaUnknown;

    if (grams < 1000) return `${grams} g`;

    return `${new Intl.NumberFormat("id-ID", {
      maximumFractionDigits: 2,
    }).format(grams / 1000)} kg`;
  };

  const optionEtaLabel = (option: ShippingQuoteOption) => {
    if (option.estimatedArrivalLabel) return option.estimatedArrivalLabel;

    if (
      option.estimatedMinMinutes != null &&
      option.estimatedMaxMinutes != null
    ) {
      return `${option.estimatedMinMinutes}–${option.estimatedMaxMinutes} ${t.shippingEtaUnit}`;
    }

    return t.shippingEtaUnknown;
  };

  const handleAddressSelect = (address: CheckoutAddress) => {
    setSelectedAddress(address);
    setQuote(null);
    setQuoteError("");
  };

  const handleClearSelectedAddress = () => {
    setSelectedAddress(null);
    setQuote(null);
    setQuoteError("");
  };

  /* =====================================================
     QUANTITY & LOCAL STORAGE SYNC
  ===================================================== */

  const persistItems = (nextItems: CheckoutItem[]) => {
    if (source === "buynow") {
      if (nextItems[0]) {
        localStorage.setItem("lovecco-buynow", JSON.stringify(nextItems[0]));
      }
    } else if (source === "cart") {
      localStorage.setItem("lovecco-cart", JSON.stringify(nextItems));
    }
  };

  const updateQuantity = (cartId: string, delta: number) => {
    setItems((prev) => {
      const next = prev.map((item) =>
        item.cartId === cartId
          ? { ...item, quantity: Math.max(1, Number(item.quantity) + delta) }
          : item
      );

      persistItems(next);
      return next;
    });
  };

  /* =====================================================
     VOUCHER
  ===================================================== */

  const handleApplyVoucher = async () => {
    const code = voucherInput.trim().toUpperCase();

    if (!code) {
      setVoucherError(t.voucherEmpty);
      return;
    }

    setVoucherError("");
    setVoucherSuccess("");
    setQuoteLoading(true);

    try {
      const res = await fetch("/api/checkout/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          items: items.map((item) => ({
            cartId: item.cartId,
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            readyForm: item.readyForm ?? {},
          })),
          shippingMethod,
          voucherCode: code,
          destination: selectedAddress
            ? {
                lat: selectedAddress.latitude,
                lng: selectedAddress.longitude,
                address: selectedAddress.address,
                city: selectedAddress.city,
                postalCode: selectedAddress.postalCode,
              }
            : null,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setVoucherError(data?.message ?? t.orderFailed);
        return;
      }

      const result: QuoteResult | null = data?.data ?? null;

      if (!result?.voucher?.valid) {
        setVoucherError(result?.voucher?.message || t.voucherInvalid);
        return;
      }

      setQuote(result);
      setAppliedVoucher(code);
      setVoucherInput(code);
      setVoucherSuccess(result.voucher.message || t.voucherApplied);
    } catch {
      setVoucherError(t.connectionError);
    } finally {
      setQuoteLoading(false);
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher("");
    setVoucherInput("");
    setVoucherError("");
    setVoucherSuccess("");
    setQuote(null);
  };

  /* =====================================================
     PLACE ORDER
  ===================================================== */

  const openSnap = async (id: string) => {
    setPayError("");

    try {
      const res = await fetch("/api/payments/snap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ orderId: id }),
      });
      const data = await res.json();

      if (!res.ok) {
        setPayError(data.message || "Gagal membuka pembayaran.");
        return;
      }

      await loadSnapScript();

      // Status order diperbarui lewat webhook, bukan dari callback ini.
      window.snap?.pay(data.token, {
        onSuccess: () => router.push("/?tab=home"),
        onPending: () => {},
        onError: () => setPayError("Pembayaran gagal. Silakan coba lagi."),
        onClose: () => {},
      });
    } catch {
      setPayError("Tidak dapat terhubung ke layanan pembayaran.");
    }
  };

  const handlePlaceOrder = async () => {
    if (items.length === 0 || placing) return;

    setPlaceError("");

    if (
      !selectedAddress ||
      !selectedAddress.fullName.trim() ||
      !selectedAddress.phone.trim() ||
      !selectedAddress.address.trim()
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
            fullName: selectedAddress.fullName.trim(),
            phone: selectedAddress.phone.trim(),
            address: selectedAddress.address.trim(),
            city: selectedAddress.city.trim(),
            postalCode: selectedAddress.postalCode.trim(),
            notes: selectedAddress.notes.trim(),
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
          shippingMethod: effectiveShippingMethod,
          voucherCode: appliedVoucher,
          destination: {
            lat: selectedAddress.latitude,
            lng: selectedAddress.longitude,
            address: selectedAddress.address,
            city: selectedAddress.city,
            postalCode: selectedAddress.postalCode,
          },
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setPlaceError(data.message || t.orderFailed);
        return;
      }

      // Bersihkan sumber data pesanan ini setelah berhasil, supaya
      // tidak nyangkut dan muncul lagi di checkout berikutnya.
      if (source === "buynow") {
        localStorage.removeItem("lovecco-buynow");
      } else if (source === "cart") {
        localStorage.removeItem("lovecco-cart");
      }

      setOrderCode(data.data?.order_code ?? "");
      setOrderId(data.data?.id ?? "");
      setIsSuccess(true);

      if (paymentMethod === "qris" && data.data?.id) {
        void openSnap(data.data.id);
      }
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

          {paymentMethod === "qris" && orderId && (
            <div className="mb-4">
              {payError && (
                <p className="font-poppins text-[10px] text-red-600 mb-2">{payError}</p>
              )}
              <Button
                variant="primary"
                size="md"
                fullWidth
                onClick={() => void openSnap(orderId)}
              >
                {lang === "en" ? "Pay Now" : "Bayar Sekarang"}
              </Button>
            </div>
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

  const summaryRowClass =
    "flex justify-between items-start gap-3 font-poppins text-xs text-[#2a2a2a]";

  const sectionHeader = (
    icon: React.ReactNode,
    title: string,
    subtitle: string
  ) => (
    <div className="flex items-center gap-3 mb-5">
      <div className="w-9 h-9 rounded-full bg-[#5A121D]/10 flex items-center justify-center text-[#5A121D]">
        {icon}
      </div>

      <div>
        <h2 className="font-cormorant-garamond text-xl text-[#5A121D]">
          {title}
        </h2>

        <p className="font-poppins text-[10px] text-[#2a2a2a]">{subtitle}</p>
      </div>
    </div>
  );

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full min-h-[calc(100dvh-60px)] lg:h-[calc(100dvh-60px)] lg:overflow-hidden bg-[#FFFBEF] text-[#2a2a2a] font-poppins px-4 sm:px-6 py-8"
      >
        <div className="max-w-7xl mx-auto lg:h-full lg:flex lg:flex-col">
          {/* HEADER */}
          <div className="mb-8 lg:mb-6 shrink-0">
            <h2 className="font-cormorant-garamond text-3xl sm:text-4xl font-normal text-[#5A121D]">
              {t.checkoutTitle}
            </h2>

            <p className="font-poppins text-xs text-[#2a2a2a] mt-1">
              {source === "buynow" ? t.buyNowSubtitle : t.checkoutSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 lg:flex-1 lg:min-h-0">
            {/* =================================================
                LEFT — ALAMAT → PRODUK → VOUCHER → PENGIRIMAN → PEMBAYARAN
            ================================================= */}
            <div className="lg:col-span-7 space-y-6 lg:overflow-y-auto lg:min-h-0 lg:pr-1 lg:pb-4">
              {/* ALAMAT */}
              <section className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 sm:p-6">
                {sectionHeader(<MapPin size={17} />, t.addressTitle, t.addressSubtitle)}

                {selectedAddress ? (
                  <div className="rounded-xl border border-[#E8E2D5] bg-[#FFFBEF] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-poppins text-xs font-semibold text-[#5A121D]">
                          {selectedAddress.fullName}
                        </p>
                        <p className="font-poppins text-[10px] text-[#2a2a2a] mt-0.5">
                          {selectedAddress.phone}
                        </p>
                        <p className="font-poppins text-[11px] leading-relaxed text-[#2a2a2a] mt-2">
                          {selectedAddress.address}
                          {selectedAddress.city
                            ? `, ${selectedAddress.city}`
                            : ""}
                          {selectedAddress.postalCode
                            ? ` ${selectedAddress.postalCode}`
                            : ""}
                        </p>

                        {selectedAddress.notes && (
                          <p className="font-poppins text-[10px] text-[#2a2a2a]/70 mt-1.5">
                            <span className="uppercase tracking-wider text-[9px]">
                              {t.dropoffNotes}:
                            </span>{" "}
                            {selectedAddress.notes}
                          </p>
                        )}

                        <p className="font-poppins text-[9px] text-[#2a2a2a]/60 mt-2">
                          {selectedAddress.latitude.toFixed(6)},{" "}
                          {selectedAddress.longitude.toFixed(6)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setAddressModalOpen(true)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E8E2D5] bg-[#FFFBEF] px-2.5 py-1.5 font-poppins text-[10px] font-medium text-[#5A121D] transition hover:border-[#5A121D]/40 cursor-pointer"
                      >
                        <Pencil size={11} />
                        {t.changeAddress}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#5A121D]/30 bg-[#FFFBEF]/60 p-6 text-center">
                    <MapPin
                      size={26}
                      className="mx-auto mb-2 text-[#5A121D]/30"
                    />

                    <p className="font-poppins text-[11px] text-[#2a2a2a]/70 mb-3">
                      {t.addressEmpty}
                    </p>

                    <button
                      type="button"
                      onClick={() => setAddressModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#5A121D] px-4 py-2.5 font-poppins text-[10px] font-semibold text-[#FFFBEF] transition hover:bg-[#4a0e17] cursor-pointer"
                    >
                      <Plus size={12} />
                      {t.chooseAddress}
                    </button>
                  </div>
                )}
              </section>

              {/* PRODUK + VOUCHER + PENGIRIMAN + PEMBAYARAN — satu kartu */}
              <section className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 sm:p-6">
                <div>
                  {sectionHeader(
                    <ShoppingBag size={17} />,
                    t.productsTitle,
                    t.productsSubtitle
                  )}

                <div className="space-y-4">
                  {items.map((item) => (
                    <div key={item.cartId} className="flex gap-3 items-start">
                      <div className="w-16 h-16 rounded-lg overflow-hidden border border-[#E8E2D5] bg-[#FFFBEF] flex-shrink-0 flex items-center justify-center">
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

                        <p className="font-poppins text-[10px] text-[#2a2a2a] mt-1">
                          {formatIDR(item.price)}{" "}
                          <span className="text-[#2a2a2a]/60">
                            / {t.perItem}
                          </span>
                        </p>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5">
                          <span className="font-poppins text-[10px] text-[#2a2a2a]">
                            {t.qty} {item.quantity}
                          </span>

                          <div className="inline-flex items-center gap-1 rounded-lg border border-[#E8E2D5] bg-[#FFFBEF] px-1 py-0.5">
                            <button
                              type="button"
                              aria-label="Kurangi jumlah"
                              onClick={() => updateQuantity(item.cartId, -1)}
                              disabled={Number(item.quantity) <= 1}
                              className="w-5 h-5 flex items-center justify-center rounded-md text-[#5A121D] hover:bg-[#F5EFE0] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Minus size={11} />
                            </button>

                            <span className="min-w-[14px] text-center font-poppins text-[10px] font-semibold text-[#5A121D]">
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              aria-label="Tambah jumlah"
                              onClick={() => updateQuantity(item.cartId, 1)}
                              className="w-5 h-5 flex items-center justify-center rounded-md text-[#5A121D] hover:bg-[#F5EFE0] transition cursor-pointer"
                            >
                              <Plus size={11} />
                            </button>
                          </div>
                        </div>

                        <p className="font-poppins text-[10px] text-[#2a2a2a] mt-0.5">
                          {item.readyForm?.flower && ` · ${item.readyForm.flower}`}
                          {item.readyForm?.color && ` · ${item.readyForm.color}`}
                          {item.readyForm?.card === "Gunakan Card" &&
                            ` · ${t.card}`}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-poppins text-[9px] uppercase tracking-wider text-[#2a2a2a]/60">
                          {t.itemSubtotal}
                        </p>
                        <span className="font-poppins text-xs font-semibold text-[#5A121D] whitespace-nowrap">
                          {formatIDR(lineTotalFor(item))}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                </div>

                {/* VOUCHER */}
                <div className="border-t border-[#E8E2D5] mt-6 pt-6">
                  {sectionHeader(<Tag size={17} />, t.voucherTitle, t.voucherSubtitle)}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={voucherInput}
                    onChange={(event) => setVoucherInput(event.target.value)}
                    disabled={Boolean(appliedVoucher)}
                    placeholder={t.voucherPlaceholder}
                    className="flex-1 min-w-0 bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition uppercase disabled:opacity-60"
                  />

                  {appliedVoucher ? (
                    <button
                      type="button"
                      onClick={handleRemoveVoucher}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E8E2D5] bg-[#FFFBEF] px-3 py-2.5 text-[10px] font-semibold text-[#5A121D] hover:border-[#5A121D]/40 transition cursor-pointer whitespace-nowrap"
                    >
                      <X size={12} />
                      {t.removeVoucher}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleApplyVoucher}
                      disabled={quoteLoading}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#5A121D] text-[#FFFBEF] px-3 py-2.5 text-[10px] font-semibold hover:bg-[#4a0e17] transition cursor-pointer whitespace-nowrap disabled:opacity-60"
                    >
                      {quoteLoading ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <Tag size={12} />
                      )}
                      {t.applyVoucher}
                    </button>
                  )}
                </div>

                {voucherError && (
                  <p className="font-poppins text-[10px] text-red-700 mt-1.5">
                    {voucherError}
                  </p>
                )}

                {voucherSuccess && !voucherError && (
                  <p className="font-poppins text-[10px] text-emerald-700 mt-1.5">
                    {voucherSuccess}
                  </p>
                )}
                </div>

                {/* OPSI PENGIRIMAN */}
                <div className="border-t border-[#E8E2D5] mt-6 pt-6">
                  {sectionHeader(<Truck size={17} />, t.shippingTitle, t.shippingSubtitle)}

                {/* Berat paket hanya informasi; tarif berasal dari RajaOngkir. */}
                {selectedAddress && (
                  <div className="mb-4 rounded-xl border border-[#E8E2D5] bg-[#FFFBEF] px-3 py-2">
                    <p className="font-poppins text-[9px] uppercase tracking-wider text-[#2a2a2a]/60">
                      {t.shippingWeight}
                    </p>
                    <p className="font-poppins text-[11px] font-semibold text-[#5A121D]">
                      {formatWeight(displayWeightGrams)}
                    </p>
                  </div>
                )}

                {!selectedAddress ? (
                  <p className="rounded-xl border border-dashed border-[#E8E2D5] bg-[#FFFBEF]/60 px-4 py-4 font-poppins text-[11px] text-[#2a2a2a]/70">
                    {t.shippingOptionsPrompt}
                  </p>
                ) : quoteLoading && shippingOptions.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-xl border border-[#E8E2D5] bg-[#FFFBEF]/60 px-4 py-4">
                    <Loader2 size={14} className="animate-spin text-[#5A121D]" />
                    <span className="font-poppins text-[11px] text-[#2a2a2a]/70">
                      {t.shippingOptionsLoading}
                    </span>
                  </div>
                ) : shippingOptions.length === 0 ? (
                  <p className="rounded-xl border border-[#E8E2D5] bg-[#FFFBEF]/60 px-4 py-4 font-poppins text-[11px] text-[#B45309]">
                    {quoteError || t.shippingEtaUnknown}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {shippingOptions.map((option) => {
                      const active =
                        option.available &&
                        option.service === effectiveShippingMethod;

                      return (
                        <button
                          key={option.service}
                          type="button"
                          disabled={!option.available}
                          onClick={() => setShippingMethod(option.service)}
                          className={`w-full rounded-xl border px-4 py-3 text-left transition ${
                            active
                              ? "border-[#5A121D] bg-[#FFFBEF]"
                              : option.available
                                ? "border-[#E8E2D5] bg-[#FFFBEF]/50 hover:border-[#D8B4B4] cursor-pointer"
                                : "border-[#E8E2D5] bg-[#F5EFE0]/30 opacity-60 cursor-not-allowed"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div
                                className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                  active
                                    ? "border-[#5A121D] bg-[#5A121D]"
                                    : "border-[#2a2a2a]/30"
                                }`}
                              >
                                {active && (
                                  <Check size={10} className="text-[#FFFBEF]" />
                                )}
                              </div>

                              <div className="min-w-0">
                                <p className="font-poppins text-xs font-semibold text-[#5A121D]">
                                  {option.serviceLabel}
                                </p>

                                <p className="font-poppins text-[10px] text-[#2a2a2a]/70 mt-0.5">
                                  {lang === "en"
                                    ? option.serviceDescriptionEn
                                    : option.serviceDescription}
                                </p>

                                <p className="font-poppins text-[10px] text-[#2a2a2a] mt-1">
                                  <span className="text-[#2a2a2a]/60">
                                    {t.shippingEta}:{" "}
                                  </span>
                                  {option.available
                                    ? optionEtaLabel(option)
                                    : option.message || t.shippingOptionUnavailable}
                                </p>
                              </div>
                            </div>

                            <span className="font-poppins text-xs font-semibold text-[#5A121D] whitespace-nowrap">
                              {option.available
                                ? formatIDR(option.shippingCost)
                                : t.shippingOptionUnavailable}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <p className="font-poppins text-[9px] text-[#2a2a2a]/60 mt-3 pt-3 border-t border-[#E8E2D5]">
                  {shippingConfig.origin.label}
                </p>
                </div>

                {/* PEMBAYARAN */}
                <div className="border-t border-[#E8E2D5] mt-6 pt-6">
                  {sectionHeader(
                    <CreditCard size={17} />,
                    t.paymentTitle,
                    t.paymentSubtitle
                  )}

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
                </div>
              </section>
            </div>

            {/* =================================================
                RIGHT — RINGKASAN BIAYA
            ================================================= */}
            <div className="lg:col-span-5 lg:min-h-0">
              <section className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 sm:p-6">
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

                {/* SUMMARY */}
                <div className="space-y-2">
                  <div className={summaryRowClass}>
                    <span>{t.productSubtotal}</span>
                    <span className="text-[#5A121D]">
                      {formatIDR(displaySubtotal)}
                    </span>
                  </div>

                  <div className={summaryRowClass}>
                    <span>{t.itemQuantity}</span>
                    <span className="text-[#5A121D]">{displayQuantity} pcs</span>
                  </div>

                  <div className={summaryRowClass}>
                    <span>{t.wrappingFee}</span>
                    <span className="text-[#5A121D]">
                      {formatIDR(displayWrappingTotal)}
                    </span>
                  </div>

                  <div className={summaryRowClass}>
                    <span>{t.cardFee}</span>
                    <span className="text-[#5A121D]">
                      {formatIDR(displayCardTotal)}
                    </span>
                  </div>

                  <div className={summaryRowClass}>
                    <span>
                      {t.shippingFee}
                      <span className="block text-[9px] text-[#2a2a2a]/60">
                        {displayShippingAvailable
                          ? displayEtaLabel ||
                            summary?.shippingLabel ||
                            effectiveShippingMethod
                          : t.shippingOptionsPrompt}
                      </span>
                    </span>

                    <span className="text-[#5A121D]">
                      {displayShippingAvailable
                        ? formatIDR(displayShippingCost)
                        : "—"}
                    </span>
                  </div>

                  <div className={summaryRowClass}>
                    <span>{t.adminFee}</span>
                    <span className="text-[#5A121D]">
                      {formatIDR(displayAdminFee)}
                    </span>
                  </div>

                  <div className={summaryRowClass}>
                    <span>
                      {t.tax} {displayTaxPercentage}%
                    </span>
                    <span className="text-[#5A121D]">
                      {formatIDR(displayTax)}
                    </span>
                  </div>

                  <div className={summaryRowClass}>
                    <span>{t.discount}</span>
                    <span
                      className={
                        displayDiscount > 0
                          ? "text-emerald-700 font-semibold"
                          : "text-[#5A121D]"
                      }
                    >
                      {displayDiscount > 0
                        ? `− ${formatIDR(displayDiscount)}`
                        : formatIDR(0)}
                    </span>
                  </div>

                  <div className="border-t border-[#E8E2D5] pt-3 mt-3 flex justify-between items-center">
                    <span className="font-poppins text-xs uppercase tracking-widest font-medium text-[#2a2a2a]">
                      {t.total}
                    </span>

                    <span className="font-poppins text-lg font-bold text-[#5A121D]">
                      {formatIDR(displayTotal)}
                    </span>
                  </div>

                  {quoteLoading && (
                    <p className="font-poppins text-[9px] text-[#2a2a2a]/60 text-right">
                      {t.calculating}
                    </p>
                  )}
                </div>

                {/* CHECKOUT BUTTON */}
                {(placeError || quoteError) && (
                  <div className="mb-3 mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800">
                    {placeError || quoteError}
                  </div>
                )}

                <div className="mt-5">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    disabled={placing || !selectedAddress || Boolean(quoteError)}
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

      {addressModalOpen && (
        <CheckoutAddressModal
          open
          origin={shippingConfig.origin}
          selected={selectedAddress}
          onClose={() => setAddressModalOpen(false)}
          onSelect={handleAddressSelect}
          onClearSelected={handleClearSelectedAddress}
        />
      )}
    </>
  );
}

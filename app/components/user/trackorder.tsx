"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Swal from "sweetalert2";
import {
  Package,
  Truck,
  MapPin,
  CheckCircle2,
  Clock3,
  X,
  Star,
  MessageCircle,
  Mail,
  Send,
} from "lucide-react";

import { useLang } from "../../lib/lang";
import { getOrderStatusLabel } from "../../lib/order-status";
import {
  STORE_EMAIL,
  STORE_WHATSAPP_DISPLAY,
  STORE_WHATSAPP_NUMBER,
} from "../sections/contact";
import ReviewDialog, { type ReviewTarget } from "./review-modal";
import SubmittedReviewDialog, {
  type SubmittedReviewTarget,
} from "./submitted-review-dialog";

interface TrackOrderProps {
  orderId?: string;
}

interface UserOrderItem {
  id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  image_url?: string | null;
  reviewed: boolean;
  customization: {
    size_name: string | null;
    size_quantity: number | null;
    flower_name: string | null;
    color_name: string | null;
    card_enabled: boolean;
    card_price: number;
    wrapping: boolean;
    notes: string | null;
  } | null;
}

interface TrackedOrder {
  id: string;
  order_code: string;
  status: string;
  status_label: string;
  tracking_number: string | null;
  confirmed_at: string | null;
  confirmed_by_name: string | null;
  can_confirm: boolean;
  created_at: string;
  subtotal: number;
  card_total: number;
  wrapping_total: number;
  shipping_cost: number;
  admin_fee: number;
  tax: number;
  discount: number;
  total: number;
  full_name: string | null;
  customer_name: string | null;
  customer_email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  postal_code: string | null;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  shipping_method: string | null;
  shipping_service_label: string | null;
  shipping_distance_meters: number | null;
  shipping_eta_label: string | null;
  shipping_zone_label: string | null;
  shipping_weight_grams: number | null;
  items: UserOrderItem[];
}

const dict = {
  id: {
    title: "Lacak Pesanan",
    subtitle: "Pantau perjalanan pesanan bunga Anda hingga sampai di tujuan.",
    loadingTitle: "Memuat pesanan...",
    orderIdLabel: "Order ID",
    statusLabel: "Status",
    statusPending: "Menunggu Pembayaran",
    statusPaid: "Pembayaran Berhasil",
    statusProcessing: "Sedang Diproses",
    statusPacking: "Sedang Dikemas",
    statusShipped: "Dikirim",
    statusArrived: "Sampai Tujuan / Menunggu Konfirmasi Penerimaan",
    statusDelivered: "Selesai",
    statusCancelled: "Dibatalkan",
    orderPrefix: "Pesanan",
    createdOn: "Pesanan dibuat pada",
    detailTitle: "Detail Pesanan",
    detailSubtitle: "Rincian produk dan harga yang termasuk dalam pembayaran Anda.",
    bouquetUnit: "buket",
    sizeLabel: "Size",
    colorLabel: "Warna",
    cardLabel: "Card",
    quantityLabel: "Jumlah Buket",
    subtotalLabel: "Subtotal Produk",
    shippingLabel: "Ongkir",
    discountLabel: "Diskon",
    wrappingLabel: "Biaya Wrapping",
    adminFeeLabel: "Biaya Admin",
    taxLabel: "Pajak",
    totalPaidLabel: "Total Dibayar",
    shippingInfoLabel: "Informasi Pengiriman",
    trackingNumberLabel: "Nomor Resi",
    trackingEmpty: "Nomor resi belum tersedia.",
    trackingTitle: "Perjalanan Pesanan",
    trackingSubtitle: "Status terbaru dari pesanan Anda.",
    currentStatusBadge: "STATUS SAAT INI",
    completedBadge: "SELESAI",
    recipientInfoLabel: "Informasi Penerima",
    recipientSubtitle: "Data penerima pesanan",
    fullNameLabel: "Full Name",
    phoneLabel: "Phone Number",
    addressLabel: "Address",
    cityLabel: "City",
    postalCodeLabel: "Postal Code",
    serviceLabel: "Layanan",
    distanceLabel: "Jarak",
    etaLabel: "Estimasi Tiba",
    weightLabel: "Berat Paket",
    zoneLabel: "Zona",
    notesLabel: "Catatan Pengiriman",
    notFoundTitle: "Pesanan tidak ditemukan",
    notFoundSubtitle: "Order ID pesanan tidak tersedia.",
    estPending: "Menunggu pembayaran.",
    estPaid: "Pembayaran berhasil, pesanan akan segera diproses.",
    estProcessing: "Pesanan sedang diproses.",
    estPacking: "Pesanan sedang dipersiapkan dan dikemas oleh florist.",
    estShipped: "Pesanan sedang dalam perjalanan.",
    estArrived: "Pesanan sudah sampai. Silakan konfirmasi bahwa pesanan sudah diterima.",
    estDelivered: "Pesanan telah selesai.",
    estCancelled: "Pesanan telah dibatalkan.",
    estFallback: "Menunggu pembaruan status.",
    cardYes: "Gunakan Card",
    cardNo: "Tanpa Card",
    stepProcessTitle: "Pesanan Diproses",
    stepProcessDesc: "Pesanan sedang diproses dan dikemas oleh florist.",
    stepShipTitle: "Pesanan Dikirim",
    stepShipDesc: "Pesanan sedang dalam perjalanan.",
    stepDeliverTitle: "Pesanan Selesai",
    stepDeliverDesc: "Pesanan telah sampai dan dikonfirmasi diterima.",
    confirmTitle: "Konfirmasi Penerimaan",
    confirmBody:
      "Pastikan produk sudah Anda terima dengan baik. Setelah dikonfirmasi, status pesanan akan berubah menjadi Selesai dan Anda dapat memberikan review.",
    confirmAction: "Sudah Diterima",
    confirmCancel: "Belum Diterima",
    notReceivedInfo:
      "Pesanan belum kamu terima. Kamu bisa konfirmasi setelah barang sampai.",
    contactTitle: "Hubungi Penjual",
    contactSub: "Pesanan belum diterima. Pilih cara menghubungi kami.",
    whatsappLabel: "WhatsApp",
    whatsappValue: STORE_WHATSAPP_DISPLAY,
    contactEmailLabel: "Email",
    contactEmailValue: STORE_EMAIL,
    contactClose: "Tutup",
    sendMessageLabel: "Kirim Pesan",
    sendMessageHint: "Pesan akan masuk ke halaman admin Mail & Messages.",
    messageNameLabel: "Nama",
    messageEmailLabel: "Email",
    messageTextLabel: "Isi Pesan",
    messageSubmit: "Kirim Pesan",
    messageSending: "Mengirim...",
    messageCancel: "Tutup Form",
    messageSuccessTitle: "Pesan Terkirim",
    messageSuccessText:
      "Pesan kamu sudah masuk ke halaman admin Mail & Messages.",
    messageSuccessConfirm: "Mengerti",
    messageFailed: "Gagal mengirim pesan.",
    messageNameRequired: "Nama wajib diisi.",
    messageEmailRequired: "Email wajib diisi.",
    messageEmailInvalid: "Format email tidak valid.",
    messageTextRequired: "Isi pesan wajib diisi.",
    messageTooLong: "Isi pesan maksimal 5000 karakter.",
    waMessage: (orderCode: string) =>
      `Halo LOVECCO, saya belum menerima pesanan ${orderCode}. Mohon bantuannya.`,
    emailSubject: (orderCode: string) =>
      `Pesanan belum diterima - ${orderCode}`,
    emailBody: (orderCode: string) =>
      `Halo LOVECCO,\n\nSaya belum menerima pesanan ${orderCode}. Mohon dibantu ya.\n\nTerima kasih.`,
    confirming: "Mengonfirmasi...",
    confirmSuccess: "Pesanan berhasil dikonfirmasi diterima.",
    confirmFailed: "Gagal mengonfirmasi pesanan.",
    confirmInfo:
      "Pesanan sudah sampai di tujuan. Konfirmasi setelah produk benar-benar Anda terima.",
    confirmedOn: "Dikonfirmasi pada",
    confirmedBy: "Dikonfirmasi oleh",
    reviewBtn: "Kirim Ulasan",
    reviewDone: "Lihat Ulasan",
    reviewTitle: "Beri Review",
    reviewHint: "Pesanan selesai. Bagikan pengalaman Anda untuk produk ini.",
  },
  en: {
    title: "Track Order",
    subtitle: "Track the journey of your flower order until it arrives.",
    loadingTitle: "Loading order...",
    orderIdLabel: "Order ID",
    statusLabel: "Status",
    statusPending: "Awaiting Payment",
    statusPaid: "Payment Successful",
    statusProcessing: "Processing",
    statusPacking: "Packing",
    statusShipped: "Shipped",
    statusArrived: "Arrived / Awaiting Delivery Confirmation",
    statusDelivered: "Completed",
    statusCancelled: "Cancelled",
    orderPrefix: "Order",
    createdOn: "Order placed on",
    detailTitle: "Order Details",
    detailSubtitle: "Breakdown of the products and prices included in your payment.",
    bouquetUnit: "bouquets",
    sizeLabel: "Size",
    colorLabel: "Color",
    cardLabel: "Card",
    quantityLabel: "Bouquet Quantity",
    subtotalLabel: "Product Subtotal",
    shippingLabel: "Shipping",
    discountLabel: "Discount",
    wrappingLabel: "Wrapping Fee",
    adminFeeLabel: "Admin Fee",
    taxLabel: "Tax",
    totalPaidLabel: "Total Paid",
    shippingInfoLabel: "Shipping Information",
    trackingNumberLabel: "Tracking Number",
    trackingEmpty: "Tracking number is not available yet.",
    trackingTitle: "Order Journey",
    trackingSubtitle: "Latest status of your order.",
    currentStatusBadge: "CURRENT STATUS",
    completedBadge: "COMPLETED",
    recipientInfoLabel: "Recipient Information",
    recipientSubtitle: "Recipient order data",
    fullNameLabel: "Full Name",
    phoneLabel: "Phone Number",
    addressLabel: "Address",
    cityLabel: "City",
    postalCodeLabel: "Postal Code",
    serviceLabel: "Service",
    distanceLabel: "Distance",
    etaLabel: "Estimated Arrival",
    weightLabel: "Package Weight",
    zoneLabel: "Zone",
    notesLabel: "Delivery Notes",
    notFoundTitle: "Order not found",
    notFoundSubtitle: "The order ID is not available.",
    estPending: "Awaiting payment.",
    estPaid: "Payment successful, your order will be processed shortly.",
    estProcessing: "Your order is being processed.",
    estPacking: "Your order is being prepared and packed by the florist.",
    estShipped: "Your order is on its way.",
    estArrived: "Your order has arrived. Please confirm that you have received it.",
    estDelivered: "Your order has been completed.",
    estCancelled: "Your order has been cancelled.",
    estFallback: "Awaiting a status update.",
    cardYes: "Use Card",
    cardNo: "Without Card",
    stepProcessTitle: "Order Being Processed",
    stepProcessDesc: "Your order is being processed and packed by the florist.",
    stepShipTitle: "Order Shipped",
    stepShipDesc: "Your order is on its way.",
    stepDeliverTitle: "Order Delivered",
    stepDeliverDesc: "Your order has arrived and was confirmed received.",
    confirmTitle: "Confirm Receipt",
    confirmBody:
      "Make sure you have received the product properly. After confirmation, the order status will change to Completed and you can write a review.",
    confirmAction: "Received",
    confirmCancel: "Not Received",
    notReceivedInfo:
      "You haven't received the order yet. You can confirm once the item arrives.",
    contactTitle: "Contact Seller",
    contactSub: "Your order hasn't arrived. Choose how to contact us.",
    whatsappLabel: "WhatsApp",
    whatsappValue: STORE_WHATSAPP_DISPLAY,
    contactEmailLabel: "Email",
    contactEmailValue: STORE_EMAIL,
    contactClose: "Close",
    sendMessageLabel: "Send Message",
    sendMessageHint: "Your message will go to the admin Mail & Messages page.",
    messageNameLabel: "Name",
    messageEmailLabel: "Email",
    messageTextLabel: "Message",
    messageSubmit: "Send Message",
    messageSending: "Sending...",
    messageCancel: "Close Form",
    messageSuccessTitle: "Message Sent",
    messageSuccessText:
      "Your message has reached the admin Mail & Messages page.",
    messageSuccessConfirm: "Got it",
    messageFailed: "Failed to send message.",
    messageNameRequired: "Name is required.",
    messageEmailRequired: "Email is required.",
    messageEmailInvalid: "Email format is invalid.",
    messageTextRequired: "Message is required.",
    messageTooLong: "Message must be at most 5000 characters.",
    waMessage: (orderCode: string) =>
      `Hello LOVECCO, I haven't received order ${orderCode} yet. Please help me.`,
    emailSubject: (orderCode: string) =>
      `Order not received - ${orderCode}`,
    emailBody: (orderCode: string) =>
      `Hello LOVECCO,\n\nI haven't received order ${orderCode} yet. Please help me.\n\nThank you.`,
    confirming: "Confirming...",
    confirmSuccess: "Order confirmed as received.",
    confirmFailed: "Failed to confirm the order.",
    confirmInfo:
      "The order has reached its destination. Confirm after you have actually received the product.",
    confirmedOn: "Confirmed on",
    confirmedBy: "Confirmed by",
    reviewBtn: "Send Review",
    reviewDone: "View Review",
    reviewTitle: "Write Review",
    reviewHint: "Order completed. Share your experience for this product.",
  },
};

export default function TrackOrder({ orderId = "" }: TrackOrderProps) {
  const { lang } = useLang();
  const t = dict[lang];

  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [notReceived, setNotReceived] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [messageName, setMessageName] = useState("");
  const [messageEmail, setMessageEmail] = useState("");
  const [messageText, setMessageText] = useState("");
  const [messageSending, setMessageSending] = useState(false);
  const [messageError, setMessageError] = useState("");
  const [reviewTarget, setReviewTarget] = useState<ReviewTarget | null>(null);
  const [
    submittedReviewTarget,
    setSubmittedReviewTarget,
  ] = useState<SubmittedReviewTarget | null>(null);

  const STATUS_ESTIMATED: Record<string, string> = {
    pending: t.estPending,
    paid: t.estPaid,
    processing: t.estProcessing,
    packing: t.estPacking,
    shipped: t.estShipped,
    arrived: t.estArrived,
    delivered: t.estDelivered,
    cancelled: t.estCancelled,
  };

  const formatDate = (value: string) => {
    if (!value) return "-";
    const date = new Date(value);
    if (isNaN(date.getTime())) return value;
    return date.toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatDateTime = (value: string) => {
    if (!value) return "-";
    const date = new Date(value);
    if (isNaN(date.getTime())) return value;
    return date.toLocaleString(lang === "id" ? "id-ID" : "en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDistance = (value: number | null) => {
    if (value == null) return "-";
    if (value < 1000) return `${value} meter`;
    return `${new Intl.NumberFormat(lang === "id" ? "id-ID" : "en-US", {
      maximumFractionDigits: 1,
    }).format(value / 1000)} km`;
  };

  const formatWeight = (value: number | null) => {
    if (value == null) return "-";
    if (value < 1000) return `${value} g`;
    return `${new Intl.NumberFormat(lang === "id" ? "id-ID" : "en-US", {
      maximumFractionDigits: 2,
    }).format(value / 1000)} kg`;
  };

  const loadOrder = useCallback(async () => {
    if (!orderId) {
      setOrder(null);
      return;
    }

    setNotReceived(false);
    setContactOpen(false);
    setMessageOpen(false);
    setLoading(true);

    try {
      const res = await fetch(`/api/user/orders/${encodeURIComponent(orderId)}`, {
        cache: "no-store",
        credentials: "include",
      });

      const json = await res.json();

      if (!res.ok || !json.data) {
        throw new Error(json.message || "Pesanan tidak ditemukan.");
      }

      setOrder(json.data as TrackedOrder);
    } catch (error) {
      console.error("Gagal lacak order:", error);
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Initial tracked-order fetch.
    loadOrder();
  }, [loadOrder]);

  const handleCloseContact = () => {
    setContactOpen(false);
    setMessageOpen(false);
    setMessageError("");
  };

  const handleNotReceived = () => {
    setConfirmOpen(false);
    setNotReceived(true);

    setMessageName(order?.customer_name || order?.full_name || "");
    setMessageEmail(order?.customer_email || "");
    setMessageText(t.waMessage(order?.order_code ?? ""));
    setMessageError("");
    setMessageOpen(false);
    setContactOpen(true);
  };

  const handleSendMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessageError("");

    const name = messageName.trim();
    const email = messageEmail.trim().toLowerCase();
    const message = messageText.trim();

    if (!name) {
      setMessageError(t.messageNameRequired);
      return;
    }

    if (!email) {
      setMessageError(t.messageEmailRequired);
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setMessageError(t.messageEmailInvalid);
      return;
    }

    if (!message) {
      setMessageError(t.messageTextRequired);
      return;
    }

    if (message.length > 5000) {
      setMessageError(t.messageTooLong);
      return;
    }

    setMessageSending(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, email, message }),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok) {
        setMessageError(json?.message || t.messageFailed);
        return;
      }

      await Swal.fire({
        title: t.messageSuccessTitle,
        text: t.messageSuccessText,
        icon: "success",
        iconColor: "#5A121D",
        confirmButtonText: t.messageSuccessConfirm,
        customClass: {
          popup: "lovecco-swal-popup",
          title: "lovecco-swal-title",
          htmlContainer: "lovecco-swal-text",
          confirmButton: "lovecco-swal-confirm",
        },
      });
      setMessageOpen(false);
    } catch (error) {
      console.error("CONTACT_SELLER_MESSAGE_ERROR", error);
      setMessageError(t.messageFailed);
    } finally {
      setMessageSending(false);
    }
  };

  const handleConfirmReceipt = async () => {
    if (!order || confirming) return;

    setConfirming(true);

    try {
      const res = await fetch(
        `/api/user/orders/${encodeURIComponent(order.id)}/confirm`,
        {
          method: "POST",
          credentials: "include",
        }
      );

      const json = await res.json().catch(() => null);

      if (!res.ok) {
        alert(json?.message ?? t.confirmFailed);
        return;
      }

      setConfirmOpen(false);
      setNotReceived(false);
      setContactOpen(false);
      setMessageOpen(false);
      alert(json?.message ?? t.confirmSuccess);
      await loadOrder();
    } catch {
      alert(t.confirmFailed);
    } finally {
      setConfirming(false);
    }
  };

  const formatPrice = (value: unknown) => {
    const numeric =
      typeof value === "number" && Number.isFinite(value) ? value : 0;
    return `Rp ${numeric.toLocaleString("id-ID")}`;
  };

  const getStepStatus = (stepKey: "Dikemas" | "Dikirim" | "Selesai") => {
    if (!order) return "waiting";

    let currentStep = 0;

    if (order.status === "processing" || order.status === "packing") {
      currentStep = 1;
    } else if (order.status === "shipped" || order.status === "arrived") {
      currentStep = 2;
    } else if (order.status === "delivered") {
      currentStep = 3;
    } else if (order.status === "cancelled") {
      return "waiting";
    }

    const targetStep = stepKey === "Dikemas" ? 1 : stepKey === "Dikirim" ? 2 : 3;

    if (currentStep > targetStep) return "done";
    if (currentStep === targetStep) return "active";
    return "waiting";
  };

  const steps = [
    {
      title: t.stepProcessTitle,
      description: t.stepProcessDesc,
      icon: Package,
      key: "Dikemas" as const,
    },
    {
      title: t.stepShipTitle,
      description: t.stepShipDesc,
      icon: Truck,
      key: "Dikirim" as const,
    },
    {
      title: t.stepDeliverTitle,
      description: t.stepDeliverDesc,
      icon: CheckCircle2,
      key: "Selesai" as const,
    },
  ];

  return (
    <>
      <motion.main
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="flex-1 space-y-6 h-full overflow-y-auto pr-2 font-poppins"
      >
        <div>
          <h4 className="font-cormorant-garamond text-4xl text-[#5A121D] font-normal leading-tight">
            {t.title}
          </h4>
          <p className="text-xs text-[#2a2a2a] mt-1">{t.subtitle}</p>
        </div>

        {loading ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-[#F5EFE0]/60 border border-[#E8E2D5]/40 rounded-2xl p-10 text-center"
          >
            <Package size={35} className="mx-auto text-[#2a2a2a]/50 mb-3" />
            <p className="text-sm font-medium text-[#5A121D]">{t.loadingTitle}</p>
          </motion.div>
        ) : order ? (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-[#F5EFE0]/60 border border-[#E8E2D5]/40 rounded-2xl overflow-hidden"
          >
            {/* ORDER SUMMARY */}
            <div className="p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-[#2a2a2a] mb-1">
                    {t.orderIdLabel}
                  </p>
                  <p className="font-poppins text-sm font-semibold text-[#5A121D]">
                    {order.order_code.toUpperCase()}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-[10px] uppercase tracking-widest text-[#2a2a2a] mb-1">
                    {t.statusLabel}
                  </p>
                  <span className="inline-block max-w-full bg-[#D8B4B4]/60 text-[#5A121D] text-[10px] tracking-wider px-3 py-1 rounded-full font-medium leading-relaxed">
                    {getOrderStatusLabel(order.status, lang)}
                  </span>
                </div>
              </div>

              <div className="border-t border-[#E8E2D5] my-5" />

              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-[#D8B4B4]/40 flex items-center justify-center flex-shrink-0">
                  <Package size={23} className="text-[#5A121D]" />
                </div>
                <div>
                  <h5 className="font-cormorant-garamond text-2xl font-semibold text-[#5A121D]">
                    {order.items[0]?.product_name ||
                      `${t.orderPrefix} ${order.order_code}`}
                  </h5>
                  <p className="text-[11px] text-[#2a2a2a] mt-1">
                    {t.createdOn} {formatDate(order.created_at)}
                  </p>
                </div>
              </div>
            </div>

            {/* CONFIRMATION */}
            {order.status === "arrived" && (
              <div className="border-t border-[#E8E2D5] bg-[#E4C89A]/20 p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        notReceived
                          ? "bg-[#EAE1D0] text-[#6B625E]"
                          : "bg-[#E4C89A]/60 text-[#694713]"
                      }`}
                    >
                      {notReceived ? (
                        <Clock3 size={19} />
                      ) : (
                        <CheckCircle2 size={19} />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#5A121D]">
                        {notReceived ? t.confirmCancel : t.confirmTitle}
                      </p>
                      <p className="text-[11px] text-[#2a2a2a] mt-1 leading-relaxed">
                        {notReceived ? t.notReceivedInfo : t.confirmInfo}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmOpen(true)}
                      className="px-5 py-2.5 rounded-xl bg-[#5A121D] text-[#FFFBEF] text-xs font-medium hover:bg-[#3d0b13] transition cursor-pointer whitespace-nowrap"
                    >
                      {t.confirmAction}
                    </button>
                    <button
                      type="button"
                      onClick={handleNotReceived}
                      className={`px-5 py-2.5 rounded-xl border text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                        notReceived
                          ? "bg-[#E4C89A]/30 border-[#E4C89A] text-[#694713]"
                          : "bg-[#FFFBEF] border-[#D8B4B4] text-[#5A121D] hover:bg-[#F5EFE0]"
                      }`}
                    >
                      {t.confirmCancel}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {order.status === "delivered" && order.confirmed_at && (
              <div className="border-t border-[#E8E2D5] bg-[#B4D8C2]/20 p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#B4D8C2]/50 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 size={19} className="text-[#1F5434]" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#1F5434]">
                      {t.statusDelivered}
                    </p>
                    <p className="text-[11px] text-[#2a2a2a] mt-1">
                      {t.confirmedOn} {formatDateTime(order.confirmed_at)}
                      {order.confirmed_by_name
                        ? ` · ${t.confirmedBy}: ${order.confirmed_by_name}`
                        : ""}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* ORDER DETAILS */}
            <div className="border-t border-[#E8E2D5] p-5 sm:p-6">
              <div className="mb-5">
                <h5 className="font-cormorant-garamond text-2xl font-semibold text-[#5A121D]">
                  {t.detailTitle}
                </h5>
                <p className="text-[11px] text-[#2a2a2a] mt-1">
                  {t.detailSubtitle}
                </p>
              </div>

              <div className="space-y-4">
                {order.items.map((item) => {
                  const cust = item.customization;

                  return (
                    <div
                      key={item.id}
                      className="bg-[#FFFBEF]/70 border border-[#E8E2D5] rounded-xl p-4"
                    >
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="w-full sm:w-20 h-20 rounded-xl overflow-hidden bg-[#EAE1D0] flex-shrink-0 flex items-center justify-center">
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.product_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package size={22} className="text-[#5A121D]/60" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                            <div>
                              <h6 className="font-cormorant-garamond text-xl font-semibold text-[#5A121D]">
                                {item.product_name}
                              </h6>
                              <p className="text-[11px] text-[#2a2a2a] mt-1">
                                {item.quantity} {t.bouquetUnit} ·{" "}
                                {formatPrice(item.unit_price)}
                              </p>
                            </div>
                            <p className="text-sm font-semibold text-[#5A121D]">
                              {formatPrice(item.subtotal)}
                            </p>
                          </div>

                          {cust && (
                            <div className="flex flex-wrap gap-1.5 mt-3">
                              {cust.size_name && (
                                <span className="px-2 py-0.5 bg-[#D8B4B4]/30 rounded-full text-[9px] text-[#5A121D]">
                                  {cust.size_name}
                                  {cust.size_quantity
                                    ? ` · ${cust.size_quantity} ${t.bouquetUnit === "buket" ? "tangkai" : "stems"}`
                                    : ""}
                                </span>
                              )}
                              {cust.flower_name && (
                                <span className="px-2 py-0.5 bg-[#D8B4B4]/30 rounded-full text-[9px] text-[#5A121D]">
                                  {cust.flower_name}
                                </span>
                              )}
                              {cust.color_name && (
                                <span className="px-2 py-0.5 bg-[#D8B4B4]/30 rounded-full text-[9px] text-[#5A121D]">
                                  {cust.color_name}
                                </span>
                              )}
                              <span className="px-2 py-0.5 bg-[#EAE1D0] rounded-full text-[9px] text-[#6B625E]">
                                {cust.card_enabled ? t.cardYes : t.cardNo}
                              </span>
                            </div>
                          )}

                          {order.status === "delivered" && item.product_id && (
                            <div className="mt-3 pt-3 border-t border-[#E8E2D5]">
                              {item.reviewed ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSubmittedReviewTarget({
                                      orderCode: order.order_code,
                                      orderId: order.id,
                                      orderItemId: item.id,
                                      productId: item.product_id ?? undefined,
                                      productName: item.product_name,
                                      image: item.image_url,
                                    })
                                  }
                                  aria-label={t.reviewDone}
                                  title={t.reviewDone}
                                  className="
                                    inline-flex
                                    items-center
                                    gap-1.5
                                    px-4
                                    py-2
                                    rounded-xl
                                    bg-[#D8B4B4]
                                    text-[#5A121D]
                                    text-[11px]
                                    font-medium
                                    hover:bg-[#CDA6A6]
                                    transition
                                    cursor-pointer
                                  "
                                >
                                  <Star size={13} />
                                  {t.reviewDone}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReviewTarget({
                                      orderCode: order.order_code,
                                      orderItemId: item.id,
                                      productId: item.product_id as string,
                                      productName: item.product_name,
                                      image: item.image_url,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D8B4B4] text-[#5A121D] text-[11px] font-medium hover:bg-[#CDA6A6] transition cursor-pointer"
                                >
                                  <Star size={13} />
                                  {t.reviewBtn}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 pt-5 border-t border-[#E8E2D5] max-w-md ml-auto space-y-2">
                <div className="flex justify-between gap-4 text-xs text-[#2a2a2a]">
                  <span>{t.subtotalLabel}</span>
                  <span>{formatPrice(order.subtotal)}</span>
                </div>
                {order.wrapping_total > 0 && (
                  <div className="flex justify-between gap-4 text-xs text-[#2a2a2a]">
                    <span>{t.wrappingLabel}</span>
                    <span>{formatPrice(order.wrapping_total)}</span>
                  </div>
                )}
                <div className="flex justify-between gap-4 text-xs text-[#2a2a2a]">
                  <span>{t.cardLabel}</span>
                  <span>{formatPrice(order.card_total)}</span>
                </div>
                <div className="flex justify-between gap-4 text-xs text-[#2a2a2a]">
                  <span>
                    {t.shippingLabel}
                    {(order.shipping_service_label ||
                      order.shipping_eta_label) && (
                      <span className="block text-[9px] text-[#2a2a2a]/60">
                        {[order.shipping_service_label, order.shipping_eta_label]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </span>
                  <span>{formatPrice(order.shipping_cost)}</span>
                </div>
                {order.admin_fee > 0 && (
                  <div className="flex justify-between gap-4 text-xs text-[#2a2a2a]">
                    <span>{t.adminFeeLabel}</span>
                    <span>{formatPrice(order.admin_fee)}</span>
                  </div>
                )}
                {order.tax > 0 && (
                  <div className="flex justify-between gap-4 text-xs text-[#2a2a2a]">
                    <span>{t.taxLabel}</span>
                    <span>{formatPrice(order.tax)}</span>
                  </div>
                )}
                {order.discount > 0 && (
                  <div className="flex justify-between gap-4 text-xs text-[#2a2a2a]">
                    <span>{t.discountLabel}</span>
                    <span className="text-[#7A1D1D]">
                      -{formatPrice(order.discount)}
                    </span>
                  </div>
                )}
                <div className="border-t border-[#E8E2D5] pt-3 mt-3 flex justify-between gap-4">
                  <span className="text-sm font-semibold text-[#5A121D]">
                    {t.totalPaidLabel}
                  </span>
                  <span className="text-base font-semibold text-[#5A121D]">
                    {formatPrice(order.total)}
                  </span>
                </div>
              </div>
            </div>

            {/* SHIPPING INFO */}
            <div className="border-t border-[#E8E2D5] bg-[#D8B4B4]/10 p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#D8B4B4]/40 flex items-center justify-center flex-shrink-0">
                    <Clock3 size={19} className="text-[#5A121D]" />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]">
                      {t.shippingInfoLabel}
                    </p>
                    <p className="text-xs font-medium text-[#5A121D] mt-1">
                      {STATUS_ESTIMATED[order.status] || t.estFallback}
                    </p>
                  </div>
                </div>

                <div className="sm:text-right">
                  <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]">
                    {t.trackingNumberLabel}
                  </p>
                  <p className="text-xs font-semibold text-[#5A121D] mt-1">
                    {order.tracking_number || t.trackingEmpty}
                  </p>
                </div>
              </div>

              {(order.shipping_service_label ||
                order.shipping_eta_label ||
                order.shipping_distance_meters != null ||
                order.shipping_weight_grams != null ||
                order.shipping_zone_label) && (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 border-t border-[#E8E2D5] pt-4">
                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">{t.serviceLabel}</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-0.5">
                      {order.shipping_service_label ||
                        order.shipping_method ||
                        "-"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">{t.etaLabel}</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-0.5">
                      {order.shipping_eta_label || "-"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">
                      {t.distanceLabel}
                    </p>
                    <p className="text-xs font-medium text-[#5A121D] mt-0.5">
                      {formatDistance(order.shipping_distance_meters)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] text-[#2a2a2a]">{t.weightLabel}</p>
                    <p className="text-xs font-medium text-[#5A121D] mt-0.5">
                      {formatWeight(order.shipping_weight_grams)}
                    </p>
                  </div>

                  {order.shipping_zone_label && (
                    <div>
                      <p className="text-[10px] text-[#2a2a2a]">{t.zoneLabel}</p>
                      <p className="text-xs font-medium text-[#5A121D] mt-0.5">
                        {order.shipping_zone_label}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* TRACKING */}
            <div className="border-t border-[#E8E2D5] p-5 sm:p-7">
              <div className="mb-6">
                <h5 className="font-cormorant-garamond text-2xl font-semibold text-[#5A121D]">
                  {t.trackingTitle}
                </h5>
                <p className="text-[11px] text-[#2a2a2a] mt-1">
                  {t.trackingSubtitle}
                </p>
              </div>

              <div className="relative">
                {steps.map((step, index) => {
                  const Icon = step.icon;
                  const status = getStepStatus(step.key);

                  return (
                    <div key={step.key} className="relative flex gap-4 pb-7 last:pb-0">
                      {index < steps.length - 1 && (
                        <div
                          className={`absolute left-[19px] top-10 w-[2px] h-[calc(100%-20px)] ${
                            status === "done" ? "bg-[#5A121D]" : "bg-[#E8E2D5]"
                          }`}
                        />
                      )}

                      <div
                        className={`relative z-10 w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          status === "done"
                            ? "bg-[#5A121D] text-[#FFFBEF]"
                            : status === "active"
                              ? "bg-[#D8B4B4] text-[#5A121D]"
                              : "bg-[#EAE1D0] text-[#2a2a2a]"
                        }`}
                      >
                        <Icon size={19} />
                      </div>

                      <div className="pt-0.5">
                        <p
                          className={`text-sm font-medium ${
                            status === "waiting" ? "text-[#2a2a2a]" : "text-[#5A121D]"
                          }`}
                        >
                          {step.title}
                        </p>
                        <p className="text-[11px] text-[#2a2a2a] mt-1 leading-relaxed">
                          {step.description}
                        </p>

                        {status === "active" && (
                          <span className="inline-block mt-2 bg-[#D8B4B4]/40 text-[#5A121D] text-[9px] px-2.5 py-1 rounded-full tracking-wider">
                            {t.currentStatusBadge}
                          </span>
                        )}
                        {status === "done" && (
                          <span className="inline-block mt-2 bg-[#B4D8C2]/60 text-[#1F5434] text-[9px] px-2.5 py-1 rounded-full tracking-wider">
                            {t.completedBadge}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RECIPIENT INFORMATION */}
            <div className="border-t border-[#E8E2D5] p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#EAE1D0] flex items-center justify-center flex-shrink-0">
                  <MapPin size={19} className="text-[#5A121D]" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="mb-5">
                    <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]">
                      {t.recipientInfoLabel}
                    </p>
                    <p className="text-sm font-medium text-[#5A121D] mt-1">
                      {t.recipientSubtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                    <div>
                      <p className="text-[10px] text-[#2a2a2a]">{t.fullNameLabel}</p>
                      <p className="text-xs font-medium text-[#5A121D] mt-1">
                        {order.full_name || "-"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] text-[#2a2a2a]">{t.phoneLabel}</p>
                      <p className="text-xs font-medium text-[#5A121D] mt-1">
                        {order.phone || "-"}
                      </p>
                    </div>

                    <div className="sm:col-span-2">
                      <p className="text-[10px] text-[#2a2a2a]">{t.addressLabel}</p>
                      <p className="text-xs font-medium text-[#5A121D] mt-1 leading-relaxed">
                        {order.address || "-"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] text-[#2a2a2a]">{t.cityLabel}</p>
                      <p className="text-xs font-medium text-[#5A121D] mt-1">
                        {order.city || "-"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] text-[#2a2a2a]">{t.postalCodeLabel}</p>
                      <p className="text-xs font-medium text-[#5A121D] mt-1">
                        {order.postal_code || "-"}
                      </p>
                    </div>

                    {order.notes && (
                      <div className="sm:col-span-2">
                        <p className="text-[10px] text-[#2a2a2a]">
                          {t.notesLabel}
                        </p>
                        <p className="text-xs font-medium text-[#5A121D] mt-1 leading-relaxed">
                          {order.notes}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          orderId && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-[#F5EFE0]/60 border border-[#E8E2D5]/40 rounded-2xl p-10 text-center"
            >
              <Package size={35} className="mx-auto text-[#2a2a2a]/50 mb-3" />
              <p className="text-sm font-medium text-[#5A121D]">{t.notFoundTitle}</p>
              <p className="text-[11px] text-[#2a2a2a] mt-1">{t.notFoundSubtitle}</p>
            </motion.div>
          )
        )}
      </motion.main>

      {/* CONFIRM RECEIPT DIALOG */}
      <AnimatePresence>
        {confirmOpen && order && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#5A121D]/30 backdrop-blur-[3px] flex items-center justify-center p-4"
            onClick={() => !confirming && setConfirmOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 15 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[440px] bg-[#FFFBEF] rounded-2xl border border-[#E8E2D5] shadow-xl p-6 sm:p-7 text-center"
            >
              <div className="w-12 h-12 rounded-full bg-[#B4D8C2]/50 text-[#1F5434] flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={22} />
              </div>

              <h3 className="font-cormorant-garamond text-2xl font-semibold text-[#5A121D] mb-2">
                {t.confirmTitle}
              </h3>

              <p className="text-xs text-[#2a2a2a] leading-relaxed mb-6">
                {t.confirmBody}
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleNotReceived}
                  disabled={confirming}
                  className="flex-1 py-2.5 border border-[#E8E2D5] rounded-xl text-xs font-medium text-[#5A121D] hover:bg-[#F5EFE0] transition cursor-pointer disabled:opacity-50"
                >
                  {t.confirmCancel}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReceipt}
                  disabled={confirming}
                  className="flex-1 py-2.5 rounded-xl text-xs font-medium text-white bg-[#5A121D] hover:bg-[#400c14] transition cursor-pointer disabled:opacity-60"
                >
                  {confirming ? t.confirming : t.confirmAction}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CONTACT SELLER DIALOG */}
      <AnimatePresence>
        {contactOpen && order && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#5A121D]/30 backdrop-blur-[3px] flex items-center justify-center p-4"
            onClick={handleCloseContact}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 15 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[460px] max-h-[90vh] overflow-y-auto bg-[#FFFBEF] rounded-2xl border border-[#E8E2D5] shadow-xl p-6 sm:p-7"
            >
              <div className="flex items-start justify-between mb-5">
                <div>
                  <h3 className="font-cormorant-garamond text-2xl font-semibold text-[#5A121D]">
                    {t.contactTitle}
                  </h3>
                  <p className="text-[11px] text-[#6B625E] mt-1 leading-relaxed">
                    {t.contactSub}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseContact}
                  aria-label={t.contactClose}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#7A635A] hover:bg-[#F5EFE0] hover:text-[#5A121D] transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3">
                <a
                  href={`https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    t.waMessage(order.order_code)
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 p-4 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/50 hover:bg-[#F5EFE0] hover:border-[#1F5434]/30 transition"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#B4D8C2]/60 text-[#1F5434] flex items-center justify-center flex-shrink-0">
                    <MessageCircle size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#5A121D]">
                      {t.whatsappLabel}
                    </p>
                    <p className="text-[11px] text-[#6B625E] mt-0.5">
                      {t.whatsappValue}
                    </p>
                  </div>
                </a>

                <a
                  href={`mailto:${STORE_EMAIL}?subject=${encodeURIComponent(
                    t.emailSubject(order.order_code)
                  )}&body=${encodeURIComponent(
                    t.emailBody(order.order_code)
                  )}`}
                  className="flex items-center gap-4 p-4 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/50 hover:bg-[#F5EFE0] hover:border-[#1F5434]/30 transition"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#D8B4B4]/50 text-[#5A121D] flex items-center justify-center flex-shrink-0">
                    <Mail size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#5A121D]">
                      {t.contactEmailLabel}
                    </p>
                    <p className="text-[11px] text-[#6B625E] mt-0.5 break-all">
                      {t.contactEmailValue}
                    </p>
                  </div>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setMessageError("");
                    setMessageOpen((open) => !open);
                  }}
                  className="w-full flex items-center gap-4 p-4 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/50 hover:bg-[#F5EFE0] hover:border-[#1F5434]/30 transition cursor-pointer text-left"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#D8B4B4]/50 text-[#5A121D] flex items-center justify-center flex-shrink-0">
                    <Send size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#5A121D]">
                      {t.sendMessageLabel}
                    </p>
                    <p className="text-[10px] text-[#6B625E] mt-0.5 leading-relaxed">
                      {t.sendMessageHint}
                    </p>
                  </div>
                </button>
              </div>

              {messageOpen && (
                <form
                  onSubmit={handleSendMessage}
                  className="mt-5 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/40 p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="contact-seller-name"
                        className="block font-poppins text-[10px] font-medium text-[#5A121D] mb-1.5"
                      >
                        {t.messageNameLabel}
                      </label>
                      <input
                        id="contact-seller-name"
                        value={messageName}
                        onChange={(e) => setMessageName(e.target.value)}
                        autoComplete="name"
                        className="w-full px-3 py-2 rounded-lg border border-[#D8B4B4] bg-[#FFFBEF] text-xs text-[#5A121D] outline-none focus:border-[#5A121D] transition"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-seller-email"
                        className="block font-poppins text-[10px] font-medium text-[#5A121D] mb-1.5"
                      >
                        {t.messageEmailLabel}
                      </label>
                      <input
                        id="contact-seller-email"
                        type="email"
                        value={messageEmail}
                        onChange={(e) => setMessageEmail(e.target.value)}
                        autoComplete="email"
                        className="w-full px-3 py-2 rounded-lg border border-[#D8B4B4] bg-[#FFFBEF] text-xs text-[#5A121D] outline-none focus:border-[#5A121D] transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-seller-message"
                      className="block font-poppins text-[10px] font-medium text-[#5A121D] mb-1.5"
                    >
                      {t.messageTextLabel}
                    </label>
                    <textarea
                      id="contact-seller-message"
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      rows={4}
                      maxLength={5000}
                      className="w-full resize-none px-3 py-2 rounded-lg border border-[#D8B4B4] bg-[#FFFBEF] text-xs text-[#5A121D] outline-none focus:border-[#5A121D] transition"
                    />
                  </div>

                  {messageError && (
                    <p className="font-poppins text-[10px] text-[#9A3939]">
                      {messageError}
                    </p>
                  )}

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setMessageOpen(false)}
                      className="px-4 py-2 rounded-xl border border-[#D8B4B4] text-xs font-medium text-[#5A121D] hover:bg-[#F5EFE0] transition cursor-pointer"
                    >
                      {t.messageCancel}
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={messageSending}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5A121D] text-[#FFFBEF] text-xs font-medium hover:bg-[#3d0b13] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Send size={13} />
                      {messageSending ? t.messageSending : t.messageSubmit}
                    </motion.button>
                  </div>
                </form>
              )}

              <button
                type="button"
                onClick={handleCloseContact}
                className="mt-6 w-full py-2.5 rounded-xl border border-[#D8B4B4] text-xs font-medium text-[#5A121D] hover:bg-[#F5EFE0] transition cursor-pointer"
              >
                {t.contactClose}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ReviewDialog
        target={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onSubmitted={loadOrder}
      />

      <SubmittedReviewDialog
        target={submittedReviewTarget}
        onClose={() => setSubmittedReviewTarget(null)}
        onUpdated={loadOrder}
      />
    </>
  );
}

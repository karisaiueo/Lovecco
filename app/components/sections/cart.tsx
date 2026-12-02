"use client";

import React, { useEffect, useState } from "react";

import { motion, AnimatePresence } from "framer-motion";

import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from "lucide-react";

import { useRouter } from "next/navigation";

import Swal from "sweetalert2";

import { useLang } from "../../lib/lang";

interface Product {
  id: number;
  name: string;
  price: string;
  priceValue: number;
  description: string;
  image: string;
}

interface CartItem {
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

const PRODUCT_IMAGES = [
  "https://i.pinimg.com/736x/4b/ae/27/4bae27ceae3d189d6dc78b00647d99c3.jpg",
  "https://i.pinimg.com/736x/59/33/96/593396a0a36e7370d6b4b74f3001ef76.jpg",
  "https://i.pinimg.com/736x/b2/61/94/b26194bb5ca2b005a49f3fe2c150e0f1.jpg",
  "https://i.pinimg.com/736x/c7/26/40/c72640b4c7fc07895b392c98755a1164.jpg",
];

const PRODUCTS: Product[] = [
  {
    id: 1,
    name: "Red Roses",
    price: "Rp 120.000",
    priceValue: 120000,
    description: "3 Red Roses + Paper Bucket",
    image: PRODUCT_IMAGES[0],
  },
  {
    id: 2,
    name: "Pink Lily",
    price: "Rp 135.000",
    priceValue: 135000,
    description: "Soft Pink Lily Bouquet",
    image: PRODUCT_IMAGES[1],
  },
  {
    id: 3,
    name: "Soft Romance",
    price: "Rp 150.000",
    priceValue: 150000,
    description: "Blush Peonies & Eucalyptus",
    image: PRODUCT_IMAGES[2],
  },
  {
    id: 4,
    name: "Blushing Bloom",
    price: "Rp 125.000",
    priceValue: 125000,
    description: "Pastel Roses + Greenery",
    image: PRODUCT_IMAGES[3],
  },
  {
    id: 5,
    name: "Garden Love",
    price: "Rp 115.000",
    priceValue: 115000,
    description: "Wildflower Garden Mix",
    image: PRODUCT_IMAGES[0],
  },
  {
    id: 6,
    name: "Sweet Peony",
    price: "Rp 180.000",
    priceValue: 180000,
    description: "Peony Singles + Handwritten Card",
    image: PRODUCT_IMAGES[1],
  },
  {
    id: 7,
    name: "Morning Bloom",
    price: "Rp 110.000",
    priceValue: 110000,
    description: "Fresh Daisies + Gift Card",
    image: PRODUCT_IMAGES[2],
  },
];

export default function Cart() {
  const router = useRouter();
  const { lang } = useLang();
  const dict = {
    id: {
      basketTitle: "Keranjang Anda",
      basketSub: "Pesanan yang sudah kamu pilih dan isi detailnya.",
      emptyTitle: "Keranjang Anda masih kosong",
      emptySub: "Pilih bunga dari Collection untuk mulai membuat pesanan.",
      browseCollection: "Lihat Koleksi",
      itemsTitle: "Item Anda",
      itemsSub: "Detail custom yang kamu pilih ikut tersimpan di pesanan.",
      removeItem: "Hapus item",
      removeConfirmTitle: "Hapus item dari keranjang?",
      removeConfirmText:
        "Item yang dihapus tidak akan tersimpan di pesananmu. Kamu bisa menambahkannya lagi kapan saja.",
      removeConfirmYes: "Ya, hapus",
      removeConfirmNo: "Batal",
      removeSuccess: "Item dihapus dari keranjang.",
      sizeLabel: "Ukuran",
      stalks: "tangkai",
      colorLabel: "Warna",
      cardLabel: "Kartu",
      noCard: "Tanpa Kartu",
      wrapLabel: "Pembungkus",
      wrapValue: "Termasuk",
      cardMessageLabel: "Pesan Kartu",
      notesLabel: "Catatan",
      decreaseQuantity: "Kurangi jumlah buket",
      increaseQuantity: "Tambah jumlah buket",
      quantityLabel: "Jumlah Buket",
      orderTitle: "Pesanan Anda",
      orderSub: "Ringkasan keranjang.",
      qty: "Jml",
      subtotal: "Subtotal",
      deliveryNote: "Delivery dan payment akan diisi saat kamu masuk ke Checkout.",
      checkout: "Checkout",
    },
    en: {
      basketTitle: "Your Basket",
      basketSub: "Your selected orders and their details.",
      emptyTitle: "Your basket is currently empty",
      emptySub: "Pick flowers from the Collection to start your order.",
      browseCollection: "Browse Collection",
      itemsTitle: "Your Items",
      itemsSub: "Your selected custom details are saved in the order.",
      removeItem: "Remove item",
      removeConfirmTitle: "Remove this item from the basket?",
      removeConfirmText:
        "Removed items will not be saved in your order. You can add them again anytime.",
      removeConfirmYes: "Yes, remove",
      removeConfirmNo: "Cancel",
      removeSuccess: "Item removed from the basket.",
      sizeLabel: "Size",
      stalks: "stalks",
      colorLabel: "Color",
      cardLabel: "Card",
      noCard: "No Card",
      wrapLabel: "Wrap",
      wrapValue: "Included",
      cardMessageLabel: "Card Message",
      notesLabel: "Notes",
      decreaseQuantity: "Decrease bouquet quantity",
      increaseQuantity: "Increase bouquet quantity",
      quantityLabel: "Bouquet Quantity",
      orderTitle: "Your Order",
      orderSub: "Cart summary.",
      qty: "Qty",
      subtotal: "Subtotal",
      deliveryNote: "Delivery and payment will be filled in when you reach Checkout.",
      checkout: "Checkout",
    },
  };
  const t = dict[lang];
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [mounted, setMounted] = useState(false);

  /* ======================================================
     LOAD CART
  ====================================================== */
  useEffect(() => {
    const savedCart = localStorage.getItem("lovecco-cart");

    const load = async () => {
      let valid: CartItem[] = [];

      if (savedCart) {
        try {
          const parsed = JSON.parse(savedCart);

          valid = Array.isArray(parsed)
            ? parsed
                .filter(
                  (item): item is CartItem =>
                    item &&
                    typeof item.cartId === "string" &&
                    typeof item.price === "number" &&
                    typeof item.readyForm === "object" &&
                    item.readyForm !== null,
                )
                .map((item) => {
                  const product = PRODUCTS.find(
                    (p) => String(p.id) === String(item.id),
                  );

                  return {
                    ...item,
                    image: item.image || product?.image || "",
                  };
                })
            : [];
        } catch {
          valid = [];
        }
      }

      setCartItems(valid);
      setMounted(true);

      if (valid.length === 0) return;

      try {
        const res = await fetch("/api/products", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        const products = Array.isArray(json?.data) ? json.data : [];
        const shortById = new Map<string, string>();

        for (const p of products) {
          const id = String(p?.id ?? "");
          const shortDesc = String(p?.short_description ?? "").trim();
          if (id && shortDesc) shortById.set(id, shortDesc);
        }

        if (shortById.size === 0) return;

        setCartItems((current) =>
          current.map((item) => {
            const shortDesc = shortById.get(String(item.id));
            return shortDesc ? { ...item, category: shortDesc } : item;
          }),
        );
      } catch {
        // Keep local cart as-is if refresh fails.
      }
    };

    void load();
  }, []);

  /* ======================================================
     SAVE CART
  ====================================================== */
  useEffect(() => {
    if (!mounted) return;

    localStorage.setItem("lovecco-cart", JSON.stringify(cartItems));
  }, [cartItems, mounted]);

  const formatIDR = (value: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(value);

  const goBackToCollection = () => {
    router.push("/?tab=collection");
  };

  const goCheckout = () => {
    router.push("/?tab=checkout");
  };

  const itemTotal = (item: CartItem) =>
    Number(item.price) * Number(item.quantity) + (Number(item.addOnPrice) || 0);

  const subtotal = cartItems.reduce(
    (total, item) => total + itemTotal(item),
    0,
  );

  /* ======================================================
     REMOVE ITEM (konfirmasi dulu sebelum dihapus)
  ====================================================== */
  const requestRemoveItem = async (item: CartItem) => {
    const result = await Swal.fire({
      title: t.removeConfirmTitle,
      text: `“${item.name}” — ${t.removeConfirmText}`,
      icon: "warning",
      iconColor: "#B4763A",
      showCancelButton: true,
      confirmButtonText: t.removeConfirmYes,
      cancelButtonText: t.removeConfirmNo,
      reverseButtons: true,
      focusCancel: true,
      customClass: {
        popup: "lovecco-swal-popup",
        title: "lovecco-swal-title",
        htmlContainer: "lovecco-swal-text",
        confirmButton: "lovecco-swal-confirm",
        cancelButton: "lovecco-swal-cancel",
      },
    });

    if (!result.isConfirmed) return;

    setCartItems((prev) =>
      prev.filter((entry) => entry.cartId !== item.cartId),
    );

    await Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      iconColor: "#5A121D",
      title: t.removeSuccess,
      showConfirmButton: false,
      timer: 1800,
      timerProgressBar: true,
      customClass: {
        popup: "lovecco-swal-toast",
        title: "lovecco-swal-toast-title",
        timerProgressBar: "lovecco-swal-toast-progress",
      },
    });
  };

  /* ======================================================
     UPDATE QUANTITY
  ====================================================== */
  const updateQuantity = (cartId: string, delta: number) => {
    const target = cartItems.find((item) => item.cartId === cartId);

    if (!target) return;

    const nextQuantity = target.quantity + delta;

    // Mengurangi sampai 0 berarti menghapus item, jadi tetap minta konfirmasi.
    if (nextQuantity < 1) {
      void requestRemoveItem(target);
      return;
    }

    setCartItems((prev) =>
      prev.map((item) =>
        item.cartId === cartId
          ? {
              ...item,
              quantity: nextQuantity,
            }
          : item,
      ),
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="w-full text-[#2a2a2a] font-poppins"
    >
      <div className="mb-6">
        <h2 className="font-cormorant-garamond text-3xl sm:text-4xl font-normal text-[#5A121D]">
          {t.basketTitle}
        </h2>

        <p className="font-poppins text-xs text-[#2a2a2a] mt-1">
          {t.basketSub}
        </p>
      </div>

      {cartItems.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16 bg-[#F5EFE0]/40 rounded-2xl border border-[#E8E2D5] shadow-sm"
        >
          <ShoppingBag
            size={40}
            className="mx-auto text-[#2a2a2a]/40 mb-3"
          />

          <h2 className="font-cormorant-garamond text-2xl text-[#5A121D] mb-2 font-normal">
            {t.emptyTitle}
          </h2>

          <p className="font-poppins text-xs text-[#2a2a2a] mb-5">
            {t.emptySub}
          </p>

          <button
            type="button"
            onClick={goBackToCollection}
            className="inline-flex items-center justify-center gap-2 rounded-full font-poppins font-semibold uppercase tracking-wider transition cursor-pointer text-xs px-6 py-3 bg-[#5A121D] text-white hover:bg-[#3d0b13] shadow-sm"
          >
            {t.browseCollection}
            <ArrowRight size={14} />
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* LEFT : ITEMS */}
          <div className="lg:col-span-8">
            <div className="bg-[#FFFBEF] border border-[#E8E2D5] rounded-2xl overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-[#E8E2D5]">
                <h2 className="font-cormorant-garamond text-2xl text-[#5A121D]">
                  {t.itemsTitle}
                </h2>

                <p className="font-poppins text-[10px] text-[#2a2a2a] mt-0.5">
                  {t.itemsSub}
                </p>
              </div>

              <div className="divide-y divide-[#E8E2D5]/60">
                <AnimatePresence mode="popLayout">
                  {cartItems.map((item) => (
                    <motion.div
                      key={item.cartId}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      className="p-5 sm:p-6"
                    >
                      <div className="flex flex-col sm:flex-row gap-4">
                        {/* PRODUCT IMAGE */}
                        <div className="w-24 h-24 rounded-xl overflow-hidden border border-[#E8E2D5] bg-[#F5EFE0] shrink-0">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ShoppingBag
                                size={28}
                                className="text-[#5A121D]/20"
                              />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h3 className="font-cormorant-garamond text-2xl text-[#5A121D] leading-tight">
                                {item.name}
                              </h3>

                              <p className="font-poppins text-[10px] text-[#2a2a2a] mt-1">
                                {item.category}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                void requestRemoveItem(item)
                              }
                              className="text-[#2a2a2a]/60 hover:text-[#7A1D1D] transition cursor-pointer"
                              aria-label={t.removeItem}
                              title={t.removeItem}
                            >
                              <X size={17} />
                            </button>
                          </div>

                          {/* PRODUCT OPTIONS */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                            <div className="bg-[#F5EFE0]/60 rounded-xl p-3">
                              <p className="font-poppins text-[9px] uppercase tracking-wider text-[#2a2a2a] mb-1">{t.sizeLabel}</p>
                              <p className="font-poppins text-[10px] text-[#5A121D]">{item.readyForm?.size || "-"}</p>
                            </div>
                            <div className="bg-[#F5EFE0]/60 rounded-xl p-3">
                              <p className="font-poppins text-[9px] uppercase tracking-wider text-[#2a2a2a] mb-1">{t.colorLabel}</p>
                              <p className="font-poppins text-[10px] text-[#5A121D]">{item.readyForm?.color || "-"}</p>
                            </div>
                            <div className="bg-[#F5EFE0]/60 rounded-xl p-3">
                              <p className="font-poppins text-[9px] uppercase tracking-wider text-[#2a2a2a] mb-1">{t.cardLabel}</p>
                              <p className="font-poppins text-[10px] text-[#5A121D]">{item.readyForm?.card || t.noCard}</p>
                            </div>
                          </div>

                          <div className="bg-[#F5EFE0]/60 rounded-xl p-3 mt-3">
                            <p className="font-poppins text-[9px] uppercase tracking-wider text-[#2a2a2a] mb-1">{t.wrapLabel}</p>
                            <p className="font-poppins text-[10px] text-[#5A121D] leading-relaxed">{item.readyForm?.wrapping || t.wrapValue}</p>
                          </div>

                          {/* CARD MESSAGE */}
                          {item.cardMessage && (
                            <div className="bg-[#F5EFE0]/60 rounded-xl p-3 mt-3">
                              <p className="font-poppins text-[9px] uppercase tracking-wider text-[#2a2a2a] mb-1">
                                {t.cardMessageLabel}
                              </p>

                              <p className="font-poppins text-[10px] text-[#5A121D] leading-relaxed whitespace-pre-line break-words">
                                {item.cardMessage}
                              </p>
                            </div>
                          )}

                          {/* NOTES */}
                          {item.notes && (
                            <div className="bg-[#F5EFE0]/60 rounded-xl p-3 mt-3">
                              <p className="font-poppins text-[9px] uppercase tracking-wider text-[#2a2a2a] mb-1">
                                {t.notesLabel}
                              </p>

                              <p className="font-poppins text-[10px] text-[#5A121D] leading-relaxed whitespace-pre-line break-words">
                                {item.notes}
                              </p>
                            </div>
                          )}

                          {/* QUANTITY + TOTAL */}
                          <div className="flex flex-wrap items-end justify-between gap-4 mt-4">
                            <div>
                              <p className="font-poppins text-[9px] uppercase tracking-wider text-[#2a2a2a] mb-1">
                                {t.quantityLabel}
                              </p>

                              <div className="flex items-center border border-[#5A121D]/30 rounded-xl bg-[#FFFBEF] overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(
                                      item.cartId,
                                      -1,
                                    )
                                  }
                                  className="p-2 hover:bg-[#5A121D]/10 text-[#5A121D] transition cursor-pointer"
                                  aria-label={t.decreaseQuantity}
                                >
                                  <Minus size={12} />
                                </button>

                                <span className="px-4 text-xs font-semibold text-[#5A121D]">
                                  {item.quantity}
                                </span>

                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(
                                      item.cartId,
                                      1,
                                    )
                                  }
                                  className="p-2 hover:bg-[#5A121D]/10 text-[#5A121D] transition cursor-pointer"
                                  aria-label={t.increaseQuantity}
                                >
                                  <Plus size={12} />
                                </button>
                              </div>
                            </div>

                            <p className="font-poppins text-sm font-semibold text-[#5A121D]">
                              {formatIDR(itemTotal(item))}
                            </p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* RIGHT : ORDER SUMMARY */}
          <div className="lg:col-span-4">
            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 sm:p-6 lg:sticky lg:top-24">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-full bg-[#5A121D]/10 flex items-center justify-center text-[#5A121D]">
                  <ShoppingBag size={17} />
                </div>

                <div>
                  <h2 className="font-cormorant-garamond text-2xl text-[#5A121D]">
                    {t.orderTitle}
                  </h2>

                  <p className="font-poppins text-[10px] text-[#2a2a2a]">
                    {t.orderSub}
                  </p>
                </div>
              </div>

              <div className="space-y-3 mb-5">
                {cartItems.map((item) => (
                  <div
                    key={item.cartId}
                    className="flex items-center gap-3"
                  >
                    <div className="w-12 h-12 rounded-lg bg-[#FFFBEF] border border-[#E8E2D5] overflow-hidden shrink-0">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-cormorant-garamond text-lg text-[#5A121D] truncate">
                        {item.name}
                      </p>

                      <p className="font-poppins text-[9px] text-[#2a2a2a]">
                        {t.qty} {item.quantity}
                      </p>
                    </div>

                    <span className="font-poppins text-[11px] font-semibold text-[#5A121D]">
                      {formatIDR(itemTotal(item))}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#E8E2D5] pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-poppins text-xs text-[#2a2a2a]">
                    {t.subtotal}
                  </span>

                  <span className="font-poppins text-base font-semibold text-[#5A121D]">
                    {formatIDR(subtotal)}
                  </span>
                </div>

                <p className="font-poppins text-[9px] text-[#2a2a2a]/70 mt-2 leading-relaxed">
                  {t.deliveryNote}
                </p>
              </div>

              <button
                type="button"
                onClick={goCheckout}
                className="w-full mt-5 inline-flex items-center justify-center gap-2 rounded-full font-poppins font-semibold uppercase tracking-wider transition cursor-pointer text-xs px-6 py-3 bg-[#5A121D] text-white hover:bg-[#3d0b13] shadow-sm"
              >
                Checkout {t.checkout}
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
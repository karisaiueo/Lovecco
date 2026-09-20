"use client";

import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useRouter, useParams } from "next/navigation";

import { motion } from "framer-motion";

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Star,
} from "lucide-react";

import Button from "../../components/ui/Button";
import { useLang } from "../../lib/lang";

import {
  DEFAULT_READY_FORM,
  getReadyFormConfig,
} from "../../lib/ready-form";

import type { ReadyFormConfig } from "../../lib/ready-form";

// =========================================================
// TYPES
// =========================================================

interface ProductSize {
  id?: string | number;
  name: string;
  quantity: number;
  price: number;
  sort_order?: number;
}

interface Product {
  id: string;
  name: string;
  price: number;
  description: string | null;
  image_url: string | null;
  stock: number;
  is_active: boolean;
  category_id: string | null;
  category_name: string | null;
  sizes: ProductSize[];
}

interface ProductOrder {
  cartId: string;
  id: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
  image: string;
  readyForm: Record<string, string>;
  cardMessage: string;
  notes: string;
  addOnPrice: number;
}

interface Review {
  name: string;
  product: string;
  rating: number;
  comment: string;
  image: string;
}

// =========================================================
// FALLBACK IMAGE
// =========================================================

const FALLBACK_IMAGE =
  "https://i.pinimg.com/736x/4b/ae/27/4bae27ceae3d189d6dc78b00647d99c3.jpg";

// =========================================================
// REVIEWS
// =========================================================

const REVIEWS: Review[] = [
  {
    name: "Eleanor V.",
    product: "Red Roses",
    rating: 5,
    comment:
      "Absolutely stunning. The roses arrived in pristine condition and opened beautifully over the next few days.",
    image:
      "https://i.pinimg.com/736x/4b/ae/27/4bae27ceae3d189d6dc78b00647d99c3.jpg",
  },
  {
    name: "James C.",
    product: "Pink Lily",
    rating: 4,
    comment:
      "Great service and beautiful presentation. The packaging felt very premium and the flowers looked beautiful.",
    image:
      "https://i.pinimg.com/736x/59/33/96/593396a0a36e7370d6b4b74f3001ef76.jpg",
  },
  {
    name: "Sophie T.",
    product: "Soft Romance",
    rating: 5,
    comment:
      "I ordered this as a gift and it did not disappoint. The arrangement looked beautiful and felt very special.",
    image:
      "https://i.pinimg.com/736x/b2/61/94/b26194bb5ca2b005a49f3fe2c150e0f1.jpg",
  },
];

const dict = {
  id: {
    catCollection: "Koleksi",
    bouquetsCollection: "Koleksi Buket",
    descFallback:
      "Aransemen bunga yang indah, disiapkan dengan hati-hati oleh Lovecco.",
    size: "Ukuran",
    stems: "tangkai",
    card: "Kartu",
    withCard: "Gunakan Card",
    withoutCard: "Tanpa Card",
    noExtra: "Tidak ada tambahan",
    cardPlaceholder: "Tulis pesan untuk card...",
    notesPlaceholder: "Catatan (opsional)",
    buyNow: "Beli Sekarang",
    addCart: "+ Tambah ke Keranjang",
    alertChooseSize: "Silakan pilih ukuran terlebih dahulu.",
    loadingProduct: "Memuat produk...",
    productNotFound: "Produk tidak ditemukan.",
    errLoad: "Gagal memuat produk.",
    testimonies: "Testimoni",
    viewAll: "Lihat Semua",
    basedOn: "Berdasarkan",
    reviewCount: "ulasan pelanggan",
    verifiedBuyer: "Pembeli Terverifikasi",
    purchased: "Dibeli",
    continueExploring: "Lanjut Menjelajah",
    youMayAlsoLike: "Mungkin Anda Juga Suka",
    prevProducts: "Produk sebelumnya",
    nextProducts: "Produk berikutnya",
    viewProduct: "Lihat Produk",
    relDescFallback: "Aransemen bunga yang indah.",
  },
  en: {
    catCollection: "Collection",
    bouquetsCollection: "Bouquets Collection",
    descFallback:
      "Beautiful floral arrangement carefully prepared by Lovecco.",
    size: "Size",
    stems: "stems",
    card: "Card",
    withCard: "With Card",
    withoutCard: "Without Card",
    noExtra: "No extra charge",
    cardPlaceholder: "Write a message for the card...",
    notesPlaceholder: "Notes (optional)",
    buyNow: "Buy Now",
    addCart: "Add Cart +",
    alertChooseSize: "Please choose a size first.",
    loadingProduct: "Loading product...",
    productNotFound: "Product not found.",
    errLoad: "Failed to load product.",
    testimonies: "Testimonies",
    viewAll: "View All",
    basedOn: "Based on",
    reviewCount: "customer reviews",
    verifiedBuyer: "Verified Buyer",
    purchased: "Purchased",
    continueExploring: "Continue Exploring",
    youMayAlsoLike: "You May Also Like",
    prevProducts: "Previous products",
    nextProducts: "Next products",
    viewProduct: "View Product",
    relDescFallback: "Beautiful floral arrangement.",
  },
};

const REVIEW_COMMENTS: Record<"id" | "en", string[]> = {
  id: [
    "Sangat menakjubkan. Mawar tiba dalam kondisi sempurna dan mekar dengan indah selama beberapa hari berikutnya.",
    "Pelayanan hebat dan presentasi yang indah. Kemasannya terasa sangat premium dan bunganya tampak cantik.",
    "Saya memesan ini sebagai hadiah dan hasilnya tidak mengecewakan. Aransemennya terlihat indah dan terasa sangat istimewa.",
  ],
  en: [
    "Absolutely stunning. The roses arrived in pristine condition and opened beautifully over the next few days.",
    "Great service and beautiful presentation. The packaging felt very premium and the flowers looked beautiful.",
    "I ordered this as a gift and it did not disappoint. The arrangement looked beautiful and felt very special.",
  ],
};

// =========================================================
// REVIEW STARS
// =========================================================

function ReviewStars({
  rating,
}: {
  rating: number;
}) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={12}
          className={
            i < rating
              ? "fill-[#C28E62] text-[#C28E62]"
              : "fill-transparent text-[#E8E2D5]"
          }
        />
      ))}
    </div>
  );
}

// =========================================================
// FORMAT RUPIAH
// =========================================================

function formatRupiah(value: number | string) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(value) || 0);
}

// =========================================================
// PRODUCT OPTIONS
// =========================================================

function ProductOptions({
  product,
  onBuyNow,
  onAddCart,
}: {
  product: Product;
  onBuyNow: (item: ProductOrder) => void;
  onAddCart: (item: ProductOrder) => void;
}) {
  const { lang } = useLang();
  const t = dict[lang];

  const [readyConfig, setReadyConfig] =
    useState<ReadyFormConfig>(DEFAULT_READY_FORM);

  const [selectedSize, setSelectedSize] =
    useState(0);

  const [useCard, setUseCard] =
    useState(false);

  const [cardMessage, setCardMessage] =
    useState("");

  const [notes, setNotes] =
    useState("");

  // -------------------------------------------------------
  // READY FORM
  // -------------------------------------------------------

  useEffect(() => {
    getReadyFormConfig()
      .then(setReadyConfig)
      .catch((error) => {
        console.error(
          "Failed to load ready form:",
          error
        );
      });
  }, []);

  // -------------------------------------------------------
  // SIZES
  // -------------------------------------------------------

  const sizes = useMemo(() => {
    if (
      product.sizes &&
      product.sizes.length > 0
    ) {
      return [...product.sizes].sort(
        (a, b) =>
          (a.sort_order ?? 0) -
          (b.sort_order ?? 0)
      );
    }

    return [
      {
        name: "Standard",
        quantity: 3,
        price: product.price,
      },
      {
        name: "Deluxe",
        quantity: 6,
        price: product.price,
      },
      {
        name: "Premium",
        quantity: 12,
        price: product.price,
      },
    ];
  }, [product.sizes, product.price]);

  // -------------------------------------------------------
  // CURRENT SIZE
  // -------------------------------------------------------

  const currentSize =
    sizes[selectedSize] ?? sizes[0];

  // -------------------------------------------------------
  // CARD
  // -------------------------------------------------------

  const addOnPrice = useCard
    ? Number(readyConfig.cardPrice) || 0
    : 0;

  // -------------------------------------------------------
  // TOTAL
  // -------------------------------------------------------

  const totalPrice =
    Number(
      currentSize?.price ?? product.price
    ) + addOnPrice;

  // -------------------------------------------------------
  // CREATE ORDER
  // -------------------------------------------------------

  const createOrder =
    (): ProductOrder | null => {
      if (!currentSize) {
        alert(t.alertChooseSize);

        return null;
      }

      return {
        cartId: `${product.id}-${Date.now()}`,

        id: product.id,

        name: product.name,

        category:
          product.category_name ??
          product.description ??
          "",

        price: Number(
          currentSize.price
        ),

        quantity: Number(
          currentSize.quantity
        ),

        image:
          product.image_url ??
          FALLBACK_IMAGE,

        readyForm: {
          size: currentSize.name,

          quantity: String(
            currentSize.quantity
          ),

          flower: product.name,

          card: useCard
            ? "Gunakan Card"
            : "Tanpa Card",

          wrapping:
            readyConfig.wrappingNote,
        },

        cardMessage:
          useCard
            ? cardMessage.trim()
            : "",

        notes: notes.trim(),

        addOnPrice,
      };
    };

  // =======================================================
  // UI
  // =======================================================

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-start">

      {/* IMAGE */}

      <div className="lg:col-span-5">
        <div className="w-full max-w-[520px] mx-auto aspect-[4/5] rounded-xl overflow-hidden bg-[#F0EBDC] border border-[#E8E2D5]">
          <img
            src={
              product.image_url ??
              FALLBACK_IMAGE
            }
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* INFO */}

      <div className="lg:col-span-7 flex flex-col">

        {/* CATEGORY */}

        <span className="inline-block font-poppins text-[10px] uppercase tracking-[0.2em] text-[#2a2a2a] mb-2">
          {product.category_name
            ? `${product.category_name} ${t.catCollection}`
            : t.bouquetsCollection}
        </span>

        {/* NAME */}

        <h1 className="font-cormorant-garamond text-4xl sm:text-5xl text-[#5A121D] leading-tight">
          {product.name}
        </h1>

        {/* PRICE + RATING */}

        <div className="flex items-center gap-3 mt-3">
          <span className="font-numeric text-lg font-semibold text-[#5A121D]">
            {formatRupiah(totalPrice)}
          </span>

          <span className="inline-flex items-center gap-1 font-numeric text-xs text-[#2a2a2a]">
            <Star
              size={13}
              className="fill-[#C28E62] text-[#C28E62]"
            />
            4.8 / 5
          </span>
        </div>

        {/* DESCRIPTION */}

        <p className="font-poppins text-sm text-[#2a2a2a] mt-5 leading-relaxed max-w-xl">
          {product.description ??
            t.descFallback}
        </p>

        {/* SIZE */}

        <div className="mt-6">

          <div className="flex items-center justify-between mb-2">
            <label className="font-poppins text-xs font-semibold text-[#5A121D]">
              {t.size}
            </label>

            <span className="font-poppins text-[9px] text-[#2a2a2a]">
              {currentSize?.quantity ?? 0} {t.stems}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {sizes.map(
              (size, index) => (
                <button
                  key={
                    size.id ??
                    `${size.name}-${index}`
                  }
                  type="button"
                  onClick={() =>
                    setSelectedSize(index)
                  }
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    selectedSize === index
                      ? "border-[#5A121D] bg-[#F5EFE0]/60"
                      : "border-[#E8E2D5] bg-[#FFFBEF] hover:border-[#5A121D]/40"
                  }`}
                >
                  <span className="block font-poppins text-[11px] font-semibold text-[#5A121D]">
                    {size.name}
                  </span>

                  <span className="block font-poppins text-[9px] text-[#2a2a2a] mt-1">
                    {size.quantity} {t.stems}
                  </span>

                  <span className="block font-poppins text-[9px] text-[#5A121D] mt-1">
                    {formatRupiah(
                      size.price
                    )}
                  </span>
                </button>
              )
            )}
          </div>
        </div>

        {/* CARD */}

        <div className="mt-5">

          <div className="flex items-center justify-between mb-2">
            <label className="font-poppins text-xs font-semibold text-[#5A121D]">
              {t.card}
            </label>

            <span className="font-poppins text-[9px] text-[#2a2a2a]">
              +{" "}
              {formatRupiah(
                readyConfig.cardPrice
              )}
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              setUseCard(
                (value) => !value
              )
            }
            className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
              useCard
                ? "border-[#5A121D] bg-[#F5EFE0]/60"
                : "border-[#E8E2D5] bg-[#FFFBEF]"
            }`}
          >
            <span className="font-poppins text-[11px] font-medium text-[#5A121D]">
              {useCard
                ? t.withCard
                : t.withoutCard}
            </span>

            <span className="block font-poppins text-[9px] text-[#2a2a2a] mt-0.5">
              {useCard
                ? `+ ${formatRupiah(
                    readyConfig.cardPrice
                  )}`
                : t.noExtra}
            </span>
          </button>

          {useCard && (
            <textarea
              value={cardMessage}
              onChange={(e) =>
                setCardMessage(
                  e.target.value
                )
              }
              rows={3}
              placeholder={t.cardPlaceholder}
              className="w-full mt-2 bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition resize-none"
            />
          )}
        </div>

        {/* NOTES */}

        <textarea
          value={notes}
          onChange={(e) =>
            setNotes(e.target.value)
          }
          rows={2}
          placeholder={t.notesPlaceholder}
          className="w-full mt-3 bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition resize-none"
        />

        {/* BUTTON */}

        <div className="grid grid-cols-2 gap-3 mt-6 max-w-xl">

          <Button
            variant="outline"
            size="md"
            fullWidth
            onClick={() => {
              const item =
                createOrder();

              if (item) {
                onBuyNow(item);
              }
            }}
            className="!rounded-full"
          >
            {t.buyNow}
            <ArrowRight size={14} />
          </Button>

          <Button
            variant="primary"
            size="md"
            fullWidth
            onClick={() => {
              const item =
                createOrder();

              if (item) {
                onAddCart(item);
              }
            }}
            className="!rounded-full"
          >
            {t.addCart}
          </Button>

        </div>
      </div>
    </div>
  );
}

// =========================================================
// MAIN PRODUCT DETAIL
// =========================================================

export default function ProductDetail() {

  const router = useRouter();
  const { lang } = useLang();
  const t = dict[lang];

  // =======================================================
  // AMBIL ID DARI /product/[id]
  // =======================================================

  const params = useParams();

  const productId =
    String(params?.id ?? "");

  const [
    product,
    setProduct,
  ] = useState<Product | null>(null);

  const [
    products,
    setProducts,
  ] = useState<Product[]>([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");

  const relatedRef =
    useRef<HTMLDivElement>(null);

  // =======================================================
  // LOAD PRODUCT + ALL PRODUCTS
  // =======================================================

  useEffect(() => {

    async function loadProduct() {

      if (!productId) {
        setError(t.productNotFound);

        setLoading(false);

        return;
      }

      setLoading(true);
      setError("");

      try {

        // =================================================
        // DETAIL PRODUCT
        // =================================================

        const detailResponse =
          await fetch(
            `/api/products/${encodeURIComponent(
              productId
            )}`,
            {
              cache: "no-store",
            }
          );

        const detailText =
          await detailResponse.text();

        let detailJson: any = null;

        try {
          detailJson =
            detailText
              ? JSON.parse(
                  detailText
                )
              : null;
        } catch {
          detailJson = null;
        }

        if (!detailResponse.ok) {
          throw new Error(
            detailJson?.error ??
              t.errLoad
          );
        }

        const detailProduct =
          detailJson?.data ?? null;

        setProduct(
          detailProduct
        );

        // =================================================
        // ALL PRODUCTS
        // =================================================

        const allResponse =
          await fetch(
            "/api/products",
            {
              cache: "no-store",
            }
          );

        const allText =
          await allResponse.text();

        let allJson: any = null;

        try {
          allJson =
            allText
              ? JSON.parse(
                  allText
                )
              : null;
        } catch {
          allJson = null;
        }

        if (allResponse.ok) {

          const allProducts =
            Array.isArray(
              allJson?.data
            )
              ? allJson.data
              : [];

          setProducts(
            allProducts
          );

        } else {

          setProducts([]);

        }

      } catch (err: any) {

        console.error(
          "Product detail error:",
          err
        );

        setError(
          err?.message ??
            t.errLoad
        );

      } finally {

        setLoading(false);

      }
    }

    loadProduct();

  }, [productId]);

  // =======================================================
  // RELATED PRODUCTS
  // =======================================================

  const relatedProducts =
    useMemo(() => {

      if (!product) {
        return [];
      }

      // Produk dengan kategori sama
      const sameCategory =
        products.filter(
          (item: Product) =>
            String(item.id) !==
              String(product.id) &&
            product.category_id &&
            item.category_id &&
            String(
              item.category_id
            ) ===
              String(
                product.category_id
              )
        );

      // Kalau ada produk dengan kategori sama,
      // gunakan produk tersebut.
      if (
        sameCategory.length > 0
      ) {
        return sameCategory;
      }

      // Kalau tidak ada kategori sama,
      // tampilkan produk lainnya.
      return products.filter(
        (item: Product) =>
          String(item.id) !==
          String(product.id)
      );

    }, [
      products,
      product,
    ]);

  // =======================================================
  // BUY NOW
  // =======================================================

  const handleBuyNow = (
    item: ProductOrder
  ) => {

    localStorage.setItem(
      "lovecco-buynow",
      JSON.stringify(item)
    );

    router.push(
      "/?tab=checkout"
    );
  };

  // =======================================================
  // ADD CART
  // =======================================================

  const handleAddCart = (
    item: ProductOrder
  ) => {

    const saved =
      localStorage.getItem(
        "lovecco-cart"
      );

    let cartItems:
      ProductOrder[] = [];

    try {

      const parsed =
        saved
          ? JSON.parse(saved)
          : [];

      cartItems =
        Array.isArray(parsed)
          ? parsed
          : [];

    } catch {

      cartItems = [];

    }

    localStorage.setItem(
      "lovecco-cart",
      JSON.stringify([
        ...cartItems,
        item,
      ])
    );

    router.push(
      "/?tab=cart"
    );
  };

  // =======================================================
  // RELATED SCROLL
  // =======================================================

  const scrollRelated = (
    direction:
      | "left"
      | "right"
  ) => {

    if (!relatedRef.current) {
      return;
    }

    relatedRef.current.scrollBy({
      left:
        direction === "right"
          ? 360
          : -360,
      behavior: "smooth",
    });
  };

  // =======================================================
  // LOADING
  // =======================================================

  if (loading) {

    return (
      <div className="w-full min-h-screen bg-[#FFFBEF] flex items-center justify-center">
        <p className="font-poppins text-xs text-[#2a2a2a]">
          {t.loadingProduct}
        </p>
      </div>
    );

  }

  // =======================================================
  // ERROR / NOT FOUND
  // =======================================================

  if (error || !product) {

    return (
      <motion.div
        initial={{
          opacity: 0,
          y: 12,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        className="w-full min-h-screen bg-[#FFFBEF] text-[#2a2a2a] font-poppins"
      >

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

          <div className="border border-[#E8E2D5] bg-[#F5EFE0]/50 rounded-2xl p-8 text-center">

            <p className="font-poppins text-xs text-[#2a2a2a]">
              {error ||
                t.productNotFound}
            </p>

          </div>

        </div>

      </motion.div>
    );

  }

  // =======================================================
  // MAIN UI
  // =======================================================

  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 12,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: 0.35,
      }}
      className="w-full min-h-screen bg-[#FFFBEF] text-[#2a2a2a] font-poppins"
    >

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-16">

        {/* =================================================
            PRODUCT DETAIL
        ================================================= */}

        <ProductOptions
          product={product}
          onBuyNow={handleBuyNow}
          onAddCart={handleAddCart}
        />

        {/* =================================================
            TESTIMONIES
        ================================================= */}

        <div className="mt-16">

          <div className="flex items-center justify-between mb-6">

            <h2 className="font-cormorant-garamond text-3xl sm:text-4xl font-semibold text-[#2A1A15]">
              {t.testimonies}
            </h2>

            <button
              type="button"
              onClick={() =>
                router.push(
                  `/?tab=reviews&product=${encodeURIComponent(
                    product.id
                  )}`
                )
              }
              className="inline-flex items-center gap-1 font-poppins text-xs text-[#2a2a2a] hover:text-[#5A121D] transition cursor-pointer"
            >
              {t.viewAll}
              <ArrowRight size={12} />
            </button>

          </div>

          <div className="bg-[#F5EFE0]/40 border border-[#E8E2D5] rounded-2xl overflow-hidden">

            {/* RATING SUMMARY */}

            <div className="px-6 sm:px-8 py-5 border-b border-[#E8E2D5]">

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">

                <div className="flex items-center gap-3">

                  <span className="font-cormorant-garamond text-5xl text-[#5A121D] leading-none">
                    4.8
                  </span>

                  <div>

                    <ReviewStars
                      rating={5}
                    />

                    <p className="font-poppins text-[10px] text-[#2a2a2a] mt-1">
                      {t.basedOn}{" "}
                      {REVIEWS.length}{" "}
                      {t.reviewCount}
                    </p>

                  </div>

                </div>

                <div className="hidden sm:block w-px h-10 bg-[#E8E2D5]" />

                <div className="flex-1">

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2">

                    {[
                      {
                        star: 5,
                        percent: 82,
                      },
                      {
                        star: 4,
                        percent: 12,
                      },
                      {
                        star: 3,
                        percent: 4,
                      },
                      {
                        star: 2,
                        percent: 1,
                      },
                      {
                        star: 1,
                        percent: 1,
                      },
                    ].map(
                      (item) => (

                        <div
                          key={
                            item.star
                          }
                          className="flex items-center gap-1.5 min-w-[90px]"
                        >

                          <span className="font-poppins text-[10px] text-[#2a2a2a]">
                            {item.star}
                          </span>

                          <Star
                            size={10}
                            className="fill-[#C28E62] text-[#C28E62] shrink-0"
                          />

                          <div className="w-16 sm:w-20 h-1.5 bg-[#E8E2D5] rounded-full overflow-hidden">

                            <div
                              className="h-full bg-[#C28E62] rounded-full"
                              style={{
                                width: `${item.percent}%`,
                              }}
                            />

                          </div>

                          <span className="font-poppins text-[9px] text-[#2a2a2a]">
                            {item.percent}%
                          </span>

                        </div>

                      )
                    )}

                  </div>

                </div>

              </div>

            </div>

            {/* REVIEWS */}

            <div className="p-6 sm:p-8">

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                {REVIEWS.map(
                  (review, index) => (

                    <div
                      key={`${review.name}-${review.product}`}
                      className="min-w-0"
                    >

                      <div className="flex items-start justify-between gap-3">

                        <div>

                          <p className="font-poppins text-xs font-semibold text-[#5A121D]">
                            {review.name}
                          </p>

                          <p className="font-poppins text-[10px] text-[#2a2a2a] mt-0.5">
                            {t.verifiedBuyer}
                          </p>

                        </div>

                        <div className="flex items-center gap-1">

                          <ReviewStars
                            rating={
                              review.rating
                            }
                          />

                          <span className="font-poppins text-[9px] text-[#2a2a2a]">
                            {review.rating}.0
                          </span>

                        </div>

                      </div>

                      <div className="flex items-center gap-3 mt-4">

                        <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#EAE1D0] shrink-0">

                          <img
                            src={
                              review.image
                            }
                            alt={
                              review.product
                            }
                            className="w-full h-full object-cover"
                          />

                        </div>

                        <div className="min-w-0">

                          <p className="font-poppins text-[9px] uppercase tracking-[0.15em] text-[#2a2a2a]">
                            {t.purchased}
                          </p>

                          <p className="font-cormorant-garamond text-lg text-[#5A121D] leading-tight truncate">
                            {review.product}
                          </p>

                        </div>

                      </div>

                      <p className="font-poppins text-xs text-[#2a2a2a] leading-relaxed mt-4">
                        {REVIEW_COMMENTS[lang][index]}
                      </p>

                    </div>

                  )
                )}

              </div>

            </div>

          </div>

        </div>

        {/* =================================================
            YOU MAY ALSO LIKE
        ================================================= */}

        {relatedProducts.length > 0 && (

          <div className="mt-16">

            <div className="flex items-end justify-between gap-4 mb-6">

              <div>

                <span className="font-poppins text-[10px] uppercase tracking-[0.2em] text-[#2a2a2a]">
                  {t.continueExploring}
                </span>

                <h2 className="font-cormorant-garamond text-3xl sm:text-4xl text-[#5A121D] mt-1">
                  {t.youMayAlsoLike}
                </h2>

              </div>

              <div className="flex items-center gap-2">

                <button
                  type="button"
                  onClick={() =>
                    scrollRelated("left")
                  }
                  className="w-9 h-9 rounded-full border border-[#E8E2D5] bg-[#FFFBEF] text-[#5A121D] flex items-center justify-center hover:bg-[#F0EBDC] transition cursor-pointer"
aria-label={t.prevProducts}
                  >
                  <ChevronLeft size={15} />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    scrollRelated("right")
                  }
                  className="w-9 h-9 rounded-full border border-[#E8E2D5] bg-[#FFFBEF] text-[#5A121D] flex items-center justify-center hover:bg-[#F0EBDC] transition cursor-pointer"
aria-label={t.nextProducts}
                  >
                  <ChevronRight size={15} />
                </button>

              </div>

            </div>

            <div
              ref={relatedRef}
              className="flex gap-5 overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-2"
              style={{
                scrollbarWidth: "none",
                msOverflowStyle: "none",
              }}
            >

              {relatedProducts.map(
                (rp: Product) => (

                  <button
                    key={rp.id}
                    type="button"
                    onClick={() =>
                      router.push(
                        `/product/${encodeURIComponent(
                          rp.id
                        )}`
                      )
                    }
                    className="
                      group
                      min-w-[260px]
                      sm:min-w-[285px]
                      md:min-w-[300px]
                      snap-start
                      text-left
                      bg-[#F0EBDC]
                      rounded-[8px]
                      overflow-hidden
                      border
                      border-[#E8E2D5]
                      hover:border-[#5A121D]/35
                      hover:shadow-sm
                      transition
                      cursor-pointer
                    "
                  >

                    {/* IMAGE */}

                    <div className="w-full h-[270px] overflow-hidden bg-[#EAE1D0]">

                      <img
                        src={
                          rp.image_url ??
                          FALLBACK_IMAGE
                        }
                        alt={rp.name}
                        className="w-full h-full object-cover transition duration-700 group-hover:scale-[1.04]"
                      />

                    </div>

                    {/* INFO */}

                    <div className="p-4">

                      <div className="flex items-start justify-between gap-3">

                        <div>

                          <h3 className="font-cormorant-garamond text-2xl text-[#5A121D]">
                            {rp.name}
                          </h3>

                          <p className="font-poppins text-[11px] text-[#2a2a2a] mt-1 leading-relaxed">
                            {rp.description ??
                              t.relDescFallback}
                          </p>

                        </div>

                        <span className="font-numeric text-[11px] font-medium text-[#5A121D] whitespace-nowrap pt-1">
                          {formatRupiah(
                            rp.price
                          )}
                        </span>

                      </div>

                      <div className="flex items-center gap-1.5 mt-4">

                        <ReviewStars
                          rating={5}
                        />

                        <span className="font-numeric text-[10px] text-[#2a2a2a]">
                          4.8 / 5
                        </span>

                      </div>

                      <div className="mt-4 inline-flex items-center gap-1 font-poppins text-[9px] uppercase tracking-[0.15em] text-[#5A121D] border-b border-[#5A121D]/40 pb-1">

                        {t.viewProduct}

                        <ArrowRight size={11} />

                      </div>

                    </div>

                  </button>

                )
              )}

            </div>

          </div>

        )}

      </div>

    </motion.div>
  );
}
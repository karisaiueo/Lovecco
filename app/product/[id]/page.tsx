"use client";

import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useRouter, useParams } from "next/navigation";

import { AnimatePresence, motion } from "framer-motion";

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Star,
  X,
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
  stock?: number;
  sort_order?: number;
}

interface Product {
  id: string;
  product_number: number;
  name: string;
  short_description: string | null;
  description: string | null;
  image_url: string | null;
  price: number;
  stock: number;
  rating: number;
  rating_count: number;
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
  id: string;
  user_name: string;
  user_image: string | null;
  rating: number;
  title: string | null;
  comment: string | null;
  created_at: string;
  size: string | null;
  flower: string | null;
  color: string | null;
  card: string | null;
  photos: string[];
  video_url: string | null;
}

// =========================================================
// FALLBACK IMAGE
// =========================================================

const FALLBACK_IMAGE =
  "https://i.pinimg.com/736x/4b/ae/27/4bae27ceae3d189d6dc78b00647d99c3.jpg";

// =========================================================
// REVIEWS
// =========================================================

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
    reviewVideo: "Video unboxing",
    purchased: "Dibeli",
    continueExploring: "Lanjut Menjelajah",
    youMayAlsoLike: "Mungkin Anda Juga Suka",
    prevProducts: "Produk sebelumnya",
    nextProducts: "Produk berikutnya",
    viewProduct: "Lihat Produk",
    relDescFallback: "Aransemen bunga yang indah.",
    outOfStock: "Stok habis",
    inStock: "{n} stok tersedia",
    available: "tersedia",
    chooseFrom: "Stok tidak tersedia untuk ukuran ini. Silakan pilih ukuran lain.",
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
    reviewVideo: "Unboxing video",
    purchased: "Purchased",
    continueExploring: "Continue Exploring",
    youMayAlsoLike: "You May Also Like",
    prevProducts: "Previous products",
    nextProducts: "Next products",
    viewProduct: "View Product",
    relDescFallback: "Beautiful floral arrangement.",
    outOfStock: "Out of stock",
    inStock: "{n} in stock",
    available: "available",
    chooseFrom: "This size is out of stock. Please choose another size.",
  },
};

// =========================================================
// FORMAT REVIEW DATE
// =========================================================

function formatReviewDate(
  value: string,
  lang: "id" | "en"
) {
  const date = new Date(value);

  if (isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat(
    lang === "id" ? "id-ID" : "en-US",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  ).format(date);
}

// =========================================================
// RATING DISTRIBUTION
// =========================================================

function getRatingDistribution(
  reviews: Review[]
) {
  const distribution = [0, 0, 0, 0, 0];

  reviews.forEach((review) => {
    const star = Math.round(
      Number(review.rating) || 0
    );

    if (star >= 1 && star <= 5) {
      distribution[star - 1] += 1;
    }
  });

  const totalCount =
    reviews.length || 1;

  return distribution
    .map((count, index) => ({
      star: 5 - index,
      percent: Math.round(
        (count / totalCount) * 100
      ),
    }))
    .reverse();
}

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

  const [cardTo, setCardTo] = useState("");
  const [cardFrom, setCardFrom] = useState("");
  const [cardNote, setCardNote] = useState("");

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

  const totalStock =
    Number(product.stock ?? 0);

  // Stok dihitung per tangkai (product.stock = jumlah tangkai tersedia).
  // Ketersediaan sebuah size diderivasi dari total tangkai dibagi
  // jumlah tangkai yang dipakai size tersebut.
  const sizeAvailableFor = (
    size: ProductSize
  ) => {
    const stems = totalStock;

    return Number(size.quantity) > 0
      ? Math.floor(stems / Number(size.quantity))
      : stems;
  };

  const isOutOfStock =
    totalStock <= 0 ||
    sizeAvailableFor(currentSize) <= 0;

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

      if (isOutOfStock) {
        alert(t.chooseFrom);

        return null;
      }

      return {
        cartId: `${product.id}-${Date.now()}`,

        id: product.id,

        name: product.name,

        category:
          product.category_name ??
          product.short_description ??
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

        cardMessage: useCard
          ? [cardTo.trim() ? `Untuk: ${cardTo.trim()}` : "", cardFrom.trim() ? `Dari: ${cardFrom.trim()}` : "", cardNote.trim() ? `Pesan: ${cardNote.trim()}` : ""].filter(Boolean).join("\n")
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

        {/* CATEGORY + ID */}

        <span className="inline-block font-poppins text-[10px] uppercase tracking-[0.2em] text-[#2a2a2a] mb-2">
          {String(
            product.product_number || 0
          ).padStart(2, "0")}{" "}
          ·{" "}
          {product.category_name
            ? `${product.category_name} ${t.catCollection}`
            : t.bouquetsCollection}
        </span>

        {/* NAME */}

        <h1 className="font-cormorant-garamond text-4xl sm:text-5xl text-[#5A121D] leading-tight">
          {product.name}
        </h1>

        {/* PRICE + RATING + AVAILABILITY */}

        <div className="flex flex-wrap items-center gap-3 mt-3">
          <span className="font-numeric text-lg font-semibold text-[#5A121D]">
            {formatRupiah(totalPrice)}
          </span>

          <span className="inline-flex items-center gap-1 font-numeric text-xs text-[#2a2a2a]">
            <Star
              size={13}
              className="fill-[#C28E62] text-[#C28E62]"
            />
            {(Number(
              product.rating
            ) || 0).toFixed(1)}{" "}
            / 5
          </span>

          <span
            className={`inline-flex items-center gap-1.5 font-poppins text-[10px] px-2.5 py-1 rounded-full border ${
              totalStock > 0
                ? "text-[#3E7B4A] border-[#3E7B4A]/30 bg-[#3E7B4A]/5"
                : "text-[#B3565F] border-[#B3565F]/30 bg-[#B3565F]/5"
            }`}
          >
            {totalStock > 0
              ? t.inStock.replace(
                  "{n}",
                  String(totalStock)
                )
              : t.outOfStock}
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
              (size, index) => {
                const sizeOutOfStock =
                  sizeAvailableFor(size) <= 0;

                return (
                  <button
                    key={
                      size.id ??
                      `${size.name}-${index}`
                    }
                    type="button"
                    disabled={sizeOutOfStock}
                    onClick={() =>
                      setSelectedSize(index)
                    }
                    className={`rounded-xl border p-3 text-left transition cursor-pointer disabled:cursor-not-allowed ${
                      selectedSize === index
                        ? "border-[#5A121D] bg-[#F5EFE0]/60"
                        : sizeOutOfStock
                          ? "border-[#E8E2D5] bg-[#F5F2E8] opacity-50"
                          : "border-[#E8E2D5] bg-[#FFFBEF] hover:border-[#5A121D]/40"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-1">
                      <span className="block font-poppins text-[11px] font-semibold text-[#5A121D]">
                        {size.name}
                      </span>

                      {sizeOutOfStock && (
                        <span className="font-poppins text-[8px] uppercase tracking-wide text-[#B3565F]">
                          {t.outOfStock}
                        </span>
                      )}
                    </span>

                    <span className="block font-poppins text-[9px] text-[#2a2a2a] mt-1">
                      {size.quantity} {t.stems}
                    </span>

                    <span className="block font-poppins text-[9px] text-[#5A121D] mt-1">
                      {formatRupiah(
                        size.price
                      )}
                    </span>

                    {!sizeOutOfStock && (
                      <span className="block font-poppins text-[9px] text-[#8C8176] mt-0.5">
                        {sizeAvailableFor(size)}{" "}
                        {t.available}
                      </span>
                    )}
                  </button>
                );
              }
            )}
          </div>

          {isOutOfStock && (
            <p className="mt-3 font-poppins text-[10px] text-[#B3565F]">
              {t.chooseFrom}
            </p>
          )}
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
            <div className="mt-2 space-y-2">
              <div>
                <label className="block font-poppins text-[10px] text-[#5A121D] mb-1">Untuk :</label>
                <input
                  type="text"
                  value={cardTo}
                  onChange={(e) => setCardTo(e.target.value)}
                  placeholder="Nama penerima"
                  className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition"
                />
              </div>
              <div>
                <label className="block font-poppins text-[10px] text-[#5A121D] mb-1">Dari :</label>
                <input
                  type="text"
                  value={cardFrom}
                  onChange={(e) => setCardFrom(e.target.value)}
                  placeholder="Nama pengirim"
                  className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition"
                />
              </div>
              <div>
                <label className="block font-poppins text-[10px] text-[#5A121D] mb-1">Pesan :</label>
                <textarea
                  value={cardNote}
                  onChange={(e) => setCardNote(e.target.value)}
                  rows={3}
                  placeholder={t.cardPlaceholder}
                  className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition resize-none"
                />
              </div>
            </div>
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
            disabled={isOutOfStock}
            onClick={() => {
              const item =
                createOrder();

              if (item) {
                onBuyNow(item);
              }
            }}
            className="!rounded-full"
          >
            {isOutOfStock
              ? t.outOfStock
              : t.buyNow}
            <ArrowRight size={14} />
          </Button>

          <Button
            variant="primary"
            size="md"
            fullWidth
            disabled={isOutOfStock}
            onClick={() => {
              const item =
                createOrder();

              if (item) {
                onAddCart(item);
              }
            }}
            className="!rounded-full"
          >
            {isOutOfStock
              ? t.outOfStock
              : t.addCart}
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

  const [
    reviews,
    setReviews,
  ] = useState<Review[]>([]);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [previewMedia, setPreviewMedia] = useState<{ type: "image" | "video"; src: string } | null>(null);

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

        // =================================================
        // REVIEWS PRODUK
        // =================================================

        try {

          const reviewsResponse =
            await fetch(
              `/api/products/${encodeURIComponent(
                productId
              )}/reviews`,
              {
                cache: "no-store",
              }
            );

          const reviewsText =
            await reviewsResponse.text();

          let reviewsJson: unknown = null;

          try {
            reviewsJson = reviewsText
              ? JSON.parse(reviewsText)
              : null;
          } catch {
            reviewsJson = null;
          }

          const reviewsData = (
            reviewsJson as
              | { data?: unknown }
              | null
          )?.data;

          setReviews(
            Array.isArray(reviewsData)
              ? reviewsData
              : []
          );

        } catch (reviewsError) {

          console.error(
            "Failed to load reviews:",
            reviewsError
          );

          setReviews([]);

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
  // REVIEW STATS
  // =======================================================

  const reviewStats = useMemo(
    () => {
      const total = reviews.length;

      const average = total
        ? reviews.reduce(
            (sum, review) =>
              sum +
              Number(review.rating),
            0
          ) / total
        : 0;

      const rounded =
        Math.round(average * 10) / 10;

      const raw =
        Number(product?.rating) || 0;

      const displayAverage =
        rounded > 0
          ? rounded
          : raw > 0
            ? raw
            : 0;

      return {
        total,
        average: displayAverage,
        stars:
          displayAverage > 0
            ? Math.round(displayAverage)
            : 5,
        percent:
          displayAverage > 0
            ? Math.round(
                displayAverage * 20
              )
            : 0,
        distribution:
          total > 0
            ? getRatingDistribution(reviews)
            : [5, 4, 3, 2, 1].map(
                (star) => ({
                  star,
                  percent: 0,
                })
              ),
      };
    },
    [
      reviews,
      product,
    ]
  );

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
                    {reviewStats.average > 0
                      ? reviewStats.average.toFixed(1)
                      : "-"}
                  </span>

                  <div>

                    <ReviewStars
                      rating={reviewStats.stars}
                    />

                    <p className="font-poppins text-[10px] text-[#2a2a2a] mt-1">
                      {t.basedOn}{" "}
                      {reviewStats.total}{" "}
                      {t.reviewCount}
                    </p>

                  </div>

                </div>

                <div className="hidden sm:block w-px h-10 bg-[#E8E2D5]" />

                <div className="flex-1">

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2">

                    {reviewStats.distribution.map(
                      (item) => (

                        <div
                          key={item.star}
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

              {reviews.length === 0 ? (

                <p className="font-poppins text-xs text-[#8C8176] text-center py-6">
                  -
                </p>

              ) : (

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                  {reviews.map(
                    (review) => (

                      <div
                        key={review.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedReview(review)}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedReview(review); }}
                        className="min-w-0 text-left rounded-xl p-2 -m-2 transition hover:bg-[#FFFBEF]/70 cursor-pointer"
                      >

                        <div className="flex items-start justify-between gap-3">

                          <div>

                            <p className="font-poppins text-xs font-semibold text-[#5A121D]">
                              {review.user_name}
                            </p>

                            <p className="font-poppins text-[10px] text-[#8C8176] mt-0.5">
                              {formatReviewDate(
                                review.created_at,
                                lang
                              )}
                            </p>

                          </div>

                          <div className="flex items-center gap-1">

                            <ReviewStars
                              rating={
                                Number(review.rating) || 0
                              }
                            />

                            <span className="font-poppins text-[9px] text-[#2a2a2a]">
                              {(
                                Number(review.rating) || 0
                              ).toFixed(1)}
                            </span>

                          </div>

                        </div>

                        {review.title ? (
                          <p className="font-cormorant-garamond text-lg text-[#5A121D] leading-tight mt-3">
                            {review.title}
                          </p>
                        ) : null}

                        {review.comment ? (
                          <p className="font-poppins text-xs text-[#2a2a2a] leading-relaxed mt-2 line-clamp-4">
                            {review.comment}
                          </p>
                        ) : null}

                        {((review.photos && review.photos.length > 0) || review.video_url) ? (
                          <div className="mt-4 rounded-lg border border-[#E8E2D5] bg-[#F5EFE0]/30 p-2">
                            <div className={`grid gap-2 ${review.photos && review.photos.length > 0 && review.video_url ? "grid-cols-2" : "grid-cols-1"}`}>
                              {review.photos && review.photos.length > 0 && (
                                <div className={`grid gap-2 ${review.video_url ? "grid-cols-1" : "grid-cols-2"}`}>
                                  {review.photos.slice(0, 2).map((photo, photoIndex) => (
                                    <button
                                      key={`${review.id}-${photoIndex}`}
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); setPreviewMedia({ type: "image", src: photo }); }}
                                      className="block w-full cursor-pointer"
                                    >
                                      <img
                                        src={photo}
                                        alt={review.flower ?? product.name}
                                        className="w-full h-24 object-cover rounded-md border border-[#E8E2D5] bg-[#EAE1D0]"
                                      />
                                    </button>
                                  ))}
                                </div>
                              )}
                              {review.video_url && (
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); setPreviewMedia({ type: "video", src: review.video_url! }); }}
                                  className="block w-full cursor-pointer"
                                >
                                  <video
                                    preload="metadata"
                                    src={review.video_url}
                                    className="w-full h-24 object-cover rounded-md border border-[#E8E2D5] bg-[#EAE1D0] pointer-events-none"
                                  />
                                </button>
                              )}
                            </div>
                          </div>
                        ) : null}

                        <p className="inline-flex items-center gap-1.5 font-poppins text-[9px] uppercase tracking-[0.15em] text-[#2a2a2a] mt-4">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C28E62]" />
                          {t.purchased} {review.flower ?? product.name}
                        </p>

                        <p className="font-poppins text-[10px] text-[#5A121D] mt-2 underline underline-offset-2">
                          {lang === "en" ? "View full review" : "Lihat ulasan lengkap"}
                        </p>

                      </div>

                    )
                  )}

                </div>

              )}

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

                    <div className="relative w-full h-[270px] overflow-hidden bg-[#EAE1D0]">

                      <img
                        src={
                          rp.image_url ??
                          FALLBACK_IMAGE
                        }
                        alt={rp.name}
                        className="w-full h-full object-cover transition duration-700 group-hover:scale-[1.04]"
                      />

                      <span className="pointer-events-none absolute bottom-3 right-3 px-4 py-2 rounded-full bg-[#5A121D] text-[#FFFBEF] text-[10px] font-poppins font-medium opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition duration-300">
                        {t.viewProduct}
                      </span>

                    </div>

                    {/* INFO */}

                    <div className="p-4">

                      <div className="flex items-center gap-1.5 mb-1">

                        <ReviewStars
                          rating={
                            Number(rp.rating) > 0
                              ? Math.round(Number(rp.rating))
                              : 5
                          }
                        />

                        <span className="font-numeric text-[10px] text-[#2a2a2a]">
                          {Number(rp.rating) > 0
                            ? `${(Number(rp.rating) || 0).toFixed(1)} / 5`
                            : `- / 5`}
                        </span>

                      </div>

                      <div className="flex items-start justify-between gap-3 mt-1">

                        <div>

                          <h3 className="font-cormorant-garamond text-2xl text-[#5A121D]">
                            {rp.name}
                          </h3>

                          <p className="font-poppins text-[11px] text-[#2a2a2a] mt-1 leading-relaxed line-clamp-2 break-words">
                            {rp.short_description ??
                              t.relDescFallback}
                          </p>

                        </div>

                        <span className="font-numeric text-[11px] font-medium text-[#5A121D] whitespace-nowrap pt-1">
                          {formatRupiah(
                            rp.price
                          )}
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

      <AnimatePresence>
        {selectedReview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/45 px-4 py-6"
            onClick={() => setSelectedReview(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-[#E8E2D5] bg-[#FFFBEF] p-5 sm:p-6 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelectedReview(null)}
                aria-label={lang === "en" ? "Close" : "Tutup"}
                className="absolute right-4 top-4 rounded-lg p-1.5 text-[#2a2a2a] transition hover:bg-[#F5EFE0] cursor-pointer"
              >
                <X size={18} />
              </button>

              <div className="pr-8">
                <p className="font-poppins text-sm font-semibold text-[#5A121D]">
                  {selectedReview.user_name}
                </p>
                <p className="font-poppins text-[10px] text-[#8C8176] mt-0.5">
                  {formatReviewDate(selectedReview.created_at, lang)}
                </p>
                <div className="flex items-center gap-1 mt-2">
                  <ReviewStars rating={Number(selectedReview.rating) || 0} />
                  <span className="font-poppins text-[10px] text-[#2a2a2a]">
                    {(Number(selectedReview.rating) || 0).toFixed(1)}
                  </span>
                </div>
              </div>

              {selectedReview.title ? (
                <p className="font-cormorant-garamond text-2xl text-[#5A121D] leading-tight mt-4">
                  {selectedReview.title}
                </p>
              ) : null}

              {selectedReview.comment ? (
                <p className="font-poppins text-xs text-[#2a2a2a] leading-relaxed mt-3 whitespace-pre-line">
                  {selectedReview.comment}
                </p>
              ) : null}

              {((selectedReview.photos && selectedReview.photos.length > 0) || selectedReview.video_url) && (
                <div className="mt-4 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/30 p-3">
                  <p className="font-poppins text-[9px] uppercase tracking-[0.15em] text-[#2a2a2a] mb-2">
                    {lang === "en" ? "Review Media" : "Media Ulasan"}
                  </p>
                  <div className={`grid gap-3 ${selectedReview.photos?.length > 0 && selectedReview.video_url ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
                    {selectedReview.photos && selectedReview.photos.length > 0 && (
                      <div className={`grid gap-2 ${selectedReview.video_url ? "grid-cols-2" : "grid-cols-3"}`}>
                        {selectedReview.photos.map((photo, index) => (
                          <button
                            key={`${selectedReview.id}-photo-${index}`}
                            type="button"
                            onClick={() => setPreviewMedia({ type: "image", src: photo })}
                            className="block w-full cursor-pointer"
                          >
                            <img
                              src={photo}
                              alt={`${lang === "en" ? "Review photo" : "Foto ulasan"} ${index + 1}`}
                              className="w-full h-40 sm:h-48 object-cover rounded-lg border border-[#E8E2D5] bg-[#EAE1D0]"
                            />
                          </button>
                        ))}
                      </div>
                    )}

                    {selectedReview.video_url && (
                      <button
                        type="button"
                        onClick={() => setPreviewMedia({ type: "video", src: selectedReview.video_url! })}
                        className="block w-full cursor-pointer"
                      >
                        <video
                          preload="metadata"
                          src={selectedReview.video_url}
                          className="w-full h-40 sm:h-48 object-cover rounded-lg border border-[#E8E2D5] bg-[#EAE1D0] pointer-events-none"
                        />
                      </button>
                    )}
                  </div>
                </div>
              )}

              <p className="inline-flex items-center gap-1.5 font-poppins text-[9px] uppercase tracking-[0.15em] text-[#2a2a2a] mt-4">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C28E62]" />
                {t.purchased} {selectedReview.flower ?? product?.name}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {previewMedia && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 z-[70] flex items-center justify-center p-4"
            onClick={() => setPreviewMedia(null)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(event) => event.stopPropagation()}
              className="relative max-w-4xl w-full max-h-[90vh] flex items-center justify-center"
            >
              <button
                onClick={() => setPreviewMedia(null)}
                className="absolute -top-10 right-0 w-8 h-8 rounded-lg flex items-center justify-center bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                aria-label="Close"
              >
                <X size={18} />
              </button>
              {previewMedia.type === "image" ? (
                <img src={previewMedia.src} alt="Preview media ulasan" className="max-w-full max-h-[85vh] w-auto h-auto object-contain rounded-xl" />
              ) : (
                <video controls autoPlay preload="metadata" src={previewMedia.src} className="max-w-full max-h-[85vh] w-auto h-auto rounded-xl bg-black" />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}
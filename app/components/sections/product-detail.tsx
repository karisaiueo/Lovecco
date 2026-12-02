"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Star,
  X,
} from "lucide-react";

import Button from "../ui/Button";

import { DEFAULT_READY_FORM, getReadyFormConfig } from "../../lib/ready-form";

import type { ReadyFormConfig } from "../../lib/ready-form";

interface Product {
  id: string;
  product_number: number;
  name: string;
  price: string;
  priceValue: number;
  rating: string;
  ratingValue: number;
  rating_count: number;
  description: string;
  longDescription: string;
  image: string;
  category: "bouquets" | "card";
  hasCard: boolean;
  highlights: string[];

  stock?: number;
  sizes: Array<{
    name: string;
    quantity: number;
    stock: number;
    price: number;
  }>;

  category_id?: string | null;

  categories?: {
    name: string;
  } | null;

  is_active?: boolean;
  created_at?: string;
}

type ProductOrder = {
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
};

function ReviewStars({ rating }: { rating: number }) {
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

interface ProductReview {
  id: string;
  user_name: string;
  rating: number;
  title: string | null;
  comment: string | null;
  created_at: string;
  photos: string[];
  video_url: string | null;
  verified: boolean;
  admin_reply: string | null;
}

function formatReviewDate(value: string) {
  const date = new Date(
    value.includes("T") ? value : value.replace(" ", "T") + "Z"
  );

  if (isNaN(date.getTime())) return value;

  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);

  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function ProductOptions({
  product,
  onBuyNow,
  onAddCart,
}: {
  product: Product;
  onBuyNow: (item: ProductOrder) => void;
  onAddCart: (item: ProductOrder) => void;
}) {
  const [readyConfig, setReadyConfig] =
    useState<ReadyFormConfig>(DEFAULT_READY_FORM);

  const [selectedSize, setSelectedSize] = useState(0);
  const [bouquetQuantity, setBouquetQuantity] = useState(1);
  const [useCard, setUseCard] = useState(false);
  const [cardTo, setCardTo] = useState("");
  const [cardFrom, setCardFrom] = useState("");
  const [cardNote, setCardNote] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    getReadyFormConfig().then(setReadyConfig);
  }, []);

  const sizes = useMemo(() => {
    const items = Array.isArray(product.sizes)
      ? product.sizes
      : [];

    if (items.length > 0) return items;

    const min = readyConfig.minQuantity;
    const max = readyConfig.maxQuantity;

    const middle = Math.max(min, Math.round((min + max) / 2));

    return [
      {
        name: "Standard",
        quantity: min,
        stock: Number(product.stock ?? 0),
        price: product.priceValue,
      },
      {
        name: "Deluxe",
        quantity: middle,
        stock: Number(product.stock ?? 0),
        price: product.priceValue,
      },
      {
        name: "Premium",
        quantity: max,
        stock: Number(product.stock ?? 0),
        price: product.priceValue,
      },
    ];
  }, [product.sizes, product.stock, product.priceValue, readyConfig]);

  const currentSize = sizes[selectedSize] ?? sizes[0];

  // Stok dihitung per tangkai (product.stock = jumlah tangkai tersedia).
  // Ketersediaan sebuah size diderivasi dari total tangkai dibagi
  // jumlah tangkai yang dipakai size tersebut.
  const sizeAvailableFor = (size: (typeof sizes)[number]) => {
    const stems = Number(product.stock ?? 0);

    return Number(size.quantity) > 0
      ? Math.floor(stems / Number(size.quantity))
      : stems;
  };

  const currentSizeAvailable = sizeAvailableFor(currentSize);

  // Jumlah buket yang bisa dipilih, dibatasi stok size yang sedang aktif.
  const maxBouquetQuantity = Math.max(1, currentSizeAvailable);

  // Kalau stok size berubah (misalnya pindah produk), jumlah tidak boleh melebihi stok.
  const effectiveBouquetQuantity = Math.min(
    bouquetQuantity,
    maxBouquetQuantity
  );

  const addOnPrice = useCard ? Number(readyConfig.cardPrice) || 0 : 0;

  // Harga yang tampil = harga buket × jumlah buket + tambahan card.
  const bouquetPrice = Number(currentSize?.price ?? product.priceValue);
  const totalPrice = bouquetPrice * effectiveBouquetQuantity + addOnPrice;

  const isOutOfStock =
    Number(product.stock ?? 0) <= 0 || currentSizeAvailable <= 0;

  const decreaseBouquetQuantity = () => {
    setBouquetQuantity(Math.max(1, effectiveBouquetQuantity - 1));
  };

  const increaseBouquetQuantity = () => {
    setBouquetQuantity(
      Math.min(maxBouquetQuantity, effectiveBouquetQuantity + 1)
    );
  };

  const createOrder = (): ProductOrder | null => {
    if (!currentSize) {
      alert("Silakan pilih ukuran terlebih dahulu.");
      return null;
    }

    if (isOutOfStock) {
      return null;
    }

    return {
      cartId: `${product.id}-${Date.now()}`,
      id: product.id,
      name: product.name,
      category: product.description,
      price: Number(currentSize?.price ?? product.priceValue),
      // quantity = jumlah buket yang dibeli (bukan jumlah tangkai).
      quantity: effectiveBouquetQuantity,
      image: product.image,
      readyForm: {
        size: currentSize.name,
        // Jumlah tangkai per buket tetap disimpan terpisah di readyForm.
        quantity: String(currentSize.quantity),
        flower: product.name,
        card: useCard ? "Gunakan Card" : "Tanpa Card",
        wrapping: readyConfig.wrappingNote,
      },
      cardMessage: useCard
        ? [cardTo.trim() ? `Untuk: ${cardTo.trim()}` : "", cardFrom.trim() ? `Dari: ${cardFrom.trim()}` : "", cardNote.trim() ? `Pesan: ${cardNote.trim()}` : ""].filter(Boolean).join("\n")
        : "",
      notes: notes.trim(),
      addOnPrice,
    };
  };

  useEffect(() => {
    if (selectedSize >= sizes.length) {
      setSelectedSize(0);
    }
  }, [sizes.length, selectedSize]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-start">
      {/* IMAGE */}
      <div className="lg:col-span-5">
        <div className="w-full max-w-[520px] mx-auto aspect-[4/5] rounded-xl overflow-hidden bg-[#F0EBDC] border border-[#E8E2D5]">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* PRODUCT INFO */}
      <div className="lg:col-span-7 flex flex-col">
        <span className="inline-block font-poppins text-[10px] uppercase tracking-[0.2em] text-[#2a2a2a] mb-2">
          {product.category === "card"
            ? "Card Collection"
            : "Bouquets Collection"}
        </span>

        <h2 className="font-cormorant-garamond text-4xl sm:text-5xl text-[#5A121D] leading-tight">
          {product.name}
        </h2>

        <div className="flex items-center gap-3 mt-3 flex-wrap">
          <span className="font-numeric text-lg font-semibold text-[#5A121D]">
            {new Intl.NumberFormat("id-ID", {
              style: "currency",
              currency: "IDR",
              minimumFractionDigits: 0,
            }).format(totalPrice)}
          </span>

          <span className="inline-flex items-center gap-1 font-numeric text-xs text-[#2a2a2a]">
            <Star size={13} className="fill-[#C28E62] text-[#C28E62]" />
            {product.rating}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 font-poppins text-[10px] px-2.5 py-1 rounded-full border ${
              Number(product.stock ?? 0) > 0
                ? "text-[#5A121D] border-[#5A121D]/20 bg-[#F5EFE0]/60"
                : "text-[#991B1B] border-[#991B1B]/20 bg-rose-50"
            }`}
          >
            {Number(product.stock ?? 0) > 0
              ? `${Number(product.stock ?? 0)} tersedia`
              : "Stok habis"}
          </span>
        </div>

        <p className="font-poppins text-sm text-[#2a2a2a] mt-5 leading-relaxed max-w-xl whitespace-pre-line break-words">
          {product.longDescription}
        </p>

        {/* SIZE */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <label className="font-poppins text-xs font-semibold text-[#5A121D]">
              Size
            </label>

            <span className="font-poppins text-[9px] text-[#2a2a2a]">
              {currentSize?.quantity ?? 0} tangkai
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {sizes.map((size, index) => {
              const sizeOutOfStock = sizeAvailableFor(size) <= 0;

              return (
                <button
                  key={size.name}
                  type="button"
                  disabled={sizeOutOfStock}
                  onClick={() => {
                    setSelectedSize(index);
                    // Setiap ganti size, jumlah buket kembali ke 1.
                    setBouquetQuantity(1);
                  }}
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    selectedSize === index
                      ? "border-[#5A121D] bg-[#F5EFE0]/60"
                      : "border-[#E8E2D5] bg-[#FFFBEF] hover:border-[#5A121D]/40"
                  } ${sizeOutOfStock ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                  <span className="block font-poppins text-[11px] font-semibold text-[#5A121D]">
                    {size.name}
                  </span>

                  <span className="block font-poppins text-[9px] text-[#2a2a2a] mt-1">
                    {size.quantity} tangkai
                  </span>

<span className="block font-poppins text-[9px] mt-0.5">
                        {sizeOutOfStock ? (
                          <span className="text-[#991B1B]">Stok habis</span>
                        ) : (
                          <span className="text-[#8C8176]">
                            {sizeAvailableFor(size)} tersedia
                          </span>
                        )}
                      </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* QUANTITY */}
        <div className="mt-5">
          <div className="flex items-center justify-between mb-2">
            <label className="font-poppins text-xs font-semibold text-[#5A121D]">
              Jumlah Buket
            </label>

            <span className="font-poppins text-[9px] text-[#2a2a2a]">
              {currentSizeAvailable} buket tersedia
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8E2D5] bg-[#FFFBEF] px-3 py-3">
            <div>
              <p className="font-poppins text-[10px] text-[#2a2a2a]">
                {currentSize?.name ?? "-"} · {currentSize?.quantity ?? 0}{" "}
                tangkai / buket
              </p>

              <p className="font-poppins text-sm font-semibold text-[#5A121D] mt-0.5">
                {new Intl.NumberFormat("id-ID", {
                  style: "currency",
                  currency: "IDR",
                  minimumFractionDigits: 0,
                }).format(totalPrice)}
              </p>
            </div>

            <div className="flex items-center border border-[#5A121D]/30 rounded-xl bg-[#FFFBEF] overflow-hidden">
              <button
                type="button"
                onClick={decreaseBouquetQuantity}
                disabled={isOutOfStock || effectiveBouquetQuantity <= 1}
                aria-label="Kurangi jumlah buket"
                className="p-2 hover:bg-[#5A121D]/10 text-[#5A121D] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Minus size={12} />
              </button>

              <span className="px-4 text-xs font-semibold text-[#5A121D]">
                {effectiveBouquetQuantity}
              </span>

              <button
                type="button"
                onClick={increaseBouquetQuantity}
                disabled={
                  isOutOfStock ||
                  effectiveBouquetQuantity >= maxBouquetQuantity
                }
                aria-label="Tambah jumlah buket"
                className="p-2 hover:bg-[#5A121D]/10 text-[#5A121D] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Plus size={12} />
              </button>
            </div>
          </div>
        </div>

        {/* CARD */}
        <div className="mt-5">
          <div className="flex items-center justify-between mb-2">
            <label className="font-poppins text-xs font-semibold text-[#5A121D]">
              Card
            </label>

            <span className="font-poppins text-[9px] text-[#2a2a2a]">
              + Rp {(Number(readyConfig.cardPrice) || 0).toLocaleString("id-ID")}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setUseCard((value) => !value)}
            className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
              useCard
                ? "border-[#5A121D] bg-[#F5EFE0]/60"
                : "border-[#E8E2D5] bg-[#FFFBEF]"
            }`}
          >
            <span className="font-poppins text-[11px] font-medium text-[#5A121D]">
              {useCard ? "Gunakan Card" : "Tanpa Card"}
            </span>

            <span className="block font-poppins text-[9px] text-[#2a2a2a] mt-0.5">
              {useCard
                ? `+ Rp ${(Number(readyConfig.cardPrice) || 0).toLocaleString("id-ID")}`
                : "Tidak ada tambahan"}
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
                  placeholder="Tulis pesan untuk card..."
                  className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition resize-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* NOTES */}
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Notes (optional)"
          className="w-full mt-3 bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition resize-none"
        />

        {/* BUTTONS */}
        {isOutOfStock ? (
          <p className="font-poppins text-xs text-[#991B1B] mt-6 max-w-xl">
            Maaf, produk ini sedang stok habis. Silakan coba ukuran lain atau
            kunjungi kembali nanti.
          </p>
        ) : null}

        <div className="grid grid-cols-2 gap-3 mt-6 max-w-xl">
          <Button
            variant="outline"
            size="md"
            fullWidth
            disabled={isOutOfStock}
            onClick={() => {
              const item = createOrder();

              if (item) {
                onBuyNow(item);
              }
            }}
            className="!rounded-full"
          >
            Buy Now
            <ArrowRight size={14} />
          </Button>

          <Button
            variant="primary"
            size="md"
            fullWidth
            disabled={isOutOfStock}
            onClick={() => {
              const item = createOrder();

              if (item) {
                onAddCart(item);
              }
            }}
            className="!rounded-full"
          >
            Add Cart +
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ProductDetail() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const productId = searchParams.get("product") ?? "";
  const relatedRef = useRef<HTMLDivElement>(null);

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [selectedReview, setSelectedReview] = useState<ProductReview | null>(null);
  const [previewMedia, setPreviewMedia] = useState<{ type: "image" | "video"; src: string } | null>(null);

  useEffect(() => {
    if (!productId) {
      setProduct(null);
      setRelatedProducts([]);
      setLoading(false);
      setError("ID produk tidak ditemukan.");
      return;
    }

    async function fetchProduct() {
      try {
        setLoading(true);
        setError("");

        const res = await fetch(
          `/api/products/${encodeURIComponent(productId)}`,
          {
            cache: "no-store",
          }
        );

        const text = await res.text();
        let json: any = {};

        try {
          json = text ? JSON.parse(text) : {};
        } catch {
          throw new Error("Response API produk bukan JSON.");
        }

        if (!res.ok) {
          throw new Error(json.error || "Gagal mengambil detail produk.");
        }

        const item = json.data;

        if (!item) {
          throw new Error("Produk tidak ditemukan.");
        }

        const categoryName = String(item.categories?.name ?? "").toLowerCase();

        const productCategory: "bouquets" | "card" =
          categoryName.includes("card") || categoryName.includes("gift")
            ? "card"
            : "bouquets";

        const priceValue = Number(item.price ?? 0);

        const ratingValue = Number(item.rating ?? 0);
        const ratingCount = Number(item.rating_count ?? 0);

        const mappedProduct: Product = {
          id: String(item.id),
          product_number: Number(item.product_number ?? 0),
          name: item.name ?? "Unnamed Product",
          price: "Rp " + priceValue.toLocaleString("id-ID"),
          priceValue,
          rating:
            ratingValue > 0
              ? `${ratingValue.toFixed(1)} / 5`
              : "— / 5",
          ratingValue,
          rating_count: ratingCount,
          description:
            item.short_description ?? item.description ?? "Beautiful floral arrangement",
          longDescription: item.description ?? "Beautiful floral arrangement",
          image: item.image_url ?? "",
          category: productCategory,
          hasCard: productCategory === "card",
          highlights: [],
          sizes: Array.isArray(item.sizes)
            ? item.sizes.map((s: any) => ({
                name: s.name,
                quantity: Number(s.quantity ?? 0),
                stock: Number(s.stock ?? 0),
                price: Number(s.price ?? 0),
              }))
            : [],
          category_id: item.category_id ?? null,
          categories: item.categories ?? null,
          stock: Number(item.stock ?? 0),
          is_active: item.is_active !== false,
          created_at: item.created_at ?? "",
        };

        setProduct(mappedProduct);

        const relatedRes = await fetch("/api/products", {
          cache: "no-store",
        });

        const relatedText = await relatedRes.text();
        let relatedJson: any = {};

        try {
          relatedJson = relatedText ? JSON.parse(relatedText) : {};
        } catch {
          relatedJson = {};
        }

        const apiProducts = Array.isArray(relatedJson.data)
          ? relatedJson.data
          : [];

        const mappedRelated: Product[] = apiProducts
          .filter(
            (p: any) =>
              String(p.id) !== String(item.id) && p.is_active !== false
          )
          .map((p: any) => {
            const relatedCategoryName = String(
              p.categories?.name ?? ""
            ).toLowerCase();

            const relatedCategory: "bouquets" | "card" =
              relatedCategoryName.includes("card") ||
              relatedCategoryName.includes("gift")
                ? "card"
                : "bouquets";

            const relatedPrice = Number(p.price ?? 0);
            const relatedRating = Number(p.rating ?? 0);
            const relatedRatingCount = Number(p.rating_count ?? 0);

            return {
              id: String(p.id),
              product_number: Number(p.product_number ?? 0),
              name: p.name ?? "Unnamed Product",
              price: "Rp " + relatedPrice.toLocaleString("id-ID"),
              priceValue: relatedPrice,
              rating:
                relatedRating > 0
                  ? `${relatedRating.toFixed(1)} / 5`
                  : "— / 5",
              ratingValue: relatedRating,
              rating_count: relatedRatingCount,
              description:
                p.short_description ?? "Beautiful floral arrangement",
              longDescription: p.description ?? "Beautiful floral arrangement",
              image: p.image_url ?? "",
              category: relatedCategory,
              hasCard: relatedCategory === "card",
              highlights: [],
              sizes: Array.isArray(p.sizes)
                ? p.sizes.map((s: any) => ({
                    name: s.name,
                    quantity: Number(s.quantity ?? 0),
                    stock: Number(s.stock ?? 0),
                    price: Number(s.price ?? 0),
                  }))
                : [],
              category_id: p.category_id ?? null,
              categories: p.categories ?? null,
              stock: Number(p.stock ?? 0),
              is_active: p.is_active !== false,
              created_at: p.created_at ?? "",
            };
          });

        setRelatedProducts(
          mappedRelated.filter((p) => p.category === mappedProduct.category)
        );
      } catch (err: any) {
        console.error("Gagal mengambil detail produk:", err);

        setProduct(null);
        setRelatedProducts([]);

        setError(err?.message || "Gagal mengambil detail produk.");
      } finally {
        setLoading(false);
      }
    }

    fetchProduct();
  }, [productId]);

  // ======================================================
  // AMBIL ULASAN PUBLISHED (REAL) UNTUK TESTIMONIES
  // ======================================================
  useEffect(() => {
    if (!productId) {
      setReviews([]);
      setReviewsLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchReviews() {
      try {
        setReviewsLoading(true);

        const res = await fetch(
          `/api/products/${encodeURIComponent(productId)}/reviews`,
          { cache: "no-store" }
        );

        const text = await res.text();
        let json: any = {};

        try {
          json = text ? JSON.parse(text) : {};
        } catch {
          json = {};
        }

        const rawReviews = Array.isArray(json.data) ? json.data : [];

        const mappedReviews: ProductReview[] = rawReviews
          .filter((r: any) => r && r.rating)
          .map((r: any) => ({
            id: String(r.id ?? ""),
            user_name: r.user_name ?? "Pelanggan",
            rating: Number(r.rating ?? 0),
            title: r.title ?? null,
            comment: r.comment ?? "",
            created_at: r.created_at ?? "",
            photos: Array.isArray(r.photos) ? r.photos : [],
            video_url: r.video_url ?? null,
            verified: Boolean(r.verified_purchase),
            admin_reply: typeof r.admin_reply === "string" ? r.admin_reply : null,
          }));

        if (!cancelled) {
          setReviews(mappedReviews);
        }
      } catch (err) {
        console.error("Gagal mengambil ulasan produk:", err);

        if (!cancelled) {
          setReviews([]);
        }
      } finally {
        if (!cancelled) {
          setReviewsLoading(false);
        }
      }
    }

    fetchReviews();

    return () => {
      cancelled = true;
    };
  }, [productId]);

  const reviewStats = useMemo(() => {
    const count = reviews.length;

    const average = count
      ? (
          reviews.reduce((sum, review) => sum + review.rating, 0) / count
        ).toFixed(1)
      : "0.0";

    const distribution = Array.from({ length: 5 }).map((_, index) => {
      const star = 5 - index;
      const starCount = reviews.filter(
        (review) => review.rating === star
      ).length;
      const percent = count ? Math.round((starCount / count) * 100) : 0;

      return { star, count: starCount, percent };
    });

    return { count, average, distribution };
  }, [reviews]);

  const handleBuyNow = (item: ProductOrder) => {
    localStorage.setItem("lovecco-buynow", JSON.stringify(item));
    router.push("/?tab=checkout");
  };

  const handleAddCart = (item: ProductOrder) => {
    const saved = localStorage.getItem("lovecco-cart");
    let cartItems: ProductOrder[] = [];

    try {
      const parsed = saved ? JSON.parse(saved) : [];
      cartItems = Array.isArray(parsed) ? parsed : [];
    } catch {
      cartItems = [];
    }

    localStorage.setItem("lovecco-cart", JSON.stringify([...cartItems, item]));
    router.push("/?tab=cart");
  };

  const scrollRelated = (direction: "left" | "right") => {
    if (!relatedRef.current) {
      return;
    }

    relatedRef.current.scrollBy({
      left: direction === "right" ? 360 : -360,
      behavior: "smooth",
    });
  };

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
        {loading ? (
          <div className="border border-[#E8E2D5] bg-[#F5EFE0]/50 rounded-2xl p-8 text-center">
            <p className="font-poppins text-xs text-[#2a2a2a]">
              Loading product...
            </p>
          </div>
        ) : !product ? (
          <div className="border border-[#E8E2D5] bg-[#F5EFE0]/50 rounded-2xl p-8 text-center">
            <p className="font-poppins text-xs text-[#2a2a2a]">
              {error || "Produk tidak ditemukan."}
            </p>
          </div>
        ) : (
          <>
            <ProductOptions
              product={product}
              onBuyNow={handleBuyNow}
              onAddCart={handleAddCart}
            />

            {/* TESTIMONIES */}
            <div className="mt-16">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-cormorant-garamond text-3xl sm:text-4xl font-semibold text-[#2A1A15]">
                  Testimonies
                </h2>

                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/?tab=reviews&product=${encodeURIComponent(
                        String(product.id)
                      )}`
                    )
                  }
                  className="inline-flex items-center gap-1 font-poppins text-xs text-[#2a2a2a] hover:text-[#5A121D] transition cursor-pointer"
                >
                  View All
                  <ArrowRight size={12} />
                </button>
              </div>

              <div className="bg-[#F5EFE0]/40 border border-[#E8E2D5] rounded-2xl overflow-hidden">
                <div className="px-6 sm:px-8 py-5 border-b border-[#E8E2D5]">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
                    <div className="flex items-center gap-3">
                      <span className="font-cormorant-garamond text-5xl text-[#5A121D] leading-none">
                        {reviewStats.average}
                      </span>

                      <div>
                        <ReviewStars
                          rating={Math.round(Number(reviewStats.average))}
                        />
                        <p className="font-poppins text-[10px] text-[#2a2a2a] mt-1">
                          Based on {reviewStats.count} customer reviews
                        </p>
                      </div>
                    </div>

                    <div className="hidden sm:block w-px h-10 bg-[#E8E2D5]" />

                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        {reviewStats.distribution.map((item) => (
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
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-6 sm:p-8">
                  {reviewsLoading ? (
                    <p className="font-poppins text-xs text-[#2a2a2a]">
                      Loading reviews...
                    </p>
                  ) : reviews.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {reviews.slice(0, 3).map((review) => (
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
                              <p className="font-poppins text-[10px] text-[#2a2a2a] mt-0.5">
                                {formatReviewDate(review.created_at)}
                              </p>
                              {review.verified && (
                                <p className="font-poppins text-[9px] text-[#1F5434] mt-0.5">
                                  Pembelian Terverifikasi
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              <ReviewStars rating={review.rating} />
                              <span className="font-poppins text-[9px] text-[#2a2a2a]">
                                {review.rating},0
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 mt-4">
                            <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#EAE1D0] shrink-0">
                              <img
                                src={product.image || `${review.id}-placeholder`}
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            </div>

                            <div className="min-w-0">
                              <p className="font-poppins text-[9px] uppercase tracking-[0.15em] text-[#2a2a2a]">
                                Purchased
                              </p>
                              <p className="font-cormorant-garamond text-lg text-[#5A121D] leading-tight truncate">
                                {product.name}
                              </p>
                            </div>
                          </div>

                          {(review.photos.length > 0 || review.video_url) && (
                            <div className="mt-3 rounded-lg border border-[#E8E2D5] bg-[#F5EFE0]/30 p-2">
                              <div className={`grid gap-2 ${review.photos.length > 0 && review.video_url ? "grid-cols-2" : "grid-cols-1"}`}>
                                {review.photos.length > 0 && (
                                  <div className={`grid gap-2 ${review.video_url ? "grid-cols-1" : "grid-cols-2"}`}>
                                    {review.photos.slice(0, 2).map((photo, index) => (
                                      <button
                                        key={`${review.id}-photo-${index}`}
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); setPreviewMedia({ type: "image", src: photo }); }}
                                        className="block w-full cursor-pointer"
                                      >
                                        <img
                                          src={photo}
                                          alt={`Foto ulasan ${index + 1}`}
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
                          )}

                          <p className="font-poppins text-xs text-[#2a2a2a] leading-relaxed mt-4 line-clamp-4">
                            {review.comment}
                          </p>
                          <p className="font-poppins text-[10px] text-[#5A121D] mt-2 underline underline-offset-2">
                            Lihat ulasan lengkap
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="font-poppins text-xs text-[#2a2a2a] text-center py-6">
                      Belum ada ulasan. Jadilah yang pertama!
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* YOU MAY ALSO ADORE */}
            {(() => {
              const adoreProducts = relatedProducts;

              return (
                <div className="mt-16">
                  <div className="flex items-end justify-between gap-4 mb-6">
                    <div>
                      <span className="font-poppins text-[10px] uppercase tracking-[0.2em] text-[#2a2a2a]">
                        Continue Exploring
                      </span>

                      <h2 className="font-cormorant-garamond text-3xl sm:text-4xl text-[#5A121D] mt-1">
                        You May Also Adore
                      </h2>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => scrollRelated("left")}
                        className="w-9 h-9 rounded-full border border-[#E8E2D5] bg-[#FFFBEF] text-[#5A121D] flex items-center justify-center hover:bg-[#F0EBDC] transition cursor-pointer"
                        aria-label="Previous products"
                      >
                        <ChevronLeft size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() => scrollRelated("right")}
                        className="w-9 h-9 rounded-full border border-[#E8E2D5] bg-[#FFFBEF] text-[#5A121D] flex items-center justify-center hover:bg-[#F0EBDC] transition cursor-pointer"
                        aria-label="Next products"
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
{adoreProducts.map((rp) => {
                      return (
                        <button
                          key={rp.id}
                          type="button"
                          onClick={() => {
                            router.push(
                              `/?tab=detail&product=${encodeURIComponent(
                                String(rp.id)
                              )}`
                            );
                          }}
                          className="
                            group
                            w-[260px]
                            sm:w-[285px]
                            md:w-[300px]
                            shrink-0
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
                          <div className="relative w-full h-[270px] overflow-hidden bg-[#EAE1D0]">
                            <img
                              src={rp.image}
                              alt={rp.name}
                              className="w-full h-full object-cover transition duration-700 group-hover:scale-[1.04]"
                            />

                            <span className="pointer-events-none absolute bottom-3 right-3 px-4 py-2 rounded-full bg-[#5A121D] text-[#FFFBEF] text-[10px] font-poppins font-medium opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition duration-300">
                              View Product
                            </span>
                          </div>

                          <div className="p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 mb-1">
                                  <ReviewStars
                                    rating={Math.round(rp.ratingValue)}
                                  />
                                  <span className="font-numeric text-[10px] text-[#2a2a2a]">
                                    {rp.rating}
                                  </span>
                                </div>

                                <h3 className="font-cormorant-garamond text-2xl text-[#5A121D]">
                                  {rp.name}
                                </h3>

                                <p className="font-poppins text-[11px] text-[#2a2a2a] mt-1 leading-relaxed line-clamp-2 break-words">
                                  {rp.description}
                                </p>
                              </div>

                              <span className="font-numeric text-[11px] font-medium text-[#5A121D] whitespace-nowrap pt-1">
                                {rp.price}
                              </span>
                            </div>

                            <div className="mt-4 inline-flex items-center gap-1 font-poppins text-[9px] uppercase tracking-[0.15em] text-[#5A121D] border-b border-[#5A121D]/40 pb-1">
                              View Product
                              <ArrowRight size={11} />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </>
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
                aria-label="Tutup"
                className="absolute right-4 top-4 rounded-lg p-1.5 text-[#2a2a2a] transition hover:bg-[#F5EFE0] cursor-pointer"
              >
                <X size={18} />
              </button>

              <div className="pr-8">
                <p className="font-poppins text-sm font-semibold text-[#5A121D]">
                  {selectedReview.user_name}
                </p>
                <p className="font-poppins text-[10px] text-[#2a2a2a] mt-0.5">
                  {formatReviewDate(selectedReview.created_at)}
                </p>
                {selectedReview.verified && (
                  <p className="font-poppins text-[9px] text-[#1F5434] mt-0.5">
                    Pembelian Terverifikasi
                  </p>
                )}
                <div className="flex items-center gap-1 mt-2">
                  <ReviewStars rating={selectedReview.rating} />
                  <span className="font-poppins text-[10px] text-[#2a2a2a]">
                    {selectedReview.rating},0
                  </span>
                </div>
              </div>

              <p className="font-poppins text-xs text-[#2a2a2a] leading-relaxed mt-4 whitespace-pre-line">
                {selectedReview.comment}
              </p>

              {(selectedReview.photos.length > 0 || selectedReview.video_url) && (
                <div className="mt-4 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/30 p-3">
                  <p className="font-poppins text-[9px] uppercase tracking-[0.15em] text-[#2a2a2a] mb-2">
                    Media ulasan
                  </p>
                  <div className={`grid gap-3 ${selectedReview.photos.length > 0 && selectedReview.video_url ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
                    {selectedReview.photos.length > 0 && (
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
                              alt={`Foto ulasan ${index + 1}`}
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

              {selectedReview.admin_reply && (
                <div className="mt-4 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/60 p-4">
                  <p className="font-poppins text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5A121D] mb-1">
                    Balasan Toko
                  </p>
                  <p className="font-poppins text-xs text-[#2a2a2a] leading-relaxed whitespace-pre-line">
                    {selectedReview.admin_reply}
                  </p>
                </div>
              )}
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

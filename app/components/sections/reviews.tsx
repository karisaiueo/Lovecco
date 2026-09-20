"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown, Loader2, Star } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useLang } from "../../lib/lang";

interface ProductReview {
  id: string;
  name: string;
  date: string;
  product: string;
  rating: number;
  comment: string;
  size: string;
  flower: string;
  color: string;
  card: string;
  photos: string[];
  adminReply?: string | null;
  adminReplyDate?: string | null;
}

const dict = {
  id: {
    verifiedBuyer: "Pembeli Terverifikasi",
    reviewPhotoAlt: "Foto ulasan",
    noPhoto: "Tidak ada foto dari pembeli",
    purchased: "Produk yang Dibeli",
    sizeLabel: "Ukuran",
    flowerLabel: "Bunga",
    colorLabel: "Warna",
    cardLabel: "Kartu",
    adminLabel: "Admin",
    feedbackBadge: "Masukan Pelanggan",
    reviewsTitle: "Ulasan Pelanggan",
    descProductA: "Lihat pengalaman pelanggan yang membeli ",
    descProductB: ", termasuk pilihan bunga, ukuran, warna, dan card.",
    descFallback:
      "Lihat pengalaman pelanggan setelah menerima rangkaian bunga dari Lovecco.",
    avgRating: "Rata-rata Rating",
    basedOnA: "Berdasarkan",
    basedOnB: "ulasan",
    breakdownTitle: "Rincian Rating",
    listTitle: "Daftar Ulasan",
    showingA: "Menampilkan",
    showingB: "ulasan pelanggan",
    filterAll: "Semua",
    star: "Bintang",
    sortNewest: "Terbaru",
    sortHighest: "Rating Tertinggi",
    loading: "Memuat ulasan...",
    noReviews: "Belum ada ulasan untuk pilihan ini.",
    noCard: "Tanpa Card",
  },
  en: {
    verifiedBuyer: "Verified Buyer",
    reviewPhotoAlt: "Review photo",
    noPhoto: "No photo from buyer",
    purchased: "Purchased",
    sizeLabel: "Size",
    flowerLabel: "Flower",
    colorLabel: "Color",
    cardLabel: "Card",
    adminLabel: "Admin",
    feedbackBadge: "Customer Feedback",
    reviewsTitle: "Customer Reviews",
    descProductA: "See what customers who bought ",
    descProductB:
      " experienced, including their flower choice, size, color, and card.",
    descFallback:
      "See what customers experienced after receiving a flower arrangement from Lovecco.",
    avgRating: "Average Rating",
    basedOnA: "Based on",
    basedOnB: "reviews",
    breakdownTitle: "Ratings Breakdown",
    listTitle: "Review List",
    showingA: "Showing",
    showingB: "customer reviews",
    filterAll: "All",
    star: "Star",
    sortNewest: "Newest",
    sortHighest: "Highest Rated",
    loading: "Loading reviews...",
    noReviews: "No reviews yet for this selection.",
    noCard: "No Card",
  },
};

function ReviewStars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          size={size}
          className={
            index < rating
              ? "fill-[#C28E62] text-[#C28E62]"
              : "fill-transparent text-[#E8E2D5]"
          }
        />
      ))}
    </div>
  );
}

function formatDate(value: string, locale: "id" | "en" = "id") {
  const date = new Date(value.includes("T") ? value : value.replace(" ", "T") + "Z");
  return date.toLocaleDateString(locale === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function ReviewCard({ review }: { review: ProductReview }) {
  const { lang } = useLang();
  const t = dict[lang];
  const reviewPhoto = review.photos?.[0];
  const initials = review.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <article className="my-5 rounded-2xl border border-[#E8E2D5] bg-[#FFFBEF] overflow-hidden">
      <div className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full overflow-hidden bg-[#EAE1D0] border border-[#E8E2D5] shrink-0 flex items-center justify-center">
              <span className="font-poppins text-xs font-semibold text-[#5A121D]">{initials}</span>
            </div>
            <div>
              <p className="font-poppins text-sm font-semibold text-[#2a2a2a]">{review.name}</p>
              <p className="font-poppins text-[10px] text-[#2a2a2a] mt-0.5">{t.verifiedBuyer}</p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="flex items-center gap-2 justify-end">
              <ReviewStars rating={review.rating} />
              <span className="font-poppins text-[10px] text-[#2a2a2a]">{review.rating}.0</span>
            </div>
            <p className="font-poppins text-[10px] text-[#2a2a2a] mt-1">{review.date}</p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/45 p-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden bg-[#EAE1D0] shrink-0 border border-[#E8E2D5]">
              {reviewPhoto ? (
                <img src={reviewPhoto} alt={`${t.reviewPhotoAlt} ${review.name}`} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center px-2 text-center">
                  <span className="font-poppins text-[9px] text-[#8C8176]">{t.noPhoto}</span>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-poppins text-[9px] uppercase tracking-[0.18em] text-[#2a2a2a]">{t.purchased}</p>
              <h3 className="font-cormorant-garamond text-2xl text-[#5A121D] leading-tight mt-0.5">{review.product}</h3>

              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-x-5 gap-y-3">
                <div>
                  <span className="font-poppins text-[9px] text-[#2a2a2a]">{t.sizeLabel}</span>
                  <p className="font-poppins text-[10px] font-medium text-[#5A121D] mt-0.5">{review.size}</p>
                </div>
                <div>
                  <span className="font-poppins text-[9px] text-[#2a2a2a]">{t.flowerLabel}</span>
                  <p className="font-poppins text-[10px] font-medium text-[#5A121D] mt-0.5">{review.flower}</p>
                </div>
                <div>
                  <span className="font-poppins text-[9px] text-[#2a2a2a]">{t.colorLabel}</span>
                  <p className="font-poppins text-[10px] font-medium text-[#5A121D] mt-0.5">{review.color}</p>
                </div>
                <div>
                  <span className="font-poppins text-[9px] text-[#2a2a2a]">{t.cardLabel}</span>
                  <p className="font-poppins text-[10px] font-medium text-[#5A121D] mt-0.5">{review.card}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {review.comment && (
          <p className="font-poppins text-sm text-[#2a2a2a] leading-relaxed mt-5">{review.comment}</p>
        )}

        {review.adminReply && (
          <div className="mt-5 ml-0 sm:ml-8 rounded-xl border border-[#E8E2D5] bg-white/60 px-4 py-4 sm:px-5">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#5A121D] text-white flex items-center justify-center shrink-0">
                <span className="font-poppins text-[9px] font-semibold">L</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-poppins text-xs font-semibold text-[#2a2a2a]">Lovecco</p>
                  <span className="font-poppins text-[9px] text-[#8C8176]">{t.adminLabel}</span>
                  {review.adminReplyDate && (
                    <span className="font-poppins text-[9px] text-[#8C8176]">• {review.adminReplyDate}</span>
                  )}
                </div>
                <p className="font-poppins text-xs text-[#2a2a2a] leading-relaxed mt-2">
                  {review.adminReply}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export default function Reviews() {
  const { lang } = useLang();
  const t = dict[lang];
  const searchParams = useSearchParams();
  const productId = searchParams.get("product") ?? "";
  const [filter, setFilter] = useState<number | "all">("all");
  const [sort, setSort] = useState<"newest" | "highest">("newest");
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [productName, setProductName] = useState("");
  const [average, setAverage] = useState("0.0");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!productId) {
      setLoading(false);
      setReviews([]);
      setProductName("");
      setAverage("0.0");
      return;
    }

    let cancelled = false;

    const loadReviews = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/products/${productId}/reviews`, { cache: "no-store" });
        const result = await response.json().catch(() => null);

        if (cancelled) return;

        if (!response.ok) {
          setReviews([]);
          setProductName("");
          setAverage("0.0");
          return;
        }

        setProductName(result.product_name ?? "");
        setAverage(result.stats?.average ?? "0.0");
        setReviews(
          (result.data ?? []).map((review: any) => ({
            id: review.id,
            name: review.user_name,
            date: formatDate(review.created_at, lang),
            product: result.product_name ?? "",
            rating: review.rating,
            comment: review.comment ?? "",
            size: review.size || "-",
            flower: review.flower || "-",
            color: review.color || "-",
            card: review.card ?? t.noCard,
            photos: review.photos ?? [],
            adminReply: review.admin_reply,
            adminReplyDate: review.admin_reply_at
              ? formatDate(review.admin_reply_at, lang)
              : null,
          }))
        );
      } catch (error) {
        console.error("PRODUCT_REVIEWS_LOAD_ERROR", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadReviews();

    return () => {
      cancelled = true;
    };
  }, [productId]);

  const filteredReviews = useMemo(() => {
    const base = reviews;
    const filtered = filter === "all" ? [...base] : base.filter((review) => review.rating === filter);
    return filtered.sort((a, b) =>
      sort === "highest" ? b.rating - a.rating : 0
    );
  }, [filter, reviews, sort]);

  const ratingsCount = (star: number) => reviews.filter((review) => review.rating === star).length;

  return (
    <main className="w-full min-h-screen bg-[#FFFBEF] text-[#2a2a2a] font-poppins">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-20">

        <header className="mb-9">
          <span className="text-[10px] uppercase tracking-[0.22em] text-[#2a2a2a]">{t.feedbackBadge}</span>
          <h2 className="font-cormorant-garamond text-5xl sm:text-6xl text-[#5A121D] leading-none mt-2">{t.reviewsTitle}</h2>
          <p className="text-sm text-[#2a2a2a] leading-relaxed mt-4 max-w-2xl">
            {productName
              ? `${t.descProductA}${productName}${t.descProductB}`
              : t.descFallback}
          </p>
        </header>

        <section className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 mb-8">
          <div className="border border-[#E8E2D5] bg-[#F5EFE0]/40 rounded-2xl p-6">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#2a2a2a]">{t.avgRating}</p>
            <div className="flex items-end gap-3 mt-2">
              <span className="font-cormorant-garamond text-6xl leading-none text-[#5A121D]">{average}</span>
              <span className="text-[10px] mb-1 text-[#2a2a2a]">/ 5</span>
            </div>
            <div className="mt-3"><ReviewStars rating={Math.round(Number(average))} size={15} /></div>
            <p className="text-[10px] text-[#2a2a2a] mt-2">{t.basedOnA} {reviews.length} {t.basedOnB}</p>
          </div>

          <div className="border border-[#E8E2D5] bg-[#F5EFE0]/40 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-cormorant-garamond text-2xl text-[#5A121D]">{t.breakdownTitle}</h2>
              {productName && <span className="text-[9px] uppercase tracking-[0.12em] text-[#2a2a2a]">{productName}</span>}
            </div>
            <div className="space-y-2.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = ratingsCount(star);
                const percent = reviews.length ? Math.round((count / reviews.length) * 100) : 0;
                return (
                  <button key={star} type="button" onClick={() => setFilter(star)} className="w-full flex items-center gap-2 cursor-pointer group">
                    <span className="text-[10px] w-3">{star}</span>
                    <Star size={10} className="fill-[#C28E62] text-[#C28E62]" />
                    <div className="flex-1 h-1.5 rounded-full bg-[#E8E2D5] overflow-hidden">
                      <div className="h-full bg-[#C28E62] rounded-full" style={{ width: `${percent}%` }} />
                    </div>
                    <span className="text-[9px] w-8 text-right">{percent}%</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="border border-[#E8E2D5] bg-[#F5EFE0]/30 rounded-2xl overflow-hidden">
          <div className="px-5 sm:px-7 py-5 border-b border-[#E8E2D5] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-cormorant-garamond text-3xl text-[#5A121D]">{t.listTitle}</h2>
              <p className="text-[10px] text-[#2a2a2a] mt-1">{t.showingA} {filteredReviews.length} {t.showingB}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setFilter("all")} className={`px-3 py-1.5 rounded-full border text-[9px] transition cursor-pointer ${filter === "all" ? "bg-[#5A121D] text-white border-[#5A121D]" : "border-[#E8E2D5] text-[#2a2a2a] hover:border-[#5A121D]/40"}`}>{t.filterAll}</button>
                {[5, 4, 3, 2, 1].map((star) => (
                  <button key={star} type="button" onClick={() => setFilter(star)} className={`px-3 py-1.5 rounded-full border text-[9px] transition cursor-pointer ${filter === star ? "bg-[#5A121D] text-white border-[#5A121D]" : "border-[#E8E2D5] text-[#2a2a2a] hover:border-[#5A121D]/40"}`}>{star} {t.star}</button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSort((value) => value === "newest" ? "highest" : "newest")}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#E8E2D5] text-[9px] text-[#2a2a2a] cursor-pointer hover:border-[#5A121D]/40 transition"
              >
                {sort === "newest" ? t.sortNewest : t.sortHighest}
                <ChevronDown size={11} />
              </button>
            </div>
          </div>

          <div className="px-5 sm:px-7">
            {loading ? (
              <div className="py-16 text-center flex items-center justify-center gap-2 text-sm text-[#2a2a2a]">
                <Loader2 size={16} className="animate-spin text-[#5A121D]" />
                {t.loading}
              </div>
            ) : (
              <>
                {filteredReviews.map((review) => <ReviewCard key={review.id} review={review} />)}
                {filteredReviews.length === 0 && (
                  <div className="py-16 text-center">
                    <p className="text-sm text-[#2a2a2a]">{t.noReviews}</p>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
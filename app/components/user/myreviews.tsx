"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star, MessageCircle, X } from "lucide-react";

import { useLang } from "../../lib/lang";

interface ReviewItem {
  id: string;
  productName: string;
  date: string;
  rating: number;
  review: string;
  image: string;
  photoUrl: string | null;
  videoUrl: string | null;
  reply?: string;
}

interface ReviewInput {
  id: string;
  product_name: string;
  image_url: string;
  rating: number;
  review: string;
  date: string;
  status: string;
  photo_url: string | null;
  video_url: string | null;
  canEdit: boolean;
  edit_count: number;
}

interface MyReviewsProps {
  searchQuery?: string;
}

const dict = {
  id: {
    loadingTitle: "Memuat ulasan...",
    loadingSub: "Mengambil data ulasan dari server.",
    reviewedOn: "Direview pada",
    photoLabel: "Foto Ulasan",
    videoLabel: "Video Ulasan",
    replyFrom: "Balasan dari Lovecco",
    emptyTitle: "Tidak ada ulasan",
    emptySearch: "Tidak ada ulasan yang sesuai dengan pencarianmu.",
    emptyNone:
      "Kamu belum menulis ulasan. Tulis ulasan lewat halaman pesananmu yang sudah selesai!",
    mediaLabel: "Media Ulasan",
  },
  en: {
    loadingTitle: "Loading reviews...",
    loadingSub: "Fetching review data from the server.",
    reviewedOn: "Reviewed on",
    photoLabel: "Review Photo",
    videoLabel: "Review Video",
    replyFrom: "Reply from Lovecco",
    emptyTitle: "No reviews found",
    emptySearch: "No reviews match your search.",
    emptyNone:
      "You haven't written any reviews yet. Write a review from your completed orders page!",
    mediaLabel: "Review Media",
  },
};

function formatDate(value: string) {
  const date = new Date(value.includes("T") ? value : value.replace(" ", "T") + "Z");
  if (isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function MyReviews({
  searchQuery = "",
}: MyReviewsProps) {
  const { lang } = useLang();
  const t = dict[lang];

  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewMedia, setPreviewMedia] = useState<{ type: "image" | "video"; src: string } | null>(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/user/reviews", { cache: "no-store" });
      const json = await res.json().catch(() => null);

      if (!res.ok || !Array.isArray(json?.data)) {
        throw new Error(json?.message || "Gagal mengambil ulasan.");
      }

      setReviews(
        (json.data as ReviewInput[]).map((review) => ({
          id: review.id,
          productName: review.product_name,
          date: formatDate(review.date),
          rating: review.rating,
          review: review.review,
          image:
            review.image_url ||
            "https://i.pinimg.com/736x/4b/ae/27/4bae27ceae3d189d6dc78b00647d99c3.jpg",
          photoUrl: review.photo_url ?? null,
          videoUrl: review.video_url ?? null,
          reply: typeof (review as { reply?: unknown }).reply === "string" ? (review as { reply?: string }).reply : undefined,
        }))
      );
    } catch (error) {
      console.error("MY_REVIEWS_LOAD_ERROR", error);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const filteredReviews = reviews.filter((review) => {
    const keyword = searchQuery.toLowerCase();
    return (
      review.productName.toLowerCase().includes(keyword) ||
      review.review.toLowerCase().includes(keyword) ||
      review.date.toLowerCase().includes(keyword)
    );
  });

  return (
    <div>
      {loading ? (
        <div className="bg-[#F5EFE0]/50 border border-[#E8E2D5] rounded-2xl p-12 text-center">
          <p className="font-cormorant-garamond text-2xl text-[#5A121D]">
            {t.loadingTitle}
          </p>
          <p className="font-poppins text-xs text-[#6B625E] mt-1">
            {t.loadingSub}
          </p>
        </div>
      ) : filteredReviews.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <AnimatePresence mode="popLayout">
            {filteredReviews.map((review, index) => (
              <motion.div
                key={review.id}
                layout
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.3, delay: index * 0.04 }}
                className="bg-[#F5EFE0]/40 border border-[#E8E2D5] rounded-2xl p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0">
                      <h3 className="font-cormorant-garamond text-xl text-[#5A121D] leading-tight truncate">
                        {review.productName}
                      </h3>
                      <p className="font-poppins text-[10px] text-[#6B625E] mt-0.5">
                        {t.reviewedOn} {review.date}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={13}
                          strokeWidth={1.8}
                          className={star <= review.rating ? "fill-[#C28E62] text-[#C28E62]" : "text-[#D7CFC4]"}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="font-poppins text-xs leading-relaxed text-[#2a2a2a] mb-3 line-clamp-4">
                    {review.review}
                  </p>

                  {(review.photoUrl || review.videoUrl) && (
                    <div className="rounded-xl border border-[#E8E2D5] bg-[#FFFBEF]/60 p-2.5 mb-3">
                      <p className="font-poppins text-[10px] font-medium text-[#5A121D] mb-2">{t.mediaLabel}</p>
                      <div className={`grid gap-2 ${review.photoUrl && review.videoUrl ? "grid-cols-2" : "grid-cols-1"}`}>
                        {review.photoUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewMedia({ type: "image", src: review.photoUrl! })}
                            className="block w-full cursor-pointer"
                          >
                            <img
                              src={review.photoUrl}
                              alt={review.productName}
                              className="w-full h-32 sm:h-36 object-cover rounded-lg border border-[#E8E2D5] bg-[#EAE1D0]"
                            />
                          </button>
                        )}
                        {review.videoUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewMedia({ type: "video", src: review.videoUrl! })}
                            className="block w-full cursor-pointer"
                          >
                            <video
                              preload="metadata"
                              src={review.videoUrl}
                              className="w-full h-32 sm:h-36 object-cover rounded-lg border border-[#E8E2D5] bg-[#EAE1D0] pointer-events-none"
                            />
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {review.reply && (
                    <div className="mb-3 p-2.5 bg-[#EFE9D9]/70 border-l-2 border-[#5A121D] rounded-r-xl">
                      <div className="flex items-center gap-1.5 mb-1">
                        <MessageCircle size={12} className="text-[#5A121D]" />
                        <span className="font-poppins text-[10px] font-semibold text-[#5A121D]">{t.replyFrom}</span>
                      </div>
                      <p className="font-poppins text-[11px] leading-relaxed text-[#2a2a2a] line-clamp-3">
                        {review.reply}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5 p-2 bg-[#F5EFE0]/80 border border-[#E8E2D5]/70 rounded-xl mt-auto">
                  <img
                    src={review.image}
                    alt={review.productName}
                    className="w-8 h-8 rounded-lg object-cover border border-[#E8E2D5] bg-[#EAE1D0]"
                  />
                  <div className="min-w-0">
                    <p className="font-poppins text-[9px] text-[#2a2a2a] uppercase tracking-wider">
                      {lang === "en" ? "Product" : "Produk"}
                    </p>
                    <p className="font-poppins text-xs font-medium text-[#5A121D] truncate">{review.productName}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="bg-[#F5EFE0]/50 border border-[#E8E2D5] rounded-2xl p-12 text-center">
          <p className="font-cormorant-garamond text-2xl text-[#5A121D]">
            {t.emptyTitle}
          </p>
          <p className="font-poppins text-xs text-[#6B625E] mt-1">
            {searchQuery ? t.emptySearch : t.emptyNone}
          </p>
        </div>
      )}

      <AnimatePresence>
        {previewMedia && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4"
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
                <img
                  src={previewMedia.src}
                  alt="Preview media ulasan"
                  className="max-w-full max-h-[85vh] w-auto h-auto object-contain rounded-xl"
                />
              ) : (
                <video
                  controls
                  autoPlay
                  preload="metadata"
                  src={previewMedia.src}
                  className="max-w-full max-h-[85vh] w-auto h-auto rounded-xl bg-black"
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

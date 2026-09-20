"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Star,
  Pencil,
  Trash2,
  MessageCircle,
  Check,
  X,
} from "lucide-react";

import { useLang } from "../../lib/lang";

interface ReviewItem {
  id: string;
  productName: string;
  date: string;
  rating: number;
  review: string;
  image: string;
  reply?: string;
  canEdit: boolean;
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
    ratingLabel: "Rating",
    yourReviewLabel: "Ulasan Anda",
    saving: "Menyimpan...",
    save: "Simpan Ulasan",
    cancel: "Batal",
    editOnceHint:
      "Kamu hanya memiliki satu kesempatan untuk mengedit ulasan ini.",
    editBtn: "Edit",
    deleting: "Menghapus...",
    deleteBtn: "Hapus",
    replyFrom: "Balasan dari Lovecco",
    emptyTitle: "Tidak ada ulasan",
    emptySearch: "Tidak ada ulasan yang sesuai dengan pencarianmu.",
    emptyNone:
      "Kamu belum menulis ulasan. Tulis ulasan lewat halaman pesananmu yang sudah selesai!",
    editFailed: "Gagal mengedit ulasan.",
    editFailedRetry: "Gagal mengedit ulasan. Silakan coba lagi.",
    deleteConfirm: "Hapus ulasan ini?",
    deleteFailed: "Gagal menghapus ulasan.",
    deleteFailedRetry: "Gagal menghapus ulasan. Silakan coba lagi.",
  },
  en: {
    loadingTitle: "Loading reviews...",
    loadingSub: "Fetching review data from the server.",
    reviewedOn: "Reviewed on",
    ratingLabel: "Rating",
    yourReviewLabel: "Your Review",
    saving: "Saving...",
    save: "Save Review",
    cancel: "Cancel",
    editOnceHint:
      "You only have one chance to edit this review.",
    editBtn: "Edit",
    deleting: "Deleting...",
    deleteBtn: "Delete",
    replyFrom: "Reply from Lovecco",
    emptyTitle: "No reviews found",
    emptySearch: "No reviews match your search.",
    emptyNone:
      "You haven't written any reviews yet. Write a review from your completed orders page!",
    editFailed: "Failed to edit review.",
    editFailedRetry: "Failed to edit review. Please try again.",
    deleteConfirm: "Delete this review?",
    deleteFailed: "Failed to delete review.",
    deleteFailedRetry: "Failed to delete review. Please try again.",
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

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [editingRating, setEditingRating] = useState(5);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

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
          canEdit: review.canEdit,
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

  const handleStartEdit = (review: ReviewItem) => {
    if (!review.canEdit) return;

    setEditingId(review.id);
    setEditingText(review.review);
    setEditingRating(review.rating);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingText("");
    setEditingRating(5);
  };

  const handleSaveEdit = async (id: string) => {
    if (!editingText.trim() || saving) return;

    setSaving(true);

    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: editingRating,
          comment: editingText.trim(),
        }),
      });

      const result = await res.json().catch(() => null);

      if (!res.ok) {
        alert(result?.message || t.editFailed);
        return;
      }

      setReviews((currentReviews) =>
        currentReviews.map((review) =>
          review.id === id
            ? {
                ...review,
                review: editingText.trim(),
                rating: editingRating,
                canEdit: false,
              }
            : review
        )
      );

      setEditingId(null);
      setEditingText("");
    } catch (error) {
      console.error("REVIEW_EDIT_ERROR", error);
      alert(t.editFailedRetry);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm(t.deleteConfirm);

    if (!confirmed) return;

    setDeletingId(id);

    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });

      const result = await res.json().catch(() => null);

      if (!res.ok) {
        alert(result?.message || t.deleteFailed);
        return;
      }

      setReviews((currentReviews) =>
        currentReviews.filter((review) => review.id !== id)
      );
    } catch (error) {
      console.error("REVIEW_DELETE_ERROR", error);
      alert(t.deleteFailedRetry);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <AnimatePresence mode="popLayout">
        {loading ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-[#F5EFE0]/50 border border-[#E8E2D5] rounded-2xl p-12 text-center"
          >
            <p className="font-cormorant-garamond text-2xl text-[#5A121D]">
              {t.loadingTitle}
            </p>
            <p className="font-poppins text-xs text-[#6B625E] mt-1">
              {t.loadingSub}
            </p>
          </motion.div>
        ) : filteredReviews.length > 0 ? (
          filteredReviews.map((review, index) => {
            const isEditing = editingId === review.id;

            return (
              <motion.div
                key={review.id}
                layout
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{
                  duration: 0.3,
                  delay: index * 0.06,
                }}
                className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 sm:p-6 hover:border-[#D8B4B4] transition duration-300"
              >
                <div className="flex flex-col gap-5">
                  {/* PRODUCT INFO */}
                  <div className="flex gap-4">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden flex-shrink-0 bg-[#EAE1D0] border border-[#5A121D]/10">
                      <img
                        src={review.image}
                        alt={review.productName}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                        <div>
                          <h3 className="font-cormorant-garamond text-2xl text-[#5A121D] leading-tight">
                            {review.productName}
                          </h3>

                          <p className="font-poppins text-[11px] text-[#6B625E] mt-1">
                            {t.reviewedOn} {review.date}
                          </p>
                        </div>

                        {/* STAR DISPLAY */}
                        {!isEditing && (
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                size={15}
                                strokeWidth={1.8}
                                className={
                                  star <= review.rating
                                    ? "fill-[#5A121D] text-[#5A121D]"
                                    : "text-[#CFC4B9]"
                                }
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* REVIEW CONTENT */}
                  {!isEditing ? (
                    <p className="font-poppins text-xs leading-relaxed text-[#6B625E]">
                      {review.review}
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {/* EDIT STAR */}
                      <div>
                        <label className="block font-poppins text-[11px] font-medium text-[#5A121D] mb-2">
                          {t.ratingLabel}
                        </label>

                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setEditingRating(star)}
                              className="cursor-pointer transition-transform hover:scale-110"
                            >
                              <Star
                                size={19}
                                strokeWidth={1.8}
                                className={
                                  star <= editingRating
                                    ? "fill-[#5A121D] text-[#5A121D]"
                                    : "text-[#CFC4B9]"
                                }
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* EDIT TEXT */}
                      <div>
                        <label className="block font-poppins text-[11px] font-medium text-[#5A121D] mb-2">
                          {t.yourReviewLabel}
                        </label>

                        <textarea
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          rows={4}
                          className="w-full resize-none rounded-xl border border-[#D8B4B4] bg-[#FFFBEF] px-4 py-3 font-poppins text-xs text-[#6B625E] outline-none focus:border-[#5A121D] transition"
                        />
                      </div>

                      {/* EDIT BUTTONS */}
                      <div className="flex items-center gap-2">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleSaveEdit(review.id)}
                          disabled={saving}
                          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5A121D] text-[#FFFBEF] font-poppins text-[11px] cursor-pointer hover:bg-[#3d0b13] transition disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          <Check size={14} />
                          {saving ? t.saving : t.save}
                        </motion.button>

                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handleCancelEdit}
                          disabled={saving}
                          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D8B4B4] bg-[#FFFBEF] text-[#5A121D] font-poppins text-[11px] cursor-pointer hover:bg-[#F5EFE0] transition"
                        >
                          <X size={14} />
                          {t.cancel}
                        </motion.button>
                      </div>

                      <p className="font-poppins text-[10px] text-[#8A7D76]">
                        {t.editOnceHint}
                      </p>
                    </div>
                  )}

                  {/* ACTION BUTTON */}
                  {!isEditing && (
                    <div className="flex items-center gap-2">
                      {review.canEdit && (
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleStartEdit(review)}
                          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D8B4B4] bg-[#FFFBEF] text-[#5A121D] font-poppins text-[11px] cursor-pointer hover:bg-[#F5EFE0] transition"
                        >
                          <Pencil size={13} />
                          {t.editBtn}
                        </motion.button>
                      )}

                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleDelete(review.id)}
                        disabled={deletingId === review.id}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#C97C7C]/40 bg-[#FFFBEF] text-[#9A3939] font-poppins text-[11px] cursor-pointer hover:bg-[#F8E5E5] transition disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        <Trash2 size={13} />
                        {deletingId === review.id ? t.deleting : t.deleteBtn}
                      </motion.button>
                    </div>
                  )}

                  {/* ADMIN REPLY */}
                  {review.reply && !isEditing && (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="border-l-2 border-[#D8B4B4] bg-[#FFFBEF]/70 rounded-r-xl px-4 py-3"
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <MessageCircle
                          size={14}
                          className="text-[#5A121D]"
                        />

                        <span className="font-poppins text-[11px] font-semibold text-[#5A121D]">
                          {t.replyFrom}
                        </span>
                      </div>

                      <p className="font-poppins text-xs leading-relaxed text-[#6B625E]">
                        {review.reply}
                      </p>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            );
          })
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-[#F5EFE0]/50 border border-[#E8E2D5] rounded-2xl p-12 text-center"
          >
            <p className="font-cormorant-garamond text-2xl text-[#5A121D]">
              {t.emptyTitle}
            </p>

            <p className="font-poppins text-xs text-[#6B625E] mt-1">
              {searchQuery
                ? t.emptySearch
                : t.emptyNone}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
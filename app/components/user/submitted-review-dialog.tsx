"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Pencil, Star, X } from "lucide-react";

import { useLang } from "../../lib/lang";

export interface SubmittedReviewTarget {
  orderCode: string;
  orderId?: string;
  orderItemId?: string;
  productId?: string;
  productName: string;
  image?: string | null;
}

interface SubmittedReviewDialogProps {
  target: SubmittedReviewTarget | null;
  onClose: () => void;
  onUpdated?: () => void | Promise<void>;
}

interface SubmittedReview {
  id: string;
  productName: string;
  productImage: string;
  rating: number;
  comment: string;
  date: string;
  photoUrl: string | null;
  videoUrl: string | null;
  canEdit: boolean;
}

const dict = {
  id: {
    title: "Ulasan",
    subtitle: "Ulasan yang sudah kamu kirim untuk produk ini.",
    loadingTitle: "Memuat ulasan...",
    loadingSub: "Mengambil detail ulasan yang sudah kamu kirim.",
    notFound: "Ulasan untuk produk ini belum ditemukan.",
    loadFailed: "Gagal memuat detail ulasan.",
    photoLabel: "Foto Ulasan",
    videoLabel: "Video Ulasan",
    reviewLabel: "Ulasan Anda",
    submittedOn: "Dikirim pada",
    editBtn: "Edit",
    saving: "Menyimpan...",
    save: "Simpan Ulasan",
    editCancel: "Batal",
    close: "Tutup",
    editOnceHint:
      "Kamu hanya memiliki satu kesempatan untuk mengedit ulasan ini.",
    editFailed: "Gagal mengedit ulasan.",
    textRequired: "Silakan tulis ulasan terlebih dahulu.",
    ratingOf: "dari 5",
  },
  en: {
    title: "Review",
    subtitle: "The review you already submitted for this product.",
    loadingTitle: "Loading review...",
    loadingSub: "Fetching the review you already submitted.",
    notFound: "The review for this product was not found.",
    loadFailed: "Failed to load the review details.",
    photoLabel: "Review Photo",
    videoLabel: "Review Video",
    reviewLabel: "Your Review",
    submittedOn: "Submitted on",
    editBtn: "Edit",
    saving: "Saving...",
    save: "Save Review",
    editCancel: "Cancel",
    close: "Close",
    editOnceHint:
      "You only have one chance to edit this review.",
    editFailed: "Failed to edit review.",
    textRequired: "Please write a review first.",
    ratingOf: "of 5",
  },
};

function formatDate(value: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function SubmittedReviewDialog({
  target,
  onClose,
  onUpdated,
}: SubmittedReviewDialogProps) {
  const { lang } = useLang();
  const t = dict[lang];

  const [review, setReview] = useState<SubmittedReview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [editRating, setEditRating] = useState(0);
  const [editText, setEditText] = useState("");
  const [saving, setSaving] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<{ type: "image" | "video"; src: string } | null>(null);
  const requestRef = useRef(0);

  useEffect(() => {
    if (!target) return;

    const requestId = ++requestRef.current;

    /* eslint-disable react-hooks/set-state-in-effect -- Reset dialog state for the new target. */
    setReview(null);
    setLoading(true);
    setError("");
    setEditing(false);
    setEditRating(0);
    setEditText("");
    /* eslint-enable react-hooks/set-state-in-effect */

    const loadReview = async () => {
      try {
        const res = await fetch("/api/user/reviews", {
          cache: "no-store",
          credentials: "include",
        });
        const json = await res.json().catch(() => null);

        if (!res.ok || !Array.isArray(json?.data)) {
          throw new Error(json?.message || t.loadFailed);
        }

        const reviews = json.data as {
          id: string;
          order_id: string | null;
          order_item_id: string | null;
          product_id: string | null;
          product_name: string;
          image_url: string;
          rating: number;
          review: string;
          date: string;
          photo_url: string | null;
          video_url: string | null;
          canEdit: boolean;
          edit_count: number;
        }[];

        const found =
          reviews.find(
            (item) =>
              target.orderItemId &&
              item.order_item_id === target.orderItemId
          ) ??
          reviews.find(
            (item) =>
              target.productId && item.product_id === target.productId
          ) ??
          reviews.find(
            (item) => target.orderId && item.order_id === target.orderId
          );

        if (requestId !== requestRef.current) return;

        if (!found) {
          setError(t.notFound);
          return;
        }

        setReview({
          id: found.id,
          productName: found.product_name || target.productName,
          productImage: found.image_url || target.image || "",
          rating: Number(found.rating) || 0,
          comment: found.review || "",
          date: found.date,
          photoUrl: found.photo_url,
          videoUrl: found.video_url ?? null,
          canEdit: Boolean(found.canEdit),
        });
      } catch (err) {
        console.error("SUBMITTED_REVIEW_LOAD_ERROR", err);
        if (requestId === requestRef.current) {
          setError(t.loadFailed);
        }
      } finally {
        if (requestId === requestRef.current) {
          setLoading(false);
        }
      }
    };

    loadReview();

    return () => {
      requestRef.current += 1;
    };
  }, [target, t.loadFailed, t.notFound, target?.orderId, target?.orderItemId, target?.productId, target?.productName, target?.image]);

  const handleClose = () => {
    if (saving) return;
    requestRef.current += 1;
    setReview(null);
    setLoading(false);
    setError("");
    setEditing(false);
    setEditRating(0);
    setEditText("");
    onClose();
  };

  const handleStartEdit = () => {
    if (!review?.canEdit) return;
    setEditing(true);
    setEditRating(review.rating);
    setEditText(review.comment);
  };

  const handleCancelEdit = () => {
    setEditing(false);
    setEditRating(0);
    setEditText("");
  };

  const handleSaveEdit = async () => {
    if (!review || saving) return;

    // comment is optional, only rating is required

    setSaving(true);

    try {
      const res = await fetch(
        `/api/reviews/${encodeURIComponent(review.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rating: editRating,
            comment: editText.trim(),
          }),
        }
      );

      const result = await res.json().catch(() => null);

      if (!res.ok) {
        alert(result?.message || t.editFailed);
        return;
      }

      const updatedComment = editText.trim();

      setReview((current) =>
        current
          ? {
              ...current,
              rating: editRating,
              comment: updatedComment,
              canEdit: false,
            }
          : current
      );
      setEditing(false);
      await onUpdated?.();
    } catch (err) {
      console.error("SUBMITTED_REVIEW_EDIT_ERROR", err);
      alert(t.editFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
    <AnimatePresence>
      {target && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#5A121D]/30 backdrop-blur-[3px] flex items-center justify-center p-4"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 15 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[560px] max-h-[90vh] overflow-y-auto bg-[#FFFBEF] rounded-2xl border border-[#E8E2D5] shadow-xl p-6 sm:p-7"
          >
            <div className="flex items-start justify-between mb-6">
              <div>
                <h3 className="font-cormorant-garamond text-3xl text-[#5A121D]">
                  {t.title}
                </h3>
                <p className="font-poppins text-xs text-[#7A635A] mt-1">
                  {t.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                disabled={saving}
                aria-label={t.close}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#7A635A] hover:bg-[#F5EFE0] hover:text-[#5A121D] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex items-center gap-4 p-3 rounded-xl bg-[#F5EFE0]/70 border border-[#E8E2D5] mb-6">
              <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-[#EAE1D0]">
                {review?.productImage || target.image ? (
                  <img
                    src={review?.productImage || target.image || ""}
                    alt={target.productName}
                    className="w-full h-full object-cover"
                  />
                ) : null}
              </div>
              <div className="min-w-0">
                <h4 className="font-cormorant-garamond text-xl text-[#5A121D] truncate">
                  {review?.productName || target.productName}
                </h4>
                <p className="font-poppins text-[10px] text-[#7A635A]">
                  {target.orderCode}
                </p>
              </div>
            </div>

            {loading ? (
              <div className="py-10 text-center">
                <p className="font-cormorant-garamond text-2xl text-[#5A121D]">
                  {t.loadingTitle}
                </p>
                <p className="font-poppins text-xs text-[#6B625E] mt-1">
                  {t.loadingSub}
                </p>
              </div>
            ) : error ? (
              <div className="py-10 text-center">
                <p className="font-poppins text-xs text-[#9A3939]">{error}</p>
              </div>
            ) : review ? (
              <>
                <div className="mb-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-poppins text-[11px] text-[#7A635A]">
                      {t.submittedOn} {formatDate(review.date)}
                    </p>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const active = editing
                          ? star <= editRating
                          : star <= review.rating;

                        return editing ? (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setEditRating(star)}
                            aria-label={`Rating ${star} ${t.ratingOf}`}
                            className="cursor-pointer transition hover:scale-110"
                          >
                            <Star
                              size={18}
                              strokeWidth={1.8}
                              className={
                                active
                                  ? "fill-[#C28B58] text-[#C28B58]"
                                  : "text-[#C8B8A8]"
                              }
                            />
                          </button>
                        ) : (
                          <Star
                            key={star}
                            size={16}
                            strokeWidth={1.8}
                            className={
                              active
                                ? "fill-[#C28B58] text-[#C28B58]"
                                : "text-[#CFC4B9]"
                            }
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {(review.photoUrl || review.videoUrl) && (
                  <div className="mb-5 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/30 p-3">
                    <p className="font-poppins text-xs font-medium text-[#5A121D] mb-3">
                      {lang === "en" ? "Review Media" : "Media Ulasan"}
                    </p>
                    <div className={`grid gap-3 ${review.photoUrl && review.videoUrl ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
                      {review.photoUrl && (
                        <div>
                          <p className="font-poppins text-[10px] text-[#2a2a2a] mb-1.5">{t.photoLabel}</p>
                          <button type="button" onClick={() => setPreviewMedia({ type: "image", src: review.photoUrl! })} className="block w-full cursor-pointer">
                            <img
                              src={review.photoUrl}
                              alt={t.photoLabel}
                              className="w-full h-44 sm:h-52 object-cover rounded-lg border border-[#E8E2D5] bg-[#F5EFE0]/40"
                            />
                          </button>
                        </div>
                      )}
                      {review.videoUrl && (
                        <div>
                          <p className="font-poppins text-[10px] text-[#2a2a2a] mb-1.5">{t.videoLabel}</p>
                          <button type="button" onClick={() => setPreviewMedia({ type: "video", src: review.videoUrl! })} className="block w-full cursor-pointer">
                            <video
                              preload="metadata"
                              src={review.videoUrl}
                              className="w-full h-44 sm:h-52 object-cover rounded-lg border border-[#E8E2D5] bg-[#EAE1D0] pointer-events-none"
                            />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="mb-6 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/50 p-4">
                  <p className="font-poppins text-xs font-medium text-[#5A121D] mb-3">
                    {t.reviewLabel}
                  </p>
                  {editing ? (
                    <textarea
                      value={editText}
                      onChange={(e) => {
                        if (e.target.value.length <= 500) {
                          setEditText(e.target.value);
                        }
                      }}
                      rows={5}
                      className="w-full resize-none rounded-xl border border-[#D8B4B4] bg-[#FFFBEF] px-4 py-3 font-poppins text-xs text-[#5A121D] outline-none focus:border-[#5A121D] transition"
                    />
                  ) : (
                    <p className="font-poppins text-xs leading-relaxed text-[#6B625E]">
                      {review.comment}
                    </p>
                  )}
                </div>

                {editing && (
                  <p className="font-poppins text-[10px] text-[#8A7D76] mb-4">
                    {t.editOnceHint}
                  </p>
                )}

                <div className="flex flex-wrap justify-end gap-3">
                  {editing ? (
                    <>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        disabled={saving}
                        className="px-5 py-2.5 rounded-xl border border-[#D8B4B4] text-[#5A121D] text-xs hover:bg-[#F5EFE0] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {t.editCancel}
                      </button>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleSaveEdit}
                        disabled={saving || editRating === 0}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5A121D] text-[#FFFBEF] text-xs font-medium hover:bg-[#3d0b13] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Check size={14} />
                        {saving ? t.saving : t.save}
                      </motion.button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleClose}
                        className="px-5 py-2.5 rounded-xl border border-[#D8B4B4] text-[#5A121D] text-xs hover:bg-[#F5EFE0] transition cursor-pointer"
                      >
                        {t.close}
                      </button>
                      {review.canEdit && (
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handleStartEdit}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B4D8C2]/50 border border-[#1F5434]/20 text-[#1F5434] text-xs font-medium hover:bg-[#B4D8C2]/80 transition cursor-pointer"
                        >
                          <Pencil size={14} />
                          {t.editBtn}
                        </motion.button>
                      )}
                    </>
                  )}
                </div>
              </>
            ) : null}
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
            className="fixed inset-0 bg-black/70 z-[110] flex items-center justify-center p-4"
            onClick={() => setPreviewMedia(null)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(event) => event.stopPropagation()}
              className="relative max-w-4xl w-full max-h-[90vh] flex items-center justify-center"
            >
              <button onClick={() => setPreviewMedia(null)} className="absolute -top-10 right-0 w-8 h-8 rounded-lg flex items-center justify-center bg-white/10 hover:bg-white/20 text-white transition cursor-pointer" aria-label="Close">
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
    </>
  );
}

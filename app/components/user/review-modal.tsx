"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star, X, ImagePlus, Video, Info } from "lucide-react";

import { useLang } from "../../lib/lang";

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE = 10 * 1024 * 1024;
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const ALLOWED_VIDEO_EXTENSIONS = [".mp4", ".webm", ".mov"];

export interface ReviewTarget {
  orderCode: string;
  orderItemId?: string;
  productId: string;
  productName: string;
  image?: string | null;
}

interface ReviewDialogProps {
  target: ReviewTarget | null;
  onClose: () => void;
  onSubmitted?: () => void;
}

const dict = {
  id: {
    title: "Tulis Ulasan",
    subtitle: "Bagikan pengalamanmu dengan produk ini.",
    ratingLabel: "Bagaimana pengalamanmu?",
    photoLabel: "Tambahkan Foto",
    optional: "(opsional)",
    uploadHint: "Upload foto produk",
    videoLabel: "Tambahkan Video",
    uploadVideoHint: "Upload video unboxing (maks. 10 MB)",
    videoNote:
      "Jika ingin mengajukan komplain, termasuk pesanan tidak diterima, cantumkan video unboxing.",
    removeVideo: "Hapus video",
    reviewLabel: "Ulasan",
    placeholder: "Bagikan pengalamanmu dengan produk ini...",
    submitting: "Mengirim...",
    submit: "Kirim Review",
    cancel: "Batal",
    ratingRequired: "Silakan pilih rating terlebih dahulu.",
    textRequired: "Silakan tulis ulasan terlebih dahulu.",
    failed: "Gagal mengirim ulasan.",
    tooBig: "Ukuran foto maksimal 5 MB.",
    videoTooBig: "Ukuran video maksimal 10 MB.",
    videoInvalidType: "Video harus berformat MP4, WebM, atau MOV.",
    success: "Ulasan berhasil dikirim.",
    ratingOf: "dari 5",
  },
  en: {
    title: "Write a Review",
    subtitle: "Share your experience with this product.",
    ratingLabel: "How was your experience?",
    photoLabel: "Add Photo",
    optional: "(optional)",
    uploadHint: "Upload product photo",
    videoLabel: "Add Video",
    uploadVideoHint: "Upload unboxing video (max. 10 MB)",
    videoNote:
      "If you want to file a complaint, including an undelivered order, include an unboxing video.",
    removeVideo: "Remove video",
    reviewLabel: "Review",
    placeholder: "Share your experience with this product...",
    submitting: "Submitting...",
    submit: "Submit Review",
    cancel: "Cancel",
    ratingRequired: "Please choose a rating first.",
    textRequired: "Please write a review first.",
    failed: "Failed to submit review.",
    tooBig: "Photo size must be at most 5 MB.",
    videoTooBig: "Video size must be at most 10 MB.",
    videoInvalidType: "Video must be MP4, WebM, or MOV.",
    success: "Review submitted successfully.",
    ratingOf: "of 5",
  },
};

export default function ReviewDialog({
  target,
  onClose,
  onSubmitted,
}: ReviewDialogProps) {
  const { lang } = useLang();
  const t = dict[lang];

  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [reviewPhoto, setReviewPhoto] = useState<string | null>(null);
  const [reviewVideo, setReviewVideo] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect -- Reset form state for the new review target. */
  useEffect(() => {
    setRating(0);
    setReviewText("");
    setReviewPhoto(null);
    setReviewVideo(null);
  }, [target?.orderItemId, target?.productId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_PHOTO_SIZE) {
      alert(t.tooBig);
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => setReviewPhoto(reader.result as string);
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleVideoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const dotIndex = file.name.lastIndexOf(".");
    const extension =
      dotIndex >= 0 ? file.name.slice(dotIndex).toLowerCase() : "";

    if (
      !ALLOWED_VIDEO_TYPES.includes(file.type) &&
      !ALLOWED_VIDEO_EXTENSIONS.includes(extension)
    ) {
      alert(t.videoInvalidType);
      event.target.value = "";
      return;
    }

    if (file.size > MAX_VIDEO_SIZE) {
      alert(t.videoTooBig);
      event.target.value = "";
      return;
    }

    setReviewVideo(file);
    event.target.value = "";
  };

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handleSubmit = async () => {
    if (!target) return;

    if (rating === 0) {
      alert(t.ratingRequired);
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("order_code", target.orderCode);
      formData.append("product_id", target.productId);
      if (target.orderItemId) {
        formData.append("order_item_id", target.orderItemId);
      }
      formData.append("rating", String(rating));
      formData.append("comment", reviewText.trim());

      if (reviewPhoto) {
        const blob = await (await fetch(reviewPhoto)).blob();
        const ext =
          blob.type === "image/png"
            ? ".png"
            : blob.type === "image/webp"
              ? ".webp"
              : ".jpg";
        formData.append(
          "photo",
          new File([blob], `review-${Date.now()}${ext}`, {
            type: blob.type,
          })
        );
      }

      if (reviewVideo) {
        formData.append("video", reviewVideo, reviewVideo.name);
      }

      const response = await fetch("/api/reviews", {
        method: "POST",
        body: formData,
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        alert(result?.message ?? t.failed);
        return;
      }

      alert(result?.message ?? t.success);
      onSubmitted?.();
      onClose();
    } catch (error) {
      console.error("REVIEW_SUBMIT_ERROR", error);
      alert(t.failed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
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
            className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto bg-[#FFFBEF] rounded-2xl border border-[#E8E2D5] shadow-xl p-6 sm:p-7"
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
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#7A635A] hover:bg-[#F5EFE0] hover:text-[#5A121D] transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex items-center gap-4 p-3 rounded-xl bg-[#F5EFE0]/70 border border-[#E8E2D5] mb-6">
              <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-[#EAE1D0]">
                {target.image ? (
                  <img
                    src={target.image}
                    alt={target.productName}
                    className="w-full h-full object-cover"
                  />
                ) : null}
              </div>
              <div className="min-w-0">
                <h4 className="font-cormorant-garamond text-xl text-[#5A121D] truncate">
                  {target.productName}
                </h4>
                <p className="font-poppins text-[10px] text-[#7A635A]">
                  {target.orderCode}
                </p>
              </div>
            </div>

            <div className="mb-6">
              <p className="font-poppins text-xs font-medium text-[#5A121D] mb-3">
                {t.ratingLabel}
              </p>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rating ${star} ${t.ratingOf}`}
                    className="cursor-pointer transition hover:scale-110"
                  >
                    <Star
                      size={28}
                      strokeWidth={1.5}
                      className={
                        star <= rating
                          ? "fill-[#C28B58] text-[#C28B58]"
                          : "text-[#C8B8A8]"
                      }
                    />
                  </button>
                ))}
                {rating > 0 && (
                  <span className="font-poppins text-xs text-[#7A635A] ml-2">
                    {rating}/5
                  </span>
                )}
              </div>
            </div>

            <div className="mb-6">
              <p className="font-poppins text-xs font-medium text-[#5A121D] mb-3">
                {t.photoLabel}
                <span className="font-normal text-[#9A8E87]">
                  {" "}
                  {t.optional}
                </span>
              </p>
              {reviewPhoto ? (
                <div className="relative w-28 h-28">
                  <img
                    src={reviewPhoto}
                    alt="Preview foto ulasan"
                    className="w-full h-full object-cover rounded-xl border border-[#E8E2D5]"
                  />
                  <button
                    type="button"
                    onClick={() => setReviewPhoto(null)}
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#5A121D] text-[#FFFBEF] flex items-center justify-center cursor-pointer shadow-sm"
                  >
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <label className="w-full h-28 rounded-xl border border-dashed border-[#D8B4B4] bg-[#F5EFE0]/40 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-[#F5EFE0] transition">
                  <ImagePlus size={22} className="text-[#8A6F68]" />
                  <span className="font-poppins text-[11px] text-[#7A635A]">
                    {t.uploadHint}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            <div className="mb-6">
              <p className="font-poppins text-xs font-medium text-[#5A121D] mb-3">
                {t.videoLabel}
                <span className="font-normal text-[#9A8E87]">
                  {" "}
                  {t.optional}
                </span>
              </p>

              {reviewVideo ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/50 px-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#5A121D]/10 flex items-center justify-center text-[#5A121D] shrink-0">
                      <Video size={17} />
                    </div>
                    <p className="font-poppins text-[11px] text-[#5A121D] truncate">
                      {reviewVideo.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReviewVideo(null)}
                    aria-label={t.removeVideo}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[#7A635A] hover:bg-[#E8E2D5] hover:text-[#5A121D] transition cursor-pointer shrink-0"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <label className="w-full h-24 rounded-xl border border-dashed border-[#D8B4B4] bg-[#F5EFE0]/40 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-[#F5EFE0] transition">
                  <Video size={22} className="text-[#8A6F68]" />
                  <span className="font-poppins text-[11px] text-[#7A635A]">
                    {t.uploadVideoHint}
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,.mov"
                    onChange={handleVideoUpload}
                    className="hidden"
                  />
                </label>
              )}

              <div className="mt-3 flex gap-2 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/50 px-3 py-2.5">
                <Info
                  size={14}
                  className="mt-0.5 shrink-0 text-[#8A6F68]"
                />
                <p className="font-poppins text-[10px] leading-relaxed text-[#7A635A]">
                  {t.videoNote}
                </p>
              </div>
            </div>

            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <p className="font-poppins text-xs font-medium text-[#5A121D]">
                  {t.reviewLabel}{" "}
                  <span className="text-[#9A8E87] font-normal">{t.optional}</span>
                </p>
                <span className="font-poppins text-[10px] text-[#9A8E87]">
                  {reviewText.length}/500
                </span>
              </div>
              <textarea
                value={reviewText}
                onChange={(e) => {
                  if (e.target.value.length <= 500) {
                    setReviewText(e.target.value);
                  }
                }}
                placeholder={t.placeholder}
                rows={5}
                className="w-full resize-none rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/40 px-4 py-3 font-poppins text-xs text-[#5A121D] placeholder:text-[#9A8E87] outline-none focus:border-[#D8B4B4] focus:bg-[#FFFBEF] transition"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl border border-[#D8B4B4] text-[#5A121D] text-xs hover:bg-[#F5EFE0] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t.cancel}
              </button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSubmit}
                disabled={submitting || rating === 0}
                className="px-6 py-2.5 rounded-xl bg-[#5A121D] text-[#FFFBEF] text-xs font-medium hover:bg-[#3d0b13] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {submitting ? t.submitting : t.submit}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

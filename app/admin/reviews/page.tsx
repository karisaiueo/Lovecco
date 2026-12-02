"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Star, 
  MessageSquare, 
  Reply, 
  Trash2, 
  Check, 
  EyeOff, 
  Search,
  Send,
  Loader2,
  Pencil,
  X,
  Ban
} from "lucide-react";

import Sidebar from "../components/sidebar";
import Navbar from "../components/navbar";
import { useLang } from "../../lib/lang";

interface AdminReview {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  status: "pending" | "published" | "rejected";
  admin_reply: string | null;
  admin_reply_at: string | null;
  created_at: string;
  user_name: string;
  profile_image: string | null;
  product_name: string;
  product_image: string | null;
  order_code: string | null;
  photos: string[];
  video_url: string | null;
}

interface ReviewStats {
  total: number;
  pending: number;
  published: number;
  rejected: number;
  average: string;
}

const PLACEHOLDER_IMG =
  "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&q=80&w=100";

const TABS = ["All", "Pending", "Published", "Rejected"] as const;

function formatDate(value: string, lang: "id" | "en") {
  const date = new Date(value.includes("T") ? value : value.replace(" ", "T") + "Z");
  return date.toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function ReviewsPage() {
  const { lang } = useLang();

  const dict = {
    id: {
      navbarTitle: "Ulasan",
      averageRating: "Rata-rata Rating",
      totalLabel: "Total",
      tabLabels: {
        All: "Semua",
        Pending: "Menunggu",
        Published: "Terbit",
        Rejected: "Ditolak",
      } as Record<string, string>,
      searchPlaceholder: "Cari pembeli atau produk...",
      loadingReviews: "Memuat ulasan...",
      statusLabels: {
        pending: "Menunggu",
        published: "Terbit",
        rejected: "Ditolak",
      } as Record<string, string>,
      verifiedBuyer: "Pembeli Terverifikasi",
      storeReply: "Balasan dari Toko:",
      purchased: "Dibeli",
      reviewVideo: "Video Ulasan",
      replyPlaceholder: "Tulis balasan untuk pelanggan...",
      cancel: "Batal",
      send: "Kirim",
      editReply: "Edit Balasan",
      reply: "Balas",
      titleEditReview: "Edit Ulasan",
      titleRejectReview: "Tolak ulasan",
      titleHideReview: "Tidak tampilkan",
      titleDelete: "Hapus",
      titleApprove: "Setujui",
      publish: "Terbitkan",
      noMatches:
        "Tidak ditemukan ulasan yang cocok dengan kriteria pencarian Anda.",
      editReviewModal: "Edit Ulasan",
      ratingLabel: "Rating",
      titleLabel: "Judul",
      commentLabel: "Isi Ulasan",
      titlePlaceholder: "Judul ulasan",
      commentPlaceholder: "Isi ulasan pelanggan",
      saving: "Menyimpan...",
      saveChanges: "Simpan Perubahan",
      errorLoad: "Gagal memuat ulasan.",
      errorUpdate: "Gagal memperbarui ulasan.",
      errorReply: "Gagal mengirim balasan.",
      errorDelete: "Gagal menghapus ulasan.",
      errorSave: "Gagal menyimpan ulasan.",
      confirmDelete: "Yakin ingin menghapus ulasan ini?",
    },
    en: {
      navbarTitle: "Reviews",
      averageRating: "Average Rating",
      totalLabel: "Total",
      tabLabels: {
        All: "All",
        Pending: "Pending",
        Published: "Published",
        Rejected: "Rejected",
      } as Record<string, string>,
      searchPlaceholder: "Search buyer or product...",
      loadingReviews: "Loading reviews...",
      statusLabels: {
        pending: "Pending",
        published: "Published",
        rejected: "Rejected",
      } as Record<string, string>,
      verifiedBuyer: "Verified Buyer",
      storeReply: "Reply from Store:",
      purchased: "Purchased",
      reviewVideo: "Review Video",
      replyPlaceholder: "Write a reply for the customer...",
      cancel: "Cancel",
      send: "Send",
      editReply: "Edit Reply",
      reply: "Reply",
      titleEditReview: "Edit Review",
      titleRejectReview: "Reject review",
      titleHideReview: "Hide",
      titleDelete: "Delete",
      titleApprove: "Approve",
      publish: "Publish",
      noMatches: "No reviews match your search criteria.",
      editReviewModal: "Edit Review",
      ratingLabel: "Rating",
      titleLabel: "Title",
      commentLabel: "Review Content",
      titlePlaceholder: "Review title",
      commentPlaceholder: "Customer review content",
      saving: "Saving...",
      saveChanges: "Save Changes",
      errorLoad: "Failed to load reviews.",
      errorUpdate: "Failed to update review.",
      errorReply: "Failed to send reply.",
      errorDelete: "Failed to delete review.",
      errorSave: "Failed to save review.",
      confirmDelete: "Are you sure you want to delete this review?",
    },
  };

  const t = dict[lang];

  const [activeMenu, setActiveMenu] = useState("reviews");
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [stats, setStats] = useState<ReviewStats>({
    total: 0,
    pending: 0,
    published: 0,
    rejected: 0,
    average: "0.0",
  });
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const [editingReview, setEditingReview] = useState<AdminReview | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editTitle, setEditTitle] = useState("");
  const [editComment, setEditComment] = useState("");
  const [detailReview, setDetailReview] = useState<AdminReview | null>(null);
  const [previewMedia, setPreviewMedia] = useState<{ type: "image" | "video"; src: string } | null>(null);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/reviews", { cache: "no-store" });
      const result = await response.json().catch(() => null);

      if (!response.ok) {
        alert(result?.message ?? t.errorLoad);
        return;
      }

      setReviews(result.data ?? []);
      setStats(result.stats ?? {});
    } catch (error) {
      console.error("ADMIN_REVIEWS_LOAD_ERROR", error);
      alert(t.errorLoad);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredReviews = useMemo(() => {
    const keyword = searchQuery.toLowerCase().trim();

    return reviews.filter((item) => {
      const matchesTab = activeTab === "All" || item.status === activeTab.toLowerCase();
      const matchesSearch =
        !keyword ||
        item.user_name.toLowerCase().includes(keyword) ||
        item.product_name.toLowerCase().includes(keyword) ||
        (item.title ?? "").toLowerCase().includes(keyword);
      return matchesTab && matchesSearch;
    });
  }, [reviews, activeTab, searchQuery]);

  const updateReviewStatus = async (id: string, status: "published" | "rejected" | "pending") => {
    setActionId(id);
    try {
      const response = await fetch(`/api/admin/reviews/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        alert(result?.message ?? t.errorUpdate);
        return;
      }

      await loadReviews();
    } catch (error) {
      console.error("ADMIN_REVIEW_STATUS_ERROR", error);
      alert(t.errorUpdate);
    } finally {
      setActionId(null);
    }
  };

  const handleSendReply = async (id: string) => {
    if (!replyText.trim()) return;

    setActionId(id);
    try {
      const response = await fetch(`/api/admin/reviews/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admin_reply: replyText.trim() }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        alert(result?.message ?? t.errorReply);
        return;
      }

      setReplyingId(null);
      setReplyText("");
      await loadReviews();
    } catch (error) {
      console.error("ADMIN_REVIEW_REPLY_ERROR", error);
      alert(t.errorReply);
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t.confirmDelete)) return;

    setActionId(id);
    try {
      const response = await fetch(`/api/admin/reviews/${id}`, { method: "DELETE" });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        alert(result?.message ?? t.errorDelete);
        return;
      }

      setReplyingId(null);
      await loadReviews();
    } catch (error) {
      console.error("ADMIN_REVIEW_DELETE_ERROR", error);
      alert(t.errorDelete);
    } finally {
      setActionId(null);
    }
  };

  const handleOpenEdit = (item: AdminReview) => {
    setEditingReview(item);
    setEditRating(item.rating);
    setEditTitle(item.title ?? "");
    setEditComment(item.comment ?? "");
  };

  const handleCloseEdit = () => {
    setEditingReview(null);
    setEditTitle("");
    setEditComment("");
    setEditRating(5);
  };

  const handleSaveEdit = async () => {
    if (!editingReview) return;

    setActionId(editingReview.id);
    try {
      const response = await fetch(
        `/api/admin/reviews/${editingReview.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rating: editRating,
            title: editTitle.trim() || null,
            comment: editComment.trim() || null,
          }),
        }
      );

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        alert(result?.message ?? t.errorSave);
        return;
      }

      handleCloseEdit();
      await loadReviews();
    } catch (error) {
      console.error("ADMIN_REVIEW_EDIT_ERROR", error);
      alert(t.errorSave);
    } finally {
      setActionId(null);
    }
  };

  const isBusy = (id: string) => actionId === id;

  return (
    <div className="min-h-screen bg-[#FFFBEF] text-[#5A121D] font-poppins flex flex-col md:flex-row overflow-hidden">
      
      {/* Sidebar */}
      <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        
        {/* Navbar */}
        <div className="bg-[#FFFBEF]/90 backdrop-blur-md px-6 md:px-8 pt-4 md:pt-5 z-25 sticky top-0">
          <Navbar title={t.navbarTitle} />
        </div>

        {/* Scrollable Content */}
        <motion.main 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex-1 px-6 md:px-8 pb-12 overflow-y-auto"
        >
          
          {/* Filter Tabs & Search Bar */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 mb-6">
            
            {/* Tabs */}
            <div className="flex items-center gap-1 bg-[#F5EFE0]/60 border border-[#E8E2D5] p-1 rounded-xl w-fit">
              {TABS.map((tab) => {
                const count =
                  tab === "All" ? stats.total
                  : tab === "Pending" ? stats.pending
                  : tab === "Published" ? stats.published
                  : stats.rejected;

                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                      activeTab === tab
                        ? "bg-[#5A121D] text-white shadow-xs"
                        : "text-[#2a2a2a] hover:text-[#5A121D]"
                    }`}
                  >
                    {t.tabLabels[tab] ?? tab}
                    {tab !== "All" && (
                      <span className={`ml-1 px-1.5 py-0.2 rounded-full text-[9px] ${activeTab === tab ? "bg-white/20 text-white" : "bg-[#EFE9D9] text-[#5A121D]"}`}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Search + Statistik Ringkas */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1 sm:max-w-xs">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#2a2a2a]/60 pointer-events-none">
                  <Search size={14} />
                </span>
                <input
                  type="text"
                  placeholder={t.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-xl text-xs text-[#5A121D] focus:outline-none focus:border-[#5A121D]"
                />
              </div>

              <div className="flex items-center gap-4 text-xs text-[#2a2a2a] bg-[#F5EFE0]/40 border border-[#E8E2D5] px-4 py-2 rounded-xl w-fit">
                <div className="flex items-center gap-1.5">
                  <Star size={14} className="text-[#C28E62] fill-[#C28E62]" />
                  <span className="font-semibold text-[#5A121D]">{stats.average}</span>
                  <span className="whitespace-nowrap">{t.averageRating}</span>
                </div>
                <div className="w-[1px] h-3 bg-[#E8E2D5]" />
                <div className="flex items-center gap-1.5">
                  <MessageSquare size={14} className="text-[#5A121D]" />
                  <span className="font-semibold text-[#5A121D]">{stats.total}</span>
                  <span>{t.totalLabel}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Review Grid */}
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-20 text-xs text-[#2a2a2a]">
              <Loader2 size={16} className="animate-spin text-[#5A121D]" />
              <span>{t.loadingReviews}</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-8 font-poppins">
              {filteredReviews.length > 0 ? (
                filteredReviews.map((item) => (
                  <motion.div 
                    key={item.id}
                    whileHover={{ y: -2 }}
                    onClick={() => setDetailReview(item)}
                    className="bg-[#F5EFE0]/40 border border-[#E8E2D5] rounded-2xl p-5 shadow-xs flex flex-col justify-between cursor-pointer"
                  >
                    <div>
                      {/* Top Profile & Status */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full overflow-hidden bg-[#EAE1D0] border border-[#E8E2D5] shrink-0 flex items-center justify-center">
                            {item.profile_image ? (
                              <img src={item.profile_image} alt={item.user_name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="font-poppins text-[10px] font-semibold text-[#5A121D]">{getInitials(item.user_name)}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-semibold text-[#5A121D] leading-tight truncate">{item.user_name}</h4>
                            <p className="text-[10px] text-[#2a2a2a]">{t.verifiedBuyer} {item.order_code ? `• ${item.order_code}` : ""} • <span className="font-medium text-[#5A121D]">{formatDate(item.created_at, lang)}</span></p>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-medium shrink-0 ${
                          item.status === "published" 
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            : item.status === "rejected"
                            ? "bg-rose-100 text-rose-700 border border-rose-200"
                            : "bg-amber-100 text-amber-800 border border-amber-200"
                        }`}>
                          {t.statusLabels[item.status] ?? item.status}
                        </span>
                      </div>

                      {/* Rating Stars */}
                      <div className="flex items-center gap-1 mb-2">
                        {[...Array(5)].map((_, i) => (
                          <Star 
                            key={i} 
                            size={12} 
                            className={i < item.rating ? "text-[#C28E62] fill-[#C28E62]" : "text-[#E8E2D5]"} 
                          />
                        ))}
                        <span className="ml-1 text-[10px] text-[#2a2a2a]">{item.rating}/5</span>
                      </div>

                      {/* Review Title & Comment */}
                      {item.title && (
                        <h5 className="text-xs font-semibold text-[#5A121D] mb-1">&ldquo;{item.title}&rdquo;</h5>
                      )}
                      <p className="text-[11px] text-[#2a2a2a] leading-relaxed mb-3 line-clamp-3">
                        {item.comment}
                      </p>

                      {/* Tampilkan Balasan Toko Jika Sudah Ada */}
                      {item.admin_reply && (
                        <div className="mb-3 p-2.5 bg-[#EFE9D9]/70 border-l-2 border-[#5A121D] rounded-r-xl">
                          <p className="text-[10px] font-semibold text-[#5A121D] mb-0.5">{t.storeReply}</p>
                          <p className="text-[11px] text-[#2a2a2a] italic">{item.admin_reply}</p>
                        </div>
                      )}
                    </div>

                    <div>
                      {/* Product Tag */}
                      <div className="flex items-center gap-2.5 p-2 bg-[#F5EFE0]/80 border border-[#E8E2D5]/70 rounded-xl mb-4">
                        <img src={item.product_image || PLACEHOLDER_IMG} alt={item.product_name} className="w-8 h-8 rounded-lg object-cover" />
                        <div className="min-w-0">
                          <p className="text-[9px] text-[#2a2a2a] uppercase tracking-wider">{t.purchased}</p>
                          <p className="text-xs font-medium text-[#5A121D] truncate">{item.product_name}</p>
                        </div>
                      </div>

                      {/* Kotak Input Balasan (Muncul saat tombol Reply diklik) */}
                      {replyingId === item.id ? (
                        <div
                          className="mb-3 p-3 bg-[#FFF] border border-[#E8E2D5] rounded-xl"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <textarea
                            rows={2}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={t.replyPlaceholder}
                            className="w-full text-xs text-[#5A121D] bg-transparent focus:outline-none resize-none mb-2"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button 
                              onClick={() => { setReplyingId(null); setReplyText(""); }}
                              className="px-2.5 py-1 bg-gray-100 text-[#2a2a2a] rounded-lg text-[10px] font-medium cursor-pointer"
                            >
                              {t.cancel}
                            </button>
                            <button 
                              onClick={() => handleSendReply(item.id)}
                              disabled={isBusy(item.id)}
                              className="px-2.5 py-1 bg-[#5A121D] text-white rounded-lg text-[10px] font-medium flex items-center gap-1 cursor-pointer"
                            >
                              {isBusy(item.id) ? <Loader2 size={10} className="animate-spin" /> : <Send size={10} />}
                              <span>{t.send}</span>
                            </button>
                          </div>
                        </div>
                      ) : null}

                      {/* Action Buttons */}
                      <div
                        className="flex items-center justify-between pt-3 border-t border-[#E8E2D5]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button 
                          onClick={() => {
                            setReplyingId(item.id);
                            setReplyText(item.admin_reply || "");
                          }}
                          className="flex items-center gap-1.5 text-xs text-[#2a2a2a] hover:text-[#5A121D] font-medium cursor-pointer"
                        >
                          <Reply size={13} />
                          <span>{item.admin_reply ? t.editReply : t.reply}</span>
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            title={t.titleEditReview}
                            onClick={() => handleOpenEdit(item)}
                            disabled={isBusy(item.id)}
                            className="p-1.5 bg-[#F5EFE0] border border-[#E8E2D5] rounded-lg text-[#2a2a2a] hover:text-[#5A121D] cursor-pointer"
                          >
                            {isBusy(item.id) ? <Loader2 size={13} className="animate-spin" /> : <Pencil size={13} />}
                          </button>
                          {item.status !== "rejected" && (
                            <button
                              title={t.titleRejectReview}
                              onClick={() => updateReviewStatus(item.id, "rejected")}
                              disabled={isBusy(item.id)}
                              className="p-1.5 bg-[#F5EFE0] border border-[#E8E2D5] rounded-lg text-[#2a2a2a] hover:text-rose-600 cursor-pointer"
                            >
                              {isBusy(item.id) ? <Loader2 size={13} className="animate-spin" /> : <Ban size={13} />}
                            </button>
                          )}
                          {item.status === "published" && (
                            <button
                              title={t.titleHideReview}
                              onClick={() => updateReviewStatus(item.id, "pending")}
                              disabled={isBusy(item.id)}
                              className="p-1.5 bg-[#F5EFE0] border border-[#E8E2D5] rounded-lg text-[#2a2a2a] hover:text-[#5A121D] cursor-pointer"
                            >
                              {isBusy(item.id) ? <Loader2 size={13} className="animate-spin" /> : <EyeOff size={13} />}
                            </button>
                          )}
                          <button
                            title={t.titleDelete}
                            onClick={() => handleDelete(item.id)}
                            disabled={isBusy(item.id)}
                            className="p-1.5 bg-[#F5EFE0] border border-[#E8E2D5] rounded-lg text-[#2a2a2a] hover:text-rose-600 cursor-pointer"
                          >
                            {isBusy(item.id) ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                          </button>
                          {item.status !== "published" && (
                            <button
                              title={t.titleApprove}
                              onClick={() => updateReviewStatus(item.id, "published")}
                              disabled={isBusy(item.id)}
                              className="px-2.5 py-1 bg-[#5A121D] text-white rounded-lg text-[10px] font-medium flex items-center gap-1 hover:bg-[#400c14] cursor-pointer"
                            >
                              {isBusy(item.id) ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                              <span>{t.publish}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                  </motion.div>
                ))
              ) : (
                <div className="col-span-full py-12 text-center text-xs text-[#2a2a2a]">
                  {t.noMatches}
                </div>
              )}
            </div>
          )

          }
        </motion.main>
      </div>

      {/* Edit Ulasan Modal */}
      <AnimatePresence>
        {editingReview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={handleCloseEdit}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(event) => event.stopPropagation()}
              className="bg-[#FFFBEF] rounded-2xl p-6 w-full max-w-lg shadow-xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-cormorant-garamond text-xl font-semibold text-[#5A121D]">
                  {t.editReviewModal}
                </h3>
                <button
                  onClick={handleCloseEdit}
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#F5EFE0] transition cursor-pointer"
                >
                  <X size={17} />
                </button>
              </div>

              <div className="space-y-4">
                {/* Rating */}
                <div>
                  <label className="block text-xs font-medium text-[#5A121D] mb-2">
                    {t.ratingLabel}
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setEditRating(value)}
                        className="cursor-pointer transition"
                      >
                        <Star
                          size={24}
                          className={
                            value <= editRating
                              ? "text-[#C28E62] fill-[#C28E62]"
                              : "text-[#E8E2D5]"
                          }
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-semibold text-[#5A121D]">
                      {editRating}/5
                    </span>
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label className="block text-xs font-medium text-[#5A121D] mb-2">
                    {t.titleLabel}
                  </label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder={t.titlePlaceholder}
                    className="w-full bg-[#FFFBEF] border border-[#D8B4B4] rounded-xl px-4 py-2.5 text-xs text-[#5A121D] outline-none focus:border-[#5A121D] transition"
                  />
                </div>

                {/* Comment */}
                <div>
                  <label className="block text-xs font-medium text-[#5A121D] mb-2">
                    {t.commentLabel}
                  </label>
                  <textarea
                    rows={4}
                    value={editComment}
                    onChange={(e) => setEditComment(e.target.value)}
                    placeholder={t.commentPlaceholder}
                    className="w-full bg-[#FFFBEF] border border-[#D8B4B4] rounded-xl px-4 py-2.5 text-xs text-[#5A121D] outline-none focus:border-[#5A121D] transition resize-none"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={handleCloseEdit}
                  className="px-5 py-2.5 rounded-lg border border-[#5A121D]/30 text-xs text-[#5A121D] hover:border-[#5A121D] transition cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={isBusy(editingReview.id)}
                  className="px-5 py-2.5 rounded-lg bg-[#5A121D] text-white text-xs font-medium hover:bg-[#400c14] disabled:opacity-60 transition cursor-pointer"
                >
                  {isBusy(editingReview.id) ? t.saving : t.saveChanges}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detail Ulasan Modal */}
      <AnimatePresence>
        {detailReview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={() => setDetailReview(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(event) => event.stopPropagation()}
              className="bg-[#FFFBEF] rounded-2xl p-6 w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-xl"
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-[#EAE1D0] border border-[#E8E2D5] shrink-0 flex items-center justify-center">
                    {detailReview.profile_image ? (
                      <img src={detailReview.profile_image} alt={detailReview.user_name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-poppins text-xs font-semibold text-[#5A121D]">{getInitials(detailReview.user_name)}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-poppins text-sm font-semibold text-[#5A121D] truncate">{detailReview.user_name}</h3>
                    <p className="text-[10px] text-[#2a2a2a]">
                      {t.verifiedBuyer} {detailReview.order_code ? `• ${detailReview.order_code}` : ""} • <span className="font-medium text-[#5A121D]">{formatDate(detailReview.created_at, lang)}</span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setDetailReview(null)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#F5EFE0] transition cursor-pointer shrink-0"
                  aria-label={t.cancel}
                >
                  <X size={17} />
                </button>
              </div>

              <div className="flex items-center gap-2 mb-3">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={13}
                      className={i < detailReview.rating ? "text-[#C28E62] fill-[#C28E62]" : "text-[#E8E2D5]"}
                    />
                  ))}
                </div>
                <span className="text-[10px] text-[#2a2a2a]">{detailReview.rating}/5</span>
                <span className={`ml-auto px-2 py-0.5 rounded-full text-[9px] font-medium ${
                  detailReview.status === "published"
                    ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                    : detailReview.status === "rejected"
                    ? "bg-rose-100 text-rose-700 border border-rose-200"
                    : "bg-amber-100 text-amber-800 border border-amber-200"
                }`}>
                  {t.statusLabels[detailReview.status] ?? detailReview.status}
                </span>
              </div>

              {detailReview.title && (
                <h4 className="text-sm font-semibold text-[#5A121D] mb-1">&ldquo;{detailReview.title}&rdquo;</h4>
              )}
              <p className="text-xs text-[#2a2a2a] leading-relaxed whitespace-pre-line">{detailReview.comment}</p>

              {(detailReview.photos.length > 0 || detailReview.video_url) && (
                <div className="mt-4 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/30 p-3">
                  <p className="text-[10px] font-medium text-[#5A121D] mb-2">{lang === "en" ? "Review Media" : "Media Ulasan"}</p>
                  <div className={`grid gap-3 ${detailReview.photos.length > 0 && detailReview.video_url ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
                    {detailReview.photos.length > 0 && (
                      <div>
                        <p className="text-[10px] text-[#2a2a2a] mb-1.5">{lang === "en" ? "Photos" : "Foto"}</p>
                        <div className={`grid gap-2 ${detailReview.video_url ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"}`}>
                          {detailReview.photos.map((photo, index) => (
                            <button
                              key={`${detailReview.id}-photo-${index}`}
                              type="button"
                              onClick={() => setPreviewMedia({ type: "image", src: photo })}
                              className="block cursor-pointer"
                            >
                              <img
                                src={photo}
                                alt={`${lang === "en" ? "Review photo" : "Foto ulasan"} ${index + 1}`}
                                className="w-full h-36 sm:h-44 object-cover rounded-lg border border-[#E8E2D5] bg-[#EAE1D0]"
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {detailReview.video_url && (
                      <div>
                        <p className="text-[10px] text-[#2a2a2a] mb-1.5">{t.reviewVideo}</p>
                        <button
                          type="button"
                          onClick={() => setPreviewMedia({ type: "video", src: detailReview.video_url! })}
                          className="block w-full cursor-pointer"
                        >
                          <video
                            preload="metadata"
                            src={detailReview.video_url}
                            className="w-full h-36 sm:h-44 object-cover rounded-lg border border-[#E8E2D5] bg-[#EAE1D0] pointer-events-none"
                          />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {detailReview.admin_reply && (
                <div className="mt-4 p-3 bg-[#EFE9D9]/70 border-l-2 border-[#5A121D] rounded-r-xl">
                  <p className="text-[10px] font-semibold text-[#5A121D] mb-0.5">{t.storeReply}</p>
                  <p className="text-xs text-[#2a2a2a] italic whitespace-pre-line">{detailReview.admin_reply}</p>
                </div>
              )}

              <div className="flex items-center gap-2.5 p-2 bg-[#F5EFE0]/80 border border-[#E8E2D5]/70 rounded-xl mt-4">
                <img src={detailReview.product_image || PLACEHOLDER_IMG} alt={detailReview.product_name} className="w-10 h-10 rounded-lg object-cover" />
                <div className="min-w-0">
                  <p className="text-[9px] text-[#2a2a2a] uppercase tracking-wider">{t.purchased}</p>
                  <p className="text-xs font-medium text-[#5A121D] truncate">{detailReview.product_name}</p>
                </div>
              </div>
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
                aria-label="Tutup"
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
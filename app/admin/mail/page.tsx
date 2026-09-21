"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Mail,
  Send,
  Trash2,
  Search,
  Loader2,
  CheckCircle2,
} from "lucide-react";

import Sidebar from "../components/sidebar";
import Navbar from "../components/navbar";

interface ContactMessage {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  message: string;
  status: "unread" | "read" | "replied" | "archived";
  admin_reply: string | null;
  created_at: string;
}

function formatDate(value: string | null) {
  if (!value) return "-";

  const date = new Date(value);

  if (isNaN(date.getTime())) return value;

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MailPage() {
  const [activeMenu, setActiveMenu] = useState("mail");
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [replyText, setReplyText] = useState("");
  const [savingReply, setSavingReply] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const currentMessage = messages.find((m) => m.id === selectedId) || null;

  async function fetchMessages() {
    setLoading(true);

    try {
      const res = await fetch("/api/admin/messages", {
        cache: "no-store",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Gagal mengambil pesan.");
      }

      const list: ContactMessage[] = Array.isArray(data.data) ? data.data : [];
      setMessages(list);

      if (list.length > 0) {
        const currentStillExists = list.some((m) => m.id === selectedId);
        if (!currentStillExists) {
          setSelectedId(list[0].id);
        }

        const selected = currentStillExists
          ? list.find((m) => m.id === selectedId)
          : list[0];

        if (selected) {
          setReplyText(selected.admin_reply ?? "");
        }
      } else {
        setSelectedId(null);
      }
    } catch (error: any) {
      console.error("Gagal ambil messages:", error);
      setFeedback({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchMessages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectMessage = (msg: ContactMessage) => {
    setSelectedId(msg.id);
    setReplyText(msg.admin_reply ?? "");
    setFeedback(null);

    if (msg.status === "unread") {
      fetch(`/api/admin/messages/${msg.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: "read", adminReply: msg.admin_reply ?? "" }),
      })
        .then(() => fetchMessages())
        .catch(() => {});
    }
  };

  const handleSaveReply = async () => {
    if (!currentMessage) return;

    const trimmed = replyText.trim();

    if (!trimmed) {
      setFeedback({ type: "error", message: "Balasan tidak boleh kosong." });
      return;
    }

    setSavingReply(true);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/messages/${currentMessage.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: "replied", adminReply: trimmed }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Gagal menyimpan balasan.");
      }

      setFeedback({
        type: "success",
        message: "Balasan tersimpan & pesan ditandai replied.",
      });

      await fetchMessages();
    } catch (error: any) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setSavingReply(false);
    }
  };

  const handleDelete = async () => {
    if (!currentMessage) return;

    const confirmed = window.confirm(
      "Apakah Anda yakin ingin menghapus pesan ini?"
    );

    if (!confirmed) return;

    try {
      const res = await fetch(`/api/admin/messages/${currentMessage.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Gagal menghapus pesan.");
      }

      setFeedback({ type: "success", message: "Pesan berhasil dihapus." });
      await fetchMessages();
    } catch (error: any) {
      setFeedback({ type: "error", message: error.message });
    }
  };

  const filteredMessages = messages.filter((msg) => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return true;

    return (
      msg.name.toLowerCase().includes(keyword) ||
      msg.email.toLowerCase().includes(keyword) ||
      msg.message.toLowerCase().includes(keyword)
    );
  });

  const unreadCount = messages.filter((m) => m.status === "unread").length;

  return (
    <div className="min-h-screen bg-[#FFFBEF] text-[#5A121D] font-poppins flex flex-col md:flex-row overflow-hidden">
      <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />

      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        <div className="bg-[#FFFBEF]/90 backdrop-blur-md px-6 md:px-8 pt-4 md:pt-5 z-25 sticky top-0">
          <Navbar title="Mail & Messages" />
        </div>

        <motion.main
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex-1 px-6 md:px-8 pb-8 overflow-hidden flex flex-col"
        >
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-5 flex-shrink-0">
            <div>
              <h2 className="font-cormorant-garamond text-3xl font-normal text-[#5A121D] mb-0.5">
                Customer Messages
              </h2>
              <p className="text-xs text-[#2a2a2a]">
                Pesan yang dikirim user dari form Mail di landing page.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <span className="px-3 py-1 bg-[#D8B4B4]/40 text-[#5A121D] text-[10px] rounded-full font-medium">
                  {unreadCount} belum dibaca
                </span>
              )}
            </div>
          </div>

          {feedback && (
            <div
              className={`mb-4 rounded-xl px-4 py-3 text-xs ${
                feedback.type === "success"
                  ? "bg-green-50 border border-green-200 text-green-800"
                  : "bg-red-50 border border-red-200 text-red-800"
              }`}
            >
              {feedback.message}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden pb-4">
            {/* LIST */}
            <div className="lg:col-span-5 bg-[#F5EFE0]/50 border border-[#E8E2D5] rounded-2xl flex flex-col overflow-hidden shadow-xs">
              <div className="p-3 border-b border-[#E8E2D5] bg-[#F5EFE0]/80">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#2a2a2a]/60">
                    <Search size={13} />
                  </span>
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari pesan..."
                    className="w-full pl-9 pr-4 py-1.5 text-xs bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D] placeholder:text-[#2a2a2a]/50 transition"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#E8E2D5]/60">
                {loading && (
                  <div className="p-6 text-center text-xs text-[#2a2a2a]">
                    Memuat pesan...
                  </div>
                )}

                {!loading && filteredMessages.length === 0 && (
                  <div className="p-6 text-center text-xs text-[#2a2a2a]">
                    Belum ada pesan dari user.
                  </div>
                )}

                {filteredMessages.map((msg) => {
                  const isSelected = msg.id === selectedId;
                  const isUnread = msg.status === "unread";

                  return (
                    <div
                      key={msg.id}
                      onClick={() => selectMessage(msg)}
                      className={`p-4 cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-[#D8B4B4]/30 border-l-4 border-l-[#5A121D]"
                          : "hover:bg-[#F5EFE0]/80"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`text-xs ${
                            isUnread
                              ? "font-bold text-[#5A121D]"
                              : "font-medium text-[#2a2a2a]"
                          }`}
                        >
                          {msg.name}
                        </span>
                        <span className="text-[10px] text-[#2a2a2a]">
                          {formatDate(msg.created_at)}
                        </span>
                      </div>

                      <p className="text-[10px] text-[#2a2a2a] mb-1 truncate">
                        {msg.email}
                      </p>

                      <p className="text-[11px] text-[#2a2a2a] line-clamp-1">
                        {msg.message}
                      </p>

                      <div className="flex items-center gap-2 mt-2">
                        {isUnread && (
                          <span className="bg-[#D8B4B4]/50 px-2 py-0.5 rounded-full text-[9px] text-[#5A121D] font-medium">
                            Unread
                          </span>
                        )}

                        {msg.status === "replied" && (
                          <span className="bg-[#B4D8C2]/60 px-2 py-0.5 rounded-full text-[9px] text-[#1F5434] font-medium">
                            Replied
                          </span>
                        )}

                        {msg.status === "archived" && (
                          <span className="bg-[#EAE1D0] px-2 py-0.5 rounded-full text-[9px] text-[#6B625E] font-medium">
                            Archived
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* DETAIL */}
            <div className="lg:col-span-7 bg-[#F5EFE0]/40 border border-[#E8E2D5] rounded-2xl flex flex-col overflow-hidden shadow-xs">
              {currentMessage ? (
                <div className="flex-1 flex flex-col p-6 overflow-y-auto">
                  <div className="flex items-start justify-between pb-4 border-b border-[#E8E2D5] mb-4">
                    <div>
                      <h3 className="font-cormorant-garamond text-2xl font-normal text-[#5A121D] mb-1">
                        {currentMessage.name}
                      </h3>
                      <p className="text-xs text-[#2a2a2a]">
                        From:{" "}
                        <strong className="text-[#5A121D]">
                          {currentMessage.email}
                        </strong>{" "}
                        · {formatDate(currentMessage.created_at)}
                      </p>
                    </div>

                    <button
                      onClick={handleDelete}
                      title="Hapus pesan"
                      className="p-2 bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl text-[#2a2a2a] hover:text-rose-600 hover:border-rose-200 transition cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="flex-1 text-xs text-[#2a2a2a] leading-relaxed whitespace-pre-line mb-4 bg-[#FFFBEF]/60 p-4 border border-[#E8E2D5]/60 rounded-xl">
                    {currentMessage.message}
                  </div>

                  {currentMessage.admin_reply && (
                    <div className="mb-4 bg-[#B4D8C2]/20 border border-[#B4D8C2]/40 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <CheckCircle2 size={13} className="text-[#1F5434]" />
                        <p className="text-[10px] uppercase tracking-wider text-[#1F5434] font-medium">
                          Balasan Admin
                        </p>
                      </div>
                      <p className="text-xs text-[#2a2a2a] whitespace-pre-line">
                        {currentMessage.admin_reply}
                      </p>
                    </div>
                  )}

                  <div className="mt-auto border-t border-[#E8E2D5] pt-4">
                    <div className="bg-[#FFFBEF] border border-[#E8E2D5] rounded-2xl p-3 shadow-xs">
                      <textarea
                        rows={3}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={`Balas pesan dari ${currentMessage.name}...`}
                        className="w-full text-xs bg-transparent focus:outline-none text-[#5A121D] placeholder:text-[#2a2a2a]/50 resize-none"
                      />
                      <div className="flex items-center justify-between pt-2 border-t border-[#E8E2D5]/50">
                        <p className="text-[10px] text-[#2a2a2a]/70">
                          Balasan ini akan tersimpan dan pesan ditandai replied.
                        </p>

                        <button
                          onClick={handleSaveReply}
                          disabled={savingReply || !replyText.trim()}
                          className="flex items-center gap-1.5 px-4 py-1.5 bg-[#5A121D] text-white rounded-xl text-xs font-medium hover:bg-[#400c14] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {savingReply ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Send size={13} />
                          )}
                          <span>{savingReply ? "Menyimpan..." : "Simpan Balasan"}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-[#2a2a2a]">
                  {loading ? "Memuat..." : "Pilih pesan untuk dibaca"}
                </div>
              )}
            </div>
          </div>
        </motion.main>
      </div>
    </div>
  );
}
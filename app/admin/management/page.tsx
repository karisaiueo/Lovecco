"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  UserCheck,
  UserX,
  ChevronLeft,
  ChevronRight,
  Search,
  Ban,
  ShieldAlert,
  Lock,
  Unlock,
  Loader2,
} from "lucide-react";

import Sidebar from "../components/sidebar";
import Navbar from "../components/navbar";
import { useLang } from "../../lib/lang";

interface AdminUser {
  id: string;
  name: string;
  username: string | null;
  email: string;
  phone: string | null;
  profile_image: string | null;
  role: "customer" | "admin";
  status: "active" | "blocked";
  created_at: string;
}

const PAGE_SIZE = 10;

export default function ManagementPage() {
  const [activeMenu, setActiveMenu] = useState("management");

  const { lang } = useLang();

  const dict = {
    id: {
      navbarTitle: "Manajemen",
      pageTitle: "Manajemen Pengguna",
      pageSubtitle:
        "Lihat data user yang terdaftar. Admin hanya dapat memblokir atau membuka blokir user, tidak dapat mengedit data user.",
      totalAccounts: "Total Akun",
      active: "Aktif",
      admins: "Admin",
      blocked: "Diblokir",
      showingUsers: (n: number) => `Menampilkan ${n} user terdaftar`,
      searchPlaceholder: "Cari nama, username, atau email...",
      thName: "Nama",
      thEmail: "Email",
      thRole: "Peran",
      thStatus: "Status",
      thJoined: "Bergabung",
      thActions: "Aksi",
      loadingUsers: "Memuat user...",
      noUsers: "Tidak ada user ditemukan.",
      activeStatus: "Aktif",
      blockedStatus: "Diblokir",
      roles: {
        customer: "Pelanggan",
        admin: "Admin",
      } as Record<string, string>,
      blockUser: "Blokir User",
      unblockUser: "Buka Blokir",
      showing: (from: number, to: number, total: number) =>
        `Menampilkan ${from} sampai ${to} dari ${total} user`,
      blockTitle: (name: string) => `Blokir "${name}"?`,
      unblockTitle: (name: string) => `Buka blokir "${name}"?`,
      blockBody:
        "User yang diblokir tidak dapat login atau mengakses akunnya hingga dibuka kembali.",
      unblockBody: "User akan dapat login kembali setelah blokir dibuka.",
      cancel: "Batal",
      saving: "Menyimpan...",
      blockAction: "Blokir",
      unblockAction: "Buka Blokir",
      errorLoadUsers: "Gagal mengambil data user.",
      errorUpdateStatus: "Gagal mengubah status user.",
    },
    en: {
      navbarTitle: "Management",
      pageTitle: "User Management",
      pageSubtitle:
        "View registered user data. Admins can only block or unblock users, not edit their data.",
      totalAccounts: "Total Accounts",
      active: "Active",
      admins: "Admins",
      blocked: "Blocked",
      showingUsers: (n: number) => `Showing ${n} registered users`,
      searchPlaceholder: "Search name, username, or email...",
      thName: "Name",
      thEmail: "Email",
      thRole: "Role",
      thStatus: "Status",
      thJoined: "Joined",
      thActions: "Actions",
      loadingUsers: "Loading users...",
      noUsers: "No users found.",
      activeStatus: "Active",
      blockedStatus: "Blocked",
      roles: {
        customer: "Customer",
        admin: "Admin",
      } as Record<string, string>,
      blockUser: "Block User",
      unblockUser: "Unblock User",
      showing: (from: number, to: number, total: number) =>
        `Showing ${from} to ${to} of ${total} users`,
      blockTitle: (name: string) => `Block "${name}"?`,
      unblockTitle: (name: string) => `Unblock "${name}"?`,
      blockBody:
        "Blocked users cannot log in or access their account until it is unblocked again.",
      unblockBody: "The user will be able to log in again after the block is lifted.",
      cancel: "Cancel",
      saving: "Saving...",
      blockAction: "Block",
      unblockAction: "Unblock",
      errorLoadUsers: "Failed to load users.",
      errorUpdateStatus: "Failed to update user status.",
    },
  };

  const t = dict[lang];

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    blocked: 0,
    admins: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [confirmUser, setConfirmUser] = useState<AdminUser | null>(null);
  const [updating, setUpdating] = useState(false);

  async function fetchUsers() {
    setLoading(true);

    try {
      const res = await fetch("/api/admin/users", {
        cache: "no-store",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || t.errorLoadUsers);
      }

      setUsers(Array.isArray(data.data) ? data.data : []);
      setStats(data.stats || { total: 0, active: 0, blocked: 0, admins: 0 });
    } catch (error: any) {
      console.error("Gagal ambil users:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) return users;

    return users.filter(
      (user) =>
        user.name.toLowerCase().includes(keyword) ||
        (user.username ?? "").toLowerCase().includes(keyword) ||
        user.email.toLowerCase().includes(keyword)
    );
  }, [users, search]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const pagedUsers = filteredUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleConfirmAction = async () => {
    if (!confirmUser) return;

    setUpdating(true);

    try {
      const newStatus = confirmUser.status === "active" ? "blocked" : "active";

      const res = await fetch(`/api/admin/users/${confirmUser.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || t.errorUpdateStatus);
      }

      setConfirmUser(null);
      await fetchUsers();
    } catch (error: any) {
      console.error("Gagal update status:", error);
      alert(error.message);
    } finally {
      setUpdating(false);
    }
  };

  const formatDate = (value: string) => {
    if (!value) return "-";

    const date = new Date(value);

    if (isNaN(date.getTime())) return value;

    return date.toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const initials = (name: string) =>
    name
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase();

  return (
    <div className="min-h-screen bg-[#FFFBEF] text-[#5A121D] font-poppins flex flex-col md:flex-row overflow-hidden">
      <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />

      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        <div className="bg-[#FFFBEF]/90 backdrop-blur-md px-6 md:px-8 pt-4 md:pt-5 z-25 sticky top-0">
          <Navbar title={t.navbarTitle} />
        </div>

        <motion.main
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex-1 px-6 md:px-8 pb-12 overflow-y-auto"
        >
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h2 className="font-cormorant-garamond text-4xl font-normal text-[#5A121D] mb-1">
                {t.pageTitle}
              </h2>
              <p className="text-xs text-[#2a2a2a]">
                {t.pageSubtitle}
              </p>
            </div>
          </div>

          {/* STATISTIK */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#5A121D] flex-shrink-0">
                <ShieldCheck size={20} />
              </div>
              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">
                  {t.totalAccounts}
                </p>
                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : stats.total}
                </h3>
              </div>
            </div>

            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-emerald-700 flex-shrink-0">
                <UserCheck size={20} />
              </div>
              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">
                  {t.active}
                </p>
                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : stats.active}
                </h3>
              </div>
            </div>

            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#B45309] flex-shrink-0">
                <ShieldAlert size={20} />
              </div>
              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">
                  {t.admins}
                </p>
                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : stats.admins}
                </h3>
              </div>
            </div>

            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-rose-700 flex-shrink-0">
                <UserX size={20} />
              </div>
              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">
                  {t.blocked}
                </p>
                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : stats.blocked}
                </h3>
              </div>
            </div>
          </div>

          {/* SEARCH */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-6">
            <p className="text-xs text-[#2a2a2a]">
              {t.showingUsers(users.length)}
            </p>

            <div className="relative w-full md:w-72">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#2a2a2a]/60">
                <Search size={14} />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={t.searchPlaceholder}
                className="w-full pl-9 pr-4 py-2 text-xs bg-[#F5EFE0]/50 border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D] placeholder:text-[#2a2a2a]/50 transition"
              />
            </div>
          </div>

          {/* TABEL */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="bg-[#F5EFE0]/40 border border-[#E8E2D5] rounded-2xl overflow-hidden shadow-sm mb-12 font-poppins"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8E2D5] text-[10px] tracking-widest uppercase text-[#2a2a2a] font-semibold bg-[#F5EFE0]/60">
                    <th className="py-3 px-6">{t.thName}</th>
                    <th className="py-3 px-6">{t.thEmail}</th>
                    <th className="py-3 px-6">{t.thRole}</th>
                    <th className="py-3 px-6">{t.thStatus}</th>
                    <th className="py-3 px-6">{t.thJoined}</th>
                    <th className="py-3 px-6 text-right">{t.thActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E2D5]/60 text-xs">
                  {loading && (
                    <tr>
                      <td colSpan={6} className="py-10 px-6 text-center text-[#2a2a2a]">
                        {t.loadingUsers}
                      </td>
                    </tr>
                  )}

                  {!loading && pagedUsers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 px-6 text-center text-[#2a2a2a]">
                        {t.noUsers}
                      </td>
                    </tr>
                  )}

                  {pagedUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="transition-colors hover:bg-[#F5EFE0]/80"
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full overflow-hidden border border-[#E8E2D5] bg-[#D8B4B4]/40 flex-shrink-0 flex items-center justify-center text-[11px] font-semibold text-[#5A121D]">
                            {user.profile_image ? (
                              <img
                                src={user.profile_image}
                                alt={user.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              initials(user.name)
                            )}
                          </div>

                          <div>
                            <span className="text-xs font-semibold text-[#5A121D]">
                              {user.name}
                            </span>
                            <p className="text-[10px] text-[#2a2a2a]">
                              @{user.username ?? "-"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-6 text-[#2a2a2a] text-xs">
                        {user.email}
                      </td>

                      <td className="py-4 px-6">
                        <span className="inline-block px-3 py-1 bg-[#D8B4B4]/30 border border-[#D8B4B4]/50 rounded-full text-[10px] text-[#5A121D] font-medium capitalize">
                          {t.roles[user.role] ?? user.role}
                        </span>
                      </td>

                      <td className="py-4 px-6">
                        {user.status === "active" ? (
                          <span className="inline-block px-3 py-1 bg-[#B4D8C2]/60 border border-[#B4D8C2]/70 rounded-full text-[10px] text-[#1F5434] font-medium">
                            {t.activeStatus}
                          </span>
                        ) : (
                          <span className="inline-block px-3 py-1 bg-[#F0C4C4]/60 border border-[#F0C4C4]/70 rounded-full text-[10px] text-[#7A1D1D] font-medium">
                            {t.blockedStatus}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-6 text-[#2a2a2a] text-xs">
                        {formatDate(user.created_at)}
                      </td>

                      <td className="py-4 px-6 text-right">
                        {user.role === "admin" ? (
                          <span className="text-[10px] text-[#2a2a2a]/60 italic">
                            {t.roles.admin}
                          </span>
                        ) : user.status === "active" ? (
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            title={t.blockUser}
                            onClick={() => setConfirmUser(user)}
                            className="p-1.5 bg-[#F5EFE0] border border-[#E8E2D5] rounded-lg text-[#2a2a2a] hover:text-rose-600 hover:bg-rose-100/50 cursor-pointer"
                          >
                            <Ban size={14} />
                          </motion.button>
                        ) : (
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            title={t.unblockUser}
                            onClick={() => setConfirmUser(user)}
                            className="p-1.5 bg-[#F5EFE0] border border-[#E8E2D5] rounded-lg text-[#2a2a2a] hover:text-emerald-600 hover:bg-emerald-100/50 cursor-pointer"
                          >
                            <Unlock size={14} />
                          </motion.button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="flex items-center justify-between p-4 px-6 border-t border-[#E8E2D5] text-xs text-[#2a2a2a] bg-[#F5EFE0]/60">
              <span>
                {t.showing(
                  filteredUsers.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1,
                  Math.min(page * PAGE_SIZE, filteredUsers.length),
                  filteredUsers.length,
                )}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#E8E2D5] hover:bg-[#D8B4B4]/30 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={14} />
                </button>

                <span className="px-2">
                  {page} / {totalPages}
                </span>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#E8E2D5] hover:bg-[#D8B4B4]/30 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.main>
      </div>

      {/* KONFIRMASI BLOCK / UNBLOCK */}
      <AnimatePresence>
        {confirmUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={() => !updating && setConfirmUser(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FFFBEF] rounded-2xl p-6 w-full max-w-sm shadow-xl text-center"
            >
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${
                  confirmUser.status === "active"
                    ? "bg-rose-100 text-rose-600"
                    : "bg-emerald-100 text-emerald-600"
                }`}
              >
                {confirmUser.status === "active" ? (
                  <Lock size={20} />
                ) : (
                  <Unlock size={20} />
                )}
              </div>

              <h3 className="font-cormorant-garamond text-xl font-semibold text-[#5A121D] mb-2">
                {confirmUser.status === "active"
                  ? t.blockTitle(confirmUser.name)
                  : t.unblockTitle(confirmUser.name)}
              </h3>

              <p className="text-xs text-[#2a2a2a] mb-6">
                {confirmUser.status === "active"
                  ? t.blockBody
                  : t.unblockBody}
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmUser(null)}
                  disabled={updating}
                  className="flex-1 py-2.5 border border-[#E8E2D5] rounded-xl text-xs font-medium text-[#5A121D] hover:bg-[#F5EFE0] transition cursor-pointer disabled:opacity-50"
                >
                  {t.cancel}
                </button>

                <button
                  onClick={handleConfirmAction}
                  disabled={updating}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-medium text-white transition cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2 ${
                    confirmUser.status === "active"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >
                  {updating ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : confirmUser.status === "active" ? (
                    <Ban size={14} />
                  ) : (
                    <Unlock size={14} />
                  )}
                  {updating
                    ? t.saving
                    : confirmUser.status === "active"
                    ? t.blockAction
                    : t.unblockAction}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
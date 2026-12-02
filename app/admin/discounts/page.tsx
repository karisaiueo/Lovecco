"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BadgePercent,
  CalendarDays,
  Loader2,
  Pencil,
  Plus,
  Power,
  Receipt,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";

import Sidebar from "../components/sidebar";
import Navbar from "../components/navbar";
import { useLang } from "../../lib/lang";

type DiscountType = "percentage" | "nominal";
type DiscountStatus = "active" | "inactive" | "scheduled" | "expired";

interface AdminDiscount {
  id: string;
  name: string;
  code: string | null;
  type: DiscountType;
  value: number;
  minPurchase: number;
  maxDiscount: number | null;
  startAt: string;
  endAt: string;
  isActive: boolean;
  status: DiscountStatus;
  statusLabel: string;
  usedCount: number;
}

interface DiscountStats {
  total: number;
  active: number;
  inactive: number;
  scheduled: number;
  expired: number;
}

interface DiscountFormState {
  name: string;
  code: string;
  type: DiscountType;
  value: string;
  minPurchase: string;
  maxDiscount: string;
  startAt: string;
  endAt: string;
  isActive: boolean;
}

interface SettingsFormState {
  adminFeeType: "fixed" | "percentage";
  adminFeeValue: string;
  taxPercentage: string;
  wrappingPrice: string;
}

const STATUS_STYLES: Record<DiscountStatus, string> = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  inactive: "bg-[#2a2a2a]/5 text-[#2a2a2a]/70 border-[#E8E2D5]",
  scheduled: "bg-amber-50 text-amber-700 border-amber-200",
  expired: "bg-red-50 text-red-700 border-red-200",
};

const STATUS_DOT: Record<DiscountStatus, string> = {
  active: "bg-emerald-500",
  inactive: "bg-[#2a2a2a]/30",
  scheduled: "bg-amber-500",
  expired: "bg-red-500",
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toLocalDateTime(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function defaultRange() {
  const start = new Date();
  const end = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);

  return {
    startAt: toLocalDateTime(start),
    endAt: toLocalDateTime(end),
  };
}

function formatIDR(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const COPY = {
  id: {
    navbarTitle: "Diskon & Biaya Checkout",
    pageTitle: "Diskon & Voucher",
    pageSubtitle:
      "Atur promo, kode voucher, dan biaya tambahan yang muncul di halaman checkout.",
    tabDiscounts: "Daftar Diskon",
    tabSettings: "Biaya Checkout",
    addDiscount: "Tambah Diskon",
    searchPlaceholder: "Cari nama atau kode voucher...",
    statTotal: "Total Diskon",
    statActive: "Aktif",
    statScheduled: "Terjadwal",
    statExpired: "Kedaluwarsa",
    statInactive: "Nonaktif",
    noDiscounts: "Belum ada diskon.",
    noDiscountsDesc:
      "Buat promo pertama Anda supaya pelanggan bisa memakai kode voucher di checkout.",
    noMatches: "Tidak ada diskon yang cocok dengan pencarian.",
    noCode: "Tanpa kode voucher",
    used: "dipakai",
    typePercentage: "Persentase",
    typeNominal: "Nominal",
    minPurchase: "Min. pembelian",
    maxDiscount: "Maks. potongan",
    noLimit: "Tanpa batas",
    period: "Periode",
    activate: "Aktifkan",
    deactivate: "Nonaktifkan",
    edit: "Edit",
    delete: "Hapus",
    loading: "Memuat data...",
    emptySearch: "-",
    formAddTitle: "Tambah Diskon",
    formEditTitle: "Edit Diskon",
    formSubtitle: "Isi detail promo di bawah ini.",
    nameLabel: "Nama diskon / promo *",
    namePlaceholder: "Contoh: Promo Hari Ibu",
    codeLabel: "Kode voucher (opsional)",
    codePlaceholder: "Contoh: LOVE10",
    codeHint:
      "Kosongkan jika promo tidak memakai kode. Kode otomatis diubah ke huruf besar.",
    typeLabel: "Jenis diskon",
    valueLabel: "Besaran diskon",
    valuePlaceholderPercentage: "Contoh: 10",
    valuePlaceholderNominal: "Contoh: 15000",
    minPurchaseLabel: "Minimal pembelian",
    minPurchaseHint: "Isi 0 jika tidak ada minimal pembelian.",
    maxDiscountLabel: "Maksimal potongan (opsional)",
    maxDiscountHint: "Hanya berlaku untuk diskon persentase.",
    startLabel: "Tanggal mulai",
    endLabel: "Tanggal berakhir",
    activeLabel: "Status aktif",
    activeHint: "Promo hanya bisa dipakai pelanggan saat status aktif.",
    saving: "Menyimpan...",
    save: "Simpan Diskon",
    cancel: "Batal",
    errorLoad: "Gagal memuat daftar diskon.",
    errorSave: "Gagal menyimpan diskon.",
    errorToggle: "Gagal mengubah status diskon.",
    errorDelete: "Gagal menghapus diskon.",
    confirmDelete: (name: string) =>
      `Hapus diskon "${name}"? Tindakan ini tidak bisa dibatalkan.`,
    settingsTitle: "Pengaturan Biaya Checkout",
    settingsSubtitle:
      "Nilai di bawah ini langsung dipakai untuk menghitung total pembayaran pelanggan.",
    feeSection: "Biaya Admin, Pajak & Wrapping",
    adminFeeType: "Jenis biaya admin",
    adminFixed: "Nominal tetap",
    adminPercentage: "Persentase dari subtotal",
    adminFeeValue: "Nilai biaya admin",
    taxPercentage: "Pajak (%)",
    taxHint: "Isi 0 jika tidak ada pajak.",
    wrappingPrice: "Biaya wrapping tambahan",
    wrappingHint:
      "Hanya ditambahkan jika pelanggan memilih wrapping. Isi 0 jika gratis.",
    saveSettings: "Simpan Pengaturan",
    savingSettings: "Menyimpan...",
    errorSettings: "Gagal memuat pengaturan checkout.",
    errorSaveSettings: "Gagal menyimpan pengaturan checkout.",
    saved: "Pengaturan berhasil disimpan.",
    adminFeeInfo:
      "Biaya admin persentase dihitung dari subtotal produk + biaya tambahan.",
    taxInfo: "Pajak dihitung dari subtotal + ongkir + biaya admin.",
  },
  en: {
    navbarTitle: "Discounts & Checkout Fees",
    pageSubtitle:
      "Manage promos, voucher codes, and extra fees shown on the checkout page.",
    tabDiscounts: "Discount List",
    tabSettings: "Checkout Fees",
    addDiscount: "Add Discount",
    searchPlaceholder: "Search name or voucher code...",
    statTotal: "Total Discounts",
    statActive: "Active",
    statScheduled: "Scheduled",
    statExpired: "Expired",
    statInactive: "Inactive",
    noDiscounts: "No discounts yet.",
    noDiscountsDesc:
      "Create your first promo so customers can use a voucher code at checkout.",
    noMatches: "No discounts match your search.",
    noCode: "No voucher code",
    used: "used",
    typePercentage: "Percentage",
    typeNominal: "Nominal",
    minPurchase: "Min. purchase",
    maxDiscount: "Max. discount",
    noLimit: "No limit",
    period: "Period",
    activate: "Activate",
    deactivate: "Deactivate",
    edit: "Edit",
    delete: "Delete",
    loading: "Loading data...",
    emptySearch: "-",
    formAddTitle: "Add Discount",
    formEditTitle: "Edit Discount",
    formSubtitle: "Fill in the promo details below.",
    nameLabel: "Discount / promo name *",
    namePlaceholder: "Example: Mother's Day Promo",
    codeLabel: "Voucher code (optional)",
    codePlaceholder: "Example: LOVE10",
    codeHint:
      "Leave empty if the promo has no code. Codes are automatically uppercase.",
    typeLabel: "Discount type",
    valueLabel: "Discount value",
    valuePlaceholderPercentage: "Example: 10",
    valuePlaceholderNominal: "Example: 15000",
    minPurchaseLabel: "Minimum purchase",
    minPurchaseHint: "Set 0 if there is no minimum purchase.",
    maxDiscountLabel: "Maximum discount (optional)",
    maxDiscountHint: "Only applies to percentage discounts.",
    startLabel: "Start date",
    endLabel: "End date",
    activeLabel: "Active status",
    activeHint: "Customers can only use the promo while it is active.",
    saving: "Saving...",
    save: "Save Discount",
    cancel: "Cancel",
    errorLoad: "Failed to load discounts.",
    errorSave: "Failed to save discount.",
    errorToggle: "Failed to change discount status.",
    errorDelete: "Failed to delete discount.",
    confirmDelete: (name: string) =>
      `Delete the "${name}" discount? This action cannot be undone.`,
    settingsTitle: "Checkout Fee Settings",
    settingsSubtitle:
      "These values are used directly to calculate the customer's total payment.",
    feeSection: "Admin Fee, Tax & Wrapping",
    adminFeeType: "Admin fee type",
    adminFixed: "Fixed amount",
    adminPercentage: "Percentage of subtotal",
    adminFeeValue: "Admin fee value",
    taxPercentage: "Tax (%)",
    taxHint: "Set 0 if there is no tax.",
    wrappingPrice: "Additional wrapping fee",
    wrappingHint:
      "Only added when the customer selects wrapping. Set 0 for free.",
    saveSettings: "Save Settings",
    savingSettings: "Saving...",
    errorSettings: "Failed to load checkout settings.",
    errorSaveSettings: "Failed to save checkout settings.",
    saved: "Settings saved successfully.",
    adminFeeInfo:
      "Percentage admin fee is calculated from product subtotal + add-ons.",
    taxInfo: "Tax is calculated from subtotal + shipping + admin fee.",
  },
} as const;

export default function AdminDiscountsPage() {
  const { lang } = useLang();
  const t = COPY[lang];

  const [activeMenu, setActiveMenu] = useState("discounts");
  const [activeTab, setActiveTab] = useState<"discounts" | "settings">(
    "discounts"
  );

  const [discounts, setDiscounts] = useState<AdminDiscount[]>([]);
  const [stats, setStats] = useState<DiscountStats>({
    total: 0,
    active: 0,
    inactive: 0,
    scheduled: 0,
    expired: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<DiscountFormState>({
    name: "",
    code: "",
    type: "percentage",
    value: "",
    minPurchase: "",
    maxDiscount: "",
    ...defaultRange(),
    isActive: true,
  });
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [settings, setSettings] = useState<SettingsFormState>({
    adminFeeType: "fixed",
    adminFeeValue: "0",
    taxPercentage: "0",
    wrappingPrice: "0",
  });
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState("");
  const [settingsError, setSettingsError] = useState("");

  const loadDiscounts = async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/admin/discounts", {
        cache: "no-store",
        credentials: "include",
      });
      const result = await response.json().catch(() => null);

      if (!response.ok) {
        alert(result?.message ?? t.errorLoad);
        return;
      }

      setDiscounts(Array.isArray(result?.data?.discounts) ? result.data.discounts : []);
      setStats(
        result?.data?.stats ?? {
          total: 0,
          active: 0,
          inactive: 0,
          scheduled: 0,
          expired: 0,
        }
      );
    } catch (error) {
      console.error("ADMIN_DISCOUNTS_LOAD_ERROR", error);
      alert(t.errorLoad);
    } finally {
      setLoading(false);
    }
  };

  const loadSettings = async () => {
    setSettingsLoading(true);
    setSettingsError("");

    try {
      const response = await fetch("/api/admin/store-settings", {
        cache: "no-store",
        credentials: "include",
      });
      const result = await response.json().catch(() => null);

      if (!response.ok) {
        setSettingsError(result?.message ?? t.errorSettings);
        return;
      }

      const data = result?.data ?? {};

      setSettings({
        adminFeeType:
          data.adminFeeType === "percentage" ? "percentage" : "fixed",
        adminFeeValue: String(data.adminFeeValue ?? 0),
        taxPercentage: String(data.taxPercentage ?? 0),
        wrappingPrice: String(data.wrappingPrice ?? 0),
      });
    } catch (error) {
      console.error("ADMIN_STORE_SETTINGS_LOAD_ERROR", error);
      setSettingsError(t.errorSettings);
    } finally {
      setSettingsLoading(false);
    }
  };

  useEffect(() => {
    loadDiscounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeTab === "settings") {
      loadSettings();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const filteredDiscounts = useMemo(() => {
    const keyword = searchQuery.toLowerCase().trim();

    if (!keyword) return discounts;

    return discounts.filter(
      (item) =>
        item.name.toLowerCase().includes(keyword) ||
        (item.code ?? "").toLowerCase().includes(keyword)
    );
  }, [discounts, searchQuery]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      name: "",
      code: "",
      type: "percentage",
      value: "",
      minPurchase: "",
      maxDiscount: "",
      ...defaultRange(),
      isActive: true,
    });
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (item: AdminDiscount) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      code: item.code ?? "",
      type: item.type,
      value: String(item.value),
      minPurchase: item.minPurchase ? String(item.minPurchase) : "",
      maxDiscount:
        item.maxDiscount === null || item.maxDiscount === undefined
          ? ""
          : String(item.maxDiscount),
      startAt: toLocalDateTime(item.startAt),
      endAt: toLocalDateTime(item.endAt),
      isActive: item.isActive,
    });
    setFormError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingId(null);
    setFormError("");
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setFormError(t.nameLabel.replace(" *", "") + " wajib diisi.");
      return;
    }

    setSaving(true);
    setFormError("");

    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim() || null,
        type: form.type,
        value: Number(form.value),
        minPurchase:
          form.minPurchase.trim() === "" ? 0 : Number(form.minPurchase),
        maxDiscount:
          form.type === "percentage" && form.maxDiscount.trim() !== ""
            ? Number(form.maxDiscount)
            : null,
        startAt: form.startAt,
        endAt: form.endAt,
        isActive: form.isActive,
      };

      const response = await fetch(
        editingId
          ? `/api/admin/discounts/${editingId}`
          : "/api/admin/discounts",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        setFormError(result?.message ?? t.errorSave);
        return;
      }

      setFormOpen(false);
      setEditingId(null);
      await loadDiscounts();
    } catch (error) {
      console.error("ADMIN_DISCOUNT_SAVE_ERROR", error);
      setFormError(t.errorSave);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: AdminDiscount) => {
    setBusyId(item.id);

    try {
      const response = await fetch(`/api/admin/discounts/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isActive: !item.isActive }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        alert(result?.message ?? t.errorToggle);
        return;
      }

      await loadDiscounts();
    } catch (error) {
      console.error("ADMIN_DISCOUNT_TOGGLE_ERROR", error);
      alert(t.errorToggle);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: AdminDiscount) => {
    if (!window.confirm(t.confirmDelete(item.name))) return;

    setBusyId(item.id);

    try {
      const response = await fetch(`/api/admin/discounts/${item.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        alert(result?.message ?? t.errorDelete);
        return;
      }

      await loadDiscounts();
    } catch (error) {
      console.error("ADMIN_DISCOUNT_DELETE_ERROR", error);
      alert(t.errorDelete);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async () => {
    setSettingsSaving(true);
    setSettingsError("");
    setSettingsMessage("");

    try {
      const response = await fetch("/api/admin/store-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          adminFeeType: settings.adminFeeType,
          adminFeeValue: Number(settings.adminFeeValue),
          taxPercentage: Number(settings.taxPercentage),
          wrappingPrice: Number(settings.wrappingPrice),
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        setSettingsError(result?.message ?? t.errorSaveSettings);
        return;
      }

      setSettingsMessage(t.saved);
      await loadSettings();
    } catch (error) {
      console.error("ADMIN_STORE_SETTINGS_SAVE_ERROR", error);
      setSettingsError(t.errorSaveSettings);
    } finally {
      setSettingsSaving(false);
    }
  };

  const statCards = [
    { label: t.statTotal, value: stats.total, color: "text-[#5A121D]" },
    { label: t.statActive, value: stats.active, color: "text-emerald-700" },
    { label: t.statScheduled, value: stats.scheduled, color: "text-amber-700" },
    { label: t.statExpired, value: stats.expired, color: "text-red-700" },
    {
      label: t.statInactive,
      value: stats.inactive,
      color: "text-[#2a2a2a]/70",
    },
  ];

  const inputClass =
    "w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition";

  const labelClass =
    "block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-1.5";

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
          {/* HEADER */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
            <div>
              <p className="font-poppins text-[11px] text-[#2a2a2a] mt-1 max-w-2xl">
                {t.pageSubtitle}
              </p>
            </div>

            {activeTab === "discounts" && (
              <button
                onClick={openAdd}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#5A121D] text-[#FFFBEF] px-4 py-2.5 text-xs font-semibold hover:bg-[#4a0e17] transition cursor-pointer"
              >
                <Plus size={15} />
                {t.addDiscount}
              </button>
            )}
          </div>

          {/* TABS */}
          <div className="flex items-center gap-1 bg-[#F5EFE0]/60 border border-[#E8E2D5] p-1 rounded-xl w-fit mb-6">
            <button
              onClick={() => setActiveTab("discounts")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                activeTab === "discounts"
                  ? "bg-[#FFFBEF] text-[#5A121D] shadow-sm"
                  : "text-[#2a2a2a]/70 hover:text-[#5A121D]"
              }`}
            >
              <BadgePercent size={14} />
              {t.tabDiscounts}
            </button>

            <button
              onClick={() => setActiveTab("settings")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                activeTab === "settings"
                  ? "bg-[#FFFBEF] text-[#5A121D] shadow-sm"
                  : "text-[#2a2a2a]/70 hover:text-[#5A121D]"
              }`}
            >
              <Receipt size={14} />
              {t.tabSettings}
            </button>
          </div>

          {/* =================================================
              TAB: DAFTAR DISKON
          ================================================= */}
          {activeTab === "discounts" && (
            <div>
              {/* STATS */}
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 mb-6">
                {statCards.map((card) => (
                  <div
                    key={card.label}
                    className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl px-4 py-3"
                  >
                    <p className="font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a]/70">
                      {card.label}
                    </p>
                    <p className={`font-cormorant-garamond text-3xl mt-0.5 ${card.color}`}>
                      {card.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* SEARCH */}
              <div className="relative mb-5 max-w-md">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#2a2a2a]/50"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={t.searchPlaceholder}
                  className={`${inputClass} pl-9`}
                />
              </div>

              {loading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-[#2a2a2a]/70 text-xs">
                  <Loader2 size={16} className="animate-spin" />
                  {t.loading}
                </div>
              ) : filteredDiscounts.length === 0 ? (
                <div className="text-center bg-[#F5EFE0]/40 border border-[#E8E2D5] rounded-2xl py-14 px-6">
                  <BadgePercent
                    size={36}
                    className="mx-auto text-[#5A121D]/30 mb-3"
                  />
                  <h2 className="font-cormorant-garamond text-2xl text-[#5A121D]">
                    {discounts.length === 0 ? t.noDiscounts : t.noMatches}
                  </h2>
                  {discounts.length === 0 && (
                    <p className="font-poppins text-[11px] text-[#2a2a2a] mt-1 max-w-md mx-auto">
                      {t.noDiscountsDesc}
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  <AnimatePresence initial={false}>
                    {filteredDiscounts.map((item) => {
                      const busy = busyId === item.id;

                      return (
                        <motion.div
                          key={item.id}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.98 }}
                          transition={{ duration: 0.2 }}
                          className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 flex flex-col gap-4"
                        >
                          {/* TITLE */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="font-cormorant-garamond text-xl text-[#5A121D] truncate">
                                {item.name}
                              </h3>

                              <div className="flex flex-wrap items-center gap-2 mt-1">
                                <span className="inline-flex items-center gap-1 font-poppins text-[10px] font-semibold tracking-wider text-[#5A121D] bg-[#D8B4B4]/40 border border-[#D8B4B4]/60 rounded-md px-2 py-0.5">
                                  <BadgePercent size={11} />
                                  {item.code || t.noCode}
                                </span>

                                <span className="font-poppins text-[10px] text-[#2a2a2a]/70">
                                  {item.usedCount} {t.used}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap ${
                                STATUS_STYLES[item.status]
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  STATUS_DOT[item.status]
                                }`}
                              />
                              {item.statusLabel}
                            </span>
                          </div>

                          {/* VALUE */}
                          <div className="grid grid-cols-2 gap-3">
                            <div className="bg-[#FFFBEF]/70 border border-[#E8E2D5] rounded-xl px-3 py-2.5">
                              <p className="font-poppins text-[9px] uppercase tracking-wider text-[#2a2a2a]/60">
                                {item.type === "percentage"
                                  ? t.typePercentage
                                  : t.typeNominal}
                              </p>
                              <p className="font-poppins text-sm font-semibold text-[#5A121D] mt-0.5">
                                {item.type === "percentage"
                                  ? `${item.value}%`
                                  : formatIDR(item.value)}
                              </p>
                            </div>

                            <div className="bg-[#FFFBEF]/70 border border-[#E8E2D5] rounded-xl px-3 py-2.5">
                              <p className="font-poppins text-[9px] uppercase tracking-wider text-[#2a2a2a]/60">
                                {t.minPurchase}
                              </p>
                              <p className="font-poppins text-sm font-semibold text-[#5A121D] mt-0.5">
                                {item.minPurchase > 0
                                  ? formatIDR(item.minPurchase)
                                  : t.emptySearch}
                              </p>
                            </div>
                          </div>

                          {item.type === "percentage" && (
                            <div className="flex items-center justify-between font-poppins text-[10px] text-[#2a2a2a]">
                              <span>{t.maxDiscount}</span>
                              <span className="font-semibold text-[#5A121D]">
                                {item.maxDiscount !== null &&
                                item.maxDiscount > 0
                                  ? formatIDR(item.maxDiscount)
                                  : t.noLimit}
                              </span>
                            </div>
                          )}

                          {/* PERIOD */}
                          <div className="flex items-start gap-2 font-poppins text-[10px] text-[#2a2a2a]">
                            <CalendarDays
                              size={13}
                              className="text-[#5A121D]/60 mt-0.5 flex-shrink-0"
                            />
                            <div>
                              <p className="text-[9px] uppercase tracking-wider text-[#2a2a2a]/60">
                                {t.period}
                              </p>
                              <p>
                                {formatDate(item.startAt)} —{" "}
                                {formatDate(item.endAt)}
                              </p>
                            </div>
                          </div>

                          {/* ACTIONS */}
                          <div className="flex flex-wrap items-center gap-2 border-t border-[#E8E2D5] pt-3 mt-auto">
                            <button
                              onClick={() => handleToggle(item)}
                              disabled={busy}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[10px] font-semibold transition cursor-pointer disabled:opacity-60 ${
                                item.isActive
                                  ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              }`}
                            >
                              {busy ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <Power size={12} />
                              )}
                              {item.isActive ? t.deactivate : t.activate}
                            </button>

                            <button
                              onClick={() => openEdit(item)}
                              disabled={busy}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E2D5] bg-[#FFFBEF] px-3 py-1.5 text-[10px] font-semibold text-[#5A121D] hover:border-[#5A121D]/40 transition cursor-pointer disabled:opacity-60"
                            >
                              <Pencil size={12} />
                              {t.edit}
                            </button>

                            <button
                              onClick={() => handleDelete(item)}
                              disabled={busy}
                              className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-[10px] font-semibold text-red-700 hover:bg-red-100 transition cursor-pointer disabled:opacity-60"
                            >
                              <Trash2 size={12} />
                              {t.delete}
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>
          )}

          {/* =================================================
              TAB: BIAYA CHECKOUT
          ================================================= */}
          {activeTab === "settings" && (
            <div className="max-w-3xl">
              <div className="mb-5">
                <h2 className="font-cormorant-garamond text-2xl text-[#5A121D]">
                  {t.settingsTitle}
                </h2>
                <p className="font-poppins text-[11px] text-[#2a2a2a] mt-1">
                  {t.settingsSubtitle}
                </p>
              </div>

              {settingsLoading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-[#2a2a2a]/70 text-xs">
                  <Loader2 size={16} className="animate-spin" />
                  {t.loading}
                </div>
              ) : (
                <div className="space-y-5">
                  {/* BIAYA ADMIN, PAJAK, WRAPPING */}
                  <section className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 sm:p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-9 h-9 rounded-full bg-[#5A121D]/10 flex items-center justify-center text-[#5A121D]">
                        <Receipt size={16} />
                      </div>
                      <h3 className="font-cormorant-garamond text-xl text-[#5A121D]">
                        {t.feeSection}
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelClass}>{t.adminFeeType}</label>
                        <select
                          value={settings.adminFeeType}
                          onChange={(event) =>
                            setSettings((prev) => ({
                              ...prev,
                              adminFeeType:
                                event.target.value === "percentage"
                                  ? "percentage"
                                  : "fixed",
                            }))
                          }
                          className={inputClass}
                        >
                          <option value="fixed">{t.adminFixed}</option>
                          <option value="percentage">{t.adminPercentage}</option>
                        </select>
                      </div>

                      <div>
                        <label className={labelClass}>{t.adminFeeValue}</label>
                        <input
                          type="number"
                          min={0}
                          value={settings.adminFeeValue}
                          onChange={(event) =>
                            setSettings((prev) => ({
                              ...prev,
                              adminFeeValue: event.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                        <p className="font-poppins text-[9px] text-[#2a2a2a]/60 mt-1">
                          {t.adminFeeInfo}
                        </p>
                      </div>

                      <div>
                        <label className={labelClass}>{t.taxPercentage}</label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={settings.taxPercentage}
                          onChange={(event) =>
                            setSettings((prev) => ({
                              ...prev,
                              taxPercentage: event.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                        <p className="font-poppins text-[9px] text-[#2a2a2a]/60 mt-1">
                          {t.taxHint} {t.taxInfo}
                        </p>
                      </div>

                      <div>
                        <label className={labelClass}>{t.wrappingPrice}</label>
                        <input
                          type="number"
                          min={0}
                          value={settings.wrappingPrice}
                          onChange={(event) =>
                            setSettings((prev) => ({
                              ...prev,
                              wrappingPrice: event.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                        <p className="font-poppins text-[9px] text-[#2a2a2a]/60 mt-1">
                          {t.wrappingHint}
                        </p>
                      </div>
                    </div>
                  </section>

                  {settingsError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800">
                      {settingsError}
                    </div>
                  )}

                  {settingsMessage && !settingsError && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-800">
                      {settingsMessage}
                    </div>
                  )}

                  <button
                    onClick={handleSaveSettings}
                    disabled={settingsSaving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#5A121D] text-[#FFFBEF] px-5 py-2.5 text-xs font-semibold hover:bg-[#4a0e17] transition cursor-pointer disabled:opacity-60"
                  >
                    {settingsSaving ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Save size={14} />
                    )}
                    {settingsSaving ? t.savingSettings : t.saveSettings}
                  </button>
                </div>
              )}
            </div>
          )}
        </motion.main>
      </div>

      {/* =====================================================
          MODAL FORM DISKON
      ===================================================== */}
      <AnimatePresence>
        {formOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={closeForm}
              className="absolute inset-0 bg-[#2a2a2a]/50"
            />

            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-[#FFFBEF] border border-[#E8E2D5] rounded-2xl shadow-2xl p-5 sm:p-6 font-poppins"
            >
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-cormorant-garamond text-2xl text-[#5A121D]">
                    {editingId ? t.formEditTitle : t.formAddTitle}
                  </h2>
                  <p className="font-poppins text-[10px] text-[#2a2a2a] mt-0.5">
                    {t.formSubtitle}
                  </p>
                </div>

                <button
                  onClick={closeForm}
                  aria-label={t.cancel}
                  className="text-[#2a2a2a] hover:text-[#5A121D] transition cursor-pointer p-1"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={labelClass}>{t.nameLabel}</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, name: event.target.value }))
                    }
                    placeholder={t.namePlaceholder}
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>{t.codeLabel}</label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, code: event.target.value }))
                    }
                    placeholder={t.codePlaceholder}
                    className={`${inputClass} uppercase`}
                  />
                  <p className="font-poppins text-[9px] text-[#2a2a2a]/60 mt-1">
                    {t.codeHint}
                  </p>
                </div>

                <div>
                  <label className={labelClass}>{t.typeLabel}</label>
                  <select
                    value={form.type}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        type:
                          event.target.value === "nominal"
                            ? "nominal"
                            : "percentage",
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="percentage">{t.typePercentage}</option>
                    <option value="nominal">{t.typeNominal}</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>{t.valueLabel}</label>
                  <input
                    type="number"
                    min={0}
                    step={form.type === "percentage" ? "0.01" : "1"}
                    value={form.value}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, value: event.target.value }))
                    }
                    placeholder={
                      form.type === "percentage"
                        ? t.valuePlaceholderPercentage
                        : t.valuePlaceholderNominal
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>{t.minPurchaseLabel}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.minPurchase}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        minPurchase: event.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                  <p className="font-poppins text-[9px] text-[#2a2a2a]/60 mt-1">
                    {t.minPurchaseHint}
                  </p>
                </div>

                <div>
                  <label className={labelClass}>{t.maxDiscountLabel}</label>
                  <input
                    type="number"
                    min={0}
                    value={form.maxDiscount}
                    disabled={form.type !== "percentage"}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        maxDiscount: event.target.value,
                      }))
                    }
                    className={`${inputClass} disabled:opacity-50`}
                  />
                  <p className="font-poppins text-[9px] text-[#2a2a2a]/60 mt-1">
                    {t.maxDiscountHint}
                  </p>
                </div>

                <div>
                  <label className={labelClass}>{t.startLabel}</label>
                  <input
                    type="datetime-local"
                    value={form.startAt}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        startAt: event.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>{t.endLabel}</label>
                  <input
                    type="datetime-local"
                    value={form.endAt}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        endAt: event.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2 flex items-center justify-between gap-3 rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/50 px-4 py-3">
                  <div>
                    <p className="font-poppins text-xs font-semibold text-[#5A121D]">
                      {t.activeLabel}
                    </p>
                    <p className="font-poppins text-[9px] text-[#2a2a2a]/70">
                      {t.activeHint}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        isActive: !prev.isActive,
                      }))
                    }
                    role="switch"
                    aria-checked={form.isActive}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition cursor-pointer ${
                      form.isActive ? "bg-[#5A121D]" : "bg-[#2a2a2a]/20"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-[#FFFBEF] shadow transition ${
                        form.isActive ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {formError && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 mt-5">
                <button
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-[#E8E2D5] bg-[#FFFBEF] px-4 py-2.5 text-xs font-semibold text-[#2a2a2a] hover:border-[#5A121D]/40 transition cursor-pointer disabled:opacity-60"
                >
                  {t.cancel}
                </button>

                <button
                  onClick={handleSubmit}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#5A121D] text-[#FFFBEF] px-5 py-2.5 text-xs font-semibold hover:bg-[#4a0e17] transition cursor-pointer disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Save size={14} />
                  )}
                  {saving ? t.saving : t.save}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

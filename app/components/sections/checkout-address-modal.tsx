"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Swal from "sweetalert2";
import {
  Check,
  Home,
  Loader2,
  MapPin,
  MapPinned,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { useLang } from "../../lib/lang";
import ShippingMap, {
  type ShippingDestination,
  type ShippingRouteInfo,
  type ShippingSelection,
} from "./shipping-map";

export interface CheckoutAddress {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  notes: string;
  latitude: number;
  longitude: number;
}

interface SavedAddress {
  id: string;
  recipient_name: string;
  phone: string;
  address: string;
  city: string;
  postal_code: string;
  notes: string;
  latitude: number | null;
  longitude: number | null;
  is_default: boolean;
}

interface AddressModalProps {
  open: boolean;
  origin: { lat: number; lng: number; label: string };
  selected: CheckoutAddress | null;
  onClose: () => void;
  onSelect: (address: CheckoutAddress) => void;
  onClearSelected: () => void;
}

const GUEST_ADDRESS_KEY = "lovecco-addresses";

const dict = {
  id: {
    title: "Alamat Pengiriman",
    subtitle:
      "Pilih alamat tersimpan atau tambahkan alamat baru. Alamat dipakai untuk menghitung ongkir.",
    savedTitle: "Alamat Tersimpan",
    addNew: "Tambah Alamat Baru",
    useAddress: "Gunakan Alamat",
    editAddress: "Edit",
    deleteAddress: "Hapus",
    deleteConfirmTitle: "Hapus alamat ini?",
    deleteConfirmText: "Alamat ini akan dihapus dari daftar Anda.",
    deleteConfirmYes: "Ya, Hapus",
    deleteConfirmNo: "Batal",
    deleteSuccessTitle: "Alamat Dihapus",
    deleteSuccessText: "Alamat berhasil dihapus.",
    deleteFailed: "Gagal menghapus alamat. Silakan coba lagi.",
    deleteErrorText: "Periksa koneksi Anda lalu coba lagi.",
    deleting: "Menghapus...",
    defaultBadge: "Utama",
    noCoordinates: "Lokasi peta belum disimpan",
    emptySaved: "Belum ada alamat tersimpan.",
    guestNote:
      "Alamat akan disimpan di perangkat ini. Masuk untuk menyimpannya ke akun.",
    formTitle: "Alamat Baru",
    editFormTitle: "Edit Alamat",
    formBack: "Kembali ke daftar alamat",
    fullName: "Nama Lengkap",
    fullNamePlaceholder: "Nama lengkap penerima",
    phone: "Nomor Telepon",
    phonePlaceholder: "08xxxxxxxxxx",
    address: "Alamat",
    addressPlaceholder: "Cari alamat pada kolom pencarian di atas peta",
    notes: "Catatan (opsional)",
    notesPlaceholder: "Patokan, warna gerbang, atau instruksi lain",
    mapTitle: "Lokasi di Peta",
    mapHint:
      "Ketik alamat pada kolom pencarian, lalu geser pin untuk memastikan titik lokasi.",
    mapRequired: "Tentukan titik lokasi alamat pada peta terlebih dahulu.",
    fieldsRequired: "Nama penerima, nomor telepon, dan alamat wajib diisi.",
    saving: "Menyimpan...",
    save: "Simpan & Gunakan Alamat",
    saveFailed: "Gagal menyimpan alamat. Silakan coba lagi.",
    loading: "Memuat alamat...",
    close: "Tutup",
  },
  en: {
    title: "Delivery Address",
    subtitle:
      "Choose a saved address or add a new one. The address is used to calculate shipping.",
    savedTitle: "Saved Addresses",
    addNew: "Add New Address",
    useAddress: "Use Address",
    editAddress: "Edit",
    deleteAddress: "Delete",
    deleteConfirmTitle: "Delete this address?",
    deleteConfirmText: "This address will be removed from your list.",
    deleteConfirmYes: "Yes, Delete",
    deleteConfirmNo: "Cancel",
    deleteSuccessTitle: "Address Deleted",
    deleteSuccessText: "The address was deleted successfully.",
    deleteFailed: "Failed to delete the address. Please try again.",
    deleteErrorText: "Check your connection and try again.",
    deleting: "Deleting...",
    defaultBadge: "Default",
    noCoordinates: "Map location not saved yet",
    emptySaved: "No saved addresses yet.",
    guestNote:
      "The address is saved on this device. Sign in to store it to your account.",
    formTitle: "New Address",
    editFormTitle: "Edit Address",
    formBack: "Back to address list",
    fullName: "Full Name",
    fullNamePlaceholder: "Recipient full name",
    phone: "Phone Number",
    phonePlaceholder: "08xxxxxxxxxx",
    address: "Address",
    addressPlaceholder: "Search the address in the field above the map",
    notes: "Notes (optional)",
    notesPlaceholder: "Landmark, gate color, or other instructions",
    mapTitle: "Location on the Map",
    mapHint:
      "Type the address in the search field, then drag the pin to confirm the location.",
    mapRequired: "Pick the address location on the map first.",
    fieldsRequired: "Recipient name, phone number, and address are required.",
    saving: "Saving...",
    save: "Save & Use Address",
    saveFailed: "Failed to save the address. Please try again.",
    loading: "Loading addresses...",
    close: "Close",
  },
} as const;

function savedToCheckout(address: SavedAddress): CheckoutAddress | null {
  if (address.latitude == null || address.longitude == null) return null;

  return {
    fullName: address.recipient_name,
    phone: address.phone,
    address: address.address,
    city: address.city || "",
    postalCode: address.postal_code || "",
    notes: address.notes || "",
    latitude: Number(address.latitude),
    longitude: Number(address.longitude),
  };
}

export default function CheckoutAddressModal({
  open,
  origin,
  selected,
  onClose,
  onSelect,
  onClearSelected,
}: AddressModalProps) {
  const { lang } = useLang();
  const t = dict[lang];

  const showDeleteToast = async (
    icon: "success" | "error",
    title: string,
    text: string
  ) => {
    await Swal.fire({
      toast: true,
      position: "top-end",
      icon,
      iconColor: icon === "success" ? "#5A121D" : "#B45309",
      title,
      text,
      showConfirmButton: false,
      timer: 1800,
      timerProgressBar: true,
      customClass: {
        popup: "lovecco-swal-toast",
        title: "lovecco-swal-toast-title",
        htmlContainer: "lovecco-swal-text",
        timerProgressBar: "lovecco-swal-toast-progress",
      },
    });
  };

  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [mode, setMode] = useState<"list" | "form">("list");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [notes, setNotes] = useState("");
  const [destination, setDestination] = useState<ShippingDestination | null>(
    null
  );
  const [route, setRoute] = useState<ShippingRouteInfo | null>(null);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  // Muat daftar alamat setiap kali modal dibuka.
  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    const local = readGuestAddresses();

    fetch("/api/user/addresses", { cache: "no-store", credentials: "include" })
      .then(async (response) => {
        const json = await response.json().catch(() => null);
        if (cancelled) return;

        if (!response.ok || !json) {
          setAddresses(local);
          setAuthenticated(false);
          return;
        }

        const data = Array.isArray(json.data) ? json.data : [];
        setAuthenticated(Boolean(json.authenticated));
        setAddresses(json.authenticated ? data : local);
      })
      .catch(() => {
        if (!cancelled) {
          setAddresses(local);
          setAuthenticated(false);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  const resetForm = () => {
    setFullName("");
    setPhone("");
    setAddress("");
    setCity("");
    setPostalCode("");
    setNotes("");
    setDestination(null);
    setRoute(null);
    setEditingId(null);
    setError("");
  };

  const openNewForm = () => {
    resetForm();
    setMode("form");
  };

  const openEditForm = (entry: SavedAddress) => {
    setFullName(entry.recipient_name);
    setPhone(entry.phone);
    setAddress(entry.address);
    setCity(entry.city || "");
    setPostalCode(entry.postal_code || "");
    setNotes(entry.notes || "");
    setDestination(
      entry.latitude != null && entry.longitude != null
        ? {
            lat: Number(entry.latitude),
            lng: Number(entry.longitude),
            address: entry.address,
            city: entry.city || "",
            postalCode: entry.postal_code || "",
          }
        : null
    );
    setRoute(null);
    setEditingId(entry.id);
    setError("");
    setMode("form");
  };

  const handleMapSelect = (selection: ShippingSelection | null) => {
    setRoute(selection?.route ?? null);

    if (!selection) {
      setDestination(null);
      return;
    }

    setDestination(selection.destination);
    setAddress(selection.destination.address || address);
    setCity(selection.destination.city || city);
    setPostalCode(selection.destination.postalCode || postalCode);
    setError("");
  };

  const handleChooseSaved = (entry: SavedAddress) => {
    const mapped = savedToCheckout(entry);

    if (!mapped) {
      // Alamat lama tanpa koordinat: buka form agar pengguna
      // menentukan titik peta sebelum alamat bisa dipakai.
      openEditForm(entry);
      return;
    }

    onSelect(mapped);
    onClose();
  };

  const handleDeleteAddress = async (entry: SavedAddress) => {
    if (deletingId) return;

    const result = await Swal.fire({
      title: t.deleteConfirmTitle,
      text: `“${entry.recipient_name}” — ${t.deleteConfirmText}`,
      icon: "warning",
      iconColor: "#B4763A",
      showCancelButton: true,
      confirmButtonText: t.deleteConfirmYes,
      cancelButtonText: t.deleteConfirmNo,
      reverseButtons: true,
      focusCancel: true,
      customClass: {
        popup: "lovecco-swal-popup",
        title: "lovecco-swal-title",
        htmlContainer: "lovecco-swal-text",
        confirmButton: "lovecco-swal-confirm",
        cancelButton: "lovecco-swal-cancel",
      },
    });

    if (!result.isConfirmed) return;

    const isSelectedAddress =
      selected != null &&
      entry.latitude != null &&
      entry.longitude != null &&
      Number(entry.latitude) === selected.latitude &&
      Number(entry.longitude) === selected.longitude;

    setDeletingId(entry.id);

    try {
      if (authenticated) {
        const response = await fetch(
          `/api/user/addresses/${encodeURIComponent(entry.id)}`,
          {
            method: "DELETE",
            credentials: "include",
          }
        );

        if (!response.ok) {
          const json = await response.json().catch(() => null);
          throw new Error(json?.message || t.deleteFailed);
        }
      } else {
        const remaining = readGuestAddresses().filter(
          (saved) => saved.id !== entry.id
        );
        writeGuestAddresses(remaining);
      }

      setAddresses((prev) => prev.filter((saved) => saved.id !== entry.id));

      if (isSelectedAddress) {
        onClearSelected();
      }

      await showDeleteToast(
        "success",
        t.deleteSuccessTitle,
        t.deleteSuccessText
      );
    } catch {
      await showDeleteToast("error", t.deleteFailed, t.deleteErrorText);
    } finally {
      setDeletingId(null);
    }
  };

  const handleSave = async () => {
    if (saving) return;

    setError("");

    if (!fullName.trim() || !phone.trim() || !address.trim()) {
      setError(t.fieldsRequired);
      return;
    }

    if (!destination) {
      setError(t.mapRequired);
      return;
    }

    const payload = {
      recipient_name: fullName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      postal_code: postalCode.trim(),
      notes: notes.trim(),
      latitude: destination.lat,
      longitude: destination.lng,
    };

    const chosen: CheckoutAddress = {
      fullName: payload.recipient_name,
      phone: payload.phone,
      address: payload.address,
      city: payload.city,
      postalCode: payload.postal_code,
      notes: payload.notes,
      latitude: payload.latitude,
      longitude: payload.longitude,
    };

    setSaving(true);

    try {
      if (editingId) {
        if (authenticated) {
          const response = await fetch(`/api/user/addresses/${editingId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(payload),
          });

          const json = await response.json().catch(() => null);

          if (!response.ok || !json?.data) {
            setError(json?.message || t.saveFailed);
            return;
          }

          setAddresses((prev) =>
            prev.map((entry) =>
              entry.id === editingId ? (json.data as SavedAddress) : entry
            )
          );
        } else {
          const local = readGuestAddresses();
          const updated: SavedAddress = {
            id: editingId,
            recipient_name: payload.recipient_name,
            phone: payload.phone,
            address: payload.address,
            city: payload.city,
            postal_code: payload.postal_code,
            notes: payload.notes,
            latitude: payload.latitude,
            longitude: payload.longitude,
            is_default: local.find((entry) => entry.id === editingId)
              ?.is_default ?? false,
          };

          const next = local.some((entry) => entry.id === editingId)
            ? local.map((entry) => (entry.id === editingId ? updated : entry))
            : [updated, ...local];

          writeGuestAddresses(next);
          setAddresses((prev) =>
            prev.map((entry) => (entry.id === editingId ? updated : entry))
          );
        }
      } else if (authenticated) {
        const response = await fetch("/api/user/addresses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });

        const json = await response.json().catch(() => null);

        if (!response.ok || !json?.data) {
          setError(json?.message || t.saveFailed);
          return;
        }

        setAddresses((prev) => [json.data as SavedAddress, ...prev]);
      } else {
        const local = readGuestAddresses();
        const saved: SavedAddress = {
          id: `local-${Date.now()}`,
          recipient_name: payload.recipient_name,
          phone: payload.phone,
          address: payload.address,
          city: payload.city,
          postal_code: payload.postal_code,
          notes: payload.notes,
          latitude: payload.latitude,
          longitude: payload.longitude,
          is_default: local.length === 0,
        };

        writeGuestAddresses([saved, ...local]);
        setAddresses((prev) => [saved, ...prev]);
      }

      onSelect(chosen);
      onClose();
    } catch {
      setError(t.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[900] flex items-center justify-center bg-[#2a2a2a]/50 px-3 py-6 font-poppins"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#E8E2D5] bg-[#FFFBEF] shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            {/* HEADER */}
            <div className="flex items-start justify-between gap-3 border-b border-[#E8E2D5] px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#5A121D]/10 text-[#5A121D]">
                  <MapPinned size={17} />
                </div>

                <div>
                  <h2 className="font-cormorant-garamond text-xl text-[#5A121D]">
                    {t.title}
                  </h2>
                  <p className="font-poppins text-[10px] text-[#2a2a2a]">
                    {t.subtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="rounded-lg p-1.5 text-[#2a2a2a] transition hover:bg-[#F5EFE0] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* BODY */}
            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-16">
                  <Loader2 size={16} className="animate-spin text-[#5A121D]" />
                  <span className="font-poppins text-xs text-[#2a2a2a]">
                    {t.loading}
                  </span>
                </div>
              ) : mode === "list" ? (
                <div>
                  <p className="mb-3 font-poppins text-[10px] uppercase tracking-widest text-[#2a2a2a]">
                    {t.savedTitle}
                  </p>

                  <button
                    type="button"
                    onClick={() => openNewForm()}
                    className="mb-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#5A121D]/40 bg-[#F5EFE0]/40 px-3 py-3 font-poppins text-[11px] font-semibold text-[#5A121D] transition hover:border-[#5A121D] hover:bg-[#F5EFE0] cursor-pointer"
                  >
                    <Plus size={14} />
                    {t.addNew}
                  </button>

                  {addresses.length === 0 ? (
                    <div className="rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/40 px-4 py-6 text-center">
                      <Home
                        size={22}
                        className="mx-auto mb-2 text-[#2a2a2a]/40"
                      />
                      <p className="font-poppins text-[11px] text-[#2a2a2a]/70">
                        {t.emptySaved}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {addresses.map((entry) => {
                        const mapped = savedToCheckout(entry);
                        const isSelected =
                          selected != null &&
                          entry.latitude != null &&
                          entry.longitude != null &&
                          Number(entry.latitude) === selected.latitude &&
                          Number(entry.longitude) === selected.longitude;

                        return (
                          <div
                            key={entry.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => handleChooseSaved(entry)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                handleChooseSaved(entry);
                              }
                            }}
                            className={`w-full rounded-xl border px-3 py-3 text-left transition cursor-pointer ${
                              isSelected
                                ? "border-[#5A121D] bg-[#FFFBEF]"
                                : "border-[#E8E2D5] bg-[#F5EFE0]/40 hover:border-[#D8B4B4]"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="flex items-center gap-1.5 font-poppins text-xs font-semibold text-[#5A121D]">
                                  {entry.recipient_name}
                                  {entry.is_default && (
                                    <span className="rounded-full bg-[#D8B4B4]/50 px-2 py-0.5 text-[8px] font-medium uppercase tracking-wide text-[#5A121D]">
                                      {t.defaultBadge}
                                    </span>
                                  )}
                                </p>
                                <p className="mt-0.5 font-poppins text-[10px] text-[#2a2a2a]">
                                  {entry.phone}
                                </p>
                                <p className="mt-1 font-poppins text-[10px] leading-relaxed text-[#2a2a2a]/80">
                                  {entry.address}
                                </p>
                                {entry.notes && (
                                  <p className="mt-1 font-poppins text-[9px] text-[#2a2a2a]/60">
                                    {entry.notes}
                                  </p>
                                )}
                                {!mapped && (
                                  <p className="mt-1 font-poppins text-[9px] text-[#B45309]">
                                    {t.noCoordinates}
                                  </p>
                                )}
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    openEditForm(entry);
                                  }}
                                  aria-label={t.editAddress}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8E2D5] bg-[#FFFBEF] px-2 py-1 font-poppins text-[9px] font-medium text-[#5A121D] transition hover:border-[#5A121D]/40 cursor-pointer"
                                >
                                  <Pencil size={10} />
                                  {t.editAddress}
                                </button>

                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void handleDeleteAddress(entry);
                                  }}
                                  disabled={deletingId === entry.id}
                                  aria-label={t.deleteAddress}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8E2D5] bg-[#FFFBEF] px-2 py-1 font-poppins text-[9px] font-medium text-[#B45309] transition hover:border-[#B45309]/50 hover:bg-[#F5EFE0] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                >
                                  <Trash2 size={10} />
                                  {deletingId === entry.id
                                    ? t.deleting
                                    : t.deleteAddress}
                                </button>

                                {isSelected && (
                                  <Check
                                    size={14}
                                    className="text-[#5A121D]"
                                  />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {!authenticated && (
                    <p className="mt-3 font-poppins text-[9px] leading-relaxed text-[#2a2a2a]/60">
                      {t.guestNote}
                    </p>
                  )}
                </div>
              ) : (
                /* FORM */
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setMode("list");
                    }}
                    className="mb-4 inline-flex items-center gap-1 font-poppins text-[10px] font-medium text-[#5A121D] hover:underline cursor-pointer"
                  >
                    ← {t.formBack}
                  </button>

                  <p className="mb-4 font-cormorant-garamond text-xl text-[#5A121D]">
                    {editingId ? t.editFormTitle : t.formTitle}
                  </p>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1.5 block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a]">
                          {t.fullName}
                        </label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(event) => setFullName(event.target.value)}
                          placeholder={t.fullNamePlaceholder}
                          className="w-full rounded-xl border border-[#E8E2D5] bg-[#FFFBEF] px-3 py-2.5 font-poppins text-xs text-[#5A121D] outline-none transition placeholder:text-[#2a2a2a]/50 focus:border-[#5A121D]/50"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a]">
                          {t.phone}
                        </label>
                        <input
                          type="text"
                          value={phone}
                          onChange={(event) => setPhone(event.target.value)}
                          placeholder={t.phonePlaceholder}
                          className="w-full rounded-xl border border-[#E8E2D5] bg-[#FFFBEF] px-3 py-2.5 font-poppins text-xs text-[#5A121D] outline-none transition placeholder:text-[#2a2a2a]/50 focus:border-[#5A121D]/50"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a]">
                          {t.address}
                        </label>
                        <textarea
                          rows={3}
                          value={address}
                          onChange={(event) => setAddress(event.target.value)}
                          placeholder={t.addressPlaceholder}
                          className="w-full resize-none rounded-xl border border-[#E8E2D5] bg-[#FFFBEF] px-3 py-2.5 font-poppins text-xs text-[#5A121D] outline-none transition placeholder:text-[#2a2a2a]/50 focus:border-[#5A121D]/50"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a]">
                          {t.notes}
                        </label>
                        <textarea
                          rows={2}
                          value={notes}
                          onChange={(event) => setNotes(event.target.value)}
                          placeholder={t.notesPlaceholder}
                          className="w-full resize-none rounded-xl border border-[#E8E2D5] bg-[#FFFBEF] px-3 py-2.5 font-poppins text-xs text-[#5A121D] outline-none transition placeholder:text-[#2a2a2a]/50 focus:border-[#5A121D]/50"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/40 p-4">
                      <div className="mb-3 flex items-center gap-2">
                        <MapPin size={14} className="text-[#5A121D]" />
                        <p className="font-poppins text-[10px] uppercase tracking-widest text-[#2a2a2a]">
                          {t.mapTitle}
                        </p>
                      </div>

                      <ShippingMap
                        origin={origin}
                        destination={destination}
                        route={route}
                        onSelect={handleMapSelect}
                      />

                      <p className="mt-2 font-poppins text-[9px] leading-relaxed text-[#2a2a2a]/60">
                        {t.mapHint}
                      </p>

                      {destination && (
                        <p className="mt-2 rounded-lg border border-[#E8E2D5] bg-[#FFFBEF] px-2.5 py-1.5 font-poppins text-[9px] text-[#5A121D]">
                          {destination.lat.toFixed(6)},{" "}
                          {destination.lng.toFixed(6)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 font-poppins text-[10px] text-red-800">
                  {error}
                </p>
              )}
            </div>

            {/* FOOTER (form only) */}
            {mode === "form" && !loading && (
              <div className="border-t border-[#E8E2D5] px-5 py-4 sm:px-6">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5A121D] px-4 py-3 font-poppins text-[11px] font-semibold text-[#FFFBEF] transition hover:bg-[#4a0e17] cursor-pointer disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Check size={14} />
                  )}
                  {saving ? t.saving : t.save}
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function readGuestAddresses(): SavedAddress[] {
  try {
    const raw = localStorage.getItem(GUEST_ADDRESS_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (entry): entry is SavedAddress =>
        Boolean(entry) &&
        typeof entry === "object" &&
        typeof entry.id === "string" &&
        typeof entry.recipient_name === "string"
    );
  } catch {
    return [];
  }
}

function writeGuestAddresses(addresses: SavedAddress[]) {
  try {
    localStorage.setItem(GUEST_ADDRESS_KEY, JSON.stringify(addresses));
  } catch {
    // localStorage penuh / diblokir — abaikan, alamat tetap dipakai
    // untuk checkout saat ini.
  }
}

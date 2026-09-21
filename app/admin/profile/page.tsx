"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, Mail, Phone, Lock, Save, KeyRound, Edit3, X, Upload, Loader2 } from "lucide-react";

import Sidebar from "../components/sidebar";
import Navbar from "../components/navbar";
import { useLang } from "../../lib/lang";

const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5 MB = 5242880 byte
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

type AdminProfile = {
  id: string;
  name: string;
  username: string | null;
  email: string;
  phone: string | null;
  profile_image: string | null;
  role: "admin" | "customer";
  status: "active" | "blocked";
  bio: string | null;
  created_at: string;
  updated_at: string;
};

type Feedback = { type: "success" | "error"; message: string } | null;

export default function ProfilePage() {
  const { lang } = useLang();

  const dict = {
    id: {
      navbarTitle: "Profil & Pengaturan Akun",
      pageTitle: "Pengaturan Akun & Keamanan",
      pageSubtitle:
        "Kelola informasi identitas profil admin serta perbarui foto profil akun toko Anda.",
      cancelEditing: "Batalkan Edit",
      editProfile: "Edit Profil",
      loadingProfile: "Memuat profil...",
      personalInformation: "Informasi Pribadi",
      viewInfoSubtitle: "Informasi detail akun administrator Anda.",
      fullName: "Nama Lengkap",
      username: "Username",
      emailAddress: "Alamat Email",
      phoneNumber: "Nomor Telepon",
      bio: "Bio",
      editPersonalInfo: "Edit Informasi Pribadi",
      editInfoSubtitle: "Lakukan perubahan data profil Anda di bawah ini.",
      profilePicture: "Foto Profil",
      photoFormats: "PNG, JPG, WEBP atau GIF (Maks. 5MB)",
      choosePhoto: "Pilih Foto",
      uploading: "Mengunggah...",
      savePhoto: "Simpan Foto",
      bioPlaceholder: "Tulis deskripsi singkat tentang Anda...",
      changePassword: "Ubah Kata Sandi (Opsional)",
      currentPassword: "Kata Sandi Saat Ini",
      newPassword: "Kata Sandi Baru",
      confirmNewPassword: "Konfirmasi Kata Sandi Baru",
      cancel: "Batal",
      saving: "Menyimpan...",
      saveAllChanges: "Simpan Semua Perubahan",
      errorLoadProfile: "Gagal memuat profil.",
      errorConnect: "Gagal terhubung ke server.",
      invalidPhotoType: "Tipe file harus berupa gambar (JPG, PNG, WEBP, GIF).",
      maxPhotoSize: "Foto maks 5 MB.",
      errorUploadPhoto: "Gagal mengunggah foto.",
      photoUpdated: "Foto profil berhasil diperbarui.",
      passwordMismatch: "Konfirmasi kata sandi baru tidak cocok.",
      errorSaveProfile: "Gagal menyimpan profil.",
      profileSaved: "Profil berhasil disimpan.",
    },
    en: {
      navbarTitle: "Profile & Account Settings",
      pageTitle: "Account & Security Settings",
      pageSubtitle:
        "Manage your admin profile identity information and update your store account's profile photo.",
      cancelEditing: "Cancel Editing",
      editProfile: "Edit Profile",
      loadingProfile: "Loading profile...",
      personalInformation: "Personal Information",
      viewInfoSubtitle: "Detailed information about your administrator account.",
      fullName: "Full Name",
      username: "Username",
      emailAddress: "Email Address",
      phoneNumber: "Phone Number",
      bio: "Bio",
      editPersonalInfo: "Edit Personal Information",
      editInfoSubtitle: "Make changes to your profile data below.",
      profilePicture: "Profile Picture",
      photoFormats: "PNG, JPG, WEBP or GIF (Max 5MB)",
      choosePhoto: "Choose Photo",
      uploading: "Uploading...",
      savePhoto: "Save Photo",
      bioPlaceholder: "Write a short description about yourself...",
      changePassword: "Change Password (Optional)",
      currentPassword: "Current Password",
      newPassword: "New Password",
      confirmNewPassword: "Confirm New Password",
      cancel: "Cancel",
      saving: "Saving...",
      saveAllChanges: "Save All Changes",
      errorLoadProfile: "Failed to load profile.",
      errorConnect: "Failed to connect to the server.",
      invalidPhotoType: "The file must be an image (JPG, PNG, WEBP, GIF).",
      maxPhotoSize: "Photo must not exceed 5 MB.",
      errorUploadPhoto: "Failed to upload photo.",
      photoUpdated: "Profile photo updated successfully.",
      passwordMismatch: "New password confirmation does not match.",
      errorSaveProfile: "Failed to save profile.",
      profileSaved: "Profile saved successfully.",
    },
  };

  const t = dict[lang];

  const [activeMenu, setActiveMenu] = useState("profile");

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const photoInputRef = useRef<HTMLInputElement>(null);

  const initials = (name || "AD")
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "AD";

  const loadProfile = async () => {
    try {
      const res = await fetch("/api/admin/profile", { credentials: "include" });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setFeedback({ type: "error", message: json.message || t.errorLoadProfile });
        return;
      }

      const d = json.data as AdminProfile;
      setName(d.name ?? "");
      setUsername(d.username ?? "");
      setEmail(d.email ?? "");
      setPhone(d.phone ?? "");
      setBio(d.bio ?? "");
      setAvatar(d.profile_image ?? null);
    } catch {
      setFeedback({ type: "error", message: t.errorConnect });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFeedback({ type: "error", message: t.invalidPhotoType });
      e.target.value = "";
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      setFeedback({ type: "error", message: t.maxPhotoSize });
      e.target.value = "";
      return;
    }

    setFeedback(null);
    setSelectedPhoto(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleUploadPhoto = async () => {
    if (!selectedPhoto) return;

    setUploading(true);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedPhoto);

      const res = await fetch("/api/admin/profile/photo", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setFeedback({ type: "error", message: json.message || t.errorUploadPhoto });
        return;
      }

      setAvatar((json.profile_image as string) ?? avatar);
      setAvatarPreview(null);
      setSelectedPhoto(null);
      if (photoInputRef.current) {
        photoInputRef.current.value = "";
      }
      setFeedback({ type: "success", message: json.message || t.photoUpdated });
    } catch {
      setFeedback({ type: "error", message: t.errorConnect });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword && newPassword !== confirmPassword) {
      setFeedback({ type: "error", message: t.passwordMismatch });
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, username, email, phone, bio }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setFeedback({ type: "error", message: json.message || t.errorSaveProfile });
        return;
      }

      setFeedback({ type: "success", message: json.message || t.profileSaved });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setIsEditing(false);
      await loadProfile();
    } catch {
      setFeedback({ type: "error", message: t.errorConnect });
    } finally {
      setSaving(false);
    }
  };

  const shownAvatar = avatarPreview ?? avatar;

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
          className="flex-1 px-6 md:px-8 pb-12 overflow-y-auto space-y-6"
        >
          {/* Header Section */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1 pb-1">
            <div>
              <h2 className="font-cormorant-garamond text-3xl font-medium text-[#5A121D] mb-1">
                {t.pageTitle}
              </h2>
              <p className="text-xs text-[#2a2a2a]">
                {t.pageSubtitle}
              </p>
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-2xl px-5 py-3 text-xs border ${
                feedback.type === "success"
                  ? "bg-green-100 text-green-800 border-green-200"
                  : "bg-red-100 text-red-800 border-red-200"
              }`}
            >
              {feedback.message}
            </div>
          )}

          {/* Kontainer Utama Full Width */}
          <div className="bg-[#F5EFE0]/70 border border-[#E8E2D5] rounded-3xl p-6 md:p-8 shadow-sm backdrop-blur-sm">
            
            {/* Top Bar: Tombol Edit/Cancel */}
            <div className="flex items-center justify-between pb-6 mb-6 border-b border-[#E8E2D5]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#5A121D] to-[#802331] flex items-center justify-center text-[#FFFBEF] text-lg font-cormorant-garamond font-bold shadow-md border-2 border-[#FFFBEF] overflow-hidden">
                  {shownAvatar ? (
                    <img src={shownAvatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>
                <div>
                  <h3 className="font-cormorant-garamond text-xl font-semibold text-[#5A121D]">{name}</h3>
                  <p className="text-[11px] text-[#2a2a2a]">@{username}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsEditing(!isEditing)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition cursor-pointer shadow-xs ${
                  isEditing 
                    ? "bg-rose-900/10 text-rose-900 border border-rose-900/30 hover:bg-rose-900/20" 
                    : "bg-[#5A121D] text-white hover:bg-[#400c14]"
                }`}
              >
                {isEditing ? (
                  <>
                    <X size={14} />
                    <span>{t.cancelEditing}</span>
                  </>
                ) : (
                  <>
                    <Edit3 size={14} />
                    <span>{t.editProfile}</span>
                  </>
                )}
              </button>
            </div>

            {/* Memuat data awal */}
            {loading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 size={22} className="animate-spin text-[#5A121D]" />
                <span className="ml-3 text-xs text-[#2a2a2a]">{t.loadingProfile}</span>
              </div>
            ) : (
              /* Konten Berubah Antara View / Edit */
              <AnimatePresence mode="wait">
                {!isEditing ? (
                  /* VIEW MODE */
                  <motion.div
                    key="view-mode"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6"
                  >
                    <div className="pb-2 border-b border-[#E8E2D5]">
                      <h3 className="font-cormorant-garamond text-2xl font-medium text-[#5A121D] leading-none mb-1">{t.personalInformation}</h3>
                      <p className="text-[11px] text-[#2a2a2a]">{t.viewInfoSubtitle}</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="bg-[#FFFBEF]/80 border border-[#E8E2D5] rounded-2xl p-4 space-y-1">
                        <span className="text-[11px] text-[#2a2a2a] uppercase tracking-wider font-medium">{t.fullName}</span>
                        <p className="text-sm font-semibold text-[#5A121D]">{name}</p>
                      </div>
                      <div className="bg-[#FFFBEF]/80 border border-[#E8E2D5] rounded-2xl p-4 space-y-1">
                        <span className="text-[11px] text-[#2a2a2a] uppercase tracking-wider font-medium">{t.username}</span>
                        <p className="text-sm font-semibold text-[#5A121D]">@{username}</p>
                      </div>
                      <div className="bg-[#FFFBEF]/80 border border-[#E8E2D5] rounded-2xl p-4 space-y-1">
                        <span className="text-[11px] text-[#2a2a2a] uppercase tracking-wider font-medium">{t.emailAddress}</span>
                        <p className="text-sm font-semibold text-[#5A121D] truncate">{email}</p>
                      </div>
                      <div className="bg-[#FFFBEF]/80 border border-[#E8E2D5] rounded-2xl p-4 space-y-1">
                        <span className="text-[11px] text-[#2a2a2a] uppercase tracking-wider font-medium">{t.phoneNumber}</span>
                        <p className="text-sm font-semibold text-[#5A121D]">{phone || "-"}</p>
                      </div>
                      <div className="bg-[#FFFBEF]/80 border border-[#E8E2D5] rounded-2xl p-4 space-y-1 sm:col-span-2">
                        <span className="text-[11px] text-[#2a2a2a] uppercase tracking-wider font-medium">{t.bio}</span>
                        <p className="text-sm font-medium text-[#5A121D] whitespace-pre-wrap">{bio || "-"}</p>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  /* EDIT MODE */
                  <motion.div
                    key="edit-mode"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.2 }}
                  >
                    <form onSubmit={handleSaveProfile} className="space-y-6">
                      
                      {/* Header Judul Form */}
                      <div className="pb-2 border-b border-[#E8E2D5]">
                        <h3 className="font-cormorant-garamond text-2xl font-medium text-[#5A121D] leading-none mb-1">{t.editPersonalInfo}</h3>
                        <p className="text-[11px] text-[#2a2a2a]">{t.editInfoSubtitle}</p>
                      </div>

                      {/* Edit Foto Profil */}
                      <div className="bg-[#FFFBEF]/80 border border-[#E8E2D5] rounded-2xl p-4">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-3.5">
                            <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#5A121D] to-[#802331] flex items-center justify-center text-[#FFFBEF] text-xl font-cormorant-garamond font-bold shadow-md border-2 border-[#FFFBEF] overflow-hidden shrink-0">
                              {shownAvatar ? (
                                <img src={shownAvatar} alt="Avatar Preview" className="w-full h-full object-cover" />
                              ) : (
                                <span>{initials}</span>
                              )}
                            </div>
                            <div>
                              <h4 className="text-xs font-semibold text-[#5A121D]">{t.profilePicture}</h4>
                              <p className="text-[11px] text-[#2a2a2a]">{t.photoFormats}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => photoInputRef.current?.click()}
                              disabled={uploading}
                              className="flex items-center gap-2 px-4 py-2 bg-[#5A121D] text-white rounded-xl text-xs font-medium hover:bg-[#400c14] transition cursor-pointer shadow-xs disabled:opacity-60"
                            >
                              {uploading ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Upload size={14} />
                              )}
                              <span>{t.choosePhoto}</span>
                            </button>
                            {avatarPreview && (
                              <button
                                type="button"
                                onClick={handleUploadPhoto}
                                disabled={uploading}
                                className="flex items-center gap-2 px-4 py-2 bg-emerald-700 text-white rounded-xl text-xs font-medium hover:bg-emerald-800 transition cursor-pointer shadow-xs disabled:opacity-60"
                              >
                                <Save size={14} />
                                <span>{uploading ? t.uploading : t.savePhoto}</span>
                              </button>
                            )}
                          </div>
                        </div>
                        <input 
                          ref={photoInputRef}
                          id="profile-avatar-input" 
                          type="file" 
                          accept="image/png,image/jpeg,image/webp,image/gif" 
                          onChange={handleAvatarChange} 
                          className="hidden" 
                        />
                      </div>

                      {/* Field Input Text */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#5A121D] mb-1.5">{t.fullName}</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#2a2a2a]/60 pointer-events-none"><User size={15} /></span>
                            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D]" required />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#5A121D] mb-1.5">{t.username}</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#2a2a2a]/60 font-medium pointer-events-none text-xs">@</span>
                            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D]" required />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#5A121D] mb-1.5">{t.emailAddress}</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#2a2a2a]/60 pointer-events-none"><Mail size={15} /></span>
                            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D]" required />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#5A121D] mb-1.5">{t.phoneNumber}</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#2a2a2a]/60 pointer-events-none"><Phone size={15} /></span>
                            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D]" />
                          </div>
                        </div>

                        {/* Bio Textarea */}
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-[#5A121D] mb-1.5">{t.bio}</label>
                          <textarea
                            value={bio}
                            onChange={(e) => setBio(e.target.value)}
                            rows={4}
                            placeholder={t.bioPlaceholder}
                            className="w-full px-3.5 py-2.5 text-xs bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D] resize-none"
                          />
                        </div>
                      </div>

                      {/* Section Ubah Kata Sandi */}
                      <div className="pt-4 border-t border-[#E8E2D5]">
                        <div className="flex items-center gap-2 mb-3">
                          <KeyRound size={16} className="text-[#5A121D]" />
                          <h4 className="text-xs font-semibold text-[#5A121D] uppercase tracking-wider">{t.changePassword}</h4>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-[#2a2a2a] mb-1">{t.currentPassword}</label>
                            <div className="relative">
                              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#2a2a2a]/60 pointer-events-none"><Lock size={14} /></span>
                              <input type="password" placeholder="••••••••" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full pl-9 pr-3.5 py-2 text-xs bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D]" />
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#2a2a2a] mb-1">{t.newPassword}</label>
                              <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#2a2a2a]/60 pointer-events-none"><Lock size={14} /></span>
                                <input type="password" placeholder="••••••••" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full pl-9 pr-3.5 py-2 text-xs bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D]" />
                              </div>
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#2a2a2a] mb-1">{t.confirmNewPassword}</label>
                              <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-[#2a2a2a]/60 pointer-events-none"><Lock size={14} /></span>
                                <input type="password" placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full pl-9 pr-3.5 py-2 text-xs bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D]" />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Tombol Aksi Bawah */}
                      <div className="flex justify-end gap-2 pt-4 border-t border-[#E8E2D5]">
                        <button 
                          type="button" 
                          onClick={() => setIsEditing(false)}
                          className="px-5 py-2.5 bg-[#E8E2D5]/70 text-[#5A121D] rounded-xl text-xs font-medium hover:bg-[#E8E2D5] transition cursor-pointer"
                        >
                          {t.cancel}
                        </button>
                        <button 
                          type="submit" 
                          disabled={saving}
                          className="flex items-center gap-2 px-6 py-2.5 bg-[#5A121D] text-white rounded-xl text-xs font-medium hover:bg-[#400c14] transition cursor-pointer shadow-sm disabled:opacity-60"
                        >
                          {saving ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : (
                            <Save size={15} />
                          )}
                          <span>{saving ? t.saving : t.saveAllChanges}</span>
                        </button>
                      </div>

                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            )}

          </div>
        </motion.main>
      </div>
    </div>
  );
}
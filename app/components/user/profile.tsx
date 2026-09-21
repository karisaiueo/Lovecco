"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Loader2 } from "lucide-react";

import Sidebar from "./sidebar";
import DashboardContent from "./dashboardcontent";
import MyOrders from "./myorder";
import TrackOrder from "./trackorder";
import { useLang } from "../../lib/lang";

interface ProfileUser {
  id: string;
  name: string;
  username?: string | null;
  email: string;
  phone?: string | null;
  profile_image?: string | null;
  role: "customer" | "admin";
}

interface ProfileProps {
  onLogout?: () => void;
  user?: ProfileUser;
  onUserUpdate?: (user: ProfileUser) => void;
}

const dict = {
  id: {
    photoTooBig: "Ukuran foto maksimal 5 MB.",
    photoUploadFailed: "Gagal mengunggah foto.",
    photoUpdated: "Foto profile berhasil diperbarui.",
    serverError: "Gagal terhubung ke server.",
    profileUpdateFailed: "Gagal memperbarui profil.",
    profileUpdated: "Profil berhasil diperbarui.",
    profileTitle: "Profil",
    profileDesc: "Perbarui informasi pribadi dan detail akun Anda.",
    profileAvatarAlt: "Avatar Profil",
    changePhotoAria: "Ubah foto profile",
    photoTitle: "Foto Profile",
    photoDesc:
      "Upload foto profile Anda. Foto ini akan tersimpan di database dan tampil di Sidebar saat Anda masuk kembali. Maksimal 5 MB.",
    personalDetailTitle: "Data Pribadi",
    nameLabel: "Nama",
    usernameLabel: "Nama Pengguna",
    phoneLabel: "Nomor Telepon",
    phonePlaceholder: "08xxxxxxxxxx",
    emailLabel: "Alamat Email",
    securityTitle: "Keamanan",
    securityDesc:
      "Kosongkan kolom kata sandi jika Anda tidak ingin mengubahnya.",
    currentPasswordLabel: "Kata Sandi Saat Ini",
    newPasswordLabel: "Kata Sandi Baru",
    confirmPasswordLabel: "Konfirmasi Kata Sandi Baru",
    saveBtn: "Ubah Profil",
    saving: "Menyimpan...",
  },
  en: {
    photoTooBig: "Photo size must be at most 5 MB.",
    photoUploadFailed: "Failed to upload photo.",
    photoUpdated: "Profile photo updated successfully.",
    serverError: "Unable to connect to the server.",
    profileUpdateFailed: "Failed to update profile.",
    profileUpdated: "Profile updated successfully.",
    profileTitle: "Profile",
    profileDesc: "Update your personal information and account details.",
    profileAvatarAlt: "Profile Avatar",
    changePhotoAria: "Change profile photo",
    photoTitle: "Profile Photo",
    photoDesc:
      "Upload your profile photo. It will be stored in the database and shown in the Sidebar when you log in again. Maximum 5 MB.",
    personalDetailTitle: "Personal Detail",
    nameLabel: "Name",
    usernameLabel: "Username",
    phoneLabel: "Phone Number",
    phonePlaceholder: "08xxxxxxxxxx",
    emailLabel: "Email Address",
    securityTitle: "Security",
    securityDesc:
      "Leave the password fields empty if you don't want to change it.",
    currentPasswordLabel: "Current Password",
    newPasswordLabel: "New Password",
    confirmPasswordLabel: "Confirm New Password",
    saveBtn: "Change Profile",
    saving: "Saving...",
  },
};

export default function Profile({ onLogout, user, onUserUpdate }: ProfileProps) {
  const { lang } = useLang();
  const t = dict[lang];

  const [activeTab, setActiveTab] = useState<
    "dashboard" | "profile" | "orders" | "trackorder"
  >("dashboard");

  const [selectedOrderId, setSelectedOrderId] = useState("");

  /* ================= PROFILE FORM STATE ================= */
  const [name, setName] = useState(user?.name ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState(user?.email ?? "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // ====================== FOTO PROFILE ======================
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [profileImage, setProfileImage] = useState<string | null>(
    user?.profile_image ?? null
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const userInitials = (user?.name || "U")
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    username?: string;
    phone?: string;
    email?: string;
  }>({});

  // Sinkron ulang form kalau data user dari parent berubah
  // (misal setelah refresh / login ulang).
  useEffect(() => {
    setName(user?.name ?? "");
    setUsername(user?.username ?? "");
    setPhone(user?.phone ?? "");
    setEmail(user?.email ?? "");
    setProfileImage(user?.profile_image ?? null);
  }, [user]);

  /* ================= FOTO PROFILE ================= */
  const handlePickPhoto = () => {
    photoInputRef.current?.click();
  };

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setFeedback({
        type: "error",
        message: t.photoTooBig,
      });
      return;
    }

    setUploadingPhoto(true);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/user/profile/photo", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.message || t.photoUploadFailed,
        });
        return;
      }

      const newImage = data.profile_image as string;
      setProfileImage(newImage);

      if (onUserUpdate) {
        onUserUpdate({
          ...(user as ProfileUser),
          profile_image: newImage,
        });
      }

      setFeedback({
        type: "success",
        message: t.photoUpdated,
      });
    } catch {
      setFeedback({
        type: "error",
        message: t.serverError,
      });
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleSaveProfile = async () => {
    setFeedback(null);
    setSaving(true);

    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name,
          username,
          phone,
          email,
          currentPassword,
          newPassword,
          confirmNewPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.message || t.profileUpdateFailed,
        });
        return;
      }

      const wasChangingPassword = Boolean(newPassword);

      setFeedback({
        type: "success",
        message: t.profileUpdated,
      });

      // Field password cuma dikosongkan kalau memang ada penggantian
      // password yang berhasil. Kalau cuma update nama/email/phone,
      // field-nya dibiarkan seperti apa adanya (biasanya memang kosong).
      if (wasChangingPassword) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmNewPassword("");
      }

      if (data.user) {
        onUserUpdate?.(data.user);
      }
    } catch {
      setFeedback({
        type: "error",
        message: t.serverError,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-[calc(100dvh-80px)] bg-[#FFFBEF] text-[#5A121D] font-poppins pt-10 pb-6 px-4 sm:px-6 max-w-7xl mx-auto flex flex-col md:flex-row gap-8 overflow-hidden">
      {/* ================= SIDEBAR ================= */}
      <Sidebar
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={onLogout}
      />

      {/* ================= CONTENT ================= */}
      <AnimatePresence mode="wait">
        {/* ================= DASHBOARD ================= */}
        {activeTab === "dashboard" && (
          <DashboardContent key="dashboard" />
        )}

        {/* ================= PROFILE ================= */}
        {activeTab === "profile" && (
          <motion.main
            key="profile"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{
              duration: 0.3,
              ease: "easeOut",
            }}
            className="flex-1 space-y-6 h-full overflow-y-auto pr-2 font-poppins"
          >
            {/* HEADER */}
            <div>
              <h4 className="font-cormorant-garamond text-4xl text-[#5A121D] font-normal mb-1">
                {t.profileTitle}
              </h4>

              <p className="text-xs text-[#2a2a2a]">
                {t.profileDesc}
              </p>
            </div>

            {feedback && (
              <div
                className={`rounded-xl px-5 py-3 text-xs font-poppins ${
                  feedback.type === "success"
                    ? "bg-green-100 text-green-800 border border-green-200"
                    : "bg-red-100 text-red-800 border border-red-200"
                }`}
              >
                {feedback.message}
              </div>
            )}

            {/* PROFILE PHOTO */}
            <div className="bg-[#F5EFE0]/60 p-6 sm:p-8 rounded-2xl flex flex-col sm:flex-row items-center sm:items-center gap-6">
              <div className="relative w-24 h-24 flex-shrink-0">
                <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#5A121D]/20 bg-[#D8B4B4]/40">
                  {profileImage ? (
                    <img
                      src={profileImage}
                      alt={t.profileAvatarAlt}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#5A121D] font-semibold text-3xl">
                      {userInitials}
                    </div>
                  )}
                </div>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handlePickPhoto}
                  disabled={uploadingPhoto}
                  aria-label={t.changePhotoAria}
                  className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#5A121D] text-white flex items-center justify-center border-2 border-[#F5EFE0] shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {uploadingPhoto ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Camera size={14} />
                  )}
                </motion.button>

                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>

              <div className="text-center sm:text-left">
                <h4 className="font-cormorant-garamond text-2xl text-[#5A121D] font-medium mb-1">
                  {t.photoTitle}
                </h4>

                <p className="text-xs text-[#2a2a2a]">
                  {t.photoDesc}
                </p>
              </div>
            </div>

            {/* PERSONAL DETAIL */}
            <div className="bg-[#F5EFE0]/60 p-6 sm:p-8 rounded-2xl">
              <h4 className="font-cormorant-garamond text-2xl text-[#5A121D] font-medium mb-6">
                {t.personalDetailTitle}
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs text-[#5A121D] mb-2 font-poppins font-medium">
                    {t.nameLabel}
                  </label>

                  <div className="border border-[#5A121D]/30 rounded-xl px-5 py-3 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none font-poppins"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#5A121D] mb-2 font-poppins font-medium">
                    {t.usernameLabel}
                  </label>

                  <div className="border border-[#5A121D]/30 rounded-xl px-5 py-3 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
                    <input
                      type="text"
                      value={username ?? ""}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none font-poppins"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#5A121D] mb-2 font-poppins font-medium">
                    {t.phoneLabel}
                  </label>

                  <div className="border border-[#5A121D]/30 rounded-xl px-5 py-3 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
                    <input
                      type="text"
                      value={phone ?? ""}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t.phonePlaceholder}
                      className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none font-poppins"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#5A121D] mb-2 font-poppins font-medium">
                    {t.emailLabel}
                  </label>

                  <div className="border border-[#5A121D]/30 rounded-xl px-5 py-3 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none font-poppins"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* SECURITY */}
            <div className="bg-[#F5EFE0]/60 p-6 sm:p-8 rounded-2xl">
              <h4 className="font-cormorant-garamond text-2xl text-[#5A121D] font-medium mb-1">
                {t.securityTitle}
              </h4>

              <p className="text-[11px] text-[#2a2a2a]/70 mb-6">
                {t.securityDesc}
              </p>

              <div className="space-y-4 max-w-xl">
                <div>
                  <label className="block text-xs text-[#5A121D] mb-2 font-poppins font-medium">
                    {t.currentPasswordLabel}
                  </label>

                  <div className="border border-[#5A121D]/30 rounded-xl px-5 py-3 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none font-poppins"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#5A121D] mb-2 font-poppins font-medium">
                    {t.newPasswordLabel}
                  </label>

                  <div className="border border-[#5A121D]/30 rounded-xl px-5 py-3 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none font-poppins"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#5A121D] mb-2 font-poppins font-medium">
                    {t.confirmPasswordLabel}
                  </label>

                  <div className="border border-[#5A121D]/30 rounded-xl px-5 py-3 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
                    <input
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none font-poppins"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* BUTTON */}
            <div className="flex justify-end pt-2 pb-6">
              <motion.button
                whileHover={{ scale: saving ? 1 : 1.02 }}
                whileTap={{ scale: saving ? 1 : 0.98 }}
                onClick={handleSaveProfile}
                disabled={saving}
                className="px-8 py-3 border border-[#5A121D] rounded-xl text-sm font-poppins text-[#5A121D] hover:bg-[#5A121D] hover:text-white transition cursor-pointer bg-[#FFFBEF] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {saving ? t.saving : t.saveBtn}
              </motion.button>
            </div>
          </motion.main>
        )}

        {/* ================= MY ORDERS ================= */}
        {activeTab === "orders" && (
          <MyOrders
            key="orders"
            onTrackOrder={(orderId) => {
              setSelectedOrderId(orderId);
              setActiveTab("trackorder");
            }}
          />
        )}

        {/* ================= TRACK ORDER ================= */}
        {activeTab === "trackorder" && (
          <TrackOrder
            key="trackorder"
            orderId={selectedOrderId}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
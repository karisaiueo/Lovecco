"use client";

import React, { useState } from "react";
import Button from "../ui/Button";
import { useLang } from "../../lib/lang";

type AuthUser = {
  id: string;
  name: string;
  username?: string | null;
  email: string;
  role: "customer" | "admin";
};

interface SigninProps {
  onRegistered?: (user: AuthUser) => void;
  onBackToLogin?: () => void;
}

export default function Signin({ onRegistered, onBackToLogin }: SigninProps) {
  const { lang } = useLang();
  const dict = {
    id: {
      welcomeTitle: "SELAMAT DATANG DI LOVECCO",
      welcomeSub: "Buat akun untuk pengalaman yang lebih baik",
      nameLabel: "NAMA",
      namePlaceholder: "Fairy Meow Tales",
      usernameLabel: "NAMA PENGGUNA",
      usernamePlaceholder: "fairytales",
      emailLabel: "EMAIL",
      emailPlaceholder: "fairytales@lovecco.com",
      passwordLabel: "KATA SANDI",
      confirmPasswordLabel: "KONFIRMASI KATA SANDI",
      passwordMismatch: "Kata sandi tidak cocok.",
      registrationFailed: "Pendaftaran gagal.",
      connectionError: "Tidak dapat terhubung ke server.",
      creatingAccount: "Membuat akun...",
      signUp: "Daftar",
      alreadyHaveAccount: "Sudah punya akun?",
      logIn: "Masuk",
    },
    en: {
      welcomeTitle: "WELCOME TO LOVECCO",
      welcomeSub: "Create your account for a better experience",
      nameLabel: "NAME",
      namePlaceholder: "Fairy Meow Tales",
      usernameLabel: "USERNAME",
      usernamePlaceholder: "fairytales",
      emailLabel: "EMAIL",
      emailPlaceholder: "fairytales@lovecco.com",
      passwordLabel: "PASSWORD",
      confirmPasswordLabel: "CONFIRM PASSWORD",
      passwordMismatch: "Passwords do not match.",
      registrationFailed: "Registration failed.",
      connectionError: "Unable to connect to the server.",
      creatingAccount: "Creating account...",
      signUp: "Sign in",
      alreadyHaveAccount: "Already have an account?",
      logIn: "Log in",
    },
  };
  const t = dict[lang];

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError(t.passwordMismatch);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, username, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || t.registrationFailed);
        return;
      }

      onRegistered?.(data.user);
    } catch {
      setError(t.connectionError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center text-center p-6 sm:p-8 bg-[#FFFBEF] rounded-3xl border border-[#E8E2D5]/60 shadow-xl my-8">
      <h1 className="font-cormorant-garamond text-3xl sm:text-4xl text-[#5A121D] tracking-wide mb-1">
        {t.welcomeTitle}
      </h1>
      <p className="font-poppins text-xs text-[#2a2a2a] mb-6">
        {t.welcomeSub}
      </p>

      <form onSubmit={handleSubmit} className="w-full space-y-3 text-left font-poppins">
        <div className="border border-[#5A121D]/50 rounded-2xl p-2.5 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
          <label className="block text-[9px] font-semibold tracking-wider text-[#2a2a2a] uppercase">{t.nameLabel}</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.namePlaceholder} className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none" required />
        </div>

        <div className="border border-[#5A121D]/50 rounded-2xl p-2.5 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
          <label className="block text-[9px] font-semibold tracking-wider text-[#2a2a2a] uppercase">{t.usernameLabel}</label>
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t.usernamePlaceholder} className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none" />
        </div>

        <div className="border border-[#5A121D]/50 rounded-2xl p-2.5 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
          <label className="block text-[9px] font-semibold tracking-wider text-[#2a2a2a] uppercase">{t.emailLabel}</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.emailPlaceholder} className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none" required />
        </div>

        <div className="border border-[#5A121D]/50 rounded-2xl p-2.5 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
          <label className="block text-[9px] font-semibold tracking-wider text-[#2a2a2a] uppercase">{t.passwordLabel}</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" minLength={8} className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none" required />
        </div>

        <div className="border border-[#5A121D]/50 rounded-2xl p-2.5 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
          <label className="block text-[9px] font-semibold tracking-wider text-[#2a2a2a] uppercase">{t.confirmPasswordLabel}</label>
          <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" minLength={8} className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none" required />
        </div>

        {error && <p className="text-xs text-red-700">{error}</p>}

        <Button type="submit" variant="primary" size="lg" fullWidth>
          {loading ? t.creatingAccount : t.signUp}
        </Button>

        <p className="text-center text-xs text-[#2a2a2a] pt-2">
          {t.alreadyHaveAccount}{" "}
          <button type="button" onClick={onBackToLogin} className="font-semibold text-[#5A121D] hover:underline cursor-pointer">
            {t.logIn}
          </button>
        </p>
      </form>
    </div>
  );
}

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

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303C33.563 32.657 29.279 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571.001-.001.002-.001.003-.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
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
      registrationFailed: "Pendaftaran gagal.",
      connectionError: "Tidak dapat terhubung ke server.",
      creatingAccount: "Membuat akun...",
      signUp: "Daftar",
      alreadyHaveAccount: "Sudah punya akun?",
      logIn: "Masuk",
      or: "atau",
      googleLogin: "Daftar dengan Google",
      googleRedirecting: "Mengalihkan ke Google...",
      googleNotConfigured: "Login Google belum dikonfigurasi.",
      googleError: "Daftar dengan Google gagal. Silakan coba lagi.",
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
      registrationFailed: "Registration failed.",
      connectionError: "Unable to connect to the server.",
      creatingAccount: "Creating account...",
      signUp: "Sign in",
      alreadyHaveAccount: "Already have an account?",
      logIn: "Log in",
      or: "or",
      googleLogin: "Sign up with Google",
      googleRedirecting: "Redirecting to Google...",
      googleNotConfigured: "Google login is not configured yet.",
      googleError: "Google sign-up failed. Please try again.",
    },
  };
  const t = dict[lang];

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleRedirecting, setGoogleRedirecting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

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

  const handleGoogleSignup = async () => {
    setError("");
    setGoogleRedirecting(true);

    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        credentials: "include",
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setError(data?.message || t.googleNotConfigured);
        return;
      }

      window.location.href = data.url;
    } catch {
      setError(t.googleError);
    } finally {
      setGoogleRedirecting(false);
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

        {error && <p className="text-xs text-red-700">{error}</p>}

        {/* PEMISAH ATAU */}
        <div className="flex items-center my-6">
          <div className="flex-1 border-t border-[#5A121D]/20" />
          <span className="px-3 text-xs text-[#2a2a2a]">{t.or}</span>
          <div className="flex-1 border-t border-[#5A121D]/20" />
        </div>

        {/* DAFTAR DENGAN GOOGLE */}
        <button
          type="button"
          onClick={handleGoogleSignup}
          disabled={googleRedirecting}
          className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-full bg-white border border-gray-200 shadow-sm hover:shadow-md hover:scale-[1.01] transition cursor-pointer disabled:opacity-60 disabled:cursor-wait"
          aria-label="Sign up with Google"
        >
          <GoogleG />
          <span className="font-poppins text-xs font-medium text-[#2a2a2a]">
            {googleRedirecting
              ? t.googleRedirecting
              : t.googleLogin}
          </span>
        </button>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          className="mt-6"
        >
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
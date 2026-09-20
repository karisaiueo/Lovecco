"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Profile from "../../components/user/profile";
import Button from "../ui/Button";
import Signin from "./signin";
import { useLang } from "../../lib/lang";

type AuthUser = {
  id: string;
  name: string;
  username?: string | null;
  email: string;
  phone?: string | null;
  profile_image?: string | null;
  role: "customer" | "admin";
};

const dict = {
  id: {
    welcomeTitle: "SELAMAT DATANG DI LOVECCO",
    welcomeSub: "Halo, kami senang melihat Anda!",
    identifierLabel: "NAMA / EMAIL / USERNAME",
    identifierPlaceholder: "fairytales atau fairytales@email.com",
    passwordLabel: "KATA SANDI",
    forgot: "Lupa kata sandi?",
    forgotNotConnected: "Lupa kata sandi belum terhubung.",
    or: "atau",
    loggingIn: "Masuk...",
    login: "Masuk",
    noAccount: "Belum punya akun?",
    createAccount: "Buat akun",
    loginFailed: "Login gagal.",
    connectionError: "Tidak dapat terhubung ke server.",
  },
  en: {
    welcomeTitle: "WELCOME TO LOVECCO",
    welcomeSub: "Hello, We are glad to see you!",
    identifierLabel: "NAME / EMAIL / USERNAME",
    identifierPlaceholder: "fairytales or fairytales@email.com",
    passwordLabel: "PASSWORD",
    forgot: "Forgot password?",
    forgotNotConnected: "Forgot password is not connected yet.",
    or: "or",
    loggingIn: "Logging in...",
    login: "Log in",
    noAccount: "Don\u2019t have an account?",
    createAccount: "Create account",
    loginFailed: "Login failed.",
    connectionError: "Unable to connect to the server.",
  },
};

export default function Login() {
  const router = useRouter();
  const { lang } = useLang();
  const t = dict[lang];

  const [isRegister, setIsRegister] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const afterAuth = (currentUser: AuthUser) => {
    if (currentUser.role === "admin") {
      router.push("/admin");
      return;
    }

    setUser(currentUser);
    setIsLoggedIn(true);
  };

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json();
        return data.user as AuthUser;
      })
      .then((currentUser) => {
        if (currentUser) {
          afterAuth(currentUser);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || t.loginFailed);
        return;
      }

      setIdentifier("");
      setPassword("");

      if (data.user?.role === "admin") {
        router.push("/admin");
        return;
      }

      setUser(data.user);
      setIsLoggedIn(true);
    } catch {
      setError(t.connectionError);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    }).catch(() => {});

    setUser(null);
    setIsLoggedIn(false);
  };

  if (isLoggedIn) {
    return (
      <Profile
        onLogout={handleLogout}
        user={user ?? undefined}
        onUserUpdate={(updatedUser) => setUser(updatedUser)}
      />
    );
  }

  if (isRegister) {
    return (
      <Signin
        onRegistered={(newUser) => {
          afterAuth(newUser);
          setIsRegister(false);
        }}
        onBackToLogin={() => setIsRegister(false)}
      />
    );
  }

  return (
    <div className="w-full min-h-[calc(100vh-120px)] flex items-center justify-center p-4 font-poppins bg-[#FFFBEF]">
      <div className="w-full max-w-md mx-auto flex flex-col items-center text-center p-6 sm:p-8 bg-[#FFFBEF] rounded-3xl border border-[#E8E2D5]/60 shadow-xl my-8">
        <h1 className="font-cormorant-garamond text-3xl sm:text-4xl text-[#5A121D] tracking-wide mb-1">
          {t.welcomeTitle}
        </h1>
        <p className="text-xs text-[#2a2a2a] mb-8">{t.welcomeSub}</p>

        <form onSubmit={handleSubmit} className="w-full space-y-4 text-left">
          <div className="relative border border-[#5A121D]/50 rounded-2xl p-3 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
            <label className="block text-[10px] font-semibold tracking-wider text-[#2a2a2a] uppercase">
              {t.identifierLabel}
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={t.identifierPlaceholder}
              className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none placeholder:text-[#5A121D]/40"
              required
            />
          </div>

          <div className="relative border border-[#5A121D]/50 rounded-2xl p-3 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
            <label className="block text-[10px] font-semibold tracking-wider text-[#2a2a2a] uppercase">
              {t.passwordLabel}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none"
              required
            />
          </div>

          {error && (
            <p className="text-xs text-red-700 text-left">{error}</p>
          )}

          <div className="text-left pt-1">
            <button
              type="button"
              onClick={() => setError(t.forgotNotConnected)}
              className="text-[11px] text-[#2a2a2a] hover:text-[#5A121D] hover:underline cursor-pointer"
            >
              {t.forgot}
            </button>
          </div>

          <div className="flex items-center my-6">
            <div className="flex-1 border-t border-[#5A121D]/20" />
            <span className="px-3 text-xs text-[#2a2a2a]">{t.or}</span>
            <div className="flex-1 border-t border-[#5A121D]/20" />
          </div>

          <div className="flex justify-center space-x-4 mb-6">
            <button type="button" className="w-10 h-10 rounded-full bg-white border border-gray-200 shadow-sm flex items-center justify-center hover:scale-105 transition cursor-pointer" aria-label="Google login">
              <span className="font-bold text-sm text-[#EA4335]">G</span>
            </button>
            <button type="button" className="w-10 h-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center shadow-sm hover:scale-105 transition cursor-pointer" aria-label="Facebook login">
              <span className="font-bold text-lg">f</span>
            </button>
            <button type="button" className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center shadow-sm hover:scale-105 transition cursor-pointer" aria-label="X login">
              <span className="font-bold text-sm">✕</span>
            </button>
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth className="mt-4">
            {loading ? t.loggingIn : t.login}
          </Button>

          <p className="text-center text-xs text-[#2a2a2a] pt-2">
            {t.noAccount}{" "}
            <button
              type="button"
              onClick={() => {
                setError("");
                setIsRegister(true);
              }}
              className="font-semibold text-[#5A121D] hover:underline cursor-pointer"
            >
              {t.createAccount}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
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
    googleLogin: "Lanjutkan dengan Google",
    googleRedirecting: "Mengalihkan ke Google...",
    googleNotConfigured: "Login Google belum dikonfigurasi.",
    googleError: "Login Google gagal. Silakan coba lagi.",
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
    googleLogin: "Continue with Google",
    googleRedirecting: "Redirecting to Google...",
    googleNotConfigured: "Google login is not configured yet.",
    googleError: "Google login failed. Please try again.",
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
  const [googleRedirecting, setGoogleRedirecting] = useState(false);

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

  const handleGoogleLogin = async () => {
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
    <div className="w-full min-h-[calc(100dvh-120px)] flex items-center justify-center p-4 font-poppins bg-[#FFFBEF]">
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

          <div className="flex justify-center mb-6">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleRedirecting}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-full bg-white border border-gray-200 shadow-sm hover:shadow-md hover:scale-[1.01] transition cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              aria-label="Google login"
            >
              <GoogleG />
              <span className="font-poppins text-xs font-medium text-[#2a2a2a]">
                {googleRedirecting
                  ? t.googleRedirecting
                  : t.googleLogin}
              </span>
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
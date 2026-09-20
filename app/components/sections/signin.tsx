"use client";

import React, { useState } from "react";
import Button from "../ui/Button";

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
      setError("Passwords do not match.");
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
        setError(data.message || "Registration failed.");
        return;
      }

      onRegistered?.(data.user);
    } catch {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center text-center p-6 sm:p-8 bg-[#FFFBEF] rounded-3xl border border-[#E8E2D5]/60 shadow-xl my-8">
      <h1 className="font-cormorant-garamond text-3xl sm:text-4xl text-[#5A121D] tracking-wide mb-1">
        WELCOME TO LOVECCO
      </h1>
      <p className="font-poppins text-xs text-[#2a2a2a] mb-6">
        Create your account for a better experience
      </p>

      <form onSubmit={handleSubmit} className="w-full space-y-3 text-left font-poppins">
        <div className="border border-[#5A121D]/50 rounded-2xl p-2.5 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
          <label className="block text-[9px] font-semibold tracking-wider text-[#2a2a2a] uppercase">NAME</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Fairy Meow Tales" className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none" required />
        </div>

        <div className="border border-[#5A121D]/50 rounded-2xl p-2.5 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
          <label className="block text-[9px] font-semibold tracking-wider text-[#2a2a2a] uppercase">USERNAME</label>
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="fairytales" className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none" />
        </div>

        <div className="border border-[#5A121D]/50 rounded-2xl p-2.5 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
          <label className="block text-[9px] font-semibold tracking-wider text-[#2a2a2a] uppercase">EMAIL</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="fairytales@lovecco.com" className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none" required />
        </div>

        <div className="border border-[#5A121D]/50 rounded-2xl p-2.5 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
          <label className="block text-[9px] font-semibold tracking-wider text-[#2a2a2a] uppercase">PASSWORD</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" minLength={8} className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none" required />
        </div>

        <div className="border border-[#5A121D]/50 rounded-2xl p-2.5 bg-[#FFFBEF] focus-within:border-[#5A121D] transition">
          <label className="block text-[9px] font-semibold tracking-wider text-[#2a2a2a] uppercase">CONFIRM PASSWORD</label>
          <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" minLength={8} className="w-full bg-transparent text-sm text-[#5A121D] font-medium outline-none" required />
        </div>

        {error && <p className="text-xs text-red-700">{error}</p>}

        <Button type="submit" variant="primary" size="lg" fullWidth>
          {loading ? "Creating account..." : "Sign in"}
        </Button>

        <p className="text-center text-xs text-[#2a2a2a] pt-2">
          Already have an account?{" "}
          <button type="button" onClick={onBackToLogin} className="font-semibold text-[#5A121D] hover:underline cursor-pointer">
            Log in
          </button>
        </p>
      </form>
    </div>
  );
}

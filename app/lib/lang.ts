"use client";

import { useCallback, useEffect, useState } from "react";

export type Lang = "id" | "en";

export const LANG_KEY = "lovecco-lang";

type Listener = () => void;
const listeners = new Set<Listener>();
let cachedLang: Lang = "id";

function readStorage(): Lang {
  if (typeof window === "undefined") return "id";
  try {
    return window.localStorage.getItem(LANG_KEY) === "en" ? "en" : "id";
  } catch {
    return "id";
  }
}

function notify() {
  cachedLang = readStorage();
  listeners.forEach((fn) => fn());
}

function emitListeners(next: Lang) {
  listeners.forEach((fn) => fn());
}

function writeLan(next: Lang) {
  try {
    window.localStorage.setItem(LANG_KEY, next);
    document.cookie = `${LANG_KEY}=${next}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    /* ignore */
  }
  cachedLang = next;
  emitListeners(next);
}

export function useLang(): { lang: Lang; toggle: () => void; setLang: (l: Lang) => void } {
  const [lang, setLangState] = useState<Lang>(() => (typeof window === "undefined" ? "id" : readStorage()));

  useEffect(() => {
    const apply = () => setLangState(readStorage());
    listeners.add(apply);
    apply();
    const onStorage = (e: StorageEvent) => {
      if (e.key === LANG_KEY) apply();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(apply);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setLang = useCallback((l: Lang) => writeLan(l), []);
  const toggle = useCallback(() => writeLan(lang === "id" ? "en" : "id"), [lang]);

  return { lang, toggle, setLang };
}

export function getServerLang(): Lang {
  return "id";
}

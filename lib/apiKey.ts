// The visitor's Gemini key. Kept in this browser only; it is sent to Google and nowhere else.
"use client";

import { useEffect, useState } from "react";

const KEY = "agent-bench:gemini-key";
const EVENT = "agent-bench:key";

export function loadKey(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY) ?? "";
}

/** remember=false keeps the key for this tab only; true keeps it on this device until "Forget key". */
export function saveKey(key: string, remember: boolean) {
  sessionStorage.removeItem(KEY);
  localStorage.removeItem(KEY);
  (remember ? localStorage : sessionStorage).setItem(KEY, key.trim());
  window.dispatchEvent(new Event(EVENT));
}

export function forgetKey() {
  sessionStorage.removeItem(KEY);
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function isRemembered(): boolean {
  return typeof window !== "undefined" && localStorage.getItem(KEY) !== null;
}

export function looksLikeKey(key: string): boolean {
  return /^[A-Za-z0-9._-]{30,}$/.test(key.trim());
}

/** Current key, updated when it is saved or forgotten anywhere on the page. */
export function useApiKey(): string {
  const [key, setKey] = useState("");
  useEffect(() => {
    const sync = () => setKey(loadKey());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return key;
}

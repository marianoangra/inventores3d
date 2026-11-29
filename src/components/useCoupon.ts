"use client";

import { useCallback, useEffect, useState } from "react";
import { COUPON_COOKIE, COUPON_DAYS, normalizeCoupon, type Coupon } from "@/lib/shop/coupon";

const CACHE = "i3d-cupom-ok";
const EVENT = "i3d-cupom";

function readCookie(): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${COUPON_COOKIE}=([^;]+)`));
  return m ? normalizeCoupon(decodeURIComponent(m[1])) : null;
}
function writeCookie(code: string | null) {
  document.cookie = code ? `${COUPON_COOKIE}=${code}; max-age=${COUPON_DAYS * 86400}; path=/; samesite=lax` : `${COUPON_COOKIE}=; max-age=0; path=/`;
}
function cached(code: string): Coupon | null {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE) ?? "null") as Coupon | null;
    return c && c.code === code && typeof c.pct === "number" ? c : null;
  } catch {
    return null;
  }
}
function remember(c: Coupon | null) {
  try {
    if (c) sessionStorage.setItem(CACHE, JSON.stringify(c));
    else sessionStorage.removeItem(CACHE);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}
async function check(code: string): Promise<Coupon | null> {
  const r = await fetch(`/api/cupom?c=${encodeURIComponent(code)}`, { cache: "no-store" });
  const j = (await r.json().catch(() => ({}))) as { ok?: boolean; code?: string; pct?: number };
  return j.ok && j.code && typeof j.pct === "number" ? { code: j.code, pct: j.pct } : null;
}

/** Cupom de parceiro guardado no navegador (vem do link /c/CUPOM ou digitado no checkout). O servidor confere de novo ao fechar o pedido. */
export function useCoupon() {
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [status, setStatus] = useState<"idle" | "checking" | "invalid" | "offline">("idle");

  useEffect(() => {
    let alive = true;
    const load = () => {
      const code = readCookie();
      if (!code) return setCoupon(null);
      const hit = cached(code);
      if (hit) return setCoupon(hit);
      check(code)
        .then((c) => {
          if (!alive) return;
          if (!c) writeCookie(null);
          setCoupon(c);
          remember(c);
        })
        .catch(() => {});
    };
    load();
    window.addEventListener(EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, load);
    };
  }, []);

  const apply = useCallback(async (raw: string) => {
    const code = normalizeCoupon(raw);
    if (!code) return setStatus("invalid");
    setStatus("checking");
    try {
      const c = await check(code);
      if (!c) return setStatus("invalid");
      writeCookie(c.code);
      setCoupon(c);
      remember(c);
      setStatus("idle");
    } catch {
      setStatus("offline");
    }
  }, []);

  const remove = useCallback(() => {
    writeCookie(null);
    setCoupon(null);
    remember(null);
    setStatus("idle");
  }, []);

  return { coupon, status, apply, remove };
}

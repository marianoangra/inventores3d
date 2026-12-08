"use client";

import { STORE } from "@/lib/config";
import { getProduct, colorOf } from "@/lib/products";
import { CATEGORIES } from "@/lib/products";

// Eventos de e-commerce do GA4 no navegador. Sem STORE.ga4Id (ou com bloqueador) tudo vira no-op.

type Gtag = (...args: unknown[]) => void;
type W = { gtag?: Gtag; dataLayer?: unknown[]; __i3dGa?: boolean };

/** Cria a fila do gtag e o "config" uma vez só: eventos disparados antes do gtag.js carregar esperam na fila. */
export function ensureGtag(): Gtag | null {
  if (typeof window === "undefined" || !STORE.ga4Id) return null;
  const w = window as unknown as W;
  if (!w.__i3dGa) {
    w.__i3dGa = true;
    w.dataLayer = w.dataLayer || [];
    if (typeof w.gtag !== "function") {
      w.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer!.push(arguments);
      };
    }
    w.gtag("js", new Date());
    w.gtag("config", STORE.ga4Id);
  }
  return typeof w.gtag === "function" ? w.gtag : null;
}
const g = ensureGtag;

export type GaItem = { item_id: string; item_name: string; item_category?: string; item_variant?: string; price: number; quantity: number };

export function gaItem(slug: string, color: string, qty: number, unit?: number): GaItem | null {
  const p = getProduct(slug);
  if (!p) return null;
  const c = colorOf(color);
  return {
    item_id: p.slug,
    item_name: p.name,
    item_category: CATEGORIES.find((x) => x.id === p.category)?.label,
    item_variant: c.label,
    price: Math.round((unit ?? p.price + (c.extra ?? 0)) * 100) / 100,
    quantity: qty,
  };
}

export function gaEvent(name: string, params: Record<string, unknown>) {
  try {
    g()?.("event", name, params);
  } catch {}
}

export function gaCommerce(name: "view_item" | "add_to_cart" | "begin_checkout" | "generate_lead", items: (GaItem | null)[], extra: Record<string, unknown> = {}) {
  const list = items.filter((i): i is GaItem => !!i);
  if (!list.length) return;
  const value = Math.round(list.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;
  gaEvent(name, { currency: "BRL", value, items: list, ...extra });
}

const GCLID = "i3d-gclid";

/** Guarda o clique do anúncio (gclid/gbraid/wbraid) por 90 dias: vai junto com o pedido. */
export function rememberClick() {
  try {
    const q = new URLSearchParams(window.location.search);
    const id = q.get("gclid") || q.get("gbraid") || q.get("wbraid");
    if (id && /^[\w-]{10,200}$/.test(id)) localStorage.setItem(GCLID, JSON.stringify({ id, t: Date.now() }));
  } catch {}
}

function savedClick(): string | undefined {
  try {
    const raw = localStorage.getItem(GCLID);
    if (!raw) return undefined;
    const j = JSON.parse(raw) as { id?: string; t?: number };
    return j.id && j.t && Date.now() - j.t < 90 * 86400e3 ? j.id : undefined;
  } catch {
    return undefined;
  }
}

/** client_id e session_id do GA4 deste navegador (pra a venda confirmada no servidor cair na mesma visita). */
export async function gaIds(): Promise<{ cid?: string; sid?: string; gclid?: string }> {
  const gclid = savedClick();
  const f = g();
  if (!f) return { gclid };
  const get = (field: string) =>
    new Promise<string | undefined>((res) => {
      const t = setTimeout(() => res(undefined), 1200);
      try {
        f("get", STORE.ga4Id, field, (v: unknown) => {
          clearTimeout(t);
          res(v === undefined || v === null ? undefined : String(v));
        });
      } catch {
        clearTimeout(t);
        res(undefined);
      }
    });
  const [cid, sid] = await Promise.all([get("client_id"), get("session_id")]);
  return { cid, sid, gclid };
}

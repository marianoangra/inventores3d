import { STORE } from "@/lib/config";
import type { OrderLine } from "./order";

// Venda confirmada no servidor → GA4 (Measurement Protocol). O comprador paga na fatura do Asaas e quase
// nunca volta pro site, então o evento "purchase" sai daqui, do webhook, e não do navegador.
// O Google Ads importa esse "purchase" do GA4 como conversão.

export type GaIds = { cid?: string; sid?: string; gclid?: string };

/** Só aceita o formato que o gtag gera; o resto do corpo do pedido nunca chega ao GA4. */
export function cleanGa(raw: unknown): GaIds | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const pick = (v: unknown, re: RegExp) => (typeof v === "string" && re.test(v) ? v : undefined);
  const out: GaIds = {
    cid: pick(r.cid, /^\d{1,20}\.\d{1,20}$/),
    sid: pick(r.sid, /^\d{1,20}$/),
    gclid: pick(r.gclid, /^[\w-]{10,200}$/),
  };
  return out.cid || out.gclid ? out : null;
}

type PaidOrder = { code: string; total: number; shipping: number; coupon: string | null; items: OrderLine[]; ga: GaIds | null };

export function ga4Body(o: PaidOrder, kind: "purchase" | "refund", nowMs = Date.now()) {
  const items = o.items.map((l) => ({ item_id: l.slug, item_name: l.name, item_variant: l.colorLabel, price: l.unit, quantity: l.qty }));
  return {
    // sem client_id do navegador (bloqueador, cookies recusados) a receita ainda conta, só sem a origem
    client_id: o.ga?.cid ?? `srv.${o.code}`,
    timestamp_micros: nowMs * 1000,
    events: [
      {
        name: kind,
        params: {
          transaction_id: o.code,
          currency: "BRL",
          value: Number(o.total),
          ...(kind === "purchase" ? { shipping: Number(o.shipping), ...(o.coupon ? { coupon: o.coupon } : {}), items } : {}),
          ...(o.ga?.sid ? { session_id: o.ga.sid } : {}),
          engagement_time_msec: 1,
        },
      },
    ],
  };
}

export async function sendGa4(o: PaidOrder, kind: "purchase" | "refund"): Promise<void> {
  const secret = process.env.GA4_MP_SECRET;
  if (!STORE.ga4Id || !secret) return;
  const url = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(STORE.ga4Id)}&api_secret=${encodeURIComponent(secret)}`;
  const r = await fetch(url, { method: "POST", body: JSON.stringify(ga4Body(o, kind)), signal: AbortSignal.timeout(5000), cache: "no-store" });
  if (!r.ok) throw new Error(`GA4 respondeu ${r.status}`);
}

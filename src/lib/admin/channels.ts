import type { Channel } from "@/lib/lab/fees";

/** Canais de venda como aparecem na sala de vendas. O Lab guarda 3 canais; a origem detalha a venda direta. */
export type SalesChannel = "ml" | "shopee" | "amazon" | "facebook" | "site" | "whatsapp" | "direto";
export const SALES_CHANNELS: SalesChannel[] = ["ml", "shopee", "amazon", "facebook", "site", "whatsapp", "direto"];
export const SALES_CHANNEL_LABEL: Record<SalesChannel, string> = {
  ml: "Mercado Livre",
  shopee: "Shopee",
  amazon: "Amazon",
  facebook: "Facebook Marketplace",
  site: "Site (pago online)",
  whatsapp: "Site pelo WhatsApp",
  direto: "Venda direta e Instagram",
};
/** Nome curto (etiquetas da fila). */
export const SALES_CHANNEL_SHORT: Record<SalesChannel, string> = {
  ml: "ML",
  shopee: "Shopee",
  amazon: "Amazon",
  facebook: "Facebook",
  site: "Site",
  whatsapp: "WhatsApp",
  direto: "Direto",
};
/** Cor de cada canal (classe de fundo). */
export const SALES_CHANNEL_DOT: Record<SalesChannel, string> = {
  ml: "bg-sun",
  shopee: "bg-coral",
  amazon: "bg-lime",
  facebook: "bg-sky",
  site: "bg-brand",
  whatsapp: "bg-mint",
  direto: "bg-lab-muted",
};

export type Origin = "site" | "whatsapp" | "facebook" | "amazon" | "instagram" | "outro";

/** Canal do Lab + origem → canal da sala de vendas. */
export function salesChannel(channel: string, origin?: string | null): SalesChannel {
  if (channel === "ml" || channel === "shopee") return channel;
  if (origin === "facebook" || origin === "site" || origin === "whatsapp" || origin === "amazon") return origin;
  return "direto";
}

/** Canal da sala de vendas → como gravar no Lab. */
export function toLab(c: SalesChannel): { channel: Channel; origin: Origin | null } {
  if (c === "ml" || c === "shopee") return { channel: c, origin: null };
  if (c === "direto") return { channel: "direto", origin: "instagram" };
  return { channel: "direto", origin: c };
}

export type SaleLine = { qty: number; unitPrice: number; channel: string; origin?: string | null };
export type ChannelTotals = { sales: number; units: number; revenue: number };

/** Soma vendas por canal. Cada linha é uma venda lançada (pode ter várias unidades). */
export function summarize(lines: SaleLine[]): { total: ChannelTotals; by: Record<SalesChannel, ChannelTotals> } {
  const by = Object.fromEntries(SALES_CHANNELS.map((c) => [c, { sales: 0, units: 0, revenue: 0 }])) as Record<SalesChannel, ChannelTotals>;
  const total: ChannelTotals = { sales: 0, units: 0, revenue: 0 };
  for (const l of lines) {
    const cents = Math.round(l.unitPrice * 100) * l.qty;
    for (const t of [by[salesChannel(l.channel, l.origin)], total]) {
      t.sales += 1;
      t.units += l.qty;
      t.revenue = Math.round(t.revenue * 100 + cents) / 100;
    }
  }
  return { total, by };
}

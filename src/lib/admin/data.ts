import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUser } from "@/lib/lab/data";
import { isStoreOwner } from "@/lib/shop/owner";
import { todayBR } from "@/lib/lab/results";
import type { OrderLine } from "@/lib/shop/order";
import { toJob } from "@/lib/lab/ops-data";
import type { Job } from "@/lib/lab/production";

/**
 * A sala de vendas é só do dono da loja: sem login vai pro login; logado e não dono vê "página não existe".
 * ATENÇÃO: checar só no layout NÃO basta. O Next renderiza a página junto com o layout, e os dados dela
 * vão na resposta mesmo com 404. Por isso toda página chama isto antes de ler qualquer coisa, e toda
 * leitura abaixo que usa a chave de serviço chama de novo (custa nada: fica em cache durante o pedido).
 */
export const requireOwner = cache(async () => {
  const user = await getUser();
  if (!user) redirect("/lab/entrar?next=/admin");
  if (!isStoreOwner(user.email)) notFound();
  return user;
});

type Row = Record<string, unknown>;
const str = (v: unknown) => (v === null || v === undefined ? null : String(v));
const num = (v: unknown) => Number(v ?? 0);
const numOrNull = (v: unknown) => (v === null || v === undefined ? null : Number(v));

/** AAAA-MM-DD de `n` dias atrás, no horário de Brasília. */
export function daysAgo(n: number, today = todayBR()): string {
  return new Date(Date.parse(`${today}T12:00:00Z`) - n * 86400e3).toISOString().slice(0, 10);
}

// ---- vendas (as do Lab, na conta do dono: a sessão dele já filtra pelo RLS) ----
export type AdminSale = { id: string; description: string; qty: number; unitPrice: number; channel: string; origin: string | null; soldOn: string };

export async function listSales(since: string): Promise<AdminSale[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("sales").select("*").gte("sold_on", since).order("sold_on", { ascending: false }).order("created_at", { ascending: false }).limit(2000);
  return (data ?? []).map((r: Row) => ({ id: String(r.id), description: String(r.description), qty: num(r.qty), unitPrice: num(r.unit_price), channel: String(r.channel), origin: str(r.origin), soldOn: String(r.sold_on) }));
}

// ---- fila de impressão (ordens de produção do Lab + canal da venda) ----
export type QueueJob = Job & { channel: string | null; origin: string | null };

/** Ordens abertas + despachadas nos últimos 7 dias, na conta do dono (RLS da sessão). */
export async function listQueue(): Promise<QueueJob[]> {
  await requireOwner();
  const supabase = await createClient();
  const since = new Date(Date.now() - 7 * 86400e3).toISOString();
  const { data } = await supabase.from("production_jobs").select("*, sales(channel, origin)").or(`status.neq.entregue,delivered_at.gte.${since}`).order("created_at");
  return (data ?? []).map((r: Row) => {
    const sale = (Array.isArray(r.sales) ? r.sales[0] : r.sales) as Row | null;
    return { ...toJob(r), channel: sale ? String(sale.channel) : null, origin: sale ? str(sale.origin) : null };
  });
}

/** Produtos que já têm foto real (chave → dia). Tabela só do servidor. */
export async function listPhotoKeys(): Promise<Map<string, string>> {
  await requireOwner();
  const { data } = await createAdminClient().from("admin_product_photos").select("product_key, taken_at");
  return new Map((data ?? []).map((r: Row) => [String(r.product_key), String(r.taken_at)]));
}

// ---- parceiros ----
export const STAGES = ["lista", "contatado", "respondeu", "amostra", "postou", "ativo", "pausado"] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABEL: Record<Stage, string> = {
  lista: "Na lista",
  contatado: "Contatado",
  respondeu: "Respondeu",
  amostra: "Amostra enviada",
  postou: "Postou",
  ativo: "Ativo",
  pausado: "Pausado",
};
export const KINDS = { influenciador: "Influenciador", afiliado: "Afiliado", revenda: "Revenda", empresa: "Empresa" } as const;
export const PLATFORMS = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", facebook: "Facebook", whatsapp: "WhatsApp", outro: "Outro" } as const;

export type Partner = {
  id: string;
  name: string;
  handle: string | null;
  platform: keyof typeof PLATFORMS;
  kind: keyof typeof KINDS;
  followers: number | null;
  niche: string | null;
  contact: string | null;
  code: string;
  discountPct: number;
  commissionPct: number;
  stage: Stage;
  notes: string | null;
  clicks: number;
  clicks30: number;
  orders: number;
  revenue: number;
  due: number;
  paid: number;
};

export async function listPartners(): Promise<Partner[]> {
  await requireOwner();
  const db = createAdminClient();
  const [p, o, c] = await Promise.all([
    db.from("admin_partners").select("*").order("created_at", { ascending: false }),
    db.from("admin_partner_orders").select("partner_id, base, commission, status"),
    db.from("admin_partner_clicks").select("partner_id, created_at").order("created_at", { ascending: false }).limit(20000),
  ]);
  const cut = new Date(Date.now() - 30 * 86400e3).toISOString();
  const cents = (v: unknown) => Math.round(num(v) * 100);
  return (p.data ?? []).map((r: Row) => {
    const id = String(r.id);
    const orders = (o.data ?? []).filter((x: Row) => x.partner_id === id && x.status !== "cancelada");
    const clicks = (c.data ?? []).filter((x: Row) => x.partner_id === id);
    const sum = (rows: Row[], k: string) => rows.reduce((s, x) => s + cents(x[k]), 0) / 100;
    return {
      id,
      name: String(r.name),
      handle: str(r.handle),
      platform: r.platform as Partner["platform"],
      kind: r.kind as Partner["kind"],
      followers: numOrNull(r.followers),
      niche: str(r.niche),
      contact: str(r.contact),
      code: String(r.code),
      discountPct: num(r.discount_pct),
      commissionPct: num(r.commission_pct),
      stage: r.stage as Stage,
      notes: str(r.notes),
      clicks: clicks.length,
      clicks30: clicks.filter((x: Row) => String(x.created_at) >= cut).length,
      orders: orders.length,
      revenue: sum(orders, "base"),
      due: sum(orders.filter((x: Row) => x.status === "a_pagar"), "commission"),
      paid: sum(orders.filter((x: Row) => x.status === "paga"), "commission"),
    };
  });
}

// ---- pedidos do WhatsApp ----
export type WaOrder = {
  id: string;
  code: string;
  items: OrderLine[];
  subtotal: number;
  discount: number;
  coupon: string | null;
  total: number;
  payMethod: "pix" | "cartao";
  firstName: string | null;
  whatsapp: string | null;
  city: string | null;
  status: "aberto" | "fechado" | "perdido";
  createdAt: string;
};
const toWa = (r: Row): WaOrder => ({
  id: String(r.id),
  code: String(r.code),
  items: Array.isArray(r.items) ? (r.items as OrderLine[]) : [],
  subtotal: num(r.subtotal),
  discount: num(r.discount),
  coupon: str(r.coupon),
  total: num(r.total),
  payMethod: r.pay_method as WaOrder["payMethod"],
  firstName: str(r.first_name),
  whatsapp: str(r.whatsapp),
  city: str(r.city),
  status: r.status as WaOrder["status"],
  createdAt: String(r.created_at),
});

export async function listWaOrders(status: WaOrder["status"]): Promise<WaOrder[]> {
  await requireOwner();
  const { data } = await createAdminClient().from("store_wa_orders").select("*").eq("status", status).order("created_at", { ascending: false }).limit(100);
  return (data ?? []).map(toWa);
}
export async function getWaOrder(id: string): Promise<WaOrder | null> {
  await requireOwner();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await createAdminClient().from("store_wa_orders").select("*").eq("id", id).maybeSingle();
  return data ? toWa(data) : null;
}

// ---- canais ----
export const STAT_CHANNELS = ["ml", "shopee", "facebook", "site"] as const;
export type StatChannel = (typeof STAT_CHANNELS)[number];
export type ChannelStat = { listings: number | null; visits: number | null; adSpend: number; note: string | null; updatedAt: string | null };

export async function channelStats(): Promise<Record<StatChannel, ChannelStat>> {
  await requireOwner();
  const { data } = await createAdminClient().from("admin_channel_stats").select("*");
  const empty: ChannelStat = { listings: null, visits: null, adSpend: 0, note: null, updatedAt: null };
  const out = Object.fromEntries(STAT_CHANNELS.map((c) => [c, { ...empty }])) as Record<StatChannel, ChannelStat>;
  for (const r of (data ?? []) as Row[]) {
    const c = String(r.channel) as StatChannel;
    if (c in out) out[c] = { listings: numOrNull(r.listings), visits: numOrNull(r.visits_30d), adSpend: num(r.ad_spend_30d), note: str(r.note), updatedAt: str(r.updated_at) };
  }
  return out;
}

// ---- plano ----
export type Task = { id: string; title: string; detail: string | null; who: "voce" | "agente"; channel: string | null; status: "aberta" | "feita" | "descartada"; doneAt: string | null };

export async function listTasks(): Promise<Task[]> {
  await requireOwner();
  const { data } = await createAdminClient().from("admin_tasks").select("*").order("sort").order("created_at");
  return (data ?? []).map((r: Row) => ({ id: String(r.id), title: String(r.title), detail: str(r.detail), who: r.who as Task["who"], channel: str(r.channel), status: r.status as Task["status"], doneAt: str(r.done_at) }));
}

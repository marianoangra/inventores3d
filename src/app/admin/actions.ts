"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUser, getWorkshop } from "@/lib/lab/data";
import { listParts } from "@/lib/lab/parts-data";
import { buildSale } from "@/lib/lab/entries";
import { resolveFees } from "@/lib/lab/fees";
import { parseNum } from "@/lib/lab/num";
import { todayBR } from "@/lib/lab/results";
import { isStoreOwner } from "@/lib/shop/owner";
import { commissionOf, normalizeCoupon, suggestCoupon } from "@/lib/shop/coupon";
import { recordPartnerOrder } from "@/lib/shop/coupon-data";
import { SALES_CHANNEL_SHORT, SALES_CHANNELS, toLab, type SalesChannel } from "@/lib/admin/channels";
import { listingRef, queueNote } from "@/lib/admin/fila";
import { advanceJob } from "@/app/lab/(app)/producao/actions";
import { getWaOrder, KINDS, PLATFORMS, STAGES, STAT_CHANNELS } from "@/lib/admin/data";
import type { FormState } from "@/components/lab/ActionForm";
import { deductStock, type JobStatus } from "@/lib/lab/production";

const DENIED: FormState = { error: "Sem permissão." };
async function owner() {
  const user = await getUser();
  return user && isStoreOwner(user.email) ? user : null;
}
const s = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().replace(/\s+/g, " ").slice(0, max);
const long = (f: FormData, k: string, max = 1000) => String(f.get(k) ?? "").trim().slice(0, max) || null;
const isId = (v: string) => /^[0-9a-f-]{36}$/i.test(v);
const norm = (v: string) => v.normalize("NFD").replace(/[^\p{L}\p{N} ]/gu, "").toLowerCase().trim();
const done = (ok: string): FormState => {
  revalidatePath("/admin", "layout");
  return { ok };
};

/** Percentual digitado ("10", "12,5") dentro do limite; vazio usa o padrão. */
function pct(f: FormData, k: string, fallback: number, max: number): number | null {
  const raw = s(f, k);
  if (!raw) return fallback;
  const n = parseNum(raw.replace("%", ""));
  return n === null || n < 0 || n > max ? null : n;
}
function intOrNull(f: FormData, k: string): number | null | "erro" {
  const raw = s(f, k);
  if (!raw) return null;
  const n = parseNum(raw);
  return n === null || n < 0 || !Number.isInteger(n) ? "erro" : n;
}

// ---------------- parceiros ----------------

export async function addPartner(_: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const name = s(f, "name", 80);
  if (name.length < 2) return { error: "Informe o nome do parceiro." };
  const handle = s(f, "handle", 60).replace(/^@+/, "") || null;
  const typed = s(f, "code", 30);
  const code = typed ? normalizeCoupon(typed) : suggestCoupon(handle ?? name);
  if (!code) return { error: "O cupom precisa de 3 a 16 letras ou números, sem espaço." };
  const platform = s(f, "platform");
  const kind = s(f, "kind");
  if (!(platform in PLATFORMS) || !(kind in KINDS)) return { error: "Escolha o tipo e onde o parceiro está." };
  const followers = intOrNull(f, "followers");
  if (followers === "erro") return { error: "Seguidores: só números." };
  const discount = pct(f, "discount", 10, 30);
  const commission = pct(f, "commission", 10, 50);
  if (discount === null) return { error: "Desconto de 0 a 30%." };
  if (commission === null) return { error: "Comissão de 0 a 50%." };

  const { error } = await createAdminClient().from("admin_partners").insert({
    name,
    handle,
    platform,
    kind,
    followers,
    niche: s(f, "niche", 80) || null,
    contact: s(f, "contact", 80) || null,
    code,
    discount_pct: discount,
    commission_pct: commission,
    notes: long(f, "notes"),
  });
  if (error) return { error: error.code === "23505" ? `Já existe um parceiro com o cupom ${code}. Escolha outro.` : "Não deu pra cadastrar. Tente de novo." };
  return done(`${name} cadastrado com o cupom ${code}.`);
}

export async function updatePartner(_: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const id = s(f, "id");
  if (!isId(id)) return { error: "Parceiro não encontrado." };
  const stage = s(f, "stage");
  if (!(STAGES as readonly string[]).includes(stage)) return { error: "Estágio inválido." };
  const followers = intOrNull(f, "followers");
  if (followers === "erro") return { error: "Seguidores: só números." };
  const discount = pct(f, "discount", 10, 30);
  const commission = pct(f, "commission", 10, 50);
  if (discount === null) return { error: "Desconto de 0 a 30%." };
  if (commission === null) return { error: "Comissão de 0 a 50%." };
  const { data, error } = await createAdminClient()
    .from("admin_partners")
    .update({ stage, followers, niche: s(f, "niche", 80) || null, contact: s(f, "contact", 80) || null, discount_pct: discount, commission_pct: commission, notes: long(f, "notes"), updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { error: "Não deu pra salvar." };
  return done("Parceiro salvo.");
}

export async function deletePartner(_: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const id = s(f, "id");
  if (!isId(id)) return { error: "Parceiro não encontrado." };
  const db = createAdminClient();
  const { count } = await db.from("admin_partner_orders").select("id", { count: "exact", head: true }).eq("partner_id", id);
  if ((count ?? 0) > 0) return { error: "Esse parceiro já tem vendas. Mude o estágio para Pausado em vez de excluir." };
  const { error } = await db.from("admin_partners").delete().eq("id", id);
  if (error) return { error: "Não deu pra excluir." };
  return done("Parceiro excluído.");
}

export async function payCommissions(_: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const id = s(f, "id");
  if (!isId(id)) return { error: "Parceiro não encontrado." };
  const { data, error } = await createAdminClient().from("admin_partner_orders").update({ status: "paga", paid_at: new Date().toISOString() }).eq("partner_id", id).eq("status", "a_pagar").select("commission");
  if (error) return { error: "Não deu pra marcar como paga." };
  if (!data?.length) return { error: "Não há comissão a pagar." };
  const total = data.reduce((sum, r) => sum + Math.round(Number(r.commission) * 100), 0) / 100;
  return done(`Comissão de ${total.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} marcada como paga.`);
}

// ---------------- vendas ----------------

/** Lança uma venda de qualquer canal. Grava nas Vendas do Lab (um caixa só) com a origem, e a comissão se houver parceiro. */
export async function addSale(_: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const where = s(f, "where") as SalesChannel;
  if (!SALES_CHANNELS.includes(where)) return { error: "Escolha onde vendeu." };
  const what = s(f, "what", 80);
  if (!what) return { error: "Diga o que vendeu." };
  const lab = toLab(where);
  const [parts, { settings }] = await Promise.all([listParts(), getWorkshop()]);
  const part = parts.find((p) => norm(p.name) === norm(what)) ?? null;
  const row = buildSale(
    { partId: part?.id ?? null, description: what, qty: s(f, "qty") || "1", unitPrice: s(f, "price"), channel: lab.channel, soldOn: s(f, "soldOn") || todayBR() },
    part ? { id: part.id, name: part.name, unitCost: part.unitCost, printMinutes: part.printMinutes } : null,
    resolveFees(settings.feeOverrides),
  );
  if ("error" in row) return { error: row.error };

  const partnerId = s(f, "partner");
  const db = createAdminClient();
  let partner: { id: string; code: string; commission_pct: number } | null = null;
  if (partnerId) {
    if (!isId(partnerId)) return { error: "Parceiro não encontrado." };
    const { data } = await db.from("admin_partners").select("id, code, commission_pct").eq("id", partnerId).maybeSingle();
    if (!data) return { error: "Parceiro não encontrado." };
    partner = data;
  }

  const supabase = await createClient();
  const { data: sale, error } = await supabase.from("sales").insert({ ...row, origin: lab.origin }).select("id").single();
  if (error || !sale) return { error: "Não deu pra salvar a venda." };

  let ok = "Venda lançada.";
  if (f.get("toQueue") === "on") {
    const { error: e2 } = await supabase.from("production_jobs").insert({
      sale_id: sale.id,
      part_id: part?.id ?? null,
      filament_id: part?.filamentId ?? null,
      description: row.description,
      qty: row.qty,
      print_minutes: part ? part.printMinutes * row.qty : 0,
      grams: part ? Math.round(part.grams * row.qty * 10) / 10 : 0,
      notes: `Venda lançada na sala de vendas`,
    });
    ok = e2 ? "Venda lançada, mas não entrou na fila. Crie a ordem em Produção." : "Venda lançada e na fila de produção.";
  }
  if (partner) {
    const base = Math.round(row.unit_price * 100) * row.qty / 100;
    const { error: e3 } = await db.from("admin_partner_orders").insert({ partner_id: partner.id, order_ref: `M-${String(sale.id).slice(0, 8).toUpperCase()}`, source: "manual", base, commission: commissionOf(base, Number(partner.commission_pct)) });
    ok += e3 ? " A comissão não foi registrada: lance de novo em Parceiros." : ` Comissão de ${partner.code} registrada.`;
  }
  revalidatePath("/lab", "layout");
  return done(ok);
}

/** Pedido do WhatsApp que virou venda: entra nas Vendas e na fila de Produção, e gera a comissão se tinha cupom. */
export async function closeWaOrder(_: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const o = await getWaOrder(s(f, "id"));
  if (!o) return { error: "Pedido não encontrado." };
  const db = createAdminClient();
  // trava antes: clique duplo não lança duas vezes
  const { data: locked } = await db.from("store_wa_orders").update({ status: "fechado", closed_at: new Date().toISOString() }).eq("id", o.id).eq("status", "aberto").select("id");
  if (!locked?.length) return { error: "Esse pedido já foi fechado." };

  const supabase = await createClient();
  const parts = await listParts();
  const byName = new Map(parts.map((p) => [norm(p.name), p]));
  const factor = o.subtotal > 0 ? (o.subtotal - o.discount) / o.subtotal : 1; // descontos divididos entre os itens
  for (const l of o.items) {
    const part = byName.get(norm(l.name));
    const desc = `${l.name} (${l.colorLabel})${l.note ? ` — ${l.note}` : ""}`.slice(0, 80);
    const { data: sale, error } = await supabase
      .from("sales")
      .insert({ part_id: part?.id ?? null, description: part ? part.name : desc, qty: l.qty, unit_price: Math.round(l.unit * factor * 100) / 100, unit_cost: part?.unitCost ?? 0, print_minutes: part?.printMinutes ?? 0, channel: "direto", origin: "whatsapp", sold_on: todayBR(), unit_fee: 0 })
      .select("id")
      .single();
    if (error || !sale) {
      await db.from("store_wa_orders").update({ status: "aberto", closed_at: null }).eq("id", o.id);
      return { error: "Não deu pra lançar as vendas. Confira em Vendas antes de tentar de novo." };
    }
    await supabase.from("production_jobs").insert({
      sale_id: sale.id,
      part_id: part?.id ?? null,
      filament_id: part?.filamentId ?? null,
      description: desc,
      qty: l.qty,
      print_minutes: part ? part.printMinutes * l.qty : 0,
      grams: part ? Math.round(part.grams * l.qty * 10) / 10 : 0,
      notes: `WhatsApp ${o.code}${o.firstName ? ` — ${o.firstName}` : ""}`.slice(0, 200),
    });
  }
  const commission = o.coupon ? await recordPartnerOrder({ coupon: o.coupon, orderRef: o.code, source: "whatsapp", base: o.total }) : null;
  revalidatePath("/lab", "layout");
  return done(`Venda lançada e na fila de produção.${commission !== null ? ` Comissão do cupom ${o.coupon} registrada.` : ""}`);
}

export async function loseWaOrder(_: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const id = s(f, "id");
  if (!isId(id)) return { error: "Pedido não encontrado." };
  const { data } = await createAdminClient().from("store_wa_orders").update({ status: "perdido", closed_at: new Date().toISOString() }).eq("id", id).eq("status", "aberto").select("id");
  if (!data?.length) return { error: "Esse pedido já foi fechado." };
  return done("Marcado como não fechado.");
}

// ---------------- fila de impressão ----------------

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Venda que precisa ser impressa: entra em Vendas (caixa do Lab) e na fila com o prazo de despacho. */
export async function addQueueSale(_: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const where = s(f, "where") as SalesChannel;
  if (!SALES_CHANNELS.includes(where)) return { error: "Escolha onde vendeu." };
  const what = s(f, "what", 80);
  if (!what) return { error: "Diga o que vendeu." };
  const due = s(f, "dueOn");
  if (due && !isDate(due)) return { error: "Prazo de despacho inválido." };
  const lab = toLab(where);
  const [parts, { settings }] = await Promise.all([listParts(), getWorkshop()]);
  const part = parts.find((p) => norm(p.name) === norm(what)) ?? null;
  const row = buildSale(
    { partId: part?.id ?? null, description: what, qty: s(f, "qty") || "1", unitPrice: s(f, "price"), channel: lab.channel, soldOn: s(f, "soldOn") || todayBR() },
    part ? { id: part.id, name: part.name, unitCost: part.unitCost, printMinutes: part.printMinutes } : null,
    resolveFees(settings.feeOverrides),
  );
  if ("error" in row) return { error: row.error };

  const supabase = await createClient();
  const { data: sale, error } = await supabase.from("sales").insert({ ...row, origin: lab.origin }).select("id").single();
  if (error || !sale) return { error: "Não deu pra salvar a venda." };
  const variant = s(f, "variant", 80);
  const { error: e2 } = await supabase.from("production_jobs").insert({
    sale_id: sale.id,
    part_id: part?.id ?? null,
    filament_id: part?.filamentId ?? null,
    description: row.description,
    qty: row.qty,
    print_minutes: part ? part.printMinutes * row.qty : 0,
    grams: part ? Math.round(part.grams * row.qty * 10) / 10 : 0,
    due_on: due || null,
    notes: queueNote({ channelLabel: SALES_CHANNEL_SHORT[where], orderRef: s(f, "orderRef", 40), customer: s(f, "customer", 60), variant, listing: listingRef(s(f, "listing", 300)) }) || null,
  });
  revalidatePath("/lab", "layout");
  if (e2) return done("Venda lançada, mas não entrou na fila. Tente de novo pela Produção do Lab.");
  return done(`Na fila: ${row.qty}× ${row.description}.`);
}

/** fila → imprimindo → pronto (desconta filamento) → despachado. Mesma regra da Produção do Lab. */
export async function moveQueueJob(prev: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const r = await advanceJob(prev, f);
  revalidatePath("/admin", "layout");
  return r.ok === "Entregue!" ? { ok: "Despachado!" } : r;
}

const BOARD: JobStatus[] = ["fila", "imprimindo", "pronto", "entregue"];

/**
 * Quadro (arrastar o cartão): leva a ordem direto pra qualquer coluna, pra frente ou pra trás.
 * O filamento é descontado uma vez só, na 1ª vez que a ordem fica pronta (finished_at marca isso); voltar não devolve.
 */
export async function setQueueStatus(id: string, to: JobStatus): Promise<FormState> {
  if (!(await owner())) return DENIED;
  if (!isId(id) || !BOARD.includes(to)) return { error: "Ordem não encontrada." };
  const supabase = await createClient();
  const { data: job } = await supabase.from("production_jobs").select("id, status, filament_id, grams, started_at, finished_at").eq("id", id).maybeSingle();
  if (!job) return { error: "Ordem não encontrada." };
  if (job.status === to) return { ok: "Já estava aí." };
  const now = new Date().toISOString();
  const from = BOARD.indexOf(job.status as JobStatus);
  const goal = BOARD.indexOf(to);
  const patch: Record<string, string | null> = { status: to };
  if (goal >= 1 && !job.started_at) patch.started_at = now;
  const firstFinish = goal >= 2 && !job.finished_at;
  if (firstFinish) patch.finished_at = now;
  patch.delivered_at = to === "entregue" ? now : null;
  // só move se ninguém mexeu antes (clique duplo / outra aba)
  const { data: moved, error } = await supabase.from("production_jobs").update(patch).eq("id", id).eq("status", job.status).select("id");
  if (error) return { error: "Não deu pra mover." };
  if (!moved?.length) return { error: "Essa ordem mudou em outra tela. Recarregue a página." };
  let msg = to === "fila" ? "Voltou pra fila." : to === "imprimindo" ? "Bora imprimir!" : to === "pronto" ? "Pronto!" : "Despachado!";
  if (goal < from) msg = `Voltou pra "${to === "fila" ? "Para imprimir" : to === "imprimindo" ? "Imprimindo" : "Pronto"}".`;
  if (firstFinish && job.filament_id && Number(job.grams) > 0) {
    const { data: fil } = await supabase.from("filaments").select("grams_left").eq("id", job.filament_id).maybeSingle();
    const left = deductStock(fil?.grams_left === null || fil?.grams_left === undefined ? null : Number(fil.grams_left), Number(job.grams));
    if (left !== null) {
      await supabase.from("filaments").update({ grams_left: left }).eq("id", job.filament_id);
      msg += ` Descontei ${Number(job.grams)} g do rolo.`;
    }
  }
  revalidatePath("/lab", "layout");
  return done(msg);
}

/** Marca/desmarca "já tem foto real" do PRODUTO (vale pra todos os cartões dele). */
export async function setProductPhoto(key: string, label: string, taken: boolean): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const k = key.trim().slice(0, 160);
  if (!/^(nome:)?[a-z0-9-]+$/.test(k)) return { error: "Produto não encontrado." };
  const db = createAdminClient();
  const { error } = taken
    ? await db.from("admin_product_photos").upsert({ product_key: k, label: label.trim().slice(0, 120) || k }, { onConflict: "product_key", ignoreDuplicates: true })
    : await db.from("admin_product_photos").delete().eq("product_key", k);
  if (error) return { error: "Não deu pra salvar a foto." };
  return done(taken ? "📷 Foto marcada para esse produto." : "Foto desmarcada.");
}

/** Corrige a observação (cor, cliente, nº do pedido) e cola o link do anúncio. */
export async function editQueueNotes(_: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const id = s(f, "id");
  if (!isId(id)) return { error: "Ordem não encontrada." };
  let notes = s(f, "notes", 200).replace(/\s*·?\s*MLB-?\d{6,}/gi, "");
  const mlb = listingRef(s(f, "listing", 300)) ?? listingRef(s(f, "notes", 200));
  if (mlb) notes = [notes, mlb].filter(Boolean).join(" · ");
  const supabase = await createClient();
  const { data, error } = await supabase.from("production_jobs").update({ notes: notes.slice(0, 200) || null }).eq("id", id).select("id");
  if (error || !data?.length) return { error: "Não deu pra salvar." };
  revalidatePath("/lab", "layout");
  return done("Salvo.");
}

/** Tira da fila só o que ainda não começou. A venda continua lançada. */
export async function removeQueueJob(_: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const id = s(f, "id");
  if (!isId(id)) return { error: "Ordem não encontrada." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("production_jobs").delete().eq("id", id).eq("status", "fila").select("id");
  if (error) return { error: "Não deu pra tirar da fila." };
  if (!data?.length) return { error: "Só dá pra tirar o que ainda não começou." };
  revalidatePath("/lab", "layout");
  return done("Saiu da fila. A venda continua em Vendas.");
}

// ---------------- canais ----------------

export async function saveChannel(_: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const channel = s(f, "channel");
  if (!(STAT_CHANNELS as readonly string[]).includes(channel)) return { error: "Canal inválido." };
  const listings = intOrNull(f, "listings");
  const visits = intOrNull(f, "visits");
  if (listings === "erro" || visits === "erro") return { error: "Anúncios e visitas: só números inteiros." };
  const spend = s(f, "adSpend") ? parseNum(s(f, "adSpend")) : 0;
  if (spend === null || spend < 0) return { error: "Gasto com anúncio inválido." };
  const { error } = await createAdminClient().from("admin_channel_stats").upsert({ channel, listings, visits_30d: visits, ad_spend_30d: spend, note: long(f, "note", 400), updated_at: new Date().toISOString() }, { onConflict: "channel" });
  if (error) return { error: "Não deu pra salvar." };
  return done("Números salvos.");
}

// ---------------- plano ----------------

export async function addTask(_: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const title = s(f, "title", 140);
  if (title.length < 3) return { error: "Escreva o que precisa ser feito." };
  const who = s(f, "who") === "agente" ? "agente" : "voce";
  const { error } = await createAdminClient().from("admin_tasks").insert({ title, detail: long(f, "detail", 600), who, channel: s(f, "channel", 20) || null, sort: 500 });
  if (error) return { error: "Não deu pra adicionar." };
  return done("Adicionado ao plano.");
}

export async function setTask(_: FormState, f: FormData): Promise<FormState> {
  if (!(await owner())) return DENIED;
  const id = s(f, "id");
  const status = s(f, "status");
  if (!isId(id) || !["aberta", "feita", "descartada"].includes(status)) return { error: "Tarefa não encontrada." };
  const { error } = await createAdminClient().from("admin_tasks").update({ status, done_at: status === "aberta" ? null : new Date().toISOString() }).eq("id", id);
  if (error) return { error: "Não deu pra atualizar." };
  return done(status === "feita" ? "Feito." : status === "descartada" ? "Descartada." : "Reaberta.");
}

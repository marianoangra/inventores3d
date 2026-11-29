import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { commissionOf, normalizeCoupon, type Coupon } from "./coupon";

export type PartnerCoupon = Coupon & { partnerId: string; commissionPct: number };

const hasDb = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

/** Cupom válido = parceiro cadastrado e não pausado. Qualquer outra coisa → null. */
export async function findCoupon(raw: unknown): Promise<PartnerCoupon | null> {
  const code = normalizeCoupon(raw);
  if (!code || !hasDb()) return null;
  try {
    const { data } = await createAdminClient().from("admin_partners").select("id, code, discount_pct, commission_pct, stage").eq("code", code).maybeSingle();
    if (!data || data.stage === "pausado") return null;
    return { partnerId: String(data.id), code: String(data.code), pct: Number(data.discount_pct), commissionPct: Number(data.commission_pct) };
  } catch {
    return null;
  }
}

/** Registra a comissão de um pedido com cupom. Repetir o mesmo pedido não duplica (order_ref é único). */
export async function recordPartnerOrder(o: { coupon: string | null; orderRef: string; source: "site" | "whatsapp" | "manual"; base: number }): Promise<number | null> {
  const c = await findCoupon(o.coupon);
  if (!c) return null;
  const commission = commissionOf(o.base, c.commissionPct);
  const { error } = await createAdminClient()
    .from("admin_partner_orders")
    .upsert({ partner_id: c.partnerId, order_ref: o.orderRef, source: o.source, base: Math.round(o.base * 100) / 100, commission }, { onConflict: "order_ref", ignoreDuplicates: true });
  if (error) {
    console.error("[parceiros] comissão não registrada", o.orderRef, error.message);
    return null;
  }
  return commission;
}

/** Pedido estornado ou desfeito: a comissão ainda não paga é cancelada. */
export async function cancelPartnerOrder(orderRef: string): Promise<void> {
  await createAdminClient().from("admin_partner_orders").update({ status: "cancelada" }).eq("order_ref", orderRef).eq("status", "a_pagar");
}

/** Conta um clique no link do parceiro. Falha em silêncio: o visitante segue pra loja de qualquer jeito. */
export async function logPartnerClick(partnerId: string, path: string): Promise<void> {
  try {
    await createAdminClient().from("admin_partner_clicks").insert({ partner_id: partnerId, path: path.slice(0, 200) });
  } catch {}
}

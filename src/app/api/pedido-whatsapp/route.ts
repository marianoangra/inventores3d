import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildWaOrder } from "@/lib/shop/order";
import { findCoupon } from "@/lib/shop/coupon-data";
import { STORE } from "@/lib/config";

export const dynamic = "force-dynamic";

const MAX_PER_IP_HOUR = 10;
const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");

// O checkout pelo WhatsApp avisa aqui o pedido que acabou de abrir na conversa.
// Serve pra você ver na sala de vendas o que foi pedido, mesmo se a mensagem não chegar.
// Valores são recalculados pelo catálogo; nada do que o navegador manda sobre preço é usado.
export async function POST(req: NextRequest) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return new NextResponse(null, { status: 204 });
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return NextResponse.json({ erro: "Pedido grande demais." }, { status: 400 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ erro: "Pedido inválido." }, { status: 400 });
  }
  const code = String(body.code ?? "");
  if (!/^[A-Z0-9]{6}$/.test(code)) return NextResponse.json({ erro: "Código inválido." }, { status: 400 });

  const coupon = body.coupon ? await findCoupon(body.coupon) : null;
  const order = buildWaOrder({ items: body.items, pay: body.pay }, { pixDiscount: STORE.pixDiscount, coupon });
  if ("error" in order) return NextResponse.json({ erro: order.error }, { status: 400 });

  const db = createAdminClient();
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || null;
  if (ip) {
    const { count } = await db.from("store_wa_orders").select("id", { count: "exact", head: true }).eq("ip", ip).gte("created_at", new Date(Date.now() - 3600e3).toISOString());
    if ((count ?? 0) >= MAX_PER_IP_HOUR) return new NextResponse(null, { status: 429 });
  }

  const phone = String(body.whatsapp ?? "").replace(/\D/g, "").slice(0, 13);
  const { error } = await db.from("store_wa_orders").upsert(
    {
      code: `W-${code}`,
      items: order.lines,
      subtotal: order.subtotal,
      discount: order.discount,
      coupon: order.coupon,
      coupon_discount: order.couponDiscount,
      total: order.total,
      pay_method: order.pay,
      first_name: txt(body.firstName, 40).split(" ")[0] || null,
      whatsapp: phone.length >= 10 ? phone : null,
      city: txt(body.city, 80) || null,
      ip,
    },
    { onConflict: "code", ignoreDuplicates: true },
  );
  if (error) {
    console.error("[pedido-whatsapp] não gravou", code, error.message);
    return new NextResponse(null, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

import { NextResponse, type NextRequest } from "next/server";
import { connectionStatus, mlConfigured } from "@/lib/ml/client";
import { importRecentMlOrders } from "@/lib/ml/order-sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Cron da Vercel (vercel.json, a cada 12 h): rede de segurança das notificações do ML.
// Puxa as vendas pagas dos últimos 3 dias e põe na fila o que ainda não entrou (idempotente via ml_orders).
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse(null, { status: 401 });
  }
  if (!mlConfigured() || !(await connectionStatus())) {
    return NextResponse.json({ ok: false, motivo: "Mercado Livre não conectado" });
  }
  try {
    const r = await importRecentMlOrders(3);
    const novos = r.filter((x) => x.result === "lancado");
    console.log("[cron ml-vendas]", r.length, "vendas,", novos.length, "novas");
    return NextResponse.json({ ok: true, total: r.length, novas: novos.map((x) => x.detail) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[cron ml-vendas]", msg);
    return NextResponse.json({ ok: false, erro: msg }, { status: 500 });
  }
}

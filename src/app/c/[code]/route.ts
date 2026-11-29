import { NextResponse, type NextRequest } from "next/server";
import { COUPON_COOKIE, COUPON_DAYS } from "@/lib/shop/coupon";
import { findCoupon, logPartnerClick } from "@/lib/shop/coupon-data";

export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|telegram|slack|discord|curl|wget|headless|lighthouse|monitor/i;

/** Destino dentro da loja: só caminho interno simples (nada de outro site). */
function target(to: string | null): string {
  if (!to || !/^\/[a-z0-9\-/]*$/i.test(to) || to.startsWith("//") || /^\/(admin|lab|api|c)(\/|$)/.test(to)) return "/";
  return to;
}

// Link do parceiro: inventores3d.com.br/c/CUPOM (opcional ?to=/produto/…).
// Guarda o cupom por 30 dias, conta o clique e manda pra loja.
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const dest = req.nextUrl.clone();
  dest.pathname = target(req.nextUrl.searchParams.get("to"));
  dest.search = "";
  const res = NextResponse.redirect(dest, 302);
  res.headers.set("cache-control", "no-store");
  res.headers.set("x-robots-tag", "noindex");

  const coupon = await findCoupon(code);
  if (!coupon) return res;

  // o cupom não é segredo e a loja precisa ler no navegador pra mostrar o desconto
  res.cookies.set(COUPON_COOKIE, coupon.code, { maxAge: COUPON_DAYS * 86400, path: "/", sameSite: "lax", secure: true, httpOnly: false });
  if (!BOT.test(req.headers.get("user-agent") ?? "")) await logPartnerClick(coupon.partnerId, dest.pathname);
  return res;
}

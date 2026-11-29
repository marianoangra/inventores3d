import { NextResponse, type NextRequest } from "next/server";
import { findCoupon } from "@/lib/shop/coupon-data";

export const dynamic = "force-dynamic";

/** Confere um cupom de parceiro. Devolve só o código e o desconto. */
export async function GET(req: NextRequest) {
  const c = await findCoupon(req.nextUrl.searchParams.get("c"));
  return NextResponse.json(c ? { ok: true, code: c.code, pct: c.pct } : { ok: false }, { headers: { "cache-control": "no-store" } });
}

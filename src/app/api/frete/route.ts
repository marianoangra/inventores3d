import { NextResponse, type NextRequest } from "next/server";
import { STORE } from "@/lib/config";
import { buildLines } from "@/lib/shop/order";
import { meConfigured, quoteShipping } from "@/lib/shop/melhorenvio";

// Cotação de frete do checkout. Os preços dos itens vêm do catálogo (buildLines), não do navegador.
// { options: [] } = sem cotação (Melhor Envio desligado ou fora do ar): o checkout usa a tabela fixa.
export async function POST(req: NextRequest) {
  if (!meConfigured()) return NextResponse.json({ options: [] });
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return NextResponse.json({ erro: "Pedido grande demais." }, { status: 400 });
  let body: { cep?: unknown; items?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ erro: "Pedido inválido." }, { status: 400 });
  }
  const lines = buildLines(body.items);
  if ("error" in lines) return NextResponse.json({ erro: lines.error }, { status: 400 });
  const cep = String(body.cep ?? "").replace(/\D/g, "");
  if (cep.length !== 8) return NextResponse.json({ erro: "CEP com 8 números." }, { status: 400 });
  const options = (await quoteShipping(cep, lines)) ?? [];
  const subtotal = lines.reduce((s, l) => s + l.unit * l.qty, 0);
  return NextResponse.json({ options, free: subtotal >= STORE.freeShippingFrom });
}

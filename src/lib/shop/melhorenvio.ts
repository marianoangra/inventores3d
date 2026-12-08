import "server-only";
import { STORE } from "@/lib/config";

// Melhor Envio — cotação de frete pelo CEP (Correios, Jadlog, Loggi…). Docs: https://docs.menv.io
// Liga quando existem MELHORENVIO_TOKEN e MELHORENVIO_CONTATO (e-mail de contato técnico, exigido no User-Agent).
// Sem elas, ou se a API falhar, o site usa a tabela fixa por região (shipping.ts) — a venda nunca trava por causa do frete.

export const meConfigured = () => Boolean(process.env.MELHORENVIO_TOKEN && process.env.MELHORENVIO_CONTATO);

export type ShipOption = { id: number; name: string; company: string; price: number; days: number };

// Os produtos não têm peso/medida cadastrados: cada peça conta como um pacote pequeno de impressão 3D.
// (O Melhor Envio junta tudo numa caixa.) Ajuste aqui se as cotações saírem fora do custo real.
const PKG = { width: 14, height: 6, length: 20, weight: 0.2 };

/** Opções de frete do CEP de origem (STORE.shipFromCep) até `toCep`, da mais barata pra mais cara. null = falhou. */
export async function quoteShipping(toCep: string, lines: { unit: number; qty: number }[]): Promise<ShipOption[] | null> {
  if (!meConfigured()) return null;
  const to = toCep.replace(/\D/g, "");
  if (to.length !== 8 || !lines.length) return null;
  try {
    const r = await fetch("https://melhorenvio.com.br/api/v2/me/shipment/calculate", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.MELHORENVIO_TOKEN}`,
        "User-Agent": `${STORE.name} (${process.env.MELHORENVIO_CONTATO})`,
      },
      body: JSON.stringify({
        from: { postal_code: STORE.shipFromCep },
        to: { postal_code: to },
        products: lines.map((l, i) => ({ id: String(i + 1), ...PKG, insurance_value: l.unit, quantity: l.qty })),
        options: { receipt: false, own_hand: false },
      }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!r.ok) {
      console.error("[melhorenvio] cotação", r.status, (await r.text().catch(() => "")).slice(0, 300));
      return null;
    }
    const j = (await r.json()) as { id: number; name: string; price?: string; custom_price?: string; delivery_time?: number; custom_delivery_time?: number; error?: string; company?: { name?: string } }[];
    const opts = (Array.isArray(j) ? j : [])
      .filter((s) => !s.error && (s.custom_price ?? s.price))
      .map((s) => ({
        id: s.id,
        name: s.name,
        company: s.company?.name ?? "",
        price: Math.round(Number(s.custom_price ?? s.price) * 100) / 100,
        // + prazo de produção: o cliente vê quando chega de verdade
        days: Number(s.custom_delivery_time ?? s.delivery_time ?? 0) + STORE.productionDays,
      }))
      .filter((s) => s.price > 0)
      .sort((a, b) => a.price - b.price);
    return opts.length ? opts.slice(0, 5) : null;
  } catch (e) {
    console.error("[melhorenvio] cotação falhou", e instanceof Error ? e.message : e);
    return null;
  }
}

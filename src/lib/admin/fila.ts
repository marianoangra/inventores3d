// Fila de impressão da sala de vendas: o que importa é o PRAZO DE DESPACHO de cada venda.

export type Urgency = "atrasado" | "hoje" | "amanha" | "semana" | "depois" | "sem_prazo";

/** Dias entre hoje e o prazo (AAAA-MM-DD, horário de Brasília). Negativo = atrasado. */
export function daysUntil(dueOn: string, today: string): number {
  return Math.round((Date.parse(`${dueOn}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400e3);
}

export function urgency(dueOn: string | null, today: string): Urgency {
  if (!dueOn) return "sem_prazo";
  const d = daysUntil(dueOn, today);
  if (d < 0) return "atrasado";
  if (d === 0) return "hoje";
  if (d === 1) return "amanha";
  if (d <= 7) return "semana";
  return "depois";
}

export function urgencyLabel(dueOn: string | null, today: string): string {
  if (!dueOn) return "Sem prazo";
  const d = daysUntil(dueOn, today);
  if (d < -1) return `Atrasado ${-d} dias`;
  if (d === -1) return "Atrasado 1 dia";
  if (d === 0) return "Despachar HOJE";
  if (d === 1) return "Despachar amanhã";
  return `Despachar em ${d} dias`;
}

/** Ordem da fila: prazo mais perto primeiro; sem prazo no fim; empate pela venda mais antiga. */
export function byDue<T extends { dueOn: string | null; createdAt: string }>(a: T, b: T): number {
  if (a.dueOn !== b.dueOn) {
    if (!a.dueOn) return 1;
    if (!b.dueOn) return -1;
    return a.dueOn < b.dueOn ? -1 : 1;
  }
  return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
}

/** Observação da ordem: "Azul · ML #2000… · Ingrid" (variação primeiro: é o que importa na impressora). */
export function queueNote(p: { channelLabel: string; orderRef?: string; customer?: string; variant?: string; listing?: string | null }): string {
  const ref = p.orderRef ? `${p.channelLabel} #${p.orderRef.replace(/^#+/, "")}` : p.channelLabel;
  return [p.variant, ref, p.customer, p.listing].filter(Boolean).join(" · ").slice(0, 200);
}

// ---- qual produto do site é esta ordem (pra achar o STL) ----
const STOP = new Set(["para", "pra", "de", "do", "da", "dos", "das", "com", "e", "em", "o", "a", "os", "as", "3d", "um", "uma"]);
export const tokens = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t && !STOP.has(t));

/**
 * Produto do catálogo que corresponde à descrição da venda (nome do site ou título do anúncio do ML/Shopee).
 * Ganha quem tem mais palavras em comum; precisa cobrir ao menos 60% das palavras do nome do produto.
 */
export function matchProduct<T extends { slug: string; name: string }>(description: string, products: T[]): T | null {
  const want = new Set(tokens(description));
  let best: T | null = null;
  let bestCommon = 0;
  let bestCover = 0;
  for (const p of products) {
    const name = [...new Set(tokens(p.name))];
    if (!name.length) continue;
    const common = name.filter((t) => want.has(t)).length;
    const cover = common / name.length;
    if (cover < 0.6 || common < Math.min(2, name.length)) continue;
    if (common > bestCommon || (common === bestCommon && cover > bestCover)) {
      best = p;
      bestCommon = common;
      bestCover = cover;
    }
  }
  return best;
}

// ---- links do Mercado Livre guardados na observação da ordem ----
/** "https://produto.mercadolivre.com.br/MLB-5629417357-carimbo…", "MLB5629417357" → "MLB-5629417357". */
export function listingRef(input: string): string | null {
  const m = input.match(/MLB-?(\d{6,})/i);
  return m ? `MLB-${m[1]}` : null;
}

/** Detalhe da venda (imprimir etiqueta, cor, endereço) e anúncio, a partir da observação "… ML #2000… · MLB-…". */
export function mlLinks(notes: string | null): { sale: string | null; listing: string | null } {
  const order = notes?.match(/\bML #(\d{10,})/)?.[1];
  const mlb = notes ? listingRef(notes) : null;
  return {
    sale: order ? `https://www.mercadolivre.com.br/vendas/${order}/detalhe` : null,
    listing: mlb ? `https://produto.mercadolivre.com.br/${mlb}` : null,
  };
}

// ---- foto real do produto (uma por produto, não por venda) ----
/** Mesmo produto = mesma chave: slug do site quando a ordem casou com um produto; senão o nome normalizado. */
export function photoKey(slug: string | null | undefined, description: string): string {
  if (slug) return slug;
  const name = description.replace(/^\d+\s*[x×]\s*/i, "");
  return "nome:" + tokens(name).join("-").slice(0, 120);
}

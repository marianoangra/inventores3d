import { STORE } from "@/lib/config";
import { partnerPath } from "@/lib/shop/coupon";

export type PitchInput = { name: string; code: string; discountPct: number; commissionPct: number; kind: string };

const pct = (n: number) => `${String(n).replace(".", ",")}%`;

/** Primeira mensagem para um parceiro, pronta para colar no direct ou no WhatsApp. */
export function pitch(p: PitchInput): string {
  const first = p.name.trim().split(/\s+/)[0] || "tudo bem";
  const link = `${STORE.url}${partnerPath(p.code)}`;
  const pay = p.commissionPct > 0 ? ` e você recebe ${pct(p.commissionPct)} de cada venda, por Pix, todo mês` : "";

  if (p.kind === "empresa" || p.kind === "revenda")
    return [
      `Oi, ${first}! Aqui é o Rafael, da ${STORE.name}.`,
      "A gente desenha e imprime em 3D cortadores, carimbos, toppers, chaveiros com nome e lembrancinhas, tudo sob encomenda e do jeito que o cliente pedir.",
      `Queria te mostrar uma amostra sem compromisso. Para pedidos em quantidade eu faço preço de atacado, e pelo site o código ${p.code} já dá ${pct(p.discountPct)} de desconto: ${link}`,
      "Qual o melhor horário para eu passar aí ou te mandar a amostra?",
    ].join("\n\n");

  return [
    `Oi, ${first}! Aqui é o Rafael, da ${STORE.name}.`,
    "A gente desenha e imprime em 3D peças próprias: chaveiros com nome, cortadores, toppers, enfeites e utilidades. Vi o seu perfil e acho que combina com quem te acompanha.",
    `A proposta é simples: eu te mando uma peça de presente, você escolhe qual. Se gostar e mostrar, quem te segue ganha ${pct(p.discountPct)} de desconto com o cupom ${p.code}${pay}.`,
    `Seu link já com o cupom: ${link}`,
    "Posso te mandar uma peça?",
  ].join("\n\n");
}

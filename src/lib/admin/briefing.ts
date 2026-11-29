import { brl } from "@/lib/config";
import { farm, GOAL, ordersPerDay, ticketOf } from "./goal";

export type BriefingInput = {
  today: string;
  revenue30: number;
  sales30: number;
  printers: number;
  channels: { label: string; sales: number; revenue: number; listings: number | null; visits: number | null; adSpend: number }[];
  openWa: number;
  partners: number;
  activePartners: number;
  commissionDue: number;
  tasks: { title: string; who: string }[];
};

const n = (v: number, one: string, many: string) => `${v.toLocaleString("pt-BR")} ${v === 1 ? one : many}`;
const dateBR = (iso: string) => iso.split("-").reverse().join("/");

/** Resumo em texto do estado das vendas, para colar na conversa com o agente. */
export function briefing(b: BriefingInput): string {
  const f = farm(b.revenue30);
  const ticket = ticketOf(b.revenue30, b.sales30);
  const perDay = f.next ? ordersPerDay(f.next.revenue, ticket.value) : null;
  const out = [
    `Sala de vendas da Inventores 3D em ${dateBR(b.today)}`,
    "",
    `Meta: ${brl(GOAL.monthly)} por mês com ${GOAL.printers} impressoras.`,
    `Últimos 30 dias: ${brl(b.revenue30)} em ${n(b.sales30, "venda", "vendas")}. Isso ocupa ${f.filled.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} impressora(s); tenho ${b.printers}.`,
    `Ticket ${ticket.measured ? "médio" : "de referência (poucas vendas para medir)"}: ${brl(ticket.value)}.`,
    f.next && perDay !== null ? `Próximo degrau: ${n(f.next.printers, "impressora cheia", "impressoras cheias")} = ${brl(f.next.revenue)} por mês, cerca de ${perDay.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} pedidos por dia. Faltam ${brl(f.next.missing)}.` : "Meta batida.",
    "",
    "Canais (30 dias):",
    ...b.channels.map((c) => {
      const extra = [c.listings !== null ? `${c.listings.toLocaleString("pt-BR")} anúncios` : "", c.visits !== null ? `${c.visits.toLocaleString("pt-BR")} visitas` : "", c.adSpend > 0 ? `${brl(c.adSpend)} em anúncio pago` : ""].filter(Boolean).join(", ");
      return `- ${c.label}: ${n(c.sales, "venda", "vendas")}, ${brl(c.revenue)}${extra ? ` (${extra})` : ""}`;
    }),
    "",
    `Esperando resposta: ${n(b.openWa, "pedido do WhatsApp", "pedidos do WhatsApp")}.`,
    `Parceiros: ${b.partners} cadastrados, ${b.activePartners} ativos. Comissão a pagar: ${brl(b.commissionDue)}.`,
    "",
    "Em aberto no plano:",
    ...(b.tasks.length ? b.tasks.map((t) => `- [${t.who === "agente" ? "agente" : "Rafael"}] ${t.title}`) : ["- nada em aberto"]),
  ];
  // o "R$" do toLocaleString vem com espaço inseparável (código 160); em texto colado, espaço comum
  return out.join("\n").split(String.fromCharCode(160)).join(" ");
}

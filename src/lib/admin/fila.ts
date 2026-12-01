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
export function queueNote(p: { channelLabel: string; orderRef?: string; customer?: string; variant?: string }): string {
  const ref = p.orderRef ? `${p.channelLabel} #${p.orderRef.replace(/^#+/, "")}` : p.channelLabel;
  return [p.variant, ref, p.customer].filter(Boolean).join(" · ").slice(0, 200);
}

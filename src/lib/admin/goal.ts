// A meta da Inventores 3D: 60 impressoras faturando R$ 300 mil por mês. Mude aqui e o painel inteiro acompanha.
export const GOAL = { monthly: 300_000, printers: 60 };
export const PER_PRINTER = GOAL.monthly / GOAL.printers;
/** Degraus da escada, em impressoras cheias de pedido. */
export const STEPS = [1, 3, 10, 25, 60];
/** Ticket usado nas contas enquanto não há vendas suficientes para medir o real. */
export const REFERENCE_TICKET = 35;

export type Farm = {
  /** quantas impressoras as vendas dos últimos 30 dias ocupam (pode ser fração) */
  filled: number;
  /** ocupação de cada uma das impressoras da meta, de 0 a 1 */
  cells: number[];
  /** fração da meta mensal já atingida, de 0 a 1 */
  pct: number;
  next: { printers: number; revenue: number; missing: number } | null;
};

/** Transforma o faturamento dos últimos 30 dias em impressoras ocupadas. */
export function farm(revenue30: number): Farm {
  const rev = Math.max(0, revenue30);
  const filled = Math.min(GOAL.printers, rev / PER_PRINTER);
  const cells = Array.from({ length: GOAL.printers }, (_, i) => Math.max(0, Math.min(1, filled - i)));
  const step = STEPS.find((s) => rev < s * PER_PRINTER);
  return {
    filled,
    cells,
    pct: Math.min(1, rev / GOAL.monthly),
    next: step ? { printers: step, revenue: step * PER_PRINTER, missing: step * PER_PRINTER - rev } : null,
  };
}

/** Pedidos por dia para faturar `revenue` no mês com o ticket dado. */
export function ordersPerDay(revenue: number, ticket: number): number | null {
  if (!(ticket > 0)) return null;
  return revenue / ticket / 30;
}

/** Quanto cada impressora precisa faturar por hora ligada para bater a parte dela na meta. */
export function revenuePerMachineHour(hoursPerDay: number): number | null {
  if (!(hoursPerDay > 0)) return null;
  return PER_PRINTER / (hoursPerDay * 30);
}

/** Ticket médio; com menos de 3 vendas o número não diz nada, então usa a referência. */
export function ticketOf(revenue: number, sales: number): { value: number; measured: boolean } {
  return sales >= 3 ? { value: revenue / sales, measured: true } : { value: REFERENCE_TICKET, measured: false };
}

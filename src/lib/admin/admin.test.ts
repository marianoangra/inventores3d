import { describe, expect, it } from "vitest";
import { farm, GOAL, ordersPerDay, PER_PRINTER, revenuePerMachineHour, ticketOf } from "./goal";
import { salesChannel, summarize, toLab } from "./channels";
import { briefing } from "./briefing";
import { pitch } from "./pitch";

describe("meta das 60 impressoras", () => {
  it("cada impressora vale R$ 5 mil por mês", () => expect(PER_PRINTER).toBe(5000));

  it("sem venda, nenhuma impressora ocupada e o próximo degrau é a primeira", () => {
    const f = farm(0);
    expect(f.filled).toBe(0);
    expect(f.cells).toHaveLength(GOAL.printers);
    expect(f.cells.every((c) => c === 0)).toBe(true);
    expect(f.next).toEqual({ printers: 1, revenue: 5000, missing: 5000 });
  });

  it("R$ 12.500 enchem 2 impressoras e metade da terceira", () => {
    const f = farm(12_500);
    expect(f.filled).toBe(2.5);
    expect(f.cells.slice(0, 4)).toEqual([1, 1, 0.5, 0]);
    expect(f.next).toEqual({ printers: 3, revenue: 15_000, missing: 2500 });
    expect(f.pct).toBeCloseTo(12_500 / 300_000);
  });

  it("acima da meta não passa de 60 e não tem próximo degrau", () => {
    const f = farm(400_000);
    expect(f.filled).toBe(60);
    expect(f.cells.every((c) => c === 1)).toBe(true);
    expect(f.pct).toBe(1);
    expect(f.next).toBeNull();
  });

  it("faturamento negativo conta como zero", () => expect(farm(-10).filled).toBe(0));

  it("pedidos por dia e faturamento por hora de máquina", () => {
    expect(ordersPerDay(300_000, 30)).toBeCloseTo(333.33, 1);
    expect(ordersPerDay(5000, 0)).toBeNull();
    expect(revenuePerMachineHour(16)).toBeCloseTo(10.42, 2);
    expect(revenuePerMachineHour(0)).toBeNull();
  });

  it("ticket só é medido com 3 vendas ou mais", () => {
    expect(ticketOf(25, 1)).toEqual({ value: 35, measured: false });
    expect(ticketOf(150, 3)).toEqual({ value: 50, measured: true });
  });
});

describe("canais", () => {
  it("a origem detalha a venda direta", () => {
    expect(salesChannel("ml")).toBe("ml");
    expect(salesChannel("shopee", "facebook")).toBe("shopee");
    expect(salesChannel("direto", "facebook")).toBe("facebook");
    expect(salesChannel("direto", "site")).toBe("site");
    expect(salesChannel("direto", "whatsapp")).toBe("whatsapp");
    expect(salesChannel("direto", "amazon")).toBe("amazon");
    expect(salesChannel("direto", "instagram")).toBe("direto");
    expect(salesChannel("direto", null)).toBe("direto");
  });

  it("ida e volta com o Lab", () => {
    for (const c of ["ml", "shopee", "amazon", "facebook", "site", "whatsapp", "direto"] as const) {
      const lab = toLab(c);
      expect(salesChannel(lab.channel, lab.origin)).toBe(c);
    }
  });

  it("soma por canal sem erro de centavos", () => {
    const r = summarize([
      { qty: 3, unitPrice: 19.9, channel: "ml" },
      { qty: 1, unitPrice: 24.9, channel: "ml" },
      { qty: 2, unitPrice: 20, channel: "direto", origin: "facebook" },
    ]);
    expect(r.by.ml).toEqual({ sales: 2, units: 4, revenue: 84.6 });
    expect(r.by.facebook).toEqual({ sales: 1, units: 2, revenue: 40 });
    expect(r.by.shopee.revenue).toBe(0);
    expect(r.total).toEqual({ sales: 3, units: 6, revenue: 124.6 });
  });
});

describe("textos", () => {
  it("mensagem de parceria leva nome, cupom, link, desconto e comissão", () => {
    const m = pitch({ name: "Maria Souza", code: "MARIA", discountPct: 10, commissionPct: 12, kind: "influenciador" });
    expect(m).toContain("Oi, Maria!");
    expect(m).toContain("MARIA");
    expect(m).toContain("https://inventores3d.com.br/c/MARIA");
    expect(m).toContain("10%");
    expect(m).toContain("12%");
  });

  it("mensagem para empresa fala de quantidade, não de seguidores", () => {
    const m = pitch({ name: "Doces da Ana", code: "DOCESANA", discountPct: 10, commissionPct: 0, kind: "empresa" });
    expect(m).toContain("DOCESANA");
    expect(m).not.toContain("seguidores");
  });

  it("resumo para o agente traz os números do painel", () => {
    const t = briefing({
      today: "2026-11-29",
      revenue30: 25,
      sales30: 1,
      printers: 1,
      channels: [{ label: "Mercado Livre", sales: 1, revenue: 25, listings: 191, visits: 54, adSpend: 0 }],
      openWa: 2,
      partners: 4,
      activePartners: 1,
      commissionDue: 9.5,
      tasks: [{ title: "Imprimir e fotografar", who: "voce" }],
    });
    expect(t).toContain("29/11/2026");
    expect(t).toContain("R$ 25,00");
    expect(t).toContain("Mercado Livre: 1 venda");
    expect(t).toContain("191 anúncios");
    expect(t).toContain("54 visitas");
    expect(t).toContain("2 pedidos do WhatsApp");
    expect(t).toContain("Imprimir e fotografar");
  });
});

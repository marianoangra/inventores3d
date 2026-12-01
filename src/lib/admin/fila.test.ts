import { describe, expect, it } from "vitest";
import { byDue, daysUntil, queueNote, urgency, urgencyLabel } from "./fila";

describe("fila de impressão", () => {
  const today = "2026-12-01";

  it("conta dias até o prazo", () => {
    expect(daysUntil("2026-12-01", today)).toBe(0);
    expect(daysUntil("2026-12-07", today)).toBe(6);
    expect(daysUntil("2026-11-29", today)).toBe(-2);
    expect(daysUntil("2027-01-01", "2026-12-31")).toBe(1);
  });

  it("classifica a urgência", () => {
    expect(urgency(null, today)).toBe("sem_prazo");
    expect(urgency("2026-11-30", today)).toBe("atrasado");
    expect(urgency("2026-12-01", today)).toBe("hoje");
    expect(urgency("2026-12-02", today)).toBe("amanha");
    expect(urgency("2026-12-08", today)).toBe("semana");
    expect(urgency("2026-12-09", today)).toBe("depois");
  });

  it("escreve o prazo pra gente", () => {
    expect(urgencyLabel("2026-12-01", today)).toBe("Despachar HOJE");
    expect(urgencyLabel("2026-11-30", today)).toBe("Atrasado 1 dia");
    expect(urgencyLabel("2026-11-28", today)).toBe("Atrasado 3 dias");
    expect(urgencyLabel("2026-12-07", today)).toBe("Despachar em 6 dias");
    expect(urgencyLabel(null, today)).toBe("Sem prazo");
  });

  it("ordena pelo prazo, sem prazo no fim", () => {
    const j = (dueOn: string | null, createdAt: string) => ({ dueOn, createdAt });
    const list = [j(null, "1"), j("2026-12-07", "2"), j("2026-12-01", "4"), j("2026-12-01", "3")].sort(byDue);
    expect(list.map((x) => x.createdAt)).toEqual(["3", "4", "2", "1"]);
  });

  it("monta a observação", () => {
    expect(queueNote({ channelLabel: "ML", orderRef: "#2000016373627033", customer: "Ingrid", variant: "Azul" })).toBe("Azul · ML #2000016373627033 · Ingrid");
    expect(queueNote({ channelLabel: "Shopee" })).toBe("Shopee");
  });
});

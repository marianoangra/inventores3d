import { describe, expect, it } from "vitest";
import { commissionOf, couponCents, normalizeCoupon, suggestCoupon } from "./coupon";
import { buildOrder, buildWaOrder, type OrderInput } from "./order";

const OPTS = { pixDiscount: 0.05, freeShippingFrom: 199 };
const base = (o: Partial<OrderInput> = {}): OrderInput => ({
  items: [{ slug: "kit-2-placas-peca-aqui-e-retire-aqui", color: "preto", note: "", qty: 1 }],
  pay: "pix",
  installments: 1,
  customer: { name: "Ana Souza", cpf: "529.982.247-25", email: "ana@exemplo.com", phone: "(11) 98765-4321" },
  address: { cep: "01310-100", street: "Av. Paulista", number: "1000", complement: "", district: "Bela Vista", city: "São Paulo/SP", uf: "SP" },
  notes: "",
  ...o,
});

describe("cupom", () => {
  it("normaliza o que a pessoa digita", () => {
    expect(normalizeCoupon("  maria-10 ")).toBe("MARIA10");
    expect(normalizeCoupon("João")).toBe("JOAO");
    expect(normalizeCoupon("ab")).toBeNull();
    expect(normalizeCoupon("A".repeat(17))).toBeNull();
    expect(normalizeCoupon(null)).toBeNull();
    expect(normalizeCoupon("<script>")).toBe("SCRIPT");
  });

  it("sugere cupom a partir do @", () => {
    expect(suggestCoupon("@Doces.da.Maria")).toBe("DOCESDAMARIA");
    expect(suggestCoupon("@confeitaria_da_vovo_joana")).toBe("CONFEITARIAD");
    expect(suggestCoupon("@x")).toBeNull();
  });

  it("desconto em centavos e comissão arredondada", () => {
    expect(couponCents(8990, 10)).toBe(899);
    expect(couponCents(8990, 0)).toBe(0);
    expect(couponCents(8990, 150)).toBe(8990);
    expect(commissionOf(76.87, 10)).toBe(7.69);
    expect(commissionOf(0, 10)).toBe(0);
    expect(commissionOf(100, 0)).toBe(0);
  });
});

describe("pedido com cupom", () => {
  it("cupom entra antes do desconto do Pix; frete não muda", () => {
    const r = buildOrder(base(), { ...OPTS, coupon: { code: "MARIA", pct: 10 } });
    if ("error" in r) throw new Error(r.error);
    expect(r.subtotal).toBe(89.9);
    expect(r.coupon).toBe("MARIA");
    expect(r.couponDiscount).toBe(8.99);
    expect(r.discount).toBe(13.04); // 8,99 do cupom + 5% de 80,91 = 4,05
    expect(r.shipping).toBe(9.9);
    expect(r.total).toBe(86.76);
  });

  it("no cartão só o cupom desconta", () => {
    const r = buildOrder(base({ pay: "cartao" }), { ...OPTS, coupon: { code: "MARIA", pct: 10 } });
    if ("error" in r) throw new Error(r.error);
    expect(r.discount).toBe(8.99);
    expect(r.total).toBe(90.81);
  });

  it("sem cupom fica como antes", () => {
    const r = buildOrder(base(), OPTS);
    if ("error" in r) throw new Error(r.error);
    expect(r.coupon).toBeNull();
    expect(r.couponDiscount).toBe(0);
    expect(r.discount).toBe(4.5);
    expect(r.total).toBe(95.3);
  });

  it("cupom de 0% não é gravado no pedido", () => {
    const r = buildOrder(base(), { ...OPTS, coupon: { code: "ZERO", pct: 0 } });
    if ("error" in r) throw new Error(r.error);
    expect(r.coupon).toBeNull();
  });
});

describe("pedido pelo WhatsApp", () => {
  it("calcula no servidor, sem frete, e aceita item sob encomenda", () => {
    const r = buildWaOrder({ items: [{ slug: "kit-2-placas-peca-aqui-e-retire-aqui", color: "preto", note: "", qty: 2, unit: 1 }], pay: "pix" }, { pixDiscount: 0.05, coupon: { code: "MARIA", pct: 10 } });
    if ("error" in r) throw new Error(r.error);
    expect(r.subtotal).toBe(179.8);
    expect(r.couponDiscount).toBe(17.98);
    expect(r.discount).toBe(26.07);
    expect(r.total).toBe(153.73);
    expect(r.lines[0].unit).toBe(89.9);
  });

  it("recusa sacola vazia e pagamento desconhecido", () => {
    expect(buildWaOrder({ items: [], pay: "pix" }, { pixDiscount: 0.05 })).toEqual({ error: "Sua sacola está vazia." });
    expect(buildWaOrder({ items: [{ slug: "kit-2-placas-peca-aqui-e-retire-aqui", color: "preto", qty: 1 }], pay: "boleto" }, { pixDiscount: 0.05 })).toEqual({ error: "Escolha Pix ou cartão." });
  });
});

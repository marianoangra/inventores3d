import { describe, expect, it } from "vitest";
import { cleanGa, ga4Body } from "./ga4";

const order = {
  code: "I3D-934AZBQN",
  total: 23.44,
  shipping: 0,
  coupon: null,
  items: [{ slug: "chaveiro-podio", name: "Chaveiro pódio", color: "ouro", colorLabel: "Ouro", note: "", qty: 1, unit: 24.9 }],
  ga: { cid: "123456789.1733600000", sid: "1733600000" },
};

describe("GA4 pelo servidor", () => {
  it("cleanGa só aceita o formato do gtag", () => {
    expect(cleanGa({ cid: "123.456", sid: "789", gclid: "Cj0KCQiA-abc_123" })).toEqual({ cid: "123.456", sid: "789", gclid: "Cj0KCQiA-abc_123" });
    expect(cleanGa({ cid: "<script>", sid: "x" })).toBeNull();
    expect(cleanGa({ gclid: "Cj0KCQiA-abc_123" })).toEqual({ cid: undefined, sid: undefined, gclid: "Cj0KCQiA-abc_123" });
    expect(cleanGa("lixo")).toBeNull();
    expect(cleanGa(undefined)).toBeNull();
  });

  it("purchase leva pedido, valor, itens e a sessão de origem", () => {
    const b = ga4Body(order, "purchase", 1_000);
    expect(b.client_id).toBe("123456789.1733600000");
    expect(b.timestamp_micros).toBe(1_000_000);
    expect(b.events[0].name).toBe("purchase");
    expect(b.events[0].params).toMatchObject({ transaction_id: "I3D-934AZBQN", currency: "BRL", value: 23.44, shipping: 0, session_id: "1733600000" });
    expect(b.events[0].params.items).toEqual([{ item_id: "chaveiro-podio", item_name: "Chaveiro pódio", item_variant: "Ouro", price: 24.9, quantity: 1 }]);
  });

  it("sem client_id do navegador ainda registra a receita; estorno vira refund", () => {
    const b = ga4Body({ ...order, ga: null }, "refund");
    expect(b.client_id).toBe("srv.I3D-934AZBQN");
    expect(b.events[0]).toMatchObject({ name: "refund", params: { transaction_id: "I3D-934AZBQN", value: 23.44 } });
    expect(b.events[0].params).not.toHaveProperty("items");
  });
});

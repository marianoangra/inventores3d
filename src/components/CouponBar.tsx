"use client";

import { useCoupon } from "./useCoupon";

/** Faixa no topo da loja para quem chegou pelo link de um parceiro: confirma que o desconto está valendo. */
export default function CouponBar() {
  const { coupon } = useCoupon();
  if (!coupon) return null;
  return (
    <p role="status" className="bg-lime text-ink text-center text-sm font-medium px-4 py-2">
      Cupom <b>{coupon.code}</b> ativo: {String(coupon.pct).replace(".", ",")}% de desconto, aplicado sozinho quando você fechar o pedido.
    </p>
  );
}

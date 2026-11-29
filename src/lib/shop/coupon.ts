// Cupom de parceiro: o mesmo código vale como cupom no checkout e como link (/c/CODIGO).
export const COUPON_COOKIE = "i3d_cupom";
export const COUPON_DAYS = 30;

export type Coupon = { code: string; pct: number };

/** "  maria-10 " → "MARIA10". Devolve null se não tiver cara de cupom (3 a 16 letras ou números). */
export function normalizeCoupon(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const code = v
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  return /^[A-Z0-9]{3,16}$/.test(code) ? code : null;
}

/** Desconto do cupom em centavos sobre o subtotal em centavos. */
export function couponCents(subtotalCents: number, pct: number): number {
  if (!(pct > 0)) return 0;
  return Math.round((subtotalCents * Math.min(pct, 100)) / 100);
}

/** Comissão do parceiro: percentual sobre o valor dos produtos já com desconto, sem frete. */
export function commissionOf(base: number, pct: number): number {
  if (!(base > 0) || !(pct > 0)) return 0;
  return Math.round(base * pct) / 100;
}

/** Sugere um cupom a partir do @ ou do nome: "@Doces.da.Maria" → "DOCESDAMARIA" (no máximo 12 letras). */
export function suggestCoupon(handleOrName: string): string | null {
  const clean = handleOrName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12);
  return clean.length >= 3 ? clean : null;
}

export const partnerPath = (code: string) => `/c/${code}`;

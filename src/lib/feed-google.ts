import { STORE } from "@/lib/config";
import { CATEGORIES, COLORS, type Product } from "@/lib/products";

// Feed de produtos do Google Merchant Center (RSS 2.0 + namespace g:). Servido em /feed/google.xml.
// Spec: https://support.google.com/merchants/answer/7052112

/** Fora do Google: sob encomenda (não vende no site) e o que pode esbarrar em direito de imagem/marca. */
export const FEED_EXCLUDE = new Set(["boneco-rei-do-rock"]);

// Frete por faixa de CEP (5 primeiros dígitos, como o Google pede pro Brasil). Preço = a cotação mais barata do
// Melhor Envio pra 1 peça (pacote padrão 20x14x6 cm, 0,2 kg) arredondada pra cima, medida em 08/12/2026.
// Prazo de trânsito em dias úteis, sem a produção (que vai em handling_time). Mudou o frete → mude aqui.
export const SHIP_REGIONS: { name: string; ranges: string[]; price: number; transit: [number, number] }[] = [
  { name: "Sudeste", ranges: ["01000-39999"], price: 14.9, transit: [3, 6] },
  { name: "Sul", ranges: ["80000-99999"], price: 15.9, transit: [4, 6] },
  { name: "Centro-Oeste", ranges: ["70000-76799", "78000-79999"], price: 16.9, transit: [5, 7] },
  { name: "Nordeste", ranges: ["40000-65999"], price: 21.9, transit: [7, 11] },
  { name: "Norte", ranges: ["66000-69999", "76800-77999"], price: 27.9, transit: [10, 17] },
];

const esc = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const money = (v: number) => `${v.toFixed(2)} BRL`;

/** Preço que a página mostra ao abrir: o da primeira cor (algumas cores especiais custam a mais). */
export const feedPrice = (p: Product) => Math.round((p.price + (COLORS[p.colors[0]]?.extra ?? 0)) * 100) / 100;

export function feedItem(p: Product, photos: string[]): string | null {
  if (p.quoteOnly || FEED_EXCLUDE.has(p.slug) || photos.length === 0) return null;
  const price = feedPrice(p);
  const free = price >= STORE.freeShippingFrom;
  const cat = CATEGORIES.find((c) => c.id === p.category)?.label ?? "";
  const desc = [p.short, p.description, p.specs.length ? `Detalhes: ${p.specs.join("; ")}.` : "", `Impresso em 3D sob encomenda: fica pronto em até ${STORE.productionDays} dias úteis.`]
    .filter(Boolean)
    .join(" ")
    .slice(0, 4900);
  const img = (src: string) => `${STORE.url}${src}`;
  const shipping = SHIP_REGIONS.flatMap((r) =>
    r.ranges.map(
      (range) =>
        `<g:shipping><g:country>BR</g:country><g:postal_code>${range}</g:postal_code><g:service>${esc(r.name)}</g:service><g:price>${money(free ? 0 : r.price)}</g:price><g:min_transit_time>${r.transit[0]}</g:min_transit_time><g:max_transit_time>${r.transit[1]}</g:max_transit_time></g:shipping>`,
    ),
  ).join("");
  const colors = p.colors.map((c) => COLORS[c]?.label).filter(Boolean).slice(0, 3);
  return [
    "<item>",
    `<g:id>${esc(p.slug)}</g:id>`,
    `<title>${esc(p.name.slice(0, 150))}</title>`,
    `<description>${esc(desc)}</description>`,
    `<link>${STORE.url}/produto/${esc(p.slug)}</link>`,
    `<g:image_link>${esc(img(photos[0]))}</g:image_link>`,
    ...photos.slice(1, 11).map((s) => `<g:additional_image_link>${esc(img(s))}</g:additional_image_link>`),
    `<g:availability>in_stock</g:availability>`,
    `<g:price>${money(price)}</g:price>`,
    `<g:condition>new</g:condition>`,
    `<g:brand>${esc(STORE.name)}</g:brand>`,
    `<g:identifier_exists>no</g:identifier_exists>`,
    cat ? `<g:product_type>${esc(cat)}</g:product_type>` : "",
    colors.length ? `<g:color>${esc(colors.join("/"))}</g:color>` : "",
    p.personalize ? `<g:custom_label_0>personalizado</g:custom_label_0>` : `<g:custom_label_0>pronto</g:custom_label_0>`,
    `<g:custom_label_1>${price < 30 ? "ate-30" : price < 60 ? "30-60" : price < 99 ? "60-99" : "99-mais"}</g:custom_label_1>`,
    p.bestseller ? `<g:custom_label_2>campeao</g:custom_label_2>` : "",
    `<g:custom_label_3>${esc(p.category)}</g:custom_label_3>`,
    `<g:min_handling_time>1</g:min_handling_time><g:max_handling_time>${STORE.productionDays}</g:max_handling_time>`,
    shipping,
    "</item>",
  ]
    .filter(Boolean)
    .join("");
}

export function buildGoogleFeed(products: Product[], photosOf: (slug: string) => string[]): string {
  const items = products.map((p) => feedItem(p, photosOf(p.slug))).filter(Boolean);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>',
    `<title>${esc(STORE.name)}</title><link>${STORE.url}</link><description>${esc(STORE.tagline)}</description>`,
    ...items,
    "</channel></rss>",
  ].join("\n");
}

// Configuração central da loja — mude aqui, reflete no site inteiro.
export const STORE = {
  name: "Inventores 3D",
  domain: "inventores3d.com.br",
  url: "https://inventores3d.com.br",
  tagline: "Personalizados, placas, topos de bolo, cortadores e invenções próprias impressos em 3D sob encomenda no Brasil",
  // Número do WhatsApp que recebe os pedidos (só dígitos, com DDI 55).
  // Defina NEXT_PUBLIC_WHATSAPP na Vercel; o valor abaixo é só fallback.
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || "5500000000000",
  instagram: "inventores3doficial",
  facebook: "inventores3d",
  // Frete grátis acima deste valor (R$). Puxa o ticket médio pra cima.
  freeShippingFrom: 99,
  // CEP de onde saem os pacotes (cotação do Melhor Envio).
  shipFromCep: "12630202",
  // Desconto no Pix (fração). 0.05 = 5%.
  pixDiscount: 0.05,
  // Prazo de produção (dias úteis) — tudo é impresso sob encomenda.
  productionDays: 3,
  // Google Analytics 4 (ID público "G-…"). Vazio = sem tag no site. A venda paga vai pelo servidor
  // (Measurement Protocol, env GA4_MP_SECRET) e o Google Ads importa o evento "purchase" do GA4.
  ga4Id: "G-5H6HD4LY4R",
};

export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

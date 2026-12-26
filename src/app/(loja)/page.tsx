import Link from "next/link";
import { urlCategoria } from "@/lib/seo-categorias";
import { PRODUCTS, CATEGORIES } from "@/lib/products";
import ProductCard from "@/components/ProductCard";
import Image from "next/image";
import { photosOf } from "@/lib/photos";
import { STORE, brl } from "@/lib/config";
import { IconArrow, IconLeaf, IconPix, IconPrinter, IconShield, IconTruck, IconChevron, IconGift, IconSparkle } from "@/components/Icons";

const FAQ = [
  ["É seguro pra criança?", "Usamos PLA, plástico de origem vegetal, atóxico e biodegradável. Chaveiros e peças pequenas não são indicados para menores de 3 anos."],
  ["Quanto tempo demora pra chegar?", `Tudo é impresso sob encomenda: a peça fica pronta em até ${STORE.productionDays} dias úteis e depois segue pelo frete escolhido. Kits de festa: peça com 10 a 15 dias de antecedência.`],
  ["As invenções são de vocês mesmo?", "Sim. Rok-Cooler, Snap-Pong e as outras peças da categoria Invenções são criadas, projetadas e testadas aqui. Por serem maiores e mais complexas, o prazo de produção é combinado com você no WhatsApp."],
  ["Precisa montar ou colar?", "Não. Os articulados saem da impressora já com todas as juntas encaixadas — é só tirar da caixa e brincar."],
  ["Como funciona o pagamento?", `Você monta a sacola, preenche o endereço e o pedido chega pra gente no WhatsApp. Respondemos com o Pix (${Math.round(STORE.pixDiscount * 100)}% off) ou um link de cartão. Simples e com atendimento de gente de verdade.`],
  ["Vocês fazem atacado ou pedido grande?", "Sim! Escolas, buffets e lojas: chame no WhatsApp pra tabela especial a partir de 30 unidades."],
];

// fotos reais (celular, sem filtro) — as do topo são as mais novas
const REAIS: { src: string; slug: string; label: string; pos?: string }[] = [
  { src: "/reais/placa-quarto-matheus.webp", slug: "placa-de-porta-quarto-com-nome", label: "Placa de porta com nome", pos: "50% 45%" },
  { src: "/reais/placa-pet-belinha.webp", slug: "placa-nome-do-cachorro-belinha", label: "Placa do pet" },
  { src: "/reais/topo-deus-e-fiel.webp", slug: "topo-bolo-deus-e-fiel", label: "Topo Deus é Fiel", pos: "50% 40%" },
  { src: "/reais/horta-salsinha.webp", slug: "kit-10-placas-de-horta-temperos-de-cozinha", label: "Placas de horta", pos: "50% 45%" },
  { src: "/reais/placa-gabriel.webp", slug: "placa-decorativa-com-nome-gabriel", label: "Placa com nome" },
  { src: "/reais/chaveiro-chef-nelson.webp", slug: "chaveiro-gastronomia-com-nome", label: "Chaveiro com nome", pos: "50% 30%" },
  { src: "/reais/placa-home-office.webp", slug: "placa-home-office", label: "Placa Home Office", pos: "50% 55%" },
  { src: "/produtos/real-estrela-de-belem-de-mesa-1.webp", slug: "estrela-de-belem-de-mesa", label: "Estrela de Belém" },
  { src: "/produtos/real-kit-6-dados-grandes-1.webp", slug: "kit-6-dados-grandes", label: "Dados coloridos" },
  { src: "/produtos/real-kit-10-estrelas-arvore-biscoito-1.webp", slug: "kit-10-estrelas-arvore-biscoito", label: "Cortadores de estrela" },
  { src: "/produtos/real-kit-6-prendedores-de-toalha-de-mesa-1.webp", slug: "kit-6-prendedores-de-toalha-de-mesa", label: "Prendedores de toalha" },
  { src: "/produtos/real-placa-decorativa-tudo-posso-naquele-que-me-fortalece-1.webp", slug: "placa-decorativa-tudo-posso-naquele-que-me-fortalece", label: "Placa Tudo posso" },
  { src: "/produtos/real-cortador-raio-1.webp", slug: "cortador-raio", label: "Cortador de raio" },
  { src: "/produtos/real-kit-4-enrolador-cabo-fone-1.webp", slug: "kit-4-enrolador-cabo-fone", label: "Enrolador de fone" },
  { src: "/produtos/real-kit-2-placas-peca-aqui-e-retire-aqui-1.webp", slug: "kit-2-placas-peca-aqui-e-retire-aqui", label: "Placas Peça aqui" },
  { src: "/produtos/real-topo-bolo-deus-e-fiel-2.webp", slug: "topo-bolo-deus-e-fiel", label: "Topo dourado" },
];
const real = (slug: string) => REAIS.find((r) => r.slug === slug)!;

const CAT_ART: Record<string, { bg: string; photo?: string }> = {
  invencoes: { bg: "#eef0f3", photo: "/produtos/rok-cooler-1.webp" },
  articulados: { bg: "#efeaff" },
  fidget: { bg: "#e6f4fd" },
  chaveiros: { bg: "#fdebf3", photo: "/reais/chaveiro-chef-nelson.webp" },
  kits: { bg: "#fff4d6", photo: "/produtos/real-kit-10-estrelas-arvore-biscoito-1.webp" },
  personalizados: { bg: "#ffece6", photo: "/reais/placa-quarto-matheus.webp" },
  carnaval: { bg: "#f3e9ff", photo: "/produtos/l22-kit-cortador-e-carimbo-mascara-de-carnaval-1.webp" },
  mulheres: { bg: "#fdebf3", photo: "/produtos/l26-kit-cortador-e-carimbo-tulipa-1.webp" },
  pascoa: { bg: "#fff4d6", photo: "/produtos/l25-kit-cortador-e-carimbo-coelho-pascoa-1.webp" },
  escola: { bg: "#e6f4fd", photo: "/produtos/l25-kit-cortador-e-carimbo-lapis-escolar-1.webp" },
  anonovo: { bg: "#fff4d6", photo: "/produtos/l28-topo-de-bolo-bem-vindo-2027-fogos-1.webp" },
  cozinha: { bg: "#f4efe6", photo: "/produtos/real-kit-6-prendedores-de-toalha-de-mesa-1.webp" },
  comercio: { bg: "#eef0f3", photo: "/produtos/l28-placa-sorria-voce-esta-sendo-filmado-1.webp" },
  incenso: { bg: "#f4efe6", photo: "/produtos/l27-suporte-incenso-presepio-1.webp" },
  catolico: { bg: "#e6f4fd", photo: "/produtos/l36-nossa-senhora-aparecida-de-mesa-com-base-1.webp" },
  natal: { bg: "#fdecee", photo: "/produtos/l2-kit-6-cortadores-natal-1.webp" },
  confeitaria: { bg: "#fff4d6", photo: "/produtos/l2-kit-4-cortadores-basicos-1.webp" },
  setup: { bg: "#eef0f3", photo: "/produtos/real-kit-4-enrolador-cabo-fone-1.webp" },
};

export default function Home() {
  // mais vendidos de verdade (ML), com a foto real na frente quando existe
  const best = ["topo-bolo-deus-e-fiel", "placa-sorria-voce-esta-sendo-filmado", "kit-6-prendedores-de-toalha-de-mesa", "kit-10-placas-de-horta-temperos-de-cozinha", "placa-de-porta-quarto-com-nome", "estrela-de-belem-de-mesa", "kit-10-estrelas-arvore-biscoito", "chaveiro-gastronomia-com-nome"]
    .map((slug) => PRODUCTS.find((p) => p.slug === slug))
    .filter((p): p is (typeof PRODUCTS)[number] => !!p);
  const fotoReal = (slug: string) => REAIS.find((r) => r.slug === slug)?.src ?? photosOf(slug).find((f) => f.includes("/real-"));
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      {/* HERO */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 sm:pt-10">
        <div className="grid lg:grid-cols-[1.05fr_1fr] gap-6 lg:gap-10 items-center">
          <div>
            <span className="hidden sm:inline-flex items-center gap-2 rounded-full bg-white border border-line text-xs font-semibold px-3 py-1.5">
              <span className="w-2 h-2 rounded-full bg-mint animate-pulse" /> Inventado, projetado e impresso no Brasil
            </span>
            <h1 className="font-display text-[2.6rem] leading-[1] sm:text-6xl lg:text-7xl font-extrabold tracking-[-0.03em] sm:mt-5">
              Invenções que você <span className="relative inline-block text-brand">não acha<svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 12" aria-hidden><path d="M2 8 Q50 0 100 7 T198 5" stroke="#d4f55a" strokeWidth="6" fill="none" strokeLinecap="round" /></svg></span> em loja.
            </h1>
            <p className="text-base sm:text-lg text-muted mt-4 sm:mt-6 max-w-lg leading-relaxed">
              Placas com nome, topos de bolo, chaveiros e peças pra casa, impressos em 3D sob encomenda.<span className="hidden sm:inline"> As fotos são reais: peças que saíram da nossa impressora.</span>
            </p>
            <div className="grid grid-cols-2 sm:flex gap-2.5 sm:gap-3 mt-5 sm:mt-8">
              <Link href="/produtos?c=invencoes" className="inline-flex items-center justify-center gap-2 rounded-full bg-ink hover:bg-brand text-white font-semibold px-4 sm:px-7 h-12 sm:h-14 text-[15px] sm:text-base transition">
                Ver as invenções <IconArrow size={18} />
              </Link>
              <Link href="/produtos" className="inline-flex items-center justify-center gap-2 rounded-full bg-white border border-line hover:border-ink/40 font-semibold px-4 sm:px-7 h-12 sm:h-14 text-[15px] sm:text-base transition">
                <IconGift size={18} /> <span className="sm:hidden">Loja toda</span><span className="hidden sm:inline">Ver a loja toda</span>
              </Link>
            </div>
            <dl className="hidden sm:grid grid-cols-2 gap-3 mt-10 max-w-xs">
              {[
                [`${STORE.productionDays} dias`, "pra ficar pronto"],
                [`${Math.round(STORE.pixDiscount * 100)}%`, "off no Pix"],
              ].map(([n, l]) => (
                <div key={l} className="rounded-2xl bg-white border border-line p-3">
                  <dt className="font-display text-2xl font-bold">{n}</dt>
                  <dd className="text-xs text-muted leading-tight mt-0.5">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="grid grid-cols-2 grid-rows-2 gap-3 aspect-[4/5] sm:aspect-[5/4] lg:aspect-square">
            {[real("placa-de-porta-quarto-com-nome"), real("placa-nome-do-cachorro-belinha"), real("topo-bolo-deus-e-fiel")].map((r, i) => (
              <Link key={r.src} href={`/produto/${r.slug}`} className={`group relative overflow-hidden rounded-[1.75rem] border border-line bg-[#ecebe8] ${i === 0 ? "row-span-2" : ""}`}>
                <Image src={r.src} alt={`${r.label} — foto real`} fill priority={i === 0} sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover group-hover:scale-[1.04] transition duration-500" style={{ objectPosition: r.pos ?? "50% 50%" }} />
                <span className="absolute left-3 bottom-3 rounded-full bg-white/90 backdrop-blur text-xs sm:text-sm font-semibold px-3 py-1.5 border border-line">{r.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* GARANTIAS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 mt-12">
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            [IconTruck, "Frete grátis", `acima de ${brl(STORE.freeShippingFrom)}`],
            [IconPix, "Pix com desconto", `${Math.round(STORE.pixDiscount * 100)}% off na hora`],
            [IconLeaf, "PLA atóxico", "plástico de origem vegetal"],
            [IconShield, "Defeito? Reimprimimos", "e reenviamos sem custo"],
          ].map(([Icon, t, d], i) => {
            const I = Icon as typeof IconTruck;
            return (
              <li key={i} className="flex items-center gap-3 rounded-2xl bg-white border border-line p-4">
                <span className="grid place-items-center w-10 h-10 rounded-xl bg-brand-soft text-brand shrink-0">
                  <I size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-sm">{t as string}</span>
                  <span className="block text-xs text-muted">{d as string}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* FOTOS REAIS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 mt-20">
        <p className="text-sm font-semibold text-brand flex items-center gap-1.5"><IconPrinter size={16} /> Direto da nossa impressora</p>
        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-1">Fotos reais, sem filtro</h2>
        <p className="text-muted mt-2 max-w-2xl">Peças que acabaram de sair da impressora, fotografadas no celular. É isso que chega na sua casa.</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mt-6">
          {REAIS.map((r) => (
            <Link key={r.src} href={`/produto/${r.slug}`} className="group relative aspect-square overflow-hidden rounded-2xl border border-line bg-[#ecebe8]">
              <Image src={r.src} alt={`${r.label} — foto real`} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover group-hover:scale-[1.04] transition duration-500" style={{ objectPosition: r.pos ?? "50% 50%" }} />
              <span className="absolute left-2 bottom-2 rounded-full bg-white/90 backdrop-blur text-[11px] sm:text-xs font-semibold px-2.5 py-1 border border-line">{r.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* CATEGORIAS */}
      <section className="mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Explore por categoria</h2>
        </div>
        <div className="mx-auto max-w-7xl mt-6 flex lg:grid lg:grid-cols-6 gap-3 overflow-x-auto no-scrollbar snap-x px-4 sm:px-6">
          {CATEGORIES.map((c) => {
            const a = CAT_ART[c.id] ?? { bg: "#eef0f3" };
            const foto = a.photo ?? photosOf(PRODUCTS.find((p) => p.category === c.id)?.slug ?? "")[0];
            if (!foto) return null; // sem foto (articulados, só desenho) fica fora da home
            return (
              <Link
                key={c.id}
                href={urlCategoria(c.id)}
                className="group snap-start shrink-0 w-[46%] sm:w-[30%] lg:w-auto rounded-[var(--radius-card)] p-4 flex flex-col transition hover:-translate-y-1"
                style={{ background: a.bg }}
              >
                <div className="relative aspect-square overflow-hidden rounded-2xl">
                  {foto && <Image src={foto} alt="" fill sizes="(max-width: 1024px) 46vw, 16vw" className="object-cover group-hover:scale-105 transition duration-500" />}
                </div>
                <p className="font-display font-bold text-lg mt-2">{c.label}</p>
                <p className="text-xs text-muted">{c.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* MAIS VENDIDOS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 mt-20">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-sm font-semibold text-brand flex items-center gap-1.5"><IconSparkle size={16} /> Os mais pedidos</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-1">Queridinhos da impressora</h2>
          </div>
          <Link href="/produtos" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold hover:text-brand">
            Ver todos <IconArrow size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {best.map((p, i) => (
            <ProductCard key={p.slug} p={p} i={i} foto={fotoReal(p.slug)} />
          ))}
        </div>
        <Link href="/produtos" className="sm:hidden mt-5 flex items-center justify-center gap-2 rounded-full border border-line bg-white h-12 font-semibold">
          Ver todos os produtos <IconArrow size={16} />
        </Link>
      </section>

      {/* PERSONALIZADOS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 mt-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink text-white">
          <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-brand/40 blur-3xl" />
          <div className="absolute -left-10 bottom-0 w-60 h-60 rounded-full bg-coral/25 blur-3xl" />
          <div className="relative grid md:grid-cols-2 gap-6 items-center p-7 sm:p-12">
            <div>
              <span className="inline-block rounded-full bg-lime text-ink text-xs font-bold px-3 py-1.5">Personalizado</span>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight mt-4 leading-[1.05]">Com o nome de quem você ama.</h2>
              <p className="text-white/70 mt-4 max-w-md">Placa de porta, placa do pet, chaveiro e topo de bolo com o nome que você quiser, nas cores que combinarem.</p>
              <ul className="mt-6 space-y-2 text-sm text-white/80">
                <li>✦ Você escolhe o nome e as cores</li>
                <li>✦ Pronto em até {STORE.productionDays} dias úteis</li>
                <li>✦ As fotos são de peças reais que já fizemos</li>
              </ul>
              <Link href="/produtos?c=personalizados" className="mt-8 inline-flex items-center gap-2 rounded-full bg-lime text-ink font-bold px-7 h-14 hover:brightness-95">
                Ver os personalizados <IconArrow size={18} />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[real("placa-decorativa-com-nome-gabriel"), real("chaveiro-gastronomia-com-nome"), real("placa-home-office"), real("kit-10-placas-de-horta-temperos-de-cozinha")].map((r) => (
                <Link key={r.src} href={`/produto/${r.slug}`} className="relative aspect-square overflow-hidden rounded-2xl">
                  <Image src={r.src} alt={`${r.label} — foto real`} fill sizes="(max-width: 768px) 45vw, 22vw" className="object-cover" style={{ objectPosition: r.pos ?? "50% 50%" }} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 mt-20">
        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Como nasce a sua peça</h2>
        <ol className="grid md:grid-cols-3 gap-3 sm:gap-4 mt-8">
          {[
            [IconSparkle, "Você escolhe", "Uma invenção da casa, um articulado ou uma peça personalizada — na cor e com o nome que quiser."],
            [IconPrinter, "A gente imprime", `Sua peça entra na fila da impressora e fica pronta em até ${STORE.productionDays} dias úteis, camada por camada.`],
            [IconTruck, "Chega aí", `Embalado com cuidado e enviado pra todo o Brasil. Frete grátis acima de ${brl(STORE.freeShippingFrom)}.`],
          ].map(([Icon, t, d], i) => {
            const I = Icon as typeof IconTruck;
            return (
              <li key={i} className="relative rounded-[var(--radius-card)] bg-white border border-line p-6">
                <span className="absolute right-5 top-4 font-display text-6xl font-extrabold text-line">{i + 1}</span>
                <span className="grid place-items-center w-12 h-12 rounded-2xl bg-ink text-lime">
                  <I size={22} />
                </span>
                <p className="font-display font-bold text-xl mt-5">{t as string}</p>
                <p className="text-sm text-muted mt-1.5 leading-relaxed">{d as string}</p>
              </li>
            );
          })}
        </ol>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 mt-20 grid lg:grid-cols-[1fr_1.4fr] gap-8">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Perguntas frequentes</h2>
          <p className="text-muted mt-3">Não achou o que procurava? A gente responde rapidinho no WhatsApp.</p>
          <a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noopener" className="mt-5 inline-flex items-center gap-2 font-semibold text-brand">
            Chamar no WhatsApp <IconArrow size={16} />
          </a>
        </div>
        <div className="space-y-2.5">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group rounded-2xl bg-white border border-line px-5 open:pb-4">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-4 py-4 font-semibold">
                {q}
                <IconChevron size={18} className="shrink-0 text-muted group-open:rotate-180 transition" />
              </summary>
              <p className="text-muted text-sm leading-relaxed">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

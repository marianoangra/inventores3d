import Link from "next/link";
import { urlCategoria } from "@/lib/seo-categorias";
import { PRODUCTS, CATEGORIES } from "@/lib/products";
import ProductCard from "@/components/ProductCard";
import NameSearch from "@/components/NameSearch";
import RealVideo from "@/components/RealVideo";
import VideoApresentado from "@/components/VideoApresentado";
import { APRESENTADOS, apresentaOf } from "@/lib/videos";
import Image from "next/image";
import { photosOf } from "@/lib/photos";
import { STORE, brl } from "@/lib/config";
import { IconArrow, IconLeaf, IconPix, IconPrinter, IconShield, IconTruck, IconChevron, IconSparkle } from "@/components/Icons";

const FAQ = [
  ["É seguro pra criança?", "Usamos PLA, plástico de origem vegetal, atóxico e biodegradável. Chaveiros e peças pequenas não são indicados para menores de 3 anos."],
  ["Quanto tempo demora pra chegar?", `Tudo é impresso sob encomenda: a peça fica pronta em até ${STORE.productionDays} dias úteis e depois segue pelo frete escolhido. Kits de festa: peça com 10 a 15 dias de antecedência.`],
  ["As invenções são de vocês mesmo?", "Sim. As peças são criadas, projetadas e testadas aqui, na nossa impressora."],
  ["Precisa montar ou colar?", "Não. Os articulados saem da impressora já com todas as juntas encaixadas — é só tirar da caixa e brincar."],
  ["Como funciona o pagamento?", `Você monta a sacola, preenche o endereço e o pedido chega pra gente no WhatsApp. Respondemos com o Pix (${Math.round(STORE.pixDiscount * 100)}% off) ou um link de cartão. Simples e com atendimento de gente de verdade.`],
  ["Vocês fazem atacado ou pedido grande?", "Sim! Escolas, buffets e lojas: chame no WhatsApp pra tabela especial a partir de 30 unidades."],
];

// fotos reais (celular, sem filtro), já recortadas na peça. Foto nova = public/reais/<nome>.webp + 1 linha aqui.
const REAIS: { src: string; slug: string; label: string; pos?: string }[] = [
  { src: "/reais/placa-gabriel-mao.webp", slug: "placa-decorativa-com-nome-gabriel", label: "Placa com nome" },
  { src: "/reais/regua-miguel.webp", slug: "regua-15-cm-com-nome-miguel", label: "Régua com nome" },
  { src: "/reais/chaveiro-beatriz.webp", slug: "chaveiro-de-mochila-com-nome-beatriz", label: "Chaveiro de mochila" },
  { src: "/reais/ima-jesus-te-ama.webp", slug: "ima-de-geladeira-jesus-te-ama", label: "Ímã Jesus te ama" },
  { src: "/reais/palhetas-alex.webp", slug: "kit-10-palhetas-de-violao-com-nome", label: "Palhetas com nome" },
  { src: "/reais/dados.webp", slug: "kit-10-dados-de-16-mm-coloridos", label: "Dados coloridos" },
  { src: "/reais/cortadores-estrela.webp", slug: "kit-10-estrelas-arvore-biscoito", label: "Cortadores de estrela" },
  { src: "/reais/horta-buque.webp", slug: "kit-10-placas-de-horta-temperos-de-cozinha", label: "Placas de horta" },
  { src: "/reais/cortador-coroa.webp", slug: "cortador-coroa", label: "Cortador de coroa" },
  { src: "/reais/placa-nina.webp", slug: "placa-nome-do-cachorro-nina", label: "Placa do pet" },
  { src: "/reais/marcador-8-fatias.webp", slug: "marcador-de-fatias-de-bolo-8-fatias", label: "Marcador de fatias" },
  { src: "/reais/ima-tomou-o-remedio.webp", slug: "ima-de-geladeira-tomou-o-remedio", label: "Ímã Tomou o remédio?" },
  { src: "/reais/topo-deus-e-fiel-mao.webp", slug: "topo-bolo-deus-e-fiel", label: "Topo Deus é Fiel" },
  { src: "/reais/placa-home-office.webp", slug: "placa-home-office", label: "Placa Home office", pos: "50% 55%" },
  { src: "/reais/enroladores.webp", slug: "kit-12-enroladores-de-cabo-e-fone", label: "Enroladores de cabo" },
  { src: "/reais/chaveiros-tres.webp", slug: "chaveiro-gastronomia-com-nome", label: "Chaveiros de profissão" },
  { src: "/reais/aro-modelador.webp", slug: "aro-modelador-redondo-8-cm-com-soquete", label: "Aro modelador" },
  { src: "/reais/ima-fe.webp", slug: "ima-de-geladeira-fe-com-cruz", label: "Ímã Fé" },
  { src: "/reais/placa-closet.webp", slug: "placa-decorativa-closet", label: "Placa Closet" },
  { src: "/reais/etiquetas-potes.webp", slug: "kit-8-etiquetas-para-potes-despensa", label: "Etiquetas de potes" },
  { src: "/reais/cortadores-ovais.webp", slug: "kit-3-cortadores-ovais", label: "Cortadores ovais" },
  { src: "/reais/placa-quarto-matheus.webp", slug: "placa-de-porta-quarto-com-nome", label: "Placa de porta", pos: "50% 45%" },
  { src: "/reais/marcadores-carne.webp", slug: "kit-10-marcadores-de-ponto-da-carne", label: "Ponto da carne" },
  { src: "/reais/placa-pet-belinha.webp", slug: "placa-nome-do-cachorro-belinha", label: "Placa da Belinha" },
];
// campeões sem recorte novo: só servem de capa no card de "mais pedidos"
const VALENTINA = { src: "/reais/placa-valentina.webp", slug: "placa-decorativa-com-nome-valentina", label: "Placa com nome Valentina" };
const CAPA: Record<string, string> = {
  "kit-6-prendedores-de-toalha-de-mesa": "/reais/prendedores.webp",
};
const VIDEOS: { slug: string; poster: string; label: string; src?: string }[] = [
  { slug: "ima-de-geladeira-jesus-te-ama", poster: "/reais/ima-jesus-te-ama.webp", label: "Ímã Jesus te ama", src: "/videos/home-ima-jesus-te-ama.mp4" },
  { slug: "aro-modelador-redondo-8-cm-com-soquete", poster: "/reais/aro-modelador.webp", label: "Aro com soquete" },
  { slug: "kit-10-dados-de-16-mm-coloridos", poster: "/reais/dados.webp", label: "Dados de 16 mm", src: "/videos/real-kit-30-dados-de-16-mm-coloridos.mp4" },
  { slug: "chaveiro-de-mochila-com-nome-beatriz", poster: "/reais/chaveiro-beatriz.webp", label: "Chaveiro de mochila" },
];
const NOMES = ["Miguel", "Helena", "Gael", "Alice", "Davi", "Laura", "Beatriz", "Heitor"];
const ESCOLA = ["kit-volta-as-aulas-com-nome-miguel", "regua-15-cm-com-nome-miguel", "chaveiro-de-mochila-com-nome-beatriz", "tag-de-mochila-com-nome-miguel"];
const real = (slug: string) => REAIS.find((r) => r.slug === slug)!;

const CAT_ART: Record<string, { bg: string; photo?: string }> = {
  invencoes: { bg: "#eef0f3", photo: "/produtos/rok-cooler-1.webp" },
  articulados: { bg: "#efeaff" },
  fidget: { bg: "#e6f4fd" },
  chaveiros: { bg: "#fdebf3", photo: "/reais/chaveiros-tres.webp" },
  kits: { bg: "#fff4d6", photo: "/reais/dados.webp" },
  personalizados: { bg: "#ffece6", photo: "/reais/placa-pet-belinha.webp" },
  carnaval: { bg: "#f3e9ff", photo: "/produtos/l22-kit-cortador-e-carimbo-mascara-de-carnaval-1.webp" },
  mulheres: { bg: "#fdebf3", photo: "/produtos/l26-kit-cortador-e-carimbo-tulipa-1.webp" },
  pascoa: { bg: "#fff4d6", photo: "/produtos/l25-kit-cortador-e-carimbo-coelho-pascoa-1.webp" },
  escola: { bg: "#e6f4fd", photo: "/reais/regua-miguel.webp" },
  anonovo: { bg: "#fff4d6", photo: "/produtos/l28-topo-de-bolo-bem-vindo-2027-fogos-1.webp" },
  cozinha: { bg: "#f4efe6", photo: "/reais/aro-modelador.webp" },
  comercio: { bg: "#eef0f3", photo: "/produtos/l28-placa-sorria-voce-esta-sendo-filmado-1.webp" },
  incenso: { bg: "#f4efe6", photo: "/produtos/l27-suporte-incenso-presepio-1.webp" },
  catolico: { bg: "#e6f4fd", photo: "/produtos/l36-nossa-senhora-aparecida-de-mesa-com-base-1.webp" },
  natal: { bg: "#fdecee", photo: "/produtos/l2-kit-6-cortadores-natal-1.webp" },
  confeitaria: { bg: "#fff4d6", photo: "/reais/cortadores-ovais.webp" },
  setup: { bg: "#eef0f3", photo: "/reais/enroladores.webp" },
};
// ordem da vitrine: o que é da época e o que mais sai vem primeiro; categoria fora da lista vai pro fim
const CAT_ORDEM = ["escola", "personalizados", "confeitaria", "chaveiros", "cozinha", "catolico", "setup", "kits", "comercio", "carnaval", "mulheres", "pascoa"];
const ordemCat = (id: string) => (CAT_ORDEM.indexOf(id) + 1 || 99);

export default function Home() {
  // mais vendidos de verdade (ML), com a foto real na frente quando existe
  const best = ["topo-bolo-deus-e-fiel", "placa-sorria-voce-esta-sendo-filmado", "kit-6-prendedores-de-toalha-de-mesa", "kit-10-placas-de-horta-temperos-de-cozinha", "placa-de-porta-quarto-com-nome", "kit-10-palhetas-de-violao-com-nome", "kit-10-estrelas-arvore-biscoito", "chaveiro-gastronomia-com-nome"]
    .map((slug) => PRODUCTS.find((p) => p.slug === slug))
    .filter((p): p is (typeof PRODUCTS)[number] => !!p);
  const fotoReal = (slug: string) => REAIS.find((r) => r.slug === slug)?.src ?? CAPA[slug] ?? photosOf(slug).find((f) => f.includes("/real-"));
  const escola = ESCOLA.map((slug) => PRODUCTS.find((p) => p.slug === slug)).filter((p): p is (typeof PRODUCTS)[number] => !!p);
  const videos = APRESENTADOS.flatMap((v) => {
    const p = PRODUCTS.find((x) => x.slug === v.slug);
    return p ? [{ ...v, ...apresentaOf(v.slug)!, p }] : [];
  }).slice(0, 3);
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
              Placas, réguas, chaveiros e topos de bolo com nome, impressos em 3D sob encomenda.<span className="hidden sm:inline"> As fotos são de peças que saíram da nossa impressora.</span>
            </p>
            <NameSearch />
            <div className="flex flex-wrap gap-x-6 mt-3">
              <Link href="/produtos?c=personalizados" className="inline-flex items-center gap-1.5 h-11 font-semibold text-brand hover:text-brand-dark">
                Ver personalizados <IconArrow size={16} />
              </Link>
              <Link href="/produtos" className="inline-flex items-center gap-1.5 h-11 font-semibold hover:text-brand">
                Ver a loja toda <IconArrow size={16} />
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {[VALENTINA, real("chaveiro-de-mochila-com-nome-beatriz"), real("ima-de-geladeira-jesus-te-ama"), real("kit-10-palhetas-de-violao-com-nome")].map((r, i) => (
              <Link key={r.src} href={`/produto/${r.slug}`} className={`group relative overflow-hidden rounded-2xl sm:rounded-[1.75rem] bg-line ${i === 0 ? "col-span-3 aspect-[1.9]" : "aspect-square"}`}>
                <Image src={r.src} alt={`${r.label}, foto real`} fill priority={i === 0} sizes={i === 0 ? "(max-width: 1024px) 100vw, 50vw" : "(max-width: 1024px) 33vw, 17vw"} className="object-cover group-hover:scale-[1.04] transition duration-500" />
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

      {/* VOLTA ÀS AULAS (época: até fevereiro) */}
      <section className="mt-16 sm:mt-20 bg-[#e6f4fd] py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid lg:grid-cols-[1fr_1.1fr] gap-6 lg:gap-12 items-center">
            <div>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.05]">Volta às aulas com o nome em tudo.</h2>
              <p className="text-ink/70 mt-3 max-w-lg leading-relaxed">Régua, chaveiro e tag de mochila com o nome em relevo. Não é adesivo: não descola e não apaga.</p>
              <ul className="flex flex-wrap gap-2 mt-5" aria-label="Buscar por nome">
                {NOMES.map((n) => (
                  <li key={n}>
                    <Link href={`/produtos?q=${n.toLowerCase()}`} className="inline-flex items-center rounded-full bg-white px-4 h-11 font-semibold hover:bg-ink hover:text-white transition">{n}</Link>
                  </li>
                ))}
              </ul>
              <Link href={urlCategoria("escola")} className="mt-4 inline-flex items-center gap-1.5 h-11 font-semibold text-brand-dark hover:text-ink">
                Ver tudo de volta às aulas <IconArrow size={16} />
              </Link>
            </div>
            <Link href="/produto/regua-15-cm-com-nome-beatriz" className="group relative aspect-[2.68] overflow-hidden rounded-2xl sm:rounded-[1.75rem]">
              <Image src="/reais/regua-beatriz.webp" alt="Régua de 15 cm e chaveiro de mochila com o nome Beatriz, foto real" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover group-hover:scale-[1.04] transition duration-500" />
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-8">
            {escola.map((p, i) => (
              <ProductCard key={p.slug} p={p} i={i} foto={fotoReal(p.slug)} />
            ))}
          </div>
        </div>
      </section>

      {/* MAIS VENDIDOS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 mt-20">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Os mais pedidos</h2>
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

      {/* FOTOS REAIS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 mt-20">
        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Fotos reais, sem filtro</h2>
        <p className="text-muted mt-2 max-w-2xl">Peças que saíram da nossa impressora, filmadas e fotografadas no celular. É isso que chega na sua casa.</p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mt-6">
          {VIDEOS.map((v) => (
            <RealVideo key={v.slug} src={v.src ?? `/videos/real-${v.slug}.mp4`} poster={v.poster} href={`/produto/${v.slug}`} label={v.label} />
          ))}
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3 mt-2 sm:mt-3">
          {REAIS.map((r) => (
            <Link key={r.src} href={`/produto/${r.slug}`} className="group">
              <span className="relative block aspect-square overflow-hidden rounded-xl sm:rounded-2xl bg-line">
                <Image src={r.src} alt={`${r.label}, foto real`} fill sizes="(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 16vw" className="object-cover group-hover:scale-[1.04] transition duration-500" style={{ objectPosition: r.pos ?? "50% 50%" }} />
              </span>
              <span className="block text-xs sm:text-sm font-medium leading-tight mt-1.5 mb-2 group-hover:text-brand">{r.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* CATEGORIAS */}
      <section className="mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Explore por categoria</h2>
        </div>
        <div className="mx-auto max-w-7xl mt-6 flex lg:grid lg:grid-cols-6 gap-3 overflow-x-auto no-scrollbar snap-x px-4 sm:px-6 scroll-px-4 sm:scroll-px-6">
          {CATEGORIES.filter((c) => PRODUCTS.some((p) => p.category === c.id)).sort((a, b) => ordemCat(a.id) - ordemCat(b.id)).map((c) => {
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

      {/* PERSONALIZADOS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 mt-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink text-white">
          <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-brand/40 blur-3xl" />
          <div className="absolute -left-10 bottom-0 w-60 h-60 rounded-full bg-coral/25 blur-3xl" />
          <div className="relative grid md:grid-cols-2 gap-6 items-center p-7 sm:p-12">
            <div>
              <span className="inline-block rounded-full bg-lime text-ink text-xs font-bold px-3 py-1.5">Personalizado</span>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight mt-4 leading-[1.05]">Com o nome de quem você ama.</h2>
              <p className="text-white/70 mt-4 max-w-md">Placa de porta, placa do pet, chaveiro, palheta e topo de bolo com o nome que você quiser, nas cores que combinarem.</p>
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
              {[real("placa-nome-do-cachorro-nina"), real("chaveiro-gastronomia-com-nome"), real("kit-10-palhetas-de-violao-com-nome"), real("placa-decorativa-closet")].map((r) => (
                <Link key={r.src} href={`/produto/${r.slug}`} className="relative aspect-square overflow-hidden rounded-2xl">
                  <Image src={r.src} alt={`${r.label} (foto real)`} fill sizes="(max-width: 768px) 45vw, 22vw" className="object-cover" style={{ objectPosition: r.pos ?? "50% 50%" }} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* VÍDEOS COM APRESENTADOR (os 3 mais novos; todos em /videos) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 mt-20">
        <div className="grid lg:grid-cols-[1fr_2fr] gap-6 lg:gap-10 items-start">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Veja em vídeo</h2>
            <p className="text-muted mt-2 max-w-md">Como usar, o tamanho e os detalhes de cada peça em menos de 20 segundos.</p>
            <Link href="/videos" className="mt-3 inline-flex items-center gap-1.5 h-11 font-semibold text-brand hover:text-brand-dark">
              Ver todos os vídeos <IconArrow size={16} />
            </Link>
            <p className="text-xs text-muted mt-1">As apresentadoras são criadas com IA.</p>
          </div>
          <div className="flex sm:grid sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x -mx-4 px-4 scroll-px-4 sm:mx-0 sm:px-0">
            {videos.map((v) => (
              <div key={v.slug} className="grid shrink-0 w-[74%] sm:w-auto snap-start">
                <VideoApresentado src={v.src} poster={v.poster} href={`/produto/${v.slug}`} titulo={v.titulo} resumo={v.resumo} produto={v.p.name} preco={v.p.price} />
              </div>
            ))}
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

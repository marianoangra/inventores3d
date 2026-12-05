import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { PRODUCTS, CATEGORIES } from "@/lib/products";
import ProductCard from "@/components/ProductCard";
import { STORE } from "@/lib/config";
import { CATEGORIA_SEO, categoriaPorSlug, urlCategoria } from "@/lib/seo-categorias";

export function generateStaticParams() {
  return CATEGORIES.filter((c) => PRODUCTS.some((p) => p.category === c.id)).map((c) => ({ slug: CATEGORIA_SEO[c.id].slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const hit = categoriaPorSlug(slug);
  if (!hit) return {};
  const [, s] = hit;
  return {
    title: s.title,
    description: s.description,
    alternates: { canonical: `/categoria/${s.slug}` },
    openGraph: { type: "website", locale: "pt_BR", siteName: STORE.name, url: `${STORE.url}/categoria/${s.slug}`, title: s.title, description: s.description },
  };
}

export default async function CategoriaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hit = categoriaPorSlug(slug);
  if (!hit) notFound();
  const [id, s] = hit;
  const cat = CATEGORIES.find((c) => c.id === id)!;
  const itens = PRODUCTS.filter((p) => p.category === id);
  if (!itens.length) notFound();
  // 48 cards com foto (mais vendidos primeiro); o resto vira lista de links: página leve e tudo indexável
  const ordem = [...itens].sort((a, b) => Number(Boolean(b.bestseller)) - Number(Boolean(a.bestseller)));
  const destaque = ordem.slice(0, 48), resto = ordem.slice(48);
  const url = `${STORE.url}/categoria/${s.slug}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: STORE.url },
        { "@type": "ListItem", position: 2, name: cat.label, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: s.title,
      description: s.description,
      url,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: itens.length,
        itemListElement: itens.slice(0, 100).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${STORE.url}/produto/${p.slug}`, name: p.name })),
      },
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-8 sm:pt-12 pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="text-sm text-muted" aria-label="Você está em">
        <Link href="/" className="hover:text-ink">Início</Link> / <span>{cat.label}</span>
      </nav>
      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight mt-1">{s.h1}</h1>
      <p className="text-muted mt-2 max-w-2xl">
        {s.intro} {itens.length} modelos, impressos sob encomenda na nossa oficina, na cor que você escolher.
      </p>

      <div className="mt-8 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
        {destaque.map((p, i) => (
          <ProductCard key={p.slug} p={p} i={i} />
        ))}
      </div>

      {resto.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold">Mais {resto.length} modelos de {cat.label}</h2>
          <ul className="mt-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            {resto.map((p) => (
              <li key={p.slug}>
                <Link href={`/produto/${p.slug}`} className="hover:underline">{p.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-16">
        <h2 className="font-display text-2xl font-bold">Outras categorias</h2>
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {CATEGORIES.filter((c) => c.id !== id && PRODUCTS.some((p) => p.category === c.id)).map((c) => (
            <li key={c.id}>
              <Link href={urlCategoria(c.id)} className="inline-block rounded-full border border-line px-3 py-1.5 hover:border-ink">{c.label}</Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

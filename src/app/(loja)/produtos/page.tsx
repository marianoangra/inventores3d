import type { Metadata } from "next";
import { urlCategoria } from "@/lib/seo-categorias";
import Link from "next/link";
import { Suspense } from "react";
import { PRODUCTS, CATEGORIES } from "@/lib/products";
import Catalog from "./Catalog";

export const metadata: Metadata = {
  title: "Presentes e peças impressas em 3D: mais de 2.000 modelos",
  description: "Placas com nome, topos de bolo, cortadores, chaveiros, artigos católicos, brinquedos articulados e kits de festa impressos em 3D sob encomenda.",
  alternates: { canonical: "/produtos" },
};

/* O Catalog é client (useSearchParams), então o HTML do servidor só tinha o fallback vazio:
   sem H1 e sem nenhum link de produto para o Google. Este fallback lista tudo por categoria
   e é trocado pelo catálogo interativo assim que a página carrega. */
function CatalogoEstatico() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-8 sm:pt-12">
      <p className="text-sm text-muted">Loja / Todos</p>
      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight mt-1">Toda a coleção</h1>
      <p className="text-muted mt-2">Tudo impresso sob encomenda, na cor que você escolher.</p>
      {CATEGORIES.filter((c) => PRODUCTS.some((p) => p.category === c.id)).map((c) => {
        const itens = PRODUCTS.filter((p) => p.category === c.id);
        if (!itens.length) return null;
        return (
          <section key={c.id} className="mt-8">
            <h2 className="font-display text-2xl font-bold"><Link href={urlCategoria(c.id)} className="hover:underline">{c.label}</Link></h2>
            <ul className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              {itens.map((p) => (
                <li key={p.slug}>
                  <Link href={`/produto/${p.slug}`} className="hover:underline">{p.name}</Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export default function Produtos() {
  return (
    <Suspense fallback={<CatalogoEstatico />}>
      <Catalog />
    </Suspense>
  );
}

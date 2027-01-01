import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/lib/products";
import { STORE } from "@/lib/config";
import { CATEGORIES } from "@/lib/products";
import { urlCategoria } from "@/lib/seo-categorias";

// lastModified = data do build (deploy). Sem data por produto no catálogo; o Google usa como pista de que algo mudou.
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: STORE.url, lastModified, priority: 1 },
    { url: `${STORE.url}/produtos`, lastModified, priority: 0.9 },
    ...CATEGORIES.filter((c) => PRODUCTS.some((p) => p.category === c.id)).map((c) => ({ url: `${STORE.url}${urlCategoria(c.id)}`, lastModified, priority: 0.85 })),
    ...PRODUCTS.map((p) => ({ url: `${STORE.url}/produto/${p.slug}`, lastModified, priority: 0.8 })),
    { url: `${STORE.url}/videos`, lastModified, priority: 0.6 },
    { url: `${STORE.url}/sobre`, lastModified, priority: 0.3 },
    ...(process.env.NEXT_PUBLIC_LAB_PUBLICO === "1" ? [{ url: `${STORE.url}/lab/entrar`, priority: 0.6 }] : []),
  ];
}

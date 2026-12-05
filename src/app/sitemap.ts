import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/lib/products";
import { STORE } from "@/lib/config";
import { CATEGORIES } from "@/lib/products";
import { urlCategoria } from "@/lib/seo-categorias";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: STORE.url, priority: 1 },
    { url: `${STORE.url}/produtos`, priority: 0.9 },
    ...CATEGORIES.filter((c) => PRODUCTS.some((p) => p.category === c.id)).map((c) => ({ url: `${STORE.url}${urlCategoria(c.id)}`, priority: 0.85 })),
    ...PRODUCTS.map((p) => ({ url: `${STORE.url}/produto/${p.slug}`, priority: 0.8 })),
    { url: `${STORE.url}/sobre`, priority: 0.3 },
    ...(process.env.NEXT_PUBLIC_LAB_PUBLICO === "1" ? [{ url: `${STORE.url}/lab/entrar`, priority: 0.6 }] : []),
  ];
}

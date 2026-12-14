import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import index from "@/data/stl-index.json";
import mlListings from "@/data/ml-listings.json";
import { ALL_PRODUCTS as PRODUCTS } from "@/lib/products";

const getProduct = (slug: string) => PRODUCTS.find((p) => p.slug === slug);
import { STORE } from "@/lib/config";
import { listingRef, matchProduct } from "./fila";

// Arquivos de impressão de cada produto, guardados no Blob PRIVADO (stl/<lote>/<nome>.stl).
// O link é assinado e vence: serve pro Bambu Studio baixar sem login, mas só quem viu a fila (o dono) recebe.

const INDEX = index as Record<string, { p: string; kb: number }[]>;
const ML = mlListings as Record<string, string>; // "MLB-123…" → slug (ml/lote*/publicados.txt)
const TTL_S = 60 * 60; // 1 h: dá pra deixar a fila aberta e clicar depois
const key = () => process.env.BLOB_READ_WRITE_TOKEN ?? "";

export const isStlPath = (p: string) => /^lote\d+\/[\w.-]+\.stl$/.test(p);
const sign = (exp: number, p: string) => createHmac("sha256", key()).update(`${exp}:${p}`).digest("base64url").slice(0, 32);

export function verifyStl(exp: string, sig: string, p: string): boolean {
  const e = Number(exp);
  if (!key() || !isStlPath(p) || !Number.isInteger(e) || e < Date.now() / 1000) return false;
  const a = Buffer.from(sign(e, p));
  const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type StlFile = { name: string; kb: number; url: string; bambu: string };
/** exact = achado pelo nº do anúncio (MLB); false = deduzido pelo nome (CONFERIR antes de imprimir). */
export type StlInfo = { slug: string; product: string; exact: boolean; files: StlFile[] };

/**
 * STLs da ordem com links assinados (Bambu Studio + download).
 * 1º pelo anúncio (MLB nas observações) → produto EXATO. Só sem anúncio cai no nome, e aí vem marcado pra conferir.
 * Nunca usa cor/desenho das observações pra escolher o produto (atributo herdado do ML já enganou: "Deus te Abençoe").
 */
export function stlFor(description: string, notes: string | null): StlInfo | null {
  if (!key()) return null;
  // Arquivo feito para UMA venda (ex.: placa com o nome do cliente): "arquivo: <chave do índice>" nas observações vale acima de tudo.
  const own = notes?.match(/arquivo:\s*([\w-]+)/i)?.[1];
  if (own && INDEX[own]?.length) return signed({ slug: own, name: getProduct(own)?.name ?? own }, true, INDEX[own]);
  const mlb = notes ? listingRef(notes) : null;
  const exactSlug = mlb ? ML[mlb] : undefined;
  const product = exactSlug ? { slug: exactSlug, name: getProduct(exactSlug)?.name ?? exactSlug } : matchProduct(description, PRODUCTS);
  const list = product ? INDEX[product.slug] : undefined;
  if (!product || !list?.length) return null;
  return signed(product, Boolean(exactSlug), list);
}

function signed(product: { slug: string; name: string }, exact: boolean, list: { p: string; kb: number }[]): StlInfo {
  const exp = Math.floor(Date.now() / 1000) + TTL_S;
  return {
    slug: product.slug,
    product: product.name,
    exact,
    files: list.map(({ p, kb }) => {
      const url = `${STORE.url}/api/stl/${exp}/${sign(exp, p)}/${p}`;
      // o Bambu Studio só abre 3MF por link: a rota converte o STL na hora
      const as3mf = url.replace(/\.stl$/, ".3mf");
      return { name: p.split("/")[1], kb, url, bambu: `bambustudio://open?file=${encodeURIComponent(as3mf)}` };
    }),
  };
}

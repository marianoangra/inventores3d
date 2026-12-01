import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import index from "@/data/stl-index.json";
import { PRODUCTS } from "@/lib/products";
import { STORE } from "@/lib/config";
import { matchProduct } from "./fila";

// Arquivos de impressão de cada produto, guardados no Blob PRIVADO (stl/<lote>/<nome>.stl).
// O link é assinado e vence: serve pro Bambu Studio baixar sem login, mas só quem viu a fila (o dono) recebe.

const INDEX = index as Record<string, { p: string; kb: number }[]>;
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
export type StlInfo = { slug: string; product: string; files: StlFile[] };

/** STLs da ordem: acha o produto pela descrição e devolve links assinados (Bambu Studio + download). */
export function stlFor(description: string): StlInfo | null {
  if (!key()) return null;
  const product = matchProduct(description, PRODUCTS);
  const list = product ? INDEX[product.slug] : undefined;
  if (!product || !list?.length) return null;
  const exp = Math.floor(Date.now() / 1000) + TTL_S;
  return {
    slug: product.slug,
    product: product.name,
    files: list.map(({ p, kb }) => {
      const url = `${STORE.url}/api/stl/${exp}/${sign(exp, p)}/${p}`;
      // o Bambu Studio só abre 3MF por link: a rota converte o STL na hora
      const as3mf = url.replace(/\.stl$/, ".3mf");
      return { name: p.split("/")[1], kb, url, bambu: `bambustudio://open?file=${encodeURIComponent(as3mf)}` };
    }),
  };
}

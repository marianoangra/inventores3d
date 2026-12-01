import { get } from "@vercel/blob";
import { verifyStl } from "@/lib/admin/stl";

// Entrega o STL do Blob privado para quem tem o link assinado da fila (o Bambu Studio baixa por aqui, sem login).
export async function GET(_: Request, ctx: { params: Promise<{ exp: string; sig: string; path: string[] }> }) {
  const { exp, sig, path } = await ctx.params;
  const p = path.join("/");
  if (!verifyStl(exp, sig, p)) return new Response("Link vencido. Abra de novo pela fila de impressão.", { status: 403 });
  const r = await get(`stl/${p}`, { access: "private" });
  if (!r || r.statusCode !== 200) return new Response("Arquivo não encontrado.", { status: 404 });
  return new Response(r.stream, {
    headers: {
      "content-type": "application/octet-stream",
      "content-length": String(r.blob.size),
      "content-disposition": `attachment; filename="${path[path.length - 1]}"`,
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
    },
  });
}

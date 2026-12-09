import { get } from "@vercel/blob";
import { verifyStl } from "@/lib/admin/stl";
import { stlTo3mf } from "@/lib/admin/threemf";

// Entrega o arquivo do Blob privado para quem tem o link assinado da fila (o Bambu Studio baixa por aqui, sem login).
// Pedido em .3mf: converte o STL na hora (o Bambu Studio só abre 3MF quando recebe um link).
export async function GET(_: Request, ctx: { params: Promise<{ exp: string; sig: string; path: string[] }> }) {
  const { exp, sig, path } = await ctx.params;
  const asked = path.join("/");
  const want3mf = asked.endsWith(".3mf");
  const p = want3mf ? asked.replace(/\.3mf$/, ".stl") : asked;
  if (!verifyStl(exp, sig, p)) return new Response("Link vencido. Abra de novo pela fila de impressão.", { status: 403 });
  const filename = asked.split("/").pop();
  // projeto pronto (perfil X2D, suporte, brim, ironing), feito no Bambu Studio e subido em stl/<lote>/<nome>.3mf
  if (want3mf) {
    const project = await get(`stl/${asked}`, { access: "private" }).catch(() => null);
    if (project && project.statusCode === 200)
      return new Response(project.stream, { headers: { "content-type": "model/3mf", "content-length": String(project.blob.size), "content-disposition": `attachment; filename="${filename}"`, "cache-control": "private, no-store", "x-robots-tag": "noindex" } });
  }
  const r = await get(`stl/${p}`, { access: "private" });
  if (!r || r.statusCode !== 200) return new Response("Arquivo não encontrado.", { status: 404 });
  const headers = { "content-type": want3mf ? "model/3mf" : "application/octet-stream", "content-disposition": `attachment; filename="${filename}"`, "cache-control": "private, no-store", "x-robots-tag": "noindex" };
  // lê o arquivo inteiro antes de responder: repassar o stream do Blob levava 47 s–4 min por STL de 500 KB (09/12/2026)
  const stl = new Uint8Array(await new Response(r.stream).arrayBuffer());
  if (!want3mf) return new Response(Buffer.from(stl), { headers: { ...headers, "content-length": String(stl.length) } });
  const body = stlTo3mf(stl, filename!.replace(/\.3mf$/, ""));
  return new Response(Buffer.from(body), { headers: { ...headers, "content-length": String(body.length) } });
}

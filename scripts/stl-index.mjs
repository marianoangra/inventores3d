// Gera src/data/stl-index.json: produto (slug) → STLs imprimíveis, a partir de ml/lote*/cenas.json (só no PC do dono).
// Se existir ml/print/<lote>/<nome>.stl (versão orientada pra imprimir), ela vale no lugar do STL do render.
// Objetos de cena que não se imprimem (biscoito, celular, vidro, chama…) ficam de fora.
// Uso: node scripts/stl-index.mjs
import fs from "node:fs";
import path from "node:path";

const ML = "ml";
const PROP_COLORS = new Set(["biscoito", "cabo", "madeira"]);
// adereços de foto e poses de render (escova/cerdas do porta-escova, tela do celular, *_demo, *_pose dos articulados, aba aberta do chaveiro)
const PROP_NAMES = new Set(["argola", "chave", "escova", "cerdas", "tela"]);
const PROP_RE = /_(demo|pose|aberta)$/;
const isProp = (o) => PROP_COLORS.has(o.cor) || String(o.cor).startsWith("x-") || o.stl.startsWith("x-") || PROP_NAMES.has(o.stl) || PROP_RE.test(o.stl);

const index = {};
let files = 0;
let bytes = 0;
for (const lote of fs.readdirSync(ML).filter((d) => /^lote\d+$/.test(d)).sort((a, b) => +a.slice(4) - +b.slice(4))) {
  const cenasFile = path.join(ML, lote, "cenas.json");
  if (!fs.existsSync(cenasFile)) continue;
  const json = JSON.parse(fs.readFileSync(cenasFile, "utf8"));
  for (const [slug, scenes] of Object.entries(json.cenas ?? json)) {
    const names = new Set();
    // ml/print/<lote>/<slug>.stl = o produto INTEIRO já montado pra imprimir (ex.: kit de plaquinhas em 2 mesas e 2 cores):
    // vale sozinho no lugar das peças soltas do render; o projeto pronto vai no Blob como stl/<lote>/<slug>.3mf
    // ml/print/<lote>/<slug>.partes.json = o produto em várias mesas (ex.: kit de estrelas, 1 arquivo por cor): ["estrelas-verdes", …]
    const partes = path.join(ML, "print", lote, `${slug}.partes.json`);
    if (fs.existsSync(partes)) for (const n of JSON.parse(fs.readFileSync(partes, "utf8"))) names.add(n);
    else if (fs.existsSync(path.join(ML, "print", lote, `${slug}.stl`))) names.add(slug);
    else for (const s of Array.isArray(scenes) ? scenes : []) for (const o of s.objs ?? []) if (!isProp(o)) names.add(o.stl);
    const list = [];
    for (const n of names) {
      // ml/print/<lote>/<nome>.stl = versão de impressão (ex.: carimbo virado com base reta); senão o STL do render
      const fix = path.join(ML, "print", lote, `${n}.stl`);
      const f = fs.existsSync(fix) ? fix : path.join(ML, lote, "stl", `${n}.stl`);
      if (!fs.existsSync(f)) continue;
      const size = fs.statSync(f).size;
      list.push({ p: `${lote}/${n}.stl`, kb: Math.ceil(size / 1024) });
      files++;
      bytes += size;
    }
    if (list.length) index[slug] = list;
  }
}
fs.mkdirSync("src/data", { recursive: true });
fs.writeFileSync("src/data/stl-index.json", JSON.stringify(index));
console.log(`${Object.keys(index).length} produtos, ${files} STLs, ${(bytes / 1e6).toFixed(0)} MB`);

// Sobe pro Blob PRIVADO os STLs listados em src/data/stl-index.json (pula os que já estão lá com o mesmo tamanho).
// Uso: node --env-file=.env.local scripts/stl-upload.mjs   (precisa de BLOB_READ_WRITE_TOKEN)
import fs from "node:fs";
import path from "node:path";
import { list, put } from "@vercel/blob";

const index = JSON.parse(fs.readFileSync("src/data/stl-index.json", "utf8"));
const wanted = [...new Set(Object.values(index).flat().map((x) => x.p))];

const have = new Map();
let cursor;
do {
  const r = await list({ prefix: "stl/", cursor, limit: 1000 });
  for (const b of r.blobs) have.set(b.pathname, b.size);
  cursor = r.hasMore ? r.cursor : undefined;
} while (cursor);

// versão de impressão (ml/print) tem prioridade sobre o STL do render
const source = (p) => (fs.existsSync(path.join("ml", "print", p)) ? path.join("ml", "print", p) : path.join("ml", p.replace("/", "/stl/")));
const todo = wanted.filter((p) => have.get(`stl/${p}`) !== fs.statSync(source(p)).size);
console.log(`${wanted.length} no índice, ${todo.length} para subir`);

let done = 0;
let failed = 0;
const worker = async () => {
  for (let p; (p = todo.shift()); ) {
    const file = source(p);
    for (let attempt = 1; ; attempt++) {
      try {
        await put(`stl/${p}`, fs.readFileSync(file), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "model/stl" });
        break;
      } catch (e) {
        if (attempt >= 3) {
          failed++;
          console.error(`falhou ${p}: ${e.message}`);
          break;
        }
        await new Promise((r) => setTimeout(r, 2000 * attempt));
      }
    }
    if (++done % 100 === 0) console.log(`${done} enviados…`);
  }
};
await Promise.all(Array.from({ length: 8 }, worker));
console.log(`pronto: ${done - failed} ok, ${failed} falharam`);

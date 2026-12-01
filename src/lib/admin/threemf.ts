import { zipSync, strToU8 } from "fflate";

// STL (binário ou texto) → 3MF. O Bambu Studio só abre 3MF quando recebe um link (bambustudio://open?file=…).

type Mesh = { vertices: number[]; triangles: number[] };

function isBinaryStl(buf: Uint8Array): boolean {
  if (buf.length < 84) return false;
  const n = new DataView(buf.buffer, buf.byteOffset, buf.byteLength).getUint32(80, true);
  return 84 + n * 50 === buf.length;
}

/** Lê o STL e junta vértices repetidos (o 3MF fica bem menor). */
export function parseStl(buf: Uint8Array): Mesh {
  const vertices: number[] = [];
  const triangles: number[] = [];
  const seen = new Map<string, number>();
  const vert = (x: number, y: number, z: number) => {
    const k = `${x},${y},${z}`;
    let i = seen.get(k);
    if (i === undefined) {
      i = vertices.length / 3;
      seen.set(k, i);
      vertices.push(x, y, z);
    }
    return i;
  };
  const tri = (a: number, b: number, c: number) => {
    if (a !== b && b !== c && a !== c) triangles.push(a, b, c);
  };

  if (isBinaryStl(buf)) {
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const n = dv.getUint32(80, true);
    for (let t = 0; t < n; t++) {
      const o = 84 + t * 50 + 12; // pula a normal
      const v = [0, 1, 2].map((k) => vert(dv.getFloat32(o + k * 12, true), dv.getFloat32(o + k * 12 + 4, true), dv.getFloat32(o + k * 12 + 8, true)));
      tri(v[0], v[1], v[2]);
    }
  } else {
    const text = new TextDecoder().decode(buf);
    const re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g;
    const ids: number[] = [];
    for (let m; (m = re.exec(text)); ) {
      ids.push(vert(Number(m[1]), Number(m[2]), Number(m[3])));
      if (ids.length === 3) {
        tri(ids[0], ids[1], ids[2]);
        ids.length = 0;
      }
    }
  }
  if (!triangles.length) throw new Error("STL vazio ou inválido");
  return { vertices, triangles };
}

const num = (n: number) => String(Math.round(n * 1e5) / 1e5);

export function stlTo3mf(stl: Uint8Array, name: string): Uint8Array {
  const { vertices: v, triangles: t } = parseStl(stl);
  const vs: string[] = [];
  for (let i = 0; i < v.length; i += 3) vs.push(`<vertex x="${num(v[i])}" y="${num(v[i + 1])}" z="${num(v[i + 2])}"/>`);
  const ts: string[] = [];
  for (let i = 0; i < t.length; i += 3) ts.push(`<triangle v1="${t[i]}" v2="${t[i + 1]}" v3="${t[i + 2]}"/>`);
  const safe = name.replace(/[<>&"]/g, "");
  const model =
    `<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">` +
    `<metadata name="Title">${safe}</metadata><resources><object id="1" name="${safe}" type="model"><mesh><vertices>${vs.join("")}</vertices><triangles>${ts.join("")}</triangles></mesh></object></resources>` +
    `<build><item objectid="1"/></build></model>`;
  return zipSync(
    {
      "[Content_Types].xml": strToU8(
        `<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`,
      ),
      "_rels/.rels": strToU8(
        `<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`,
      ),
      "3D/3dmodel.model": strToU8(model),
    },
    { level: 6 },
  );
}

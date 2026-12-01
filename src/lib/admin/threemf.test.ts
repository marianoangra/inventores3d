import { describe, expect, it } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import { parseStl, stlTo3mf } from "./threemf";

// tetraedro: 4 triângulos, 4 vértices distintos
const P = [
  [0, 0, 0],
  [10, 0, 0],
  [0, 10, 0],
  [0, 0, 10],
];
const F = [
  [0, 2, 1],
  [0, 1, 3],
  [0, 3, 2],
  [1, 2, 3],
];

function binary(): Uint8Array {
  const buf = new ArrayBuffer(84 + F.length * 50);
  const dv = new DataView(buf);
  dv.setUint32(80, F.length, true);
  F.forEach((f, t) => f.forEach((vi, k) => P[vi].forEach((c, a) => dv.setFloat32(84 + t * 50 + 12 + k * 12 + a * 4, c, true))));
  return new Uint8Array(buf);
}
const ascii = () => new TextEncoder().encode(`solid t\n${F.map((f) => `facet normal 0 0 0\nouter loop\n${f.map((vi) => `vertex ${P[vi].join(" ")}`).join("\n")}\nendloop\nendfacet`).join("\n")}\nendsolid t\n`);

describe("STL → 3MF", () => {
  it("lê STL binário e junta vértices", () => {
    const m = parseStl(binary());
    expect(m.vertices.length / 3).toBe(4);
    expect(m.triangles.length / 3).toBe(4);
  });
  it("lê STL texto", () => {
    const m = parseStl(ascii());
    expect(m.vertices.length / 3).toBe(4);
    // mesma geometria e mesmo sentido (normal pra fora) do arquivo original
    const coords = m.triangles.map((i) => m.vertices.slice(i * 3, i * 3 + 3));
    expect(coords).toEqual(F.flat().map((vi) => P[vi]));
  });
  it("gera pacote 3MF válido", () => {
    const z = unzipSync(stlTo3mf(binary(), "teste"));
    expect(Object.keys(z).sort()).toEqual(["3D/3dmodel.model", "[Content_Types].xml", "_rels/.rels"]);
    const model = strFromU8(z["3D/3dmodel.model"]);
    expect(model.match(/<vertex /g)?.length).toBe(4);
    expect(model.match(/<triangle /g)?.length).toBe(4);
    expect(model).toContain('unit="millimeter"');
  });
  it("recusa arquivo vazio", () => {
    expect(() => parseStl(new Uint8Array(10))).toThrow();
  });
});

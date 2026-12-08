import { describe, expect, it } from "vitest";
import { buildGoogleFeed, feedItem, feedPrice, SHIP_REGIONS } from "./feed-google";
import { PRODUCTS, type Product } from "./products";
import { photosOf } from "./photos";

const base: Product = { slug: "teste", name: "Peça <teste> & cia", category: "setup", art: "box", price: 39.9, short: "Curta.", description: "Longa.", specs: ["10 cm"], colors: ["preto"] };

describe("feed do Google Merchant", () => {
  it("monta o item com preço, link, fotos e frete por região", () => {
    const x = feedItem(base, ["/produtos/a-1.webp", "/produtos/a-2.webp"])!;
    expect(x).toContain("<g:id>teste</g:id>");
    expect(x).toContain("<title>Peça &lt;teste&gt; &amp; cia</title>");
    expect(x).toContain("<g:price>39.90 BRL</g:price>");
    expect(x).toContain("<link>https://inventores3d.com.br/produto/teste</link>");
    expect(x).toContain("<g:image_link>https://inventores3d.com.br/produtos/a-1.webp</g:image_link>");
    expect(x).toContain("<g:additional_image_link>https://inventores3d.com.br/produtos/a-2.webp</g:additional_image_link>");
    expect(x).toContain("<g:identifier_exists>no</g:identifier_exists>");
    expect(x.match(/<g:shipping>/g)).toHaveLength(SHIP_REGIONS.reduce((n, r) => n + r.ranges.length, 0));
    expect(x).toContain("<g:postal_code>01000-39999</g:postal_code><g:service>Sudeste</g:service><g:price>14.90 BRL</g:price>");
  });

  it("frete grátis a partir de R$ 99, como no checkout", () => {
    const x = feedItem({ ...base, price: 99 }, ["/a.webp"])!;
    expect(x).not.toMatch(/<g:shipping>.*<g:price>(?!0\.00)/);
    expect(x.match(/<g:price>0\.00 BRL<\/g:price>/g)?.length).toBe(x.match(/<g:shipping>/g)?.length);
  });

  it("preço da primeira cor, que é a que a página abre", () => {
    expect(feedPrice({ ...base, colors: ["arcoiris", "preto"] })).toBe(49.9);
    expect(feedPrice({ ...base, colors: ["preto", "arcoiris"] })).toBe(39.9);
  });

  it("fica de fora: sob encomenda, sem foto e excluídos", () => {
    expect(feedItem({ ...base, quoteOnly: true }, ["/a.webp"])).toBeNull();
    expect(feedItem(base, [])).toBeNull();
    expect(feedItem({ ...base, slug: "boneco-rei-do-rock" }, ["/a.webp"])).toBeNull();
  });

  it("catálogo inteiro: ids únicos e faixas de CEP sem buraco nem sobreposição", () => {
    const xml = buildGoogleFeed(PRODUCTS, photosOf);
    const ids = [...xml.matchAll(/<g:id>([^<]+)<\/g:id>/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(1000);
    expect(new Set(ids).size).toBe(ids.length);
    const ranges = SHIP_REGIONS.flatMap((r) => r.ranges.map((s) => s.split("-").map(Number) as [number, number])).sort((a, b) => a[0] - b[0]);
    expect(ranges[0][0]).toBe(1000);
    expect(ranges.at(-1)![1]).toBe(99999);
    for (let i = 1; i < ranges.length; i++) expect(ranges[i][0]).toBe(ranges[i - 1][1] + 1);
  });
});

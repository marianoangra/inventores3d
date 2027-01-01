import Link from "next/link";
import type { Metadata } from "next";
import { getProduct } from "@/lib/products";
import { photosOf } from "@/lib/photos";
import { APRESENTADOS, REAIS_COM_VIDEO, apresentaOf, realVideoOf } from "@/lib/videos";
import { STORE } from "@/lib/config";
import VideoApresentado from "@/components/VideoApresentado";
import RealVideo from "@/components/RealVideo";

const title = "Vídeos dos produtos";
const description = "Veja as peças da Inventores 3D em vídeo: como usar, tamanho e detalhes de cada uma, com o link direto pra comprar.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/videos" },
  openGraph: { type: "website", locale: "pt_BR", siteName: STORE.name, url: `${STORE.url}/videos`, title, description },
};

export default function Videos() {
  const apresentados = APRESENTADOS.flatMap((v) => {
    const p = getProduct(v.slug);
    return p ? [{ ...v, ...apresentaOf(v.slug)!, p }] : [];
  });
  const reais = REAIS_COM_VIDEO.flatMap((slug) => {
    const p = getProduct(slug);
    const poster = photosOf(slug)[0];
    return p && poster ? [{ p, poster, src: realVideoOf(slug)! }] : [];
  });
  const jsonLd = apresentados.map((v) => ({
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: `${v.titulo} ${v.p.name}`,
    description: v.resumo,
    thumbnailUrl: `${STORE.url}${v.poster}`,
    contentUrl: `${STORE.url}${v.src}`,
    uploadDate: `${v.data}T12:00:00-03:00`,
    duration: `PT${v.segundos}S`,
  }));
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-8 sm:pt-12 pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="text-sm text-muted" aria-label="Você está em">
        <Link href="/" className="hover:text-ink">Início</Link> / <span>Vídeos</span>
      </nav>
      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight mt-1">Vídeos dos produtos</h1>
      <p className="text-muted mt-2 max-w-2xl">Aperte o play pra ver como cada peça funciona. Gostou? O botão leva direto pro produto.</p>
      <h2 className="sr-only">Vídeos com apresentação</h2>
      <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {apresentados.map((v) => (
          <VideoApresentado key={v.slug} src={v.src} poster={v.poster} href={`/produto/${v.slug}`} titulo={v.titulo} resumo={v.resumo} produto={v.p.name} preco={v.p.price} />
        ))}
      </div>
      <p className="text-xs text-muted mt-3">As apresentadoras são criadas com IA.</p>

      {reais.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">A peça na mão</h2>
          <p className="text-muted mt-2 max-w-2xl">Peças que saíram da nossa impressora, filmadas no celular. Toque no vídeo pra abrir o produto.</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 mt-6">
            {reais.map((v) => (
              <RealVideo key={v.p.slug} src={v.src} poster={v.poster} href={`/produto/${v.p.slug}`} label={v.p.name} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

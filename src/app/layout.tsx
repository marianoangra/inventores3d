import type { Metadata } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import "./globals.css";
import { STORE } from "@/lib/config";
import type { Viewport } from "next";

export const viewport: Viewport = { themeColor: "#fbfaf7" };

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(STORE.url),
  title: { default: "Inventores 3D — Personalizados, placas e topos de bolo impressos em 3D", template: "%s | Inventores 3D" },
  description:
    "Placas de porta com nome, topos de bolo, cortadores de biscoito, artigos católicos, brindes com a marca da sua empresa e enfeites de Natal, impressos em 3D sob encomenda.",
  keywords: ["impressão 3d personalizada", "placa de porta com nome", "topo de bolo personalizado", "cortador de biscoito 3d", "carimbo de biscoito", "lembrancinha de batizado", "brindes personalizados para empresa", "enfeite de natal 3d", "artigos católicos", "loja de impressão 3d"],
  openGraph: { type: "website", locale: "pt_BR", siteName: STORE.name, url: STORE.url },
  alternates: { canonical: "/" },
  // Merchant Center / Search Console da conta marianoangra@gmail.com (não remover)
  verification: { google: "-MLVBCtqdSnmnnicMR1l3m2NZeYYi1je1AyCc5p0UC8" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={`${bricolage.variable} ${inter.variable} antialiased`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Store",
              name: STORE.name,
              url: STORE.url,
              description: STORE.tagline,
              image: `${STORE.url}/opengraph-image`,
              telephone: `+${STORE.whatsapp}`,
              priceRange: "R$",
              currenciesAccepted: "BRL",
              paymentAccepted: "Pix, cartão de crédito",
              sameAs: [`https://instagram.com/${STORE.instagram}`, `https://www.facebook.com/${STORE.facebook}`],
            }),
          }}
        />
        {children}
      </body>
    </html>
  );
}

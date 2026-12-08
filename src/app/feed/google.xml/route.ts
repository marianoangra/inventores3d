import { PRODUCTS } from "@/lib/products";
import { photosOf } from "@/lib/photos";
import { buildGoogleFeed } from "@/lib/feed-google";

// Catálogo pro Google Merchant Center: https://inventores3d.com.br/feed/google.xml (gerado no build).
export const dynamic = "force-static";

export function GET() {
  return new Response(buildGoogleFeed(PRODUCTS, photosOf), {
    headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}

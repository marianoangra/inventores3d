import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Domínio oficial = sem www (canonical, sitemap e STORE.url). O www respondia 200 com o mesmo conteúdo (duplicado).
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.inventores3d.com.br" }],
        destination: "https://inventores3d.com.br/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

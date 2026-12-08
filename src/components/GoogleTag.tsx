"use client";

import Script from "next/script";
import { useEffect } from "react";
import { STORE } from "@/lib/config";
import { ensureGtag, rememberClick } from "@/lib/gtag";

/** Tag do Google (GA4) só nas páginas da loja. As trocas de página do Next são medidas pelo GA4 (histórico do navegador). */
export default function GoogleTag() {
  useEffect(() => {
    rememberClick();
    ensureGtag();
  }, []);
  if (!STORE.ga4Id) return null;
  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${STORE.ga4Id}`} strategy="afterInteractive" />;
}

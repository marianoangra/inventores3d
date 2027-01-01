"use client";

import Link from "next/link";
import { brl } from "@/lib/config";
import { IconArrow } from "./Icons";

// Vídeo com som: só baixa quando a pessoa aperta o play, e um por vez.
export default function VideoApresentado({ src, poster, href, titulo, resumo, produto, preco }: { src: string; poster: string; href: string; titulo: string; resumo: string; produto: string; preco: number }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-[var(--radius-card)] bg-white border border-line">
      <video
        src={src}
        poster={poster}
        controls
        playsInline
        preload="none"
        aria-label={`Vídeo: ${produto}`}
        onPlay={(e) => {
          const atual = e.currentTarget;
          document.querySelectorAll<HTMLVideoElement>("video[controls]").forEach((v) => v !== atual && v.pause());
        }}
        className="block w-full aspect-[9/16] object-cover bg-ink"
      />
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="font-display font-bold text-xl leading-tight">{titulo}</h3>
        <p className="text-sm text-muted mt-1.5 leading-relaxed">{resumo}</p>
        <p className="text-sm font-semibold mt-3 mb-4">{produto} · <span className="tabular-nums">{brl(preco)}</span></p>
        <Link href={href} aria-label={`Ver o produto: ${produto}`} className="mt-auto inline-flex items-center justify-center gap-2 rounded-full bg-brand hover:bg-brand-dark text-white font-semibold h-12 px-5 transition">
          Ver o produto <IconArrow size={16} />
        </Link>
      </div>
    </article>
  );
}

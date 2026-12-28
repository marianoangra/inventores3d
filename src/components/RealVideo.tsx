"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Vídeo real da peça (celular): só baixa e toca quando aparece na tela.
export default function RealVideo({ src, poster, href, label }: { src: string; poster: string; href: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const parado = useRef(false);
  const [tocando, setTocando] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    parado.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !parado.current) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.35 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const alternar = () => {
    const v = ref.current;
    if (!v) return;
    parado.current = !v.paused;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <div className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-ink">
      <video
        ref={ref}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="none"
        onPlay={() => setTocando(true)}
        onPause={() => setTocando(false)}
        aria-label={`Vídeo da peça real: ${label}`}
        className="absolute inset-0 w-full h-full object-cover"
      />
      <Link href={href} className="absolute inset-0 rounded-2xl focus-visible:outline-offset-[-4px]" aria-label={`Ver ${label}`} />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-10 pr-14 text-sm font-semibold text-white">{label}</span>
      <button
        type="button"
        onClick={alternar}
        aria-label={tocando ? `Pausar vídeo: ${label}` : `Tocar vídeo: ${label}`}
        className="absolute right-1 bottom-1 grid place-items-center w-11 h-11 text-white"
      >
        <span className="grid place-items-center w-8 h-8 rounded-full bg-black/45">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
            {tocando ? <path d="M3 2h3v10H3zM8 2h3v10H8z" /> : <path d="M3 1.5v11l9-5.5z" />}
          </svg>
        </span>
      </button>
    </div>
  );
}

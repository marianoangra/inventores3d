"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/admin", label: "Painel" },
  { href: "/admin/vendas", label: "Vendas" },
  { href: "/admin/fila", label: "Fila de impressão" },
  { href: "/admin/parceiros", label: "Parceiros" },
  { href: "/admin/canais", label: "Canais" },
  { href: "/admin/plano", label: "Plano" },
];

export default function AdminNav({ badges }: { badges: Record<string, number> }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <nav aria-label="Sala de vendas" className="no-scrollbar -mb-px flex gap-1 overflow-x-auto">
      {NAV.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={active(href) ? "page" : undefined}
          className={`shrink-0 border-b-[3px] px-3 pb-3 pt-2 text-[15px] font-semibold transition-colors ${active(href) ? "border-brand text-lab-text" : "border-transparent text-lab-muted hover:text-lab-text"}`}
        >
          {label}
          {badges[href] > 0 && <span className="ml-1.5 rounded-full bg-coral px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">{badges[href]}</span>}
        </Link>
      ))}
    </nav>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { IconSearch } from "./Icons";

// Busca por nome no topo da home. Sem JS, o form cai em /produtos?q=… do mesmo jeito.
export default function NameSearch() {
  const router = useRouter();
  return (
    <form
      action="/produtos"
      role="search"
      className="mt-5 sm:mt-8 max-w-lg"
      onSubmit={(e) => {
        e.preventDefault();
        const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
        if (q) router.push(`/produtos?q=${encodeURIComponent(q)}`);
      }}
    >
      <label htmlFor="busca-nome" className="block text-sm font-semibold mb-2">Procure pelo nome da criança, do pet ou da família</label>
      <div className="flex items-center gap-2 rounded-full bg-white border border-ink/20 focus-within:border-brand pl-4 pr-1.5 h-14">
        <IconSearch size={20} className="text-muted shrink-0" />
        <input id="busca-nome" name="q" required placeholder="Ex.: Miguel" autoComplete="off" enterKeyHint="search" className="flex-1 min-w-0 bg-transparent text-base outline-none placeholder:text-muted" />
        <button className="shrink-0 rounded-full bg-ink hover:bg-brand text-white font-semibold px-5 h-11 transition">Buscar</button>
      </div>
    </form>
  );
}

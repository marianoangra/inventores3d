"use client";

import { useState } from "react";

/** Copia um texto. O rótulo diz o que vai ser copiado; depois do clique confirma. */
export default function CopyButton({ text, label, className = "" }: { text: string; label: string; className?: string }) {
  const [state, setState] = useState<"idle" | "ok" | "erro">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
    } catch {
      setState("erro");
    }
    setTimeout(() => setState("idle"), 2200);
  };
  return (
    <button type="button" onClick={copy} className={`inline-flex h-9 items-center rounded-full border border-lab-line px-3.5 text-sm font-semibold text-lab-text hover:border-brand hover:text-brand ${className}`}>
      <span aria-live="polite">{state === "ok" ? "Copiado" : state === "erro" ? "Não deu pra copiar" : label}</span>
    </button>
  );
}

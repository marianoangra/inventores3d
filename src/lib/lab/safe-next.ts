/** Só aceita voltar para rotas internas do Lab ou da sala de vendas (evita redirecionar para outro site). */
export function safeNext(next: string | null | undefined): string {
  if (!next || !/^\/(lab|admin)(\/|\?|$)/.test(next) || next.includes("\\")) return "/lab";
  return next;
}

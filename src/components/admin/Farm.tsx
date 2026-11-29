import { GOAL } from "@/lib/admin/goal";

/**
 * A fazenda: um quadrado por impressora da meta. O quadrado enche de baixo pra cima, como uma peça
 * sendo impressa, conforme as vendas ocupam aquela máquina. Contorno cheio = impressora que já existe.
 */
export default function Farm({ cells, owned, label }: { cells: number[]; owned: number; label: string }) {
  return (
    <div role="img" aria-label={label} className="farm grid grid-cols-10 gap-1.5 sm:grid-cols-12 sm:gap-2">
      {cells.map((fill, i) => {
        const has = i < owned;
        // um fiapo de venda ainda aparece; o texto ao lado diz o número de verdade
        const h = fill <= 0 ? 0 : Math.max(6, Math.round(fill * 100));
        return (
          <div key={i} className={`relative aspect-square overflow-hidden rounded-md ${has ? "border-2 border-lab-text" : "border border-dashed border-lab-muted/45"}`}>
            {has && <span className="absolute inset-x-[18%] top-[16%] z-10 h-[2px] rounded bg-lab-text/70" />}
            {h > 0 && <span className="farm-fill absolute inset-x-0 bottom-0 bg-lime" style={{ height: `${h}%`, animationDelay: `${Math.min(i, 24) * 28}ms` }} />}
          </div>
        );
      })}
      <span className="sr-only">{GOAL.printers} impressoras na meta.</span>
    </div>
  );
}

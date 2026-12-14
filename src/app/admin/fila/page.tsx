import type { Metadata } from "next";
import Link from "next/link";
import { listParts } from "@/lib/lab/parts-data";
import { todayBR } from "@/lib/lab/results";
import { fmtMinutes } from "@/lib/lab/production";
import { ALL_PRODUCTS as PRODUCTS } from "@/lib/products";
import { SALES_CHANNEL_DOT, SALES_CHANNEL_LABEL, SALES_CHANNEL_SHORT, SALES_CHANNELS, salesChannel } from "@/lib/admin/channels";
import { byDue, mlLinks, photoKey, urgency, urgencyLabel } from "@/lib/admin/fila";
import { daysAgo, listPhotoKeys, listQueue, requireOwner } from "@/lib/admin/data";
import { stlFor } from "@/lib/admin/stl";
import printMinutes from "@/data/print-minutes.json";
import Board, { type BoardCard } from "./Board";

export const metadata: Metadata = { title: "Fila de impressão" };

const day = (d: string) => d.slice(8, 10) + "/" + d.slice(5, 7);
const plus = (today: string, n: number) => daysAgo(-n, today);
// tempo de máquina estimado por produto (1 unidade), fatiado na X2D (0.20 + PLA): ml/print/tempos-fila.mjs
const EST = printMinutes as Record<string, number>;

export default async function Fila() {
  await requireOwner();
  const today = todayBR();
  const [jobs, parts, photos] = await Promise.all([listQueue(), listParts(), listPhotoKeys()]);
  const names = [...new Set([...parts.map((p) => p.name), ...PRODUCTS.map((p) => p.name)])];
  const open = jobs.filter((j) => j.status !== "entregue").sort(byDue);
  const sent = jobs.filter((j) => j.status === "entregue").sort((a, b) => ((b.deliveredAt ?? "") < (a.deliveredAt ?? "") ? -1 : 1));
  const stlOf = new Map(jobs.map((j) => [j.id, stlFor(j.description, j.notes)]));
  // minutos da ordem: o cadastrado na venda; sem ele, a estimativa do produto × quantidade
  const est = (j: (typeof jobs)[number]) => { const s = stlOf.get(j.id)?.slug; return s && EST[s] ? EST[s] * j.qty : 0; };
  const minutes = (j: (typeof jobs)[number]) => j.printMinutes || est(j);
  const cards: BoardCard[] = [...open, ...sent].map((j) => {
    const ml = mlLinks(j.notes);
    const ch = j.channel ? salesChannel(j.channel, j.origin) : null;
    const stl = stlOf.get(j.id) ?? null;
    const key = photoKey(stl?.slug, j.description);
    return {
      id: j.id,
      status: j.status,
      title: `${j.qty}× ${j.description}`,
      notes: j.notes?.replace(/\s*·\s*MLB-\d+/g, "").trim() || null,
      urgency: urgency(j.dueOn, today),
      dueLabel: urgencyLabel(j.dueOn, today),
      dueShort: j.dueOn ? day(j.dueOn) : null,
      channel: ch ? { short: SALES_CHANNEL_SHORT[ch], dot: SALES_CHANNEL_DOT[ch] } : null,
      machine: j.printMinutes ? fmtMinutes(j.printMinutes) : est(j) ? "~" + fmtMinutes(est(j)) : null,
      minutes: minutes(j),
      grams: j.grams,
      saleUrl: ml.sale,
      listingUrl: ml.listing,
      listingRaw: ml.listing,
      stl: j.status === "entregue" ? null : stl,
      photo: { key, label: stl?.product ?? j.description, taken: photos.get(key)?.slice(0, 10) ?? null },
      sentOn: j.deliveredAt ? day(j.deliveredAt.slice(0, 10)) : null,
    };
  });
  const urgent = open.filter((j) => ["atrasado", "hoje"].includes(urgency(j.dueOn, today)));
  const machine = open.filter((j) => j.status !== "pronto").reduce((s, j) => s + minutes(j), 0);
  const noTime = open.filter((j) => j.status !== "pronto" && !minutes(j)).length;

  const missing = new Set(cards.filter((c) => !c.photo.taken).map((c) => c.photo.key)).size;
  const hours = machine ? fmtMinutes(machine) + (noTime ? "+" : "") : noTime ? "?" : "0";

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Fila de impressão</h1>
          <p className="mt-1 text-sm text-lab-muted">
            Arraste o cartão de uma coluna pra outra; clique nele pra ver arquivos e etiqueta. Mesma fila da{" "}
            <Link href="/lab/producao" className="font-semibold text-brand">
              Produção do Lab
            </Link>
            .
          </p>
        </div>
        <p className="text-sm text-lab-muted">
          <span className="font-semibold text-lab-text">{hours}</span> de máquina na fila
          <span className="ml-3" title="Produtos com foto real tirada (uma por produto)">
            📷 <span className="font-semibold text-lab-text">{photos.size}</span> com foto{missing > 0 && <> · <span className="font-semibold text-lab-text">{missing}</span> da fila sem foto</>}
          </span>
          {urgent.length > 0 && (
            <span className="ml-3 rounded-full bg-coral px-2.5 py-0.5 text-xs font-bold text-white">
              {urgent.length === 1 ? "1 sai hoje" : `${urgent.length} saem hoje`}
            </span>
          )}
        </p>
      </header>

      <Board cards={cards} names={names} channels={SALES_CHANNELS.map((c) => [c, SALES_CHANNEL_LABEL[c]])} today={today} soonDue={plus(today, 2)} />
    </div>
  );
}


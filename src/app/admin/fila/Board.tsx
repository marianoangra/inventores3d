"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import Link from "next/link";
import ActionForm from "@/components/lab/ActionForm";
import { Field, Select } from "@/components/admin/fields";
import type { JobStatus } from "@/lib/lab/production";
import type { Urgency } from "@/lib/admin/fila";
import type { StlInfo } from "@/lib/admin/stl";
import { addQueueSale, editQueueNotes, removeQueueJob, setProductPhoto, setQueueStatus } from "../actions";

// Quadro estilo Trello: 4 listas lado a lado, cartão pequeno que se arrasta, detalhes ao clicar.

export type BoardCard = {
  id: string;
  status: JobStatus;
  title: string; // "2× Carimbo Meu Batizado"
  notes: string | null; // sem o MLB (vira botão)
  urgency: Urgency;
  dueLabel: string; // "Despachar HOJE"
  dueShort: string | null; // "08/12"
  channel: { short: string; dot: string } | null;
  machine: string | null; // "2h37" (null = sem tempo cadastrado)
  minutes: number; // minutos de máquina (0 = sem tempo)
  grams: number;
  saleUrl: string | null;
  listingUrl: string | null;
  listingRaw: string | null;
  stl: StlInfo | null;
  sentOn: string | null; // "05/12"
  /** foto real do PRODUTO (uma por produto): taken = dia AAAA-MM-DD ou null */
  photo: { key: string; label: string; taken: string | null };
};

const LISTS: { status: JobStatus; title: string; empty: string; dot: string }[] = [
  { status: "fila", title: "Para imprimir", empty: "Nada esperando a impressora.", dot: "bg-lab-muted" },
  { status: "imprimindo", title: "Imprimindo", empty: "Arraste pra cá o que entrou na impressora.", dot: "bg-brand" },
  { status: "pronto", title: "Pronto p/ despachar", empty: "Arraste pra cá o que saiu da impressora.", dot: "bg-sun" },
  { status: "entregue", title: "Despachado (7 dias)", empty: "Arraste pra cá o que foi postado.", dot: "bg-mint" },
];
const LIST_TITLE = Object.fromEntries(LISTS.map((l) => [l.status, l.title])) as Record<JobStatus, string>;

const LABEL: Record<Urgency, string> = {
  atrasado: "bg-coral text-white",
  hoje: "bg-coral/15 text-coral",
  amanha: "bg-sun/20 text-lab-text",
  semana: "bg-lab-soft text-lab-text",
  depois: "bg-lab-soft text-lab-muted",
  sem_prazo: "bg-lab-soft text-lab-muted",
};

/** Separa a observação ("Preto · SKU … · ML #… · Altair") no que importa na bancada: variação e cliente. SKU e nº do pedido ficam só no detalhe. */
function splitNotes(notes: string | null): { variant: string | null; customer: string | null } {
  if (!notes) return { variant: null, customer: null };
  const rest: { t: string; i: number }[] = [];
  let orderAt = -1;
  notes.split(/\s+·\s+/).forEach((raw, i) => {
    const t = raw.trim().replace(/[,;]$/, "");
    if (!t) return;
    if (/^(ML|Amazon|Shopee|Pedido)\s*#/i.test(t)) orderAt = i;
    else if (!/^(SKU\b|ASIN\b|arquivo:|MLB|ML$)/i.test(t)) rest.push({ t, i });
  });
  const who = orderAt >= 0 ? rest.find((r) => r.i > orderAt && r.t.length <= 40) : undefined;
  const variant = rest.filter((r) => r !== who).map((r) => r.t).join(" · ");
  return { variant: variant || null, customer: who?.t ?? null };
}

const fmtMin = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, "0")}` : `${Math.round(m)} min`);

const Icon = ({ d, className = "" }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`h-3.5 w-3.5 shrink-0 ${className}`}>
    <path d={d} />
  </svg>
);
const I = {
  clock: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  file: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Zm0 0v5h5",
  alert: "M12 9v4m0 4h.01M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z",
  camera: "M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Zm8 9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
  check: "m5 12 5 5 9-10",
  user: "M20 21a8 8 0 0 0-16 0M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
};

export default function Board({ cards, names, channels, today, soonDue }: { cards: BoardCard[]; names: string[]; channels: [string, string][]; today: string; soonDue: string }) {
  type Change = { id: string; to: JobStatus } | { key: string; taken: string | null };
  const [list, change] = useOptimistic(cards, (cur, m: Change) =>
    "key" in m ? cur.map((c) => (c.photo.key === m.key ? { ...c, photo: { ...c.photo, taken: m.taken } } : c)) : cur.map((c) => (c.id === m.id ? { ...c, status: m.to } : c)),
  );
  const [, start] = useTransition();
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<JobStatus | null>(null);
  const [toast, setToast] = useState<{ ok?: string; error?: string } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const moveTo = (id: string, to: JobStatus) => {
    const c = list.find((x) => x.id === id);
    if (!c || c.status === to) return;
    start(async () => {
      change({ id, to });
      try {
        setToast(await setQueueStatus(id, to));
      } catch {
        setToast({ error: "Não deu pra mover. Confira a internet e tente de novo." });
      }
    });
  };

  const togglePhoto = (c: BoardCard) => {
    const taken = !c.photo.taken;
    start(async () => {
      change({ key: c.photo.key, taken: taken ? new Date().toISOString().slice(0, 10) : null });
      try {
        setToast(await setProductPhoto(c.photo.key, c.photo.label, taken));
      } catch {
        setToast({ error: "Não deu pra salvar a foto. Tente de novo." });
      }
    });
  };

  const open = list.find((c) => c.id === openId) ?? null;

  return (
    <>
      <div className="relative left-1/2 w-[calc(100vw-2rem)] max-w-[1720px] -translate-x-1/2 overflow-x-auto pb-4">
        <div className="flex items-start gap-3">
          {LISTS.map(({ status, title, empty, dot }) => {
            const items = list.filter((c) => c.status === status);
            const sentList = status === "entregue";
            const mins = status === "fila" || status === "imprimindo" ? items.reduce((s, c) => s + c.minutes, 0) : 0;
            const noTime = mins > 0 && items.some((c) => !c.minutes);
            return (
              <section
                key={status}
                aria-label={title}
                onDragOver={(e) => {
                  if (!drag) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (over !== status) setOver(status);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData("text/plain") || drag;
                  setOver(null);
                  setDrag(null);
                  if (id) moveTo(id, status);
                }}
                className={`flex max-h-[calc(100dvh-15rem)] min-w-[264px] basis-0 flex-col rounded-2xl border border-lab-line bg-lab-soft/45 transition-shadow ${sentList ? "flex-[0.8]" : "flex-1"} ${over === status ? "ring-2 ring-brand" : ""}`}
              >
                <h2 className="flex items-center gap-2 px-3.5 pb-2 pt-3 text-[13px] font-bold uppercase tracking-wide text-lab-muted">
                  <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden />
                  <span className="text-lab-text">{title}</span>
                  <span className="tabular-nums">{items.length}</span>
                  {mins > 0 && (
                    <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold normal-case tracking-normal tabular-nums" title="Tempo de máquina somado dos cartões desta lista">
                      <Icon d={I.clock} />
                      {fmtMin(mins)}
                      {noTime && "+"}
                    </span>
                  )}
                </h2>
                <ul className={`flex min-h-12 flex-1 flex-col overflow-y-auto px-2 pb-2 [scrollbar-color:var(--lab-line)_transparent] [scrollbar-width:thin] ${sentList ? "gap-1" : "gap-2"}`}>
                  {items.map((c) => (
                    <MiniCard
                      key={c.id}
                      c={c}
                      dragging={drag === c.id}
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", c.id);
                        e.dataTransfer.effectAllowed = "move";
                        setDrag(c.id);
                      }}
                      onDragEnd={() => {
                        setDrag(null);
                        setOver(null);
                      }}
                      onOpen={() => setOpenId(c.id)}
                      onPhoto={() => togglePhoto(c)}
                    />
                  ))}
                  {!items.length && <li className="rounded-xl border border-dashed border-lab-line px-3 py-4 text-center text-xs text-lab-muted">{empty}</li>}
                </ul>
                {status === "fila" && (
                  <button onClick={() => setAdding(true)} className="m-2 mt-0 rounded-xl border border-dashed border-lab-line px-3 py-2 text-left text-sm font-medium text-lab-muted hover:border-brand hover:text-lab-text">
                    + Pôr venda na fila
                  </button>
                )}
              </section>
            );
          })}
        </div>
      </div>

      {toast && (
        <p role={toast.error ? "alert" : "status"} className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-sm font-semibold text-white shadow-lg ${toast.error ? "bg-coral" : "bg-ink"}`}>
          {toast.error ?? toast.ok}
        </p>
      )}

      <Modal open={!!open} onClose={() => setOpenId(null)} title={open?.title ?? ""}>
        {open && <CardDetail c={open} onMove={(to) => moveTo(open.id, to)} onPhoto={() => togglePhoto(open)} />}
      </Modal>

      <Modal open={adding} onClose={() => setAdding(false)} title="Pôr venda na fila">
        <p className="-mt-1 mb-4 text-sm text-lab-muted">Lança a venda (entra no caixa e na meta do painel) e cria o cartão em Para imprimir.</p>
        <ActionForm action={addQueueSale} submit="Pôr na fila" resetOnOk className="space-y-4">
          <Select label="Onde vendeu" name="where" defaultValue="ml" options={channels} />
          <Field label="O que vendeu" name="what" list="fila-produtos" required placeholder="Comece a digitar o nome" hint="Se bater com uma peça do Lab, tempo e filamento entram juntos." />
          <datalist id="fila-produtos">
            {names.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <Field label="Cor, nome, desenho" name="variant" placeholder="Azul · Deus te Abençoe" />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantidade" name="qty" defaultValue="1" inputMode="numeric" />
            <Field label="Preço de cada" name="price" required inputMode="decimal" placeholder="29,90" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nº do pedido" name="orderRef" placeholder="2000016…" />
            <Field label="Cliente" name="customer" placeholder="Primeiro nome" />
          </div>
          <Field label="Link do anúncio" name="listing" placeholder="Cole o link ou o MLB…" hint="Vira o botão Ver anúncio no cartão (fotos e cores)." />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Dia da venda" name="soldOn" type="date" defaultValue={today} />
            <Field label="Despachar até" name="dueOn" type="date" defaultValue={soonDue} />
          </div>
        </ActionForm>
      </Modal>
    </>
  );
}

function MiniCard({ c, dragging, onDragStart, onDragEnd, onOpen, onPhoto }: { c: BoardCard; dragging: boolean; onDragStart: (e: React.DragEvent) => void; onDragEnd: () => void; onOpen: () => void; onPhoto: () => void }) {
  const sent = c.status === "entregue";
  const hot = !sent && (c.urgency === "atrasado" || c.urgency === "hoje");
  const { variant, customer } = splitNotes(c.notes);
  const drag = { draggable: true, onDragStart, onDragEnd, onClick: onOpen };

  // Despachado: linha compacta, só pra conferir o que já saiu
  if (sent)
    return (
      <li>
        <button {...drag} className={`flex w-full cursor-grab items-baseline gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-lab-card active:cursor-grabbing ${dragging ? "opacity-40" : ""}`}>
          <span className="w-10 shrink-0 text-[11px] font-semibold tabular-nums text-mint">{c.sentOn ?? ""}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-lab-text/85">{c.title.replace(/^1× /, "")}</span>
            {customer && <span className="block truncate text-[11px] text-lab-muted">{customer}</span>}
          </span>
        </button>
      </li>
    );

  const due = c.dueShort && !hot ? `até ${c.dueShort}` : c.dueLabel;
  const printing = c.status !== "pronto";
  return (
    <li className="relative">
      <button
        {...drag}
        className={`relative block w-full cursor-grab overflow-hidden rounded-xl border border-lab-line/70 bg-lab-card py-2.5 pl-3.5 pr-3 text-left shadow-[0_1px_2px_rgba(0,0,0,0.12)] transition-colors hover:border-brand/70 active:cursor-grabbing ${dragging ? "opacity-40" : ""}`}
      >
        {hot && <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${c.urgency === "atrasado" ? "bg-coral" : "bg-coral/60"}`} />}
        <span className="flex items-center gap-2 pr-8">
          <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold leading-none ${LABEL[c.urgency]}`}>{due}</span>
          {c.channel && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-lab-muted">
              <span className={`h-1.5 w-1.5 rounded-full ${c.channel.dot}`} aria-hidden />
              {c.channel.short}
            </span>
          )}
        </span>
        <span className="mt-1.5 block text-[14px] font-semibold leading-snug">
          {!c.title.startsWith("1× ") && <span className="mr-1.5 rounded bg-brand px-1 py-px text-[12px] font-bold text-white">{c.title.split(" ")[0]}</span>}
          {c.title.replace(/^\d+× /, "")}
        </span>
        {variant && <span className="mt-1 line-clamp-2 block text-[13px] leading-snug text-lab-text/75">{variant}</span>}
        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-lab-muted">
          {customer && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <Icon d={I.user} />
              <span className="truncate">{customer}</span>
            </span>
          )}
          {printing && (
            <span className="inline-flex items-center gap-1 tabular-nums" title="Tempo de máquina">
              <Icon d={I.clock} />
              {c.machine ?? "sem tempo"}
            </span>
          )}
          {printing &&
            (c.stl ? (
              <span title={c.stl.exact ? "Arquivo de impressão pronto" : "Arquivo deduzido pelo nome: confira"} className={`inline-flex items-center gap-1 ${c.stl.exact ? "" : "text-coral"}`}>
                <Icon d={c.stl.exact ? I.file : I.alert} />
                {c.stl.exact ? `${c.stl.files.length} arquivo${c.stl.files.length > 1 ? "s" : ""}` : "conferir arquivo"}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-coral">
                <Icon d={I.alert} />
                sem arquivo
              </span>
            ))}
        </span>
      </button>
      <PhotoTag taken={c.photo.taken} onClick={onPhoto} className="absolute right-1.5 top-1.5" />
    </li>
  );
}

function CardDetail({ c, onMove, onPhoto }: { c: BoardCard; onMove: (to: JobStatus) => void; onPhoto: () => void }) {
  const sent = c.status === "entregue";
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-lab-muted">na lista</span>
        <span className="font-semibold">{LIST_TITLE[c.status]}</span>
        {!sent && <span className={`rounded px-1.5 py-px text-xs font-bold ${LABEL[c.urgency]}`}>{c.dueLabel}{c.dueShort ? ` · ${c.dueShort}` : ""}</span>}
        {c.channel && (
          <span className="inline-flex items-center gap-1 text-xs text-lab-muted">
            <span className={`h-2 w-2 rounded-full ${c.channel.dot}`} aria-hidden />
            {c.channel.short}
          </span>
        )}
      </div>

      {c.notes && <p className="rounded-xl bg-lab-soft px-3 py-2 text-[15px]">{c.notes}</p>}

      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 ${c.photo.taken ? "border-mint/40 bg-mint/10" : "border-sun bg-sun/15"}`}>
        <p className="text-sm">
          {c.photo.taken ? (
            <>📷 <b>Foto ok</b> · {c.photo.label} já tem foto real ({c.photo.taken.slice(8, 10)}/{c.photo.taken.slice(5, 7)}).</>
          ) : (
            <>📷 <b>Falta foto</b> · quando sair da impressora, fotografe e marque. Vale pra todo cartão de {c.photo.label}.</>
          )}
        </p>
        <button onClick={onPhoto} className={`h-9 rounded-full px-3 text-sm font-semibold ${c.photo.taken ? "text-lab-muted hover:bg-lab-soft" : "bg-ink text-white hover:bg-ink/85"}`}>
          {c.photo.taken ? "Desmarcar" : "Tirei a foto"}
        </button>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-lab-muted">Mover para</p>
        <div className="flex flex-wrap gap-2">
          {LISTS.filter((l) => l.status !== c.status).map((l) => (
            <button key={l.status} onClick={() => onMove(l.status)} className="h-9 rounded-full border border-lab-line px-3 text-sm font-medium hover:border-brand hover:text-brand">
              {l.title.replace(" (7 dias)", "")}
            </button>
          ))}
        </div>
      </div>

      {(c.saleUrl || c.listingUrl || c.stl) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
          {c.saleUrl && (
            <a href={c.saleUrl} target="_blank" rel="noopener" className="text-brand hover:underline">
              Imprimir etiqueta ↗
            </a>
          )}
          {c.listingUrl && (
            <a href={c.listingUrl} target="_blank" rel="noopener" className="text-brand hover:underline">
              Ver anúncio ↗
            </a>
          )}
          {c.stl && (
            <Link href={`/produto/${c.stl.slug}`} target="_blank" className="text-lab-muted hover:text-lab-text hover:underline">
              Fotos no site ↗
            </Link>
          )}
        </div>
      )}

      {!sent && (
        <p className="text-sm text-lab-muted">
          {c.machine ? `${c.machine} de máquina` : "Tempo de impressão não cadastrado"}
          {c.grams > 0 && ` · ${c.grams} g`}
        </p>
      )}

      {c.stl && !sent && (
        <div className="rounded-2xl bg-lab-soft p-3">
          <p className="text-xs font-medium text-lab-muted">
            Arquivo{c.stl.files.length > 1 ? "s" : ""} de impressão · {c.stl.product}
          </p>
          {!c.stl.exact && (
            <p className="mt-1 rounded-lg bg-coral/10 px-2 py-1 text-xs font-semibold text-coral">
              Produto deduzido pelo nome. Confira no anúncio antes de imprimir (cole o link do anúncio abaixo para ficar exato).
            </p>
          )}
          <ul className="mt-1.5 space-y-1.5">
            {c.stl.files.map((f) => (
              <li key={f.name} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <a href={f.bambu} className="font-semibold text-brand hover:underline">
                  Abrir no Bambu Studio
                </a>
                <a href={f.url} download className="text-lab-muted hover:text-lab-text hover:underline">
                  Baixar {f.name} ({f.kb >= 1024 ? `${(f.kb / 1024).toFixed(1).replace(".", ",")} MB` : `${f.kb} KB`})
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ActionForm key={c.id} action={editQueueNotes} submit="Salvar" variant="ghost" className="space-y-3 border-t border-lab-line pt-4">
        <input type="hidden" name="id" value={c.id} />
        <Field label="Observação (cor, cliente, nº do pedido)" name="notes" defaultValue={c.notes ?? ""} />
        <Field label="Link do anúncio" name="listing" defaultValue={c.listingRaw ?? ""} placeholder="Cole o link ou o MLB…" />
      </ActionForm>

      {c.status === "fila" && (
        <ActionForm action={removeQueueJob} submit="Tirar da fila (a venda continua lançada)" variant="danger">
          <input type="hidden" name="id" value={c.id} />
        </ActionForm>
      )}
    </div>
  );
}

function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // clique fora fecha
      }}
      className="m-auto w-[min(560px,calc(100vw-2rem))] rounded-3xl bg-lab-bg p-0 text-lab-text backdrop:bg-ink/50"
    >
      <div className="max-h-[85dvh] overflow-y-auto p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-display text-xl font-extrabold leading-tight tracking-tight">{title}</h2>
          <button onClick={onClose} aria-label="Fechar" className="-mr-2 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-xl text-lab-muted hover:bg-lab-soft">
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Ícone no canto do cartão: clique marca/desmarca a foto do produto sem abrir o cartão. */
function PhotoTag({ taken, onClick, className = "" }: { taken: string | null; onClick: () => void; className?: string }) {
  const label = taken ? "Esse produto já tem foto real. Clique pra desmarcar." : "Ainda não tem foto real desse produto. Clique quando fotografar.";
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`grid h-7 w-7 place-items-center rounded-lg transition-colors ${taken ? "text-mint hover:bg-mint/15" : "text-lab-muted/70 hover:bg-sun/20 hover:text-sun"} ${className}`}
    >
      <span className="relative">
        <Icon d={I.camera} className="!h-4 !w-4" />
        {taken ? <Icon d={I.check} className="absolute -bottom-1 -right-1.5 !h-2.5 !w-2.5 rounded-full bg-lab-card" /> : <span aria-hidden className="absolute -right-1 -top-0.5 h-1.5 w-1.5 rounded-full bg-sun" />}
      </span>
    </button>
  );
}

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
  grams: number;
  saleUrl: string | null;
  listingUrl: string | null;
  listingRaw: string | null;
  stl: StlInfo | null;
  sentOn: string | null; // "05/12"
  /** foto real do PRODUTO (uma por produto): taken = dia AAAA-MM-DD ou null */
  photo: { key: string; label: string; taken: string | null };
};

const LISTS: { status: JobStatus; title: string; empty: string }[] = [
  { status: "fila", title: "Para imprimir", empty: "Nada esperando a impressora." },
  { status: "imprimindo", title: "Imprimindo", empty: "Arraste pra cá o que entrou na impressora." },
  { status: "pronto", title: "Pronto p/ despachar", empty: "Arraste pra cá o que saiu da impressora." },
  { status: "entregue", title: "Despachado (7 dias)", empty: "Arraste pra cá o que foi postado." },
];
const LIST_TITLE = Object.fromEntries(LISTS.map((l) => [l.status, l.title])) as Record<JobStatus, string>;

const LABEL: Record<Urgency, string> = {
  atrasado: "bg-coral text-white",
  hoje: "bg-coral text-white",
  amanha: "bg-sun text-ink",
  semana: "bg-lab-soft text-lab-text",
  depois: "bg-lab-soft text-lab-muted",
  sem_prazo: "bg-lab-soft text-lab-muted",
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
      <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
        <div className="flex items-start gap-3">
          {LISTS.map(({ status, title, empty }) => {
            const items = list.filter((c) => c.status === status);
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
                className={`flex max-h-[calc(100dvh-15rem)] w-[272px] shrink-0 flex-col rounded-2xl bg-lab-soft transition-shadow ${over === status ? "ring-2 ring-brand" : ""}`}
              >
                <h2 className="flex items-center justify-between px-3 pb-1 pt-3 text-sm font-bold">
                  {title}
                  <span className="rounded-full bg-lab-card px-2 text-xs font-semibold tabular-nums text-lab-muted">{items.length}</span>
                </h2>
                <ul className="flex min-h-12 flex-1 flex-col gap-2 overflow-y-auto px-2 py-1.5">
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
                  <button onClick={() => setAdding(true)} className="m-2 mt-1 rounded-xl px-2 py-2 text-left text-sm font-medium text-lab-muted hover:bg-lab-line/60 hover:text-lab-text">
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
  return (
    <li className="relative">
      <PhotoTag taken={c.photo.taken} onClick={onPhoto} className="absolute right-2 top-2 z-10" />
      <button
        draggable
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onClick={onOpen}
        className={`block w-full cursor-grab rounded-xl border bg-lab-card px-3 py-2 text-left shadow-[0_1px_0_rgba(0,0,0,0.08)] hover:border-brand/60 active:cursor-grabbing ${hot ? "border-coral" : "border-transparent"} ${dragging ? "opacity-40" : ""}`}
      >
        <span className="flex flex-wrap items-center gap-1.5 pr-[4.5rem]">
          {sent ? (
            <span className="rounded px-1.5 py-px text-[11px] font-bold bg-mint/15 text-mint">Saiu {c.sentOn ?? ""}</span>
          ) : (
            <span className={`rounded px-1.5 py-px text-[11px] font-bold ${LABEL[c.urgency]}`}>{c.dueShort && c.urgency !== "hoje" && c.urgency !== "atrasado" ? `até ${c.dueShort}` : c.dueLabel}</span>
          )}
          {c.channel && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-lab-muted">
              <span className={`h-1.5 w-1.5 rounded-full ${c.channel.dot}`} aria-hidden />
              {c.channel.short}
            </span>
          )}
        </span>
        <span className="mt-1 block text-sm font-semibold leading-snug">{c.title}</span>
        {c.notes && <span className="mt-0.5 line-clamp-2 block text-xs text-lab-muted">{c.notes}</span>}
        {!sent && (
          <span className="mt-1.5 flex items-center gap-2.5 text-[11px] text-lab-muted">
            <span title="Tempo de máquina">⏱ {c.machine ?? "?"}</span>
            {c.stl ? (
              <span title={c.stl.exact ? "Arquivo de impressão pronto" : "Arquivo deduzido pelo nome: confira"} className={c.stl.exact ? "" : "font-semibold text-coral"}>
                📄 {c.stl.files.length}
                {!c.stl.exact && " conferir"}
              </span>
            ) : (
              c.status !== "pronto" && <span className="text-coral">sem arquivo</span>
            )}
          </span>
        )}
      </button>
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

/** Tag do cartão: clique marca/desmarca a foto do produto sem abrir o cartão. */
function PhotoTag({ taken, onClick, className = "" }: { taken: string | null; onClick: () => void; className?: string }) {
  return (
    <button
      onClick={onClick}
      title={taken ? "Esse produto já tem foto real. Clique pra desmarcar." : "Ainda não tem foto real desse produto. Clique quando fotografar."}
      className={`rounded px-1.5 py-px text-[11px] font-bold ${taken ? "bg-mint/15 text-mint hover:bg-mint/25" : "bg-sun text-ink hover:brightness-95"} ${className}`}
    >
      {taken ? "📷 foto ok" : "📷 tirar foto"}
    </button>
  );
}

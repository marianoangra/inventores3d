import type { Metadata } from "next";
import Link from "next/link";
import ActionForm from "@/components/lab/ActionForm";
import { card, Field, Select } from "@/components/admin/fields";
import { listParts } from "@/lib/lab/parts-data";
import { todayBR } from "@/lib/lab/results";
import { fmtMinutes, NEXT_LABEL, type JobStatus } from "@/lib/lab/production";
import { PRODUCTS } from "@/lib/products";
import { SALES_CHANNEL_DOT, SALES_CHANNEL_LABEL, SALES_CHANNEL_SHORT, SALES_CHANNELS, salesChannel } from "@/lib/admin/channels";
import { byDue, mlLinks, urgency, urgencyLabel, type Urgency } from "@/lib/admin/fila";
import { daysAgo, listQueue, requireOwner, type QueueJob } from "@/lib/admin/data";
import { stlFor, type StlInfo } from "@/lib/admin/stl";
import { addQueueSale, editQueueNotes, moveQueueJob, removeQueueJob } from "../actions";

export const metadata: Metadata = { title: "Fila de impressão" };

const day = (d: string) => d.slice(8, 10) + "/" + d.slice(5, 7);
const plus = (today: string, n: number) => daysAgo(-n, today);

const COLUMNS: { status: JobStatus; title: string; empty: string }[] = [
  { status: "fila", title: "Para imprimir", empty: "Nada esperando a impressora." },
  { status: "imprimindo", title: "Imprimindo", empty: "Nenhuma impressora rodando." },
  { status: "pronto", title: "Pronto para despachar", empty: "Nada embalado esperando." },
];

const BADGE: Record<Urgency, string> = {
  atrasado: "bg-coral text-white",
  hoje: "bg-coral text-white",
  amanha: "bg-sun text-ink",
  semana: "bg-lab-soft text-lab-text",
  depois: "bg-lab-soft text-lab-muted",
  sem_prazo: "bg-lab-soft text-lab-muted",
};
const NEXT: Record<JobStatus, string | null> = { ...NEXT_LABEL, pronto: "Despachei" };

export default async function Fila() {
  await requireOwner();
  const today = todayBR();
  const [jobs, parts] = await Promise.all([listQueue(), listParts()]);
  const names = [...new Set([...parts.map((p) => p.name), ...PRODUCTS.map((p) => p.name)])];
  const open = jobs.filter((j) => j.status !== "entregue").sort(byDue);
  const sent = jobs.filter((j) => j.status === "entregue").reverse();
  const urgent = open.filter((j) => ["atrasado", "hoje"].includes(urgency(j.dueOn, today)));
  const machine = open.filter((j) => j.status !== "pronto").reduce((s, j) => s + j.printMinutes, 0);
  const noTime = open.filter((j) => j.status !== "pronto" && !j.printMinutes).length;

  return (
    <div className="space-y-12">
      <header>
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Fila de impressão</h1>
        <p className="mt-2 max-w-2xl text-lab-muted">
          Tudo que foi vendido e ainda precisa sair da impressora, na ordem do prazo de despacho. É a mesma fila da{" "}
          <Link href="/lab/producao" className="font-semibold text-brand">
            Produção do Lab
          </Link>
          .
        </p>
      </header>

      {urgent.length > 0 && (
        <section className="rounded-3xl border-2 border-coral bg-coral/5 p-5 sm:p-6" aria-label="Urgente">
          <p className="font-display text-xl font-extrabold text-coral">
            {urgent.length === 1 ? "1 venda precisa sair hoje" : `${urgent.length} vendas precisam sair hoje`}
          </p>
          <ul className="mt-2 space-y-1 text-[15px]">
            {urgent.map((j) => (
              <li key={j.id}>
                <span className="font-semibold">{j.qty}× {j.description}</span> <span className="text-lab-muted">· {urgencyLabel(j.dueOn, today)}{j.notes ? ` · ${j.notes}` : ""}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Resumo">
        {[
          ["Para imprimir", String(open.filter((j) => j.status === "fila").length)],
          ["Imprimindo", String(open.filter((j) => j.status === "imprimindo").length)],
          ["Prontos p/ despachar", String(open.filter((j) => j.status === "pronto").length)],
          ["Horas de máquina", machine ? fmtMinutes(machine) + (noTime ? "+" : "") : noTime ? "?" : "0"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-lab-line bg-lab-card p-4">
            <p className="text-xs text-lab-muted">{k}</p>
            <p className="mt-0.5 font-display text-2xl font-extrabold tabular-nums">{v}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-5 lg:grid-cols-3" aria-label="Fila">
        {COLUMNS.map(({ status, title, empty }) => {
          const list = open.filter((j) => j.status === status);
          return (
            <div key={status}>
              <h2 className="font-display text-xl font-extrabold tracking-tight">
                {title} <span className="text-base font-medium text-lab-muted">({list.length})</span>
              </h2>
              {!list.length ? (
                <p className="mt-3 rounded-3xl border border-dashed border-lab-line p-5 text-center text-sm text-lab-muted">{empty}</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {list.map((j) => (
                    <JobCard key={j.id} j={j} today={today} stl={status === "pronto" ? null : stlFor(j.description, j.notes)} />
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </section>

      <section className="grid gap-10 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-12">
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight">Pôr venda na fila</h2>
          <p className="mt-1 text-sm text-lab-muted">Lança a venda (entra no caixa e na meta do painel) e cria a ordem de impressão com o prazo.</p>
          <ActionForm action={addQueueSale} submit="Pôr na fila" resetOnOk className={`${card} mt-4 space-y-4`}>
            <Select label="Onde vendeu" name="where" defaultValue="ml" options={SALES_CHANNELS.map((c) => [c, SALES_CHANNEL_LABEL[c]])} />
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
            <Field label="Link do anúncio" name="listing" placeholder="Cole o link ou o MLB…" hint="Vira o botão Ver anúncio no card (fotos e cores)." />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Dia da venda" name="soldOn" type="date" defaultValue={today} />
              <Field label="Despachar até" name="dueOn" type="date" defaultValue={plus(today, 2)} />
            </div>
          </ActionForm>
        </div>

        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight">Despachados (7 dias)</h2>
          {!sent.length ? (
            <p className="mt-4 rounded-3xl border border-dashed border-lab-line p-5 text-center text-sm text-lab-muted">Nenhum envio nos últimos 7 dias.</p>
          ) : (
            <ul className="mt-4 divide-y divide-lab-line rounded-3xl border border-lab-line bg-lab-card">
              {sent.map((j) => (
                <li key={j.id} className="px-4 py-3 text-sm">
                  <span className="font-semibold">{j.qty}× {j.description}</span>
                  <span className="text-lab-muted">
                    {j.notes ? ` · ${j.notes}` : ""}
                    {j.deliveredAt ? ` · saiu ${day(j.deliveredAt.slice(0, 10))}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function JobCard({ j, today, stl }: { j: QueueJob; today: string; stl: StlInfo | null }) {
  const u = urgency(j.dueOn, today);
  const ch = j.channel ? salesChannel(j.channel, j.origin) : null;
  const next = NEXT[j.status];
  const ml = mlLinks(j.notes);
  const shownNotes = j.notes?.replace(/\s*·\s*MLB-\d+/g, "").trim();
  return (
    <li className={`rounded-3xl border bg-lab-card p-4 ${u === "atrasado" || u === "hoje" ? "border-coral" : "border-lab-line"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${BADGE[u]}`}>{urgencyLabel(j.dueOn, today)}</span>
        {ch && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-lab-muted">
            <span className={`h-2 w-2 rounded-full ${SALES_CHANNEL_DOT[ch]}`} aria-hidden />
            {SALES_CHANNEL_SHORT[ch]}
          </span>
        )}
        {j.dueOn && <span className="text-xs text-lab-muted">até {day(j.dueOn)}</span>}
      </div>
      <p className="mt-2 font-semibold leading-snug">
        {j.qty}× {j.description}
      </p>
      {shownNotes && <p className="mt-1 text-sm text-lab-text/80">{shownNotes}</p>}
      {(ml.sale || ml.listing || stl) && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
          {ml.sale && (
            <a href={ml.sale} target="_blank" rel="noopener" className="text-brand hover:underline">
              Imprimir etiqueta ↗
            </a>
          )}
          {ml.listing && (
            <a href={ml.listing} target="_blank" rel="noopener" className="text-brand hover:underline">
              Ver anúncio ↗
            </a>
          )}
          {stl && (
            <Link href={`/produto/${stl.slug}`} target="_blank" className="text-lab-muted hover:text-lab-text hover:underline">
              Fotos no site ↗
            </Link>
          )}
        </div>
      )}
      <p className="mt-1 text-xs text-lab-muted">
        {j.printMinutes ? `${fmtMinutes(j.printMinutes)} de máquina` : "Tempo de impressão não cadastrado"}
        {j.grams > 0 && ` · ${j.grams} g`}
      </p>
      {stl && (
        <div className="mt-3 rounded-2xl bg-lab-soft p-3">
          <p className="text-xs font-medium text-lab-muted">
            Arquivo{stl.files.length > 1 ? "s" : ""} de impressão · {stl.product}
          </p>
          {!stl.exact && (
            <p className="mt-1 rounded-lg bg-coral/10 px-2 py-1 text-xs font-semibold text-coral">
              Produto deduzido pelo nome. Confira no anúncio antes de imprimir (cole o link do anúncio em Editar para ficar exato).
            </p>
          )}
          <ul className="mt-1.5 space-y-1.5">
            {stl.files.map((f) => (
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
      <div className="mt-3 flex flex-wrap gap-2">
        {next && (
          <ActionForm action={moveQueueJob} submit={next} variant={j.status === "pronto" ? "primary" : "ghost"}>
            <input type="hidden" name="id" value={j.id} />
          </ActionForm>
        )}
        {j.status === "fila" && (
          <ActionForm action={removeQueueJob} submit="Tirar da fila" variant="danger">
            <input type="hidden" name="id" value={j.id} />
          </ActionForm>
        )}
        <details className="w-full">
          <summary className="cursor-pointer text-xs font-medium text-lab-muted hover:text-lab-text">Editar observação / anúncio</summary>
          <ActionForm action={editQueueNotes} submit="Salvar" variant="ghost" className="mt-2 space-y-2">
            <input type="hidden" name="id" value={j.id} />
            <Field label="Observação" name="notes" defaultValue={shownNotes ?? ""} />
            <Field label="Link do anúncio" name="listing" defaultValue={ml.listing ?? ""} placeholder="Cole o link ou o MLB…" />
          </ActionForm>
        </details>
      </div>
    </li>
  );
}

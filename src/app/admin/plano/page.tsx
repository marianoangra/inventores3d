import type { Metadata } from "next";
import ActionForm from "@/components/lab/ActionForm";
import { card, Field, Select, TextArea } from "@/components/admin/fields";
import { listTasks, type Task, requireOwner } from "@/lib/admin/data";
import { addTask, setTask } from "../actions";

export const metadata: Metadata = { title: "Plano" };

const CHANNELS: [string, string][] = [
  ["", "Nenhum"],
  ["ml", "Mercado Livre"],
  ["shopee", "Shopee"],
  ["facebook", "Facebook"],
  ["site", "Site"],
  ["parceiros", "Parceiros"],
  ["todos", "Todos os canais"],
];
const channelName = (c: string | null) => CHANNELS.find(([v]) => v === c)?.[1] ?? null;

export default async function Plano() {
  await requireOwner();
  const tasks = await listTasks();
  const open = tasks.filter((t) => t.status === "aberta");
  const mine = open.filter((t) => t.who === "voce");
  const agent = open.filter((t) => t.who === "agente");
  const closed = tasks.filter((t) => t.status !== "aberta");

  return (
    <div className="space-y-12">
      <header>
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Plano</h1>
        <p className="mt-2 max-w-2xl text-lab-muted">
          O que falta para a próxima venda sair, em ordem. Uma parte só você faz, porque depende da impressora, do celular ou do bolso. A outra o agente faz quando você pedir na conversa com o Claude.
        </p>
      </header>

      <section className="grid gap-10 lg:grid-cols-2 lg:gap-12">
        <TaskList title="Com você" empty="Nada com você agora." tasks={mine} />
        <TaskList title="Com o agente" empty="Nada com o agente agora." tasks={agent} />
      </section>

      <section className="grid gap-10 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-12">
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight">Adicionar ao plano</h2>
          <ActionForm action={addTask} submit="Adicionar ao plano" resetOnOk className={`${card} mt-4 space-y-4`}>
            <Field label="O que precisa ser feito" name="title" required placeholder="Imprimir 10 chaveiros para amostra" />
            <TextArea label="Detalhe" name="detail" placeholder="Opcional" />
            <div className="grid grid-cols-2 gap-3">
              <Select label="Quem faz" name="who" defaultValue="voce" options={[["voce", "Você"], ["agente", "O agente"]]} />
              <Select label="Canal" name="channel" defaultValue="" options={CHANNELS} />
            </div>
          </ActionForm>
        </div>

        {closed.length > 0 && (
          <details>
            <summary className="cursor-pointer font-display text-2xl font-extrabold tracking-tight">Encerradas ({closed.length})</summary>
            <ul className="mt-4 divide-y divide-lab-line border-y border-lab-line">
              {closed.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span className={t.status === "feita" ? "text-lab-muted line-through" : "text-lab-muted"}>
                    {t.title}
                    {t.status === "descartada" && " (descartada)"}
                  </span>
                  <ActionForm action={setTask} submit="Reabrir" variant="ghost">
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="status" value="aberta" />
                  </ActionForm>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
    </div>
  );
}

function TaskList({ title, empty, tasks }: { title: string; empty: string; tasks: Task[] }) {
  return (
    <div>
      <h2 className="font-display text-2xl font-extrabold tracking-tight">{title}</h2>
      {tasks.length === 0 ? (
        <p className="mt-4 text-lab-muted">{empty}</p>
      ) : (
        <ol className="mt-4 divide-y divide-lab-line border-y border-lab-line">
          {tasks.map((t) => (
            <li key={t.id} className="py-4">
              <p className="font-semibold">{t.title}</p>
              {t.detail && <p className="mt-1 text-sm leading-relaxed text-lab-muted">{t.detail}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {channelName(t.channel) && t.channel && <span className="mr-auto text-[13px] text-lab-muted">{channelName(t.channel)}</span>}
                <ActionForm action={setTask} submit="Marcar como feito" variant="ghost">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="status" value="feita" />
                </ActionForm>
                <ActionForm action={setTask} submit="Descartar" variant="ghost">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="status" value="descartada" />
                </ActionForm>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import Farm from "@/components/admin/Farm";
import CopyButton from "@/components/admin/CopyButton";
import { dec, int } from "@/components/admin/fields";
import { getWorkshop } from "@/lib/lab/data";
import { todayBR } from "@/lib/lab/results";
import { brl } from "@/lib/config";
import { farm, GOAL, ordersPerDay, PER_PRINTER, revenuePerMachineHour, STEPS, ticketOf } from "@/lib/admin/goal";
import { SALES_CHANNEL_DOT, SALES_CHANNEL_LABEL, summarize, type SalesChannel } from "@/lib/admin/channels";
import { briefing } from "@/lib/admin/briefing";
import { channelStats, daysAgo, listPartners, listSales, listTasks, listWaOrders, type StatChannel, requireOwner } from "@/lib/admin/data";

// o modelo de título do layout só vale para as páginas filhas; aqui o título vai completo
export const metadata: Metadata = { title: { absolute: "Painel | Sala de vendas" } };

const mil = (v: number) => (v >= 1000 ? `R$ ${int(v / 1000)} mil` : brl(v));

export default async function Painel() {
  await requireOwner();
  const today = todayBR();
  const [sales, workshop, stats, tasks, waOpen, partners] = await Promise.all([listSales(daysAgo(30, today)), getWorkshop(), channelStats(), listTasks(), listWaOrders("aberto"), listPartners()]);

  const { total, by } = summarize(sales);
  const f = farm(total.revenue);
  const owned = workshop.printers.length;
  const ticket = ticketOf(total.revenue, total.sales);
  const hours = workshop.settings.printHoursPerDay ?? 16;
  const perHour = revenuePerMachineHour(hours);
  const nextPerDay = f.next ? ordersPerDay(f.next.revenue, ticket.value) : null;

  // site pago online e site pelo WhatsApp dividem a mesma vitrine
  const rows: { key: SalesChannel; stat: StatChannel | null; sales: number; revenue: number }[] = [
    { key: "ml", stat: "ml", sales: by.ml.sales, revenue: by.ml.revenue },
    { key: "shopee", stat: "shopee", sales: by.shopee.sales, revenue: by.shopee.revenue },
    { key: "facebook", stat: "facebook", sales: by.facebook.sales, revenue: by.facebook.revenue },
    { key: "site", stat: "site", sales: by.site.sales + by.whatsapp.sales, revenue: Math.round((by.site.revenue + by.whatsapp.revenue) * 100) / 100 },
    ...(by.amazon.sales ? [{ key: "amazon" as const, stat: null, sales: by.amazon.sales, revenue: by.amazon.revenue }] : []),
    ...(by.direto.sales ? [{ key: "direto" as const, stat: null, sales: by.direto.sales, revenue: by.direto.revenue }] : []),
  ];
  const label = (k: SalesChannel) => (k === "site" ? "Site" : SALES_CHANNEL_LABEL[k]);

  const open = tasks.filter((t) => t.status === "aberta");
  const due = Math.round(partners.reduce((s, p) => s + p.due * 100, 0)) / 100;
  const active = partners.filter((p) => p.stage === "ativo" || p.stage === "postou").length;

  const text = briefing({
    today,
    revenue30: total.revenue,
    sales30: total.sales,
    printers: owned,
    channels: rows.map((r) => ({ label: label(r.key), sales: r.sales, revenue: r.revenue, listings: r.stat ? stats[r.stat].listings : null, visits: r.stat ? stats[r.stat].visits : null, adSpend: r.stat ? stats[r.stat].adSpend : 0 })),
    openWa: waOpen.length,
    partners: partners.length,
    activePartners: active,
    commissionDue: due,
    tasks: open.map((t) => ({ title: t.title, who: t.who })),
  });

  return (
    <div className="space-y-14">
      <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
        <div>
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">Rumo aos {mil(GOAL.monthly)} por mês</h1>
          <p className="mt-3 max-w-xl text-lab-muted">
            São {GOAL.printers} impressoras faturando {mil(PER_PRINTER)} cada. Cada quadrado é uma impressora e enche conforme as vendas dos últimos 30 dias.
          </p>
          <div className="mt-7 max-w-2xl">
            <Farm cells={f.cells} owned={owned} label={`Suas vendas dos últimos 30 dias ocupam ${dec(f.filled, 2)} de ${GOAL.printers} impressoras. Você tem ${owned}.`} />
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-lab-muted">
              <li className="flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded border-2 border-lab-text" /> impressora que você tem
              </li>
              <li className="flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded border border-dashed border-lab-muted/60" /> impressora a comprar
              </li>
              <li className="flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded bg-lime" /> ocupada por pedido
              </li>
            </ul>
          </div>
        </div>

        <dl className="space-y-5 lg:pt-3">
          <div>
            <dt className="text-sm text-lab-muted">Faturado nos últimos 30 dias</dt>
            <dd className="font-display text-4xl font-extrabold tabular-nums tracking-tight">{brl(total.revenue)}</dd>
            <dd className="mt-1 text-sm text-lab-muted">
              {total.sales === 0 ? "Nenhuma venda lançada ainda." : `${int(total.sales)} ${total.sales === 1 ? "venda" : "vendas"}, ${int(total.units)} ${total.units === 1 ? "peça" : "peças"}.`}{" "}
              {ticket.measured ? `Ticket médio de ${brl(ticket.value)}.` : `Com menos de 3 vendas, as contas usam ticket de ${brl(ticket.value)}.`}
            </dd>
          </div>
          <div className="border-t border-lab-line pt-5">
            <dt className="text-sm text-lab-muted">Impressoras que as vendas ocupam</dt>
            <dd className="font-display text-2xl font-extrabold tabular-nums">
              {f.filled < 1 ? `${dec(f.filled * 100)}%` : dec(f.filled)} <span className="text-base font-semibold text-lab-muted">{f.filled < 1 ? "de uma impressora" : "impressoras"}</span>
            </dd>
            {owned > 0 && <dd className="mt-1 text-sm text-lab-muted">Você tem {owned === 1 ? "1 impressora" : `${owned} impressoras`}.</dd>}
            {owned === 0 && (
              <dd className="mt-1 text-sm text-lab-muted">
                Cadastre sua impressora em{" "}
                <Link href="/lab/oficina" className="font-semibold text-brand">
                  Minha oficina
                </Link>
                .
              </dd>
            )}
          </div>
          {f.next && nextPerDay !== null && (
            <div className="border-t border-lab-line pt-5">
              <dt className="text-sm text-lab-muted">Próximo degrau</dt>
              <dd className="font-display text-2xl font-extrabold">
                {f.next.printers} {f.next.printers === 1 ? "impressora cheia" : "impressoras cheias"}
              </dd>
              <dd className="mt-1 text-sm text-lab-muted">
                {brl(f.next.revenue)} por mês, perto de {dec(nextPerDay)} {nextPerDay < 1.5 ? "pedido" : "pedidos"} por dia. Faltam {brl(f.next.missing)}.
              </dd>
            </div>
          )}
          {perHour !== null && (
            <div className="border-t border-lab-line pt-5">
              <dt className="text-sm text-lab-muted">O que cada máquina precisa render</dt>
              <dd className="font-display text-2xl font-extrabold tabular-nums">{brl(perHour)} por hora</dd>
              <dd className="mt-1 text-sm text-lab-muted">Com {dec(hours)} horas ligada por dia. Produto que rende menos que isso por hora de impressão não cabe na fazenda.</dd>
            </div>
          )}
        </dl>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold tracking-tight">A escada até as {GOAL.printers}</h2>
        <p className="mt-1 max-w-2xl text-lab-muted">Compre a próxima impressora só quando as que você tem passarem de 70% de ocupação por duas semanas seguidas. Assim é a venda que paga a máquina.</p>
        <ol className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-5">
          {STEPS.map((n) => {
            const revenue = n * PER_PRINTER;
            const reached = total.revenue >= revenue;
            const perDay = ordersPerDay(revenue, ticket.value);
            const here = f.next?.printers === n;
            return (
              <li key={n} className={`border-t-[3px] pt-3 ${reached ? "border-mint" : here ? "border-brand" : "border-lab-line"}`}>
                <p className="font-display text-xl font-extrabold tabular-nums">
                  {n} {n === 1 ? "impressora" : "impressoras"}
                </p>
                <p className="text-sm text-lab-muted">{mil(revenue)} por mês</p>
                {perDay !== null && <p className="text-sm text-lab-muted">{int(Math.ceil(perDay))} {Math.ceil(perDay) === 1 ? "pedido" : "pedidos"} por dia</p>}
                {reached ? <p className="mt-1 text-sm font-semibold text-mint">Alcançado</p> : here ? <p className="mt-1 text-sm font-semibold text-brand">É o degrau de agora</p> : null}
              </li>
            );
          })}
        </ol>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl font-extrabold tracking-tight">Onde a venda entra</h2>
          <Link href="/admin/canais" className="text-sm font-semibold text-brand">
            Atualizar anúncios e visitas
          </Link>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-[15px]">
            <thead className="text-[13px] text-lab-muted">
              <tr className="border-b border-lab-line">
                <th className="py-2.5 pr-4 font-medium">Canal</th>
                <th className="py-2.5 pr-4 text-right font-medium">Vendas</th>
                <th className="py-2.5 pr-4 text-right font-medium">Faturado</th>
                <th className="py-2.5 pr-4 text-right font-medium">Anúncios</th>
                <th className="py-2.5 pr-4 text-right font-medium">Visitas em 30 dias</th>
                <th className="py-2.5 text-right font-medium">Vendas a cada 100 visitas</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {rows.map((r) => {
                const st = r.stat ? stats[r.stat] : null;
                const conv = st?.visits ? (r.sales / st.visits) * 100 : null;
                return (
                  <tr key={r.key} className="border-b border-lab-line">
                    <th scope="row" className="py-3 pr-4 font-semibold">
                      <span className={`mr-2.5 inline-block h-2.5 w-2.5 rounded-full ${SALES_CHANNEL_DOT[r.key]}`} />
                      {label(r.key)}
                    </th>
                    <td className="py-3 pr-4 text-right">{int(r.sales)}</td>
                    <td className="py-3 pr-4 text-right font-semibold">{brl(r.revenue)}</td>
                    <td className="py-3 pr-4 text-right">{st?.listings != null ? int(st.listings) : "sem número"}</td>
                    <td className="py-3 pr-4 text-right">{st?.visits != null ? int(st.visits) : "sem número"}</td>
                    <td className="py-3 text-right">{conv !== null ? dec(conv) : "sem número"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-10 lg:grid-cols-2 lg:gap-12">
        <div>
          <div className="flex items-end justify-between gap-3">
            <h2 className="font-display text-2xl font-extrabold tracking-tight">Fazer agora</h2>
            <Link href="/admin/plano" className="text-sm font-semibold text-brand">
              Ver o plano inteiro
            </Link>
          </div>
          {open.length === 0 ? (
            <p className="mt-4 text-lab-muted">
              Nada em aberto.{" "}
              <Link href="/admin/plano" className="font-semibold text-brand">
                Adicione o próximo passo
              </Link>
              .
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-lab-line border-y border-lab-line">
              {open.slice(0, 5).map((t) => (
                <li key={t.id} className="flex items-baseline justify-between gap-4 py-3">
                  <span className="font-medium">{t.title}</span>
                  <span className={`shrink-0 text-[13px] font-semibold ${t.who === "agente" ? "text-brand" : "text-lab-muted"}`}>{t.who === "agente" ? "com o agente" : "com você"}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight">Esperando você</h2>
          <ul className="mt-4 divide-y divide-lab-line border-y border-lab-line">
            <li className="flex items-baseline justify-between gap-4 py-3">
              <span className="font-medium">Pedidos abertos pelo WhatsApp</span>
              <Link href="/admin/vendas" className="shrink-0 font-semibold tabular-nums text-brand">
                {waOpen.length === 0 ? "nenhum" : `${int(waOpen.length)} para responder`}
              </Link>
            </li>
            <li className="flex items-baseline justify-between gap-4 py-3">
              <span className="font-medium">Comissão de parceiros a pagar</span>
              <Link href="/admin/parceiros" className="shrink-0 font-semibold tabular-nums text-brand">
                {brl(due)}
              </Link>
            </li>
            <li className="flex items-baseline justify-between gap-4 py-3">
              <span className="font-medium">Parceiros divulgando</span>
              <Link href="/admin/parceiros" className="shrink-0 font-semibold tabular-nums text-brand">
                {active} de {partners.length}
              </Link>
            </li>
          </ul>
          <div className="mt-6">
            <CopyButton text={text} label="Copiar resumo para o agente" />
            <p className="mt-2 max-w-sm text-[13px] text-lab-muted">Cole na conversa com o Claude. Ele recebe os números desta tela e continua de onde vocês pararam.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

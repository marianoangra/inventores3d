import type { Metadata } from "next";
import Link from "next/link";
import ActionForm from "@/components/lab/ActionForm";
import { card, Field, int, Select } from "@/components/admin/fields";
import { listParts } from "@/lib/lab/parts-data";
import { todayBR } from "@/lib/lab/results";
import { ALL_PRODUCTS as PRODUCTS } from "@/lib/products";
import { STORE, brl } from "@/lib/config";
import { SALES_CHANNEL_DOT, SALES_CHANNEL_LABEL, SALES_CHANNELS, salesChannel, summarize } from "@/lib/admin/channels";
import { daysAgo, listPartners, listSales, listWaOrders, type WaOrder, requireOwner } from "@/lib/admin/data";
import { addSale, closeWaOrder, loseWaOrder } from "../actions";

export const metadata: Metadata = { title: "Vendas" };

const when = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
const day = (d: string) => d.slice(8, 10) + "/" + d.slice(5, 7);

export default async function Vendas() {
  await requireOwner();
  const today = todayBR();
  const [sales, waOpen, partners, parts] = await Promise.all([listSales(daysAgo(30, today)), listWaOrders("aberto"), listPartners(), listParts()]);
  const { total } = summarize(sales);
  const names = [...new Set([...parts.map((p) => p.name), ...PRODUCTS.map((p) => p.name)])];
  const withCoupon = partners.filter((p) => p.stage !== "pausado");

  return (
    <div className="space-y-12">
      <header>
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Vendas</h1>
        <p className="mt-2 max-w-2xl text-lab-muted">
          Toda venda, de qualquer canal, entra aqui. É o mesmo caixa do Lab: o que você lança aqui aparece em Vendas e Resultados de lá, e a meta do painel é calculada em cima disto.
        </p>
      </header>

      {waOpen.length > 0 && (
        <section>
          <h2 className="font-display text-2xl font-extrabold tracking-tight">Pedidos abertos pelo WhatsApp</h2>
          <p className="mt-1 max-w-2xl text-lab-muted">A pessoa montou o pedido no site e abriu a conversa. Se a mensagem não chegou, chame você. Quando o pagamento entrar, marque como venda.</p>
          <ul className="mt-5 space-y-4">
            {waOpen.map((o) => (
              <WaCard key={o.id} o={o} />
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-10 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-12">
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight">Lançar venda</h2>
          <ActionForm action={addSale} submit="Lançar venda" resetOnOk className={`${card} mt-4 space-y-4`}>
            <Select label="Onde vendeu" name="where" defaultValue="ml" options={SALES_CHANNELS.map((c) => [c, SALES_CHANNEL_LABEL[c]])} />
            <Field label="O que vendeu" name="what" list="produtos" required placeholder="Comece a digitar o nome" hint="Se o nome bater com uma peça do Lab, custo e tempo de impressão entram juntos." />
            <datalist id="produtos">
              {names.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Quantidade" name="qty" defaultValue="1" inputMode="numeric" />
              <Field label="Preço de cada uma" name="price" required inputMode="decimal" placeholder="24,90" hint="O que o cliente pagou." />
            </div>
            <Field label="Dia da venda" name="soldOn" type="date" defaultValue={today} />
            {withCoupon.length > 0 && (
              <Select label="Veio de um parceiro?" name="partner" defaultValue="" options={[["", "Não"], ...withCoupon.map((p): [string, string] => [p.id, `${p.name} (${p.code})`])]} hint="A comissão é calculada e fica a pagar em Parceiros." />
            )}
            <label className="flex items-center gap-2.5 text-sm">
              <input type="checkbox" name="toQueue" defaultChecked className="h-4 w-4 accent-[var(--color-brand)]" />
              Pôr na fila de produção
            </label>
          </ActionForm>
          <p className="mt-3 text-[13px] text-lab-muted">
            Pedidos pagos por Pix ou cartão no site entram em{" "}
            <Link href="/lab/pedidos" className="font-semibold text-brand">
              Pedidos da loja
            </Link>
            .
          </p>
        </div>

        <div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-2xl font-extrabold tracking-tight">Últimos 30 dias</h2>
            <p className="text-sm text-lab-muted tabular-nums">
              {int(total.sales)} {total.sales === 1 ? "venda" : "vendas"}, {brl(total.revenue)}
            </p>
          </div>
          {sales.length === 0 ? (
            <p className="mt-4 rounded-3xl border border-dashed border-lab-line p-6 text-lab-muted">Nenhuma venda lançada nos últimos 30 dias. Lance a primeira ao lado, mesmo que seja antiga: muda o dia da venda.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-[15px]">
                <thead className="text-[13px] text-lab-muted">
                  <tr className="border-b border-lab-line">
                    <th className="py-2.5 pr-4 font-medium">Dia</th>
                    <th className="py-2.5 pr-4 font-medium">O que</th>
                    <th className="py-2.5 pr-4 font-medium">Canal</th>
                    <th className="py-2.5 pr-4 text-right font-medium">Qtd.</th>
                    <th className="py-2.5 text-right font-medium">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.slice(0, 100).map((s) => {
                    const c = salesChannel(s.channel, s.origin);
                    return (
                      <tr key={s.id} className="border-b border-lab-line">
                        <td className="py-3 pr-4 tabular-nums text-lab-muted">{day(s.soldOn)}</td>
                        <td className="py-3 pr-4 font-medium">{s.description}</td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${SALES_CHANNEL_DOT[c]}`} />
                          {SALES_CHANNEL_LABEL[c]}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums">{int(s.qty)}</td>
                        <td className="py-3 text-right font-semibold tabular-nums">{brl(s.qty * s.unitPrice)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-[13px] text-lab-muted">
            Para corrigir ou apagar uma venda, use{" "}
            <Link href="/lab/vendas" className="font-semibold text-brand">
              Vendas no Lab
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}

function WaCard({ o }: { o: WaOrder }) {
  const digits = o.whatsapp ? (o.whatsapp.startsWith("55") && o.whatsapp.length > 11 ? o.whatsapp : `55${o.whatsapp}`) : null;
  const zap = digits ? `https://wa.me/${digits}?text=${encodeURIComponent(`Oi${o.firstName ? `, ${o.firstName}` : ""}! Aqui é da ${STORE.name}. Vi que você montou o pedido #${o.code.replace(/^W-/, "")} no site. Posso te passar o frete e o Pix?`)}` : null;
  return (
    <li className={card}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-extrabold">
            #{o.code.replace(/^W-/, "")}
            {o.firstName && `, ${o.firstName}`}
          </p>
          <p className="text-[13px] text-lab-muted">
            {when(o.createdAt)}
            {o.city && `, ${o.city}`}, paga no {o.payMethod === "pix" ? "Pix" : "cartão"}
          </p>
        </div>
        <p className="font-display text-xl font-extrabold tabular-nums">
          {brl(o.total)} <span className="text-sm font-semibold text-lab-muted">+ frete</span>
        </p>
      </div>
      <ul className="mt-3 space-y-1 text-sm">
        {o.items.map((i, k) => (
          <li key={k} className="flex justify-between gap-4">
            <span>
              <b>{i.qty}×</b> {i.name}, {i.colorLabel}
              {i.note && <span className="ml-1.5 rounded bg-lime/40 px-1.5 text-ink">{i.note}</span>}
            </span>
            <span className="tabular-nums">{brl(i.unit * i.qty)}</span>
          </li>
        ))}
      </ul>
      {o.discount > 0 && (
        <p className="mt-2 text-sm text-lab-muted">
          Desconto de {brl(o.discount)}
          {o.coupon && (
            <>
              , com o cupom <b className="text-lab-text">{o.coupon}</b>
            </>
          )}
          .
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-lab-line pt-4">
        <ActionForm action={closeWaOrder} submit="Virou venda">
          <input type="hidden" name="id" value={o.id} />
        </ActionForm>
        <ActionForm action={loseWaOrder} submit="Não fechou" variant="ghost">
          <input type="hidden" name="id" value={o.id} />
        </ActionForm>
        {zap && (
          <a href={zap} target="_blank" rel="noopener noreferrer" className="ml-auto text-sm font-semibold text-mint">
            Chamar no WhatsApp
          </a>
        )}
      </div>
    </li>
  );
}

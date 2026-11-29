import type { Metadata } from "next";
import ActionForm from "@/components/lab/ActionForm";
import { dec, Field, int, TextArea } from "@/components/admin/fields";
import { todayBR } from "@/lib/lab/results";
import { brl } from "@/lib/config";
import { SALES_CHANNEL_DOT, summarize } from "@/lib/admin/channels";
import { channelStats, daysAgo, listSales, type StatChannel, requireOwner } from "@/lib/admin/data";
import { saveChannel } from "../actions";

export const metadata: Metadata = { title: "Canais" };

const INFO: Record<StatChannel, { name: string; panel: string; panelLabel: string; next: string }> = {
  ml: {
    name: "Mercado Livre",
    panel: "https://www.mercadolivre.com.br/anuncios/lista",
    panelLabel: "Abrir meus anúncios",
    next: "Aqui o problema é ser visto, não convencer. Enquanto a reputação não tiver cor, o anúncio fica no fundo da busca: são 10 vendas entregues no prazo para destravar. Foto real nos mais visitados, prazo de disponibilidade nos personalizados e despacho em 24 horas vêm antes de criar anúncio novo.",
  },
  shopee: {
    name: "Shopee",
    panel: "https://seller.shopee.com.br/portal/product/list/all",
    panelLabel: "Abrir a Central do Vendedor",
    next: "Anúncio sem venda e sem avaliação quase não aparece. As primeiras vendas saem mais barato com cupom da loja e preço de entrada do que com clique pago. Anúncio pago só continua se o faturado passar de 3,3 vezes o gasto, que é o ponto em que uma margem de 30% deixa de dar prejuízo.",
  },
  facebook: {
    name: "Facebook Marketplace",
    panel: "https://www.facebook.com/marketplace/you/selling",
    panelLabel: "Abrir meus classificados",
    next: "Vende para a região e não cobra taxa. O que fecha a venda é responder no Messenger em minutos. Poucos classificados novos por dia e um só por formato de produto, porque o Facebook barra o segundo como duplicata.",
  },
  site: {
    name: "Site",
    panel: "/lab/pedidos",
    panelLabel: "Abrir pedidos da loja",
    next: "É onde a margem fica inteira e onde o cupom de parceiro funciona, então todo parceiro manda gente para cá. Com Pix e cartão ligados, o pedido fecha sozinho de madrugada e no fim de semana.",
  },
};
const ORDER: StatChannel[] = ["ml", "shopee", "facebook", "site"];

export default async function Canais() {
  await requireOwner();
  const today = todayBR();
  const [sales, stats] = await Promise.all([listSales(daysAgo(30, today)), channelStats()]);
  const { by } = summarize(sales);

  return (
    <div className="space-y-12">
      <header>
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Canais</h1>
        <p className="mt-2 max-w-2xl text-lab-muted">
          Os marketplaces ainda não entregam estes números sozinhos. Copie anúncios ativos, visitas e gasto com anúncio pago do painel de cada um, de preferência toda segunda. As vendas vêm do que foi lançado em Vendas.
        </p>
      </header>

      <div className="divide-y divide-lab-line border-y border-lab-line">
        {ORDER.map((c) => {
          const st = stats[c];
          const info = INFO[c];
          const sold = c === "site" ? { sales: by.site.sales + by.whatsapp.sales, revenue: Math.round((by.site.revenue + by.whatsapp.revenue) * 100) / 100 } : by[c];
          const conv = st.visits ? (sold.sales / st.visits) * 100 : null;
          const back = st.adSpend > 0 ? sold.revenue / st.adSpend : null;
          return (
            <section key={c} className="grid gap-6 py-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
              <div>
                <h2 className="font-display text-2xl font-extrabold tracking-tight">
                  <span className={`mr-3 inline-block h-3 w-3 rounded-full align-middle ${SALES_CHANNEL_DOT[c]}`} />
                  {info.name}
                </h2>
                <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                  <div>
                    <dt className="text-[13px] text-lab-muted">Vendas em 30 dias</dt>
                    <dd className="font-display text-2xl font-extrabold tabular-nums">{int(sold.sales)}</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-lab-muted">Faturado</dt>
                    <dd className="font-display text-2xl font-extrabold tabular-nums">{brl(sold.revenue)}</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-lab-muted">Vendas a cada 100 visitas</dt>
                    <dd className="font-display text-2xl font-extrabold tabular-nums">{conv !== null ? dec(conv) : "sem visitas"}</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-lab-muted">Retorno do anúncio pago</dt>
                    <dd className={`font-display text-2xl font-extrabold tabular-nums ${back !== null && back < 3.3 ? "text-coral" : ""}`}>{back !== null ? `${dec(back)} vezes` : "sem gasto"}</dd>
                  </div>
                </dl>
                <p className="mt-5 max-w-xl text-[15px] leading-relaxed">{info.next}</p>
                <a href={info.panel} target={info.panel.startsWith("/") ? undefined : "_blank"} rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-brand">
                  {info.panelLabel}
                </a>
              </div>

              <ActionForm action={saveChannel} submit="Salvar números" className="space-y-3">
                <input type="hidden" name="channel" value={c} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Anúncios ativos" name="listings" defaultValue={st.listings} inputMode="numeric" />
                  <Field label="Visitas em 30 dias" name="visits" defaultValue={st.visits} inputMode="numeric" />
                </div>
                <Field label="Gasto com anúncio pago em 30 dias" name="adSpend" defaultValue={st.adSpend || ""} inputMode="decimal" placeholder="0,00" hint="Em reais. Deixe vazio se não anunciou." />
                <TextArea label="Anotação" name="note" defaultValue={st.note} rows={3} />
                {st.updatedAt && <p className="text-xs text-lab-muted">Atualizado em {new Date(st.updatedAt).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}.</p>}
              </ActionForm>
            </section>
          );
        })}
      </div>
    </div>
  );
}

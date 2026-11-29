import type { Metadata } from "next";
import ActionForm from "@/components/lab/ActionForm";
import CopyButton from "@/components/admin/CopyButton";
import { card, Field, int, Select, TextArea } from "@/components/admin/fields";
import { STORE, brl } from "@/lib/config";
import { partnerPath } from "@/lib/shop/coupon";
import { pitch } from "@/lib/admin/pitch";
import { KINDS, listPartners, PLATFORMS, STAGE_LABEL, STAGES, type Partner, type Stage, requireOwner } from "@/lib/admin/data";
import { addPartner, deletePartner, payCommissions, updatePartner } from "../actions";

export const metadata: Metadata = { title: "Parceiros" };

const PROFILE: Partial<Record<Partner["platform"], (h: string) => string>> = {
  instagram: (h) => `https://instagram.com/${h}`,
  tiktok: (h) => `https://tiktok.com/@${h}`,
  youtube: (h) => `https://youtube.com/@${h}`,
};
// do primeiro contato até vender: é uma sequência de verdade, por isso vai numerada
const FUNNEL: Stage[] = ["lista", "contatado", "respondeu", "amostra", "postou", "ativo"];
const pct = (n: number) => `${String(n).replace(".", ",")}%`;

export default async function Parceiros() {
  await requireOwner();
  const partners = await listPartners();
  const due = Math.round(partners.reduce((s, p) => s + p.due * 100, 0)) / 100;
  const revenue = Math.round(partners.reduce((s, p) => s + p.revenue * 100, 0)) / 100;
  const clicks30 = partners.reduce((s, p) => s + p.clicks30, 0);
  // quem está mais perto de vender aparece primeiro; pausados por último
  const rank = (s: Stage) => (s === "pausado" ? -1 : STAGES.indexOf(s));
  const sorted = [...partners].sort((a, b) => rank(b.stage) - rank(a.stage) || b.revenue - a.revenue);

  return (
    <div className="space-y-12">
      <header>
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Parceiros</h1>
        <p className="mt-2 max-w-2xl text-lab-muted">
          Influenciadores, afiliados, confeitarias e revendas. Cada um ganha um cupom, que também é um link para a loja. Quem compra com ele recebe desconto, e a comissão do parceiro fica anotada aqui. Você não paga nada adiantado.
        </p>
      </header>

      <section>
        <ol className="grid grid-cols-3 gap-x-4 gap-y-5 sm:grid-cols-6">
          {FUNNEL.map((st, i) => {
            const n = partners.filter((p) => p.stage === st).length;
            return (
              <li key={st} className={`border-t-[3px] pt-2.5 ${n ? "border-brand" : "border-lab-line"}`}>
                <p className="font-display text-3xl font-extrabold tabular-nums">{n}</p>
                <p className="text-[13px] text-lab-muted">
                  {i + 1}. {STAGE_LABEL[st]}
                </p>
              </li>
            );
          })}
        </ol>
        <p className="mt-5 text-sm text-lab-muted tabular-nums">
          {int(clicks30)} {clicks30 === 1 ? "clique" : "cliques"} nos links em 30 dias. {brl(revenue)} vendidos com cupom. {brl(due)} de comissão a pagar.
        </p>
      </section>

      <section className="grid gap-10 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-12">
        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight">Cadastrar parceiro</h2>
          <ActionForm action={addPartner} submit="Cadastrar parceiro" resetOnOk className={`${card} mt-4 space-y-4`}>
            <Field label="Nome" name="name" required placeholder="Maria Souza" />
            <div className="grid grid-cols-2 gap-3">
              <Select label="Tipo" name="kind" defaultValue="influenciador" options={Object.entries(KINDS)} />
              <Select label="Onde está" name="platform" defaultValue="instagram" options={Object.entries(PLATFORMS)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Perfil" name="handle" placeholder="@docesdamaria" />
              <Field label="Seguidores" name="followers" inputMode="numeric" placeholder="12000" />
            </div>
            <Field label="Assunto do perfil" name="niche" placeholder="Confeitaria, festa infantil…" />
            <Field label="Contato" name="contact" placeholder="WhatsApp ou e-mail" />
            <Field label="Cupom" name="code" placeholder="MARIA" hint="Vazio = criado a partir do perfil. Depois de cadastrado não muda, porque o link já estará circulando." />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Desconto para o cliente" name="discount" defaultValue="10" inputMode="decimal" hint="Em %." />
              <Field label="Comissão do parceiro" name="commission" defaultValue="10" inputMode="decimal" hint="Em %, sobre os produtos." />
            </div>
            <TextArea label="Anotações" name="notes" placeholder="O que combinaram, qual peça vai de amostra…" />
          </ActionForm>
        </div>

        <div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight">Quem está na lista</h2>
          {sorted.length === 0 ? (
            <p className="mt-4 rounded-3xl border border-dashed border-lab-line p-6 text-lab-muted">
              Ninguém cadastrado ainda. Comece por perfis de 5 a 50 mil seguidores de confeitaria, festa infantil e lembrancinhas: respondem mais e aceitam peça em troca de divulgação.
            </p>
          ) : (
            <ul className="mt-4 space-y-4">
              {sorted.map((p) => (
                <PartnerCard key={p.id} p={p} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function PartnerCard({ p }: { p: Partner }) {
  const link = `${STORE.url}${partnerPath(p.code)}`;
  const profile = p.handle && PROFILE[p.platform]?.(p.handle);
  const message = pitch({ name: p.name, code: p.code, discountPct: p.discountPct, commissionPct: p.commissionPct, kind: p.kind });
  return (
    <li className={`${card} ${p.stage === "pausado" ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-lg font-extrabold">{p.name}</p>
          <p className="text-[13px] text-lab-muted">
            {KINDS[p.kind]}, {PLATFORMS[p.platform]}
            {p.handle && (
              <>
                {" "}
                {profile ? (
                  <a href={profile} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand">
                    @{p.handle}
                  </a>
                ) : (
                  `@${p.handle}`
                )}
              </>
            )}
            {p.followers !== null && `, ${int(p.followers)} seguidores`}
            {p.niche && `, ${p.niche}`}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${p.stage === "ativo" || p.stage === "postou" ? "bg-mint/15 text-mint" : p.stage === "pausado" ? "bg-lab-soft text-lab-muted" : "bg-brand/10 text-brand"}`}>{STAGE_LABEL[p.stage]}</span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-[13px] text-lab-muted">Cliques no link</dt>
          <dd className="font-semibold tabular-nums">{int(p.clicks)}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-lab-muted">Vendas com cupom</dt>
          <dd className="font-semibold tabular-nums">{int(p.orders)}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-lab-muted">Vendido</dt>
          <dd className="font-semibold tabular-nums">{brl(p.revenue)}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-lab-muted">Comissão a pagar</dt>
          <dd className={`font-semibold tabular-nums ${p.due > 0 ? "text-coral" : ""}`}>{brl(p.due)}</dd>
        </div>
      </dl>

      <div className="mt-4 rounded-2xl bg-lab-soft px-4 py-3 text-sm">
        <p>
          Cupom <b>{p.code}</b>: {pct(p.discountPct)} para o cliente, {pct(p.commissionPct)} para o parceiro.
        </p>
        <p className="mt-0.5 break-all text-lab-muted">{link}</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <CopyButton text={link} label="Copiar link" />
        <CopyButton text={message} label="Copiar mensagem de convite" />
        {p.due > 0 && (
          <ActionForm action={payCommissions} submit={`Marcar ${brl(p.due)} como pago`} variant="ghost">
            <input type="hidden" name="id" value={p.id} />
          </ActionForm>
        )}
      </div>

      <details className="mt-4 border-t border-lab-line pt-3">
        <summary className="cursor-pointer text-sm font-semibold text-brand">Mudar estágio, percentuais e anotações</summary>
        <ActionForm action={updatePartner} submit="Salvar parceiro" className="mt-4 space-y-4">
          <input type="hidden" name="id" value={p.id} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Estágio" name="stage" defaultValue={p.stage} options={STAGES.map((s) => [s, STAGE_LABEL[s]])} hint="Pausado desliga o cupom." />
            <Field label="Seguidores" name="followers" defaultValue={p.followers} inputMode="numeric" />
            <Field label="Desconto para o cliente (%)" name="discount" defaultValue={p.discountPct} inputMode="decimal" />
            <Field label="Comissão do parceiro (%)" name="commission" defaultValue={p.commissionPct} inputMode="decimal" />
            <Field label="Assunto do perfil" name="niche" defaultValue={p.niche} />
            <Field label="Contato" name="contact" defaultValue={p.contact} />
          </div>
          <TextArea label="Anotações" name="notes" defaultValue={p.notes} rows={3} />
        </ActionForm>
        {p.orders === 0 && (
          <ActionForm action={deletePartner} submit="Excluir parceiro" variant="danger" className="mt-3">
            <input type="hidden" name="id" value={p.id} />
          </ActionForm>
        )}
      </details>
    </li>
  );
}

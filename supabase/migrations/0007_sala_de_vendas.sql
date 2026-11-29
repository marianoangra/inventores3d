-- Sala de vendas (/admin): parceiros com cupom, pedidos do WhatsApp, números dos canais e plano de ação.
-- Tabelas novas são só do servidor (service role): RLS ligado e SEM policy = ninguém logado lê nem escreve.

-- De onde veio a venda direta (site, WhatsApp, Facebook…). Detalha o canal "direto" do Lab; null = não informado.
alter table public.sales add column if not exists origin text;
alter table public.sales drop constraint if exists sales_origin_check;
alter table public.sales add constraint sales_origin_check check (origin is null or origin in ('site', 'whatsapp', 'facebook', 'instagram', 'outro'));

-- Parceiros (influenciadores, afiliados, revendas): cada um tem um cupom, que também é o link /c/CUPOM.
create table if not exists public.admin_partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  handle text,
  platform text not null default 'instagram' check (platform in ('instagram', 'tiktok', 'youtube', 'facebook', 'whatsapp', 'outro')),
  kind text not null default 'influenciador' check (kind in ('influenciador', 'afiliado', 'revenda', 'empresa')),
  followers int check (followers is null or followers >= 0),
  niche text,
  contact text,
  code text not null unique check (code ~ '^[A-Z0-9]{3,16}$'),
  discount_pct numeric not null default 10 check (discount_pct between 0 and 30),
  commission_pct numeric not null default 10 check (commission_pct between 0 and 50),
  stage text not null default 'lista' check (stage in ('lista', 'contatado', 'respondeu', 'amostra', 'postou', 'ativo', 'pausado')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_partner_clicks (
  id bigint generated always as identity primary key,
  partner_id uuid not null references public.admin_partners on delete cascade,
  path text,
  created_at timestamptz not null default now()
);
create index if not exists admin_partner_clicks_idx on public.admin_partner_clicks (partner_id, created_at desc);

-- Comissão de cada pedido que usou o cupom. order_ref = código do pedido (site, WhatsApp) ou M-… (lançado à mão).
create table if not exists public.admin_partner_orders (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.admin_partners on delete cascade,
  order_ref text not null unique,
  source text not null check (source in ('site', 'whatsapp', 'manual')),
  base numeric not null check (base >= 0),
  commission numeric not null check (commission >= 0),
  status text not null default 'a_pagar' check (status in ('a_pagar', 'paga', 'cancelada')),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists admin_partner_orders_idx on public.admin_partner_orders (partner_id, status);

-- Pedido montado no site e enviado pelo WhatsApp (antes não ficava registrado em lugar nenhum).
create table if not exists public.store_wa_orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  items jsonb not null,
  subtotal numeric not null check (subtotal >= 0),
  discount numeric not null default 0 check (discount >= 0),
  coupon text,
  coupon_discount numeric not null default 0 check (coupon_discount >= 0),
  total numeric not null check (total >= 0),
  pay_method text not null check (pay_method in ('pix', 'cartao')),
  first_name text,
  whatsapp text,
  city text,
  status text not null default 'aberto' check (status in ('aberto', 'fechado', 'perdido')),
  ip text,
  closed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists store_wa_orders_status_idx on public.store_wa_orders (status, created_at desc);
create index if not exists store_wa_orders_ip_idx on public.store_wa_orders (ip, created_at);

-- Cupom no pedido pago pelo site. `discount` continua sendo o desconto total (cupom + Pix).
alter table public.store_orders add column if not exists coupon text;
alter table public.store_orders add column if not exists coupon_discount numeric not null default 0;

-- Números de vitrine de cada canal, atualizados à mão (os marketplaces não dão isso por API ainda).
create table if not exists public.admin_channel_stats (
  channel text primary key check (channel in ('ml', 'shopee', 'facebook', 'site')),
  listings int check (listings is null or listings >= 0),
  visits_30d int check (visits_30d is null or visits_30d >= 0),
  ad_spend_30d numeric not null default 0 check (ad_spend_30d >= 0),
  note text,
  updated_at timestamptz not null default now()
);
insert into public.admin_channel_stats (channel, listings, visits_30d, ad_spend_30d, note, updated_at) values
  ('ml', 191, 54, 0, 'Visitas medidas em 29/11: só 27 anúncios tiveram visita, quase tudo em Natal.', '2026-11-29T12:00:00-03:00'),
  ('shopee', 183, null, 0, 'R$ 15 depositados em 29/11 para 2 anúncios pagos. Anote aqui o gasto quando o saldo acabar.', '2026-11-29T12:00:00-03:00'),
  ('facebook', 28, null, 0, 'Classificados no perfil pessoal. O Facebook barra o segundo produto do mesmo formato.', '2026-11-29T12:00:00-03:00'),
  ('site', 211, null, 0, 'Pagamento no site desligado: o pedido fecha pelo WhatsApp.', '2026-11-29T12:00:00-03:00')
on conflict (channel) do nothing;

-- Plano de ação: o que cada um faz para a venda acontecer.
create table if not exists public.admin_tasks (
  id uuid primary key default gen_random_uuid(),
  seed_key text unique,
  title text not null,
  detail text,
  who text not null default 'voce' check (who in ('voce', 'agente')),
  channel text,
  status text not null default 'aberta' check (status in ('aberta', 'feita', 'descartada')),
  sort int not null default 100,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
insert into public.admin_tasks (seed_key, title, detail, who, channel, sort) values
  ('fotos-reais', 'Imprimir e fotografar os 5 produtos mais visitados', 'Chaveiro com nome, cortador árvore de Natal, carimbo Feliz Natal, cortador bola de Natal e kit 6 toppers. Foto real no lugar do render nos três canais. Sem a peça na mão também não dá para mandar amostra a parceiro.', 'voce', 'todos', 10),
  ('despacho-24h', 'Despachar toda venda em até 24 horas', 'A primeira venda do Mercado Livre saiu com atraso. Vendas entregues no prazo são o que dá cor à reputação.', 'voce', 'ml', 20),
  ('prazo-personalizados', 'Preencher o prazo de disponibilidade nos personalizados do Mercado Livre', 'Concorrentes de chaveiro com nome usam 5 a 7 dias. O campo está vazio em todos os anúncios.', 'agente', 'ml', 30),
  ('shopee-plaquinha', 'Corrigir a plaquinha pet na Shopee até 09/12', 'Tirar "Telefone" do título e borrar o número na foto. Depois do prazo a Shopee remove o anúncio.', 'agente', 'shopee', 40),
  ('lista-parceiros', 'Listar 20 perfis para parceria e cadastrar em Parceiros', 'Confeitaria e festa infantil (cortadores, toppers, carimbos), mães e lembrancinhas (chaveiros com nome), setup gamer (suportes). Perfis de 5 a 50 mil seguidores respondem mais e aceitam permuta.', 'agente', 'parceiros', 50),
  ('abordagem-parceiros', 'Mandar a mensagem de parceria para os 10 primeiros', 'A mensagem pronta está em cada parceiro, com o cupom e o link dele. Mude o estágio para "Contatado" depois de enviar.', 'voce', 'parceiros', 60),
  ('shopee-ads', 'Ler o resultado dos R$ 15 de anúncio na Shopee', 'Quando o saldo acabar: anotar gasto e vendas em Canais. Só recarregar se o retorno passar de 3,3 vezes o gasto.', 'voce', 'shopee', 70),
  ('pagamento-site', 'Ligar Pix e cartão no site', 'Colar as 3 chaves do Asaas na Vercel. O cupom já funciona pelo WhatsApp, mas Pix automático fecha mais venda de madrugada e no fim de semana.', 'voce', 'site', 80),
  ('b2b-regiao', 'Levar kit amostra a 10 confeitarias e buffets da região', 'Cachoeira Paulista, Lorena e Cruzeiro. Lembrancinha e cortador personalizado vendem em quantidade e recompram. Cadastre cada um como parceiro do tipo Empresa.', 'voce', 'parceiros', 90)
on conflict (seed_key) do nothing;

alter table public.admin_partners enable row level security;
alter table public.admin_partner_clicks enable row level security;
alter table public.admin_partner_orders enable row level security;
alter table public.store_wa_orders enable row level security;
alter table public.admin_channel_stats enable row level security;
alter table public.admin_tasks enable row level security;
revoke all on public.admin_partners, public.admin_partner_clicks, public.admin_partner_orders, public.store_wa_orders, public.admin_channel_stats, public.admin_tasks from anon, authenticated;

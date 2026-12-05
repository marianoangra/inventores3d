-- Fotos reais dos produtos: a ideia é fotografar cada produto UMA vez, quando sai da impressora.
-- Chave = slug do produto do site (ou "nome:<descrição normalizada>" quando a ordem não casa com um produto).
-- Só do servidor (service role): RLS ligado e SEM policy.
create table if not exists public.admin_product_photos (
  product_key text primary key,
  label text not null,
  taken_at timestamptz not null default now()
);
alter table public.admin_product_photos enable row level security;

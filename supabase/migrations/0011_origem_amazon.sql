-- Amazon como canal da sala de vendas: no Lab a venda fica em "direto" com origem "amazon".
alter table public.sales drop constraint if exists sales_origin_check;
alter table public.sales add constraint sales_origin_check check (origin is null or origin in ('site', 'whatsapp', 'facebook', 'instagram', 'outro', 'amazon'));

-- Identificação da visita no Google Analytics (client_id, session_id, gclid do anúncio) gravada no pedido.
-- O webhook do Asaas usa isso pra mandar a venda paga ao GA4 ligada à visita de origem.
alter table public.store_orders add column if not exists ga jsonb;

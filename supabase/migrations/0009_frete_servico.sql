-- Serviço de frete escolhido no checkout (cotação do Melhor Envio), ex.: "Correios PAC (8 dias úteis)".
-- null = tabela fixa por região (Melhor Envio desligado ou fora do ar na hora do pedido).
alter table public.store_orders add column if not exists shipping_service text;

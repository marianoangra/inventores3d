# Inventores 3D — estratégia de lançamento

## O que o mercado mostrou (nov/2026)
- **Articulados print-in-place dominam** brinquedo 3D: dragão, dino, cobra, axolote, polvo, capivara. Dino articulado R$25–45, cobra R$18–35 (ML/Shopee).
- **Chaveiro articulado** é o item de maior giro: anúncio a R$35 com 500+ vendas no ML; Shopee tem chaveiro a R$9,90–R$18.
- **O dragão genérico virou commodity**: no Etsy caiu de ~£14 (2023) pra ~£4,50 porque todo mundo imprime o mesmo arquivo. Briga de preço unitário em marketplace = margem zero.
- **O que segura preço**: personalizado (nome, foto/litofania), kits, cores premium (seda, galáxia, brilha no escuro: +20–30%).
- Taxas: Shopee leva ~R$13,50 de uma peça de R$45; ML Clássico ~R$11–13.

## Posicionamento
1. **Marketplace = vitrine/aquisição** (Shopee pro impulso barato, ML pra busca). Site = margem.
2. **No site não se vende unidade barata, se vende ticket**: kit 3 chaveiros, caixa surpresa, frete grátis acima de R$199, Pix −5%.
3. **Lembrancinha de festa (B2B2C) é a mina**: kit 10 = R$129,90, kit 30 = R$329,90. Custo de material de um chaveiro ≈ R$0,50–1. Buffets, escolas e mães de festa infantil compram em volume e recompram.
4. **Litofania com foto (R$149,90)**: presente emocional, ninguém compara preço.

## Regra de ouro: propriedade intelectual
- **NÃO** vender personagem licenciado (Banguela/Como Treinar seu Dragão, Labubu, Stitch, Pokémon, times de futebol). Vende, mas dá derrubada de anúncio e processo. A Bambu Lab fez acordo com a Pop Mart em mar/2026 e removeu todo Labubu do MakerWorld — a fiscalização apertou.
- Arquivos do MakerWorld são **uso pessoal** por padrão. Pra vender a peça impressa: comprar a **Commercial License Membership** do criador (ou usar modelos com licença comercial explícita / encomendar modelos originais).
- Antes de imprimir pra vender, guarde print da licença de cada modelo.

## Capacidade da X2D
- Volume ~256×256×260 mm: dragão 40 cm sai em diagonal/encolhido; ok.
- AMS = multicolor (até 25 filamentos): chaveiro com nome bicolor e articulados arco-íris sem troca manual.
- Bico duplo: suporte solúvel/menos desperdício nas trocas de cor (mais margem nos multicolor).
- Estratégia de fila: imprimir **placas cheias** (ex.: 12–20 chaveiros por placa) e manter **estoque pequeno dos 5 mais vendidos** nas 3 cores mais pedidas, pra despachar no dia seguinte.

## Próximos passos (em ordem)
1. Fotos reais dos 6 queridinhos (fundo branco + vídeo curto mexendo as juntas) → substituir as ilustrações.
2. Definir `NEXT_PUBLIC_WHATSAPP` na Vercel (número que recebe pedidos).
3. Integrar Mercado Pago Checkout Pro (Pix automático + cartão) quando o volume justificar sair do pedido-por-WhatsApp.
4. Subir os mesmos produtos em Shopee e ML com link pro site na bio/embalagem (cartão "compre de novo com 10% off").
5. Reels/TikTok: vídeo da junta mexendo + timelapse da impressora é o criativo que vende esse produto.
6. Prospectar 10 buffets infantis da região com kit amostra.

## Onde editar
- Produtos/preços/cores: `src/lib/products.ts`
- Frete grátis, desconto Pix, prazo, WhatsApp: `src/lib/config.ts`

## Lab (área logada grátis) — /lab
- No ar ESCONDIDO desde 18/11/2026: só entra quem tem o link. Design em `docs/superpowers/specs/2026-11-18-lab-area-logada-design.md`.
- **Lançar**: na Vercel, definir `NEXT_PUBLIC_LAB_PUBLICO=1` (mostra "Lab grátis" no topo e rodapé da loja) e `NEXT_PUBLIC_LAB_WHATSAPP_GROUP=<link do grupo>` (mostra o convite). Redeploy.
- **Login Google**: criar OAuth no Google Cloud + ativar no Supabase, depois `NEXT_PUBLIC_LAB_GOOGLE=1`.
- **E-mail do código**: o SMTP padrão do Supabase só entrega pra quem é do time — antes de lançar, configurar SMTP do Resend com inventores3d.com.br.
- Taxas Shopee/ML: `src/lib/lab/fees.ts` (atualizar `FEES_CHECKED_AT`). Aulas: `src/lib/lab/lessons.ts` (preencher `youtubeId`).
- Banco: `supabase/migrations/*.sql` aplicam sozinhas no build da Vercel; o teste de isolamento entre contas roda nas prévias (`scripts/rls-check.mjs`).

## Sala de vendas — /admin
- Só o dono entra (mesmo login do Lab; e-mail em `STORE_OWNER_EMAIL`). Design da meta em `src/lib/admin/goal.ts`: 60 impressoras, R$ 300 mil por mês, R$ 5 mil por impressora.
- **Painel**: cada quadrado é uma impressora e enche com o faturamento dos últimos 30 dias. **Vendas**: lança venda de qualquer canal (grava nas Vendas do Lab, com a origem) e mostra os pedidos abertos pelo WhatsApp. **Parceiros**: influenciador, afiliado, revenda ou empresa, cada um com cupom e link `/c/CUPOM`; comissão a pagar. **Canais**: anúncios, visitas e gasto com anúncio pago, digitados à mão. **Plano**: o que falta para a próxima venda.
- Cupom: desconto entra antes dos 5% do Pix; comissão é sobre os produtos já com desconto, sem frete. Regras em `src/lib/shop/coupon.ts`, conferência no banco em `src/lib/shop/coupon-data.ts`.
- Toda página do `/admin` chama `requireOwner()` antes de ler dados. Checar só no layout não basta: o Next manda os dados da página na resposta mesmo com 404.

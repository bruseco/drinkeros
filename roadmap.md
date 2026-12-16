- [x] Revisar ajuste de nomes extremos e fidelidade tipográfica da prévia dos oito certificados, sem publicar.

## Desconto do Sócio do Clube (set/2026)
- [x] Contagem dos 7 dias a partir da PRIMEIRA ENTRADA NO APP (mantido)
- [x] E-mail de boas-vindas do Clube explicando 80% -> 50% (janela inicia no 1o acesso)
- [x] E-mail de lembrete "80% acaba amanha"
- [x] Alinhar textos: e-mails de renovacao, VipLanding, VipLandingB, VipFloatingBanner
- [x] Aviso de 50% no app deixa de ser dispensado para sempre
- [x] Deixar claro que Classicos Destilados tem condicao propria (R$197)

## Demonstração segura do pós-compra RAND (set/2026)
- [x] Modo visual isolado em /rand/obrigado?demo=1, sem compras, dados, tracking ou concessão de acesso
- [x] Validar visualmente em mobile e desktop e confirmar ausência de chamadas sensíveis

## Demonstração Pacote Business (set/2026)
- [x] Atualizar e validar o novo design seguro de /rand/obrigado?demo=1, sem afetar o fluxo real
- [x] Simplificar o estado pré-revelação para faixa de processamento e vídeo, mantendo o pós-revelação aprovado
- [x] Destacar áudio e CTAs revelados, separar a vitrine e validar acessibilidade visual
- [x] Remover header pós-revelação (logo, selo, título e subtítulo) — página começa na faixa amarela com timer

- [x] Pós-compra RAND real: ancoragem "de R$2.288 por R$97" (R$2.288 = soma dos quatro cursos avulsos; R$797 é só o preço oficial no painel); cobrança R$97

## Instalação do carrinho (autorização de 12/12/2026)
- [x] Confirmar commit 742daa68 e ler documentação; não executar plano antifraude.
- [x] Aplicar 0008_multi_product_cart uma vez pelo runner normal, seguida da no-op autorizada 0009_sync_pending_multi_product_cart; ambas registradas no ledger, preservando as oito entradas anteriores.
- [x] Instalar somente cart-checkout, mercadopago-webhook, nibo-sync-payment, tom-financial-closing, rand-financial-closing e process-refund, com funções e helpers idênticos ao commit 742daa68.
- [x] Validar três tabelas com RLS, três RPCs exclusivas de service_role e SELECT somente do dono para pedidos/itens; enabled=false, GET 200 com version:1 e POST sem sessão 503 sem gerar pedido. Sem cobranças, ativação ou publicação.

## Instalação do catálogo de produtos (autorização de 16/12/2026)
- [x] Aplicar 0010_catalog20 uma vez, instalar somente cart-checkout e club-guest-checkout do commit 2691a157 e validar catalog20_enabled=false, preços e GET version:2 com catalog20.ready=true; sem ativação, publicação ou cobranças.

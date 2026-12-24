# Atribuição da Meta até a compra confirmada

## Problema e comportamento

Purchase já chega à Meta, mas o webhook usa apenas dados do perfil; perde o clique e o navegador originais. A mudança captura `fbc` somente a partir de um clique real ou cookie válido, preserva `fbp` existente e envia um contexto opcional junto à tentativa de pagamento. Não inventa identificadores para visitas orgânicas. A URL é limitada ao domínio de produção e não guarda query string nem fragmento.

O servidor salva esse contexto antes de solicitar o pagamento, associado à referência imutável do gateway. IP e agente do usuário vêm da requisição original do comprador, nunca da chamada do webhook. Os dados ficam em `payment_tracking_contexts`, com RLS e privilégios exclusivos do serviço; contextos com mais de sete dias não são usados, inclusive em renovações posteriores. Reenvios da mesma referência preservam o primeiro contexto.

Quando o pagamento é aprovado, o webhook recupera o contexto e enriquece o Purchase. Nome e e-mail usam o perfil com fallback aos dados já resolvidos do comprador; telefone continua usando o perfil disponível. Informação ausente continua ausente. Valores, moeda, concessões, identificador do evento e a trava `meta_capi_sent_at` permanecem no fluxo existente. Falhas de armazenamento/leitura do contexto não bloqueiam a compra. Dados de contato continuam normalizados e convertidos em hash no envio à Meta; IP, navegador, fbc e fbp seguem o formato específico da API.

A captura respeita a configuração existente de Pixel habilitado. O pós-compra `/rand/obrigado?demo=1` continua sem chamadas de pagamento/banco/tracking. Não foram reemitidas compras antigas, criados identificadores fictícios em produção, alterados anúncios ou criados públicos.

## Cobertura

- Checkout individual, incluindo RAND e ofertas do quiz: create-mp-payment.
- Clube com conta: create-mp-subscription.
- Clube sem conta, mensal e anual: club-guest-checkout/handler.
- Carrinho: cart-checkout.
- Confirmações: mercadopago-webhook e `_shared/metaCapi.ts`.

O ajuste de preparação do Checkout Pro do carrinho está separado em “Ajustar preparação do pagamento conjunto do carrinho”. Este trabalho adiciona atribuição, sem instalar ou presumir resolvida aquela falha.

## Instalação

1. Revisar e integrar esta alteração. Instalar primeiro `supabase/migrations/20261224120000_payment_tracking_contexts.sql` UMA VEZ e registrar a próxima migração Drizzle após a última aplicada. Não pré-registrar uma migração pendente e executar novamente.
2. Instalar SOMENTE create-mp-payment, create-mp-subscription, club-guest-checkout, cart-checkout e mercadopago-webhook, com os helpers atuais metaAttribution, metaTrackingContext e metaCapi. Não executar planos ou outras tarefas pendentes.
3. Verificar tabela, RLS, privilégios e instalação das funções por inspeção e leituras, sem criar cobranças, preferências, assinaturas, contas ou contextos artificiais em produção. Não reprocessar compras, emitir notas ou alterar acessos/acertos. Não mudar anúncios, Pixel configurado ou tokens.
4. Publicar a interface somente após a instalação do servidor. Clientes antigos sem contexto continuam aceitos.
5. Na próxima compra real, conferir a presença dos campos do contexto e a aceitação do Purchase na Meta, com o mesmo identificador de evento e o valor real. A correspondência e a atribuição à campanha não são garantidas pela simples aceitação do evento.

## Validação local

376 testes passaram, incluindo clique preservado entre páginas, ausência de identificadores inventados, exclusão de query/fragmentos e origens externas, modo demo isolado, tracking desabilitado, contexto original/idempotente, erro de tracking sem bloquear checkout, acesso apenas pelo serviço, prazo de sete dias e Purchase único após dois avisos concorrentes. O teste de envio usa Meta simulada e verifica valor/moeda reais, identificador estável, hash dos contatos, IP/navegador originais e fallback de nome. Compilação, TypeScript e Deno check das cinco funções passaram. Nenhuma compra ou cobrança foi gerada para validar esta mudança.

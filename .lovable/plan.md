# Melhorar o checkout de cartão no tráfego Meta

## Objetivo e limites

Implementar as três mudanças no pagamento único de `Checkout.tsx` e `QuizCheckout.tsx`. No Clube por assinatura, incluindo `GuestClubCheckout`, mudar somente a coleta e o envio do device ID.

Não alterar Meta Pixel/CAPI, os disparos e chaves de Purchase/InitiateCheckout, preços, descontos, cupons, concessão de acesso, webhooks, NIBO, `FiscalAddressDialog`, `/rand/obrigado`, autenticação ou PWA. Sem migrações e sem publicação automática. Testes sem cobranças, e-mails, leads ou eventos reais.

As mudanças fornecem sinais antifraude e evitam repetição imediata de cartão; não garantem aprovação. Não foi feita uma auditoria das taxas reais nem confirmado que o WebView é a causa das recusas.

## O que foi confirmado

- O checkout principal encaminha pagamento único para `create-mp-payment`; cartão do Clube segue para `create-mp-subscription`.
- `QuizCheckout` usa `create-mp-payment`, mantém tentativa própria e já tem uma ação `retry-payment` que só libera uma nova tentativa após conferir o estado anterior.
- `GuestClubCheckout` envia cartão para `/preapproval` por `club-guest-checkout`: mesmo o anual com cartão é assinatura. Portanto, não receberá o novo bloqueio de cartão nem o aviso com migração para Pix.
- Os três clientes não enviam explicitamente device ID. As chamadas de criação examinadas não incluem `X-meli-session-id`.
- `create-mp-payment` envia e-mail e identificação em `payer`, mas não envia `additional_info`.
- O checkout principal mantém o formulário após recusa e mostra um toast. O Quiz mostra o resultado e permite tentar novamente sem a espera solicitada.
- O RPC de funil instalado aceita nomes de eventos em texto e deduplica por página/evento/sessão; não precisa de mudança no banco para esses novos eventos.

## 1. Device ID e dados adicionais

Criar coleta compartilhada nos três checkouts:

- Carregar `https://www.mercadopago.com/v2/security.js` com `view="checkout"`, de modo idempotente, sem inserir cópias a cada remontagem do formulário.
- Aproveitar script/identificador já presente, inclusive quando disponibilizado pelo SDK. A documentação informa que o SDK JS já coleta o device ID; a integração explícita deve evitar coleta duplicada.
- Ler `window.MP_DEVICE_SESSION_ID` no momento do envio, não guardar antecipadamente um valor vazio.
- Enviar `device_session_id` no body de criação de pagamento ou assinatura.
- Validar o identificador como dado opcional no servidor e encaminhar apenas um valor válido no header `X-meli-session-id` do POST de criação. Não enviar esse header nas consultas de status, conciliação ou ativação de conta.
- Se o script falhar ou o ID estiver ausente/inválido, emitir aviso no console e no servidor, mas continuar a compra sem espera obrigatória. Não registrar o ID completo, tokens, cartão ou dados pessoais nos logs.

Em `create-mp-payment`, montar `additional_info.items` a partir do produto e preço final já calculados pelo servidor: id, título, categoria válida do Mercado Pago, quantidade 1 e preço cobrado. Complementar `additional_info.payer` com nome/sobrenome disponíveis, sem inventar dados nem exigir novos campos. Manter o e-mail em `payer.email`; só duplicá-lo em `additional_info.payer` se o contrato oficial aceitar esse campo.

Em `create-mp-subscription` e `club-guest-checkout`, limitar a mudança ao device ID/header; não copiar campos de `/v1/payments` para `/preapproval`.

Referência: [recomendações oficiais de aprovação](https://www.mercadopago.com.br/developers/en/docs/checkout-api-payments/how-tos/improve-payment-approval?scope=prod).

## 2. Aviso de navegador interno

Aplicar somente ao checkout de pagamento único, principal e Quiz:

- Detectar `Instagram`, `FBAN`, `FBAV` e `FB_IAB` pelo user agent. Usar “Instagram” ou “Facebook” conforme a identificação para não orientar incorretamente o usuário.
- Mostrar aviso amarelo discreto no topo, sem bloquear o formulário: “Você está no navegador do Instagram. Pagamentos com cartão são aprovados com mais facilidade no navegador do seu celular.” No Facebook, substituir apenas o nome.
- “Abrir no navegador”: no Android tentar um intent para Chrome, com alternativa de instrução/copiar caso a abertura não seja suportada. No iOS, mostrar instrução curta para tocar nos ··· e escolher “Abrir no navegador externo”, com “Copiar link”. A abertura externa é uma tentativa, não uma garantia.
- Gerar o link a partir da URL atual completa, preservando caminho, parâmetros repetidos, UTMs, `fbclid`, `c`, `oferta` e fragmento. Não reconstruir a URL com uma lista limitada de parâmetros.
- “Pagar com Pix”: selecionar/remontar o Brick apenas com Pix, sem criar cobrança no clique e sem depender de acessar elementos internos do iframe. A geração ocorrerá no envio normal do formulário.
- Não copiar sessão autenticada ou tokens privados para a URL. O navegador externo não compartilha necessariamente login ou armazenamento com o WebView; preservar parâmetros não transfere esses dados.

Registrar três momentos no funil existente: aviso exibido, clique em abrir navegador e clique em Pix. Registrar também o clique em copiar link para avaliar a alternativa do iOS. Usar metadados limitados a origem/tipo de navegador, sistema e checkout, sem URL completa, e-mail ou device ID.

Adicionar os eventos correspondentes `project.*` à análise de visitas do Lovable, sem mexer nos trackers Meta. Deduplicar a exibição para não contar remontagens; o RPC existente já limita cada ação a uma ocorrência por sessão/página. Falhas de tracking nunca impedirão abrir o link ou escolher Pix.

## 3. Recuperação após recusa

Criar um estado compartilhado de recuperação para os pagamentos únicos:

```text
Formulário → envio → aprovado / pendente: fluxo atual
                   → cartão rejected: cartão de recusa
                         → Pix: Brick somente Pix
                         → outro cartão: disponível após 60 segundos
                         → bad_filled_*: correção imediata na primeira recusa
                         → segunda recusa: somente Pix
```

- Usar `mpRejectionMessage(status_detail)` na mensagem.
- Contar somente recusas confirmadas de cartão, não erros de rede, falhas de carregamento, Pix recusado ou pagamentos pendentes. Deduplicar pelo identificador do pagamento para não contar a mesma resposta duas vezes.
- Primeira recusa: botão principal “Pagar com Pix agora” e secundário “Tentar outro cartão”, bloqueado por 60 segundos com contagem visível.
- `cc_rejected_bad_filled_*`: na primeira recusa, usar “Tentar novamente” liberado imediatamente.
- Na segunda recusa consecutiva de cartão, prevalece a regra de somente Pix, inclusive se a segunda recusa for de digitação. Isso segue o limite literal solicitado.
- Preservar contador e prazo durante remontagens e recarga na mesma sessão/checkout. Usar estado transitório de sessão, sem armazenar cartão, token ou dados pessoais. Não implementar rate limiting no servidor: esta é uma proteção de experiência, não uma barreira antifraude inviolável.
- Calcular a contagem pelo prazo absoluto para funcionar após voltar de outra aba; verificar o bloqueio também no handler, não apenas no botão.
- No Quiz, antes de iniciar a alternativa Pix ou um novo cartão, chamar o `retry-payment` existente. Se ele não liberar a tentativa, manter o resultado e orientar a aguardar: não contornar a proteção contra pagamento duplicado.
- Preservar os caminhos de aprovação, análise e Pix já existentes, sem antecipar Purchase nem mover InitiateCheckout.

## Detalhes técnicos e arquivos previstos

Alterações pontuais:

- `src/pages/Checkout.tsx` e `src/pages/quiz/QuizCheckout.tsx`: device ID, aviso, seleção Pix e recuperação de recusa.
- `src/components/landing/GuestClubCheckout.tsx`: somente device ID na criação.
- Novos módulos compartilhados em `src/hooks`, `src/lib` e componentes de checkout para coleta, detecção/URL e recuperação, evitando três implementações diferentes.
- `supabase/functions/create-mp-payment/index.ts`: device header e dados adicionais.
- `supabase/functions/create-mp-subscription/index.ts` e `supabase/functions/club-guest-checkout/handler.ts`: somente device header e aviso de ausência, preservando autenticação e rotina de assinatura.
- Helper servidor em `_shared` apenas para validação/header do device ID, se compartilhado pelas funções.
- `src/lib/funnelTracking.ts`, catálogo `.lovable/events.json` e testes relacionados: novos eventos sem modificar eventos existentes.
- `AGENTS.md` e memória: registrar limites e regras para evitar regressões futuras.

Não alterar outras funções de checkout ou webhook. Não atualizar dependências se a implementação puder usar os recursos existentes.

## Validação e entrega

1. Testes com mocks: script presente/ausente/falha, ID disponível tardiamente, body/header e compra permitida sem ID.
2. Testes do payload: preço final do servidor, quantidade, dados opcionais e preservação dos campos existentes; assinatura recebe só o acréscimo de device ID.
3. Testes de detecção e URL: Instagram/Facebook, Android/iOS, navegador normal e preservação integral dos parâmetros.
4. Testes com relógio controlado: 59/60 segundos, erro de digitação, duas recusas, mesma resposta duplicada, recarga e Pix/pendente/erro de rede sem incremento.
5. Testes do Quiz: liberação pelo mecanismo existente antes de nova tentativa; falha de liberação não cria outro pagamento.
6. Navegador com respostas interceptadas: aviso e botões, Pix isolado, recuperação e preservação do fluxo fiscal/pós-compra. Nenhuma chamada de criação ou conciliação real.
7. Confirmar que os eventos Meta mantiveram chamadas, dados e momentos atuais; validar o catálogo dos novos eventos.
8. Conferir testes relevantes e verificação de tipos. Entregar arquivos alterados e fluxos testados; não publicar nem realizar compras de teste.

A abertura efetiva do Chrome/Safari dentro dos aplicativos Meta exige conferência posterior em aparelhos reais. A aprovação real depende do Mercado Pago/emissor e não será afirmada com base em mocks.

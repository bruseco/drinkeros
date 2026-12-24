# Business por R$97 no e-mail de compra do RAND

## Resultado

- A confirmação da próxima compra aprovada de RAND inclui um botão exclusivo para `/rand/oferta-business?ref=...`. Nenhum e-mail adicional é enviado e nenhum e-mail histórico é reprocessado.
- O mesmo convite é oferecido no próximo acesso à área de membros para compradores antigos ou novos do RAND, desde que ainda não possuam todos os cursos do Business. O banner tem botão de fechar persistente por navegador/usuário/convite, mostra o desconto sobre o preço cadastrado do Business e não mostra o preço.
- Criar o convite ou exibir o banner não inicia prazo. A primeira consulta da página direta verifica a compra original e grava cinco minutos no servidor por atualização condicional atômica. Reabrir pelo e-mail ou pelo banner usa o mesmo prazo.
- A página apresenta os quatro cursos, preço de R$97 e compra separada com Pix/cartão. Não há vídeo obrigatório. O checkout bloqueia novas solicitações após o prazo. Um pagamento já iniciado segue seu processamento no Mercado Pago; não é cobrado automaticamente por clicar no link.
- A oferta do vídeo continua com sua própria chave e regra atual. O novo convite é uma oportunidade distinta, oferecida uma vez por compra RAND; não reabre o prazo da oferta do vídeo.

## Dados e segurança

Reutiliza `post_purchase_offers` e sua restrição única por `(offer_key,source_payment_id)`, com nova chave `rand-business-email`. Não há migração nem ampliação de permissões. Antes do primeiro acesso `expires_at` é uma data sentinela futura, pois não há validade pré-acesso definida; na primeira abertura passa a ser exatamente a data de término dos cinco minutos. Somente o serviço cria convites a partir de compras registradas aprovadas do combo RAND. O banner consulta exclusivamente as compras do usuário autenticado. A abertura e o pagamento revalidam o status aprovado no Mercado Pago. Cancelados/estornados e proprietários do Business são bloqueados.

O link contém uma referência opaca e não carrega e-mail/CPF/ID do pagamento na URL. Não deve ser compartilhado: dá acesso à oferta do comprador original. A página usa noindex e no-referrer. Não dispara Pixel no navegador nessa rota, evitando levar a referência privada à Meta; a compra continua com CAPI no webhook e contexto limpo de query string. Não salva dados de cartão.

A confirmação transacional mantém destinatário, trava e chave de deduplicação existentes; falha ao criar o convite não impede a confirmação normal. A preparação do convite é feita apenas para Mercado Pago/combo e confere o slug real do cadastro, nunca o nome do produto. O preço continua fixo em R$97 no servidor, sem alterar o cadastro geral do Business nem os benefícios VIP existentes.

## Instalação

1. Sincronizar o commit revisado.
2. Instalar somente `rand-upsell` e `mercadopago-webhook`, incluindo os helpers/templates alterados. Sem DDL ou reenvio de e-mail/pagamento.
3. Conferir GET de `rand-upsell`: `rand_email_offer_version:1`.
4. Publicar frontend, que adiciona página e banner.
5. Conferir rotas públicas e, no próximo comprador real elegível, botão na confirmação e banner autenticado. Não inserir compras/convites artificiais em produção nem executar pagamentos para QA.

## Automação existente de 80%

O e-mail `clube-welcome-discount` é disparado pelo helper de compra apenas para `productType === 'club'`. RAND é combo e não recebe esse e-mail por essa condição. O cron `send-clube-discount-ending` seleciona `user_plans.plan='vip'`, com janela iniciada há 6–7 dias; os compradores recentes do RAND estão com `plan='free'` na tabela, embora a hierarquia efetiva de benefícios considere outros acessos. Nenhum desses dois templates apareceu nos logs para compradores aprovados de RAND durante a auditoria. Essa automação não foi alterada nesta implementação.

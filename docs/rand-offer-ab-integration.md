# Integração do teste RAND — aguardando aprovação

Origem: `b54b6d712f7aafdfee48da219705b01362000b97` (`feat/rand-offer-ab`). Revisão sobre main `8add555f7268c50ec0b70ebda415f1cd34b10fa9`; não publicar nem instalar antes da aprovação do Bruno.

## Comportamento

Mesma URL `/rand`, mesmo vídeo e regras de preço/cupom. Cada navegador recebe aleatoriamente A/B com probabilidade de 50% por visitante, não uma quota exata por dia. A mantém a oferta existente. B acrescenta explicação de curso + 12 meses de Clube e preço vigente no CTA depois de abrir o presente. O teste não se aplica às outras páginas nem ao pós-compra demo.

A atribuição usa localStorage, com fallback em sessionStorage e memória. Se o usuário apagar dados, mudar de navegador ou bloquear ambos os armazenamentos, a persistência entre visitas não é garantida. Não é atribuição por pessoa/conta.

O CTA leva variante e identificador anônimo ao checkout. `create-mp-payment` aceita atribuição válida somente para combo RAND e coloca-a nos metadados do pagamento. O webhook lê os detalhes do pagamento no Mercado Pago e grava os mesmos campos em `purchases.metadata`. Esses campos nunca escolhem preço, produto, acesso ou desconto e são informação analítica fornecida pelo navegador, não prova antifraude. As rotinas existentes de concessão, Purchase/CAPI e idempotência não foram modificadas.

## Ajustes na revisão

- Validação compartilhada entre checkout, criação de pagamento e webhook; variantes inválidas e identificadores malformados são ignorados.
- Relatório inclui checkout com e sem cupom; compradores e visitantes únicos, sem multiplicar pela quantidade de pagamentos ou visitas.
- Atribuição acompanha mudanças de página no componente compartilhado sem contaminar outros cursos.

## Instalação, somente após aprovação

1. Integrar a proposta na main e aguardar CI. Isso sincroniza o código com o Lovable; não significa publicação.
2. Aplicar `supabase/migrations/20261222170000_rand_offer_experiment_reporting.sql` pelo instalador do projeto, registrando UMA migração Drizzle. Não pré-registrar uma entrada pendente e depois mandar executar o mesmo SQL novamente.
3. Instalar somente `create-mp-payment` e `mercadopago-webhook`, incluindo `_shared/randOfferAttribution.ts`. Instalar backend antes de publicar o frontend, para não perder atribuição dos primeiros compradores.
4. Validar função de relatório e permissões. Bruno publica a interface no Lovable quando autorizado.
5. Conferir A/B em dois perfis de navegador, recarregamento e retorno. Abrir presente: A mantém texto; B mostra curso + Clube e valor atual. Conferir querystring do checkout, inclusive cupom. Não enviar cartão nem criar pagamento para esta revisão.
6. Após uma compra real autorizada, conferir no pagamento MP e em `purchases.metadata` os campos `rand_experiment`, `rand_variant`, `rand_visitor`. Reenvio do mesmo webhook deve continuar com um Purchase por transação conforme rotina existente. Essa conferência real ainda está pendente e não foi simulada em produção.

Relatório (admin/partner autenticado): `get_rand_offer_experiment(_since, _until)`. A janela seleciona a primeira exposição do navegador; limite final exclusivo. Não mede usuários autenticados únicos nem receita. Bloqueadores de rastreamento ou falhas de rede podem impedir inclusão na coorte.

## Validação local

Suite existente mais testes de atribuição, persistência e SQL em PGlite; TypeScript, build e Deno check nas duas funções. Os testes de atribuição cobrem a transformação de metadados; não executam uma cobrança real, nem o webhook integral contra Mercado Pago. Nenhum banco de produção alterado, nenhuma cobrança criada, nenhum crédito do Lovable usado nesta revisão.

## Reversão

Reverter o frontend para encerrar a divisão A/B. Deixar a função SQL para consulta histórica é seguro; ela é somente leitura e exige autorização. Os campos opcionais de atribuição no backend não mudam pagamentos sem atribuição. Não apagar compras nem recalcular acessos para reverter o teste.

## Links de revisão

`/rand?previa=b` abre a apresentação B e `/rand?previa=a` a A. Abra o presente na seção de preço para ver a diferença. A prévia dispensa cadastro de lead, não envia eventos do funil nem atribuição de variante ao pagamento e não sobrescreve a variante real salva no navegador. A URL normal `/rand` continua com a divisão 50/50. Rastreamento geral de visita do site permanece normal.

## Destaque de parcelamento na B

Após o presente, a B destaca a simulação de 12 parcelas que a página já utilizava; preço à vista, juros e total estimado permanecem legíveis. O checkout confirma as condições reais; nenhuma taxa ou regra de pagamento foi alterada. O CTA da B passa a dizer apenas “Quero o curso + Clube”, sem competir com o preço parcelado. A permanece idêntica. Esta atualização visual da B é uma nova fase: não combinar resultados anteriores e posteriores como se fossem uma única apresentação; o relatório atual não separa revisões de layout.

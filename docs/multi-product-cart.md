# Carrinho: produtos e assinatura

Entrada do carrinho somente na campanha `/black80`; resumo em `/carrinho`. `/loja` redireciona para `/black80`. Nas páginas individuais de cursos, e-books e pacotes permanece a compra direta, sem botão ou atalho de carrinho. A campanha encerrada continua encerrada e não oferece produtos com desconto. O carrinho local guarda somente produtos e a escolha do Clube. A conta é exigida antes do pagamento para vincular todos os acessos ao mesmo comprador.

## Comportamento

- Cursos, e-books e pacotes: uma preferência do Mercado Pago com vários itens, até 12 parcelas conforme disponibilidade e juros mostrados pelo Mercado Pago. Preços calculados no servidor, mesmas regras públicas/VIP/BLACK80 e sem reativar a campanha vencida. Ofertas privadas com cupom continuam no checkout individual.
- Clube mensal: aparece no resumo a R$7/mês e segue pelo checkout recorrente existente, com autorização e cobrança separadas. Não entra no total parcelável dos produtos. Uma aprovação não libera a outra compra.
- Cada pedido congela nomes, preços e proporções Tom/RAND. Valores enviados pelo navegador são descartados. Sobreposições de conteúdo são recusadas.
- A referência `cart:<uuid>` identifica o pedido. O webhook consulta o pagamento real, confere app/pedido/moeda/valor e concede todos os itens em uma transação. Reenvios do mesmo pagamento são idempotentes; outro pagamento no mesmo pedido é recusado e sinalizado para conciliação.
- Há um único registro `purchases`/Purchase CAPI por cobrança. `meta_capi_sent_at` e o Pixel do front permanecem intactos. Relatório e NIBO usam itens imutáveis, sem repetir os registros de acesso propagados.
- Tom/RAND recebem somente a parcela atribuída aos produtos deles, incluindo taxas e estornos proporcionais, sem alterar demonstrativos acertados. Cada item pode gerar sua própria nota com os mapeamentos NIBO atuais; não se presume uma nota única para tipos diferentes.
- Estornos são conciliados proporcionalmente nos relatórios. O botão antigo de estorno por acesso bloqueia pagamentos de carrinho, pois ele estornaria a cobrança inteira. O estorno é feito pelo pedido no Mercado Pago. A seleção de quais acessos revogar em estorno parcial continua uma operação administrativa; o webhook sinaliza `cart_refund_access_review_required` e não revoga outros produtos automaticamente. Notas já emitidas continuam exigindo o procedimento de cancelamento existente.
- Timeout ambíguo na criação da preferência mantém o pedido bloqueado para reconciliação, evitando gerar outra preferência pagável. O cliente conserva a chave da tentativa entre recargas. Nenhum token de cartão é armazenado no carrinho.

## Instalação (não realizada)

1. Aplicar `drizzle/migrations/0008_multi_product_cart.sql`, correspondente à migração Supabase `20261212120000_multi_product_cart.sql`, uma única vez e registrar no diário de migrações.
2. Instalar as funções `cart-checkout`, `mercadopago-webhook`, `nibo-sync-payment`, `tom-financial-closing` `rand-financial-closing` e `process-refund` **após** as tabelas.
3. Verificar que GET cart-checkout retorna `{enabled:false,version:1}`, POST sem sessão continua protegido, permissões das três novas tabelas estão restritas e a migração está registrada. Publicar a interface somente após a instalação.
4. Habilitar `cart_settings.enabled=true` apenas após conferir os handlers. A ausência da configuração ou da função mantém o carrinho oculto e as compras individuais funcionando.
5. Validar um pedido com credenciais de teste do Mercado Pago antes de liberar pagamentos reais; os testes locais não geram cobrança e não substituem a homologação do gateway.

Fontes: documentação oficial [preferências com vários itens](https://www.mercadopago.com.br/developers/pt/reference/preferences/_checkout_preferences/post) e [assinaturas recorrentes](https://www.mercadopago.com.br/developers/pt/reference/online-payments/subscriptions/create-preapproval/post).

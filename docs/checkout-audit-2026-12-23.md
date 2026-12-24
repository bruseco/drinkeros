# Conferência dos caminhos de compra — 23/12/2026

## Resultado e limites

Conferência na versão pública, sem preencher cartão/CPF, criar pagamento ou concluir compra. A conta disponível possui Clube e e-books; os preços VIP observados não representam o preço de um visitante novo. Nos e-books já adquiridos, a página mostra “Abrir e-book”; o checkout foi conferido separadamente. Isso valida navegação, carregamento, seleção e preços exibidos; não comprova aprovação financeira, parcelas finais, entrega pós-pagamento ou atribuição na Meta.

## Cursos e e-books

Os nove cursos abriram seus checkouts individuais com cartão e Pix: Drinkeros Xperience, Mixologia Avançada, Bar p/ Eventos, DrinkDelivery & Engarrafados, Produção de Ingredientes Artesanais, Clássicos & Destilados, Workshop Além dos Clássicos, Bartender a Bordo e Bebida Decifrada. Não passaram pelo carrinho.

As oito páginas de e-book carregaram; os oito checkouts exibiram cartão/Pix: Drinks Temáticos, O Velho Guia do Bartender e os seis e-books de Vodka, Gin, Cachaça, Rum, Tequila e Whisky.

Pacote 6 E-books e Pacote Business também carregaram no checkout individual por tipo combo. RAND já havia sido corrigido/publicado nesta sessão: o contador não deve reinicializar o Payment Brick, e cartão/Pix foram alternados na página pública sem iniciar pagamento.

## Clube e quiz

- Clube mensal: formulário de cartão direto, R$7/mês, sem Pix.
- Clube anual do catálogo: cotação R$157,60; cartão e Pix abriram. O texto do valor está sem formatação brasileira (`157.6`), sem alterar o número cotado.
- Clube anual público com a conta conectada: R$197/ano e opções cartão/Pix. A landing redireciona membros já assinantes para receitas, comportamento previsto no código; a navegação de um novo visitante não foi reproduzida nesta conta.
- Os sete perfis do quiz foram percorridos pela interface, sem inventar identidade/contato: pack R$47, Clube R$87, Xperience R$197, Mixologia R$297, Bartender a Bordo R$147, Drink Delivery R$147 e Bar para Eventos R$227. Todos chegaram ao checkout correto com cartão e Pix. Nenhum botão final de pagamento foi acionado.
- Black80 continua encerrada, com mensagem de fim da campanha.

## Carrinho: falha reproduzida

`/produtos` exibe os 20% nos participantes e preserva as exceções. Foram adicionados Xperience e Drinks Temáticos. O servidor respeitou o desconto VIP melhor da conta: R$248,50 + R$23,50 = R$272,00. A preparação do pagamento conjunto retornou “Não foi possível preparar o pagamento”. O pedido ficou pendente/creating, sem URL de preferência nem payment_id. Os dois itens de teste foram removidos; o carrinho voltou a vazio. O registro pendente de auditoria foi preservado, sem baixa, exclusão ou repetição automática.

A resposta original do gateway não era registrada; portanto o motivo exato da rejeição não está comprovado. A requisição contém incompatibilidades documentadas: tentativa de excluir `account_money` e prazo sem início/sem normalização das datas PostgreSQL. O ajuste preparado remove a exclusão não permitida, normaliza ambos os extremos do prazo, preserva preços, itens, parcelas, referência, webhook e trava idempotente, e registra somente códigos de erro do gateway, sem dados do comprador.

Instalar **somente cart-checkout** com `_shared/cartPreference.ts`, após revisão. Não requer migração nem publicação da interface. Não reabrir automaticamente pedidos `creating`: uma tentativa ambígua exige conciliação antes de outra preferência. Conferir novamente com pedido de homologação e parar antes de pagar; a correção ainda não foi instalada/validada no gateway.

Referências oficiais: [métodos de pagamento](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/additional-settings/payment-methods), [vigência da preferência](https://www.mercadopago.com.br/developers/pt/docs/checkout-pro-preferences/additional-settings/term-of-preference).

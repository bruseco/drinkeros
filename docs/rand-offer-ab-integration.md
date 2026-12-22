# Teste RAND — etapa v2: oferta direta por 20 minutos

Autorizado por Bruno: a versão B mostra o desconto diretamente, sem presente nem captura de lead, com parcelamento em destaque e uma barra de vinte minutos desde a validação da oferta. Depois desse prazo o preço passa a R$497. A mantém a apresentação e as condições existentes. Vídeo, produto, acessos e concessão por pagamento não mudam.

## Prazo e cobrança

`rand-timed-offer` cria uma janela por identificador anônimo de navegador, com relógio do banco, preço promocional de R$197, preço após prazo de R$497 e duração fixa de vinte minutos. Reabrir/recarregar não renova a janela. Não há escrita direta do navegador: tabela com RLS e RPC exclusivos de service_role.

O checkout recebe o token da janela. `create-mp-payment` valida token, visitante, produto e prazo. Dentro da janela preserva oferta privada melhor que já seria válida; depois dela exige R$497, conforme decisão do proprietário. Valor esperado divergente retorna 409 antes de criar pagamento; o checkout atualiza o valor e exige novo envio. Se a cotação não puder ser validada, a compra fica bloqueada com opção de tentar novamente.

Os vinte minutos são para iniciar o pagamento. Um Pix emitido dentro do prazo mantém seu valor confirmado e vencimento próprio, inclusive na tela; não é reajustado depois de emitido. Pagamentos antigos não são reprocessados.

Parcelamento é a simulação que a página já utilizava, com juros, total estimado e valor à vista legíveis. As condições reais continuam sendo confirmadas pelo checkout Mercado Pago. A variante nunca escolhe taxa de cartão nem altera concessão, Purchase/CAPI ou sua idempotência.

## Atribuição e limites

A divisão é aleatória, com probabilidade de 50% por navegador, persistida em localStorage, com fallback em sessionStorage e memória. Apagar dados ou usar outro navegador cria outra identidade; isso não identifica globalmente uma pessoa nem restringe acesso às condições da A.

A v2 usa novo identificador de experimento/storage para separar a fase anterior, em que a B ainda tinha presente. O relatório passa a consultar v2; os dados v1 permanecem no banco. O webhook continua aceitando atribuição v1 em reenvios, preservando o histórico. Checkouts v1 já abertos permanecem no fluxo anterior; a v2 exige o token de prazo. A B registra exposição quando a área do preço validado fica visível, sem simular interação com presente.

Os campos de atribuição continuam descritivos. Somente o token validado e o relógio do servidor governam o preço desta janela. Cliques no checkout incluem caminhos com e sem cupom; compradores e visitantes são únicos. Bloqueadores de rastreamento e falhas de rede podem impedir inclusão na coorte.

## Prévia manual

`/rand?previa=b#oferta` abre a B diretamente; `/rand?previa=a` abre a A. A prévia B não cria janela no banco nem registra atribuição/eventos do experimento. Seu contador é identificado como ilustrativo e o botão leva à página principal para comprar. Rastreamento geral de visita do site permanece normal.

## Instalação

1. Integrar o código na main e aguardar CI. Sincronização com Lovable não significa publicação.
2. Aplicar UMA VEZ `supabase/migrations/20261222190000_rand_timed_offer.sql`, registrando a próxima migração Drizzle após a última aplicada. Não pré-registrar entrada pendente e depois executar o mesmo SQL novamente. A migração cria a janela e atualiza o relatório para v2; não altera compras ou acessos.
3. Instalar somente `rand-timed-offer`, `create-mp-payment` e `mercadopago-webhook`, com os helpers atuais, antes de publicar frontend.
4. Validar tabela, RPC, privilégios, relatório e GETs de versão sem inserir dados simulados ou criar pagamentos em produção. Publicar frontend depois da validação.
5. Conferir prévia B sem presente, barra, desconto e preços. Após compra real autorizada, conferir metadados de pagamento/purchase. A revisão não cria cobrança real para testar.

O relatório autenticado `get_rand_offer_experiment(_since,_until)` seleciona a primeira exposição do navegador na etapa v2; limite final exclusivo. Exige administrador ou parceiro. Não mede receita nem usuários autenticados únicos.

## Verificação e reversão

Testes locais cobrem persistência da atribuição, compatibilidade v1, prazo fixo no banco, impossibilidade de reset por recarga, privilégios, preços antes/depois do prazo, rejeição de valor antigo e atualização com checkout aberto. SQL usa PGlite e pagamentos usam mocks; nenhum registro fictício entra em produção.

Para reverter o teste, reverter frontend e funções juntos para a etapa anterior, mantendo dados históricos. Não apagar compras, reprocessar cobranças ou recalcular acessos. A tabela de janelas pode permanecer restrita ao serviço para auditoria.

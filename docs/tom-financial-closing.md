# Fechamento do Tom

Rota administrativa: `/admin/fechamentos/tom`. Acesso exclusivo a superadministradores.

- Cursos: Mixologia Avançada e DrinkDelivery & Engarrafados.
- Tom: 15% do saldo líquido atribuído a esses cursos; Drinkeros: 85% dessa parcela.
- O mesmo modelo fiscal do RAND: estornos e taxas reais do Mercado Pago; imposto de 7% após estornos; custos extras antes da divisão.
- Vendas avulsas entram integralmente. Combos são rateados pela soma dos preços de cadastro dos cursos e e-books que os compõem. Somente a soma dos pesos dos dois cursos do Tom entra no seu demonstrativo. Os demais produtos entram no denominador, sem comissão do Tom.
- Pesos de cadastro são capturados na primeira conciliação do pagamento, não são preços históricos inferidos. A composição é exibida e salva nas linhas; acertos posteriores preservam os pesos reconhecidos. Um componente sem preço impede a conciliação daquele combo, em vez de inventar uma base.
- Cada demonstrativo mostra apenas o valor do próprio mês. O histórico lista os valores mensais independentes. Meses pendentes podem ser selecionados e quitados juntos, com revisão do total e confirmação explícita. Novos estornos de períodos já pagos entram como ajustes; alterações concorrentes e pagamentos repetidos entre os meses bloqueiam o lote.
- O botão de acerto só registra uma transferência que o administrador confirma ter feito. Não transfere dinheiro. Disponível no dia 5 do mês seguinte, como no RAND.

## Instalação

Aplicar `20261129120000_tom_financial_closings.sql`, instalar `tom-financial-closing` e publicar a interface. A função exige JWT e verifica `super_admin` antes de consultar qualquer dado financeiro. Não é necessário alterar RAND, pagamentos, webhooks, acesso dos clientes ou tracking.

No primeiro uso, selecionar novembro de 2026 e clicar em **Atualizar demonstrativo**. Conferir os combos em **Composição dos combos e rateio**, os custos e os valores mensais. Somente depois do repasse real, clicar em **Marcar como acertado** ou selecionar os meses do histórico e confirmar **Já quitei estes meses**. A quitação em lote é atômica e não faz transferências.

A migração `20261201130000_tom_monthly_and_bulk_settlement.sql` separa os rascunhos acumulados existentes, sem mudar demonstrativos pagos ou fingir uma nova consulta ao gateway. A liberação de acerto continua no dia 5 do mês seguinte.

## Histórico do WordPress

`20261202100000_tom_wordpress_history.sql` importa 181 itens concluídos de 177 pedidos em tabelas isoladas, somente para leitura por superadministradores. A exportação foi filtrada de 28/02/2025 a 01/12/2026, depois da última data confirmada da planilha Comissões TOM. Os itens selecionados vão de março de 2025 a março de 2026. A data usada é a do pedido, não a liquidação do gateway. A origem fica identificada pelo hash do CSV e pela chave única de item do WooCommerce.

A seção histórica na mesma tela mostra mês, pedidos, produtos, venda, parcela dos cursos e comissão prevista. O administrador confirmou imposto de 7% e marketing zerado neste primeiro cálculo: 15% são aplicados à parcela dos cursos após o imposto. Taxas do gateway e estornos parciais ainda precisam ser conciliados antes de informar o líquido final devido.

Avulsos usam 100% de atribuição. Business Black Boleto usa a referência de 46,13% da planilha anterior, sinalizada para revisão. Os outros combos usam os preços regulares e os vínculos do WordPress consultados em 02/12/2026, também sinalizados para revisão histórica. Business RAND: 1194/1591; Acesso total: 1194/5034; Pacote Drinkeros: 797/2049. Não são preços históricos comprovados. Acesso total usa os 13 componentes: Clássicos 697, Velho Guia 67, Temáticos 97, pacote 6 e-books 147, Workshop 97, Bartender 397, Coleção Verão 87, Bebida Decifrada 147, DrinkDelivery 397, Bar Eventos 997, Mixologia 797, Ingredientes 410 e Xperience 697. Pacote Drinkeros usa Velho Guia, Temáticos, pacote 6 e-books, Workshop, Bebida Decifrada, Mixologia e Xperience. Business RAND tem Mixologia, DrinkDelivery e Bartender no cadastro atual. Se um peso estiver ausente ou inválido, o total do mês fica incompleto, nunca zero.

Esses registros não são novos pagamentos, não entram nos totais quitáveis e não alteram compras, acessos, CAPI, RAND ou demonstrativos acertados. A seção não aparece na visão do parceiro enquanto está em revisão. A comissão é arredondada sobre o saldo atribuído de cada mês após o imposto mensal; arredondamentos das linhas são apenas demonstrativos.


## Correção da oferta histórica — 03/12/2026

O PDF OFERTA-Pacote-Drinkeros-2025-197.pdf fornecido pelo proprietário confirma que o produto WordPress 87452 não contém Mixologia Avançada nem DrinkDelivery. Os 110 itens brutos são preservados para auditoria, mas excluídos do resumo e comissão do Tom, mesmo que o cadastro atual volte a vinculá-los. A composição inferida anteriormente (797/2049) acima está invalidada. Não alterar acesso aos produtos no WordPress.

A prévia WordPress corrigida é R$2.168,17; com os R$181,96 do painel novo até novembro, R$2.350,13. Continua provisória: os demais combos, taxas e estornos parciais seguem em revisão. Nenhuma quitação é registrada.


## Consulta exclusiva do Tom — 03/12/2026

Conta existente contatogipsycocktails@gmail.com, vinculada por ID exato à tabela tom_closing_viewers. Não concede user_roles, perfil administrativo ou acesso RAND. /admin redireciona à própria página /admin/fechamentos/tom, com visão somente leitura, sem menu administrativo e sem ações de atualização, custos ou quitação. Histórico WordPress disponível para essa conta via RLS; Pacote Drinkeros excluído. RPC específica view_tom_closings autoriza apenas membros da lista Tom e retorna somente demonstrativos Tom. RAND e usuários comuns não recebem acesso.

Os valores históricos confirmados foram atualizados: Business e Business Black 1194/2588; Acesso Total 1194/3679 (demais conteúdos são bônus sem peso, RAND excluído). Prévia histórica após imposto 7% e comissão 15%: R$1.817,44. Somando painel novo até novembro R$181,96: R$1.999,40. Taxas e estornos antigos ainda precisam de conciliação; histórico permanece não quitável. Instalação da migração necessária antes da publicação da interface.

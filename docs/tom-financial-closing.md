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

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
- [ ] Aplicar apenas 0008_multi_product_cart uma vez, com registro no ledger. Bloqueado: instalador adicionou cópia da migração já pendente e reverteu a transação por relação duplicada; inspeção confirmou 8 entradas aplicadas e 0008 pendente, sem objetos instalados. Precisa de aplicação da entrada existente sem gerar cópia.
- [ ] Instalar somente as seis funções autorizadas após a migração; aguardando instalação das tabelas.
- [ ] Validar permissões e GET com enabled=false após instalação; consultas confirmaram ausência das três tabelas e das três RPCs. Sem cobranças ou publicação.

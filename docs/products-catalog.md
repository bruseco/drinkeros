# Catálogo /produtos e desconto de 20%

Nova página permanente `/produtos` com preços de tabela, cursos, e-books, pacotes, Clube anual e opção mensal. Usa as capas e descrições existentes, com grupos no estilo da Black80. A Black80 continua encerrada. `/loja` passa a redirecionar para `/produtos`.

A promoção fica ativa até o proprietário desativar no painel **Pacotes → Promoção da página Produtos**. O catálogo continua disponível pelo preço normal quando a promoção estiver desligada. O controle só está disponível para super_admin e é validado no banco.

- 20% nos produtos participantes adicionados a partir do catálogo; sem acumular com VIP ou outra oferta melhor.
- RAND, Clássicos & Destilados, Pacote Business e Clube mensal mantêm as condições existentes. Todos continuam visíveis no catálogo.
- Clube anual público: R$197 normalmente ou R$157,60 com a promoção ativa. Segue pelo checkout de assinatura existente, separado do pagamento dos produtos. No cartão, o valor contratado também é o da renovação anual; o checkout informa isso antes da autorização. Ofertas pessoais de valor menor são preservadas.
- Os botões das páginas individuais continuam no checkout individual. O carrinho só é divulgado em `/produtos` e na Black80 quando houver campanha válida.
- O carrinho guarda a origem do catálogo entre navegação e login. O navegador não escolhe porcentagem nem preço. O servidor recalcula antes de cobrar e exige nova confirmação se a oferta for desligada ou o preço mudar. Preferências de pagamento já criadas mantêm o valor confirmado até a expiração.
- Sem nova oferta no servidor, a página usa os preços normais e não anuncia os 20%. As cobranças, acessos e eventos antigos não são reprocessados.

## Instalação pendente

Aplique `supabase/migrations/20261216120000_catalog20.sql` pelo instalador do projeto e registre UMA nova entrada Drizzle. Este commit NÃO pré-registra uma entrada pendente em `drizzle/migrations`: assim o instalador pode criar a próxima migração normalmente, sem repetir o problema de execução dupla da instalação do carrinho.

Depois instale somente `cart-checkout` e `club-guest-checkout` e os helpers incluídos. Confira GET cart-checkout com `version:2` e `catalog20.ready:true`; a flag `catalog20_enabled` começa falsa. Valide permissões e regras de preço com mocks/sem criar cobranças. Após validação, habilite `cart_settings.catalog20_enabled=true` e publique a interface pelo fluxo habitual do proprietário.

Não é necessário reinstalar webhook, funções de fechamento ou NIBO. A concessão dos acessos e a idempotência de CAPI permanecem no código já instalado.

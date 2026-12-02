# Exclusão das páginas dos cursos do Tom dos buscadores

Solicitação de 02/12/2026: excluir da busca as páginas de Mixologia Avançada e DrinkDelivery nos dois sites, mantendo o acesso direto às páginas.

## Site React

- `/mixologia-avancada` e `/drinkdelivery-engarrafados`: `noindex, follow` no `SeoHead` do `CourseLanding`, inclusive ofertas que reutilizam esse curso/template.
- As duas URLs foram retiradas de `public/sitemap.xml`.
- O crawler continua autorizado no `robots.txt` para poder ler o `noindex`.
- Outros cursos continuam com indexação permitida. Um teste cobre a navegação entre cursos excluídos e Xperience para evitar que a diretiva fique na página seguinte.
- A alteração precisa ser publicada pelo responsável no Lovable para valer no domínio público.

## WordPress

Conferência pública sem sessão, com resposta 200 e leitura do HTML:

- `https://vip.drinkeros.com/mixologia-avancada/` já tinha `noindex`.
- `https://vip.drinkeros.com/drinkdelivery-engarrafados/` já tinha `noindex`.
- `https://vip.drinkeros.com/presell-mixologia-avancada/` recebeu `noindex, follow`.
- `https://vip.drinkeros.com/presell-drinkdelivery-engarrafados/` recebeu `noindex, follow`.

As duas últimas usam um código personalizado Elementor publicado, chamado **Não indexar páginas Tom Oliveira** (registro 99229). Local: head. Condições salvas: Include / Singular / page / 41600 e Include / Singular / page / 41678. Conteúdo: somente a meta robots. Não há condição de site inteiro. A página antiga de Xperience foi conferida e permaneceu sem `noindex`. Para reverter somente a inclusão das duas páginas de apresentação, desativar esse código personalizado.

## Retirada dos resultados já existentes

Não foi confirmada a exclusão no índice do Google nem enviado pedido de remoção temporária. A conta Google aberta no Search Console exibiu a tela inicial sem propriedades vinculadas. É necessário acesso à propriedade correta para solicitar uma retirada rápida e conferir o resultado. O `noindex` depende de nova visita do buscador e não promete remoção imediata.

Referência: https://developers.google.com/search/docs/crawling-indexing/block-indexing

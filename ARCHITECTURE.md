# Arquitetura da Kurio

A aplicação usa TanStack Router para navegação, TanStack Query para cache e Axios para REST em `/api`. O MSW intercepta a rede quando `VITE_USE_MOCKS=true`. As respostas e credenciais são de demonstração.

## Carrinho, conta e pedidos

O carrinho mantém a seleção de demonstração por viewport e conta. O login importa o carrinho visitante quando a conta ainda não tem seu próprio carrinho. Perfil, carteiras e recibos são associados ao identificador da conta. A sessão simulada expira após uma hora. Ao autenticar, a interface redefine as consultas privadas e a do carrinho.

`GET /api/cart` retorna o resumo e uma cotação vinculada aos itens, quantidades, preços, disponibilidade e cupom. `POST /api/orders` recebe carteira, rede e cotação, além de `Idempotency-Key`. Uma cotação obsoleta ou edição indisponível gera 409. A mesma chave e o mesmo conteúdo recuperam o pedido da conta. `GET /api/orders/:id` consulta seu estado. Em caso de resposta perdida, o navegador preserva os dados da tentativa até que o usuário retome o pagamento. O recibo também representa pedidos pendentes e recusados.

## Tempo real e cache

O cliente Socket.IO usa WebSocket em `/market-events/`. A demonstração usa a interceptação WebSocket do MSW e o adaptador `@mswjs/socket.io-binding`, inicializados antes da importação do cliente. A simulação roda no navegador e cobre o namespace padrão em WebSocket. O transporte de produção requer um servidor compatível.

Os eventos `nft.updated` e `order.updated` carregam `id`, `resourceId` e `version`. O cliente ignora versões repetidas ou inferiores por recurso. Cada evento invalida as consultas afetadas e o REST fornece o estado atualizado. A reconexão invalida catálogo, carrinho e pedidos. As consultas permanecem frescas por 30 segundos e são repetidas uma vez em caso de falha. Pedidos são repetidos explicitamente com a mesma chave.

## Cenários MSW

Em uma página da demonstração, use `POST /api/demo/scenario` com JSON para reproduzir os casos:

- `{"nft":{"id":"emerald-ape-042","price":"2.19","available":false}}` altera a cotação e publica o evento de catálogo.
- `{"order":"rejected"}` recusa a próxima tentativa criada enquanto o cenário estiver ativo.
- `{"order":"lost-response"}` confirma e persiste o pedido, depois devolve um erro de rede.
- `{"order":"pending"}` cria um pedido pendente. Use `{"disconnect":true,"resolve":{"id":"<id do pedido>","status":"confirmed"}}` para interromper a conexão, atualizar o pedido e exercitar a reconciliação.
- `{"catalogDelayMs":1500}` adiciona 1,5 segundo às consultas de catálogo e detalhe. Use zero para restaurar a latência padrão.
- `{"reset":true}` limpa o estado Kurio da origem. Recarregue a página para reiniciar a interface.

`npm run test:e2e` executa os fluxos em Chromium desktop e mobile. Execute `npx playwright install chromium` para preparar o navegador ou use `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e` com o Chrome instalado.

## Auditoria de produção local

Lighthouse 12.8.2, Chrome Headless 158, Node 22.3.0 e macOS (Darwin 27.2.0). A auditoria usou o build Vite com MSW ativo, perfis padrão do Lighthouse e três execuções por combinação.

| Página e perfil | Performance | Acessibilidade | Boas práticas | SEO | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Início mobile | 92 | 100 | 100 | 100 | 2,96 s | 0 | 4,5 ms |
| Início desktop | 100 | 100 | 100 | 100 | 0,57 s | 0 | 0 ms |
| Detalhe mobile | 92 | 100 | 100 | 100 | 2,86 s | 0,022 | 0 ms |
| Detalhe desktop | 100 | 96 | 100 | 100 | 0,61 s | 0 | 0 ms |

A arte em destaque usa WebP (17 KB) e é carregada com prioridade. As telas de carrinho, pagamento, confirmação e conta são carregadas sob demanda. As duas páginas atingiram as metas em todos os perfis auditados.

As baselines visuais usam Chromium no macOS. Os recortes locais em `public/images` preservam as referências disponíveis, com diferenças em relação aos arquivos originais do Figma. A suíte cobre os principais fluxos de compra, a recuperação de pedidos, o isolamento entre contas, favoritos e paginação. O checklist completo de cenários e acessibilidade do enunciado ainda excede a cobertura automatizada.

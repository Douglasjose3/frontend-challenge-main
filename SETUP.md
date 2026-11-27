# Kurio — marketplace de NFTs

A implementação atual inclui início, detalhes do NFT, carrinho, login/cadastro, perfil do colecionador, carteiras e recibo confirmado de demonstração; as versões mobile de início, detalhes, carrinho, pagamento, login e cadastro estão implementadas. A home oferece busca, filtros por categoria/rede e ordenação sincronizados à URL. O catálogo e os detalhes usam Axios, TanStack Query e handlers MSW; os dados e respostas iniciais ficam em `src/mocks/handlers.ts`.

## Executar localmente

```bash
npm install
npm run prepare:msw
cp .env.example .env
npm run dev
```

O mock é ativado pela variável `VITE_USE_MOCKS=true`, também em builds de demonstração. Para validar a produção local:

```bash
npm run typecheck
npm run build
npm run preview
```

As rotas de demonstração aceitam acesso direto: `/login` abre o diálogo de login/cadastro (credenciais: `contato@kurio.test` ou `criador@kurio.test` / `Kurio123!`), `/profile` abre o perfil, `/wallets` gerencia carteiras e `/payment` finaliza uma compra simulada, `/nft/emerald-ape-042` para detalhes e `/orders/demo-order-2042/confirmation` para o recibo confirmado do cenário MSW. O carrinho de demonstração inicia com três itens e persiste alterações de quantidade, remoções e cupom no armazenamento local do mock (`KURIO5` aplica 5% de desconto). Os seis recortes em `public/images` vieram dos prints enviados como referência visual e são servidos localmente. Outras telas e cenários do desafio serão implementados em etapas posteriores; o recibo é servido apenas para o pedido confirmado do cenário de demonstração.

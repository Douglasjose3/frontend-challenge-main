import { createRootRoute, createRoute, Outlet } from '@tanstack/react-router'
import { HomePage } from '../views/HomePage/HomePage'
import { NftDetailsPage } from '../views/NftDetailsPage/NftDetailsPage'
import { CartPage } from '../views/CartPage/CartPage'
import { OrderConfirmationPage } from '../views/OrderConfirmationPage/OrderConfirmationPage'
import { LoginPage } from '../views/LoginPage/LoginPage'
import { ProfilePage, WalletsPage } from '../views/AccountPages/AccountPages'
import { PaymentPage } from '../views/PaymentPage/PaymentPage'

const rootRoute = createRootRoute({ component: () => <Outlet /> })
const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search.q === 'string' ? search.q : '',
    category: typeof search.category === 'string' ? search.category : '',
    network: typeof search.network === 'string' ? search.network : '',
    sort: typeof search.sort === 'string' ? search.sort : 'recent',
    login: search.login === true,
  }),
  component: HomePage,
})
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: LoginPage,
})

const paymentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/payment',
  component: PaymentPage,
})

const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/profile',
  component: ProfilePage,
})

const walletsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/wallets',
  component: WalletsPage,
})

const cartRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cart',
  component: CartPage,
})

const orderConfirmationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/orders/$orderId/confirmation',
  component: OrderConfirmationPage,
})

const nftDetailsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/nft/$nftId',
  component: NftDetailsPage,
})

export const routeTree = rootRoute.addChildren([homeRoute, nftDetailsRoute, cartRoute, orderConfirmationRoute, loginRoute, profileRoute, walletsRoute, paymentRoute])

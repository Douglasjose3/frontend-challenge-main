import {
  createRootRoute,
  createRoute,
  Outlet,
  lazyRouteComponent,
  redirect,
} from "@tanstack/react-router";
import { getSession } from "../lib/api";
import { LoginPage } from "../views/LoginPage/LoginPage";
import { HomePage } from "../views/HomePage/HomePage";
import { NftDetailsPage } from "../views/NftDetailsPage/NftDetailsPage";

const rootRoute = createRootRoute({ component: () => <Outlet /> });
const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search.q === "string" ? search.q : "",
    category: typeof search.category === "string" ? search.category : "",
    network: typeof search.network === "string" ? search.network : "",
    sort: typeof search.sort === "string" ? search.sort : "recent",
    login: search.login === true,
    ...(typeof search.page === "number" &&
    Number.isSafeInteger(search.page) &&
    search.page > 1
      ? { page: search.page }
      : {}),
    ...(typeof search.min === "string" ? { min: search.min } : {}),
    ...(typeof search.max === "string" ? { max: search.max } : {}),
    ...(search.resumePayment === true ? { resumePayment: true } : {}),
  }),
  component: HomePage,
});
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

const paymentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/payment",
  beforeLoad: async () => {
    const session = await getSession();
    if (!session) {
      throw redirect({
        to: "/",
        search: {
          q: "",
          category: "",
          network: "",
          sort: "recent",
          login: true,
          resumePayment: true,
        },
        replace: true,
      });
    }
    return { session };
  },
  component: lazyRouteComponent(
    () => import("../views/PaymentPage/PaymentPage"),
    "PaymentPage",
  ),
});

const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile",
  component: lazyRouteComponent(
    () => import("../views/AccountPages/AccountPages"),
    "ProfilePage",
  ),
});

const walletsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/wallets",
  component: lazyRouteComponent(
    () => import("../views/AccountPages/AccountPages"),
    "WalletsPage",
  ),
});

const cartRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/cart",
  component: lazyRouteComponent(
    () => import("../views/CartPage/CartPage"),
    "CartPage",
  ),
});

const orderConfirmationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/orders/$orderId/confirmation",
  component: lazyRouteComponent(
    () => import("../views/OrderConfirmationPage/OrderConfirmationPage"),
    "OrderConfirmationPage",
  ),
});

const nftDetailsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/nft/$nftId",
  component: NftDetailsPage,
});

export const routeTree = rootRoute.addChildren([
  homeRoute,
  nftDetailsRoute,
  cartRoute,
  orderConfirmationRoute,
  loginRoute,
  profileRoute,
  walletsRoute,
  paymentRoute,
]);

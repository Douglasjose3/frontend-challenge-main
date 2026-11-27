import "./PaymentPage.css";
import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, ChevronLeft, CreditCard, MoreVertical, Wallet } from "lucide-react";
import { createOrder, getCart, getWallets, type CreateOrderInput } from "../../lib/api";
import { DesktopPayment } from "./DesktopPayment";
import { MobileBottomNav } from "../../components/MobileBottomNav";
import { Button } from "../../components/ui/button";

const walletOptions = [
  { name: "WalletConnect", letter: "W", network: "Polygon" },
  { name: "MetaMask", letter: "M", network: "Ethereum" },
  { name: "Coinbase Wallet", letter: "C", network: "Ethereum" },
];

export function PaymentPage() {
  const navigate = useNavigate();
  const cartQuery = useQuery({ queryKey: ["cart"], queryFn: getCart });
  const walletsQuery = useQuery({ queryKey: ["wallets"], queryFn: getWallets });
  const [selectedWallet, setSelectedWallet] = useState("Coinbase Wallet");
  const [selectedAccount, setSelectedAccount] = useState("Reserva");
  const [network, setNetwork] = useState("Ethereum");
  const [notice, setNotice] = useState("");
  const idempotencyKey = useRef(
    localStorage.getItem("kurio-current-idempotency") ?? "",
  );
  if (!idempotencyKey.current) {
    idempotencyKey.current = crypto.randomUUID();
    localStorage.setItem("kurio-current-idempotency", idempotencyKey.current);
  }
  const orderMutation = useMutation({
    mutationFn: (input: CreateOrderInput) =>
      createOrder(input, idempotencyKey.current),
    onSuccess: async (result) => {
      if (result.status === "confirmed") {
        localStorage.removeItem("kurio-current-idempotency");
        await navigate({
          to: "/orders/$orderId/confirmation",
          params: { orderId: result.orderId },
        });
      } else
        setNotice(
          result.status === "pending"
            ? "Pedido pendente. Consulte novamente em instantes."
            : "O pagamento foi recusado. Seus itens continuam no carrinho.",
        );
    },
    onError: () =>
      setNotice(
        "Não foi possível confirmar o pagamento. Seus itens continuam no carrinho.",
      ),
  });
  const cart = cartQuery.data;
  const savedWallets = walletsQuery.data ?? [];

  return (
    <div className="site-shell payment-shell">
      <DesktopPayment
        cart={cart}
        loading={cartQuery.isLoading}
        failed={cartQuery.isError}
        confirming={orderMutation.isPending}
        notice={notice}
        onConfirm={(input) => {
          setNotice("");
          orderMutation.mutate(input);
        }}
        onRetry={() => void cartQuery.refetch()}
      />
      <div className="payment-mobile">
        <main className="payment-layout wrap">
          <div className="payment-main">
            <div className="payment-heading">
              <Link to="/cart" className="payment-back-inline" aria-label="Voltar ao carrinho">
                <ChevronLeft size={18} />
              </Link>
              <div>
                <h1>Pagamento com carteira</h1>
                <p>Revise sua carteira e a rede antes de confirmar.</p>
              </div>
            </div>
            <section className="connected-wallet">
              <div className="connected-wallet-heading">
                <div>
                  <h2>Carteira conectada</h2>
                  <p>{selectedWallet} conectada para esta compra</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setNotice("Escolha outra carteira abaixo para trocar.")
                  }
                >
                  Trocar carteira
                </button>
              </div>
              <div className="saved-wallet-choice">
                {savedWallets.length > 0 ? (
                  savedWallets.map((item) => (
                    <label key={item.id} className="saved-wallet-option">
                      <input
                        type="radio"
                        name="savedWallet"
                        checked={selectedAccount === item.alias}
                        onChange={() => {
                          setSelectedAccount(item.alias);
                          setSelectedWallet(item.walletType);
                          setNetwork(item.network);
                        }}
                      />
                      <span>
                        <strong>{item.alias}</strong>
                        <small>
                          {item.ensName || `${item.address.slice(0, 6)}…${item.address.slice(-4)}`}
                          <br />
                          Rede {item.network}
                        </small>
                      </span>
                      <MoreVertical size={15} />
                    </label>
                  ))
                ) : (
                  <>
                    <label className="saved-wallet-option">
                      <input
                        type="radio"
                        name="savedWallet"
                        checked={selectedAccount === "Reserva"}
                        onChange={() => {
                          setSelectedAccount("Reserva");
                          setNetwork("Polygon");
                        }}
                      />
                      <span>
                        <strong>Reserva</strong>
                        <small>
                          nova.kurio.eth
                          <br />
                          Rede Polygon
                        </small>
                      </span>
                      <MoreVertical size={15} />
                    </label>
                    <label className="saved-wallet-option">
                      <input
                        type="radio"
                        name="savedWallet"
                        checked={selectedAccount === "Principal"}
                        onChange={() => {
                          setSelectedAccount("Principal");
                          setNetwork("Ethereum");
                        }}
                      />
                      <span>
                        <strong>Principal</strong>
                        <small>
                          0xA91F...E82C
                          <br />
                          Rede principal Ethereum
                        </small>
                      </span>
                      <MoreVertical size={15} />
                    </label>
                  </>
                )}
              </div>
              <h3>Carteira e rede</h3>
              <div className="wallet-provider-list">
                {walletOptions.map((option) => (
                  <label
                    className={`wallet-provider${selectedWallet === option.name ? " wallet-provider-active" : ""}`}
                    key={option.name}
                  >
                    <span className="provider-mark" aria-hidden="true">
                      {option.name === "Coinbase Wallet" ? <Wallet size={20} /> : option.letter}
                    </span>
                    <span>{option.name}</span>
                    <input
                      type="radio"
                      name="walletProvider"
                      checked={selectedWallet === option.name}
                      onChange={() => {
                        setSelectedWallet(option.name);
                        setNetwork(option.network);
                        setNotice("");
                      }}
                    />
                  </label>
                ))}
              </div>
              <label className="payment-network">
                <span>Rede selecionada</span>
                <select
                  value={network}
                  onChange={(event) => setNetwork(event.target.value)}
                >
                  <option>Ethereum</option>
                  <option>Polygon</option>
                  <option>Solana</option>
                </select>
                <ChevronDown size={14} />
              </label>
            </section>
            {notice && (
              <p className="payment-notice" role="status">
                {notice}
              </p>
            )}
          </div>
          <aside className="payment-summary">
            <h2>Resumo do pedido</h2>
            {cartQuery.isLoading ? (
              <div className="summary-skeleton shimmer" />
            ) : (
              cart?.items.map(({ nft, quantity }) => (
                <div className="payment-item" key={nft.id}>
                  <img src={nft.image} alt={`Arte digital ${nft.name}`} />
                  <div>
                    <strong>{nft.name}</strong>
                    <span>Edição: {nft.editionOptions?.[2] ?? "1/50"}</span>
                    <b>{nft.price} ETH</b>
                  </div>
                  <small>× {quantity}</small>
                </div>
              ))
            )}
            <dl className="cart-totals">
              <div>
                <dt>Subtotal</dt>
                <dd>{cart?.subtotal ?? "—"} ETH</dd>
              </div>
              <div>
                <dt>Desconto do lançamento</dt>
                <dd>(-) {cart?.discount ?? "—"} ETH</dd>
              </div>
              <div>
                <dt>
                  Taxa de rede <small>Taxa estimada</small>
                </dt>
                <dd>{cart?.networkFee ?? "—"} ETH</dd>
              </div>
              <div className="grand-total">
                <dt>Total:</dt>
                <dd>{cart?.total ?? "—"} ETH</dd>
              </div>
            </dl>
            <Button
              className="checkout-button confirm-payment"
              disabled={
                !cart?.items.length ||
                orderMutation.isPending ||
                cartQuery.isLoading
              }
              onClick={() => {
                setNotice("");
                orderMutation.mutate({ wallet: selectedWallet, network });
              }}
            >
              {orderMutation.isPending ? "Confirmando..." : "Confirmar compra"}
            </Button>
            <p className="payment-disclaimer">
              Ao confirmar, você autoriza a transação simulada na rede
              selecionada.
            </p>
          </aside>
        </main>
        <footer className="payment-footer wrap">
          <Link to="/cart">Voltar ao carrinho</Link>
          <span>
            <CreditCard size={13} /> Pagamento de demonstração
          </span>
        </footer>
      </div>
      <MobileBottomNav active="cart" />
    </div>
  );
}

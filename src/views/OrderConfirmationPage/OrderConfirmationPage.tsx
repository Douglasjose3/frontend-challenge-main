import type { SVGProps } from "react";

type ThankYouIconProps = SVGProps<SVGSVGElement> & { size?: number };

// Proporção do Figma: 65.16 x 80
export function ThankYouIcon({ size = 65, ...props }: ThankYouIconProps) {
  return (
    <svg
      width={size}
      height={(size * 80) / 65.16}
      viewBox="0 -4.5 48 59"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {/* aba aberta do envelope (atrás do cartão) */}
      <path d="M16.5 7C18 3.4 30 3.4 31.5 7" />

      {/* cartão */}
      <rect x="11.5" y="7" width="25" height="20" rx="2" />

      {/* THANK */}
      <g strokeWidth="1.5">
        <path d="M14.2 12h3.2M15.8 12v5" />
        <path d="M18.3 12v5M21.5 12v5M18.3 14.5h3.2" />
        <path d="M22.4 17l1.6-5 1.6 5M22.9 15.5h2.2" />
        <path d="M26.5 17v-5l3.2 5v-5" />
        <path d="M30.6 12v5M33.8 12l-3.2 3M31.6 14.2l2.2 2.8" />
      </g>

      {/* YOU */}
      <g strokeWidth="1.5">
        <path d="M18 20l1.6 2.5L21.2 20M19.6 22.5V25" />
        <rect x="22.4" y="20" width="3.2" height="5" rx="1.4" />
        <path d="M26.8 20v3.4a1.6 1.6 0 0 0 3.2 0V20" />
      </g>

      {/* laterais da aba */}
      <path d="M8.2 21l3.3-3M39.8 21l-3.3-3" />

      {/* corpo do envelope */}
      <path d="M8.2 21v23a2 2 0 0 0 2 2h27.6a2 2 0 0 0 2-2V21" />

      {/* dobra frontal */}
      <path d="M9.5 44.5L24 30.5l14.5 14" />
    </svg>
  );
}

import "./OrderConfirmationPage.css";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink, X } from "lucide-react";
import { getOrder } from "../../lib/api";
// import { ThankYouIcon } from "../../components/icons/ThankYouIcon";

const routeApi = getRouteApi("/orders/$orderId/confirmation");

function formatReceiptDate(value: string) {
  const parts = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).formatToParts(new Date(`${value}T12:00:00`));
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value.replace(".", "") ?? "";
  return `${get("day")} ${get("month")}, ${get("year")}`;
}

export function OrderConfirmationPage() {
  const { orderId } = routeApi.useParams();
  const {
    data: order,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["orders", orderId],
    queryFn: () => getOrder(orderId),
  });

  if (isLoading)
    return (
      <main className="receipt-stage">
        <div
          className="receipt-loading shimmer"
          aria-label="Carregando recibo"
          aria-busy="true"
        />
      </main>
    );

  if (isError || !order) {
    const status = (error as { response?: { status?: number } } | null)
      ?.response?.status;
    return (
      <main className="receipt-stage">
        <section className="receipt-card receipt-state">
          <Link
            to="/"
            search={{
              q: "",
              category: "",
              network: "",
              sort: "recent",
              login: false,
            }}
            className="receipt-close"
            aria-label="Voltar ao início"
          >
            <X size={17} />
          </Link>
          <div className="receipt-state-icon">
            <X size={24} />
          </div>
          <h1>
            {status === 404
              ? "Pedido não encontrado"
              : "Não foi possível carregar o pedido"}
          </h1>
          <p>
            {status === 404
              ? "Não encontramos um recibo confirmado com este identificador."
              : "Confira sua conexão e tente novamente."}
          </p>
          <div className="receipt-state-actions">
            <Link
              to="/"
              search={{
                q: "",
                category: "",
                network: "",
                sort: "recent",
                login: false,
              }}
              className="receipt-secondary"
            >
              Voltar ao mercado
            </Link>
            {status !== 404 && (
              <button onClick={() => void refetch()}>Tentar novamente</button>
            )}
          </div>
        </section>
      </main>
    );
  }

  if (order.status !== "confirmed") {
    const isPending = order.status === "pending";
    return (
      <main className="receipt-stage">
        <section className="receipt-card receipt-state">
          <Link
            to="/"
            search={{
              q: "",
              category: "",
              network: "",
              sort: "recent",
              login: false,
            }}
            className="receipt-close"
            aria-label="Voltar ao início"
          >
            <X size={17} />
          </Link>
          <div className={`receipt-state-icon ${isPending ? "pending" : ""}`}>
            {isPending ? "…" : <X size={24} />}
          </div>
          <h1>
            {isPending ? "Pedido em processamento" : "Pagamento não confirmado"}
          </h1>
          <p>
            {isPending
              ? "Seu pedido continua pendente. Você pode consultar o estado novamente em instantes."
              : "A simulação não confirmou esta compra. Seus itens continuam no carrinho."}
          </p>
          <button
            className="receipt-state-retry"
            onClick={() => void refetch()}
          >
            {isPending ? "Consultar novamente" : "Verificar pedido"}{" "}
            <ArrowRight size={14} />
          </button>
          <Link to="/cart" className="receipt-secondary">
            Voltar ao carrinho
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="receipt-stage">
      <article className="receipt-card" aria-labelledby="receipt-heading">
        <Link
          to="/"
          search={{
            q: "",
            category: "",
            network: "",
            sort: "recent",
            login: false,
          }}
          className="receipt-close"
          aria-label="Fechar recibo e voltar ao início"
        >
          <X size={17} />
        </Link>

        <header className="receipt-success">
          <ThankYouIcon className="receipt-icon receipt-icon-mobile" />
          <svg className="receipt-icon receipt-icon-desktop" viewBox="0 0 65 80" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m23 7 4-4a8 8 0 0 1 11 0l4 4M6 25l-4 5v45a3 3 0 0 0 3 3h55a3 3 0 0 0 3-3V30l-5-5" />
            <path d="M6 34V9a3 3 0 0 1 3-3h46a3 3 0 0 1 3 3v29M2 34l18 20m43-20L45 54M3 75l24-27a7 7 0 0 1 11 0l24 27" />
            <g fill="currentColor" stroke="none" fontFamily="system-ui, sans-serif" fontSize="12.5" fontWeight="900" textAnchor="middle">
              <text x="32.5" y="25">THANK</text>
              <text x="32.5" y="39">YOU</text>
            </g>
          </svg>
          <h1 id="receipt-heading">Seus NFTs agora estão na sua carteira</h1>
        </header>

        <dl className="receipt-metadata">
          <div>
            <dt>ID da transação</dt>
            <dd>{order.transactionId}</dd>
          </div>
          <div>
            <dt>Data</dt>
            <dd>{formatReceiptDate(order.createdAt)}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>{order.total} ETH</dd>
          </div>
          <div>
            <dt>Carteira</dt>
            <dd>{order.wallet}</dd>
          </div>
        </dl>

        <section className="receipt-content">
          <h2>Detalhes da transação</h2>

          <div className="receipt-table">
            <div className="receipt-table-head">
              <span>NFTs</span>
              <span>Edições</span>
              <span>Subtotal</span>
            </div>

            <div className="receipt-lines">
              {order.items.map((item) => (
                <div
                  className="receipt-line"
                  key={`${item.name}-${item.tokenId}`}
                >
                  <div className="receipt-product">
                    <img src={item.image} alt={`Arte digital ${item.name}`} />
                    <span>
                      <strong>{item.name}</strong>
                      <small>ID do token: #{item.tokenId}</small>
                    </span>
                  </div>
                  <span className="receipt-quantity">(x {item.quantity})</span>
                  <strong className="receipt-subtotal">
                    {item.subtotal} ETH
                  </strong>
                </div>
              ))}
            </div>

            <dl className="receipt-total-lines">
              <div>
                <dt><span className="receipt-fee-mobile">Taxa</span><span className="receipt-fee-desktop">Taxa de rede</span></dt>
                <dd>{order.networkFee} ETH</dd>
              </div>
              <div className="receipt-grand-total">
                <dt>Total</dt>
                <dd>{order.total} ETH</dd>
              </div>
            </dl>
          </div>

          <p className="receipt-note">
            Transação confirmada na {order.network}. A propriedade foi
            transferida para sua carteira conectada e registrada na rede.
          </p>
          <a
            className="receipt-explorer"
            href="https://etherscan.io/"
            target="_blank"
            rel="noreferrer"
          >
            Ver no Etherscan <ExternalLink size={13} />
          </a>
        </section>

        <div className="receipt-bottom-bar" />
      </article>
    </main>
  );
}

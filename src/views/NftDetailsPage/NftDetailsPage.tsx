import { useFavorite } from '../../lib/favorites';
import { Header } from "../../components/Header/Header";
import { Footer } from "../../components/Footer/Footer";
import { SocialIcon } from "../../components/SocialLinks";
import "./NftDetailsPage.css";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ChevronLeft,
  ArrowRight,
  Check,
  Heart,
  Mail,
  Minus,
  Plus,
  ShoppingCart,
  Star,
  X,
  ZoomIn,
} from "lucide-react";
import { addCartItem, getCart, getNft, getNfts } from "../../lib/api";
import { Button } from "../../components/ui/button";
import { MobileBottomNav } from "../../components/MobileBottomNav";

const routeApi = getRouteApi("/nft/$nftId");

export function NftDetailsPage() {
  const { nftId } = routeApi.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState(1);
  const [edition, setEdition] = useState("1/50");
  const { liked, toggleFavorite, favoriteError } = useFavorite(nftId, () => void navigate({ to: "/login" }));
  const [activeTab, setActiveTab] = useState<"details" | "reviews">("details");
  const [zoomed, setZoomed] = useState(false);
  const [notice, setNotice] = useState("");
  const {
    data: nft,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["nfts", "detail", nftId],
    queryFn: () => getNft(nftId),
  });
  const { data: allNfts = [] } = useQuery({
    queryKey: ["nfts"],
    queryFn: getNfts,
  });
  const { data: cart } = useQuery({ queryKey: ["cart"], queryFn: getCart });
  const cartCount = cart?.items.reduce((total, line) => total + line.quantity, 0) ?? 0;
  const addToCart = useMutation({
    mutationFn: () => addCartItem({ nftId, quantity }),
    onSuccess: () => {
      setNotice(
        `${quantity} ${quantity === 1 ? "unidade adicionada" : "unidades adicionadas"} ao carrinho.`,
      );
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: () =>
      setNotice("Não foi possível adicionar ao carrinho. Tente novamente."),
  });

  if (isLoading) return <DetailsLoading />;
  if (isError || !nft) {
    const status = (error as { response?: { status?: number } } | null)
      ?.response?.status;
    return (
      <div className="site-shell">
        <header className="topbar wrap">
          <a href="/" className="brand">
            KURIO<span className="brand-dot">.</span>
          </a>
        </header>
        <main className="detail-error wrap">
          <span className="eyebrow">Detalhes do NFT</span>
          <h1>
            {status === 404
              ? "NFT não encontrado"
              : "Não foi possível carregar este NFT"}
          </h1>
          <p>
            {status === 404
              ? "Este item pode ter sido removido ou o endereço está incorreto."
              : "Verifique sua conexão e tente novamente."}
          </p>
          <div>
            <Link
              to="/"
              search={{
                q: "",
                category: "",
                network: "",
                sort: "recent",
                login: false,
              }}
              className="primary-button"
            >
              <ArrowLeft size={15} /> Voltar ao mercado
            </Link>
            {status !== 404 && (
              <button className="small-button" onClick={() => void refetch()}>
                Tentar novamente
              </button>
            )}
          </div>
        </main>
      </div>
    );
  }

  const images = [nft.image, nft.image, nft.image, nft.image];
  const related = allNfts.filter((item) => item.id !== nft.id).slice(0, 5);
  const reviews = nft.reviews ?? 19;
  const attributes = nft.attributes ?? [
    "Arte digital",
    "Edição limitada",
    "Propriedade verificada",
  ];
  const tokenId =
    nft.tokenId ?? nft.id.split("-").pop()?.replace(/^0/, "") ?? "042";
  const collection = nft.collection ?? "Kurio Editions";
  const fullDescription =
    nft.description ??
    `${nft.name} é uma obra digital colecionável da coleção ${collection}. Cada atributo fica armazenado nos metadados do token e verificado na rede. Esta peça foi criada para colecionadores que valorizam arte digital, raridade e procedência.`;

  const mobileDescription = nft.detailsDescription?.[0].match(/^.+?\.(?=\s|$)/)?.[0] ?? fullDescription.match(/^.+?\.(?=\s|$)/)?.[0] ?? fullDescription;

  return (
    <div className="site-shell detail-shell">
      <Header
        activeSection="mercado"
        onSearch={(q) => {
          void navigate({
            to: "/",
            hash: "mercado",
            search: { q, category: "", network: "", sort: "recent", login: false },
          });
        }}
      />

      <div className="mobile-detail-bar">
        <Link
          to="/"
          search={{
            q: "",
            category: "",
            network: "",
            sort: "recent",
            login: false,
          }}
          aria-label="Voltar ao mercado"
        >
          <ChevronLeft size={18} />
        </Link>
        <button
          aria-label={
            liked ? "Remover dos favoritos" : "Adicionar aos favoritos"
          }
          aria-pressed={liked}
          onClick={toggleFavorite}
        >
          <Heart size={17} fill={liked ? "currentColor" : "none"} />
        </button>
      </div>
      <main>
        {favoriteError && <p role="status">{favoriteError}</p>}
        <div className="breadcrumbs wrap">
          <Link
            to="/"
            search={{
              q: "",
              category: "",
              network: "",
              sort: "recent",
              login: false,
            }}
          >
            Início
          </Link>
          <span>/</span>
          <a href="/#mercado">Mercado</a>
        </div>
        <section className="detail-product wrap">
          <div className="detail-gallery">
            <div className="detail-thumbnails" aria-label="Imagens do NFT">
              {images.map((image, index) => (
                <button
                  className={index === 0 ? "thumb-active" : ""}
                  key={`${image}-${index}`}
                  onClick={() => setZoomed(false)}
                  aria-label={`Ver imagem ${index + 1} de ${images.length}`}
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
            <div className="detail-main-image">
              <img src={nft.image} alt={`Arte digital ${nft.name}`} />
              <button
                className="zoom-button"
                onClick={() => setZoomed(true)}
                aria-label="Ampliar imagem"
              >
                <ZoomIn size={18} />
              </button>
            </div>
          </div>
          <div className="detail-info">
            <p className="eyebrow">
              {collection}{" "}
              <span className="verified-mark" aria-label="Coleção verificada">
                <Check size={12} />
              </span>
            </p>
            <div className="detail-title-row">
              <h1>{nft.name}</h1>
              <span
                className="mobile-detail-rating"
                aria-label={`Avaliação 4.8 de 5 por ${reviews} colecionadores`}
              >
                <Star size={12} fill="currentColor" />
                <strong>4.8</strong>
                <span>({reviews})</span>
              </span>
            </div>
            <div className="detail-price-row">
              <strong>{nft.price} ETH</strong>
              <div
                className="rating"
                aria-label={`Avaliação 5 de 5 por ${reviews} colecionadores`}
              >
                {Array.from({ length: 5 }, (_, index) => (
                  <Star key={index} size={13} fill="currentColor" />
                ))}
                <span>{reviews} avaliações de colecionadores</span>
              </div>
            </div>
            <div className="detail-divider" />
            <h2>Sobre este NFT:</h2>
            <p className="detail-description desktop-detail-description">{fullDescription}</p>
            <p className="detail-description mobile-detail-description">{mobileDescription}</p>
            <div className="edition-group">
              <strong>Edição:</strong>
              <div className="edition-options">
                {(nft.editionOptions ?? ["1/1", "1/10", "1/50", "ABERTA"]).map(
                  (item) => (
                    <button
                      key={item}
                      value={item}
                      className={edition === item ? "edition-selected" : ""}
                      onClick={() => setEdition(item)}
                    >
                      {item}
                    </button>
                  ),
                )}
              </div>
            </div>
            <div className="purchase-row">
              <div className="quantity-control" aria-label="Quantidade">
                <button
                  aria-label="Diminuir quantidade"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                >
                  <Minus size={14} />
                </button>
                <output aria-live="polite">{quantity}</output>
                <button
                  aria-label="Aumentar quantidade"
                  disabled={quantity >= 5}
                  onClick={() => setQuantity((value) => Math.min(5, value + 1))}
                >
                  <Plus size={14} />
                </button>
              </div>
              <strong className="mobile-purchase-price">{nft.price} ETH</strong>
              <div className="purchase-actions">
                <Button
                  className="buy-button"
                  disabled={addToCart.isPending}
                  onClick={() => {
                    setNotice("");
                    addToCart.mutate();
                  }}
                >
                  {addToCart.isPending ? (
                    "Adicionando..."
                  ) : (
                    <>
                      <span className="desktop-buy-label">Comprar</span>
                      <span className="mobile-buy-label">Comprar NFT</span>
                    </>
                  )}
                </Button>
                <button
                  className={`favorite-button${liked ? " favorited" : ""}`}
                  aria-pressed={liked}
                  onClick={toggleFavorite}
                >
                  <Heart size={16} fill={liked ? "currentColor" : "none"} />
                  {liked ? "Favoritado" : "Favoritar"}
                </button>
                <Link to="/cart" className="detail-cart-icon" aria-label={`Carrinho, ${cartCount} ${cartCount === 1 ? "item" : "itens"}`}>
                  <ShoppingCart
                    size={16}
                    fill="currentColor"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                  <span className="cart-count" aria-hidden="true">{cartCount}</span>
                </Link>
              </div>
            </div>
            {notice && (
              <p
                className={`detail-notice${addToCart.isError ? " notice-error" : ""}`}
                role="status"
              >
                {notice}
              </p>
            )}
            <dl className="token-facts">
              <div>
                <dt>ID do token:</dt>
                <dd>#{tokenId}</dd>
              </div>
              <div>
                <dt>Coleção:</dt>
                <dd>{collection}</dd>
              </div>
              <div>
                <dt>Atributos:</dt>
                <dd>{attributes.join(", ")}</dd>
              </div>
            </dl>
            <div className="share-row">
              <strong>Compartilhar este NFT:</strong>
              <a href="#share-linkedin" aria-label="Compartilhar no LinkedIn">
                <SocialIcon name="LinkedIn" />
              </a>
              <a
                href="mailto:?subject=Veja%20este%20NFT"
                aria-label="Compartilhar por e-mail"
              >
                <Mail size={13} />
              </a>
              <a href="#share-x" aria-label="Compartilhar no X">
                <SocialIcon name="Twitter" />
              </a>
            </div>
          </div>
        </section>

        <section className="detail-description-section wrap">
          <div
            className="detail-tabs"
            role="tablist"
            aria-label="Informações do NFT"
          >
            <button
              role="tab"
              aria-selected={activeTab === "details"}
              className={activeTab === "details" ? "detail-tab-active" : ""}
              onClick={() => setActiveTab("details")}
            >
              Detalhes do NFT
            </button>
            <button
              role="tab"
              aria-selected={activeTab === "reviews"}
              className={activeTab === "reviews" ? "detail-tab-active" : ""}
              onClick={() => setActiveTab("reviews")}
            >
              Avaliações de colecionadores ({reviews})
            </button>
          </div>
          {activeTab === "details" ? (
            <div className="detail-copy">
              <p>
                {nft.detailsDescription?.[0] ??
                  `${fullDescription} A obra explora identidade, movimento e luz em um mundo digital sem fronteiras.`}
              </p>
              <p>
                {nft.detailsDescription?.[1] ??
                  "A propriedade inclui a arte em alta resolução, lançamentos exclusivos para colecionadores e um registro permanente de procedência registrada na rede. Uma parte dos direitos autorais apoia novos trabalhos e lançamentos da comunidade."}
              </p>
              <p>
                <strong>Rede:</strong>
                <br />
                Cunhado na rede {nft.network} com procedência imutável e
                metadados armazenados no IPFS.
              </p>
              <p>
                <strong>Contrato:</strong>
                <br />
                Direitos autorais do criador: 5% nas vendas secundárias, pagos
                automaticamente pelos mercados compatíveis.
              </p>
              <p>
                <strong>Direitos autorais:</strong>
                <br />
                0x7A42...19E8 · Contrato inteligente ERC-721 verificado.
              </p>
            </div>
          ) : (
            <div className="reviews-panel">
              <div className="reviews-score">
                <strong>5.0</strong>
                <span>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star key={index} size={15} fill="currentColor" />
                  ))}
                </span>
                <small>Com base em {reviews} avaliações</small>
              </div>
              <article>
                <strong>Arte incrível e procedência clara</strong>
                <span>★★★★★　Colecionador verificado</span>
                <p>
                  Uma peça especial, com ótima qualidade e entrega conforme a
                  descrição.
                </p>
              </article>
            </div>
          )}
        </section>

        <section className="related-section wrap">
          <div className="related-heading">
            <h2>Mais desta coleção</h2>
            <button aria-label="Ver mais da coleção">
              Ver coleção <ArrowRight size={15} />
            </button>
          </div>
          <div className="related-grid">
            {related.map((item) => (
              <Link
                key={item.id}
                to="/nft/$nftId"
                params={{ nftId: item.id }}
                className="related-card"
              >
                <img
                  src={item.image}
                  alt={`Arte digital ${item.name}`}
                  loading="lazy"
                />
                <span>{item.name}</span>
                <strong>{item.price} ETH</strong>
              </Link>
            ))}
          </div>
          <div className="related-dots" aria-label="Carrossel, página 2 de 3">
            <span />
            <span className="dot-active" />
            <span />
          </div>
        </section>
      </main>

      <Footer className="detail-footer" />

      <MobileBottomNav active="home" />
      {zoomed && (
        <div
          className="image-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Imagem ampliada de ${nft.name}`}
          onClick={() => setZoomed(false)}
        >
          <button
            aria-label="Fechar imagem ampliada"
            onClick={() => setZoomed(false)}
          >
            <X />
          </button>
          <img
            src={nft.image}
            alt={`Arte digital ${nft.name}`}
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

function DetailsLoading() {
  return (
    <div className="site-shell">
      <header className="topbar wrap">
        <a href="/" className="brand">
          KURIO<span className="brand-dot">.</span>
        </a>
      </header>
      <main
        className="detail-loading wrap"
        aria-label="Carregando detalhes do NFT"
        aria-busy="true"
      >
        <div className="detail-loading-image shimmer" />
        <div>
          <div className="skeleton-line shimmer" />
          <div className="skeleton-line short shimmer" />
          <div className="detail-loading-text shimmer" />
          <div className="detail-loading-text shimmer" />
        </div>
      </main>
    </div>
  );
}

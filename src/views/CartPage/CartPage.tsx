import { Footer } from '../../components/Footer/Footer'
import './CartPage.css'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowRight, ChevronDown, ChevronLeft, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { applyCartCoupon, getCart, getNfts, multiplyEth, removeCartItem, updateCartQuantity } from '../../lib/api'
import { Header } from '../../components/Header/Header'
import { MobileBottomNav } from '../../components/MobileBottomNav'

const exampleEditions: Record<string, string> = {
  'emerald-ape-042': '1/50',
  'violet-nomad-314': '1/1',
  'ivory-baron-088': '1/10',
  'golden-beat-207': '1/50',
}

const recommendedIds = [
  'cosmic-bloom-118',
  'violet-nomad-314',
  'ivory-baron-088',
  'golden-beat-207',
  'golden-signal-160',
]

export function CartPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [coupon, setCoupon] = useState('')
  const [couponMessage, setCouponMessage] = useState('')
  const cartQuery = useQuery({ queryKey: ['cart'], queryFn: getCart })
  const { data: suggestions = [] } = useQuery({ queryKey: ['nfts'], queryFn: getNfts })
  const refreshCart = () => queryClient.invalidateQueries({ queryKey: ['cart'] })
  const quantityMutation = useMutation({ mutationFn: updateCartQuantity, onSuccess: refreshCart })
  const removeMutation = useMutation({ mutationFn: removeCartItem, onSuccess: refreshCart })
  const couponMutation = useMutation({
    mutationFn: applyCartCoupon,
    onSuccess: (cart) => { setCouponMessage(`Cupom ${cart.couponCode} aplicado.`); void refreshCart() },
    onError: () => setCouponMessage('Cupom inválido ou expirado.'),
  })
  const cart = cartQuery.data
  const suggestionsById = new Map(suggestions.map((nft) => [nft.id, nft]))
  const featured = [
    ...recommendedIds.map((id) => suggestionsById.get(id)).filter((nft) => nft !== undefined),
    ...suggestions.filter((nft) => !recommendedIds.includes(nft.id)),
  ].slice(0, 5)

  return (
    <div className="site-shell cart-shell">
      <Header
        activeSection="mercado"
        onSearch={(q) => {
          void navigate({
            to: '/',
            hash: 'mercado',
            search: { q, category: '', network: '', sort: 'recent', login: false },
          })
        }}
      />
      <div className="cart-mobile-heading"><Link to="/" search={{ q: '', category: '', network: '', sort: 'recent', login: false }} aria-label="Voltar ao mercado"><ChevronLeft size={18} /></Link><h1>Carrinho de NFTs</h1><span /></div>
      <main>
        <div className="breadcrumbs wrap"><Link to="/" search={{ q: '', category: '', network: '', sort: 'recent', login: false }}>Início</Link><span>/</span><a href="/#mercado">Mercado</a><span>/</span><span>Carrinho</span></div>
        <section className="cart-layout wrap">
          <div className="cart-items-column">
            <div className="cart-table-head"><span>NFTs</span><span>Preço</span><span>Edições</span><span>Total</span><span aria-label="Ações" /></div>
            {cartQuery.isLoading ? <div className="cart-skeleton-list" aria-busy="true">{[0, 1, 2].map((item) => <div className="cart-skeleton shimmer" key={item} />)}</div> : cartQuery.isError ? <div className="cart-feedback"><h2>Não foi possível carregar o carrinho</h2><p>Tente novamente em instantes.</p><button className="small-button" onClick={() => void cartQuery.refetch()}>Tentar novamente</button></div> : cart?.items.length ? <div className="cart-lines">{cart.items.map(({ nft, quantity }) => <article className="cart-line" key={nft.id}><Link to="/nft/$nftId" params={{ nftId: nft.id }} className="cart-product"><picture className="catalog-artwork">{recommendedIds.includes(nft.id) && <source media="(max-width: 700px)" srcSet={`/images/cart-recommendations/${nft.id}.png`} />}<img src={nft.image} alt={`Arte digital ${nft.name}`} /></picture><span><strong>{nft.name}</strong><small className="cart-token">ID do token: #{nft.tokenId ?? nft.id.split('-').pop()}</small><small className="cart-edition">Edição: {exampleEditions[nft.id] ?? nft.editionOptions?.[0] ?? '1/50'}</small></span></Link><span className="cart-unit-price">{nft.price} ETH</span><div className="cart-quantity"><button aria-label={`Diminuir ${nft.name}`} disabled={quantity <= 1 || quantityMutation.isPending} onClick={() => quantityMutation.mutate({ nftId: nft.id, quantity: quantity - 1 })}><Minus size={13} /></button><output aria-live="polite">{quantity}</output><button aria-label={`Aumentar ${nft.name}`} disabled={quantity >= 20 || quantityMutation.isPending} onClick={() => quantityMutation.mutate({ nftId: nft.id, quantity: quantity + 1 })}><Plus size={13} /></button></div><strong className="cart-line-total">{multiplyEth(nft.price, quantity)} ETH</strong><button className="remove-line" aria-label={`Remover ${nft.name} do carrinho`} disabled={removeMutation.isPending} onClick={() => removeMutation.mutate(nft.id)}><Trash2 size={16} /></button></article>)}</div> : <div className="cart-empty"><ShoppingCart size={28} /><h2>Seu carrinho está vazio</h2><p>Explore o mercado e encontre sua próxima peça favorita.</p><Link to="/" search={{ q: '', category: '', network: '', sort: 'recent', login: false }} className="primary-button">Explorar NFTs <ArrowRight size={14} /></Link></div>}
          </div>

          <aside className="cart-summary" aria-label="Resumo da carteira"><h2>Resumo da carteira</h2><form className="coupon-form" onSubmit={(event) => { event.preventDefault(); setCouponMessage(''); couponMutation.mutate(coupon) }}><label htmlFor="coupon-code">Código promocional</label><div><input id="coupon-code" value={coupon} onChange={(event) => setCoupon(event.target.value)} placeholder="Digite o código promocional..." /><button type="submit" disabled={couponMutation.isPending || !coupon.trim()}>{couponMutation.isPending ? 'Aplicando...' : 'Aplicar'}</button></div>{couponMessage && <p className={couponMutation.isError ? 'coupon-error' : 'coupon-success'} role="status">{couponMessage}</p>}</form>
            {cartQuery.isLoading ? <div className="summary-skeleton shimmer" /> : cart && <><dl className="cart-totals"><div><dt>Subtotal</dt><dd>{cart.subtotal} ETH</dd></div><div className="cart-discount"><dt>Desconto do lançamento</dt><dd>(-) {cart.discount} ETH</dd></div><div><dt>Taxa de rede</dt><dd>{cart.networkFee} ETH<small>Taxa estimada</small></dd></div><div className="grand-total"><dt>Total</dt><dd>{cart.total} ETH</dd></div></dl><Link to="/payment" className="checkout-button" aria-disabled={!cart.items.length} onClick={(event) => { if (!cart.items.length) event.preventDefault() }}>Conectar e finalizar</Link></>}
            <Link to="/" search={{ q: '', category: '', network: '', sort: 'recent', login: false }} className="continue-shopping">Continuar explorando</Link>
          </aside>
        </section>

        <section className="cart-recommendations wrap" aria-labelledby="cart-recommendations-title">
          <div className="related-heading">
            <h2 id="cart-recommendations-title">Colecionadores também viram</h2>
            <button aria-label="Ver mais NFTs">Ver mais <ChevronDown size={14} /></button>
          </div>
          <div className="related-grid">
            {featured.map((nft) => (
              <Link key={nft.id} to="/nft/$nftId" params={{ nftId: nft.id }} className="related-card">
                <div className={nft.id === 'cosmic-bloom-118'
                  ? 'cart-recommendation-art cart-recommendation-art--portrait'
                  : 'cart-recommendation-art'}>
                  <img
                    src={recommendedIds.includes(nft.id) ? `/images/cart-recommendations/${nft.id}.png` : nft.image}
                    alt={`Arte digital ${nft.name}`}
                    loading="lazy"
                  />
                </div>
                <span>{nft.name}</span>
                <strong>{nft.price} ETH</strong>
              </Link>
            ))}
          </div>
          <div className="related-dots" aria-hidden="true">
            <span />
            <span className="dot-active" />
            <span />
          </div>
        </section>
      </main>
      <Footer className="cart-footer" />
      <MobileBottomNav active="cart" />
    </div>
  )
}

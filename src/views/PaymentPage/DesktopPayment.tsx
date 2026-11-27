import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { ChevronDown } from 'lucide-react'
import { Footer } from '../../components/Footer/Footer'
import { Header } from '../../components/Header/Header'
import { multiplyEth, type CartSummary, type CreateOrderInput } from '../../lib/api'

const homeSearch = { q: '', category: '', network: '', sort: 'recent', login: false }

const walletProviders = [
  ['WalletConnect', 'MetaMask · WalletConnect · Coinbase'],
  ['MetaMask', 'MetaMask'],
  ['Coinbase Wallet', 'Coinbase Wallet'],
] as const

type DesktopPaymentProps = {
  cart?: CartSummary
  loading: boolean
  failed: boolean
  unavailable: boolean
  confirming: boolean
  notice: string
  onConfirm: (input: CreateOrderInput) => void
  onResume?: () => void
  onRetry: () => void
}

export function DesktopPayment({
  cart, loading, failed, unavailable, confirming, notice, onConfirm, onResume, onRetry,
}: DesktopPaymentProps) {
  const navigate = useNavigate()
  const [wallet, setWallet] = useState('Coinbase Wallet')
  const [alternateWallet, setAlternateWallet] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (onResume) {
      onResume()
      return
    }
    if (failed || confirming || unavailable || loading || !cart?.items.length) return

    const network = new FormData(event.currentTarget).get('network')
    if (typeof network === 'string' && network) onConfirm({ wallet, network })
  }

  return (
    <div className="payment-desktop">
      <Header
        activeSection="mercado"
        onSearch={(q) => void navigate({ to: '/', hash: 'mercado', search: { ...homeSearch, q } })}
      />
      <main>
        <nav className="breadcrumbs wrap" aria-label="Caminho da página">
          <Link to="/" search={homeSearch}>Início</Link><span aria-hidden="true">/</span>
          <Link to="/" hash="mercado" search={homeSearch}>Mercado</Link><span aria-hidden="true">/</span>
          <span aria-current="page">Pagamento</span>
        </nav>
        <form className="payment-layout wrap" onSubmit={submit}>
          <section aria-labelledby="collector-profile-title">
            <h1 className="payment-title" id="collector-profile-title">Perfil do colecionador</h1>
            <div className="payment-grid">
              <div className="pay-field">
                <label htmlFor="pay-display-name">Nome de exibição<span className="pay-required" aria-hidden="true">*</span></label>
                <input id="pay-display-name" type="text" autoComplete="name" required />
              </div>
              <div className="pay-field">
                <label htmlFor="pay-username">Nome de usuário<span className="pay-required" aria-hidden="true">*</span></label>
                <input id="pay-username" type="text" autoComplete="username" required />
              </div>
              <div className="pay-field">
                <label htmlFor="pay-network">Rede<span className="pay-required" aria-hidden="true">*</span></label>
                <span className="pay-select">
                  <select id="pay-network" name="network" defaultValue="" required>
                    <option value="" disabled>Selecione uma rede</option>
                    <option>Ethereum</option><option>Polygon</option><option>Solana</option>
                  </select>
                  <ChevronDown size={14} aria-hidden="true" />
                </span>
              </div>
              <div className="pay-field">
                <label htmlFor="pay-profile-name">Nome do perfil<span className="pay-required" aria-hidden="true">*</span></label>
                <input id="pay-profile-name" type="text" required />
              </div>
              <div className="pay-field">
                <label htmlFor="pay-wallet-address">Endereço da carteira<span className="pay-required" aria-hidden="true">*</span></label>
                <input id="pay-wallet-address" type="text" placeholder="Endereço 0x da carteira" required />
              </div>
              <div className="pay-field pay-field--secondary">
                <input type="text" aria-label="ENS ou carteira secundária (opcional)" placeholder="ENS ou carteira secundária (opcional)" />
              </div>
              <div className="pay-field">
                <label htmlFor="pay-wallet-type">Tipo de carteira<span className="pay-required" aria-hidden="true">*</span></label>
                <span className="pay-select">
                  <select id="pay-wallet-type" value={wallet} onChange={(event) => setWallet(event.target.value)} required>
                    {walletProviders.map(([name]) => <option key={name}>{name}</option>)}
                  </select>
                  <ChevronDown size={14} aria-hidden="true" />
                </span>
              </div>
              <div className="pay-field">
                <label htmlFor="pay-referral">Código de indicação<span className="pay-required" aria-hidden="true">*</span></label>
                <input id="pay-referral" type="text" required />
              </div>
              <div className="pay-field">
                <label htmlFor="pay-email">E-mail<span className="pay-required" aria-hidden="true">*</span></label>
                <input id="pay-email" type="email" autoComplete="email" required />
              </div>
              <div className="pay-field pay-field--ens">
                <label htmlFor="pay-ens-name">Nome ENS<span className="pay-required" aria-hidden="true">*</span></label>
                <input id="pay-ens-name" type="text" placeholder=".eth" required />
              </div>
            </div>
            <label className="pay-check">
              <input type="checkbox" checked={alternateWallet} onChange={(event) => setAlternateWallet(event.target.checked)} />
              <span className="pay-check-mark" aria-hidden="true" />
              Usar outra carteira?
            </label>
            {alternateWallet && (
              <div className="pay-field pay-field--note">
                <label htmlFor="pay-other-wallet">Endereço da outra carteira</label>
                <input id="pay-other-wallet" type="text" required />
              </div>
            )}
            <div className="pay-field pay-field--note">
              <label htmlFor="pay-note">Observação do colecionador (opcional)</label>
              <textarea id="pay-note" />
            </div>
          </section>
          <section className="payment-summary" aria-labelledby="payment-items-title">
            <h2 className="payment-title" id="payment-items-title">Seus NFTs</h2>
            <div className="payment-table-head"><span>NFTs</span><span>Subtotal</span></div>
            {loading ? (
              <div className="payment-skeleton-list" aria-busy="true">
                {[0, 1, 2].map((item) => <div key={item} className="payment-skeleton shimmer" />)}
              </div>
            ) : failed ? (
              <div className="payment-feedback">
                <h3>Não foi possível carregar os NFTs</h3>
                <button type="button" className="small-button" onClick={onRetry}>Tentar novamente</button>
              </div>
            ) : cart?.items.length ? (
              <ul className="payment-lines">
                {cart.items.map(({ nft, quantity }) => (
                  <li key={nft.id} className="payment-line">
                    <div className="payment-product">
                      <img src={nft.id === "violet-nomad-314" ? "/images/cart-recommendations/violet-nomad-314.png" : nft.image} alt="" />
                      <span><strong>{nft.name}</strong><small>ID do token: #{nft.tokenId ?? nft.id.split('-').pop()}</small></span>
                    </div>
                    <span className="payment-quantity">(× {quantity})</span>
                    <strong className="payment-line-total">{multiplyEth(nft.price, quantity)} ETH</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="payment-feedback">
                <h3>Seu carrinho está vazio</h3>
                <Link to="/" hash="mercado" search={homeSearch} className="small-button">Explorar NFTs</Link>
              </div>
            )}
            <p className="payment-promo">Tem um código promocional? <Link to="/cart" hash="coupon-code">Aplique aqui</Link></p>
            <dl className="payment-totals">
              <div><dt>Subtotal</dt><dd>{cart?.subtotal ?? '—'} ETH</dd></div>
              <div><dt>Desconto do lançamento</dt><dd>(-) {cart?.discount ?? '—'}</dd></div>
              <div className="payment-network-total">
                <dt>Taxa de rede</dt><dd>{cart?.networkFee ?? '—'} ETH</dd>
                <small className="payment-fee-note">Taxa estimada</small>
              </div>
              <div className="payment-grand-total"><dt>Total</dt><dd>{cart?.total ?? '—'} ETH</dd></div>
            </dl>
            <fieldset className="payment-wallets">
              <legend>Carteira e rede</legend>
              {walletProviders.map(([name, label]) => (
                <label key={name} className={wallet === name ? 'wallet-option wallet-option--selected' : 'wallet-option'}>
                  <input type="radio" name="checkout-wallet" value={name} aria-label={name} checked={wallet === name} onChange={() => setWallet(name)} />
                  <span className="wallet-radio" aria-hidden="true" />
                  <span className={name === 'WalletConnect' ? 'wallet-chips' : undefined}>{label}</span>
                </label>
              ))}
            </fieldset>
            <button type="submit" formNoValidate={Boolean(onResume)} className="payment-submit" disabled={confirming || (!onResume && (failed || unavailable || loading || !cart?.items.length))}>
              {confirming ? 'Confirmando...' : onResume ? 'Retomar pagamento' : 'Confirmar compra'}
            </button>
            {notice && <p className="pay-error pay-error--submit" role="status">{notice}</p>}
          </section>
        </form>
      </main>
      <Footer className="payment-footer" />
    </div>
  )
}

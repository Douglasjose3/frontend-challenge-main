import './HomePage.css'
import { useRef, useState, useSyncExternalStore } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowRight, ChevronDown, ChevronRight, Heart,
  Search, SlidersHorizontal, Sparkles, X,
} from 'lucide-react'
import { getCatalog, type Nft } from '../../lib/api'
import { useFavorite } from '../../lib/favorites'
import { Footer } from '../../components/Footer/Footer'
import { MobileBottomNav } from '../../components/MobileBottomNav'
import { Header } from '../../components/Header/Header'
import { LoginDialog } from '../LoginPage/LoginPage'

const categories = [
  ['Arte digital', 33], ['Fotografia', 12], ['Música', 65], ['Arte 3D', 39],
  ['Colecionáveis', 23], ['Generativa', 17], ['Jogos', 19], ['Assinaturas', 13], ['Utilidade', 18],
] as const
const networks = [['Ethereum', 119], ['Polygon', 78], ['Solana', 86]] as const

function useCatalog() {
  const search = homeRouteApi.useSearch()
  const navigate = useNavigate({ from: '/' })
  const update = (next: Partial<typeof search>) => navigate({ search: (prev) => ({ ...prev, ...(Object.keys(next).some((key) => ['q', 'category', 'network', 'sort', 'min', 'max'].includes(key)) ? { page: undefined } : {}), ...next }), replace: false })
  return { search, update }
}
const homeRouteApi = getRouteApi('/')

const homeMobileQuery = '(max-width: 700px)'
const mobileCatalogImages: Record<string, string> = {
  'sage-nomad-009': 'violet-nomad-314',
  'neon-vessel-552': 'ivory-baron-088',
  'golden-beat-207': 'golden-beat-207',
}

function subscribeToMobileLayout(onChange: () => void) {
  const query = window.matchMedia(homeMobileQuery)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function isMobileLayout() {
  return window.matchMedia(homeMobileQuery).matches
}

function ArtworkCard({ nft, priority }: { nft: Nft; priority: boolean }) {
  const { update } = useCatalog()
  const { liked, toggleFavorite, favoriteError } = useFavorite(nft.id, () => void update({ login: true }))
  return (
    <article className="art-card">
      {nft.previousPrice && <span className="mobile-art-rarity">RARO</span>}
      <Link to="/nft/$nftId" params={{ nftId: nft.id }} className="art-image-link" aria-label={`Ver detalhes de ${nft.name}`}>
        <picture className="catalog-artwork">
          {mobileCatalogImages[nft.id] && <source media={homeMobileQuery} srcSet={`/images/cart-recommendations/${mobileCatalogImages[nft.id]}.png`} />}
          <img className="art-image" src={nft.image} alt={`Arte digital ${nft.name}`} loading={priority ? "eager" : "lazy"} />
        </picture>
      </Link>
      <button className={`heart-button${liked ? ' is-liked' : ''}`} aria-label={liked ? 'Remover dos favoritos' : 'Adicionar aos favoritos'} aria-pressed={liked} onClick={toggleFavorite}>
        <Heart size={17} fill={liked ? 'currentColor' : 'none'} />
      </button>
      {favoriteError && <small role="status">{favoriteError}</small>}
      <div className="art-meta">
        <div><h3><Link to="/nft/$nftId" params={{ nftId: nft.id }}>{nft.name}</Link></h3><span className="creator">por {nft.artist}</span></div>
        <div className="price-line"><strong>{nft.price} ETH</strong>{nft.previousPrice && <del>{nft.previousPrice} ETH</del>}</div>
      </div>
    </article>
  )
}

export function HomePage() {
  const navigate = useNavigate({ from: '/' })
  const { search, update } = useCatalog()
  const mobileLayout = useSyncExternalStore(subscribeToMobileLayout, isMobileLayout)
  const mobileSearch = useRef<HTMLInputElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [priceLow, setPriceLow] = useState('0,02')
  const [priceHigh, setPriceHigh] = useState('12,30')
  const { q, category, network, sort, page = 1, min, max } = search
  const filters = { q, category, network, sort, page, min, max }
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ['nfts', 'catalog', filters],
    queryFn: ({ signal }) => getCatalog(filters, signal),
  })
  const visibleNfts = [...(data?.items ?? [])]
  if (mobileLayout && page === 1 && !search.q && !search.category && !search.network && search.sort === 'recent') {
    const goldenIndex = visibleNfts.findIndex((nft) => nft.id === 'golden-beat-207')
    if (goldenIndex > 3) {
      const [golden] = visibleNfts.splice(goldenIndex, 1)
      visibleNfts.splice(3, 0, golden)
    }
  }

  return (
    <div className="site-shell home-shell">
      <Header
        activeSection="inicio"
        query={search.q}
        onSearch={(q) => update({ q })}
        menuOpen={menuOpen}
        onMenuOpenChange={setMenuOpen}
      />
      <form className="mobile-home-search wrap" onSubmit={(event) => { event.preventDefault(); update({ q: (new FormData(event.currentTarget).get('q') as string) || '' }) }}><label><Search size={15} /><input ref={mobileSearch} name="q" placeholder="Explorar coleções" key={search.q} defaultValue={search.q} aria-label="Explorar coleções" /></label><button type="button" aria-label="Abrir filtros" onClick={() => setMenuOpen(true)}><SlidersHorizontal size={17} /></button></form>

      <main>
        <section className="hero wrap" id="inicio">
          <div className="hero-copy">
            <span className="eyebrow">Bem-vindo à Kurio</span>
            <h1><span className="desktop-hero-title">SEJA DONO DO FUTURO<br />DA ARTE DIGITAL</span><span className="mobile-hero-title">SEJA DONO DA<br />CULTURA DIGITAL</span></h1>
            <p><span className="desktop-hero-copy">Descubra NFTs selecionados de criadores emergentes e consagrados. Colecione arte digital rara, apoie artistas e tenha uma parte da cultura da internet.</span><span className="mobile-hero-copy">Descubra NFTs selecionados de criadores do mundo todo.</span></p>
            <a className="primary-button" href="#mercado"><span className="desktop-hero-action">Explorar</span><span className="mobile-hero-action">Explorar</span><ArrowRight size={15} /></a>
            <div className="hero-dots" aria-hidden="true"><span className="selected" /><span /><span /></div>
          </div>
          <div className="hero-art-wrap"><img className="hero-art" fetchPriority="high" src="/images/emerald-ape.webp" alt="Macaco ilustrado com jaqueta verde e óculos dourados" /><img className="mobile-hero-preview" src="/images/cart-recommendations/violet-nomad-314.png" alt="" /><div className="hero-caption"><Sparkles size={14} /> Em destaque <span>01 / 03</span></div></div>
        </section>

        <section className="market-section wrap" id="mercado">
          <aside className="market-sidebar" aria-label="Filtros do catálogo">
            <div className={`filters${menuOpen ? ' filters-open' : ''}`}>
              <section className="collection-filter">
                <div className="filters-heading"><h2>Coleções</h2><button className="filters-close" aria-label="Fechar filtros" onClick={() => setMenuOpen(false)}><X size={18} /></button></div>
                <div className="filter-list">{categories.map(([name, count]) => <button key={name} className={`filter-option${search.category === name ? ' filter-active' : ''}`} onClick={() => update({ category: search.category === name ? '' : name })}><span>{name}</span><span>({count})</span></button>)}</div>
              </section>
              <section className="filter-block price-filter"><h3>Faixa de preço</h3><div className="price-controls"><div className="range-visual" aria-hidden="true"><span /><span /><i /></div><div className="price-range"><span>Preço:</span><label><span className="sr-only">Preço mínimo</span><input value={priceLow} onChange={(e) => setPriceLow(e.target.value)} aria-label="Preço mínimo em ETH" /></label><span>–</span><label><span className="sr-only">Preço máximo</span><input value={priceHigh} onChange={(e) => setPriceHigh(e.target.value)} aria-label="Preço máximo em ETH" /></label><small>ETH</small></div><button className="small-button" onClick={() => {
                const minimum = priceLow.replace(',', '.')
                const maximum = priceHigh.replace(',', '.')
                if ([minimum, maximum].every((value) => /^\d+(\.\d+)?$/.test(value)) && Number(minimum) <= Number(maximum)) {
                  void update({ min: minimum, max: maximum })
                  setMenuOpen(false)
                }
              }}>Aplicar</button></div></section>
              <div className="filter-block network-filter"><h3>Rede</h3>{networks.map(([name, count]) => <button key={name} className={`filter-option${search.network === name ? ' filter-active' : ''}`} onClick={() => update({ network: search.network === name ? '' : name })}><span>{name}</span><span>({count})</span></button>)}</div>
            </div>
            <div className="featured-offer"><span>NFT em destaque</span><strong>Oferta limitada</strong><img src="/images/sage-nomad.png" alt="Macaco colecionável com moletom violeta" /></div>
          </aside>

          <div className="catalog-content">
            <h2 className="sr-only">Catálogo de NFTs</h2>
            <div className="catalog-toolbar">
              <div className="catalog-tabs"><button className={!search.category ? 'tab-active' : ''} onClick={() => update({ category: '' })}>Todos os NFTs</button><button onClick={() => update({ category: 'Arte digital' })}>Novos Lançamentos</button><button onClick={() => update({ sort: 'price-asc' })}>Em alta</button></div>
              <label className="sort-control"><span>Ordenar por:</span><select value={search.sort} onChange={(event) => update({ sort: event.target.value })} aria-label="Ordenar NFTs"><option value="recent">Listados recentemente</option><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option></select><ChevronDown size={16} /></label>
            </div>
            <div className="mobile-filter-row"><button onClick={() => setMenuOpen(true)}><SlidersHorizontal size={16} /> Filtros</button><span>{data?.total ?? 0} itens</span></div>
            {isError ? <div className="state-panel"><h2>Não foi possível carregar o catálogo</h2><p>Confira sua conexão e tente novamente.</p><button className="small-button" onClick={() => void refetch()}>Tentar novamente</button></div> : <div className="nft-grid" aria-busy={isLoading || isFetching}>
              {isLoading ? (
                Array.from({ length: 9 }, (_, index) => (
                  <div className="skeleton-card" key={index}>
                    <div className="skeleton-image shimmer" />
                    <div className="skeleton-line shimmer" />
                    <div className="skeleton-line short shimmer" />
                  </div>
                ))
            ) : visibleNfts.length ? (
                visibleNfts.map((nft, index) => <ArtworkCard key={nft.id} nft={nft} priority={index < 2} />)
              ) : (
                <div className="empty-state">
                  <h2>Nenhuma arte encontrada</h2>
                  <p>Experimente mudar os filtros ou a busca.</p>
                  <button className="small-button" onClick={() => update({ q: '', category: '', network: '', min: undefined, max: undefined })}>Limpar filtros</button>
                </div>
              )}
            </div>}
            {data && data.pages > 1 && <nav className="pagination" aria-label="Paginação do catálogo">
              {Array.from({ length: data.pages }, (_, index) => index + 1).map((number) =>
                <button key={number} className={number === page ? 'page-current' : undefined} aria-current={number === page ? 'page' : undefined} onClick={() => void update({ page: number === 1 ? undefined : number })}>{number}</button>,
              )}
              <button aria-label="Próxima página" disabled={page >= data.pages} onClick={() => void update({ page: page + 1 })}><ChevronRight size={16} /></button>
            </nav>}
          </div>
        </section>

        <section className="feature-row wrap" id="criadores">
          <article className="feature-tile"><img src="/images/emerald-ape.webp" alt="Personagem da coleção de edição limitada" /><div><h2>Lançamentos gênesis<br />de edição limitada</h2><p>Colecione edições escassas diretamente dos criadores da revelação.</p><a href="#mercado">Explorar <ArrowRight size={14} /></a></div></article>
          <article className="feature-tile"><img src="/images/neon-vessel.png" alt="Personagem da coleção de arte digital" /><div><h2>Arte digital selecionada<br />e muito mais</h2><p>Explore novos artistas, coleções verificadas e obras digitais que definem o agora.</p><a href="#mercado">Explorar <ArrowRight size={14} /></a></div></article>
        </section>

        <section className="journal wrap" id="aprenda" aria-labelledby="journal-title">
          <header className="journal-heading">
            <h2 id="journal-title">Diário da Cunhagem</h2>
            <p>Histórias, guias e insights para colecionadores sobre o universo da propriedade digital.</p>
          </header>
          <div className="journal-grid">
            {[
              ['nft-ownership', '12 de setembro', 6, 'Como funciona a propriedade de NFTs', 'Aprenda a colecionar, negociar e verificar ativos digitais.'],
              ['digital-artists', '13 de setembro', 2, '10 artistas digitais para acompanhar', 'Conheça criadores que moldam a cultura digital.'],
              ['rarity', '15 de setembro', 3, 'Raridade, atributos e procedência', 'Entenda raridade, procedência, direitos autorais e utilidade.'],
              ['wallet-security', '15 de setembro', 2, 'Como proteger sua carteira', 'Proteja sua carteira, seus ativos e sua identidade.'],
            ].map(([image, date, minutes, title, summary]) => (
              <article className="journal-card" key={image}>
                <img src={`/images/journal-${image}.png`} alt="" loading="lazy" width={268} height={195} />
                <div className="journal-card-content">
                  <p className="journal-card-meta">{date}　|　Leitura de {minutes} min</p>
                  <h3>{title}</h3>
                  <p>{summary}</p>
                  <a href="#mercado">Ler mais <span aria-hidden="true">→</span></a>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <Footer catalogHref="#mercado" />
      {search.login && <LoginDialog
        onClose={() => update({ login: false, resumePayment: undefined })}
        onAuthenticated={search.resumePayment ? () => void navigate({ to: '/payment', replace: true }) : undefined}
      />}
      <MobileBottomNav active="home" onSearch={() => mobileSearch.current?.focus()} />
    </div>
  )
}

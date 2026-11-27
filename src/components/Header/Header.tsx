import { useState, type FormEvent } from 'react'
import { getRouteApi, Link, useLocation } from '@tanstack/react-router'
import { LogIn, Menu, Search, X } from 'lucide-react'
import { CartLink } from '../CartLink'

const sections = [
  ['inicio', 'Início'],
  ['mercado', 'Mercado'],
  ['criadores', 'Criadores'],
  ['aprenda', 'Aprenda'],
] as const

const homeRoute = getRouteApi('/')
const defaultSearch = { q: '', category: '', network: '', sort: 'recent', login: false }

type HeaderProps = {
  activeSection?: (typeof sections)[number][0]
  query?: string
  onSearch: (query: string) => void
  menuOpen?: boolean
  onMenuOpenChange?: (open: boolean) => void
}

export function Header({
  activeSection,
  query = '',
  onSearch,
  menuOpen,
  onMenuOpenChange,
}: HeaderProps) {
  const { pathname, hash } = useLocation()
  const homeSearch = homeRoute.useSearch({ shouldThrow: false }) ?? defaultSearch
  const section = pathname === '/' && hash ? hash : activeSection
  const [searchOpen, setSearchOpen] = useState(false)
  const [localMenuOpen, setLocalMenuOpen] = useState(false)
  const isMenuOpen = menuOpen ?? localMenuOpen
  const setMenuOpen = onMenuOpenChange ?? setLocalMenuOpen

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('q')
    onSearch(typeof value === 'string' ? value : '')
  }

  return (
    <header className="topbar wrap">
      <Link to="/" hash="inicio" search={homeSearch} className="brand" aria-label="Kurio, início">
        KURIO<span className="brand-dot">.</span>
      </Link>
      <button
        className="mobile-menu icon-button"
        aria-label={isMenuOpen ? 'Fechar menu' : 'Abrir menu'}
        onClick={() => setMenuOpen(!isMenuOpen)}
      >
        {isMenuOpen ? <X /> : <Menu />}
      </button>
      <nav className={`main-nav${isMenuOpen ? ' nav-open' : ''}`} aria-label="Navegação principal">
        {sections.map(([id, label]) => (
          <Link
            key={id}
            to="/"
            hash={id}
            search={homeSearch}
            activeOptions={{ includeHash: true, includeSearch: false, exact: true }}
            activeProps={{ className: '' }}
            className={section === id ? 'active' : undefined}
            aria-current={section === id ? 'location' : undefined}
            onClick={() => setMenuOpen(false)}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="top-actions">
        <button className="icon-button search-toggle" aria-label="Buscar NFTs" onClick={() => setSearchOpen((open) => !open)}>
          <Search size={19} />
        </button>
        <CartLink />
        <Link to="/login" className="login-button"><LogIn size={14} />Entrar</Link>
      </div>
      {searchOpen && (
        <form className="quick-search" onSubmit={submitSearch}>
          <Search size={17} />
          <input autoFocus name="q" placeholder="Buscar arte ou criador" defaultValue={query} aria-label="Buscar arte ou criador" />
          <button type="button" aria-label="Fechar busca" onClick={() => setSearchOpen(false)}><X size={17} /></button>
        </form>
      )}
    </header>
  )
}

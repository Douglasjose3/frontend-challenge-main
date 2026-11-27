import './AccountPages.css'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Bell, CircleHelp, Download, Eye, EyeOff, LogIn, Heart, LogOut, Menu, Search, ShoppingCart, UserRound, Wallet as WalletIcon, X } from 'lucide-react'
import { createWallet, getProfile, getWallets, updatePassword, updateProfile, type CollectorProfile, type CollectorWallet, type WalletInput } from '../../lib/api'
import { Header } from '../../components/Header/Header'
import { CartLink } from '../../components/CartLink'
import { Button } from '../../components/ui/button'

function AccountHeader() {
  return <header className="topbar wrap"><a href="/" className="brand" aria-label="Kurio, início">KURIO<span className="brand-dot">.</span></a><nav className="main-nav" aria-label="Navegação principal"><Link to="/" search={{ q: '', category: '', network: '', sort: 'recent', login: false }} className="active">Início</Link><a href="/#mercado">Mercado</a><a href="/#criadores">Criadores</a><a href="/#aprenda">Aprenda</a></nav><div className="top-actions"><button className="icon-button" aria-label="Buscar"><Search size={18} /></button><CartLink /><Link to="/login" className="login-button"><LogIn size={14} />Entrar</Link></div></header>
}

function AccountSidebar({ active }: { active: 'profile' | 'wallets' }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const items = [
    { name: 'Dados do perfil', href: '/profile', icon: UserRound, active: active === 'profile' },
    { name: 'Carteiras', href: '/wallets', icon: WalletIcon, active: active === 'wallets' },
    { name: 'Atividade', href: '#atividade', icon: ShoppingCart },
    { name: 'Lista de interesse', href: '#favoritos', icon: Heart },
    { name: 'Ofertas', href: '#ofertas', icon: Bell },
    { name: 'Arquivos baixados', href: '#downloads', icon: Download },
    { name: 'Suporte', href: '#suporte', icon: CircleHelp },
  ]
  return <aside className={`account-sidebar${mobileOpen ? ' sidebar-open' : ''}`}><div className="sidebar-title"><h2>Meu perfil</h2><button className="sidebar-mobile-toggle" aria-label={mobileOpen ? 'Fechar navegação' : 'Abrir navegação'} onClick={() => setMobileOpen((open) => !open)}>{mobileOpen ? <X size={17} /> : <Menu size={17} />}</button></div><nav aria-label="Área do colecionador">{items.map(({ name, href, icon: Icon, active: isActive }) => href === '/profile' || href === '/wallets' ? <Link key={name} to={href} className={isActive ? 'account-nav-active' : ''} onClick={() => setMobileOpen(false)}><Icon size={14} />{name}</Link> : <a key={name} href={href} onClick={() => setMobileOpen(false)}><Icon size={14} />{name}</a>)}</nav><button className="account-logout" onClick={() => { localStorage.removeItem('kurio-session'); window.location.assign('/') }}><LogOut size={14} />Sair</button></aside>
}

function AccountLayout({ active, children }: { active: 'profile' | 'wallets'; children: ReactNode }) {
  const navigate = useNavigate()
  return <div className="site-shell collector-account">
    <div className="account-desktop-header">
      <Header activeSection="inicio" onSearch={(q) => {
        void navigate({ to: '/', hash: 'mercado', search: { q, category: '', network: '', sort: 'recent', login: false } })
      }} />
    </div>
    <div className="account-original-header"><AccountHeader /></div><main className="account-layout wrap"><AccountSidebar active={active} /><div className="account-content">{children}</div></main></div>
}

function Field({ label, value, onChange, required = false, type = 'text', placeholder = '', autoComplete }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; type?: string; placeholder?: string; autoComplete?: string }) {
  const id = label.toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g, '-')
  return <label className="account-field" htmlFor={id}><span>{label}{required && <b aria-hidden="true">*</b>}</span><input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} autoComplete={autoComplete} /></label>
}

function PasswordField({ label, value, onChange, required = false }: { label: string; value: string; onChange: (value: string) => void; required?: boolean }) {
  const [visible, setVisible] = useState(false)
  const id = `password-${label.toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g, '-')}`
  return <label className="account-field" htmlFor={id}><span>{label}{required && <b aria-hidden="true">*</b>}</span><div className="account-password"><input id={id} type={visible ? 'text' : 'password'} value={value} onChange={(event) => onChange(event.target.value)} required={required} minLength={required ? 8 : undefined} autoComplete="current-password" /><span aria-hidden="true">◉</span><button type="button" aria-label={visible ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`} onClick={() => setVisible(!visible)}>{visible ? <Eye size={16} /> : <EyeOff size={16} />}</button></div></label>
}

export function ProfilePage() {
  const queryClient = useQueryClient()
  const profileQuery = useQuery({ queryKey: ['profile'], queryFn: getProfile })
  if (profileQuery.isLoading) return <AccountLayout active="profile"><div className="account-skeleton shimmer" /></AccountLayout>
  if (profileQuery.isError || !profileQuery.data) return <AccountLayout active="profile"><div className="account-error"><h1>Não foi possível carregar seu perfil</h1><button onClick={() => void profileQuery.refetch()}>Tentar novamente</button></div></AccountLayout>
  return <ProfileForm key={profileQuery.data.email} profile={profileQuery.data} onSaved={() => void queryClient.invalidateQueries({ queryKey: ['profile'] })} />
}

function ProfileForm({ profile, onSaved }: { profile: CollectorProfile; onSaved: () => void }) {
  const [form, setForm] = useState(profile)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [notice, setNotice] = useState('')
  const [avatarError, setAvatarError] = useState('')
  const profileMutation = useMutation({ mutationFn: updateProfile, onSuccess: (updated) => { setForm(updated); onSaved(); setNotice('Perfil salvo com sucesso.') }, onError: () => setNotice('Não foi possível salvar o perfil. Confira os campos.') })
  const passwordMutation = useMutation({ mutationFn: updatePassword })
  const set = (key: keyof CollectorProfile, value: string) => setForm((current) => ({ ...current, [key]: value }))
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setNotice(''); setAvatarError('')
    if (newPassword && newPassword !== confirmPassword) { setNotice('A nova senha e a confirmação não coincidem.'); return }
    try {
      if (newPassword) {
        await passwordMutation.mutateAsync({ currentPassword, newPassword })
        setCurrentPassword(''); setNewPassword(''); setConfirmPassword('')
      }
      await profileMutation.mutateAsync(form)
    } catch (error) {
      const status = (error as { response?: { status?: number } }).response?.status
      setNotice(status === 401 ? 'A senha atual está incorreta.' : 'Não foi possível salvar as alterações.')
    }
  }
  const chooseAvatar = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/') || file.size > 2_000_000) { setAvatarError('Escolha uma imagem de até 2 MB.'); return }
    const reader = new FileReader()
    reader.onload = () => set('avatarUrl', String(reader.result))
    reader.readAsDataURL(file)
  }

  return <AccountLayout active="profile"><form className="profile-form" onSubmit={(event) => void submit(event)}><h1>Perfil do colecionador</h1><div className="profile-fields"><Field label="Nome de exibição" value={form.displayName} onChange={(v) => set('displayName', v)} required autoComplete="name" /><Field label="Nome de usuário" value={form.username} onChange={(v) => set('username', v)} required autoComplete="username" /><Field label="E-mail" value={form.email} onChange={(v) => set('email', v)} type="email" required autoComplete="email" /><label className="account-field"><span>Nome ENS <b>*</b></span><div className="ens-input"><select aria-label="Sufixo do nome ENS" defaultValue=".eth"><option>.eth</option><option>.xyz</option></select><input value={form.ensName} onChange={(event) => set('ensName', event.target.value)} required /></div></label><Field label="Apelido da carteira" value={form.walletNickname} onChange={(v) => set('walletNickname', v)} required /><div className="avatar-row"><strong>Avatar</strong><div className="avatar-preview">{form.avatarUrl ? <img src={form.avatarUrl} alt="Prévia do avatar" /> : <UserRound size={21} />}</div><label className="avatar-upload">Alterar<input type="file" accept="image/*" onChange={(event) => chooseAvatar(event.target.files?.[0])} /></label><button type="button" className="avatar-remove" onClick={() => set('avatarUrl', '')}>Remover</button>{avatarError && <span className="form-error">{avatarError}</span>}</div></div><section className="password-section"><h2>Alterar senha</h2><div className="password-fields"><PasswordField label="Senha atual" value={currentPassword} onChange={setCurrentPassword} required={Boolean(newPassword)} /><PasswordField label="Nova senha" value={newPassword} onChange={setNewPassword} required={Boolean(currentPassword)} /><PasswordField label="Confirmar nova senha" value={confirmPassword} onChange={setConfirmPassword} required={Boolean(newPassword)} /></div></section>{notice && <p className={notice.includes('sucesso') ? 'account-success' : 'form-error'} role="status">{notice}</p>}<Button className="account-submit" type="submit" disabled={profileMutation.isPending || passwordMutation.isPending}>{profileMutation.isPending || passwordMutation.isPending ? 'Salvando...' : 'Salvar'}</Button></form></AccountLayout>
}

const emptyWallet = (primary: boolean): WalletInput => ({ displayName: '', alias: '', network: '', profileName: '', address: '', secondaryAddress: '', walletType: '', email: '', referralCode: '', ensName: '', primary })

export function WalletsPage() {
  const queryClient = useQueryClient()
  const walletQuery = useQuery({ queryKey: ['wallets'], queryFn: getWallets })
  const [wallet, setWallet] = useState<WalletInput>(() => emptyWallet(true))
  const [secondary, setSecondary] = useState<WalletInput>(() => emptyWallet(false))
  const [showSecondary, setShowSecondary] = useState(false)
  const [sameAsPrimary, setSameAsPrimary] = useState(false)
  const [notice, setNotice] = useState('')
  const createMutation = useMutation({ mutationFn: createWallet, onSuccess: () => { setNotice('Carteira salva com sucesso.'); void queryClient.invalidateQueries({ queryKey: ['wallets'] }) }, onError: (error) => { const status = (error as { response?: { status?: number } }).response?.status; setNotice(status === 409 ? 'Este endereço já está cadastrado.' : 'Não foi possível salvar a carteira.') } })
  const updateWallet = (which: 'primary' | 'secondary', key: keyof WalletInput, value: string) => {
    const setter = which === 'primary' ? setWallet : setSecondary
    setter((current) => ({ ...current, [key]: value }))
  }
  const submitWallet = (event: FormEvent<HTMLFormElement>, value: WalletInput) => { event.preventDefault(); setNotice(''); createMutation.mutate(value) }
  const savedPrimary = walletQuery.data?.find((item) => item.primary)
  const savedSecondary = walletQuery.data?.filter((item) => !item.primary) ?? []

  return <AccountLayout active="wallets"><div className="wallets-page"><div className="wallet-section-heading"><div><h1>Carteira principal</h1><p>Estas carteiras ficam disponíveis no pagamento e para receber NFTs comprados.</p></div>{savedPrimary ? <button onClick={() => { setWallet(savedPrimary); setNotice('') }}>Editar</button> : <a className="wallet-add-primary" href="#primary-wallet">Adicionar</a>}</div>{savedPrimary ? <SavedWallet wallet={savedPrimary} /> : <WalletForm value={wallet} onChange={(key, value) => updateWallet('primary', key, value)} onSubmit={(event) => submitWallet(event, wallet)} pending={createMutation.isPending} submitLabel="Salvar carteira" />}{notice && <p className={notice.includes('sucesso') ? 'account-success' : 'form-error'} role="status">{notice}</p>}
      <div className="wallet-section-heading secondary-heading"><div><h2>Carteira secundária</h2>{savedSecondary.length === 0 && <p>Você ainda não adicionou uma carteira secundária.</p>}</div><div className="secondary-actions"><label><input type="checkbox" checked={sameAsPrimary} onChange={(event) => setSameAsPrimary(event.target.checked)} /> Igual à carteira principal</label>{!showSecondary && <button onClick={() => { setShowSecondary(true); setNotice('') }}>Adicionar</button>}</div></div>
      {savedSecondary.map((item) => <SavedWallet key={item.id} wallet={item} />)}
      {showSecondary && <WalletForm value={sameAsPrimary ? { ...wallet, primary: false } : secondary} onChange={(key, value) => updateWallet(sameAsPrimary ? 'primary' : 'secondary', key, value)} onSubmit={(event) => submitWallet(event, sameAsPrimary ? { ...wallet, primary: false } : secondary)} pending={createMutation.isPending} submitLabel="Salvar carteira" onCancel={() => setShowSecondary(false)} />}
    </div></AccountLayout>
}

function WalletForm({ value, onChange, onSubmit, pending, submitLabel, onCancel }: { value: WalletInput; onChange: (key: keyof WalletInput, value: string) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; pending: boolean; submitLabel: string; onCancel?: () => void }) {
  return <form className="wallet-form" id={value.primary ? "primary-wallet" : undefined} onSubmit={onSubmit}><div className="wallet-fields"><Field label="Nome de exibição" value={value.displayName} onChange={(v) => onChange('displayName', v)} required /><Field label="Apelido da carteira" value={value.alias} onChange={(v) => onChange('alias', v)} required /><label className="account-field"><span>Rede <b>*</b></span><select value={value.network} onChange={(event) => onChange('network', event.target.value)} required><option value="">Selecione uma rede</option><option>Ethereum</option><option>Polygon</option><option>Solana</option></select></label><Field label="Nome do perfil" value={value.profileName} onChange={(v) => onChange('profileName', v)} required /><Field label="Endereço da carteira" value={value.address} onChange={(v) => onChange('address', v)} required placeholder="Endereço 0x da carteira" /><Field label="ENS ou carteira secundária" value={value.secondaryAddress} onChange={(v) => onChange('secondaryAddress', v)} placeholder="ENS ou carteira secundária (opcional)" /><label className="account-field"><span>Tipo de carteira <b>*</b></span><select value={value.walletType} onChange={(event) => onChange('walletType', event.target.value)} required><option value="">Selecione uma carteira</option><option>MetaMask</option><option>Rabby</option><option>Coinbase Wallet</option></select></label><Field label="Código de indicação" value={value.referralCode} onChange={(v) => onChange('referralCode', v)} required /><Field label="E-mail" value={value.email} onChange={(v) => onChange('email', v)} type="email" required /><label className="account-field"><span>Nome ENS <b>*</b></span><div className="ens-input"><select aria-label="Sufixo ENS" defaultValue=".eth"><option>.eth</option><option>.xyz</option></select><input value={value.ensName} onChange={(event) => onChange('ensName', event.target.value)} required /></div></label></div><div className="wallet-form-actions"><Button className="account-submit" type="submit" disabled={pending}>{pending ? 'Salvando...' : submitLabel}</Button>{onCancel && <button type="button" className="avatar-remove" onClick={onCancel}>Cancelar</button>}</div></form>
}

function SavedWallet({ wallet }: { wallet: CollectorWallet }) {
  return <article className="saved-wallet"><div><strong>{wallet.displayName}</strong><span>{wallet.alias} · {wallet.network}</span><code>{wallet.address}</code></div><span className="wallet-badge">{wallet.walletType}</span></article>
}

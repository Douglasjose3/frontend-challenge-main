import './LoginPage.css'
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Navigate } from '@tanstack/react-router'
import { Eye, EyeOff, X } from 'lucide-react'
import { login, register } from '../../lib/api'

export function LoginPage() {
  return <Navigate to="/" search={{ q: '', category: '', network: '', sort: 'recent', login: true }} replace />
}

export function LoginDialog({ onClose, onAuthenticated }: { onClose: () => void; onAuthenticated?: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [name, setName] = useState('')
  const [notice, setNotice] = useState('')
  const firstField = useRef<HTMLInputElement>(null)
  const client = useQueryClient()
  const clearSessionQueries = async () => {
    for (const key of ['session', 'cart', 'profile', 'wallets', 'orders', 'favorites']) {
      await client.resetQueries({ queryKey: [key] })
    }
  }
  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: async ({ user }) => {
      await clearSessionQueries()
      if (onAuthenticated) onAuthenticated()
      else setNotice(`Bem-vindo, ${user.name}. Login efetuado.`)
    },
    onError: () => setNotice('E-mail ou senha inválidos. Confira os dados e tente novamente.'),
  })
  const registerMutation = useMutation({
    mutationFn: register,
    onSuccess: async ({ user }) => {
      await clearSessionQueries()
      if (onAuthenticated) onAuthenticated()
      else setNotice(`Conta criada. Bem-vindo, ${user.name}.`)
    },
    onError: (error) => {
      const status = (error as { response?: { status?: number } }).response?.status
      setNotice(status === 409 ? 'Já existe uma conta com este e-mail.' : 'Não foi possível criar a conta. Verifique os campos e tente novamente.')
    },
  })

  useEffect(() => {
    firstField.current?.focus()
  }, [mode])

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [onClose])

  const isPending = loginMutation.isPending || registerMutation.isPending

  return (
    <div className="login-overlay">
      <div className="mobile-auth-brand">KURIO</div>
      <section className={`login-dialog${mode === 'register' ? ' register-dialog' : ''}`} role="dialog" aria-modal="true" aria-label={mode === 'login' ? 'Entrar' : 'Criar perfil de colecionador'}>
        <h1 className="mobile-auth-heading">{mode === 'login' ? 'Entrar' : 'Criar perfil de colecionador'}</h1>
        <button type="button" className="login-close" aria-label="Fechar login" onClick={onClose}><X size={16} /></button>
        <div className="login-tabs" role="tablist" aria-label="Acessar ou criar conta"><button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'login-tab-active' : ''} onClick={() => { setMode('login'); setNotice('') }}>Entrar</button><span>|</span><button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'login-tab-active' : ''} onClick={() => { setMode('register'); setNotice('') }}>Criar conta</button></div>
        <p className="login-intro" id="login-title">{mode === 'login' ? 'Entre para gerenciar sua carteira, coleção e perfil de criador.' : <><span className="desktop-auth-label">Crie seu perfil de colecionador e conecte uma carteira quando quiser.</span><span className="mobile-auth-label">Crie sua conta para começar a colecionar arte digital.</span></>}</p>
        <form className="login-form" onSubmit={(event) => {
          event.preventDefault()
          setNotice('')
          if (mode === 'login') loginMutation.mutate({ email, password })
          else if (password !== confirmPassword) setNotice('As senhas não coincidem.')
          else registerMutation.mutate({ name, email, password })
        }}>
          {mode === 'register' && <label className="login-field"><span className="sr-only">Nome de usuário</span><input ref={firstField} value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome de usuário" autoComplete="name" required minLength={2} /></label>}
          <label className="login-field"><span className="sr-only">E-mail</span><input ref={mode === 'login' ? firstField : undefined} type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={mode === 'login' ? 'contato@email.com' : 'Digite seu e-mail'} autoComplete="email" required /></label>
          <label className="login-field password-field"><span className="sr-only">Senha</span><input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="***********" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={8} /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>{showPassword ? <EyeOff size={14} /> : <Eye size={14} />}</button></label>
          {mode === 'register' && <label className="login-field password-field"><span className="sr-only">Confirmar senha</span><input type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="***********" autoComplete="new-password" required minLength={8} /><button type="button" onClick={() => setShowConfirmPassword((value) => !value)} aria-label={showConfirmPassword ? 'Ocultar confirmação de senha' : 'Mostrar confirmação de senha'}>{showConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}</button></label>}
          {mode === 'login' && <button className="forgot-password" type="button" onClick={() => setNotice('Para recuperar o acesso, entre em contato com suporte@kurio.test.')}>Esqueceu a senha?</button>}
          <button className="login-submit" type="submit" disabled={isPending}>{isPending ? 'Aguarde...' : mode === 'login' ? 'Entrar' : <><span className="desktop-auth-label">Criar conta</span><span className="mobile-auth-label">Criar perfil</span></>}</button>
        </form>
        {notice && <p className={`login-notice${/inválidos|não foi|existe/.test(notice) ? ' login-notice-error' : ''}`} role="status">{notice}</p>}
        <div className="login-separator"><span>Ou continue com</span></div>
        <div className="social-login"><button type="button" onClick={() => setNotice('Login com Google não está habilitado nesta simulação.')}><b className="google-mark">G</b> Continuar com Google</button><button type="button" onClick={() => setNotice('Login com Facebook não está habilitado nesta simulação.')}><b className="facebook-mark">f</b> Continuar com Facebook</button></div>
        <p className="login-switch">{mode === 'login' ? 'Novo na Kurio? ' : 'Já tem uma conta? '}<button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setNotice('') }}>{mode === 'login' ? 'Crie uma conta' : 'Entre'}</button></p>
      </section>
    </div>
  )
}

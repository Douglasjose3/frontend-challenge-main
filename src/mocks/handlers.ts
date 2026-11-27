import { http, HttpResponse, delay } from 'msw'
import type { CollectorProfile, CollectorWallet, CreateOrderInput, Nft, OrderReceipt, WalletInput } from '../lib/api'

const items: Nft[] = [
  { id: 'emerald-ape-042', name: 'Emerald Ape #042', artist: 'Studio Kurio', price: '1.19', image: '/images/emerald-ape.png', category: 'Arte digital', network: 'Ethereum', featured: true, tokenId: '0042', collection: 'Kurio Apes', description: 'Um colecionável digital finalizado à mão da coleção Kurio Editions, verificado na Ethereum, com arte desbloqueável e acesso para colecionadores.',
    detailsDescription: [
      'Emerald Ape #042 é uma obra digital 1/50 finalizada à mão da coleção Kurio Editions. Cada atributo fica armazenado nos metadados do token e verificado na Ethereum. A obra explora identidade, movimento e luz em um mundo digital sem fronteiras.',
      'A propriedade inclui a arte em alta resolução, lançamentos exclusivos para colecionadores e um registro permanente de procedência registrada na rede. Nova Sato recebe 5% de direitos autorais nas vendas secundárias, apoiando novos trabalhos e lançamentos da comunidade.',
    ],
    editionOptions: ['1/1', '1/10', '1/50', 'ABERTA'], attributes: ['Óculos', 'Esmeralda', 'Raro'], reviews: 19 },
  { id: 'sage-nomad-009', name: 'Sage Nomad #009', artist: 'Maya K.', price: '1.69', image: '/images/sage-nomad.png', category: 'Arte digital', network: 'Ethereum' },
  { id: 'neon-vessel-552', name: 'Neon Vessel #552', artist: 'Noah Ellis', price: '1.99', previousPrice: '2.29', image: '/images/neon-vessel.png', category: 'Arte digital', network: 'Polygon' },
  { id: 'cosmic-bloom-118', name: 'Cosmic Bloom #118', artist: 'Studio Kurio', price: '1.29', image: '/images/cosmic-bloom.png', category: 'Colecionáveis', network: 'Ethereum' },
  { id: 'violet-nomad-314', name: 'Violet Nomad #314', artist: 'Maya K.', price: '1.39', image: '/images/sage-nomad.png', category: 'Fotografia', network: 'Solana' },
  { id: 'ivory-baron-088', name: 'Ivory Baron #088', artist: 'Noah Ellis', price: '1.79', image: '/images/neon-vessel.png', category: 'Arte 3D', network: 'Ethereum' },
  { id: 'golden-beat-207', name: 'Golden Beat #207', artist: 'Luca Frey', price: '0.99', image: '/images/golden-beat.png', category: 'Música', network: 'Polygon' },
  { id: 'golden-frequency-071', name: 'Golden Frequency #071', artist: 'Luca Frey', price: '0.59', image: '/images/golden-beat.png', category: 'Música', network: 'Ethereum' },
  { id: 'golden-signal-160', name: 'Golden Signal #160', artist: 'Luca Frey', price: '0.39', image: '/images/golden-signal.png', category: 'Música', network: 'Solana' },
]

type CartEntry = { nftId: string; quantity: number }
function getCartStorageKey() {
  return window.matchMedia('(max-width: 700px)').matches ? 'kurio-cart-mobile-v1' : 'kurio-cart-v1'
}

function getInitialCart(): CartEntry[] {
  return window.matchMedia('(max-width: 700px)').matches ? [
    { nftId: 'emerald-ape-042', quantity: 1 },
    { nftId: 'violet-nomad-314', quantity: 1 },
    { nftId: 'ivory-baron-088', quantity: 2 },
    { nftId: 'golden-beat-207', quantity: 2 },
  ] : [
    { nftId: 'emerald-ape-042', quantity: 2 },
    { nftId: 'violet-nomad-314', quantity: 6 },
    { nftId: 'ivory-baron-088', quantity: 9 },
  ]
}

function readCart(): { entries: CartEntry[]; couponCode?: string } {
  try {
    const stored = localStorage.getItem(getCartStorageKey())
    if (stored) return JSON.parse(stored) as { entries: CartEntry[]; couponCode?: string }
  } catch { /* use the deterministic demo cart below */ }
  const fresh = { entries: getInitialCart(), couponCode: undefined }
  localStorage.setItem(getCartStorageKey(), JSON.stringify(fresh))
  return fresh
}

function saveCart(cart: { entries: CartEntry[]; couponCode?: string }) {
  localStorage.setItem(getCartStorageKey(), JSON.stringify(cart))
}

function parseEth(value: string): bigint {
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole || '0') * 10n ** 18n + BigInt((fraction + '0'.repeat(18)).slice(0, 18) || '0')
}

function formatEth(value: bigint, minimumFractionDigits = 2): string {
  const whole = value / 10n ** 18n
  const fraction = (value % 10n ** 18n).toString().padStart(18, '0').replace(/0+$/, '')
  const shown = fraction.length < minimumFractionDigits ? fraction.padEnd(minimumFractionDigits, '0') : fraction
  return shown ? `${whole}.${shown}` : `${whole}.${'0'.repeat(minimumFractionDigits)}`
}

function makeCartResponse() {
  const cart = readCart()
  const lines = cart.entries.flatMap((entry) => {
    const nft = items.find((item) => item.id === entry.nftId)
    return nft ? [{ nft, quantity: entry.quantity }] : []
  })
  const subtotal = lines.reduce((sum, line) => sum + parseEth(line.nft.price) * BigInt(line.quantity), 0n)
  const discount = cart.couponCode === 'KURIO5' ? subtotal * 5n / 100n : 0n
  const networkFee = lines.length ? 16_000_000_000_000_000n : 0n
  return {
    items: lines,
    subtotal: formatEth(subtotal),
    discount: formatEth(discount),
    networkFee: formatEth(networkFee, 3),
    total: formatEth(subtotal - discount + networkFee, 3),
    couponCode: cart.couponCode,
  }
}

const confirmedOrder: OrderReceipt = {
  id: 'demo-order-2042',
  status: 'confirmed',
  transactionId: '0xA91F...E82C',
  createdAt: '2026-07-29',
  wallet: 'MetaMask',
  network: 'Ethereum',
  networkFee: '0.016',
  total: '26.846',
  items: [
    { name: 'Emerald Ape #042', tokenId: '0042', image: '/images/emerald-ape.png', quantity: 2, unitPrice: '1.19', subtotal: '2.38' },
    { name: 'Violet Nomad #314', tokenId: '0314', image: '/images/sage-nomad.png', quantity: 6, unitPrice: '1.39', subtotal: '8.34' },
    { name: 'Ivory Baron #088', tokenId: '0088', image: '/images/neon-vessel.png', quantity: 9, unitPrice: '1.79', subtotal: '16.11' },
  ],
}

type StoredUser = { id: string; name: string; email: string; passwordHash: string }
const userStorageKey = 'kurio-users-v1'

async function hashPassword(password: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function readUsers(): Promise<StoredUser[]> {
  try {
    const stored = localStorage.getItem(userStorageKey)
    if (stored) return JSON.parse(stored) as StoredUser[]
  } catch { /* initialize deterministic mock accounts */ }
  const users = await Promise.all([
    { id: 'user-collector', name: 'Colecionador Kurio', email: 'contato@kurio.test', password: 'Kurio123!' },
    { id: 'user-creator', name: 'Criador Kurio', email: 'criador@kurio.test', password: 'Kurio123!' },
  ].map(async (user) => ({ id: user.id, name: user.name, email: user.email, passwordHash: await hashPassword(user.password) })))
  localStorage.setItem(userStorageKey, JSON.stringify(users))
  return users
}

function createSession(user: StoredUser) {
  const session = { user: { id: user.id, name: user.name, email: user.email }, token: 'mock-session-token' }
  localStorage.setItem('kurio-session', JSON.stringify(session))
  return session
}

const profileStorageKey = 'kurio-profile-v1'
const walletStorageKey = 'kurio-wallets-v1'
const ordersStorageKey = 'kurio-orders-v1'
const defaultProfile: CollectorProfile = { displayName: 'Colecionador Kurio', username: 'colecionador', email: 'contato@kurio.test', ensName: 'kurio', walletNickname: 'Minha carteira', avatarUrl: '' }

function readProfile(): CollectorProfile {
  try {
    const stored = localStorage.getItem(profileStorageKey)
    if (stored) return JSON.parse(stored) as CollectorProfile
  } catch { /* restore a clean demo profile */ }
  localStorage.setItem(profileStorageKey, JSON.stringify(defaultProfile))
  return defaultProfile
}

function readWallets(): CollectorWallet[] {
  try {
    const stored = localStorage.getItem(walletStorageKey)
    if (stored) return JSON.parse(stored) as CollectorWallet[]
  } catch { /* restore an empty wallet list */ }
  localStorage.setItem(walletStorageKey, '[]')
  return []
}

export const handlers = [
  http.get('/api/profile', async () => { await delay(200); return HttpResponse.json(readProfile()) }),
  http.put('/api/profile', async ({ request }) => {
    const profile = await request.json() as CollectorProfile
    if (!profile.displayName.trim() || !profile.username.trim() || !profile.email.includes('@') || !profile.ensName.trim() || !profile.walletNickname.trim()) return HttpResponse.json({ message: 'Campos obrigatórios inválidos' }, { status: 400 })
    const updated = { ...profile, email: profile.email.toLowerCase() }
    localStorage.setItem(profileStorageKey, JSON.stringify(updated))
    return HttpResponse.json(updated)
  }),
  http.put('/api/profile/password', async ({ request }) => {
    const { currentPassword, newPassword } = await request.json() as { currentPassword: string; newPassword: string }
    const email = readProfile().email.toLowerCase()
    const users = await readUsers()
    const user = users.find((item) => item.email === email)
    if (!user || user.passwordHash !== await hashPassword(currentPassword)) return HttpResponse.json({ message: 'Senha atual incorreta' }, { status: 401 })
    if (newPassword.length < 8) return HttpResponse.json({ message: 'A nova senha deve ter ao menos 8 caracteres' }, { status: 400 })
    user.passwordHash = await hashPassword(newPassword)
    localStorage.setItem(userStorageKey, JSON.stringify(users))
    return HttpResponse.json({ changed: true })
  }),
  http.get('/api/wallets', async () => { await delay(180); return HttpResponse.json({ items: readWallets() }) }),
  http.post('/api/wallets', async ({ request }) => {
    const input = await request.json() as WalletInput
    if (!input.displayName.trim() || !input.alias.trim() || !input.network || !input.profileName.trim() || !/^0x[a-fA-F0-9]{40}$/.test(input.address) || !input.walletType || !input.email.includes('@') || !input.referralCode.trim() || !input.ensName.trim()) return HttpResponse.json({ message: 'Confira os campos obrigatórios e o endereço 0x' }, { status: 400 })
    const wallets = readWallets()
    if (wallets.some((wallet) => wallet.address.toLowerCase() === input.address.toLowerCase())) return HttpResponse.json({ message: 'Endereço já cadastrado' }, { status: 409 })
    if (input.primary) wallets.forEach((wallet) => { wallet.primary = false })
    const wallet: CollectorWallet = { ...input, id: `wallet-${crypto.randomUUID()}` }
    wallets.push(wallet)
    localStorage.setItem(walletStorageKey, JSON.stringify(wallets))
    return HttpResponse.json(wallet, { status: 201 })
  }),
  http.post('/api/session/login', async ({ request }) => {
    const { email, password } = await request.json() as { email: string; password: string }
    const users = await readUsers()
    const passwordHash = await hashPassword(password)
    const user = users.find((item) => item.email === email.toLowerCase() && item.passwordHash === passwordHash)
    if (!user) return HttpResponse.json({ message: 'Credenciais inválidas' }, { status: 401 })
    return HttpResponse.json(createSession(user))
  }),
  http.post('/api/session/register', async ({ request }) => {
    const { name, email, password } = await request.json() as { name: string; email: string; password: string }
    const normalizedEmail = email.trim().toLowerCase()
    const users = await readUsers()
    if (users.some((item) => item.email === normalizedEmail)) return HttpResponse.json({ message: 'E-mail já cadastrado' }, { status: 409 })
    if (name.trim().length < 2 || !normalizedEmail.includes('@') || password.length < 8) return HttpResponse.json({ message: 'Dados inválidos' }, { status: 400 })
    const user: StoredUser = { id: `user-${crypto.randomUUID()}`, name: name.trim(), email: normalizedEmail, passwordHash: await hashPassword(password) }
    users.push(user)
    localStorage.setItem(userStorageKey, JSON.stringify(users))
    return HttpResponse.json(createSession(user), { status: 201 })
  }),
  http.get('/api/orders/:id', async ({ params }) => {
    await delay(220)
    if (params.id === confirmedOrder.id) return HttpResponse.json(confirmedOrder)
    const stored = JSON.parse(localStorage.getItem(ordersStorageKey) || '{}') as Record<string, OrderReceipt>
    const order = stored[String(params.id)]
    if (!order) return HttpResponse.json({ message: 'Pedido não encontrado' }, { status: 404 })
    return HttpResponse.json(order)
  }),
  http.post('/api/orders', async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key')
    if (!idempotencyKey) return HttpResponse.json({ message: 'Chave de idempotência obrigatória' }, { status: 400 })
    const input = await request.json() as CreateOrderInput
    const entries = readCart().entries
    if (!entries.length) return HttpResponse.json({ message: 'Carrinho vazio' }, { status: 409 })
    const requests = JSON.parse(localStorage.getItem('kurio-idempotency-v1') || '{}') as Record<string, { payload: string; orderId: string }>
    const payload = JSON.stringify({ ...input, entries })
    const previous = requests[idempotencyKey]
    if (previous) {
      if (previous.payload !== payload) return HttpResponse.json({ message: 'Chave reutilizada com conteúdo diferente' }, { status: 409 })
      const existing = (JSON.parse(localStorage.getItem(ordersStorageKey) || '{}') as Record<string, OrderReceipt>)[previous.orderId]
      return HttpResponse.json({ orderId: previous.orderId, status: existing?.status ?? 'pending' })
    }
    const cart = makeCartResponse()
    const orderId = `order-${crypto.randomUUID()}`
    const receipt: OrderReceipt = {
      id: orderId, status: 'confirmed', transactionId: `0x${crypto.randomUUID().replace(/-/g, '').slice(0, 4).toUpperCase()}...${crypto.randomUUID().slice(0, 4).toUpperCase()}`,
      createdAt: new Date().toISOString().slice(0, 10), wallet: input.wallet, network: input.network,
      networkFee: cart.networkFee, total: cart.total,
      items: cart.items.map(({ nft, quantity }) => ({ name: nft.name, tokenId: nft.tokenId ?? nft.id, image: nft.image, quantity, unitPrice: nft.price, subtotal: formatEth(parseEth(nft.price) * BigInt(quantity)) })),
    }
    const orders = JSON.parse(localStorage.getItem(ordersStorageKey) || '{}') as Record<string, OrderReceipt>
    orders[orderId] = receipt
    localStorage.setItem(ordersStorageKey, JSON.stringify(orders))
    requests[idempotencyKey] = { payload, orderId }
    localStorage.setItem('kurio-idempotency-v1', JSON.stringify(requests))
    localStorage.setItem(getCartStorageKey(), JSON.stringify({ entries: [], couponCode: undefined }))
    await delay(350)
    return HttpResponse.json({ orderId, status: receipt.status }, { status: 201 })
  }),
  http.get('/api/cart', async () => {
    await delay(280)
    return HttpResponse.json(makeCartResponse())
  }),
  http.put('/api/cart/items/:id', async ({ params, request }) => {
    const { quantity } = await request.json() as { quantity: number }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) return HttpResponse.json({ message: 'Quantidade inválida' }, { status: 400 })
    const cart = readCart()
    const entry = cart.entries.find((item) => item.nftId === params.id)
    if (!entry) return HttpResponse.json({ message: 'Item não encontrado no carrinho' }, { status: 404 })
    entry.quantity = quantity
    saveCart(cart)
    return HttpResponse.json(makeCartResponse())
  }),
  http.delete('/api/cart/items/:id', ({ params }) => {
    const cart = readCart()
    cart.entries = cart.entries.filter((item) => item.nftId !== params.id)
    saveCart(cart)
    return HttpResponse.json(makeCartResponse())
  }),
  http.post('/api/cart/coupon', async ({ request }) => {
    const { code } = await request.json() as { code: string }
    if (code.trim().toUpperCase() !== 'KURIO5') return HttpResponse.json({ message: 'Cupom inválido ou expirado' }, { status: 400 })
    const cart = readCart()
    cart.couponCode = 'KURIO5'
    saveCart(cart)
    return HttpResponse.json(makeCartResponse())
  }),
  http.get('/api/nfts/:id', async ({ params }) => {
    await delay(240)
    const nft = items.find((item) => item.id === params.id)
    if (!nft) return HttpResponse.json({ message: 'NFT não encontrado' }, { status: 404 })
    return HttpResponse.json(nft)
  }),
  http.post('/api/cart/items', async ({ request }) => {
    const input = await request.json() as { nftId: string; quantity: number }
    const nft = items.find((item) => item.id === input.nftId)
    if (!nft) return HttpResponse.json({ message: 'NFT não encontrado' }, { status: 404 })
    const cart = readCart()
    const existing = cart.entries.find((item) => item.nftId === input.nftId)
    if (existing) existing.quantity = Math.min(20, existing.quantity + input.quantity)
    else cart.entries.push({ nftId: input.nftId, quantity: input.quantity })
    saveCart(cart)
    return HttpResponse.json(makeCartResponse(), { status: 201 })
  }),
  http.get('/api/nfts', async () => {
    await delay(360)
    return HttpResponse.json({ items })
  }),
]

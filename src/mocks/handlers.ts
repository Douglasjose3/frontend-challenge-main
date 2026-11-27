import { disconnectMarketClients, publishMarketEvent } from './realtime'
import { http, HttpResponse, delay } from 'msw'
import type { CollectorProfile, CollectorWallet, CreateOrderInput, MockSession, Nft, OrderReceipt, WalletInput } from '../lib/api'

const items: Nft[] = [
  { id: 'emerald-ape-042', name: 'Emerald Ape #042', artist: 'Studio Kurio', price: '1.19', image: '/images/emerald-ape.webp', category: 'Arte digital', network: 'Ethereum', featured: true, tokenId: '0042', collection: 'Kurio Apes', description: 'Um colecionável digital finalizado à mão da coleção Kurio Editions, verificado na Ethereum, com arte desbloqueável e acesso para colecionadores.',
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
  { id: 'amber-orbit-221', name: 'Amber Orbit #221', artist: 'Luca Frey', price: '0.75', image: '/images/golden-beat.png', category: 'Música', network: 'Ethereum' },
  { id: 'violet-frame-407', name: 'Violet Frame #407', artist: 'Maya K.', price: '1.12', image: '/images/sage-nomad.png', category: 'Fotografia', network: 'Ethereum' },
  { id: 'ivory-light-366', name: 'Ivory Light #366', artist: 'Noah Ellis', price: '1.45', image: '/images/neon-vessel.png', category: 'Arte 3D', network: 'Polygon' },

]

type CartEntry = { nftId: string; quantity: number }
function getCartStorageKey() {
  const base = window.matchMedia('(max-width: 700px)').matches ? 'kurio-cart-mobile-v1' : 'kurio-cart-v1'
  const owner = readSession()?.user.id
  return owner ? `${base}:${owner}` : base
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
    quote: JSON.stringify([cart.couponCode, lines.map(({ nft, quantity }) => [nft.id, nft.price, nft.available !== false, quantity])]),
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
    { name: 'Emerald Ape #042', tokenId: '0042', image: '/images/emerald-ape.webp', quantity: 2, unitPrice: '1.19', subtotal: '2.38' },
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

function readSession(): MockSession | null {
  try {
    const session = JSON.parse(localStorage.getItem('kurio-session') ?? 'null') as (MockSession & { expiresAt: number }) | null
    return session && session.expiresAt > Date.now() ? session : null
  } catch {
    return null
  }
}

function createSession(user: StoredUser) {
  const guestCart = readSession() ? null : localStorage.getItem(getCartStorageKey())
  const session = {
    user: { id: user.id, name: user.name, email: user.email },
    token: crypto.randomUUID(),
    expiresAt: Date.now() + 60 * 60 * 1000,
  }
  localStorage.setItem('kurio-session', JSON.stringify(session))
  if (guestCart && !localStorage.getItem(getCartStorageKey())) {
    localStorage.setItem(getCartStorageKey(), guestCart)
  }
  return session
}

const profileStorageKey = () => `kurio-profile-v1:${readSession()?.user.id}`
const walletStorageKey = () => `kurio-wallets-v1:${readSession()?.user.id}`
const ordersStorageKey = 'kurio-orders-v1'
const defaultProfile: CollectorProfile = { displayName: 'Colecionador Kurio', username: 'colecionador', email: 'contato@kurio.test', ensName: 'kurio', walletNickname: 'Minha carteira', avatarUrl: '' }

function readProfile(): CollectorProfile {
  try {
    const stored = localStorage.getItem(profileStorageKey())
    if (stored) return JSON.parse(stored) as CollectorProfile
  } catch { /* restore a clean demo profile */ }
  const user = readSession()?.user
  const profile = { ...defaultProfile, displayName: user?.name ?? '', email: user?.email ?? '' }
  localStorage.setItem(profileStorageKey(), JSON.stringify(profile))
  return profile
}

function readWallets(): CollectorWallet[] {
  try {
    const stored = localStorage.getItem(walletStorageKey())
    if (stored) return JSON.parse(stored) as CollectorWallet[]
  } catch { /* restore an empty wallet list */ }
  localStorage.setItem(walletStorageKey(), '[]')
  return []
}

type StoredOrder = OrderReceipt & { ownerId?: string; quote?: string; cartKey?: string }
const readOrders = () => JSON.parse(localStorage.getItem(ordersStorageKey) || '{}') as Record<string, StoredOrder>
type OrderScenario = 'confirmed' | 'pending' | 'rejected' | 'lost-response'
const orderScenarioKey = 'kurio-order-scenario'
let eventVersion = 0
const initialItems = items.map((item) => ({ ...item }))
const catalogKey = 'kurio-catalog-overrides'
const catalogOverrides = JSON.parse(localStorage.getItem(catalogKey) ?? '{}') as Record<string, Pick<Nft, 'price' | 'available'>>
for (const item of items) Object.assign(item, catalogOverrides[item.id])

function publish(name: 'nft.updated' | 'order.updated', resourceId: string) {
  const version = ++eventVersion
  publishMarketEvent(name, { id: `${name}:${resourceId}:${version}`, resourceId, version })
}

function unauthorized() {
  return HttpResponse.json({ message: 'Faça login para continuar' }, { status: 401 })
}

function changeFavorite(id: string, selected: boolean) {
  const user = readSession()?.user
  if (!user) return unauthorized()
  if (!items.some((nft) => nft.id === id)) return HttpResponse.json(null, { status: 404 })
  if (localStorage.getItem('kurio-favorite-failure') === 'true') return HttpResponse.json(null, { status: 503 })
  const key = `kurio-favorites:${user.id}`
  const ids = new Set(JSON.parse(localStorage.getItem(key) ?? '[]') as string[])
  if (selected) ids.add(id)
  else ids.delete(id)
  localStorage.setItem(key, JSON.stringify([...ids]))
  return new HttpResponse(null, { status: 204 })
}

export const handlers = [
  http.get('/api/favorites', () => {
    const user = readSession()?.user
    if (!user) return unauthorized()
    return HttpResponse.json(JSON.parse(localStorage.getItem(`kurio-favorites:${user.id}`) ?? '[]'))
  }),
  http.put('/api/favorites/:id', ({ params }) => changeFavorite(String(params.id), true)),
  http.delete('/api/favorites/:id', ({ params }) => changeFavorite(String(params.id), false)),
  http.delete('/api/session', () => {
    localStorage.removeItem('kurio-session')
    return new HttpResponse(null, { status: 204 })
  }),
  http.post('/api/demo/scenario', async ({ request }) => {
    const action = await request.json() as {
      catalogDelayMs?: number
      favoriteFailure?: boolean
      order?: OrderScenario
      nft?: { id: string; price: string; available: boolean }
      resolve?: { id: string; status: 'confirmed' | 'rejected' }
      disconnect?: boolean
      reset?: boolean
    }
    if (action.catalogDelayMs !== undefined && (!Number.isInteger(action.catalogDelayMs) || action.catalogDelayMs < 0 || action.catalogDelayMs > 10_000)) {
      return HttpResponse.json(null, { status: 400 })
    }
    if (action.reset) {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('kurio-')) localStorage.removeItem(key)
      }
      items.splice(0, items.length, ...initialItems.map((item) => ({ ...item })))
      for (const id of Object.keys(catalogOverrides)) delete catalogOverrides[id]
      disconnectMarketClients()
    }
    if (typeof action.favoriteFailure === 'boolean') localStorage.setItem('kurio-favorite-failure', String(action.favoriteFailure))
    if (action.catalogDelayMs !== undefined) localStorage.setItem('kurio-catalog-delay-ms', String(action.catalogDelayMs))
    if (action.order) localStorage.setItem(orderScenarioKey, action.order)
    if (action.nft) {
      const { id, price, available } = action.nft
      const nft = items.find((item) => item.id === id)
      if (!nft || !/^\d+(\.\d{1,18})?$/.test(price)) return HttpResponse.json(null, { status: 400 })
      Object.assign(nft, { price, available })
      catalogOverrides[id] = { price, available }
      localStorage.setItem(catalogKey, JSON.stringify(catalogOverrides))
      publish('nft.updated', id)
    }
    if (action.disconnect) disconnectMarketClients()
    if (action.resolve) {
      const { id, status } = action.resolve
      const orders = readOrders()
      if (!orders[id] || orders[id].ownerId !== readSession()?.user.id || orders[id].status !== 'pending') {
        return HttpResponse.json(null, { status: 409 })
      }
      if (status === 'confirmed' && orders[id].cartKey === getCartStorageKey() && orders[id].quote === makeCartResponse().quote) {
        saveCart({ entries: [] })
      }
      orders[id].status = status
      localStorage.setItem(ordersStorageKey, JSON.stringify(orders))
      publish('order.updated', id)
    }
    return new HttpResponse(null, { status: 204 })
  }),
  http.get('/api/profile', async () => {
    await delay(200)
    if (!readSession()) return unauthorized()
    return HttpResponse.json(readProfile())
  }),
  http.put('/api/profile', async ({ request }) => {
    const profile = await request.json() as CollectorProfile
    if (!readSession()) return unauthorized()
    if (!profile.displayName.trim() || !profile.username.trim() || !profile.email.includes('@') || !profile.ensName.trim() || !profile.walletNickname.trim()) return HttpResponse.json({ message: 'Campos obrigatórios inválidos' }, { status: 400 })
    const updated = { ...profile, email: profile.email.toLowerCase() }
    localStorage.setItem(profileStorageKey(), JSON.stringify(updated))
    return HttpResponse.json(updated)
  }),
  http.put('/api/profile/password', async ({ request }) => {
    const { currentPassword, newPassword } = await request.json() as { currentPassword: string; newPassword: string }
    const session = readSession()
    if (!session) return unauthorized()
    const users = await readUsers()
    const user = users.find((item) => item.id === session.user.id)
    if (!user || user.passwordHash !== await hashPassword(currentPassword)) return HttpResponse.json({ message: 'Senha atual incorreta' }, { status: 401 })
    if (newPassword.length < 8) return HttpResponse.json({ message: 'A nova senha deve ter ao menos 8 caracteres' }, { status: 400 })
    user.passwordHash = await hashPassword(newPassword)
    localStorage.setItem(userStorageKey, JSON.stringify(users))
    return HttpResponse.json({ changed: true })
  }),
  http.get('/api/wallets', async () => {
    await delay(180)
    if (!readSession()) return unauthorized()
    return HttpResponse.json({ items: readWallets() })
  }),
  http.post('/api/wallets', async ({ request }) => {
    const input = await request.json() as WalletInput
    if (!readSession()) return unauthorized()
    if (!input.displayName.trim() || !input.alias.trim() || !input.network || !input.profileName.trim() || !/^0x[a-fA-F0-9]{40}$/.test(input.address) || !input.walletType || !input.email.includes('@') || !input.referralCode.trim() || !input.ensName.trim()) return HttpResponse.json({ message: 'Confira os campos obrigatórios e o endereço 0x' }, { status: 400 })
    const wallets = readWallets()
    if (wallets.some((wallet) => wallet.address.toLowerCase() === input.address.toLowerCase())) return HttpResponse.json({ message: 'Endereço já cadastrado' }, { status: 409 })
    if (input.primary) wallets.forEach((wallet) => { wallet.primary = false })
    const wallet: CollectorWallet = { ...input, id: `wallet-${crypto.randomUUID()}` }
    wallets.push(wallet)
    localStorage.setItem(walletStorageKey(), JSON.stringify(wallets))
    return HttpResponse.json(wallet, { status: 201 })
  }),
  http.get('/api/session', () => HttpResponse.json(readSession())),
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
    const session = readSession()
    if (!session) return HttpResponse.json({ message: 'Faça login para consultar o pedido' }, { status: 401 })
    if (params.id === confirmedOrder.id && session.user.id === 'user-collector') return HttpResponse.json(confirmedOrder)
    const stored = readOrders()
    const order = stored[String(params.id)]
    if (!order || order.ownerId !== session.user.id) return HttpResponse.json({ message: 'Pedido não encontrado' }, { status: 404 })
    const { ownerId, cartKey, quote, ...receipt } = order
    return HttpResponse.json(receipt)
  }),
  http.post('/api/orders', async ({ request }) => {
    const session = readSession()
    if (!session) return HttpResponse.json({ message: 'Faça login para comprar' }, { status: 401 })
    const idempotencyKey = request.headers.get('Idempotency-Key')
    if (!idempotencyKey) return HttpResponse.json({ message: 'Chave de idempotência obrigatória' }, { status: 400 })
    const input = await request.json() as CreateOrderInput
    if (!input.wallet || !input.network) return HttpResponse.json({ message: 'Selecione carteira e rede' }, { status: 400 })
    const requestKey = `${session.user.id}:${idempotencyKey}`
    const requests = JSON.parse(localStorage.getItem('kurio-idempotency-v1') || '{}') as Record<string, { payload: string; orderId: string }>
    const payload = JSON.stringify({ wallet: input.wallet, network: input.network, quote: input.quote })
    const previous = requests[requestKey]
    if (previous) {
      if (previous.payload !== payload) return HttpResponse.json({ message: 'Chave reutilizada com conteúdo diferente' }, { status: 409 })
      const existing = (JSON.parse(localStorage.getItem(ordersStorageKey) || '{}') as Record<string, OrderReceipt>)[previous.orderId]
      return HttpResponse.json({ orderId: previous.orderId, status: existing?.status ?? 'pending' })
    }
    if (!readCart().entries.length) return HttpResponse.json({ message: 'Carrinho vazio' }, { status: 409 })
    const cart = makeCartResponse()
    if (input.quote !== cart.quote || cart.items.some(({ nft }) => nft.available === false)) {
      return HttpResponse.json({ message: 'Cotação alterada ou edição indisponível' }, { status: 409 })
    }
    const scenario = (localStorage.getItem(orderScenarioKey) ?? 'confirmed') as OrderScenario
    const status = scenario === 'lost-response' ? 'confirmed' : scenario
    const orderId = `order-${crypto.randomUUID()}`
    const receipt: OrderReceipt = {
      id: orderId, status, transactionId: `0x${crypto.randomUUID().replace(/-/g, '').slice(0, 4).toUpperCase()}...${crypto.randomUUID().slice(0, 4).toUpperCase()}`,
      createdAt: new Date().toISOString().slice(0, 10), wallet: input.wallet, network: input.network,
      networkFee: cart.networkFee, total: cart.total,
      items: cart.items.map(({ nft, quantity }) => ({ name: nft.name, tokenId: nft.tokenId ?? nft.id, image: nft.image, quantity, unitPrice: nft.price, subtotal: formatEth(parseEth(nft.price) * BigInt(quantity)) })),
    }
    const orders = readOrders()
    orders[orderId] = { ...receipt, ownerId: session.user.id, quote: cart.quote, cartKey: getCartStorageKey() }
    localStorage.setItem(ordersStorageKey, JSON.stringify(orders))
    requests[requestKey] = { payload, orderId }
    localStorage.setItem('kurio-idempotency-v1', JSON.stringify(requests))
    if (status === 'confirmed') saveCart({ entries: [] })
    publish('order.updated', orderId)
    await delay(350)
    if (scenario === 'lost-response') return HttpResponse.error()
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
    const latency = Number(localStorage.getItem('kurio-catalog-delay-ms'))
    if (latency > 0) await delay(latency)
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
  http.get('/api/nfts', async ({ request }) => {
    const latency = Number(localStorage.getItem('kurio-catalog-delay-ms'))
    if (latency > 0) await delay(latency)
    const params = new URL(request.url).searchParams
    if (!params.size) return HttpResponse.json({ items })
    const query = (params.get('q') ?? '').trim().toLocaleLowerCase('pt-BR')
    const category = params.get('category')
    const network = params.get('network')
    const minimum = Number(params.get('min') || 0)
    const maximum = Number(params.get('max') || Infinity)
    const filtered = items.filter((nft) =>
      (!query || `${nft.name} ${nft.artist}`.toLocaleLowerCase('pt-BR').includes(query)) &&
      (!category || nft.category === category) &&
      (!network || nft.network === network) &&
      Number(nft.price) >= minimum && Number(nft.price) <= maximum,
    )
    const sort = params.get('sort')
    if (sort === 'price-asc') filtered.sort((a, b) => Number(a.price) - Number(b.price))
    if (sort === 'price-desc') filtered.sort((a, b) => Number(b.price) - Number(a.price))
    const page = Math.max(1, Number(params.get('page')) || 1)
    const pageSize = 9
    const start = (page - 1) * pageSize
    return HttpResponse.json({ items: filtered.slice(start, start + pageSize), total: filtered.length, pages: Math.ceil(filtered.length / pageSize) })
  }),
]

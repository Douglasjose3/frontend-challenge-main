import axios from 'axios'

export const api = axios.create({ baseURL: '/api', timeout: 8_000 })

export type Nft = {
  id: string
  name: string
  artist: string
  price: string
  image: string
  category: string
  network: string
  available?: boolean
  featured?: boolean
  previousPrice?: string
  tokenId?: string
  collection?: string
  description?: string
  detailsDescription?: [string, string]
  editionOptions?: string[]
  attributes?: string[]
  reviews?: number
}

export async function getNfts(): Promise<Nft[]> {
  const { data } = await api.get<{ items: Nft[] }>('/nfts')
  return data.items
}

export type CatalogFilters = { q?: string; category?: string; network?: string; sort?: string; page?: number; min?: string; max?: string }

export async function getCatalog(params: CatalogFilters, signal: AbortSignal) {
  const { data } = await api.get<{ items: Nft[]; total: number; pages: number }>('/nfts', { params, signal })
  return data
}

export async function getNft(id: string): Promise<Nft> {
  const { data } = await api.get<Nft>(`/nfts/${id}`)
  return data
}

export async function addCartItem(input: { nftId: string; quantity: number }): Promise<void> {
  await api.post('/cart/items', input)
}

export type CartLine = { nft: Nft; quantity: number }
export type CartSummary = {
  items: CartLine[]
  subtotal: string
  discount: string
  networkFee: string
  total: string
  couponCode?: string
  quote: string
}

export async function getCart(): Promise<CartSummary> {
  const { data } = await api.get<CartSummary>('/cart')
  return data
}

export async function updateCartQuantity(input: { nftId: string; quantity: number }): Promise<void> {
  await api.put(`/cart/items/${input.nftId}`, { quantity: input.quantity })
}

export async function removeCartItem(nftId: string): Promise<void> {
  await api.delete(`/cart/items/${nftId}`)
}

export async function applyCartCoupon(code: string): Promise<CartSummary> {
  const { data } = await api.post<CartSummary>('/cart/coupon', { code })
  return data
}

export function multiplyEth(price: string, quantity: number): string {
  const [whole, fraction = ''] = price.split('.')
  const unit = BigInt(whole || '0') * 10n ** 18n + BigInt((fraction + '0'.repeat(18)).slice(0, 18) || '0')
  const total = unit * BigInt(quantity)
  const totalWhole = total / 10n ** 18n
  const totalFraction = (total % 10n ** 18n).toString().padStart(18, '0').replace(/0+$/, '')
  return totalFraction ? `${totalWhole}.${totalFraction}` : `${totalWhole}.00`
}

export type OrderLineSnapshot = {
  name: string
  tokenId: string
  image: string
  quantity: number
  unitPrice: string
  subtotal: string
}

export type OrderReceipt = {
  id: string
  status: 'confirmed' | 'pending' | 'rejected'
  transactionId: string
  createdAt: string
  wallet: string
  network: string
  networkFee: string
  total: string
  items: OrderLineSnapshot[]
}

export async function getOrder(orderId: string): Promise<OrderReceipt> {
  const { data } = await api.get<OrderReceipt>(`/orders/${orderId}`)
  return data
}

export type MockUser = { id: string; name: string; email: string }
export type MockSession = { user: MockUser; token: string }

export async function getSession(): Promise<MockSession | null> {
  const { data } = await api.get<MockSession | null>('/session')
  return data
}

export async function logout(): Promise<void> {
  await api.delete('/session')
}

export async function login(input: { email: string; password: string }): Promise<MockSession> {
  const { data } = await api.post<MockSession>('/session/login', input)
  return data
}

export async function register(input: { name: string; email: string; password: string }): Promise<MockSession> {
  const { data } = await api.post<MockSession>('/session/register', input)
  return data
}

export type CollectorProfile = {
  displayName: string
  username: string
  email: string
  ensName: string
  walletNickname: string
  avatarUrl: string
}

export type WalletInput = {
  displayName: string
  alias: string
  network: string
  profileName: string
  address: string
  secondaryAddress: string
  walletType: string
  email: string
  referralCode: string
  ensName: string
  primary: boolean
}

export type CollectorWallet = WalletInput & { id: string }

export async function getProfile(): Promise<CollectorProfile> {
  const { data } = await api.get<CollectorProfile>('/profile')
  return data
}

export async function updateProfile(profile: CollectorProfile): Promise<CollectorProfile> {
  const { data } = await api.put<CollectorProfile>('/profile', profile)
  return data
}

export async function updatePassword(input: { currentPassword: string; newPassword: string }): Promise<void> {
  await api.put('/profile/password', input)
}

export async function getWallets(): Promise<CollectorWallet[]> {
  const { data } = await api.get<{ items: CollectorWallet[] }>('/wallets')
  return data.items
}

export async function createWallet(wallet: WalletInput): Promise<CollectorWallet> {
  const { data } = await api.post<CollectorWallet>('/wallets', wallet)
  return data
}

export type CreateOrderInput = { wallet: string; network: string; quote?: string }
export type CreateOrderResult = { orderId: string; status: 'confirmed' | 'pending' | 'rejected' }

export async function createOrder(input: CreateOrderInput, idempotencyKey: string): Promise<CreateOrderResult> {
  const { data } = await api.post<CreateOrderResult>('/orders', input, { headers: { 'Idempotency-Key': idempotencyKey } })
  return data
}

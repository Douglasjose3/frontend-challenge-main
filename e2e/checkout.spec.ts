import { expect, test, type Page } from '@playwright/test'

async function loginToPayment(page: Page) {
  await page.goto('/payment')
  await page.getByPlaceholder('contato@email.com').fill('contato@kurio.test')
  await page.locator('input[autocomplete="current-password"]').fill('Kurio123!')
  await page.locator('button.login-submit').click()
  await expect(page).toHaveURL(/\/payment$/)
  await expect(page.getByRole('button', { name: 'Confirmar compra' })).toBeVisible()
}

test('checkout exige login e reutiliza o pedido mesmo após esvaziar o carrinho', async ({ page }) => {
  await page.goto('/payment')
  const email = page.getByPlaceholder('contato@email.com')
  await expect(email).toBeVisible()
  let quote = ''
  const submitOrder = (network: string) => page.evaluate(async ({ network, quote }) => {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'checkout-regression' },
      body: JSON.stringify({ wallet: 'MetaMask', network, quote }),
    })
    return { status: response.status, body: await response.json() }
  }, { network, quote })

  expect((await submitOrder('Ethereum')).status).toBe(401)
  await email.fill('contato@kurio.test')
  await page.getByLabel('Senha', { exact: true }).fill('Kurio123!')
  await page.locator('button.login-submit').click()
  await expect(page).toHaveURL(/\/payment$/)
  await expect(page.getByRole('button', { name: 'Confirmar compra' })).toBeVisible()

  quote = await page.evaluate(async () => (await (await fetch('/api/cart')).json()).quote)
  const created = await submitOrder('Ethereum')
  expect(created.status).toBe(201)
  expect(created.body.status).toBe('confirmed')
  const replay = await submitOrder('Ethereum')
  expect(replay).toEqual({ status: 200, body: created.body })
  expect((await submitOrder('Polygon')).status).toBe(409)
  const receipt = await page.evaluate(async (id) => (await fetch('/api/orders/' + id)).json(), created.body.orderId)
  expect(receipt.id).toBe(created.body.orderId)
  // Simula um recarregamento após o servidor confirmar e a resposta se perder.
  await page.evaluate((quote) => localStorage.setItem('kurio-payment-attempt:user-collector', JSON.stringify({
    key: 'checkout-regression',
    input: { wallet: 'MetaMask', network: 'Ethereum', quote },
  })), quote)
  await page.reload()
  await page.getByRole('button', { name: 'Retomar pagamento' }).click()
  await expect(page).toHaveURL(`/orders/${created.body.orderId}/confirmation`)
  await expect(page.getByText('Detalhes da transação', { exact: true })).toBeVisible()

})

test('evento Socket.IO invalida a cotação e impede compra de edição esgotada', async ({ page }) => {
  await loginToPayment(page)
  const confirm = page.getByRole('button', { name: 'Confirmar compra' })
  await expect(confirm).toBeEnabled()
  const response = await page.evaluate(async () => {
    const post = (path: string, body: object) => fetch('/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'stale-quote' },
      body: JSON.stringify(body),
    })
    const { quote } = await (await fetch('/api/cart')).json()
    await post('demo/scenario', { nft: { id: 'emerald-ape-042', price: '2.19', available: false } })
    return (await post('orders', { wallet: 'MetaMask', network: 'Ethereum', quote })).status
  })
  expect(response).toBe(409)
  await expect(confirm).toBeDisabled()
  await expect(page.getByRole('status').filter({ hasText: 'Uma edição do carrinho está indisponível.' })).toBeVisible()
})

test('recibo pendente reconcilia com REST após a conexão cair', async ({ page }) => {
  await loginToPayment(page)
  const orderId = await page.evaluate(async () => {
    const post = (path: string, body: object) => fetch('/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'pending-order' },
      body: JSON.stringify(body),
    })
    await post('demo/scenario', { order: 'pending' })
    const { quote } = await (await fetch('/api/cart')).json()
    const response = await post('orders', { wallet: 'MetaMask', network: 'Ethereum', quote })
    const result = await response.json()
    return result.orderId as string
  })
  await page.goto(`/orders/${orderId}/confirmation`)
  await expect(page.getByRole('heading', { name: "Pedido em processamento" })).toBeVisible()
  const status = await page.evaluate(async (id) => {
    const response = await fetch('/api/demo/scenario', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ disconnect: true, resolve: { id, status: 'confirmed' } }),
    })
    return response.status
  }, orderId)
  expect(status).toBe(204)
  await expect(page.getByText('Detalhes da transação', { exact: true })).toBeVisible()
})

test('resposta perdida permite recuperar a compra pela interface', async ({ page }) => {
  await loginToPayment(page)
  await page.evaluate(async () => {
    await fetch('/api/demo/scenario', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order: 'lost-response' }),
    })
    const { quote } = await (await fetch('/api/cart')).json()
    localStorage.setItem('kurio-payment-attempt:user-collector', JSON.stringify({
      key: 'lost-response-order',
      input: { wallet: 'MetaMask', network: 'Ethereum', quote },
    }))
  })
  await page.reload()
  const resume = page.getByRole('button', { name: 'Retomar pagamento' })
  await resume.click()
  await expect(page.getByRole('status').filter({ hasText: 'Não foi possível confirmar o resultado' })).toBeVisible()
  await page.reload()
  await resume.click()
  await expect(page).toHaveURL(/\/orders\/order-[^/]+\/confirmation$/)
  await expect(page.getByText('Detalhes da transação', { exact: true })).toBeVisible()
})

test('outra conta não herda perfil, carrinho ou recibo da primeira', async ({ page }) => {
  await loginToPayment(page)
  const result = await page.evaluate(async () => {
    const request = (path: string, method = 'GET', body?: object) => fetch('/api/' + path, {
      method,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'isolation-order' },
      body: body ? JSON.stringify(body) : undefined,
    })
    const { quote } = await (await request('cart')).json()
    const first = await (await request('orders', 'POST', { wallet: 'MetaMask', network: 'Ethereum', quote })).json()
    const profile = await (await request('profile')).json()
    await request('profile', 'PUT', { ...profile, displayName: 'Perfil exclusivo' })
    await request('session', 'DELETE')
    const guestStatus = (await request('profile')).status
    await request('session/login', 'POST', { email: 'criador@kurio.test', password: 'Kurio123!' })
    const secondProfile = await (await request('profile')).json()
    const secondCart = await (await request('cart')).json()
    const receiptStatus = (await request('orders/' + first.orderId)).status
    return { guestStatus, receiptStatus, profileName: secondProfile.displayName, cartCount: secondCart.items.length }
  })
  expect(result).toEqual({ guestStatus: 401, receiptStatus: 404, profileName: 'Criador Kurio', cartCount: expect.any(Number) })
  expect(result.cartCount).toBeGreaterThan(0)
})

test('favorito persiste e volta ao estado anterior quando a API falha', async ({ page }) => {
  await loginToPayment(page)
  await page.goto('/nft/emerald-ape-042')
  const enabled = page.locator('button[aria-pressed="true"]').filter({ has: page.locator('svg.lucide-heart') })
  const disabled = page.locator('button[aria-pressed="false"]').filter({ has: page.locator('svg.lucide-heart') })
  await disabled.locator('visible=true').click()
  await expect(enabled.locator('visible=true')).toBeVisible()
  await page.reload()
  await expect(enabled.locator('visible=true')).toBeVisible()
  await page.evaluate(() => fetch('/api/demo/scenario', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ favoriteFailure: true }),
  }))
  await enabled.locator('visible=true').click()
  await expect(page.getByRole('status').filter({ hasText: 'Não foi possível atualizar os favoritos.' })).toBeVisible()
  await expect(enabled.locator('visible=true')).toBeVisible()
})

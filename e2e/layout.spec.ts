import { expect, test, type Page } from '@playwright/test'

async function prepare(page: Page) {
  await page.goto('/payment')
  await page.getByPlaceholder('contato@email.com').fill('contato@kurio.test')
  await page.locator('input[autocomplete="current-password"]').fill('Kurio123!')
  await page.locator('button.login-submit').click()
  await expect(page).toHaveURL(/\/payment$/)
}

const screens = [
  { name: 'inicio', path: '/', ready: /Emerald Ape #042/ },
  { name: 'detalhe', path: '/nft/emerald-ape-042', ready: /Emerald Ape #042/ },
  { name: 'carrinho', path: '/cart', ready: /Emerald Ape #042/ },
  { name: 'pagamento', path: '/payment', ready: /Confirmar compra/ },
]

for (const screen of screens) {
  test(`referência visual de ${screen.name}`, async ({ page }) => {
    if (screen.name === 'pagamento') await prepare(page)
    else await page.goto(screen.path)

    await expect(page.getByText(screen.ready).locator('visible=true').first()).toBeVisible()
    await expect(page.locator('.shimmer:visible')).toHaveCount(0)
    await page.evaluate(() => document.fonts.ready)
    await page.mouse.move(0, 0)
    await expect(page).toHaveScreenshot(`${screen.name}.png`, { animations: 'disabled' })
  })
}

test('carrinho cabe no viewport de tablet', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop')
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto('/cart')
  await expect(page.getByText('Emerald Ape #042').locator('visible=true').first()).toBeVisible()
  const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  expect(hasOverflow).toBe(false)
})

test('paginação do catálogo é restaurada pela URL', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Próxima página' }).click()
  await expect(page).toHaveURL(/[?&]page=2(?:&|$)/)
  await expect(page.getByRole('button', { name: 'Próxima página' })).toBeDisabled()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Próxima página' })).toBeDisabled()
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Próxima página' })).toBeEnabled()
})

test('miniaturas e nomes das linhas do carrinho se alinham no desktop', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop')
  await page.goto('/cart')
  const rows = page.locator('.cart-line')
  await expect(rows).toHaveCount(3)
  const columns = await rows.evaluateAll((items) => items.map((item) => ({
    image: item.querySelector('img')?.getBoundingClientRect().left,
    name: item.querySelector('.cart-product strong')?.getBoundingClientRect().left,
  })))
  expect(columns[0]).toEqual({ image: expect.any(Number), name: expect.any(Number) })
  expect(columns).toEqual(Array(3).fill(columns[0]))
})

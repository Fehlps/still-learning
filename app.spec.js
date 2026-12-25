import { test, expect } from '@playwright/test'

const button = (p, name) => p.getByRole('button', { name, exact: true })
const click = (p, name) => button(p, name).first().click({ timeout: 3000 })

async function step(p, i) {
  const steps = p.locator('.trail-step')
  await expect(steps).toHaveCount(3)
  await expect(steps.nth(i)).toHaveAttribute('aria-current', 'step')
  for (let j = i + 1; j < 3; j++) await expect(steps.nth(j)).toBeDisabled()
}

async function cards(p, n = 6) {
  for (let i = 0; i < n; i++) {
    await click(p, 'Mostrar tradução')
    await p.getByRole('button', { name: /^Lembro\b/i }).click()
  }
}

test('PWA mobile-first metadata, Dark Carbon Glass lock, English-only v1.0 e saudação neutra', async ({ page: p, request }) => {
  await p.goto('/')

  // PWA metadata & dark initial background
  const manifestResp = await request.get('/manifest.json')
  expect(manifestResp.ok()).toBeTruthy()
  const manifest = await manifestResp.json()
  expect(manifest.name).toBe('Still Learning')
  expect(manifest.display).toBe('standalone')
  expect(manifest.theme_color).toBe('#060709')
  expect(manifest.background_color).toBe('#060709')

  await expect(p.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#060709')
  await expect(p.locator('meta[name="viewport"]')).toHaveAttribute('content', /viewport-fit=cover/)
  await expect(p.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/apple-touch-icon.png')
  await expect(p.locator('.app')).toHaveAttribute('data-theme', 'Escuro')

  // Neutral greeting (no hardcoded "Felipe")
  await expect(p.locator('.greet h1')).toHaveText('Olá')
  await expect(p.locator('body')).not.toContainText('Felipe')

  // Settings Menu: no theme switcher, Spanish disabled as "Em breve", name updates greeting
  await p.getByRole('button', { name: 'Abrir menu de configurações' }).click()
  const drawer = p.getByRole('dialog', { name: 'Configurações' })
  await expect(drawer).toBeVisible()
  await expect(drawer.getByText('Aparência')).toHaveCount(0)

  const spanishBtn = drawer.getByRole('button', { name: /Espanhol/i })
  await expect(spanishBtn).toBeDisabled()
  await expect(spanishBtn).toContainText('Em breve')

  await drawer.getByLabel('Seu nome').fill('Marina')
  await p.getByRole('button', { name: 'Fechar configurações' }).click()
  await expect(p.locator('.greet h1')).toHaveText('Olá, Marina')
})

test('cartões voltam para revisão e o progresso sobrevive à recarga sobre HTTP', async ({ page: p }) => {
  await p.goto('/')
  await p.getByRole('button', { name: /Vocabulário: Começar missão/i }).click()
  await expect(p.locator('.slm-card')).toHaveCount(2)
  await expect(p.locator('article')).toContainText(/agree/i)
  await expect(p.locator('.sl-cards-photo')).toHaveAttribute('src', /agree\.jpg$/)
  await click(p, 'Mostrar tradução')
  await expect(p.locator('article')).toContainText(/concordar/i)
  await p.getByRole('button', { name: /^Parcial\b/i }).click()
  await cards(p, 3)
  await p.reload()
  await p.getByRole('button', { name: /Vocabulário: Continuar missão/i }).click()
  await expect(p.locator('article')).toContainText(/agree/i)
  await cards(p, 1)
  await click(p, 'Continuar')
  await step(p, 1)
})

test('frases e fala usam dois cards separados e hierarquia correta', async ({ page: p }) => {
  await p.goto('/')
  await click(p, 'Praticar')
  await p.getByRole('button', { name: /Frases/i }).first().click()
  await expect(p.locator('.slm-card')).toHaveCount(2)
  await click(p, 'Voltar')
  await p.getByRole('button', { name: /Fala/i }).first().click()
  await expect(p.locator('.slm-card')).toHaveCount(2)
  await expect(p.getByRole('button', { name: /Gravar resposta/i })).toBeEnabled()
  await expect(p.getByRole('button', { name: /Verificar minha fala/i })).toBeDisabled()
})

test('identificador de nível funciona e histórias abre chat com Crux sobre HTTP', async ({ page: p }) => {
  await p.goto('/')
  await p.getByRole('button', { name: /Identificar nível/i }).click()
  await expect(p.getByText(/Identificador de nível · A1/i)).toBeVisible()
  await p.getByRole('radio', { name: /café da manhã/i }).click()
  await p.getByRole('button', { name: /Próxima etapa/i }).click()
  await p.getByRole('button', { name: 'Voltar' }).click()
  await click(p, 'Histórias')
  await expect(p.locator('.st-card').first()).toBeVisible()
  await p.locator('.st-card').first().click()
  await expect(p.locator('.st-chat-bar')).toContainText('Crux')
})

test('menu de configurações prende e restaura foco, e layout mobile 320px não sobrepõe cabeçalho', async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 640 })
  await p.goto('/')

  // Header greeting and Meta Diária pill must not overlap at 320px
  const h1Box = await p.locator('.greet h1').boundingBox()
  const planBox = await p.locator('.plan').boundingBox()
  expect(h1Box).not.toBeNull()
  expect(planBox).not.toBeNull()
  const overlaps =
    h1Box.x < planBox.x + planBox.width &&
    h1Box.x + h1Box.width > planBox.x &&
    h1Box.y < planBox.y + planBox.height &&
    h1Box.y + h1Box.height > planBox.y
  expect(overlaps).toBe(false)

  // Balanced mobile tab bar widths
  const navButtons = p.locator('nav button')
  const count = await navButtons.count()
  expect(count).toBe(4)
  const widths = []
  for (let i = 0; i < count; i++) {
    const box = await navButtons.nth(i).boundingBox()
    widths.push(box.width)
  }
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(8)

  // Settings Menu modal: initial focus inside dialog, Tab trapped inside, Esc restores focus to trigger
  const menuBtn = p.getByRole('button', { name: 'Abrir menu de configurações' })
  await menuBtn.click()
  const drawer = p.getByRole('dialog', { name: 'Configurações' })
  await expect(drawer).toBeVisible()
  await expect(p.locator('.drawer-close')).toBeFocused()

  // Shift+Tab from first focusable element wraps to last focusable element inside drawer
  await p.keyboard.press('Shift+Tab')
  const insideDrawer = await p.evaluate(() => {
    const dlg = document.querySelector('.drawer')
    return Boolean(dlg && dlg.contains(document.activeElement))
  })
  expect(insideDrawer).toBe(true)

  // Esc closes drawer and restores focus to Menu trigger button
  await p.keyboard.press('Escape')
  await expect(drawer).toHaveCount(0)
  await expect(menuBtn).toBeFocused()
})

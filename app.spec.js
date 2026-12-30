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
    await p.getByRole('button', { name: /^Bom\b/i }).click()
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
  await p.getByRole('button', { name: /^Difícil\b/i }).click()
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

test('Teste de Nivelamento funciona e histórias abre chat com Crux sobre HTTP', async ({ page: p }) => {
  await p.goto('/')
  await p.getByRole('button', { name: /Identificar nível/i }).click()
  await expect(p.getByText(/Teste de Nivelamento · A1/i)).toBeVisible()
  await p.getByRole('radio', { name: /café da manhã/i }).click()
  await p.getByRole('button', { name: /Próxima questão/i }).click()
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

async function completeAllPhrases(p) {
  const knownAnswers = new Map()
  for (let guard = 0; guard < 16; guard++) {
    const promptText = (await p.locator('.slp h2').textContent())?.trim() || ''
    const saved = knownAnswers.get(promptText)
    if (saved) {
      await p.locator('.slp-bank button', { hasText: new RegExp(`^${saved.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().click()
    } else {
      await p.locator('.slp-bank button').first().click()
    }
    await p.getByRole('button', { name: 'Verificar' }).click()
    const passed = await p.getByText('Isso mesmo!').isVisible()
    if (!passed) {
      const reveal = (await p.locator('.slp-answer-reveal b').textContent())?.trim()
      if (reveal) knownAnswers.set(promptText, reveal)
      await expect(p.locator('.slp-mistakes')).toBeVisible()
    }
    const nextBtn = p.locator('.slp .slm-cta')
    const btnText = (await nextBtn.textContent())?.trim() || ''
    await nextBtn.click()
    if (passed && btnText.includes('Continuar')) return
  }
  throw new Error('Could not finish phrases step within guard limit')
}

test('conclusão completa da Missão Diária em 3 etapas com Fala sem microfone, registro no Diário e estado de repetição', async ({ page: p }) => {
  await p.goto('/')

  // Etapa 1: Vocabulário (4 cartões na meta padrão de 5 min)
  await p.getByRole('button', { name: /Vocabulário: Começar missão/i }).click()
  await expect(p.locator('.sl-cards-head')).toContainText('0 de 4')
  await cards(p, 4)
  await click(p, 'Continuar')
  await step(p, 1)

  // Etapa 2: Frases (4 frases na meta padrão de 5 min, com contagem de erros e repetição ao final)
  await p.getByRole('button', { name: /Frases: Continuar missão/i }).click()
  await expect(p.locator('.slp-head')).toContainText('Frase 1 de 4')
  await completeAllPhrases(p)
  await step(p, 2)

  // Etapa 3: Fala (4 frases na meta padrão de 5 min com fallback sem microfone)
  await p.getByRole('button', { name: /Fala: Continuar missão/i }).click()
  for (let i = 1; i <= 4; i++) {
    await expect(p.locator('.slm-speak-top')).toContainText(`Frase ${i} de 4`)
    await p.getByRole('button', { name: 'Praticar sem microfone' }).click()
    await expect(p.locator('.slm-nomic-box')).toBeVisible()
    await p.getByRole('button', { name: 'Ouvi e repeti em voz alta' }).click()
  }

  // Diálogo de missão concluída -> abrir Diário e conferir registro
  await expect(p.getByRole('heading', { name: 'Missão concluída!' })).toBeVisible()
  await p.getByRole('button', { name: 'Abrir diário', exact: true }).click()
  await expect(p.locator('.entry').first()).toContainText('Missão diária')

  // Voltar para Hoje -> confirmar trilha concluída e cartão 0 ativo para repetir
  await click(p, 'Hoje')
  await expect(p.locator('#trail-title')).toHaveText('Missão concluída')
  await expect(p.locator('.trail-badge')).toHaveText('3 de 3')
  const firstItem = p.locator('.trail-deck li').first()
  await expect(firstItem).toHaveClass(/active/)
  await expect(firstItem).toContainText('Pronta para repetir')
  await expect(p.getByRole('button', { name: /Vocabulário: Repetir missão/i })).toBeEnabled()
})

test('Teste de Nivelamento completo em 6 questões oculta texto no áudio e aplica nível CEFR', async ({ page: p }) => {
  await p.goto('/')
  await p.getByRole('button', { name: /Identificar nível/i }).click()

  // Questão 1 (A1 vocab)
  await expect(p.getByText(/Teste de Nivelamento · A1/i)).toBeVisible()
  await p.getByRole('radio', { name: 'café da manhã' }).click()
  await p.getByRole('button', { name: /Próxima questão/i }).click()

  // Questão 2 (A1 grammar)
  await p.getByRole('radio', { name: 'wants', exact: true }).click()
  await p.getByRole('button', { name: /Próxima questão/i }).click()

  // Questão 3 (A2 audio) — texto da frase deve permanecer oculto
  await expect(p.getByText(/Compreensão auditiva/i)).toBeVisible()
  await expect(p.locator('.lt-prompt-card blockquote')).toHaveCount(0)
  await expect(p.locator('.lt-prompt-card')).not.toContainText('We decided to take the train instead of driving.')
  await p.getByRole('radio', { name: /Decidimos pegar o trem em vez de dirigir/i }).click()
  await p.getByRole('button', { name: /Próxima questão/i }).click()

  // Questão 4 (B1 vocab)
  await p.getByRole('radio', { name: 'Even though' }).click()
  await p.getByRole('button', { name: /Próxima questão/i }).click()

  // Questão 5 (B1 grammar)
  await p.getByRole('radio', { name: 'had had', exact: true }).click()
  await p.getByRole('button', { name: /Próxima questão/i }).click()

  // Questão 6 (B2 audio) — texto da frase deve permanecer oculto
  await expect(p.getByText(/Compreensão auditiva/i)).toBeVisible()
  await expect(p.locator('.lt-prompt-card blockquote')).toHaveCount(0)
  await expect(p.locator('.lt-prompt-card')).not.toContainText('Despite initial skepticism')
  await p.getByRole('radio', { name: /Apesar da desconfiança inicial/i }).click()
  await p.getByRole('button', { name: /Ver meu nível/i }).click()

  // Resultado B2 e aplicação na Home
  await expect(p.locator('.lt-result')).toContainText('B2 · Avançado')
  await p.getByRole('button', { name: /Aplicar nível B2 e começar/i }).click()
  await expect(p.locator('.level-card')).toContainText('B2 · Avançado')
  await expect(p.getByRole('button', { name: /Refazer teste/i })).toBeVisible()
})

test('Histórias do Crux filtra 24 histórias por nível, alterna tradução e marca conclusão', async ({ page: p }) => {
  await p.goto('/')
  await click(p, 'Histórias')

  const allTab = p.getByRole('button', { name: 'Todos (24)', exact: true })
  await expect(allTab).toBeVisible()
  await expect(allTab).toHaveAttribute('aria-pressed', 'true')
  await expect(p.locator('.st-card')).toHaveCount(24)

  for (const lvl of ['A1', 'A2', 'B1', 'B2']) {
    const tab = p.getByRole('button', { name: lvl, exact: true })
    await tab.click()
    await expect(tab).toHaveAttribute('aria-pressed', 'true')
    await expect(p.locator('.st-card').first()).toContainText(lvl)
  }

  await allTab.click()
  await expect(allTab).toHaveAttribute('aria-pressed', 'true')

  // Abrir História #1 (Morning Coffee)
  await p.locator('.st-card').first().click()
  await expect(p.locator('.st-chat-bar')).toContainText('Crux')

  // Alternar tradução em português e verificar aria-expanded
  const firstBubble = p.locator('.st-bubble-body').first()
  await expect(firstBubble).toHaveAttribute('aria-expanded', 'false')
  await firstBubble.click()
  await expect(firstBubble).toHaveAttribute('aria-expanded', 'true')
  await expect(firstBubble.locator('.st-pt')).toBeVisible()
  await firstBubble.click()
  await expect(firstBubble).toHaveAttribute('aria-expanded', 'false')

  // Concluir a conversa
  await p.getByRole('button', { name: 'Continuar conversa' }).click()
  await p.getByRole('button', { name: 'Continuar conversa' }).click()
  await p.getByRole('button', { name: 'A hot coffee with milk, please.' }).click()
  await p.getByRole('button', { name: 'Continuar conversa' }).click()
  await p.getByRole('button', { name: 'Yes, a warm croissant sounds great. Thank you!' }).click()
  await p.getByRole('button', { name: 'Concluir história e desbloquear próxima' }).click()

  // Verificar conclusão marcada no catálogo
  await expect(p.locator('.st-counter')).toHaveText('1 de 24')
  await expect(p.locator('.st-card').first()).toHaveClass(/st-done/)
})

test('Meta Diária de 15 min no Menu escala Vocabulário da Missão Diária para 6 cartões', async ({ page: p }) => {
  await p.goto('/')
  await expect(p.locator('.plan')).toContainText('5 min por dia')

  await p.getByRole('button', { name: 'Abrir menu de configurações' }).click()
  const drawer = p.getByRole('dialog', { name: 'Configurações' })
  await drawer.getByRole('button', { name: '15 min', exact: true }).click()
  await p.getByRole('button', { name: 'Fechar configurações' }).click()

  await expect(p.locator('.plan')).toContainText('15 min por dia')
  await p.getByRole('button', { name: /Vocabulário: Começar missão/i }).click()
  await expect(p.locator('.slm-top')).toContainText('Meta de 15 min')
  await expect(p.locator('.sl-cards-head')).toContainText('0 de 6')
})

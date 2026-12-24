import {test,expect} from '@playwright/test'
import {pathToFileURL} from 'node:url'
test.use({channel:'chrome'})
test.setTimeout(45000)
const url=pathToFileURL('Still Learning.html').href
const button=(p,name)=>p.getByRole('button',{name,exact:true})
const click=(p,name)=>button(p,name).first().click({timeout:3000})
async function step(p,i){
 const steps=p.locator('.trail-step')
 await expect(steps).toHaveCount(3)
 await expect(steps.nth(i)).toHaveAttribute('aria-current','step')
 for(let j=i+1;j<3;j++)await expect(steps.nth(j)).toBeDisabled()
}
async function cards(p,n=6){
 for(let i=0;i<n;i++){
  await click(p,'Mostrar tradução')
  await p.getByRole('button',{name:/^Lembro\b/i}).click()
 }
}
test('cartões voltam para revisão e o progresso sobrevive à recarga',async({page:p})=>{
 await p.goto(url)
 await p.getByRole('button',{name:/Vocabulário: Começar missão/i}).click()
 await expect(p.locator('.slm-card')).toHaveCount(2)
 await expect(p.locator('article')).toContainText(/agree/i)
 await expect(p.locator('.sl-cards-photo')).toHaveAttribute('src',/agree\.jpg$/)
 await click(p,'Mostrar tradução')
 await expect(p.locator('article')).toContainText(/concordar/i)
 await p.getByRole('button',{name:/^Parcial\b/i}).click()
 await cards(p,5)
 await p.reload()
 await p.getByRole('button',{name:/Vocabulário: Continuar missão/i}).click()
 await expect(p.locator('article')).toContainText(/agree/i)
 await cards(p,1)
 await click(p,'Continuar')
 await step(p,1)
 await click(p,'Inglês')
 await click(p,'Espanhol')
 await step(p,0)
 await p.getByRole('button',{name:/Vocabulário: Começar missão/i}).click()
 await expect(p.locator('article')).toContainText(/mercado/i)
})
test('frases e fala usam dois cards separados e hierarquia correta',async({page:p})=>{
 await p.goto(url)
 await click(p,'Praticar')
 await p.getByRole('button',{name:/Frases/i}).first().click()
 await expect(p.locator('.slm-card')).toHaveCount(2)
 await click(p,'Voltar')
 await p.getByRole('button',{name:/Fala/i}).first().click()
 await expect(p.locator('.slm-card')).toHaveCount(2)
 await expect(p.getByRole('button',{name:/Gravar resposta/i})).toBeEnabled()
 await expect(p.getByRole('button',{name:/Verificar minha fala/i})).toBeDisabled()
})
test('burger menu abre configurações e aba histórias abre chat com o Macaquinho',async({page:p})=>{
 await p.goto(url)
 await p.getByRole('button',{name:'Abrir menu de configurações'}).click()
 await expect(p.getByRole('dialog',{name:'Configurações'})).toBeVisible()
 await p.getByRole('button',{name:'Fechar configurações'}).click()
 await click(p,'Histórias')
 await expect(p.locator('.st-card')).toHaveCount(1)
 await p.locator('.st-card').first().click()
 await expect(p.locator('.st-chat-bar')).toContainText('Macaquinho')
})

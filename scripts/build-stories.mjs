import { readFileSync, writeFileSync } from 'node:fs'

const raw = JSON.parse(readFileSync('public/anki-4000.json', 'utf8'))

const levels = [
  { id: 'A1', label: 'A1 · Iniciante', range: [1, 25] },
  { id: 'A2', label: 'A2 · Básico', range: [26, 50] },
  { id: 'B1', label: 'B1 · Intermediário', range: [51, 75] },
  { id: 'B2', label: 'B2 · Avançado', range: [76, 100] },
]

function levelFor(num) {
  return levels.find(l => num >= l.range[0] && num <= l.range[1])?.id ?? 'B2'
}

const openersByLevel = {
  A1: [
    ['Hey! Ready for a quick chat today?', 'Oi! Pronto para uma conversa rápida hoje?'],
    ['Hi there! Look what I noticed today.', 'Oi! Olha o que eu notei hoje.'],
    ['Good to see you! Let’s practice together.', 'Bom te ver! Vamos praticar juntos.'],
    ['Hey friend! Guess what happened just now?', 'Ei, amigo! Adivinha o que acabou de acontecer?'],
  ],
  A2: [
    ['Hey! I was thinking about something interesting.', 'Oi! Eu estava pensando em algo interessante.'],
    ['You won’t believe what happened earlier today.', 'Você não vai acreditar no que aconteceu mais cedo hoje.'],
    ['Quick question for you before we start!', 'Pergunta rápida para você antes de começarmos!'],
    ['Hey! I saved a new story for us to talk about.', 'Oi! Guardei uma história nova para a gente conversar.'],
  ],
  B1: [
    ['Hey! I’ve been curious about a situation from today.', 'Oi! Fiquei curioso com uma situação de hoje.'],
    ['Let’s challenge our English a bit more today.', 'Vamos desafiar um pouco mais o nosso inglês hoje.'],
    ['Something unexpected came up and reminded me of you.', 'Surgiu algo inesperado e me lembrou de você.'],
    ['Have a minute? I want your opinion on something.', 'Tem um minuto? Quero sua opinião sobre uma coisa.'],
  ],
  B2: [
    ['Ready for a deeper conversation today?', 'Pronto para uma conversa mais profunda hoje?'],
    ['I came across a great topic for us to discuss.', 'Encontrei um ótimo tema para a gente discutir.'],
    ['Let’s put these advanced words into a real chat.', 'Vamos colocar essas palavras avançadas em um papo real.'],
    ['Here’s an interesting scenario — tell me what you think.', 'Aqui vai um cenário interessante — me diga o que você acha.'],
  ],
}

const closersByLevel = {
  A1: [
    ['Nice! You got every word right today.', 'Mandou bem! Você acertou tudo hoje.'],
    ['Awesome chat! See you in the next story.', 'Conversa incrível! Te vejo na próxima história.'],
  ],
  A2: [
    ['Great job following the whole conversation!', 'Ótimo trabalho acompanhando a conversa inteira!'],
    ['That was smooth! Ready for the next level soon.', 'Foi super fluido! Logo você avança de nível.'],
  ],
  B1: [
    ['Impressive! You handled those expressions naturally.', 'Impressionante! Você lidou com essas expressões naturalmente.'],
    ['Solid conversation. Your vocabulary is growing fast.', 'Conversa sólida. Seu vocabulário está crescendo rápido.'],
  ],
  B2: [
    ['Brilliant! That sounded completely natural.', 'Brilhante! Isso soou completamente natural.'],
    ['Sharp answers! You’re mastering complex contexts.', 'Respostas afiadas! Você está dominando contextos complexos.'],
  ],
}

// Flatten all units across Books 1..6 (180 units total) and pick 100 progressively ordered units
const allUnits = []
for (const b of raw.books) {
  for (const u of b.units) {
    const cleanTitle = u.title.replace(/^Unit\s*\d+\s*:\s*/i, '').trim()
    allUnits.push({ book: b.book, unit: u.unit, title: cleanTitle, cards: u.cards })
  }
}

const selected = []
for (let i = 0; i < 100; i++) {
  const idx = Math.floor((i * (allUnits.length - 1)) / 99)
  selected.push(allUnits[idx])
}

const stories = selected.map((u, idx) => {
  const id = idx + 1
  const level = levelFor(id)
  const cards = u.cards
  const c0 = cards[0]
  const c1 = cards[Math.min(4, cards.length - 1)]
  const c2 = cards[Math.min(9, cards.length - 1)]
  const c3 = cards[Math.min(14, cards.length - 1)]
  const distractorA = cards[Math.min(2, cards.length - 1)]
  const distractorB = cards[Math.min(7, cards.length - 1)]
  const distractorC = cards[Math.min(12, cards.length - 1)]

  const [openEn, openPt] = openersByLevel[level][idx % openersByLevel[level].length]
  const [closeEn, closePt] = closersByLevel[level][idx % closersByLevel[level].length]

  // Build WhatsApp-style interactive chat steps
  const steps = [
    { type: 'msg', from: 'mico', text: openEn, pt: openPt },
    { type: 'msg', from: 'mico', text: c0[2], pt: c0[4], focus: c0[0] },
    {
      type: 'choice',
      prompt: `O que “${c0[0]}” significa nessa mensagem do Macaquinho?`,
      options: [
        { label: c0[3], reply: `Got it! “${c0[0]}” means ${c0[3]}.`, replyPt: `Entendi! “${c0[0]}” significa ${c0[3]}.`, correct: true },
        { label: distractorA[3], reply: `Actually, “${c0[0]}” means ${c0[3]}.`, replyPt: `Na verdade, “${c0[0]}” significa ${c0[3]}.`, correct: false },
        { label: distractorB[3], reply: `Actually, “${c0[0]}” means ${c0[3]}.`, replyPt: `Na verdade, “${c0[0]}” significa ${c0[3]}.`, correct: false },
      ].sort((a, b) => ((a.label.length + idx) % 3) - ((b.label.length + idx) % 3)),
    },
    { type: 'msg', from: 'mico', text: c1[2], pt: c1[4], focus: c1[0] },
    { type: 'msg', from: 'mico', text: c2[2], pt: c2[4], focus: c2[0] },
    {
      type: 'choice',
      prompt: `Como você responderia usando a palavra certa para “${c3[3]}”?`,
      options: [
        { label: c3[2], reply: c3[2], replyPt: c3[4], correct: true },
        { label: distractorC[2], reply: distractorC[2], replyPt: distractorC[4], correct: false },
      ].sort((a, b) => ((a.label.length + id) % 2) - ((b.label.length + id) % 2)),
    },
    { type: 'msg', from: 'mico', text: closeEn, pt: closePt },
  ]

  return {
    id,
    level,
    title: u.title,
    words: [c0[0], c1[0], c2[0], c3[0]],
    steps,
  }
})

writeFileSync('public/stories-100.json', JSON.stringify({ total: stories.length, stories }))
console.log(`Generated public/stories-100.json with ${stories.length} stories!`)

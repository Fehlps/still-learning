import { mkdirSync, writeFileSync } from 'node:fs'

const BASE = 'https://raw.githubusercontent.com/MohKardan/4000-Essential-English-Words/main/data/2nd-edition'
const clean = s => s
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/\s+/g, ' ')
  .trim()

async function translateBatch(texts) {
  const joined = texts.map(t => t.replace(/\r?\n/g, ' ')).join('\n')
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=pt-BR&dt=t&q=' + encodeURIComponent(joined)
      const res = await fetch(url)
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const json = await res.json()
      const full = json[0].map(x => x[0]).join('')
      const lines = full.split('\n').map(s => s.trim())
      if (lines.length === texts.length) return lines
      // Fallback: translate individually if line count mismatched
      break
    } catch {
      await new Promise(r => setTimeout(r, 400 * (attempt + 1)))
    }
  }
  const out = []
  for (const t of texts) {
    try {
      const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=pt-BR&dt=t&q=' + encodeURIComponent(t)
      const res = await fetch(url)
      const json = await res.json()
      out.push(json[0].map(x => x[0]).join('').trim())
    } catch {
      out.push(t)
    }
  }
  return out
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length)
  let next = 0
  async function worker() {
    while (next < items.length) {
      const i = next++
      results[i] = await fn(items[i], i)
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker))
  return results
}

console.log('Downloading 6 books...')
const books = []
const allCards = []

for (let b = 1; b <= 6; b++) {
  const res = await fetch(`${BASE}/book${b}/data.json`)
  const data = await res.json()
  const units = []
  data.flashcard.forEach((unit, uIdx) => {
    const matches = [...unit.reading.matchAll(/<li img="([^"]+)" pro="([^"]+)" word="([^"]+)"><div>(.*?)<\/div><div>(.*?)<\/div><\/li>/g)]
    const cards = matches.map(m => {
      const card = {
        book: b,
        word: clean(m[3]),
        img: m[1].trim(),
        def: clean(m[4]).replace(/^[a-z]+\.\s*/i, ''),
        example: clean(m[5]),
      }
      allCards.push(card)
      return card
    })
    units.push({ unit: uIdx + 1, title: clean(unit.en), cards })
  })
  books.push({ book: b, units })
}

console.log(`Extracted ${allCards.length} words across ${books.length} books. Translating to pt-BR...`)

const BATCH_SIZE = 20
const chunks = []
for (let i = 0; i < allCards.length; i += BATCH_SIZE) {
  chunks.push(allCards.slice(i, i + BATCH_SIZE))
}

let done = 0
await runPool(chunks, 6, async (chunk) => {
  const [meanings, examples, usages] = await Promise.all([
    translateBatch(chunk.map(c => c.word)),
    translateBatch(chunk.map(c => c.example)),
    translateBatch(chunk.map(c => c.def)),
  ])
  chunk.forEach((c, idx) => {
    c.meaning = meanings[idx]
    c.translation = examples[idx]
    c.usage = usages[idx]
  })
  done += chunk.length
  if (done % 400 === 0 || done === allCards.length) {
    console.log(`Translated ${done}/${allCards.length} words...`)
  }
})

const output = {
  source: '4000 Essential English Words (2nd Edition)',
  imageBase: `${BASE}/book{book}/images/`,
  totalWords: allCards.length,
  books: books.map(b => ({
    book: b.book,
    units: b.units.map(u => ({
      unit: u.unit,
      title: u.title,
      cards: u.cards.map(c => [c.word, c.img, c.example, c.meaning, c.translation, c.usage]),
    })),
  })),
}

mkdirSync('public', { recursive: true })
writeFileSync('public/anki-4000.json', JSON.stringify(output))
console.log('Saved public/anki-4000.json successfully!')

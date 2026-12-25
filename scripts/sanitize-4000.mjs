import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const ankiPath = path.join(root, 'public', 'anki-4000.json')
const decksPath = path.join(root, 'ankiDecks.ts')

const data = JSON.parse(fs.readFileSync(ankiPath, 'utf8'))

// Parse clean Unit 1-3 cards from ankiDecks.ts so Book 1 Units 1-3 match 100%
const decksSrc = fs.readFileSync(decksPath, 'utf8')
const deckMap = new Map()
const cardRegex =
  /\{\s*word:\s*'([^']+)',\s*image:[^,]+,\s*example:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"),\s*meaning:\s*'([^']+)',\s*translation:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"),\s*usage:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")\s*\}/g
for (const m of decksSrc.matchAll(cardRegex)) {
  const word = m[1]
  const example = (m[2] ?? m[3]).replace(/\\'/g, "'").replace(/\\"/g, '"')
  const meaning = m[4]
  const translation = (m[5] ?? m[6]).replace(/\\'/g, "'").replace(/\\"/g, '"')
  const usage = (m[7] ?? m[8]).replace(/\\'/g, "'").replace(/\\"/g, '"')
  deckMap.set(word, { example, meaning, translation, usage })
}

// Targeted fixes keyed by "book:unit:word"
const fixes = {
  '1:4:content': {
    meaning: 'satisfeito / contente',
    usage: 'Estar contente ou satisfeito é se sentir feliz com o que tem.',
  },
  '1:4:frequently': {
    usage: 'Indica que algo acontece muitas vezes ou com regularidade.',
  },
  '1:6:dash': {
    meaning: 'correr rapidamente',
    usage: 'Mover-se ou correr com muita pressa em direção a algum lugar.',
  },
  '1:8:single': {
    meaning: 'único / só um',
    usage: 'Indica que existe apenas uma unidade de algo.',
  },
  '1:8:tear': {
    meaning: 'rasgar',
    usage: 'Puxar algo, como papel ou tecido, até separá-lo em pedaços.',
  },
  '1:9:see': {
    meaning: 'ver',
    usage: 'Usar os olhos para enxergar ou observar algo ou alguém.',
  },
  '1:10:site': {
    meaning: 'local / lugar',
    usage: 'Um local específico onde algo existe, aconteceu ou será construído.',
  },
  '1:11:think': {
    meaning: 'pensar',
    usage: 'Ter uma opinião, ideia ou reflexão sobre algo.',
  },
  '1:13:found': {
    meaning: 'fundar',
    usage: 'Fundar uma cidade, empresa ou organização significa criá-la e iniciá-la.',
  },
  '1:14:direct': {
    usage: 'Ir diretamente de um ponto a outro, sem desvios ou paradas.',
  },
  '1:15:excite': {
    meaning: 'empolgar / animar',
    translation: 'Ouvi falar do baile da escola na sexta-feira. Isso me empolgou.',
    usage: 'Deixar alguém muito animado, feliz e interessado por algo.',
  },
  '1:20:real': {
    meaning: 'real / verdadeiro',
    usage: 'Algo que existe de fato e não é imaginário ou falso.',
  },
  '1:30:common': {
    usage: 'Algo frequente, habitual ou encontrado com facilidade no dia a dia.',
  },
  '2:16:ancient': {
    usage: 'Algo que pertence a uma época muito distante no passado.',
  },
  '2:22:resume': {
    meaning: 'retomar',
    usage: 'Voltar a fazer uma atividade depois de uma pausa.',
  },
  '2:22:tissue': {
    meaning: 'lenço de papel',
    usage: 'Folha de papel macio usada para assoar o nariz ou limpar o rosto.',
  },
  '2:24:disabled': {
    meaning: 'com deficiência',
    translation: 'O homem com deficiência usava uma cadeira de rodas para se locomover.',
    usage: 'Descreve alguém que tem uma condição física ou sensorial que limita certas atividades.',
  },
  '2:25:form': {
    meaning: 'formar',
    usage: 'Criar, organizar ou dar forma a algo novo.',
  },
  '2:27:bug': {
    meaning: 'inseto',
    usage: 'Qualquer inseto pequeno, como besouros, formigas ou moscas.',
  },
  '2:27:hire': {
    meaning: 'contratar',
    usage: 'Pagar alguém para realizar um trabalho ou serviço para você.',
  },
  '2:28:branch': {
    meaning: 'galho',
    usage: 'Parte de uma árvore que cresce a partir do tronco e sustenta folhas ou frutos.',
  },
  '2:28:cast': {
    meaning: 'lançar / arremessar',
    usage: 'Jogar ou lançar algo com força ou precisão, como uma linha de pesca.',
  },
  '2:28:sort': {
    meaning: 'tipo / espécie',
    usage: 'Categoria ou classe à qual algo pertence.',
  },
  '3:1:found': {
    meaning: 'fundar',
    usage: 'Criar, organizar ou estabelecer uma instituição ou empresa.',
  },
  '3:2:occupy': {
    example: 'Kevin and Alice occupied the chairs and had a long discussion.',
    meaning: 'ocupar',
    translation: 'Kevin e Alice ocuparam as cadeiras e tiveram uma longa discussão.',
    usage: 'Ocupar um lugar significa morar, trabalhar, sentar ou estar presente nele.',
  },
  '4:9:excel': {
    meaning: 'se destacar',
    translation: 'Jenny se destaca tocando piano.',
    usage: 'Ter um desempenho excepcional ou muito acima da média em uma atividade.',
  },
  '4:10:affluent': {
    usage: 'Alguém que possui muito dinheiro, bens e alto padrão de vida.',
  },
  '4:13:tie': {
    meaning: 'amarrar',
    usage: 'Prender algo ou unir duas pontas usando corda, barbante ou nó.',
  },
  '4:25:gross': {
    meaning: 'nojento',
    usage: 'Algo repulsivo ou muito desagradável de ver, cheirar ou tocar.',
  },
  '4:27:found': {
    meaning: 'fundar',
    usage: 'Basear ou estabelecer algo sobre uma ideia, valor ou princípio.',
  },
  '5:3:thorough': {
    usage: 'Feito com atenção a todos os detalhes, sem deixar nada de fora.',
  },
  '5:6:intelligent': {
    usage: 'Pessoa com grande facilidade para aprender, raciocinar e resolver problemas.',
  },
  '5:9:feeble': {
    usage: 'Sem força física ou vigor; frágil.',
  },
  '5:10:handy': {
    usage: 'Prático, fácil de usar ou conveniente de ter por perto.',
  },
  '5:10:upright': {
    usage: 'Posicionado na vertical, reto e firme sem inclinar.',
  },
  '5:12:timid': {
    usage: 'Pessoa acanhada, receosa ou que evita se expor por falta de confiança.',
  },
  '5:16:altogether': {
    usage: 'De maneira total ou inteira, sem exceção.',
  },
  '5:17:ailing': {
    usage: 'Com a saúde debilitada ou passando por um problema de saúde.',
  },
  '5:18:justly': {
    usage: 'De maneira justa, imparcial e merecida.',
  },
  '5:22:cozy': {
    usage: 'Ambiente quentinho, confortável e acolhedor que traz sensação de bem-estar.',
  },
  '5:23:accurate': {
    usage: 'Exato e sem erros, fiel aos fatos ou às medidas reais.',
  },
  '5:24:earthen': {
    usage: 'Construído ou moldado com barro, terra ou argila.',
  },
  '5:24:hostile': {
    usage: 'Agressivo, pouco amigável ou claramente contra alguém.',
  },
  '5:25:overhead': {
    meaning: 'acima / no alto',
    usage: 'Localizado no alto, acima do nível da cabeça.',
  },
  '6:12:commonplace': {
    usage: 'Algo rotineiro e tão frequente que não chama atenção.',
  },
  '6:15:gracious': {
    usage: 'Educado, gentil e acolhedor no trato com outras pessoas.',
  },
  '6:16:antique': {
    usage: 'Objeto antigo e raro que tem valor histórico ou de colecionador.',
  },
  '6:20:sideways': {
    usage: 'Em direção a um dos lados, em vez de ir para frente ou para trás.',
  },
  '6:22:weary': {
    usage: 'Muito cansado física ou mentalmente após grande esforço.',
  },
  '6:23:clumsy': {
    usage: 'Sem coordenação motora ou jeito ao segurar objetos e se movimentar.',
  },
  '6:23:subject': {
    meaning: 'submeter',
    usage: 'Obrigar alguém a passar por uma situação, exame ou procedimento.',
  },
  '6:24:spur': {
    meaning: 'incentivar / impulsionar',
    translation: 'O discurso da treinadora incentivou seu time a jogar a melhor partida de suas vidas.',
    usage: 'Motivar ou dar um empurrão para que alguém aja com mais energia.',
  },
  '6:25:outstretched': {
    usage: 'Esticado ao máximo em toda a sua extensão, como braços ou asas.',
  },
  '6:25:winding': {
    meaning: 'sinuoso',
    usage: 'Caminho ou estrada cheio de curvas que muda de direção várias vezes.',
  },
  '6:26:flatter': {
    meaning: 'bajular / elogiar',
    translation: 'Ele estava apenas me bajulando quando disse que meu vestido novo estava lindo.',
    usage: 'Fazer elogios exagerados para agradar alguém ou ganhar simpatia.',
  },
  '6:28:guts': {
    meaning: 'entranhas / instinto',
    usage: 'Os órgãos internos do abdômen; no sentido figurado, também indica coragem ou instinto.',
  },
  '6:28:nope': {
    usage: 'Forma bem informal em inglês de responder “não”.',
  },
  '6:29:foul': {
    meaning: 'desagradável / fétido',
    usage: 'Algo com cheiro, sabor ou aspecto muito ruim e repulsivo.',
  },
  '6:30:bulk': {
    meaning: 'volume / corpo grande',
    usage: 'O grande tamanho, massa ou volume físico de algo.',
  },
}

const ptBrReplacements = [
  [/demasiados trabalhos de casa/gi, 'lição de casa demais'],
  [/trabalhos de casa/gi, 'lição de casa'],
  [/pressionaram-no/gi, 'o pressionaram'],
  [/pára-quedas/gi, 'paraquedas'],
  [/prémio/gi, 'prêmio'],
  [/prémios/gi, 'prêmios'],
  [/insectos/gi, 'insetos'],
  [/insecto/gi, 'inseto'],
  [/está a cultivar/gi, 'está cultivando'],
  [/empresa de investigação/gi, 'empresa de pesquisa'],
  [/demasiado podres/gi, 'podres demais'],
]

function cleanPtBr(str) {
  let out = str
  for (const [pattern, replacement] of ptBrReplacements) {
    out = out.replace(pattern, replacement)
  }
  return out
}

let updatedCount = 0

for (const b of data.books) {
  for (const u of b.units) {
    for (let i = 0; i < u.cards.length; i++) {
      const card = u.cards[i]
      const [word] = card

      // Align Book 1 Units 1-3 with ankiDecks.ts
      if (b.book === 1 && u.unit <= 3 && deckMap.has(word)) {
        const d = deckMap.get(word)
        card[2] = d.example
        card[3] = d.meaning
        card[4] = d.translation
        card[5] = d.usage
        updatedCount++
      }

      // Apply targeted fixes
      const key = `${b.book}:${u.unit}:${word.toLowerCase()}`
      if (fixes[key]) {
        const patch = fixes[key]
        if (patch.example) card[2] = patch.example
        if (patch.meaning) card[3] = patch.meaning
        if (patch.translation) card[4] = patch.translation
        if (patch.usage) card[5] = patch.usage
        updatedCount++
      }

      // Apply PT-PT -> PT-BR cleanup on meaning, translation, usage
      for (const idx of [3, 4, 5]) {
        const cleaned = cleanPtBr(card[idx])
        if (cleaned !== card[idx]) {
          card[idx] = cleaned
          updatedCount++
        }
      }
    }

    // Restore missing "penny" card right after "occupy" in Book 3 Unit 2 if absent
    if (b.book === 3 && u.unit === 2 && !u.cards.some(c => c[0].toLowerCase() === 'penny')) {
      const occupyIdx = u.cards.findIndex(c => c[0].toLowerCase() === 'occupy')
      const pennyCard = [
        'penny',
        'penny.jpg',
        'US President Abraham Lincoln is on the penny.',
        'centavo',
        'O presidente dos EUA, Abraham Lincoln, está na moeda de um centavo.',
        'Moeda americana de menor valor, equivalente a um centavo de dólar.',
      ]
      u.cards.splice(occupyIdx >= 0 ? occupyIdx + 1 : u.cards.length, 0, pennyCard)
      updatedCount++
    }
  }
}

fs.writeFileSync(ankiPath, JSON.stringify(data), 'utf8')
console.log(`Sanitized public/anki-4000.json (${updatedCount} updates applied).`)

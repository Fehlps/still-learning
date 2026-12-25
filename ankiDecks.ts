export type AnkiCard = {
  word: string
  image: string
  example: string
  meaning: string
  translation: string
  usage: string
}

export type AnkiDeck = {
  title: string
  source: string
  cards: AnkiCard[]
}

const IMG = 'https://raw.githubusercontent.com/MohKardan/4000-Essential-English-Words/main/data/2nd-edition/book1/images/'

export const ankiDecks: AnkiDeck[] = [
  {
    title: 'Anki · Unidade 1',
    source: '4000 Essential English Words (Book 1, Unit 1)',
    cards: [
      { word: 'agree', image: IMG + 'agree.jpg', example: 'The students agree they have too much homework.', meaning: 'concordar', translation: 'Os alunos concordam que têm lição de casa demais.', usage: 'Ter a mesma opinião ou crença que outra pessoa.' },
      { word: 'alcohol', image: IMG + 'alcohol.jpg', example: 'A person should not drive a car after he or she has been drinking alcohol.', meaning: 'álcool', translation: 'Uma pessoa não deve dirigir um carro depois de beber álcool.', usage: 'Tipo de bebida que pode deixar as pessoas embriagadas.' },
      { word: 'arrive', image: IMG + 'arrive.jpg', example: 'They arrived at school at 7 a.m.', meaning: 'chegar', translation: 'Eles chegaram à escola às 7h da manhã.', usage: 'Chegar a algum lugar.' },
      { word: 'August', image: IMG + 'august.jpg', example: 'Is your birthday in August?', meaning: 'agosto', translation: 'Seu aniversário é em agosto?', usage: 'O oitavo mês do ano.' },
      { word: 'boat', image: IMG + 'boat.jpg', example: 'There is a small boat on the lake.', meaning: 'barco', translation: 'Há um pequeno barco no lago.', usage: 'Veículo que se desloca sobre a água.' },
      { word: 'breakfast', image: IMG + 'breakfast.jpg', example: 'I ate eggs for breakfast.', meaning: 'café da manhã', translation: 'Eu comi ovos no café da manhã.', usage: 'A refeição da manhã.' },
      { word: 'camera', image: IMG + 'camera.jpg', example: 'I brought my camera on my vacation.', meaning: 'câmera', translation: 'Eu levei minha câmera nas minhas férias.', usage: 'Equipamento usado para tirar fotos.' },
      { word: 'capital', image: IMG + 'capital.jpg', example: 'The capital of the United States is Washington, D.C.', meaning: 'capital', translation: 'A capital dos Estados Unidos é Washington, D.C.', usage: 'Cidade onde fica sediado o governo de um país.' },
      { word: 'catch', image: IMG + 'catch.jpg', example: 'Did you catch the ball during the baseball game?', meaning: 'pegar / agarrar', translation: 'Você pegou a bola durante o jogo de beisebol?', usage: 'Agarrar ou apanhar algo.' },
      { word: 'duck', image: IMG + 'duck.jpg', example: 'People feed ducks at the lake.', meaning: 'pato', translation: 'As pessoas alimentam os patos no lago.', usage: 'Pequena ave aquática.' },
      { word: 'enjoy', image: IMG + 'enjoy.jpg', example: 'The woman enjoys riding her bicycle.', meaning: 'aproveitar / gostar de', translation: 'A mulher gosta de andar de bicicleta.', usage: 'Gostar de algo ou se divertir fazendo algo.' },
      { word: 'invite', image: IMG + 'invite.jpg', example: 'I will invite my friends to my birthday party.', meaning: 'convidar', translation: 'Eu vou convidar meus amigos para a minha festa de aniversário.', usage: 'Pedir a alguém que venha a um lugar ou evento.' },
      { word: 'love', image: IMG + 'love.jpg', example: 'I love my family very much.', meaning: 'amar', translation: 'Eu amo muito a minha família.', usage: 'Gostar muito de alguém ou de algo.' },
      { word: 'month', image: IMG + 'month.jpg', example: 'January is the first month of the year.', meaning: 'mês', translation: 'Janeiro é o primeiro mês do ano.', usage: 'Um dos 12 períodos de tempo em um ano.' },
      { word: 'travel', image: IMG + 'travel.jpg', example: 'They will travel to Argentina this summer.', meaning: 'viajar', translation: 'Eles vão viajar para a Argentina neste verão.', usage: 'Ir a um lugar distante a férias ou a trabalho.' },
      { word: 'typical', image: IMG + 'typical.jpg', example: 'My typical breakfast is toast and eggs.', meaning: 'típico / comum', translation: 'Meu café da manhã típico é torrada com ovos.', usage: 'Normal, ou algo que costuma acontecer.' },
      { word: 'visit', image: IMG + 'visit.jpg', example: 'She wants to visit her grandmother.', meaning: 'visitar', translation: 'Ela quer visitar a avó dela.', usage: 'Ir passar um tempo em outro lugar ou ver outra pessoa.' },
      { word: 'weather', image: IMG + 'weather.jpg', example: "Today's weather is rainy and cloudy.", meaning: 'clima / tempo', translation: 'O tempo hoje está chuvoso e nublado.', usage: 'A temperatura e as condições ao ar livre.' },
      { word: 'week', image: IMG + 'week.jpg', example: 'What are you doing next week?', meaning: 'semana', translation: 'O que você vai fazer na semana que vem?', usage: 'Período de tempo que dura sete dias.' },
      { word: 'wine', image: IMG + 'wine.jpg', example: 'The store carried both red and white wine.', meaning: 'vinho', translation: 'A loja vendia tanto vinho tinto quanto branco.', usage: 'Bebida alcoólica feita de uvas.' },
    ],
  },
  {
    title: 'Anki · Unidade 2',
    source: '4000 Essential English Words (Book 1, Unit 2)',
    cards: [
      { word: 'adventure', image: IMG + 'adventure.jpg', example: 'Riding in the rough water was an adventure.', meaning: 'aventura', translation: 'Navegar nas águas agitadas foi uma aventura.', usage: 'Algo divertido ou empolgante que você faz.' },
      { word: 'approach', image: IMG + 'approach.jpg', example: 'The boy approached his school.', meaning: 'aproximar-se', translation: 'O menino se aproximou da escola.', usage: 'Mover-se para perto de algo ou alguém.' },
      { word: 'carefully', image: IMG + 'carefully.jpg', example: 'The baby carefully climbed down the stairs.', meaning: 'cuidadosamente', translation: 'O bebê desceu as escadas cuidadosamente.', usage: 'Com muita atenção, especialmente a detalhes ou segurança.' },
      { word: 'chemical', image: IMG + 'chemical.jpg', example: 'The scientist mixed the chemicals.', meaning: 'substância química', translation: 'O cientista misturou as substâncias químicas.', usage: 'Substância usada por cientistas na química.' },
      { word: 'create', image: IMG + 'create.jpg', example: 'She created an igloo from blocks of snow.', meaning: 'criar', translation: 'Ela criou um iglu com blocos de neve.', usage: 'Fazer algo novo.' },
      { word: 'evil', image: IMG + 'evil.jpg', example: 'They felt a strange, evil presence as they got closer to the house.', meaning: 'maligno / mau', translation: 'Eles sentiram uma presença estranha e maligna ao se aproximarem da casa.', usage: 'Descreve algo ou alguém mau ou cruel.' },
      { word: 'experiment', image: IMG + 'experiment.jpg', example: 'The student did an experiment in science class.', meaning: 'experimento', translation: 'O aluno fez um experimento na aula de ciências.', usage: 'Teste feito para ver o que vai acontecer.' },
      { word: 'kill', image: IMG + 'kill.jpg', example: 'I killed the fly.', meaning: 'matar', translation: 'Eu matei a mosca.', usage: 'Fazer alguém ou algo morrer.' },
      { word: 'laboratory', image: IMG + 'laboratory.jpg', example: 'My mother works in a laboratory.', meaning: 'laboratório', translation: 'Minha mãe trabalha em um laboratório.', usage: 'Sala onde um cientista trabalha.' },
      { word: 'laugh', image: IMG + 'laugh.jpg', example: 'The sound of her laugh filled the room.', meaning: 'risada / rir', translation: 'O som da risada dela encheu a sala.', usage: 'Som feito quando alguém está feliz ou algo engraçado acontece.' },
      { word: 'loud', image: IMG + 'loud.jpg', example: "The man's voice was so loud that we all could hear him.", meaning: 'alto (som)', translation: 'A voz do homem era tão alta que todos nós conseguimos ouvi-lo.', usage: 'Som forte e muito fácil de ouvir.' },
      { word: 'nervous', image: IMG + 'nervous.jpg', example: 'The boy became nervous when he heard the news.', meaning: 'nervoso', translation: 'O menino ficou nervoso quando ouviu a notícia.', usage: 'Quando alguém acha que algo ruim vai acontecer.' },
      { word: 'noise', image: IMG + 'noise.jpg', example: 'The crying baby made a loud noise.', meaning: 'barulho', translation: 'O bebê chorando fez um barulho alto.', usage: 'Um som desagradável ou forte.' },
      { word: 'project', image: IMG + 'project.jpg', example: 'His afternoon work project was to paint the room green.', meaning: 'projeto', translation: 'O projeto de trabalho dele à tarde era pintar o quarto de verde.', usage: 'Tipo de trabalho feito para a escola ou emprego.' },
      { word: 'scare', image: IMG + 'scare.jpg', example: 'My uncle was scared by what he saw in the room.', meaning: 'assustar', translation: 'Meu tio ficou assustado com o que viu na sala.', usage: 'Fazer alguém sentir medo.' },
      { word: 'secret', image: IMG + 'secret.jpg', example: 'The two boys were sharing a secret.', meaning: 'segredo', translation: 'Os dois meninos estavam compartilhando um segredo.', usage: 'Algo que você não conta para outras pessoas.' },
      { word: 'shout', image: IMG + 'shout.jpg', example: 'My boss shouted at me because I was late for work.', meaning: 'gritar', translation: 'Meu chefe gritou comigo porque eu cheguei atrasado ao trabalho.', usage: 'Dizer algo em voz muito alta.' },
      { word: 'smell', image: IMG + 'smell.jpg', example: 'The two friends smelled the flower.', meaning: 'cheirar', translation: 'Os dois amigos cheiraram a flor.', usage: 'Usar o nariz para sentir o odor de algo.' },
      { word: 'terrible', image: IMG + 'terrible.jpg', example: 'The way he treated his classmate was terrible.', meaning: 'terrível', translation: 'O jeito como ele tratou o colega de classe foi terrível.', usage: 'Algo muito ruim.' },
      { word: 'worse', image: IMG + 'worse.jpg', example: 'Business was worse this month than last month.', meaning: 'pior', translation: 'Os negócios foram piores neste mês do que no mês passado.', usage: 'De qualidade inferior a outra coisa.' },
    ],
  },
  {
    title: 'Anki · Unidade 3',
    source: '4000 Essential English Words (Book 1, Unit 3)',
    cards: [
      { word: 'alien', image: IMG + 'alien.jpg', example: 'The alien came in peace.', meaning: 'alienígena', translation: 'O alienígena veio em paz.', usage: 'Criatura de outro mundo.' },
      { word: 'among', image: IMG + 'among.jpg', example: 'There was a red apple among the green ones.', meaning: 'entre (vários)', translation: 'Havia uma maçã vermelha entre as verdes.', usage: 'No meio de várias coisas ao redor.' },
      { word: 'chart', image: IMG + 'chart.jpg', example: 'We used a chart to see how we had improved.', meaning: 'gráfico / tabela', translation: 'Usamos um gráfico para ver o quanto melhoramos.', usage: 'Lista ou representação visual de informações.' },
      { word: 'cloud', image: IMG + 'cloud.jpg', example: 'The sky was filled with white clouds.', meaning: 'nuvem', translation: 'O céu estava cheio de nuvens brancas.', usage: 'Conjunto de gotículas de água no céu.' },
      { word: 'describe', image: IMG + 'describe.jpg', example: 'They described their tree as colorful, with gold ribbon and a star.', meaning: 'descrever', translation: 'Eles descreveram a árvore como colorida, com fita dourada e uma estrela.', usage: 'Dizer ou escrever como alguém ou algo é.' },
      { word: 'ever', image: IMG + 'ever.jpg', example: "Going skiing last winter was the most fun I've ever had.", meaning: 'já / alguma vez', translation: 'Esquiar no inverno passado foi a coisa mais divertida que já fiz.', usage: 'Em qualquer momento da vida.' },
      { word: 'fail', image: IMG + 'fail.jpg', example: 'Since he failed to get the job, he was sad.', meaning: 'falhar / não conseguir', translation: 'Como ele não conseguiu o emprego, ficou triste.', usage: 'Não ter sucesso no que tenta fazer.' },
      { word: 'grade', image: IMG + 'grade.jpg', example: 'I managed to get good grades on my report card.', meaning: 'nota (escolar)', translation: 'Consegui tirar boas notas no meu boletim.', usage: 'Pontuação dada ao trabalho de um aluno.' },
      { word: 'instead', image: IMG + 'instead.jpg', example: 'He ate the carrot instead of the ice cream.', meaning: 'em vez de', translation: 'Ele comeu a cenoura em vez do sorvete.', usage: 'No lugar de outra coisa.' },
      { word: 'library', image: IMG + 'library.jpg', example: 'The library at school is full of books.', meaning: 'biblioteca', translation: 'A biblioteca da escola está cheia de livros.', usage: 'Lugar onde você vai para ler ou pegar livros.' },
      { word: 'photograph', image: IMG + 'photograph.jpg', example: 'I took this photograph with my cell phone.', meaning: 'fotografia', translation: 'Eu tirei esta fotografia com o meu celular.', usage: 'Imagem feita com uma câmera.' },
      { word: 'planet', image: IMG + 'planet.jpg', example: 'Saturn is the planet with the ring around it.', meaning: 'planeta', translation: 'Saturno é o planeta com o anel ao redor.', usage: 'Grande corpo redondo no espaço.' },
      { word: 'report', image: IMG + 'report.jpg', example: 'Karen had trouble writing her report.', meaning: 'relatório', translation: 'Karen teve dificuldade para escrever o relatório dela.', usage: 'Texto que alguém escreve para a escola ou trabalho.' },
      { word: 'several', image: IMG + 'several.jpg', example: 'He had to read several books for class.', meaning: 'vários', translation: 'Ele teve que ler vários livros para a aula.', usage: 'Mais de dois, mas não muitos.' },
      { word: 'shape', image: IMG + 'shape.jpg', example: 'Even with your eyes closed you can feel the shape of it.', meaning: 'forma / formato', translation: 'Mesmo de olhos fechados você consegue sentir o formato dele.', usage: 'A disposição dos lados e superfícies de um objeto.' },
      { word: 'solve', image: IMG + 'solve.jpg', example: 'All the students could easily solve the math problem.', meaning: 'resolver', translation: 'Todos os alunos conseguiram resolver facilmente o problema de matemática.', usage: 'Encontrar a resposta para um problema.' },
      { word: 'suddenly', image: IMG + 'suddenly.jpg', example: 'I was surprised when my friends suddenly shouted, "Happy birthday!"', meaning: 'de repente', translation: 'Fiquei surpreso quando meus amigos de repente gritaram: "Feliz aniversário!"', usage: 'Algo que acontece de forma rápida e inesperada.' },
      { word: 'suppose', image: IMG + 'suppose.jpg', example: 'I suppose I should go home now.', meaning: 'supor / achar', translation: 'Acho que devo ir para casa agora.', usage: 'Acreditar ou deduzir algo.' },
      { word: 'understand', image: IMG + 'understand.jpg', example: 'Henry could not understand the message.', meaning: 'entender', translation: 'Henry não conseguiu entender a mensagem.', usage: 'Saber o que algo significa.' },
      { word: 'view', image: IMG + 'view.jpg', example: 'Michael likes to view himself in the mirror.', meaning: 'ver / observar', translation: 'Michael gosta de se ver no espelho.', usage: 'Olhar ou observar algo.' },
    ],
  },
]

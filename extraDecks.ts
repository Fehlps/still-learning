export type Deck = {
  title: string
  image: string
  meanings: string[]
  en: [string, string, string, string][]
  es: [string, string, string, string][]
}

export const extraDecks: Deck[] = [
  {
    title: 'Em casa',
    image: '/cards-casa.png',
    meanings: ['janela', 'porta', 'cama', 'cadeira', 'mesa', 'chave'],
    en: [
      ['window', 'Can I open the window?', 'Posso abrir a janela?', 'Use “Can I” para pedir permissão antes de abrir a janela.'],
      ['door', 'Please close the door.', 'Por favor, feche a porta.', '“Close the door” é um pedido direto. “Please” deixa o pedido mais gentil.'],
      ['bed', 'The cat is under the bed.', 'O gato está embaixo da cama.', '“Under the bed” indica o espaço embaixo da cama.'],
      ['chair', 'Is this chair free?', 'Esta cadeira está livre?', 'Aqui, “free” significa que ninguém está usando a cadeira.'],
      ['table', 'Dinner is on the table.', 'O jantar está na mesa.', 'Use “on” para indicar que algo está sobre a mesa.'],
      ['key', 'I lost my house key.', 'Perdi a chave de casa.', 'Em “house key”, a palavra “house” indica qual porta a chave abre.'],
    ],
    es: [
      ['ventana', '¿Puedo abrir la ventana?', 'Posso abrir a janela?', 'Use “¿Puedo…?” para pedir permissão antes de abrir a janela.'],
      ['puerta', 'Cierra la puerta, por favor.', 'Feche a porta, por favor.', 'Use “cierra” ao pedir a alguém que você trata por “tú” que feche a porta.'],
      ['cama', 'El gato está debajo de la cama.', 'O gato está embaixo da cama.', '“Debajo de” indica posição. Antes de “cama”, mantenha o artigo “la”.'],
      ['silla', '¿Está libre esta silla?', 'Esta cadeira está livre?', 'Pergunte “¿Está libre…?” para saber se pode usar a cadeira.'],
      ['mesa', 'La cena está sobre la mesa.', 'O jantar está na mesa.', '“Sobre la mesa” indica que o jantar está em cima da mesa.'],
      ['llave', 'Perdí la llave de casa.', 'Perdi a chave de casa.', 'Use “de casa” depois de “llave” para identificar a chave de casa.'],
    ],
  },
  {
    title: 'Na cozinha',
    image: '/cards-cozinha.png',
    meanings: ['pão', 'maçã', 'ovo', 'queijo', 'leite', 'água'],
    en: [
      ['bread', 'I want a slice of bread.', 'Quero uma fatia de pão.', 'Para contar fatias de pão, diga “a slice of bread” ou “two slices of bread”.'],
      ['apple', 'I packed an apple for lunch.', 'Levei uma maçã para o almoço.', 'Use “an” antes de “apple” porque a palavra começa com som de vogal.'],
      ['egg', 'I fried an egg for breakfast.', 'Fritei um ovo para o café da manhã.', '“An egg” é um ovo. Para dois, diga “two eggs”.'],
      ['cheese', 'Would you like extra cheese?', 'Você quer mais queijo?', 'Use “extra cheese” para pedir uma porção adicional de queijo.'],
      ['milk', 'We are out of milk.', 'Nosso leite acabou.', '“Out of milk” quer dizer que não sobrou leite.'],
      ['water', 'Could I have a glass of water?', 'Pode me trazer um copo de água?', '“Could I have” é uma forma educada de pedir algo à mesa.'],
    ],
    es: [
      ['pan', 'Quiero una rebanada de pan.', 'Quero uma fatia de pão.', '“Una rebanada de pan” é uma fatia cortada de um pão maior.'],
      ['manzana', 'Corté la manzana por la mitad.', 'Cortei a maçã ao meio.', 'Use “por la mitad” ao dividir a maçã em duas partes iguais.'],
      ['huevo', 'Quiero un huevo frito.', 'Quero um ovo frito.', 'Para pedir um ovo frito, coloque “frito” depois de “huevo”.'],
      ['queso', '¿Quieres más queso?', 'Você quer mais queijo?', '“Más queso” indica uma quantidade maior de queijo.'],
      ['leche', 'Se nos acabó la leche.', 'Nosso leite acabou.', 'Em espanhol, “leche” é feminino. Diga “la leche”.'],
      ['agua', '¿Me trae un vaso de agua?', 'Pode me trazer um copo de água?', '“Vaso” significa copo. Use “un vaso de agua” ao fazer o pedido.'],
    ],
  },
  {
    title: 'Ao ar livre',
    image: '/cards-ar-livre.png',
    meanings: ['praia', 'montanha', 'rio', 'árvore', 'chuva', 'sol'],
    en: [
      ['beach', 'We walked to the beach.', 'Fomos a pé até a praia.', '“To the beach” indica o destino da caminhada.'],
      ['mountain', 'We climbed a mountain yesterday.', 'Ontem subimos uma montanha.', 'Em “climb a mountain”, o nome do que você sobe vem logo depois do verbo.'],
      ['river', 'We had lunch by the river.', 'Almoçamos à beira do rio.', 'Aqui, “by the river” significa perto da margem do rio.'],
      ['tree', 'A bird is singing in the tree.', 'Um pássaro está cantando na árvore.', 'Use “in the tree” quando o pássaro está entre os galhos.'],
      ['rain', 'We got caught in the rain.', 'Pegamos chuva.', '“Get caught in the rain” significa ser surpreendido pela chuva.'],
      ['sun', 'The sun sets at six.', 'O sol se põe às seis.', 'Use “sets” para dizer que o sol se põe e “rises” para dizer que nasce.'],
    ],
    es: [
      ['playa', 'Fuimos a la playa a pie.', 'Fomos a pé até a praia.', '“A la playa” indica o destino e “a pie” indica como vocês chegaram lá.'],
      ['montaña', 'Ayer subimos una montaña.', 'Ontem subimos uma montanha.', '“Subir una montaña” significa ir em direção ao topo da montanha.'],
      ['río', 'Almorzamos junto al río.', 'Almoçamos à beira do rio.', 'Em “junto al río”, a preposição “a” se junta ao artigo “el” e forma “al”.'],
      ['árbol', 'Hay un nido en el árbol.', 'Há um ninho na árvore.', 'Em espanhol, “árbol” é masculino. Diga “el árbol”.'],
      ['lluvia', 'La lluvia empezó al mediodía.', 'A chuva começou ao meio-dia.', '“Lluvia” é o nome da chuva. Para dizer que está chovendo, use “está lloviendo”.'],
      ['sol', 'El sol se pone a las seis.', 'O sol se põe às seis.', 'Use “el sol se pone” para falar do pôr do sol.'],
    ],
  },
  {
    title: 'Na cidade',
    image: '/cards-cidade.png',
    meanings: ['bicicleta', 'ônibus', 'ponte', 'biblioteca', 'hospital', 'padaria'],
    en: [
      ['bicycle', 'I ride my bicycle to work.', 'Vou de bicicleta para o trabalho.', 'Use o verbo “ride” para falar de andar de bicicleta.'],
      ['bus', 'I missed the bus this morning.', 'Perdi o ônibus hoje de manhã.', '“Miss the bus” significa chegar tarde demais para pegar o ônibus.'],
      ['bridge', 'Cross the bridge and turn left.', 'Atravesse a ponte e vire à esquerda.', 'Use “cross the bridge” para orientar alguém a passar para o outro lado.'],
      ['library', 'I borrowed a book from the library.', 'Peguei um livro emprestado na biblioteca.', '“Library” é biblioteca. Uma loja que vende livros é uma “bookstore”.'],
      ['hospital', 'How do I get to the hospital?', 'Como chego ao hospital?', 'Use “How do I get to” antes do destino para pedir o caminho.'],
      ['bakery', 'The bakery is next to the bank.', 'A padaria fica ao lado do banco.', '“Next to” indica que a padaria e o banco ficam lado a lado.'],
    ],
    es: [
      ['bicicleta', 'Voy al trabajo en bicicleta.', 'Vou de bicicleta para o trabalho.', 'Use “en bicicleta” para dizer como você se desloca.'],
      ['autobús', 'Perdí el autobús esta mañana.', 'Perdi o ônibus hoje de manhã.', '“Perder el autobús” significa não chegar a tempo de embarcar.'],
      ['puente', 'Cruza el puente y gira a la izquierda.', 'Atravesse a ponte e vire à esquerda.', 'Em espanhol, “puente” é masculino. Diga “el puente”.'],
      ['biblioteca', 'Saqué un libro de la biblioteca.', 'Peguei um livro emprestado na biblioteca.', '“Sacar un libro de la biblioteca” é retirar um livro por empréstimo.'],
      ['hospital', '¿Cómo llego al hospital?', 'Como chego ao hospital?', 'Use “al” antes de “hospital” porque “a” e “el” se juntam.'],
      ['panadería', 'La panadería está al lado del banco.', 'A padaria fica ao lado do banco.', 'Em “al lado del banco”, “de” e “el” se juntam para formar “del”.'],
    ],
  },
]

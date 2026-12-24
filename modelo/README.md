# Mico do Still Learning

[Prancha de poses](./poses.png) · [Modelo glTF binário](../public/mico.glb)

Modelo original construído a partir do desenho do mico viajante do projeto. A silhueta mantém o topete duplo, a cauda enrolada e as orelhas arredondadas. Lenço e mochila usam a variação azul do Still Learning.

## Usar em outro projeto

Importe o GLB com animações habilitadas. A frente aponta para +Z, o eixo vertical é Y e o piso está em Y = 0. Para uma câmera ortográfica frontal quadrada, use largura e altura 5,12 e centro em (0, 2,22, 0).

Cada clipe tem duas chaves idênticas em 0 e 1 segundo. Selecione uma pose pelo nome e copie a primeira chave para a sua linha do tempo. Com Three.js, use AnimationMixer e execute update(0) depois de ativar a ação. Para trocar de pose, misture as ações e confira o arco dos punhos e o contato com o chão no intervalo.

| Clipe | Uso |
| --- | --- |
| Repouso | Estado inicial com braços baixos |
| Aceno | Boas-vindas, palma aberta |
| Apontar | Chamada à direita da tela |
| Pensar | Dedo no queixo e sobrancelha elevada |
| Escutar | Mão em concha na orelha |
| Falar | Boca arredondada e mãos abertas |
| Caminhar | Passada com um pé suspenso |
| Celebrar | Braços abertos acima dos ombros |

A articulação usa uma hierarquia de peças rígidas com pivôs para pescoço, cauda, ombros, cotovelos, pulsos, dedos, quadris e pés. L e R indicam os lados do personagem. Os braços ajustam o comprimento entre as posições do cotovelo e do pulso. Não há malha com pesos de deformação, ciclo de marcha ou sincronização labial. São poses de referência para animar depois.

## Recriar

Use Node 24. Para conferir a prancha, instale também as dependências da raiz do aplicativo com npm ci e tenha Chrome disponível. A partir da raiz do Still Learning, execute em ordem

    npm ci --prefix modelo
    node modelo/gerar.mjs
    node modelo/conferir.mjs

O primeiro script escreve o GLB. Altere a tabela poses e os alvos dos braços no gerador para editar o personagem. O segundo carrega o GLB exportado no Chrome, registra os limites espaciais de cada pose e grava a prancha em modelo/poses.png.

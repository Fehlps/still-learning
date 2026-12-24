# Bugio-preto adulto · Alouatta caraya

[Modelo 3D](./bugio.glb) · [Prancha com oito vistas](./bugio.png) · [Gerador](./bugio.mjs)

A prancha mostra o mesmo indivíduo em postura quadrúpede. O giro ao redor do eixo vertical parte da frente em 0° e avança em passos de 45° até 315°. O próximo passo completa a volta.

O desenho toma como referência a pelagem negra do macho adulto e a região da garganta ampliada pelo hioide, descritas pelo [Smithsonian](https://www.nationalzoo.si.edu/animals/black-howler-monkey). A cauda se curva para mostrar a função preênsil descrita pelo [Lincoln Park Zoo](https://www.lpzoo.org/animals/southern-black-howler-monkey/). A geometria é uma interpretação artística original, em escala relativa.

## Integração

O GLB é estático, sem esqueleto ou clipes. Contém materiais e 43.810 fios modelados em faixas com cor por vértice. A sombra de contato da prancha pertence ao cenário de apresentação. Ao usar o modelo em uma aplicação web, carregue o arquivo de 8,79 MB sob demanda.

O modelo olha para +Z, com Y para cima. Centralize o giro em (0, 1.55, -0.4). Para repetir a prancha, desloque o modelo em +0.4 no eixo Z dentro de um grupo e gire esse grupo ao redor de Y. Use câmera ortográfica com largura 7.02 e altura 5.474 em (0, 2.69, 10), olhando para (0, 1.55, 0). A prancha usa iluminação hemisférica, luz principal quente e recorte frio.

## Regerar

Com Node 24, instale as dependências da raiz e de modelo. Para gerar também a prancha, use Chrome instalado. Execute a partir da raiz do aplicativo.

    npm ci
    npm ci --prefix modelo
    node modelo/bugio.mjs --render

Omitir --render gera apenas o GLB. A função loft interpola as seções anatômicas. A função groom distribui os fios segundo a área de cada triângulo e a direção local definida para cada região.

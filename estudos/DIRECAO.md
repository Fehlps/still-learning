# Still Learning · Estudos para revisão

[Abrir galeria](index.html) · [Girar o bugio](bugio.html) · [Oito ângulos](../modelo/bugio.png)

## O que vale aproveitar

A primeira tela precisa responder qual é a missão e como começar. A paisagem pode ocupar a tela inteira quando o céu atrás do título estiver livre. No exercício, a ilustração sobe e o campo de resposta fica sobre uma base mais opaca. Na conclusão, a linha pontilhada do bilhete retoma a viagem.

| Referência enviada | Decisão a experimentar | Como avaliar |
|---|---|---|
| [Upwise](https://dribbble.com/shots/26982631-Learning-Mobile-App-Design-Upwise) | Usar o personagem como guia em momentos pontuais, com anatomia adulta. | O título e a ação principal devem chamar atenção antes do personagem. |
| [AI Learning Platform](https://dribbble.com/shots/27420485-AI-Learning-Platform-Mobile-App-for-Creators) | Sobrepor a navegação à paisagem e usar objetos 3D para distinguir os treinos. | Rótulos precisam funcionar mesmo sem os objetos. |
| [EduSphere](https://dribbble.com/shots/27960252-EduSphere-Learning-App-UI) | Concentrar os reflexos iridescentes em bordas e no progresso. | A seleção deve permanecer identificável em escala de cinza. |

## Cor e materiais

Grafite #242424 e gelo #F5F5F5 formam a base. Azul #8BD5FF destaca controles com texto grafite. O verde #195849 aparece só em confirmações. Usar o SVG oficial da Still na variante azul. As imagens são estudos independentes, com variações de logo, ícones e idioma que precisam ser unificadas antes da implementação.

O [guia de materiais da Apple](https://developer.apple.com/design/human-interface-guidelines/materials) orienta a separar controles do conteúdo. Reservar vidro mais transparente para navegação, com superfície fosca mais densa sob palavras e respostas. O [backdrop-filter](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter) desfoca o que fica atrás do controle. Prever fundo sólido para transparência reduzida e compatibilidade. Evitar vidro sobre vidro em listas roláveis.

Segundo a [WCAG sobre contraste](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), verificar 4,5:1 para texto comum e 3:1 para texto grande sobre o fundo composto mais desfavorável. Para o toque, adotar 44 px como meta de projeto. O [mínimo AA](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) é 24 px por dimensão, com exceções. Medir com teclado aberto e com fonte ampliada.

## Efeitos

- **Pontos.** A tela de fala é o melhor lugar para o retrato pontilhado. Em um protótipo, distribuir pontos pela área da superfície com [MeshSurfaceSampler](https://threejs.org/docs/pages/MeshSurfaceSampler.html) e desenhá-los como [Points](https://threejs.org/docs/pages/Points.html). Um retrato estático economiza processamento. A onda no estudo é ilustrativa, só deve reagir a uma gravação real após permissão.
- **ASCII.** Testar uma versão monocromática do relevo com caracteres de densidade variável, como no [AsciiEffect](https://threejs.org/docs/pages/AsciiEffect.html). Manter fora da leitura assistiva e longe de letras, números e pistas.
- **Grão e separação RGB.** Aplicar ruído estático discreto no céu com [filtros SVG](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/Filters). Limitar o [deslocamento de canais](https://threejs.org/docs/pages/module-RGBShiftShader.html) às bordas das ilustrações. Evitar o efeito em textos e no cursor de digitação.
- **Bugio.** O [arquivo GLB](../modelo/bugio.glb) contém uma postura em volume. Oito ângulos do mesmo animal cobrem a volta completa. As imagens conceituais não são renderizações desse arquivo. Para animar depois, preparar o esqueleto e a deformação da pelagem.

## Ordem de trabalho após a revisão

1. Aprovar a silhueta do bugio no giro, de frente e de perfil. Escolher a intensidade do vidro comparando Praticar e Diário.
2. Padronizar a barra inferior, os ícones de navegação, o idioma ativo e a posição da marca. Manter os mesmos destinos nos dois temas.
3. Validar Hoje e Palavras em 320, 390 e 1366 px, com nome comprido, zoom, teclado e redução de movimento.
4. Testar Fala em aparelho físico com permissão aceita, negada e cancelada. Conferir se a gravação pode ser descartada.
5. Só então expandir o tratamento visual para as outras telas. Nenhuma aula nova faz parte destes estudos.

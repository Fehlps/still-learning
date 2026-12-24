# Still Learning · Direção visual e experiência

## Uma história que o aluno consegue mudar

Na primeira tela, uma pequena estação de trem ao amanhecer. O macaco carrega uma mochila com dois bilhetes. A placa indica que a plataforma mudou. A missão de hoje é descobrir para onde ir e avisar outra pessoa. O aluno vê o destino da tarefa antes de estudar qualquer palavra.

A proposta é um **diário de viagem ilustrado**. A cada missão concluída, o aluno ganha um carimbo com uma frase que conseguiu produzir e pode revisitar sua resposta. A coleção funciona como histórico de prática. O domínio só aparece depois de uma verificação posterior. O aluno pode voltar após uma pausa sem perder carimbos ou encontrar o personagem triste.

Este é um conceito para prototipar. As referências abaixo documentam padrões de interface e não demonstram eficácia pedagógica.

## Referências para abrir lado a lado

| Referência visual | O que observar | Decisão para o Still Learning |
| --- | --- | --- |
| [Drops · seleção editorial da Apple](https://apps.apple.com/br/iphone/story/id1633289852) | Uma ilustração por conceito e jogos curtos de vocabulário. | Desenhar a plataforma e o bilhete como objetos da cena. Na revisão, retirar a imagem e pedir que a pessoa recupere a palavra. |
| [Beelinguapp · galeria do leitor bilíngue](https://apps.apple.com/br/app/beelinguapp-ingl%C3%AAs-e-espanhol/id1225056371) | Relação entre história, texto de apoio e narração. | Destacar a fala atual, com “Ouvir de novo” e “Ver em português” por trecho. O apoio fica recolhido durante a tentativa independente. |
| [Speak · guia do tutor](https://help.speak.com/en/articles/11396739-what-is-speak-tutor) | Como entrar em uma situação de conversa a partir de uma intenção pessoal. | Abrir a fala com o papel do aluno e seu objetivo. Mostrar uma réplica por vez e permitir nova gravação. |
| [Finch · companheiro e rotina](https://finchcare.com/about-finch) | Relação entre pequenas metas e mudanças visíveis no personagem. | O macaco recebe um adesivo de destino na mochila ao fechar o capítulo. A roupa e o cenário podem mudar sem alterar a dificuldade. |
| [Apple · exemplos de modo escuro](https://developer.apple.com/design/human-interface-guidelines/dark-mode) | Separação entre fundo e primeiro plano em ambientes escuros. | Preparar duas iluminações para a mesma cena e manter o conteúdo em uma área opaca. |

## Fluxo do primeiro protótipo

**Entrada.** Interface em português brasileiro. Escolher inglês ou espanhol por nome, indicar familiaridade e selecionar 5, 15 ou 20 minutos. Mostrar “Você vai praticar palavras, escrever e falar”. Pedir acesso ao microfone apenas ao tocar em “Gravar”. Salvar o ponto de retorno e o histórico por idioma.

**Navegação.** Hoje abre a missão ou retoma a etapa interrompida. Praticar oferece vocabulário, escrita e fala separadamente. Diário guarda os carimbos e as revisões previstas. Treino avulso registra a habilidade praticada, sem concluir automaticamente a missão diária. Dentro da missão, substituir a navegação por “Salvar e sair” e um indicador textual de etapa.

| Tela | Exemplo da estação | Ação principal e resposta |
| --- | --- | --- |
| Hoje | “Mudança de plataforma” · Inglês · 5 min. A cena ocupa o terço superior. | “Começar missão”. Permitir mudar a duração antes de começar. |
| 1 de 3 · Vocabulário | Apresentar *platform* com ilustração e áudio. Depois, perguntar “Como se diz plataforma?” sem exibir a resposta. | “Verificar”. Se houver dificuldade, revelar uma pista e registrar seu uso. |
| 2 de 3 · Escrita | A placa mostra o número 4. Completar “Meet me on ___ 4.” Depois, redigir um aviso curto para quem ainda está na entrada. | “Enviar aviso”. Preservar o texto original, destacar um ajuste e oferecer nova tentativa. Aceitar formulações equivalentes. |
| 3 de 3 · Fala | Um viajante pergunta “Where do I go?”. A placa agora indica 6. Ocultar a resposta escrita anterior. | “Gravar” → “Parar” → “Ouvir” ou “Tentar de novo”. Se o reconhecimento falhar, dizer “Não consegui ouvir com clareza”. |
| Diário | Carimbo da estação, exemplo produzido e indicação de onde houve ajuda. | “Concluir” e previsão da próxima revisão. Distinguir “Praticado”, “Com pista” e “Lembrado sem ajuda” com texto e ícone. |

Para espanhol, usar *andén*, “Nos vemos en el ___ 4” e “¿A qué andén voy?”. Validar vocabulário e variações regionais com falantes da variedade escolhida. Para 15 minutos, acrescentar uma mudança de destino e outra troca de mensagens. Para 20, incluir uma cena independente em outra estação e recuperar itens anteriores. O tempo é estimado. A pessoa pode pausar sem perder a resposta. Essas cargas precisam ser cronometradas com iniciantes.

**Sem microfone.** Oferecer “Vou falar sem gravar” com reprodução de um modelo depois da tentativa e confirmação de prática autodeclarada. Se a pessoa não puder falar, oferecer “Retomar fala depois”. O diário mantém a etapa pendente e preserva a escrita. Nunca converter digitação ou falha de reconhecimento em nota oral.

**Transferência em T+7 e T+28.** Sete e 28 dias após o fim da semana de prática, o Diário propõe uma situação inédita e pede uma resposta sem banco de palavras, modelo ou tradução. Por exemplo, orientar um colega por mensagem em outra estação e, depois, deixar um recado oral sobre uma conexão alterada. Registrar a primeira tentativa antes de oferecer ajuda. No piloto, aguardar o encerramento de D35 para devolver soluções. Mostrar se o destinatário conseguiria agir com a informação recebida. Avaliar inteligibilidade e cumprimento da tarefa, sem pontuar sotaque. Separar respostas com pista e práticas autodeclaradas das evidências de transferência independente.

## Sistema visual inicial

Escolha persistente entre Sistema, Claro e Escuro, começando em Sistema. O tema deve mudar sem reiniciar a atividade. Contraste calculado para cores sólidas pelo método de luminância relativa da [WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum).

| Par de cores | Claro | Escuro |
| --- | --- | --- |
| Texto sobre fundo | #172332 sobre #FAF8F2 · 14,95∶1 | #F2F5EE sobre #101B24 · 15,84∶1 |
| Texto sobre botão principal | #FFFFFF sobre #165A53 · 8,01∶1 | #101B24 sobre #79E4BC · 11,32∶1 |
| Link sublinhado sobre fundo | #165A53 · 7,54∶1 | #79E4BC · 11,32∶1 |

Usar uma fonte do sistema com acentos, corpo de 18 px e entrelinha de 1,5 como ponto de partida. Reservar o tom quente de manga para o carimbo e a mochila. Em celular, uma coluna com margem de 20 px e ação ao alcance do polegar, acima do teclado. Em telas largas, limitar o texto a 60 caracteres por linha e colocar a cena ao lado. Tirar a ilustração do caminho quando o teclado abrir.

**Mascote.** Um macaco original com cauda em espiral e mochila de viajante, reconhecível em silhueta. Na espera real, consulta o bilhete. Na conclusão, carimba o diário. Durante leitura e gravação, fica imóvel e fora do campo de resposta. Nunca prolongar uma espera para completar o movimento. No aplicativo móvel em Expo, usar clipes 3D pré-renderizados e prever poses estáticas para economia de dados, falha do 3D e preferência por movimento reduzido. A primeira entrega pode validar o papel do personagem com imagens estáticas antes de investir na modelagem.

## Critérios para aprovar o protótipo

- Conferir [WCAG 2.2](https://www.w3.org/TR/WCAG22/) nos dois temas. Exigir contraste mínimo de 4,5∶1 em texto comum e 3∶1 nos limites e indicadores essenciais. Testar também foco e erro. As razões da tabela cobrem somente os pares indicados.
- Adotar alvos de toque de pelo menos 48 × 48 unidades lógicas como meta de projeto. Garantir teclado, foco visível, rótulos de gravação, aviso acessível do resultado e idioma correto para cada trecho no leitor de tela.
- Verificar largura de 320 px, texto ampliado a 200%, teclado aberto e transcrições longas. Dar equivalentes textuais às pistas visuais sem entregar a resposta no idioma-alvo. Disponibilizar transcrição de áudio e registrar quando ela funcionar como pista.
- Testar com iniciantes em ambos os idiomas. Pedir que retomem após interrupção, corrijam uma palavra, recusem o microfone e encontrem a próxima revisão. Registrar em qual passo pediram ajuda e quanto tempo cada etapa levou.
- Comparar a mesma missão com mascote estático e com movimento breve. Observar abandono, distração durante a fala e lembrança posterior. Se a animação competir com o conteúdo, mantê-la só no diário.



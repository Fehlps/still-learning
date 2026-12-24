# Still Learning · Plano de engenharia

## Decisão técnica proposta

Começar com um app para Android e iOS em **React Native, Expo e TypeScript**, com o curso inicial embarcado e progresso local. O maior risco técnico da primeira semana é gravar, interromper, ouvir e apagar áudio com segurança em aparelhos reais. O maior risco de produto é gastar a sessão inteira nas lacunas e nunca chegar à fala. A primeira entrega testa ambos.

| Escolha | Motivo | Como verificar ou rever |
|---|---|---|
| [Expo Audio](https://docs.expo.dev/versions/latest/sdk/audio/) | Gravar e reproduzir o aluno e as referências no mesmo fluxo | Testar permissão negada, fone Bluetooth, chamada, silêncio e modo avião em Android e iOS. Considerar implementação nativa se a captura permanecer instável. |
| [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/) e conteúdo JSON versionado | Retomar a missão offline e reproduzir decisões de revisão | Fechar o processo entre blocos, reabrir após atualizar conteúdo e validar migrações. Sem conta, trocar de celular ou excluir o app pode perder o histórico. |
| Figma para fluxos e temas, Blender para o personagem, [Expo Video](https://docs.expo.dev/versions/latest/sdk/video/) para clipes | Um modelo 3D original gera poses e movimentos curtos reutilizáveis | Comparar imagem estática e clipe em celular básico. Só investir em 3D em tempo real se o jogador precisar manipular o personagem. |
| Testes TypeScript com Vitest, testes de tela com React Native Testing Library e jornada com Maestro | Separar regras de memória, interação e problemas do dispositivo | Executar os seis caminhos idioma × duração, ambos os temas e a retomada com áudio interrompido. Confirmar voz em aparelhos físicos. |

Uma versão web é útil para validar a narrativa com um link. Preferi começar pelo celular pela centralidade da fala e da retomada offline. Flutter também permite um app multiplataforma. A preferência por TypeScript pressupõe familiaridade da equipe e deve ser revista se já houver equipe Dart. Não há motivo para operar dois aplicativos nativos independentes no piloto.

Para o ensaio presencial, usar exportação explícita de resultados pseudonimizados e avaliação assistida. Se a coleta passar a remota, implementar autenticação e armazenamento privado com acesso por participante e avaliador, expiração e exclusão testada antes de enviar a primeira gravação. Avaliar Postgres gerenciado nessa etapa. Não incluir segredos no cliente.

## Módulos e testes pela interface

Aplicação de [Codebase Design, de Matt Pocock](https://skills.sh/mattpocock/skills/codebase-design). A tela apresenta uma tarefa e relata o que aconteceu. O cálculo de revisão fica em um único módulo. A data entra como parâmetro para que um teste possa simular várias semanas em milissegundos.

| Módulo e operação | Responsabilidade e condição de aceite |
|---|---|
| Curso · selecionarCena(idioma, objetivo, versão) | Entregar enunciados, referências, variantes, pré-requisitos, formas de ajuda e desfechos. Falhar na validação editorial se o pacote estiver incompleto. Separar itens de avaliação. |
| Sessão · planejar(perfil, fila, minutos) | Reservar os três blocos antes dos extras. Mesmo com dezenas de revisões, oferecer uma tarefa oral. Guardar o plano iniciado quando a meta mudar. |
| Memória · registrar(estado, tentativa, data) | Retornar novo estado e próxima revisão por idioma, alvo e habilidade. Repetir o mesmo identificador de tentativa não duplica o avanço. |
| Voz · iniciar, parar, ouvir, descartar | Distinguir arquivo válido, recusa, silêncio, interrupção e prática declarada. Toda saída libera a captura. Testar exclusão após falha e reinício. |
| Avaliação · pontuar(prova, rubricas) | Preservar primeira resposta, ajuda, avaliador e versão. O teste de uma missão com áudio inválido deve gerar ausência técnica. |
| Diário · resumir(histórico, idioma) | Distinguir tentativa, conclusão e sucesso posterior. O carimbo de inglês jamais altera o progresso de espanhol. |

**Regra inicial de revisão a testar.** No estudo diário comum, recuperar antes de mostrar a solução de um item conhecido. Após erro ou pista, explicar uma diferença, variar o contexto e tentar de novo após outra atividade. Revisar no dia seguinte. Após acertos independentes em dias distintos, usar intervalos de 1, 3, 7 e 14 dias a partir de cada tentativa. Uma correção imediata não avança o intervalo. Uma fala sem avaliação registra prática e volta para revisão, sem inferir fracasso. Priorizar itens vencidos e dificuldades recentes. Em caso de acúmulo, adiar extras e reduzir novidades. Durante o piloto, excluir os alvos reservados de todas as filas e histórias após D7 até encerrar D35.

**Correção.** Comparar formas fechadas com variantes revisadas, tolerando caixa e pontuação quando irrelevantes. Preservar acentos no original e sinalizar quando mudam o sentido. Para produção livre, oferecer comparação guiada com exemplos e opção “Minha resposta também serve”. No piloto, enviar casos incertos à revisão humana autorizada. Nunca classificar automaticamente uma frase válida como erro por divergir de um texto único. Adiar IA generativa e pontuação automática até haver um conjunto de respostas avaliadas por humanos em ambos os idiomas.

**Dados mínimos.** Registrar identificador aleatório, idioma, plano, versão, cena, alvo, modalidade, momento, duração ativa, ordem, tipo de apoio, estado de captura e resultado. Separar respostas pessoais dos eventos analíticos. Eventos essenciais são início, primeira tentativa, pista, nova tentativa, interrupção, bloco finalizado e avaliação posterior. Manter gravação temporária local até descarte ou saída, salvo escolha explícita de guardar. Para pesquisa, seguir o [protocolo de avaliação](02-avaliacao.md). Não enviar texto livre ou voz a ferramentas de análise de uso.

## Ordem de construção

Estimativa de planejamento para uma pessoa de engenharia com apoio de design, edição bilíngue e avaliadores. As etapas podem mudar após o teste de áudio.

1. **Dias 1–3 de produção · história em papel.** Preparar as duas versões da estação e as respostas alternativas. Observar seis iniciantes, três por língua, tentando concluir a versão de cinco minutos. Cronometrar por bloco, pedir que expliquem o próximo passo e identificar onde copiaram. Se a maioria não chegar à fala, cortar instruções e extras antes de programar.
2. **Semana 1 · risco de áudio.** Fazer um fluxo mínimo de gravação, reprodução e descarte nos dois sistemas. Testar em aparelho básico e com permissão negada. A tarefa deve poder continuar sem gravação. Nenhuma captura deve sobreviver ao descarte.
3. **Semana 2 · primeira missão completa.** Entregar estação nos dois idiomas, três durações, temas, gravação opcional, revisão e diário persistente. Validar que trocar tema ou fechar o app preserva a resposta. Usar pose estática do macaco.
4. **Semanas 3 e 4 · primeira temporada.** Completar sete episódios por idioma, referências de áudio revisadas, treinos avulsos, fila de revisões, clipes opcionais e provas A/B/C. Revisores conferem variantes e conferem se as provas não vazam nos exemplos. Executar um ensaio de D0 a D35 com relógio simulado.
5. **Após aprovação interna · piloto de 35 dias após D0.** Recrutar 36 adultos, realizar as avaliações, conciliar rubricas e documentar perdas. Reservar tempo adicional para recrutamento e análise. Aplicar os critérios do protocolo antes de dimensionar o estudo comparativo.

**Principais custos a medir** são horas de autoria e revisão por episódio, minutos de avaliação humana por aluno, peso dos clipes e, futuramente, custo por minuto transcrito. Para 36 pessoas em três avaliações com duas respostas orais e duas escritas, são 432 produções e 864 correções independentes, antes das divergências. O piloto pode usar gravações de referência próprias com autorização. Uma estimativa financeira exige tarifas e duração real das revisões.

## Skills e manutenção

Consulta em 24/12/2026. Estrelas pertencem ao repositório inteiro. Instalações são sinais de adoção da skill no catálogo, sem garantia de qualidade. As duas instalações abaixo foram feitas apenas neste projeto, com revisões registradas em [skills-lock.json](skills-lock.json). As páginas vinculadas exibem as análises de Gen Agent Trust Hub, Socket e Snyk.

| Candidata | Adoção aproximada e manutenção | Decisão |
|---|---|---|
| [Vercel React Native](https://skills.sh/vercel-labs/agent-skills/vercel-react-native-skills) | 36 mil estrelas, 322 mil instalações, repositório atualizado em 11/12 | Instalada para o cliente móvel. Safe, zero alertas, Low. |
| [Anthropic Frontend Design](https://skills.sh/anthropics/skills/frontend-design) | 212 mil estrelas, 1,3 milhão de instalações, atualização em 22/12 | Instalada para protótipos de interface. Safe, zero alertas, Low. |
| [Expo Building Native UI](https://skills.sh/expo/skills/building-native-ui) | 4,5 mil estrelas, 58 mil instalações, atualização em 18/12 | Três aprovações. Sobreposição com a primeira, menor adoção. |
| [Matt Pocock Codebase Design](https://skills.sh/mattpocock/skills/codebase-design) | 357 mil estrelas, 1,1 milhão de instalações | Já disponível e aplicada ao plano. Três aprovações. |

[Research](https://skills.sh/mattpocock/skills/research) e [Grilling](https://skills.sh/mattpocock/skills/grilling) ficaram de fora por alerta do Snyk. [Domain Modeling](https://skills.sh/mattpocock/skills/domain-modeling/security/agent-trust-hub) teve resultado geral Safe, com observação sobre leitura de instruções indiretas. Por cautela, a arquitetura usa apenas Codebase Design. Revalidar auditorias antes de atualizar ou ativar skills adicionais.

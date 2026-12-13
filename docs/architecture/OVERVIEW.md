# Arquitetura do TP LUDO

O jogo roda no navegador. A interface mostra o estado atual, o motor define os movimentos permitidos e o controlador decide quando iniciar cada ação. Essa divisão permite testar as regras sem renderizar o tabuleiro.

[Voltar ao README](../../README.md) · [Resultados dos testes](../VALIDACAO.md)

## De um lançamento à próxima jogada

1. [PlayPage](../../src/pages/PlayPage.tsx) recebe o clique, o toque ou o atalho. A página também apresenta a lista de peões disponíveis.
2. [useGameStore](../../src/app/stores/useGameStore.ts) confere a fase e o jogador ativo. A função `rollDice` sorteia o valor que a animação vai exibir.
3. [ludoRules](../../src/core/rules/ludoRules.ts) aplica o lançamento com `applyDiceRoll`. A função `getLegalMoves` descarta destinos inválidos. Se o terceiro seis encerrar o turno, o jogador não escolhe um peão.
4. O humano seleciona uma peça disponível ou o [motor da IA](../../src/ai/algorithms/botDecisionEngine.ts) escolhe entre os movimentos válidos. A aplicação do movimento resolve captura, chegada e eventual lançamento extra.
5. O controlador atualiza a apresentação, salva a partida ativa e agenda a próxima ação. Quando há vencedor ou abandono, registra o resultado no histórico local.

O estado [GameState](../../src/types/game.ts) reúne jogadores, peças, turno, fase, eventos e estatísticas. O controlador usa `sessionEpoch` para descartar respostas que pertencem a uma sessão encerrada ou pausada. A [tabela de fases](../../src/core/state-machine/gameStateMachine.ts) tem [testes específicos](../../tests/unit/rngAndStateMachine.test.ts). O controlador faz suas próprias verificações.

## Do progresso relativo ao SVG

O [mapa do tabuleiro](../../src/core/board/boardMap.ts) usa linhas e colunas de 0 a 14. A [visualização SVG](../../src/components/game/LudoBoardSVG.tsx) converte as coordenadas em posições dos peões. A posição lógica é relativa à saída de cada cor.

| `step` | Localização |
| --- | --- |
| `-1` | Base da cor |
| `0..50` | Circuito compartilhado. O índice global é `(saída + step) % 52`. |
| `51..55` | Reta exclusiva da cor |
| `56` | Chegada ao centro com valor exato |

As saídas de vermelho, verde, amarelo e azul são 0, 13, 26 e 39. Elas e as estrelas 8, 21, 34 e 47 protegem os peões. Por exemplo, um peão verde no passo 8 ocupa o índice 21. Ele pode dividir essa estrela com outra cor sem capturar.

## Decisão dos adversários

Os níveis 1 a 3 rodam na linha principal do navegador. Para os níveis 4 e 5, o [cliente de IA](../../src/ai/workerClient.ts) envia uma solicitação ao [Worker](../../src/workers/ai.worker.ts). Um identificador associa a decisão ao pedido que a originou.

- Se não houver Worker, o cliente pode executar o algoritmo localmente. Em caso de erro de processamento, há uma alternativa baseada no nível 3.
- O laboratório separa a sequência de lançamentos simulados da sequência usada nas decisões. Durante a partida comum, [Web Crypto](../../src/core/dice/rng.ts) fornece o dado real.
- Os [perfis](../../src/ai/personalities/profiles.ts) ajustam a [avaliação das jogadas](../../src/ai/heuristics/evaluator.ts). O conjunto de destinos válidos continua sob responsabilidade das regras.

## O que permanece depois da recarga

| Mecanismo | Conteúdo |
| --- | --- |
| Zustand em memória | Sessão, estado visual, preferências carregadas e dados da interface |
| [IndexedDB](../../src/storage/indexedDb.ts) | Banco `tp_ludo_db` com `activeMatch`, `matches`, `achievements` e `labExperiments` |
| [localStorage](../../src/storage/preferencesStore.ts) | Preferências em `tp_ludo_preferences_v1` |
| Cache da PWA | Arquivos do site e fontes recebidas pelo navegador |

A partida ativa usa a chave `current`. O histórico usa `matchId`, de modo que gravar o mesmo identificador atualiza o registro. Sem IndexedDB, o armazenamento em memória pode atender a sessão atual. Fechar ou recarregar a página perde os registros mantidos apenas em memória.

## Distribuição estática

O [Vite](../../vite.config.ts) gera `dist/`. O modo convencional usa a raiz do domínio e precisa de redirecionamento para `index.html` em rotas internas. O modo `github-pages` serve a aplicação em `/tp-ludo/` e o [roteador](../../src/App.tsx) usa fragmentos de URL. Antes de publicar, o [workflow](../../.github/workflows/deploy.yml) executa a [verificação do artefato](../../scripts/verify-pages.mjs).

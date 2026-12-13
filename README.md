# 🎲 TP LUDO

[![Licença MIT](https://img.shields.io/badge/Licen%C3%A7a-MIT-43C98B)](./LICENSE)
![Em desenvolvimento](https://img.shields.io/badge/Status-Em%20desenvolvimento-FFC83D)
![React + TypeScript + Vite](https://img.shields.io/badge/Stack-React%20%2B%20TypeScript%20%2B%20Vite-65A7FF)
![Single-player](https://img.shields.io/badge/Modo-1%20humano%20%2B%203%20bots-FF6268)
![Português BR](https://img.shields.io/badge/Interface-Portugu%C3%AAs%20BR-A78BFA)

**Um jogador, três adversários e dezesseis peões.** Escolha sua cor e dispute a chegada ao centro com Pedro, Júlia e Lucas. O navegador cuida do dado, das decisões dos adversários e da retomada de partidas.

![Partida de TP LUDO com o tabuleiro entre os jogadores e o dado](./docs/screenshots/tabuleiro.png)

[Como jogar](#-como-jogar) · [Regras](#-regras-do-jogo) · [Adversários](#-adversários-e-inteligência-artificial) · [Execução local](#-como-executar-localmente) · [Publicação](#-publicação) · [Testes](#-verificações-do-projeto)

---

## 🧠 Sobre o projeto

Desenvolvi o **TP LUDO** para explorar uma questão de estratégia do Ludo clássico. Com um único lançamento, vale mais colocar outro peão em jogo, capturar um adversário ou proteger a peça que está perto da chegada? Cada adversário dá um peso diferente a essas escolhas.

A partida é individual. As regras, os turnos e os cálculos da inteligência artificial rodam no navegador. O histórico fica no dispositivo e o jogo dispensa cadastro e servidor de partidas.

Na implementação, separei as regras de negócio da interface para testar uma jogada sem precisar desenhar o tabuleiro. O mesmo motor atende ao jogador, aos adversários e às simulações. A interface combina controles por toque e teclado, animações ajustáveis e uma disposição que acompanha a largura da tela. O build estático e a publicação pelo GitHub Actions completam o projeto.

**🔗 Jogue online · endereço previsto**  
`https://thiago-pereira79.github.io/tp-ludo/`

A publicação ainda precisa ser confirmada. O endereço dará acesso ao jogo pela internet. Os outros três participantes são sempre controlados pelo navegador. Depois do primeiro carregamento, o cache da PWA pode permitir novas partidas offline, conforme o suporte do navegador.

## 🚀 Principais recursos

| Recurso | Descrição |
|---------|-----------|
| Partida individual | Um humano, três bots e quatro peões por participante. |
| Preparação | Nome opcional, escolha entre quatro cores e dificuldades Fácil, Médio e Difícil. |
| Regras compartilhadas | Humanos e bots usam o mesmo motor para movimentos, capturas, proteção e chegada. |
| Turnos automáticos | Adversários rolam o dado e escolhem movimentos sem intervenção do jogador. |
| Tabuleiro e dado | Tabuleiro vetorial SVG e dado com transformação 3D em CSS. |
| Sessão | Pausa, retomada, saída com confirmação e recuperação da partida salva localmente. |
| Tutorial | Quatro etapas interativas, separadas do histórico real. |
| Histórico e replay | Filtros por resultado, registro de abandonos e reprodução dos eventos. |
| Estatísticas e conquistas | Indicadores locais e nove critérios de conquistas avaliados ao registrar partidas. |
| Preferências | Fundos Creme/Lavanda, sons, velocidade, ritmo dos bots e movimento reduzido. |
| Laboratório | Rota técnica para simular partidas entre bots com semente e parâmetros configuráveis. |
| Responsividade | Grade adaptativa, menu compacto e controles por clique/toque. |
| PWA | Manifesto, ícones, service worker e instalação quando oferecida pelo navegador. |
| Publicação | Build estático e workflow preparado para verificar/publicar `dist/` no GitHub Pages. |

Estatísticas e conquistas também aparecem na área expansível do histórico. O [mapa de navegação](#mapa-de-navegação) indica onde encontrar cada tela.

## 🎯 Objetivo do jogo

Leve os quatro peões da sua cor ao centro antes dos adversários. A sorte decide quantas casas você pode andar. Você decide qual peão mover.

Imagine que um peão possa capturar uma peça adversária e que outro possa alcançar uma estrela. A captura devolve a peça rival à base e rende mais um lançamento. A estrela protege seu peão. Antes de avançar, observe quais adversários podem alcançá-lo na próxima rodada.

## 🎮 Como jogar

### Iniciar uma partida

1. Abra o jogo. Se houver uma partida salva, ela poderá ser recuperada automaticamente.
2. Na preparação de uma nova partida, preencha **Seu nome (opcional)**, se desejar.
3. Escolha Vermelho, Verde, Amarelo ou Azul.
4. Selecione Fácil, Médio ou Difícil.
5. Clique em **Começar partida**.
6. O jogador inicial é sorteado. Aguarde se um adversário começar.
7. No seu turno, use **Rolar dado**.
8. Escolha um peão habilitado no tabuleiro ou na lista de movimentos.
9. Acompanhe as jogadas automáticas dos adversários.
10. Leve seus quatro peões ao centro para vencer.

O campo **Seu nome** começa vazio e mostra a sugestão **Ex.: Thiago**. Ele aceita até 24 caracteres. O jogo remove espaços nas extremidades e usa **Você** se o campo ficar vazio. Ao voltar à preparação, o campo é limpo e os nomes das partidas anteriores são preservados.

### Desktop e notebook

Use o mouse para os botões e peões disponíveis. O teclado também permite as seguintes ações.

| Tecla | Ação e condição |
|-------|----------------|
| `R` ou `Espaço` | Rolar o dado no turno humano. Com um botão em foco, `Espaço` ativa o botão. |
| `1`, `2`, `3`, `4` | Mover o peão correspondente, somente se o movimento for permitido. |
| `Enter` ou `Espaço` | Ativar um peão disponível que esteja com foco no SVG. |
| `Escape` | Cancelar confirmações compatíveis, fechar o menu móvel ou retomar uma partida pausada. |
| `Tab` | Percorrer controles focáveis. |

Atalhos de jogada não atuam durante preenchimento de campos de texto, pausa, encerramento ou confirmação de saída. Não há atalho dedicado para abrir a pausa.

### Celulares e tablets

Toque nos botões e peões destacados. Em telas menores, a navegação passa para **Menu**, os cartões se reorganizam e o tabuleiro mantém sua proporção. Não é necessário arrastar peças.

## 📖 Regras do jogo

Estas são as regras da **variante TP LUDO**, identificada internamente por `rulesVersion: 1.0.0`. Não representam regras universais de todas as versões de Ludo.

| Situação | Regra adotada |
|----------|---------------|
| Participantes | Quatro jogadores, quatro peões por cor. |
| Início e ordem | A cor inicial é sorteada. A ordem segue o ciclo vermelho → verde → amarelo → azul. |
| Saída da base | Exige 6. O peão ocupa a saída da própria cor, sem avançar outras seis casas nessa mesma ação. |
| Movimento | Um peão ativo avança o valor integral do dado. Peões finalizados não se movem. |
| Captura | Cair na casa não segura de um adversário devolve esse peão à base. Passar por ele não captura. |
| Proteção | As quatro saídas e quatro estrelas impedem captura e permitem coexistência de peões. |
| Ocupação | Dois peões da mesma cor não podem terminar na mesma casa compartilhada não segura. Não há bloqueio do caminho por barreiras. |
| Reta final | Exclusiva da própria cor, sem capturas. A restrição de ocupação das casas comuns não se aplica a ela. |
| Jogada adicional | 6 ou captura concede uma nova rolagem. Os motivos não acumulam duas rolagens. Finalizar um peão, isoladamente, não concede outra. |
| Três resultados 6 | O terceiro consecutivo é descartado e encerra o turno. Movimentos anteriores permanecem. Outro resultado interrompe a sequência. |
| Sem movimento | O turno passa, exceto no primeiro/segundo 6 consecutivo, que ainda concede outra rolagem. |
| Chegada | Exige valor exato. Ultrapassar o centro é inválido. |
| Vitória | A primeira cor a finalizar quatro peões encerra imediatamente a partida. Não há classificação posterior dos demais. |
| Abandono | Sair com confirmação registra abandono, sem contá-lo como derrota nas estatísticas. |

O controlador verifica de quem é a vez e em que fase a partida está. O motor calcula a lista de movimentos permitidos. Aplicar um movimento exige que o peão esteja nessa lista.

## 🎲 Tabuleiro e movimentação

O mapa utiliza uma grade **15 × 15**, quatro bases, quatro retas finais, chegada central e dezesseis peões. O [componente do tabuleiro](./src/components/game/LudoBoardSVG.tsx) desenha as casas e os peões em **SVG**.

O circuito compartilhado possui 52 coordenadas únicas, indexadas de 0 a 51. As saídas são `0, 13, 26, 39`. As casas seguras são `0, 8, 13, 21, 26, 34, 39, 47`.

| Progresso relativo (`step`) | Significado |
|----------------------------|-------------|
| `-1` | Base. |
| `0..50` | Parte compartilhada percorrida pela cor. |
| `51..55` | Cinco casas da reta final. |
| `56` | Peão finalizado no centro. |

No percurso compartilhado, a posição global é `(índiceInicialDaCor + step) % 52`. Embora o mapa tenha 52 casas, cada peão percorre os passos relativos 0 a 50 antes de entrar na reta final. `boardMap.ts` fornece coordenadas ao domínio e ao SVG. `getStepPath` produz as posições intermediárias da animação.

`getLegalMoves` verifica saída, ocupação, captura, proteção e chegada exata. `validateInvariants`, usado nos testes, confere quantidade de peças, limites de progresso, estados e ocupação não segura.

## 🤖 Adversários e inteligência artificial

| Adversário | Perfil estratégico |
|------------|-------------------|
| Pedro | **Ofensivo** — Dá mais peso a capturas e à saída da base. |
| Júlia | **Defensivo** — Valoriza a proteção e a reta final. Penaliza a exposição ao risco. |
| Lucas | **Equilibrado** — Combina captura, progresso e segurança. |

Os três adversários jogam automaticamente. A cada decisão, o motor entrega apenas os movimentos permitidos. As prioridades mudam com a personalidade e a dificuldade, enquanto as regras e a fonte dos lançamentos são comuns a todos.

Por exemplo, na [avaliação por pesos](./src/ai/personalities/profiles.ts), o peso inicial de uma captura é 145 para Pedro, 85 para Júlia e 112 para Lucas. A esse valor soma-se um bônus proporcional ao avanço do peão capturado. Já uma casa segura no circuito recebe pesos de 24, 64 e 44, respectivamente. A [função de avaliação](./src/ai/heuristics/evaluator.ts) combina esses fatores com o progresso e o risco. A pontuação é interna e serve para comparar jogadas.

## 🎚️ Dificuldades

| Opção da partida | Nível interno | Decisão |
|-----------------|---------------|---------|
| Fácil | 2 | Prioridades baseadas em regras e personalidade. |
| Médio | 3 | Heurísticas ponderadas de captura, progresso, proteção e exposição. |
| Difícil | 5 | Monte Carlo Tree Search com decisões, acaso e simulações. |

### Como o nível Difícil escolhe um peão

A busca em árvore de Monte Carlo (MCTS) explora continuações da partida. A seleção UCB1 equilibra a exploração de opções pouco visitadas com as que já deram bons resultados. A busca expande uma opção, sorteia lançamentos simulados e joga uma sequência limitada de turnos. O resultado atualiza os nós visitados e orienta a próxima tentativa.

Ao avaliar o turno de um rival, a busca usa o complemento da avaliação média (`1 − média`) na seleção de um ramo. Essa aproximação simplifica o problema de quatro participantes. Tempo, profundidade e quantidade de simulações limitam a busca. Ela pode deixar escapar uma jogada melhor.

### Níveis adicionais do laboratório

Em `/ai-lab`, o [motor de decisões](./src/ai/algorithms/botDecisionEngine.ts) também oferece o nível **1**, que sorteia um movimento válido, e o nível **4**, que compara simulações de Monte Carlo independentes por movimento. A preparação de uma partida comum oferece apenas os três níveis da tabela.

A dificuldade só muda a escolha de movimentos. O cálculo de risco considera rivais a uma distância de uma a seis casas e aproxima as ameaças como independentes. O valor indica exposição estimada a uma captura. A chance de vitória da partida depende também dos próximos lançamentos e decisões.

---

## ⚙️ Motor do jogo

`GameState` reúne configuração, jogadores, peças, turno, fase, eventos, estatísticas e resultado. Funções de domínio constroem novos estados para rolagens e movimentos sem depender de React. Tempos e fontes aleatórias podem ser controlados nos pontos relevantes para os testes.

```text
Páginas e componentes React
  ├─ useGameStore: turnos, animações, pausa e sessão
  │    ├─ core/rules + core/board + core/dice
  │    ├─ ai/workerClient → workers/ai.worker → algoritmos
  │    ├─ infrastructure/audio: sons sintetizados
  │    └─ storage/indexedDb: partida ativa e histórico
  └─ useAppStore: preferências e dados carregados
       ├─ storage/preferencesStore: localStorage
       └─ features: estatísticas, conquistas e tutorial
```

As stores usam Zustand. O controlador organiza espera do dado, escolha do peão, animação, pensamento dos bots, pausa e encerramento. `sessionEpoch` invalida trabalho de sessões antigas. Timers e respostas são controlados na camada de aplicação.

A [tabela de transições](./src/core/state-machine/gameStateMachine.ts) especifica mudanças de fase e tem testes próprios. Em produção, o controlador e as funções do motor verificam as ações diretamente.

### Mapa de navegação

O React carrega a partida na entrada e as oito páginas secundárias sob demanda com `React.lazy` e `Suspense`. A tabela usa os caminhos internos do roteador. No Pages, por exemplo, `/history` corresponde a `/tp-ludo/#/history`.

| Caminho | O que abre |
| --- | --- |
| `/` | Preparação da partida ou tabuleiro em andamento |
| `/how-to-play` | Instruções e prática guiada |
| `/history` | Resultados, filtros e detalhes |
| `/replay/:matchId` | Lances registrados de uma partida local |
| `/settings` | Aparência, ritmos, áudio e movimento reduzido |
| `/statistics` e `/achievements` | Desempenho e conquistas |
| `/ai-lab` | Simulações entre adversários artificiais |
| `/about` | Informações sobre o projeto e a autoria |

O menu reúne quatro destinos — **Jogar**, **Como jogar**, **Histórico** e **Configurações**. A rota `/play` e os caminhos desconhecidos redirecionam ao início. Consulte o [guia de arquitetura](./docs/architecture/OVERVIEW.md) para acompanhar uma jogada entre as camadas.

## 🎲 Aleatoriedade e imparcialidade

O [gerador do dado](./src/core/dice/rng.ts) lê inteiros de 32 bits com `crypto.getRandomValues`. Como 2³² não é divisível por seis, aplicar o resto da divisão diretamente daria uma pequena vantagem a algumas faces. A amostragem por rejeição descarta a faixa excedente e tenta novamente. A expressão `nextInt(6) + 1` produz valores de 1 a 6. A mesma fonte sorteia a cor inicial.

O jogo escolhe o resultado **antes** de animar o dado. As simulações da IA usam outra fonte, `SeededRandomSource` (Mulberry32). No laboratório, o gerador dos lançamentos simulados também é separado daquele usado nas decisões.

A suíte testa os limites, a repetição de sequências com semente e a distribuição em 6.000 lançamentos. Essa amostra ajuda a detectar desvios, mas uma partida curta pode ter muitos resultados iguais.

## 🕹️ Fluxo da experiência

### Começar partida

Uma configuração gera identificador, dezesseis peões na base e posições de jogador. O início é sorteado e o estado é salvo localmente.

### Continuar partida

Ao carregar a aplicação, o estado salvo é recuperado. Entrar na página do jogo pode restaurá-lo automaticamente. Fases transitórias de animação são normalizadas. A recuperação usa o último estado persistido, não o quadro exato de uma animação interrompida.

### Pausar partida

A pausa interrompe turnos e animações controlados pela sessão, limpa timers e invalida respostas antigas. **Continuar jogo** ou `Escape` retoma a sessão.

### Sair da partida

**Sair** abre a confirmação com **Cancelar** e **Sair**. Confirmar cancela tarefas, registra abandono e retorna diretamente à preparação, sem modal de resultado final. Cancelar mantém a sessão.

### Vitória ou derrota

A primeira cor com quatro peões finalizados encerra a partida. A interface apresenta o resultado natural, eventuais conquistas e opções de próxima ação.

### Histórico

Há filtros por resultado, acesso a replay e detalhes expansíveis de estatísticas/conquistas. **Limpar histórico** exige confirmação e remove somente partidas e estatísticas derivadas, preservando preferências, conquistas e partida em andamento.

### Configurações

Fundo **Creme/Lavanda**, velocidade do jogo e ritmo dos adversários (**Normal/Rápida/Instantânea**), sons e movimento reduzido. A instalação PWA aparece quando aplicável. Não há seletor de idioma nem gerenciamento/backup de dados na interface atual.

## 💾 Histórico e armazenamento local

| Camada | Dados | Duração |
|--------|-------|---------|
| Memória/Zustand | Estado, seleção, animações e dados carregados | Enquanto a página executa. |
| IndexedDB (`tp_ludo_db`) | Partida ativa, histórico, conquistas e experimentos | Entre sessões, enquanto o navegador preservar os dados. |
| localStorage (`tp_ludo_preferences_v1`) | Preferências visuais, áudio e velocidades | Entre sessões, conforme as políticas do navegador. |

Sem IndexedDB, o repositório utiliza memória. Nesse caso, registros não sobrevivem ao fechamento/recarregamento. Falhas de armazenamento podem impedir a persistência. Registros históricos carregados são validados com Zod.

Cada **origem, navegador e perfil** tem seus dados. Compartilhar o endereço não compartilha o histórico. Não há sincronização entre dispositivos, contas autenticadas ou banco remoto. Pessoas no mesmo perfil e origem podem ver os mesmos registros. Modo anônimo pode ser temporário. Limpar os dados do site pode apagá-los. Subdiretórios do mesmo domínio não criam, por si só, isolamento de IndexedDB/localStorage.

O identificador `matchId` é único por partida. A lista em memória elimina duplicatas e o IndexedDB utiliza essa chave em `put`. Conquistas usam seu próprio identificador. Trocar o nome não cria conta nem apaga histórico.

A taxa de vitória é `vitórias / partidas concluídas × 100`, excluindo abandonos e tutoriais. O Laboratório tem registros separados. O replay reconstrói posições pelos eventos, sem sortear dados novamente. Existem funções internas de backup JSON/limpeza total, mas não são ferramentas disponíveis na interface atual.

---

## 🎨 Identidade visual

O visual é claro e lúdico, com cartões arredondados, sombras discretas, avatares expressivos e prioridade para o tabuleiro. A redução de informações busca conciliar diversão, clareza e facilidade de interação.

| Papel | Cor |
|-------|-----|
| Fundo Creme | `#FFF8ED` |
| Fundo Lavanda | `#F4EEFF` |
| Vermelho | `#FF6268` |
| Verde | `#43C98B` |
| Amarelo | `#FFC83D` |
| Azul | `#65A7FF` |
| Texto principal | `#2B231D` |

**Fredoka** atende aos títulos, **Nunito** ao texto e **JetBrains Mono** aos usos monoespaçados. As fontes vêm do Google Fonts, com alternativas locais. Os temas alteram principalmente o fundo e variáveis da interface. Não há modo escuro selecionável. Web Audio sintetiza os sons, sem MP3 externo.

## 🧠 Decisões de UX/UI

| Princípio | Aplicação concreta |
|-----------|--------------------|
| Carga cognitiva | Quatro destinos no menu e três dificuldades com nomes simples. |
| Hierarquia | Tabuleiro, jogador ativo, dado e movimentos disponíveis em destaque. |
| Minimalismo funcional | A preparação reúne nome, cor e dificuldade na mesma tela. |
| Progressive disclosure | Detalhes do histórico e regras completas expansíveis. |
| Prevenção de erros | Bloqueio de ações inválidas e confirmação de abandono/limpeza. |
| Feedback | Destaques, avisos, animações, sons opcionais e resultados. |
| Controle | Pausa, retomada, saída e ritmos configuráveis. |
| UX Writing | Nome opcional, identificação como “Você” e instruções em português. |
| Identificação por cor | Nomes, números e símbolos complementam a cor das peças. |
| Adaptação móvel | Grades flexíveis, menu compacto, controles por toque e áreas seguras da tela. |
| Design ético | Ausência de anúncios, compras, cadastro obrigatório e rankings remotos no código atual. |

## 📱 Responsividade

Em smartphones, a preparação empilha blocos e a navegação usa menu expansível. Em larguras intermediárias, os cartões ocupam colunas. Na arena larga, jogadores aparecem ao lado do tabuleiro. Em telas menores, são reorganizados abaixo. SVG e contêineres proporcionais preservam o formato do tabuleiro.

Estilos usam breakpoints Tailwind, `dvh`, limites de largura, quebra de linhas e `env(safe-area-inset-*)`. Modais têm altura máxima e rolagem interna. A intenção é atender smartphones, tablets, iPads, notebooks e monitores maiores. Isso não equivale a certificação em todos esses aparelhos.

A [auditoria responsiva](./docs/auditoria/README.md) registra as dimensões testadas, os problemas encontrados e as correções. Capturas históricas não são tratadas como prova de compatibilidade atual em dispositivos físicos.

## ♿ Acessibilidade

Existem regiões semânticas, labels, botões, estados desabilitados, indicação de seleção, avisos `aria-live`, nomes acessíveis e identificação dos peões por cor/número. Peões com movimento legal são focáveis. Há uma lista alternativa de botões de movimento.

O CSS define foco visível e `prefers-reduced-motion`. A preferência interna reduz animações/tempos, e o áudio pode ser desligado. Os modais usam `<dialog>` com título associado, foco contido e retorno ao controle de origem quando ele permanece disponível. `Escape` cancela confirmações e retoma a partida pausada.

**Limites conhecidos** — Os testes com teclado, toque emulado e axe cobrem fluxos selecionados. Ainda faltam testes manuais com leitores de tela e aparelhos físicos. Não se declara conformidade WCAG 2.2 AA.

## ⚡ Performance

Páginas secundárias carregam sob demanda. Cálculos derivados utilizam `useMemo` em pontos específicos. Animações possuem perfis de duração e redução de movimento.

Níveis 4/5 usam Web Worker quando disponível, com alternativas no cliente em caso de indisponibilidade/erro. O cliente solicita até 96 simulações/480 ms para o nível 4 e 240 iterações/750 ms para o nível 5. Os limites são conferidos durante o cálculo, não são garantias rígidas de latência. O Laboratório limita a 100 partidas e 3.000 etapas por simulação. Atingir esse limite pode resultar em simulação sem vencedor.

A sessão invalida resultados antigos e remove listeners/timers. Existe protocolo de cancelamento do Worker, mas um cálculo síncrono em andamento não processa imediatamente uma nova mensagem. Os orçamentos limitam trabalho. Não se promete interrupção instantânea da CPU.

A PWA guarda os recursos do build em cache e armazena as fontes à medida que são solicitadas. O build avisa sobre chunk principal acima de 500 kB. Não foram produzidas medições Lighthouse, FPS ou Core Web Vitals.

---

## 🛠️ Conceitos explorados

- **Lógica de jogos** — representação do tabuleiro, transições de fase, validação de ações e invariantes testados ao longo de partidas simuladas.
- **Decisão sob incerteza** — heurísticas, avaliação de risco, simulações de Monte Carlo e busca em árvore com vários jogadores.
- **Front-end e UX Engineering** — componentes React, SVG, controles por teclado e toque, estilos responsivos e preferências de movimento.
- **Persistência e entrega** — armazenamento por origem, reprodução de eventos, testes de integração, geração de um site estático e automação no GitHub Actions.

## 🧰 Ferramentas e tecnologias utilizadas

| Etapa | Tecnologia | Finalidade |
| --- | --- | --- |
| Interface | React 19, React DOM, Lucide React | Montar telas, ícones e controles. |
| Navegação | React Router 7 | Alternar entre rotas convencionais e rotas por fragmento no Pages. |
| Estado e validação | Zustand 5, Zod 4 | Coordenar a partida e validar dados persistidos. |
| Textos | i18next, react-i18next | Exibir os textos registrados em português do Brasil. |
| Renderização e áudio | SVG, CSS e Web Audio | Desenhar o tabuleiro, animar o dado e sintetizar os sons. |
| APIs do navegador | Web Crypto, Web Workers, IndexedDB, localStorage | Sortear valores, executar cálculos e guardar partidas e preferências. |
| Desenvolvimento | Node.js 24, npm, TypeScript 7 e pacotes de tipos | Instalar as dependências e verificar a tipagem estrita. |
| Build e estilos | Vite 8, plugin React, Tailwind CSS 4 e plugin Vite | Gerar o JavaScript e o CSS de produção. |
| PWA | vite-plugin-pwa e Workbox | Gerar o manifesto, o service worker e a lista de recursos em cache. |
| Testes | Vitest 5, Playwright Core e axe-core | Exercitar o motor, as integrações e a interface no navegador. |
| Entrega | Git, GitHub Actions e GitHub Pages | Versionar, verificar e publicar o site estático. |

O [package.json](./package.json) agrupa as bibliotecas da interface em `dependencies` junto com ferramentas como Vite e Vitest. Em `devDependencies` ficam TypeScript, os tipos e ferramentas auxiliares como esbuild e tsx. O [package-lock.json](./package-lock.json) fixa as versões instaladas pelo npm.

O manifesto também contém pacotes herdados do ambiente de desenvolvimento, como `@google/genai`, Express, dotenv e Motion. O jogo funciona sem servidor Express e sem chave do Gemini. Os adversários usam os algoritmos do próprio projeto.

## 📁 Estrutura principal do projeto

```text
tp-ludo/
├── .github/workflows/
│   ├── ci.yml
│   └── deploy.yml
├── docs/
│   ├── architecture/OVERVIEW.md
│   ├── screenshots/
│   └── VALIDACAO.md
├── public/
│   ├── assets/aistudio/
│   ├── icon.svg
│   ├── apple-touch-icon.png
│   ├── pwa-192x192.png
│   ├── pwa-512x512.png
│   └── pwa-maskable-512x512.png
├── scripts/verify-pages.mjs
├── src/
│   ├── ai/{algorithms,heuristics,personalities}/
│   ├── ai/workerClient.ts
│   ├── app/stores/
│   ├── components/{game,pwa}/
│   ├── components/BrandMark.tsx
│   ├── core/{board,dice,rules,state-machine}/
│   ├── design-system/tokens.ts
│   ├── features/{achievements,analytics,tutorial}/
│   ├── infrastructure/audio/
│   ├── layouts/AppLayout.tsx
│   ├── locales/{pt-BR,en,es}/
│   ├── locales/i18n.ts
│   ├── pages/
│   ├── storage/
│   ├── types/game.ts
│   ├── workers/ai.worker.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── tests/{unit,integration}/
├── tests/{responsive,touch}.mjs
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── LICENSE
├── README.md
├── bun.lock
├── index.html
├── metadata.json
├── package.json
├── package-lock.json
├── tsconfig.json
└── vite.config.ts
```

### Responsabilidade dos principais arquivos

| Arquivo ou diretório | Responsabilidade |
|----------------------|------------------|
| `src/core/` | Regras, coordenadas, RNG e tabela de fases. |
| `src/ai/` e `src/workers/` | Decisões dos bots e simulações. |
| `src/app/stores/` | Sessão e dados carregados. |
| `src/storage/` | IndexedDB, preferências e esquemas. |
| `src/features/` | Estatísticas, conquistas e tutorial. |
| `src/components/` e `src/pages/` | Elementos visuais e telas. |
| `src/App.tsx` | Rotas e escolha do router. |
| `tokens.ts` e `src/index.css` | Cores, dificuldades, tempos e estilos. |
| `vite.config.ts` | Base, plugins, PWA e desenvolvimento. |
| `scripts/verify-pages.mjs` | Validação dos caminhos do artefato de Pages. |
| `.github/workflows/` | CI e publicação. |

As traduções `en`/`es` permanecem, mas não estão registradas na interface. Metadados de AI Studio também foram preservados. O lockfile de referência do CI e dos comandos abaixo é `package-lock.json`. O `bun.lock` permanece compatível com o ambiente anterior.

---

## 💻 Como executar localmente

Use **Node.js 24** e o npm que acompanha a instalação. As verificações locais usaram Node.js 24.22.3 e npm 11.19.1. Os workflows usam a linha 24. O projeto não exige uma versão específica do npm, um arquivo `.env` ou uma chave de IA.

### Obter o código

Se já possui os arquivos, abra o terminal na pasta que contém `package.json` e siga para a instalação. Depois do primeiro envio do código ao GitHub, quem for clonar o repositório poderá usar estes comandos.

```bash
git clone https://github.com/thiago-pereira79/tp-ludo.git
cd tp-ludo
```

### Instalar e iniciar

```bash
npm ci
npm run dev
```

Abra [localhost:3000](http://localhost:3000/) ou a porta indicada no terminal. Por padrão, o servidor de desenvolvimento aceita conexões da rede local. Para restringir o acesso à própria máquina, use `npm run dev -- --host 127.0.0.1`.

### Conferir a versão de produção

O build convencional usa a raiz do domínio. No preview, abra [localhost:4173](http://localhost:4173/).

```bash
npm run build
npm run preview
```

Encerre o servidor com `Ctrl+C` antes de gerar a versão de Pages. **Os dois builds escrevem em `dist/`**. O comando de preview precisa corresponder ao último build executado.

```bash
npm run build:pages
npm run verify:pages
npm run preview:pages
```

Abra [localhost:4173/tp-ludo/](http://localhost:4173/tp-ludo/), entre no histórico e recarregue. Se o Vite escolher outra porta, ajuste apenas a porta do endereço.

## 🔍 Comandos disponíveis

| Comando | Finalidade |
|---------|------------|
| `npm ci` | Recriar `node_modules` com as versões do lockfile npm. |
| `npm run dev` | Vite em desenvolvimento, base `/`, porta inicial 3000. |
| `npm run build` | Gerar `dist/` com base `/`. |
| `npm run build:pages` | Gerar `dist/` no modo `github-pages`, base `/tp-ludo/`. |
| `npm run preview` | Servir build convencional localmente. |
| `npm run preview:pages` | Servir build de Pages com a mesma base. |
| `npm run verify:pages` | Conferir HTML, manifesto, dimensões dos ícones PNG, cópia dos arquivos públicos, Worker e precache. |
| `npm run lint` | Verificar tipos com `tsc --noEmit`. |
| `npm run test` | Executar Vitest uma vez. |
| `npm run clean` | Remover `dist/` e `server.js`. É destrutivo e dispensável para publicar. |

O TypeScript é verificado por `lint`. Para os testes de navegador, utilize os binários de Chromium e WebKit correspondentes à versão de Playwright Core do lockfile. Com o build de Pages gerado, execute `npm run preview:pages -- --host 127.0.0.1 --port 5371 --strictPort`. Em outro terminal, na raiz do projeto, rode `node tests/responsive.mjs chromium`, `node tests/responsive.mjs webkit` e `node tests/touch.mjs`. Cada execução cria uma sessão de navegador isolada.

## 🌐 Publicação

O destino é o repositório [thiago-pereira79/tp-ludo](https://github.com/thiago-pereira79/tp-ludo). O endereço previsto é `https://thiago-pereira79.github.io/tp-ludo/`. Confirme o endereço exibido pelo ambiente `github-pages` após a publicação.

### Por que o endereço usa `#`

O modo `github-pages` ativa a base `/tp-ludo/` no [Vite](./vite.config.ts) e o `HashRouter` em [App.tsx](./src/App.tsx). Ao recarregar `/tp-ludo/#/history`, o navegador solicita ao servidor apenas `/tp-ludo/`. O React Router lê o trecho depois de `#` e abre o histórico. Assim, cada tela pode ser recarregada sem configurar redirecionamentos no servidor.

O desenvolvimento e o build convencional preservam a base `/` e o `BrowserRouter`. Uma hospedagem convencional deve servir `index.html` ao abrir uma rota interna diretamente. O Vite resolve os imports dinâmicos e o Worker. Os ícones, o manifesto, a página inicial e o escopo do service worker acompanham a base de cada build.

### Configurar o GitHub

1. Use o repositório **tp-ludo** na conta **thiago-pereira79**. Em uma instalação independente, crie o repositório antes de enviar os arquivos.
2. Envie o conteúdo da raiz do projeto para a branch `main`. Inclua `.github/workflows/`, `.gitignore`, `package-lock.json`, as configurações, o código, os recursos públicos, os scripts, os testes e a documentação. Confira se `package.json` ficou na raiz.
3. Em **Settings → Pages → Build and deployment → Source**, selecione **GitHub Actions**.
4. Em **Actions → Publicar TP LUDO no GitHub Pages**, acompanhe a execução disparada pelo push. Se o primeiro envio ocorreu antes de ativar o Pages, selecione **Run workflow** na branch `main`.
5. Aguarde a aprovação dos jobs `build` e `deploy`. Abra a URL informada pelo GitHub e teste o início de uma partida, a recarga de `#/history` e os ícones.

O [workflow de publicação](./.github/workflows/deploy.yml) usa Node.js 24 com cache do npm. Instala com `npm ci`, verifica tipos e testes e gera o build de Pages. A verificação do artefato precisa passar antes do envio de **somente `dist/`**. O job de build tem acesso de leitura ao conteúdo e ao Pages. O job de deploy usa `pages: write` e `id-token: write`, com publicações serializadas pelo grupo de concorrência. O processo dispensa tokens pessoais.

O [workflow de integração contínua](./.github/workflows/ci.yml) verifica os dois modos de build em pushes e pull requests para `main`. Se o repositório mudar de nome, revise a base no Vite, o caminho esperado em [verify-pages.mjs](./scripts/verify-pages.mjs) e os endereços desta documentação.

### Atualizações futuras

Com o repositório local conectado à origem correta, revise os arquivos incluídos antes de confirmar e enviar as alterações.

```bash
git status --short
git add .
git diff --cached --stat
git commit -m "descreva a atualização"
git push
```

Com Pages habilitado, pushes na `main` acionam verificações, build e publicação. Falhas de instalação, typecheck, testes ou build impedem o deploy.

Consulte os [workflows oficiais de Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) e [deploy estático com Vite](https://vite.dev/guide/static-deploy.html#github-pages).

## 🔒 Segurança e privacidade

O código não implementa autenticação, cadastro, banco remoto, multiplayer remoto, ranking global ou envio de estatísticas. Nome opcional e eventos ficam localmente. Não foi encontrada chamada de IA externa no fluxo de execução.

O navegador baixa o jogo da hospedagem e solicita fontes ao Google Fonts, transmitindo dados normais de conexão a esses serviços. O cache depende de carregamento prévio e suporte do navegador.

Não coloque chaves/tokens no código cliente ou em variáveis expostas pelo Vite. `.gitignore` exclui ambientes locais, logs, dependências e artefatos, mantendo `.env.example`. O exemplo contém valores fictícios herdados. O jogo funciona sem essas variáveis. Código e dados client-side podem ser inspecionados/modificados por quem controla o navegador. Não se promete inviolabilidade.

## ✅ Verificações do projeto

### Verificações automáticas

| Verificação | Resultado local |
| --- | --- |
| Instalação | `npm ci` concluiu com o lockfile do projeto. |
| Tipagem | `npm run lint` passou. Esse script executa o TypeScript. |
| Unidade | 21 testes em seis arquivos sobre regras, geometria, dado, IA, tutorial e preferências. |
| Integração | 16 testes em cinco arquivos sobre armazenamento, privacidade, estatísticas, nome, saída e configurações. |
| Produção | Passaram os builds convencional e de Pages e a verificação do segundo artefato. |
| Entrega | Os workflows estão configurados. A execução remota e a publicação dependem do GitHub. |

A configuração atual não inclui ESLint. Os testes de navegador são executados separadamente do Vitest. O [relatório de validação](./docs/VALIDACAO.md) registra comandos, ambiente, alertas e limites da verificação.

### Verificações funcionais

No preview de Pages, o jogo iniciou uma partida com os três adversários e recuperou uma partida pausada após a recarga. A confirmação de saída levou à preparação. O histórico apresentou o abandono e permitiu rever os lances.

Os testes do motor verificam capturas, casas seguras, a terceira rolagem consecutiva de seis e a vitória com chegada exata. A verificação no navegador cobre também menu, rotas, preferências e simulações de IA.

---

## 📸 Screenshots

O [tabuleiro em tela larga](./docs/screenshots/tabuleiro.png) aparece na abertura deste README. As imagens abaixo mostram a interface em telas estreitas.

| Preparação | Partida no celular | Configurações |
| --- | --- | --- |
| ![Nome, cor, dificuldade e adversários](./docs/screenshots/inicio.png) | ![Tabuleiro e jogadores em tela estreita](./docs/screenshots/celular.png) | ![Cores, som, velocidades e movimento reduzido](./docs/screenshots/configuracoes.png) |

As capturas vêm do histórico de desenvolvimento do jogo. As dimensões verificadas no navegador estão no [relatório de validação](./docs/VALIDACAO.md).

## 🧩 Possíveis evoluções futuras

- Ampliar cenários de interação/retomada e testes em navegadores distintos.
- Auditar contraste, leitores de tela, foco do SVG e modais.
- Tornar o cancelamento do Laboratório cooperativo.
- Comparar qualidade/custo dos algoritmos com experimentos reproduzíveis.
- Reduzir o chunk principal e revisar dependências herdadas.
- Refinar estatísticas locais, animações, sons e opções visuais.
- Verificar mais dispositivos reais e aprimorar áreas de toque.

São possibilidades, não recursos entregues. A proposta continua casual e single-player, sem exigir contas, servidores de partidas ou monetização.

## ⚖️ Observação sobre o projeto

Projeto autoral inspirado no clássico Ludo, reinterpretado em uma aplicação própria para estudo, prática, portfólio e demonstração de engenharia de software, front-end, IA algorítmica, lógica de jogos, UX Engineering, UI Design, Design System, responsividade, acessibilidade, armazenamento local e publicação contínua.

Não é apresentado como produto oficial ou afiliado a marcas comerciais de Ludo. Bibliotecas, fontes e materiais de terceiros mantêm seus termos. As imagens herdadas em `public/assets/aistudio/` não têm inventário individual de procedência/licença no projeto. A licença autoral não certifica esses materiais.

## 📄 Licença

Este projeto está sob a licença **MIT**.

Sinta-se livre para estudar, utilizar, adaptar e evoluir o código de acordo com os termos da licença.

Consulte o arquivo [LICENSE](./LICENSE) para mais informações.

O copyright autoral é **Copyright (c) 2026 Thiago Pereira**. Licenças de dependências, fontes e materiais de terceiros continuam aplicáveis.

## 👨‍💻 Autor

**Thiago Pereira**

Desenvolvimento de software, UX Engineering, UI Design e inteligência artificial.

GitHub: [thiago-pereira79](https://github.com/thiago-pereira79)

---

💻 Desenvolvido por **Thiago Pereira**

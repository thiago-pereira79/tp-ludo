# Auditoria responsiva e funcional do TP LUDO

**Data:** 13 de dezembro de 2026. **Pasta:** projeto original ~/Desktop/jogo-ludo. Não há repositório Git inicializado neste diretório.

## Parecer

**APROVADO COM RESSALVAS** nos navegadores e cenários testados. Foram corrigidos overflow de texto, proporção do tabuleiro no WebKit, foco dos diálogos, contraste e atalhos de teclado. Build, testes existentes e 1.287 combinações de viewport/estado em cada motor passaram sem overflow, colisões de controles ou erros do navegador. Axe não detectou violações nos 13 estados testados em Chromium.

Isto não atesta todos os navegadores, dispositivos ou leitores de tela, nem conformidade completa com WCAG 2.2 AA. Firefox não iniciou. Aparelhos móveis não foram testados fisicamente. Dimensões de dobráveis simulam o viewport, não dobradiças nem sensores.

## Cobertura

Analisei as dez rotas e os estados de preparação, partida, pausa, saída, limpeza, replay, tutorial, configurações, histórico, conquistas, estatísticas e laboratório de IA. A auditoria incluiu o tabuleiro SVG, menu, dado, Worker, modais, armazenamento local e controles por mouse, teclado e toque simulado.

O [teste de matriz](../../tests/responsive.mjs) visita 98 dimensões em cada um de 13 estados, além de uma fonte aumentada a 200%. Inclui as 64 dimensões solicitadas, 24 amostras a ±1 px dos breakpoints 280, 320, 360, 380, 400, 640, 768 e 1024, orientações invertidas, janelas baixas e tamanhos intermediários.

Motores executados no macOS 27.2.1: Chromium Playwright 158.0.8127.18, Google Chrome 158.0.8127.108 e WebKit Playwright 27.2. Perfis móveis simularam DPR 3 e 2 em Chromium e WebKit. Não são aparelhos móveis reais.

Cada cenário listado foi examinado em cada estado, nos três motores.

| Categoria | Viewports em pixels CSS | Resultado |
|---|---|---|
| Compactas, smartphones e formatos dobráveis simulados | 240×320, 280×360, 280×653, 320×568, 344×882, 360×640, 360×800, 360×880, 375×667, 375×812, 390×844, 393×852, 412×915, 412×1000, 414×896, 430×932, 440×956, 480×960, 540×720, 600×720, 640×480, 673×841, 720×800, 820×620, 768×720, 1024×768, 1200×900 | APROVADO |
| Tablets em retrato | 600×960, 744×1133, 768×1024, 810×1080, 820×1180, 834×1194, 1024×1366, 1032×1376 | APROVADO |
| Tablets em paisagem | 960×600, 1024×768, 1080×810, 1112×834, 1133×744, 1180×820, 1194×834, 1366×1024 | APROVADO |
| Notebooks e desktops | 1024×600, 1280×720, 1366×768, 1440×900, 1536×864, 1600×900, 1728×1117, 1920×1200, 1280×1024, 1920×1080, 2560×1440 | APROVADO |
| Ultrawide, super ultrawide e 4K–8K | 2560×1080, 3440×1440, 3840×1600, 5120×1440, 7680×2160, 3840×2160, 5120×2880, 6016×3384, 7680×4320 | APROVADO |
| Breakpoints | Larguras ±1 px em 280, 320, 360, 380, 400, 640, 768 e 1024, altura 417 | APROVADO |
| Alturas baixas e formatos intermediários | 568×320, 844×390, 320×240, 973×311, 730×356, 507×691, 1280×800, 1024×640, 853×533, 640×400, 320×200 | APROVADO |
| Fonte aumentada | 390×844 a 200%, oito rotas | APROVADO |
| Redimensionamento contínuo | 41 larguras de 280 a 1080 px com nome preservado | APROVADO em Chromium e WebKit |
| Partida redimensionada | Seis tamanhos, incluindo 844×390 e 320×568 | APROVADO em Chromium e WebKit |

## Problemas e correções

| ID | Prioridade inicial | Problema observado | Correção | Resultado |
|---|---|---|---|---|
| RWD-01 | P2 | Em 240×320, nomes longos alargavam painel e histórico. | Flex e quebra de palavras ajustados, pontuação mantida em uma linha, fonte auxiliar escalável. | Corrigido. |
| RWD-02 | P2 | O SVG do tabuleiro ficava 306×330 no WebKit devido a altura de 100%. | Arena e replay usam proporção quadrada intrínseca e altura automática. | Corrigido em WebKit e Chromium. |
| A11Y-01 | P2 | Modais permitiam foco alcançar o conteúdo ao fundo. Espaço acionava rolagem enquanto outro controle estava focado. | Diálogos nativos com foco contido, título associado e Escape. Atalho respeita o controle focado. | Corrigido, testado por teclado. |
| A11Y-02 | P2 | Texto branco em superfícies saturadas e controles sem estado selecionado anunciavam contraste insuficiente. | Token escuro de texto sobre peões e botões coloridos; aria-pressed em escolhas. | Corrigido. Axe: zero achados em 13 estados. |
| A11Y-03 | P2 | Menu móvel podia persistir após expandir o viewport; avisos offline interceptavam ponteiro. | Menu fecha em mudança de breakpoint, perda de foco ou Escape; aviso não bloqueia toque. | Corrigido em Chromium e WebKit. |

Achados iniciais: P0 0, P1 0, P2 5, P3 0. Pendências críticas no escopo corrigido: 0. Os limites de cobertura estão abaixo.

## Arquivos alterados

| Arquivos | Alteração e verificação |
|---|---|
| src/index.css, src/components/Modal.tsx | Fluxo e foco nativo dos diálogos, safe areas, texto quebrável e foco visível. Builds, teclado e axe. |
| src/pages/PlayPage.tsx, ReplayPage.tsx, HistoryPage.tsx | Overflow, tabuleiro, modais, seletor de filtros e texto acessível. Playwright, axe, replay e partida. |
| src/pages/HowToPlayPage.tsx, SettingsPage.tsx, StatisticsPage.tsx, AchievementsPage.tsx, AILabPage.tsx | Estado acessível das escolhas, contraste e fonte ampliada. Matriz e axe. |
| src/components/pwa/PWAControls.tsx, src/components/game/LudoBoardSVG.tsx, src/design-system/tokens.ts | Modal de instalação, semântica dos peões e contraste. Lint, builds, fluxo de jogo. |
| src/layouts/AppLayout.tsx | Fechamento e foco do menu na mudança do viewport. Toque nos dois motores. |
| tests/responsive.mjs, tests/touch.mjs | Matriz automatizada e fluxos de toque/teclado. Chromium, Chrome e WebKit. |
| package.json, package-lock.json | Playwright Core 1.65.0 e axe-core 4.14.1 fixados como ferramentas de desenvolvimento. |
| README.md, docs/VALIDACAO.md | Instruções e limites da auditoria documentados. |

## Comandos e resultados

| Comando | Resultado |
|---|---|
| npm ci | Instalação limpa anterior. |
| npm install --save-dev --save-exact playwright-core@1.65.0 axe-core@4.14.1 --ignore-scripts --no-fund | Duas ferramentas de desenvolvimento. Quatro alertas moderados conhecidos. |
| npm ci --dry-run --ignore-scripts; npm ls --depth=0 | Concluídos. |
| npm run dev -- --host 127.0.0.1 --strictPort | Servidor de desenvolvimento respondeu em localhost. |
| npm run lint | TypeScript passou. Não há ESLint independente. |
| npm run test | 37/37 testes passaram em 11 arquivos. |
| npm run build | Passou. Bundle principal 523,02 kB minificado, 160,40 kB gzip. |
| npm run build:pages | Passou em /tp-ludo/. Bundle 523,30 kB, 160,50 kB gzip. |
| npm run verify:pages | Passou, 10 arquivos públicos e 27 URLs em cache. |
| npm run preview -- --host 127.0.0.1 --port 5370 --strictPort | Os 29 arquivos servidos corresponderam ao build byte a byte. |
| npm run preview:pages -- --host 127.0.0.1 --port 5371 --strictPort | Os 29 arquivos servidos corresponderam ao build byte a byte. |
| node tests/responsive.mjs chromium, chrome e webkit | Cada motor passou 1.287 combinações de dimensão e estado, sem overflow, sobreposição ou erro. Axe zero em 13 estados Chromium. |
| node tests/touch.mjs report | Menu, orientação, preferências, pausa, dado, peça, saída, filtros, replay e tutorial passaram em Chromium e WebKit, com toque emulado. |
| npm audit | Quatro vulnerabilidades moderadas na cadeia de build PWA. Atualização forçada sugerida é incompatível e não foi aplicada. |

## Funcionalidade, acessibilidade e performance

Duas partidas foram jogadas por automação. Uma terminou com vitória de bot, a outra com vitória humana. A segunda registrou 309 turnos, 338 jogadas e persistiu em histórico e estatísticas. A captura está em partida.png e os dados em partida.json. Os fluxos de interação tiveram zero erros de JavaScript, console ou carregamento.

Axe verificou 13 estados Chromium após as correções, sem violações WCAG 2.0/2.1/2.2 A/AA. Esse resultado não certifica conformidade completa. Não foi usado leitor de tela.

Medições laboratoriais de carregamento local: Chromium FCP/LCP 292 ms, CLS 0,00025; WebKit 532 ms, CLS 0; Chrome 1488 ms, CLS 0,00031. Variam com cache, máquina e fonts externas. Em uma amostra com CPU 4× e rede limitada a 200 kbit/s, LCP foi 1344 ms, CLS 0,00025 e houve uma long task com 26 ms acima de 50 ms. A partida ficou entre 58 e 60 FPS, em amostras locais. Não medi memória ou INP real.

## Evidências e limitações

Capturas iniciais e finais estão nos diretórios docs/auditoria/referencia-*, antes-*, prova-* e validado-*. Os arquivos resultados.json guardam os estados, motores, dimensões, resultados da matriz, axe e medições. toque.json registra os fluxos de toque.

Firefox Playwright Nightly não iniciou porque não conseguiu criar o perfil temporário. Firefox fica NÃO TESTADO. O Safari instalado não foi aberto diretamente. WebKit Playwright é uma engine testada, sem equivalência declarada com Safari físico. Windows, Linux, ChromeOS, iOS, iPadOS, Android, Samsung Internet e aparelhos reais não foram testados.

Dobráveis, postura, dobradiça, viewport segments e transição entre telas foram simulados apenas por proporção e redimensionamento. Leitor de tela, zoom nativo a 125–400%, teclado virtual e orientação do sistema seguem não testados. A configuração do bundle ainda gera aviso do Vite para chunk acima de 500 kB.

Screenshots históricos não representam aparelhos físicos. fonte-ampliada.png registra a preparação a 200%; validado-chromium e validado-webkit contêm capturas atuais. Os logs completos ficam nos respectivos resultados.json.

**Classificação final: APROVADO COM RESSALVAS** para o escopo de navegador e dimensões executado.

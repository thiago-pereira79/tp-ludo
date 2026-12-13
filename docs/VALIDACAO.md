# TP LUDO · Validação local

## Auditoria responsiva — 13 de dezembro de 2026

A [auditoria de responsividade](./auditoria/README.md) analisa as dez rotas, registra correções, cobertura dos navegadores e limites dos testes. Playwright percorreu 98 viewports mais aumento de fonte em 13 telas/estados, em Chromium, Chrome e WebKit. A análise Axe passou nos 13 estados Chromium. Os fluxos de toque simulado passaram em Chromium e WebKit.

O build, os 37 testes e o TypeScript passaram depois das correções. Continua existindo um aviso do Vite para o bundle principal acima de 500 kB e quatro alertas moderados na cadeia de dependências da PWA. Firefox e aparelhos móveis físicos não puderam ser testados. Consulte a auditoria para as medições e ressalvas.

O jogo foi verificado no macOS com Node.js 24.22.3 e npm 11.19.1. O endereço de publicação previsto é `https://thiago-pereira79.github.io/tp-ludo/`. A validação cobre o artefato local. A execução no GitHub depende do envio dos arquivos e da ativação de Pages.

A [auditoria de responsividade](./auditoria/README.md) documenta a etapa posterior, com testes de navegador e novos builds. Os resultados a seguir registram o estado anterior a essa etapa.

## Revalidação de 13 de dezembro de 2026

Na instalação limpa, o npm instalou 501 pacotes e auditou 508. O servidor de desenvolvimento respondeu com a página inicial e o módulo `src/main.tsx`. Nos dois modos de produção, os hashes SHA-256 dos 29 arquivos de cada build coincidiram com os do respectivo build de referência anterior à revisão da documentação.

No preview em `/tp-ludo/`, abri **Como jogar**, **Histórico** e **Configurações**, recarreguei as configurações e usei voltar e avançar. Iniciei uma partida com nome, rolei o dado, pausei e recarreguei. A pausa e o nome foram preservados. Retomei e confirmei a saída. O histórico exibiu a partida como abandonada. Abri o replay e recarreguei a rota. O primeiro lance permaneceu disponível. O console não registrou erros nem avisos durante esse percurso.

A leitura local dos dois arquivos YAML passou. A URL pública respondeu com HTTP 404 na consulta. A validação local não inclui execução do workflow no GitHub.

## Como repetir os testes

Na raiz do projeto, execute os comandos na ordem abaixo. Cada build substitui o conteúdo gerado em `dist/`. Encerre o primeiro preview antes do segundo build.

```sh
npm ci
npm ls --depth=0
npm audit --audit-level=high
npm run lint
npm run test
npm run build
npm run preview -- --host 127.0.0.1
```

```sh
npm run build:pages
npm run verify:pages
npm run preview:pages -- --host 127.0.0.1
```

| Etapa | Evidência local |
|---|---|
| Dependências | Instalação limpa com o lockfile npm. O npm sinalizou scripts de instalação de três pacotes. A resolução das dependências diretas passou. |
| TypeScript | `lint` executou `tsc --noEmit` sem erros. O projeto não configura ESLint. |
| Vitest | Passaram 21 testes unitários e 16 de integração em 11 arquivos. Nenhuma falha. |
| Vite | Ambos os builds passaram. O JavaScript principal minificado do Pages ocupou 522.994 bytes, acima do aviso de 500 kB. |
| Preview | 29 arquivos servidos em cada modo, conferidos byte a byte com o respectivo `dist/`. Os 10 arquivos de `public/` também foram comparados com o build. |
| PWA e IA | No modo Pages, foram verificadas 27 URLs distintas do precache, incluindo o Worker de IA. Os caminhos do HTML, o manifesto, o registro de `sw.js` e os ícones respeitaram a base. |

## Fluxos observados em 12 de dezembro de 2026 no preview de Pages

- Na preparação, preenchi o nome opcional e comecei a partida. Os três adversários fizeram jogadas. Pausei, recarreguei e retomei o jogo com o nome preservado.
- Rolei o dado e cancelei a saída uma vez. Ao confirmar **Sair**, a aplicação voltou à preparação. Recarreguei `#/history`, abri **Rever** e avancei um lance do replay salvo.
- Abri **Como jogar**, **Configurações** e **Histórico** pelo menu. No menu compacto, usei **Jogar**, voltei e avancei no navegador. O endereço `#/play` redirecionou para `#/`.
- Acessei diretamente `#/statistics`, `#/achievements`, `#/about` e `#/ai-lab`. Uma simulação no laboratório com código 202604 retornou o resultado de uma partida com 338 lançamentos.
- Medi a largura da preparação e do tabuleiro em 320 × 568, 390 × 844, 844 × 390, 768 × 1024 e 1366 × 768. A largura do documento não ultrapassou a janela nessas amostras. Também conferi o menu e as configurações em 280 px. O console não registrou erros nos fluxos verificados.

## Limites da verificação

As interações foram verificadas em navegador local com dimensões simuladas. Naquela etapa ainda não havia suíte E2E do Ludo. Não houve medição de cobertura, avaliação integral com leitores de tela, teste em aparelhos físicos ou publicação remota.

O comando `npm audit` apontou quatro alertas moderados na cadeia de build da PWA. A correção forçada sugerida pelo npm rebaixaria a versão principal de `vite-plugin-pwa` e não foi aplicada. Reavalie os alertas ao atualizar a cadeia de build.

Para publicar, siga a seção [Publicação do README](../README.md#-publicação). Depois da primeira execução, confirme no endereço público o carregamento inicial, a recarga de `#/history` e o funcionamento dos ícones e do cache.

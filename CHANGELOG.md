# Changelog

## 1.0.0 — 2026-12-09
- Implemented complete pure-TypeScript Ludo rules engine (`v1.0.0`) with 15×15 coordinate mapping, 52-cell clockwise circuit, 8 safe cells, private home stretches, exact finish, captures, extra turns, and triple-6 forfeiture.
- Implemented Web Crypto API rejection-sampled dice RNG and deterministic `SeededRandomSource` for tests and simulations.
- Implemented 5 AI difficulty levels (Random, Rule-Based, Weighted Heuristics, Monte Carlo Simulation, Stochastic Multi-Agent MCTS) and 3 personalities (Atlas, Nexus, Orion) with Web Worker offloading and real explainability.
- Built precision SVG 15×15 board, CSS 3D dice cube, Web Audio API sound synthesizer, keyboard move controls, and responsive Arena UI.
- Implemented scrollytelling landing page, interactive guided tutorial, AI Lab benchmark runner, Analytics dashboard, Match History, deterministic Replay viewer, Achievements, Settings with JSON backup/restore, and About page.
- Added full `pt-BR`, `en`, and `es` internationalization, Light/Dark/System themes, and offline-capable PWA configuration.

import React, {useRef, useState} from 'react';
import {FlaskConical, Play, Square} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {useAppStore} from '../app/stores/useAppStore';
import {LabSimulationHandle, runLabSimulationInWorker} from '../ai/workerClient';
import {BotAvatar} from '../components/BrandMark';
import {analyzeDiceDistribution} from '../core/dice/rng';
import {PLAYER_COLOR_TOKENS} from '../design-system/tokens';
import {resolveBotDisplayName} from '../features/tutorial/tutorialStates';
import {
  AIDifficulty,
  AIPersonalityId,
  LabBotSlotConfig,
  LabExperimentResult,
  PLAYER_COLORS_CLOCKWISE,
  PlayerColor,
} from '../types/game';

const DEFAULT_SLOTS: Record<PlayerColor, LabBotSlotConfig> = {
  red: {color: 'red', personality: 'atlas', difficulty: 3},
  green: {color: 'green', personality: 'nexus', difficulty: 3},
  yellow: {color: 'yellow', personality: 'orion', difficulty: 2},
  blue: {color: 'blue', personality: 'orion', difficulty: 1},
};

export const AILabPage: React.FC = () => {
  const {t} = useTranslation();
  const labExperiments = useAppStore((s) => s.labExperiments);
  const saveLabExperiment = useAppStore((s) => s.saveLabExperiment);

  const [slots, setSlots] = useState<Record<PlayerColor, LabBotSlotConfig>>(DEFAULT_SLOTS);
  const [matchesCount, setMatchesCount] = useState(12);
  const [seed, setSeed] = useState(202604);
  const [simBudget, setSimBudget] = useState(24);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{completed: number; total: number}>({
    completed: 0,
    total: 0,
  });
  const [latestResult, setLatestResult] = useState<LabExperimentResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const handleRef = useRef<LabSimulationHandle | null>(null);

  const updateSlot = (
    color: PlayerColor,
    patch: Partial<Pick<LabBotSlotConfig, 'personality' | 'difficulty'>>,
  ) => {
    setSlots((prev) => ({
      ...prev,
      [color]: {...prev[color], ...patch},
    }));
  };

  const handleRun = async () => {
    if (running) return;
    setErrorMsg(null);
    setRunning(true);
    setProgress({completed: 0, total: matchesCount});

    const handle = runLabSimulationInWorker(
      {
        experimentId: `lab-${Date.now()}`,
        seed: Number(seed) || 1,
        matchesCount: Math.min(100, Math.max(1, Number(matchesCount) || 10)),
        slots,
        simulationBudget: Math.min(80, Math.max(8, Number(simBudget) || 24)),
      },
      (completed, total) => {
        setProgress({completed, total});
      },
    );

    handleRef.current = handle;
    try {
      const res = await handle.promise;
      setLatestResult(res);
      await saveLabExperiment(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Simulation failed');
    } finally {
      setRunning(false);
      handleRef.current = null;
    }
  };

  const handleCancel = () => {
    handleRef.current?.cancel();
  };

  const activeResult = latestResult ?? labExperiments[0] ?? null;
  const diceAnalysis = activeResult
    ? analyzeDiceDistribution(activeResult.diceDistribution)
    : null;

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="max-w-3xl space-y-1.5">
        <h1 className="type-h1 font-bold text-[#2B231D]">{t('aiLab.title')}</h1>
        <p className="text-sm text-[#5C4E43]">{t('aiLab.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-3xl border-2 border-[#EADBC8] bg-white p-4 sm:p-6 space-y-5 shadow-xs">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-[#65A7FF]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#2B231D]">{t('aiLab.configTitle')}</h2>
          </div>

          <div className="space-y-3">
            {PLAYER_COLORS_CLOCKWISE.map((color) => {
              const slot = slots[color];
              const token = PLAYER_COLOR_TOKENS[color];
              return (
                <div
                  key={color}
                  className="rounded-2xl border border-[#EADBC8] bg-[#FFFDF8] p-3 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <BotAvatar
                      personality={slot.personality}
                      accentHex={token.hex}
                      className="w-8 h-8"
                    />
                    <span className="text-xs font-bold text-[#2B231D]">{t(`colors.${color}`)}</span>
                  </div>

                  <div className="grid grid-cols-1 min-[320px]:grid-cols-2 gap-2">
                    <select
                      aria-label={`${color} personality`}
                      value={slot.personality}
                      disabled={running}
                      onChange={(e) =>
                        updateSlot(color, {personality: e.target.value as AIPersonalityId})
                      }
                      className="min-w-0 w-full rounded-xl border border-[#EADBC8] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#2B231D]"
                    >
                      <option value="atlas">Pedro</option>
                      <option value="nexus">Júlia</option>
                      <option value="orion">Lucas</option>
                    </select>

                    <select
                      aria-label={`${color} difficulty`}
                      value={slot.difficulty}
                      disabled={running}
                      onChange={(e) =>
                        updateSlot(color, {
                          difficulty: Number(e.target.value) as AIDifficulty,
                        })
                      }
                      className="min-w-0 w-full rounded-xl border border-[#EADBC8] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#2B231D]"
                    >
                      <option value={1}>L1 · Simple</option>
                      <option value={2}>L2 · Easy</option>
                      <option value={3}>L3 · Medium</option>
                      <option value={4}>L4 · Advanced</option>
                      <option value={5}>L5 · Hard</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div>
              <label htmlFor="lab-matches" className="block text-[0.6875rem] font-bold text-[#7C6C5F] mb-1">
                {t('aiLab.matchesCount')}
              </label>
              <input
                id="lab-matches"
                type="number"
                min={1}
                max={100}
                value={matchesCount}
                disabled={running}
                onChange={(e) => setMatchesCount(Number(e.target.value))}
                className="w-full rounded-xl border border-[#EADBC8] bg-[#FFF8ED] px-3 py-2 text-xs font-mono tabular-nums text-[#2B231D]"
              />
            </div>

            <div>
              <label htmlFor="lab-seed" className="block text-[0.6875rem] font-bold text-[#7C6C5F] mb-1">
                {t('aiLab.seedLabel')}
              </label>
              <input
                id="lab-seed"
                type="number"
                value={seed}
                disabled={running}
                onChange={(e) => setSeed(Number(e.target.value))}
                className="w-full rounded-xl border border-[#EADBC8] bg-[#FFF8ED] px-3 py-2 text-xs font-mono tabular-nums text-[#2B231D]"
              />
            </div>

            <div>
              <label htmlFor="lab-budget" className="block text-[0.6875rem] font-bold text-[#7C6C5F] mb-1">
                {t('aiLab.budgetLabel')}
              </label>
              <input
                id="lab-budget"
                type="number"
                min={8}
                max={80}
                value={simBudget}
                disabled={running}
                onChange={(e) => setSimBudget(Number(e.target.value))}
                className="w-full rounded-xl border border-[#EADBC8] bg-[#FFF8ED] px-3 py-2 text-xs font-mono tabular-nums text-[#2B231D]"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-[#DF4349]" role="alert">
              {errorMsg}
            </p>
          )}

          {running ? (
            <div className="space-y-2.5">
              <div className="text-xs font-mono tabular-nums text-[#5C4E43]">
                {t('aiLab.progressLabel', progress)}
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#F5EBDD] overflow-hidden">
                <div
                  className="h-full bg-[#43C98B] transition-all"
                  style={{
                    width: `${progress.total > 0 ? (progress.completed / progress.total) * 100 : 0}%`,
                  }}
                />
              </div>
              <button
                type="button"
                onClick={handleCancel}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-[#FF6268] py-2.5 text-xs font-bold text-[#DF4349]"
              >
                <Square className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('aiLab.cancelBtn')}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleRun()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#43C98B] border-b-4 border-[#2CA56D] py-3 text-xs font-bold text-[#2B231D]"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('aiLab.runBtn')}</span>
            </button>
          )}
        </section>

        <section className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border-2 border-[#EADBC8] bg-white p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#2B231D]">{t('aiLab.resultsTitle')}</h2>
              {activeResult && (
                <span className="font-mono text-xs text-[#7C6C5F] tabular-nums">
                  Seed {activeResult.seed} · {activeResult.matchesCompleted}/
                  {activeResult.matchesRequested} · {activeResult.totalDurationMs} ms
                </span>
              )}
            </div>

            {!activeResult ? (
              <p className="text-sm text-[#7C6C5F] py-8 text-center">{t('aiLab.emptyResults')}</p>
            ) : (
              <>
                <p className="text-xs text-[#5C4E43]">{t('aiLab.observedNote')}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PLAYER_COLORS_CLOCKWISE.map((color) => {
                    const slot = activeResult.slots[color];
                    const wins = activeResult.winsByColor[color];
                    const pct =
                      activeResult.matchesCompleted > 0
                        ? ((wins / activeResult.matchesCompleted) * 100).toFixed(1)
                        : '0.0';
                    const token = PLAYER_COLOR_TOKENS[color];

                    return (
                      <div
                        key={color}
                        className="rounded-2xl border border-[#EADBC8] bg-[#FFFDF8] p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full"
                              style={{backgroundColor: token.hex}}
                              aria-hidden="true"
                            />
                            <span className="text-xs font-bold text-[#2B231D]">
                              {resolveBotDisplayName(slot.personality)} · L{slot.difficulty}
                            </span>
                          </div>
                          <span className="font-mono text-sm font-bold tabular-nums text-[#2B231D]">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#F5EBDD] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{width: `${pct}%`, backgroundColor: token.hex}}
                          />
                        </div>
                        <div className="flex justify-between text-[0.6875rem] font-mono tabular-nums text-[#7C6C5F]">
                          <span>
                            {t('aiLab.winRateObserved')}: {wins}
                          </span>
                          <span>
                            {t('aiLab.captures')}: {activeResult.capturesByColor[color]}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 min-[280px]:grid-cols-2 gap-3 font-mono tabular-nums text-xs">
                  <div className="rounded-2xl border border-[#EADBC8] bg-[#FFF8ED] p-3 min-w-0">
                    <div className="text-[#7C6C5F]">{t('aiLab.avgTurns')}</div>
                    <div className="mt-1 text-base font-bold text-[#2B231D]">
                      {activeResult.avgTurns}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#EADBC8] bg-[#FFF8ED] p-3 min-w-0">
                    <div className="text-[#7C6C5F]">{t('aiLab.processingTime')}</div>
                    <div className="mt-1 text-base font-bold text-[#2B231D]">
                      {activeResult.totalDurationMs} ms
                    </div>
                  </div>
                </div>

                {diceAnalysis && diceAnalysis.totalRolls > 0 && (
                  <div className="pt-2 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7C6C5F]">
                      <span>{t('aiLab.diceCheck')}</span>
                      <span className="font-mono tabular-nums">
                        n={diceAnalysis.totalRolls} · χ²={diceAnalysis.chiSquare.toFixed(2)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 min-[280px]:grid-cols-3 min-[400px]:grid-cols-6 gap-2 font-mono tabular-nums text-center text-xs">
                      {diceAnalysis.percentages.map((pct, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-[#EADBC8] bg-[#FFFDF8] py-2 min-w-0"
                        >
                          <div className="font-bold text-[#2B231D]">{idx + 1}</div>
                          <div className="text-[0.6875rem] text-[#7C6C5F]">{pct.toFixed(1)}%</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

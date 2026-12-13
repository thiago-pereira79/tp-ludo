import React, {useMemo} from 'react';
import {BarChart3} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {Link} from 'react-router-dom';
import {useAppStore} from '../app/stores/useAppStore';
import {PLAYER_COLOR_TOKENS} from '../design-system/tokens';
import {computeAnalytics} from '../features/analytics/statsCalculator';
import {resolveBotDisplayName} from '../features/tutorial/tutorialStates';
import {AIPersonalityId, AIDifficulty, PLAYER_COLORS_CLOCKWISE} from '../types/game';

function formatDuration(ms: number): string {
  if (ms <= 0) return '0m 00s';
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export const StatisticsPage: React.FC = () => {
  const {t} = useTranslation();
  const matches = useAppStore((s) => s.matches);
  const stats = useMemo(() => computeAnalytics(matches), [matches]);

  const maxDiceCount = Math.max(1, ...stats.diceFaceCounts);

  return (
    <div className="mx-auto max-w-5xl px-3 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="type-h1 font-bold text-[#2B231D]">{t('statistics.title')}</h1>
          <p className="text-sm text-[#5C4E43]">{t('statistics.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <Link
            to="/history"
            className="rounded-xl border border-[#EADBC8] bg-white px-3.5 py-2 text-[#2B231D] hover:bg-[#FFF8ED]"
          >
            {t('nav.history')}
          </Link>
          <Link
            to="/achievements"
            className="rounded-xl border border-[#EADBC8] bg-white px-3.5 py-2 text-[#2B231D] hover:bg-[#FFF8ED]"
          >
            {t('nav.achievements')}
          </Link>
        </div>
      </div>

      {stats.completedCount === 0 && stats.abandonedCount === 0 ? (
        <div className="rounded-3xl border-2 border-[#EADBC8] bg-white p-10 text-center space-y-3">
          <BarChart3 className="w-8 h-8 mx-auto text-[#7C6C5F]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#2B231D]">{t('statistics.emptyTitle')}</h2>
          <p className="text-sm text-[#5C4E43] max-w-md mx-auto">{t('statistics.emptyDesc')}</p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex rounded-xl bg-[#43C98B] border-b-2 border-[#2CA56D] px-5 py-2.5 text-xs font-bold text-[#2B231D]"
            >
              {t('setup.startBtn')}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              {label: t('statistics.kpis.completed'), val: String(stats.completedCount)},
              {label: t('statistics.kpis.winRate'), val: `${stats.winRatePct}%`},
              {label: t('statistics.kpis.winsLosses'), val: `${stats.wins} / ${stats.losses}`},
              {label: t('statistics.kpis.abandoned'), val: String(stats.abandonedCount)},
              {label: t('statistics.kpis.bestStreak'), val: String(stats.bestWinStreak)},
              {label: t('statistics.kpis.avgDuration'), val: formatDuration(stats.avgDurationMs)},
              {label: t('statistics.kpis.avgTurns'), val: String(stats.avgTurns)},
              {label: t('statistics.kpis.capturesMade'), val: String(stats.capturesMade)},
              {label: t('statistics.kpis.capturesLost'), val: String(stats.capturesLost)},
              {label: t('statistics.kpis.totalRolls'), val: String(stats.totalDiceRolls)},
            ].map((kpi, idx) => (
              <div
                key={idx}
                className="rounded-2xl border-2 border-[#EADBC8] bg-white p-4 shadow-xs min-w-0"
              >
                <div className="text-xs font-bold text-[#7C6C5F]">{kpi.label}</div>
                <div className="mt-1 font-mono text-xl font-extrabold tabular-nums text-[#2B231D]">
                  {kpi.val}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-3xl border-2 border-[#EADBC8] bg-white p-4 sm:p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#2B231D]">{t('statistics.diceTitle')}</h2>
            <div className="grid grid-cols-2 min-[280px]:grid-cols-3 min-[380px]:grid-cols-6 gap-2 sm:gap-3 items-end pt-4">
              {stats.diceFaceCounts.map((cnt, idx) => {
                const heightPct = stats.totalDiceRolls > 0 ? (cnt / maxDiceCount) * 100 : 0;
                const sharePct =
                  stats.totalDiceRolls > 0
                    ? ((cnt / stats.totalDiceRolls) * 100).toFixed(1)
                    : '0.0';
                return (
                  <div key={idx} className="flex flex-col items-center h-32 sm:h-36 justify-end gap-1.5 min-w-0">
                    <span className="font-mono text-[0.6875rem] tabular-nums text-[#7C6C5F]">
                      {sharePct}%
                    </span>
                    <div className="w-full max-w-[44px] flex-1 flex items-end bg-[#FFF8ED] rounded-xl overflow-hidden border border-[#EADBC8]">
                      <div
                        className="w-full bg-[#65A7FF] rounded-t-lg transition-all"
                        style={{height: `${heightPct}%`}}
                      />
                    </div>
                    <span className="font-mono text-xs font-bold text-[#2B231D]">{idx + 1}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-3xl border-2 border-[#EADBC8] bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#2B231D]">
                {t('statistics.byDifficultyTitle')}
              </h2>
              <div className="space-y-2 text-xs">
                {([2, 3, 5] as AIDifficulty[]).map((lvl) => {
                  const b = stats.byDifficulty[lvl];
                  return (
                    <div key={lvl} className="flex items-center justify-between py-1">
                      <span className="font-semibold text-[#5C4E43]">
                        {t(`ai.levels.${lvl}.name`)}
                      </span>
                      <span className="font-mono tabular-nums text-[#2B231D] font-bold">
                        {b.wins}/{b.completed} ({b.winRatePct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border-2 border-[#EADBC8] bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#2B231D]">
                {t('statistics.vsOpponentsTitle')}
              </h2>
              <div className="space-y-2 text-xs">
                {(['atlas', 'nexus', 'orion'] as AIPersonalityId[]).map((pers) => {
                  const b = stats.vsPersonality[pers];
                  return (
                    <div key={pers} className="flex items-center justify-between py-1">
                      <span className="font-semibold text-[#5C4E43]">
                        {resolveBotDisplayName(pers)}
                      </span>
                      <span className="font-mono tabular-nums text-[#2B231D] font-bold">
                        {b.wins}/{b.completed} ({b.winRatePct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border-2 border-[#EADBC8] bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#2B231D]">{t('statistics.byColorTitle')}</h2>
              <div className="space-y-2 text-xs">
                {PLAYER_COLORS_CLOCKWISE.map((c) => {
                  const b = stats.byColor[c];
                  return (
                    <div key={c} className="flex items-center justify-between py-1">
                      <span className="flex items-center gap-2 font-semibold text-[#5C4E43]">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{backgroundColor: PLAYER_COLOR_TOKENS[c].hex}}
                          aria-hidden="true"
                        />
                        {t(`colors.${c}`)}
                      </span>
                      <span className="font-mono tabular-nums text-[#2B231D] font-bold">
                        {b.wins}/{b.completed} ({b.winRatePct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

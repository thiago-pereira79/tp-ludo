import {Modal} from '../components/Modal';
import React, {useMemo, useState} from 'react';
import {Award, ChevronDown, History, Lock, Play, Trash2, Trophy} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {Link} from 'react-router-dom';
import {useAppStore} from '../app/stores/useAppStore';
import {PLAYER_COLOR_TOKENS} from '../design-system/tokens';
import {ACHIEVEMENT_DEFINITIONS} from '../features/achievements/achievementEngine';
import {computeAnalytics} from '../features/analytics/statsCalculator';
import {resolveBotDisplayName} from '../features/tutorial/tutorialStates';
import {AIDifficulty} from '../types/game';

type FilterType = 'all' | 'wins' | 'losses' | 'abandoned';

function formatDuration(ms: number): string {
  if (ms <= 0) return '0m 00s';
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

function getDifficultyBadgeKey(difficulty: AIDifficulty): string {
  if (difficulty <= 2) return 'setup.difficulties.easy';
  if (difficulty === 3) return 'setup.difficulties.medium';
  return 'setup.difficulties.hard';
}

export const HistoryPage: React.FC = () => {
  const {t} = useTranslation();
  const matches = useAppStore((s) => s.matches);
  const unlocked = useAppStore((s) => s.achievements);
  const clearMatchHistory = useAppStore((s) => s.clearMatchHistory);
  const [filter, setFilter] = useState<FilterType>('all');
  const [showDetails, setShowDetails] = useState(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  const stats = useMemo(() => computeAnalytics(matches), [matches]);
  const unlockedMap = useMemo(() => new Map(unlocked.map((a) => [a.id, a])), [unlocked]);
  const hasHistoryMatches = useMemo(() => matches.some((m) => !m.config.isTutorial), [matches]);

  const filtered = useMemo(() => {
    const list = matches.filter((m) => !m.config.isTutorial);
    if (filter === 'wins') return list.filter((m) => !m.result.forfeited && m.result.humanWon);
    if (filter === 'losses') return list.filter((m) => !m.result.forfeited && !m.result.humanWon);
    if (filter === 'abandoned') return list.filter((m) => m.result.forfeited);
    return list;
  }, [matches, filter]);

  const summaryCards = [
    {
      label: t('history.summaryCards.played'),
      value: String(stats.completedCount),
      bg: '#E6F1FF',
      accent: '#65A7FF',
    },
    {
      label: t('history.summaryCards.wins'),
      value: String(stats.wins),
      bg: '#E4F9EF',
      accent: '#43C98B',
    },
    {
      label: t('history.summaryCards.losses'),
      value: String(stats.losses),
      bg: '#FFE8E9',
      accent: '#FF6268',
    },
    {
      label: t('history.summaryCards.winRate'),
      value: `${stats.winRatePct}%`,
      bg: '#FFF4D6',
      accent: '#FFC83D',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-3 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="type-h1 font-bold text-[#2B231D]">{t('history.title')}</h1>
          <p className="text-sm text-[#5C4E43]">{t('history.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-[#F5EBDD] border border-[#EADBC8]">
          {(
            [
              {id: 'all', label: t('history.filterAll')},
              {id: 'wins', label: t('history.filterWins')},
              {id: 'losses', label: t('history.filterLosses')},
              {id: 'abandoned', label: t('history.filterAbandoned')},
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                filter === tab.id
                  ? 'bg-white text-[#2B231D] shadow-xs'
                  : 'text-[#5C4E43] hover:text-[#2B231D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Compact Colorful Summary */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] sm:grid-cols-4 gap-3">
        {summaryCards.map((card, idx) => (
          <div
            key={idx}
            style={{backgroundColor: card.bg, borderColor: card.accent}}
            className="rounded-2xl border-2 p-4 shadow-xs min-w-0"
          >
            <div className="text-xs font-bold text-[#5C4E43]">{card.label}</div>
            <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#2B231D]">
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Discreet Clear History Action */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setConfirmClearHistory(true)}
          disabled={!hasHistoryMatches}
          className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#7C6C5F] transition-colors hover:bg-[#FFE8E9]/70 hover:text-[#B83238] disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('history.clearBtn')}</span>
        </button>
      </div>

      {/* Simple Match List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border-2 border-[#EADBC8] bg-white p-10 text-center space-y-3">
          <History className="w-8 h-8 mx-auto text-[#7C6C5F]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#2B231D]">{t('history.emptyTitle')}</h2>
          <p className="text-sm text-[#5C4E43] max-w-md mx-auto">{t('history.emptyDesc')}</p>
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
        <div className="rounded-3xl border-2 border-[#EADBC8] bg-white overflow-hidden shadow-xs">
          <div className="divide-y divide-[#EADBC8]">
            {filtered.map((m) => {
              const outcomeText = m.result.forfeited
                ? t('common.abandoned')
                : m.result.humanWon
                  ? t('common.victory')
                  : t('common.defeat');
              const outcomeTone = m.result.forfeited
                ? 'bg-[#F5EBDD] text-[#5C4E43]'
                : m.result.humanWon
                  ? 'bg-[#E4F9EF] text-[#1D7F52]'
                  : 'bg-[#FFE8E9] text-[#B83238]';

              const winnerPlayer = m.players[m.result.winnerColor];
              const winnerName = m.result.forfeited
                ? '—'
                : winnerPlayer.kind === 'bot'
                  ? resolveBotDisplayName(winnerPlayer.personality, winnerPlayer.name)
                  : winnerPlayer.name;

              const colorHex = PLAYER_COLOR_TOKENS[m.result.humanColor].hex;
              const dateStr = new Date(m.result.endedAt).toLocaleDateString();

              return (
                <div
                  key={m.matchId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-[#FFFDF8]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{backgroundColor: colorHex}}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-lg px-2.5 py-0.5 text-xs font-bold ${outcomeTone}`}>
                          {outcomeText}
                        </span>
                        <span className="text-xs font-bold text-[#2B231D]">
                          {t(getDifficultyBadgeKey(m.result.difficulty))}
                        </span>
                        {!m.result.forfeited && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5C4E43]">
                            <Trophy className="w-3 h-3 text-[#DBA016]" aria-hidden="true" />
                            {winnerName}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#7C6C5F] font-mono tabular-nums">
                        {dateStr} · {formatDuration(m.result.durationMs)}
                      </div>
                    </div>
                  </div>

                  <Link
                    to={`/replay/${m.matchId}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#EADBC8] bg-[#FFF8ED] px-4 py-2 text-xs font-bold text-[#2B231D] hover:bg-[#F5EBDD] whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('history.openReplay')}</span>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Secondary Collapsible Section: Achievements & Extra Stats */}
      <section className="rounded-3xl border-2 border-[#EADBC8] bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          aria-expanded={showDetails}
          className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left hover:bg-[#FFF8ED] transition-colors"
        >
          <span className="font-display text-base font-bold text-[#2B231D]">
            {showDetails ? t('history.moreDetailsHide') : t('history.moreDetailsShow')}
          </span>
          <ChevronDown
            className={`w-5 h-5 text-[#5C4E43] transition-transform ${
              showDetails ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {showDetails && (
          <div className="border-t border-[#EADBC8] p-6 space-y-6 bg-[#FFFDF8]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-[#2B231D]">{t('achievements.title')}</h2>
              <span className="font-mono text-xs font-bold text-[#7C6C5F]">
                {t('achievements.unlockedCount', {
                  unlocked: unlocked.length,
                  total: ACHIEVEMENT_DEFINITIONS.length,
                })}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ACHIEVEMENT_DEFINITIONS.map((def) => {
                const item = unlockedMap.get(def.id);
                const isUnlocked = item !== undefined;
                return (
                  <div
                    key={def.id}
                    className={`rounded-2xl border p-4 space-y-1.5 ${
                      isUnlocked
                        ? 'border-[#FFC83D] bg-white'
                        : 'border-[#EADBC8] bg-[#FFF8ED]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      {isUnlocked ? (
                        <Award className="w-4 h-4 text-[#DBA016]" aria-hidden="true" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[#7C6C5F]" aria-hidden="true" />
                      )}
                      <span className="text-[0.6875rem] font-bold text-[#7C6C5F]">
                        {t(def.criteriaKey)}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#2B231D]">{t(def.titleKey)}</div>
                    <p className="text-[0.6875rem] text-[#5C4E43]">{t(def.descriptionKey)}</p>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end">
              <Link
                to="/statistics"
                className="text-xs font-bold text-[#245EA8] hover:underline"
              >
                {t('statistics.title')} →
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Confirm Clear History Modal */}
      {confirmClearHistory && (
        <Modal titleId="clear-title" onDismiss={() => setConfirmClearHistory(false)}>
          <div className="w-full max-w-sm overflow-y-auto rounded-3xl border-2 border-[#EADBC8] bg-white p-6 space-y-4 shadow-xl">
            <h2 id="clear-title" className="text-base font-bold text-[#2B231D]">{t('history.clearConfirmTitle')}</h2>
            <p className="text-sm text-[#5C4E43]">{t('history.clearConfirmDesc')}</p>
            <div className="flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmClearHistory(false)}
                className="rounded-xl border border-[#EADBC8] px-4 py-2 text-xs font-bold text-[#5C4E43]"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmClearHistory(false);
                  void clearMatchHistory();
                }}
                className="rounded-xl bg-[#FF6268] px-4 py-2 text-xs font-bold text-[#2B231D]"
              >
                {t('history.clearBtn')}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

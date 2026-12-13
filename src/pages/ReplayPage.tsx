import React, {useEffect, useMemo, useState} from 'react';
import {ChevronLeft, ChevronRight, Pause, Play} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {Link, useParams} from 'react-router-dom';
import {useAppStore} from '../app/stores/useAppStore';
import {LudoBoardSVG} from '../components/game/LudoBoardSVG';
import {createInitialPieces, stepToStatus} from '../core/rules/ludoRules';
import {PLAYER_COLOR_TOKENS} from '../design-system/tokens';
import {resolveBotDisplayName} from '../features/tutorial/tutorialStates';
import {storageRepo} from '../storage/indexedDb';
import {MatchHistory, Piece} from '../types/game';

export const ReplayPage: React.FC = () => {
  const {matchId} = useParams<{matchId: string}>();
  const {t} = useTranslation();
  const matches = useAppStore((s) => s.matches);
  const [match, setMatch] = useState<MatchHistory | null>(() =>
    matches.find((m) => m.matchId === matchId) ?? null,
  );
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2 | 4>(1);

  useEffect(() => {
    if (!match && matchId) {
      void storageRepo.getMatchById(matchId).then((found) => {
        if (found) setMatch(found);
      });
    }
  }, [match, matchId]);

  const snapshot = useMemo(() => {
    const pieces: Record<string, Piece> = createInitialPieces();
    if (!match) {
      return {pieces, currentEvent: null};
    }

    const limit = Math.min(cursor, match.events.length - 1);

    for (let i = 0; i <= limit; i += 1) {
      const evt = match.events[i];
      if (!evt) continue;
      if (evt.type === 'PIECE_MOVED' && evt.move) {
        const m = evt.move;
        pieces[m.pieceId] = {
          ...pieces[m.pieceId],
          step: m.toStep,
          status: stepToStatus(m.toStep),
        };
        if (m.capture) {
          pieces[m.capture.capturedPieceId] = {
            ...pieces[m.capture.capturedPieceId],
            step: -1,
            status: 'base',
          };
        }
      }
    }

    return {
      pieces,
      currentEvent: match.events[limit] ?? null,
    };
  }, [match, cursor]);

  useEffect(() => {
    if (!playing || !match) return;
    if (cursor >= match.events.length - 1) {
      setPlaying(false);
      return;
    }
    const interval = Math.round(650 / speedMultiplier);
    const id = setTimeout(() => {
      setCursor((c) => Math.min(match.events.length - 1, c + 1));
    }, interval);
    return () => clearTimeout(id);
  }, [playing, cursor, match, speedMultiplier]);

  if (!match) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center space-y-4">
        <p className="text-sm text-[#5C4E43]">{t('replay.notFound')}</p>
        <Link to="/history" className="text-xs font-bold underline text-[#2B231D]">
          {t('common.back')}
        </Link>
      </div>
    );
  }

  const totalEvents = match.events.length;
  const currentEvt = snapshot.currentEvent;
  const actorPlayer = currentEvt ? match.players[currentEvt.actorColor] : null;
  const actorName = actorPlayer
    ? actorPlayer.kind === 'bot'
      ? resolveBotDisplayName(actorPlayer.personality, actorPlayer.name)
      : actorPlayer.name
    : '';

  return (
    <div className="mx-auto max-w-5xl px-3 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="type-h2 font-bold text-[#2B231D]">{t('replay.title')}</h1>
          <p className="text-xs text-[#5C4E43]">{t('replay.deterministicNote')}</p>
        </div>
        <Link
          to="/history"
          className="rounded-xl border border-[#EADBC8] bg-white px-4 py-2 text-xs font-bold text-[#2B231D]"
        >
          {t('common.back')}
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full max-w-[540px] md:max-w-[min(540px,max(260px,calc(100dvh-12.5rem)))] aspect-square rounded-[28px] border-2 border-[#EADBC8] bg-white p-3 shadow-sm">
            <LudoBoardSVG
              pieces={snapshot.pieces}
              activeColor={currentEvt?.actorColor}
              className="w-full h-auto aspect-square"
            />
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl border-2 border-[#EADBC8] bg-white p-3 min-[280px]:p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs font-mono tabular-nums text-[#7C6C5F]">
              <span>{t('replay.eventProgress', {current: cursor + 1, total: totalEvents})}</span>
              {currentEvt && (
                <span className="flex min-w-0 items-center gap-1.5 wrap-anywhere font-sans font-bold text-[#2B231D]">
                  <span
                    className="w-2.5 h-2.5 shrink-0 rounded-full"
                    style={{backgroundColor: PLAYER_COLOR_TOKENS[currentEvt.actorColor].hex}}
                    aria-hidden="true"
                  />
                  {actorName}
                  {currentEvt.diceValue ? ` (${currentEvt.diceValue})` : ''}
                </span>
              )}
            </div>

            <input
              type="range"
              aria-label="Linha do tempo do replay"
              min={0}
              max={Math.max(0, totalEvents - 1)}
              value={cursor}
              onChange={(e) => {
                setPlaying(false);
                setCursor(Number(e.target.value));
              }}
              className="w-full min-h-6 accent-[#65A7FF]"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-label={t('replay.stepBack')}
                  onClick={() => {
                    setPlaying(false);
                    setCursor((c) => Math.max(0, c - 1));
                  }}
                  className="rounded-xl border border-[#EADBC8] bg-[#FFF8ED] p-2 text-[#2B231D]"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (cursor >= totalEvents - 1) setCursor(0);
                    setPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#43C98B] border-b-2 border-[#2CA56D] px-2 min-[280px]:px-4 py-2 text-xs font-bold text-[#2B231D]"
                >
                  {playing ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('replay.pause')}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('replay.play')}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  aria-label={t('replay.stepForward')}
                  onClick={() => {
                    setPlaying(false);
                    setCursor((c) => Math.min(totalEvents - 1, c + 1));
                  }}
                  className="rounded-xl border border-[#EADBC8] bg-[#FFF8ED] p-2 text-[#2B231D]"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1 text-xs font-mono">
                {([1, 2, 4] as const).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    aria-pressed={speedMultiplier === spd}
                    onClick={() => setSpeedMultiplier(spd)}
                    className={`rounded-xl px-2.5 py-1 border font-bold ${
                      speedMultiplier === spd
                        ? 'border-[#65A7FF] bg-[#E6F1FF] text-[#2B231D]'
                        : 'border-[#EADBC8] text-[#5C4E43]'
                    }`}
                  >
                    {spd}×
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

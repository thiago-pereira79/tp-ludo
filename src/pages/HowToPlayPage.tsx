import React, {useMemo, useState} from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Dices,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {Link} from 'react-router-dom';
import {PlayerPawnIcon} from '../components/BrandMark';
import {LudoBoardSVG} from '../components/game/LudoBoardSVG';
import {buildTutorialState} from '../features/tutorial/tutorialStates';

const RULE_ICONS = [Dices, Sparkles, Shield, Swords, RotateCcw, Trophy] as const;

export const HowToPlayPage: React.FC = () => {
  const {t} = useTranslation();
  const [tutorialStep, setTutorialStep] = useState(0);
  const [rulesOpen, setRulesOpen] = useState(false);

  const simpleRules = t('howToPlay.simpleRules', {returnObjects: true}) as Array<{
    title: string;
    desc: string;
    accent: string;
  }>;

  const tutorialSteps = t('howToPlay.tutorialSteps', {returnObjects: true}) as Array<{
    title: string;
    desc: string;
    actionLabel: string;
  }>;

  const rulesList = t('howToPlay.rulesList', {returnObjects: true}) as string[];

  const sandboxState = useMemo(() => buildTutorialState(tutorialStep), [tutorialStep]);

  return (
    <div className="mx-auto max-w-5xl px-3 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="text-center max-w-xl mx-auto space-y-1.5">
        <h1 className="type-h1 font-bold text-[#2B231D]">{t('howToPlay.title')}</h1>
        <p className="text-sm text-[#5C4E43]">{t('howToPlay.subtitle')}</p>
      </div>

      {/* 6 Short Illustrated Rules */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {simpleRules.map((rule, idx) => {
          const IconComp = RULE_ICONS[idx % RULE_ICONS.length];
          return (
            <article
              key={idx}
              className="rounded-3xl border-2 border-[#EADBC8] bg-white p-5 space-y-3 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center text-white"
                  style={{backgroundColor: rule.accent}}
                >
                  <IconComp className="w-5 h-5" aria-hidden="true" />
                </div>
                {idx === 1 && <PlayerPawnIcon color="blue" className="w-7 h-7" />}
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-[#2B231D]">{rule.title}</h2>
                <p className="text-xs text-[#5C4E43] leading-relaxed">{rule.desc}</p>
              </div>
            </article>
          );
        })}
      </section>

      {/* Simplified Interactive Tutorial */}
      <section className="rounded-3xl border-2 border-[#EADBC8] bg-white p-4 sm:p-7 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#EADBC8]">
          <div>
            <h2 className="type-h3 font-bold text-[#2B231D]">{t('howToPlay.tutorialTitle')}</h2>
            <p className="mt-0.5 text-xs font-medium text-[#7C6C5F]">
              {t('howToPlay.tutorialBadge')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTutorialStep(0)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#EADBC8] bg-[#FFF8ED] px-3 py-2 text-xs font-bold text-[#2B231D] hover:bg-[#F5EBDD]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('howToPlay.tutorialReset')}</span>
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#43C98B] border-b-2 border-[#2CA56D] px-4 py-2 text-xs font-bold text-[#2B231D]"
            >
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>{t('nav.playNow')}</span>
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6">
            <div className="mx-auto max-w-[380px] rounded-[24px] border-2 border-[#EADBC8] bg-[#FFFDF9] p-2">
              <LudoBoardSVG pieces={sandboxState.pieces} className="w-full aspect-square" />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div className="font-mono text-xs font-bold text-[#7C6C5F]">
              {t('howToPlay.tutorialStepLabel', {
                current: Math.min(tutorialStep + 1, tutorialSteps.length),
                total: tutorialSteps.length,
              })}
            </div>

            <div className="space-y-2.5">
              {tutorialSteps.map((step, idx) => {
                const isDone = tutorialStep > idx;
                const isCurrent = tutorialStep === idx;
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border-2 p-4 transition-colors ${
                      isCurrent
                        ? 'border-[#65A7FF] bg-[#FFF8ED]'
                        : 'border-[#EADBC8] bg-white opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#2B231D]">{step.title}</h3>
                      {isDone && (
                        <CheckCircle2 className="w-4 h-4 text-[#43C98B] shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#5C4E43] leading-relaxed">{step.desc}</p>
                    {isCurrent && (
                      <button
                        type="button"
                        onClick={() => setTutorialStep((s) => Math.min(tutorialSteps.length, s + 1))}
                        className="mt-3 rounded-xl bg-[#65A7FF] border-b-2 border-[#3F83DE] px-4 py-2 text-xs font-bold text-[#2B231D] cursor-pointer"
                      >
                        {step.actionLabel}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Collapsible Full Rules Accordion */}
      <section className="rounded-3xl border-2 border-[#EADBC8] bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => setRulesOpen((v) => !v)}
          aria-expanded={rulesOpen}
          className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left hover:bg-[#FFF8ED] transition-colors"
        >
          <span className="font-display text-base font-bold text-[#2B231D]">
            {rulesOpen ? t('howToPlay.rulesToggleHide') : t('howToPlay.rulesToggleShow')}
          </span>
          <ChevronDown
            className={`w-5 h-5 text-[#5C4E43] transition-transform ${
              rulesOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {rulesOpen && (
          <div className="border-t border-[#EADBC8] px-6 py-5 bg-[#FFFDF8]">
            <ol className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {rulesList.map((rule, idx) => (
                <li
                  key={idx}
                  className="rounded-2xl border border-[#EADBC8] bg-white p-4 flex gap-3 items-start"
                >
                  <span className="w-6 h-6 rounded-lg bg-[#F5EBDD] flex items-center justify-center font-mono text-xs font-bold text-[#2B231D] shrink-0">
                    {idx + 1}
                  </span>
                  <p className="text-xs sm:text-sm text-[#5C4E43] leading-relaxed">{rule}</p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
    </div>
  );
};

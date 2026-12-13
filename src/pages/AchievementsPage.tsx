import React from 'react';
import {Award, Lock} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {useAppStore} from '../app/stores/useAppStore';
import {ACHIEVEMENT_DEFINITIONS} from '../features/achievements/achievementEngine';

export const AchievementsPage: React.FC = () => {
  const {t} = useTranslation();
  const unlocked = useAppStore((s) => s.achievements);

  const unlockedMap = new Map(unlocked.map((a) => [a.id, a]));

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="type-h1 font-bold text-[#2B231D]">{t('achievements.title')}</h1>
          <p className="text-sm text-[#5C4E43]">{t('achievements.subtitle')}</p>
        </div>
        <div className="font-mono text-xs font-bold tabular-nums text-[#7C6C5F]">
          {t('achievements.unlockedCount', {
            unlocked: unlocked.length,
            total: ACHIEVEMENT_DEFINITIONS.length,
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {ACHIEVEMENT_DEFINITIONS.map((def) => {
          const item = unlockedMap.get(def.id);
          const isUnlocked = item !== undefined;
          return (
            <article
              key={def.id}
              className={`rounded-3xl border-2 p-5 space-y-3 ${
                isUnlocked ? 'border-[#FFC83D] bg-white shadow-xs' : 'border-[#EADBC8] bg-[#FFF8ED]'
              }`}
            >
              <div className="flex items-center justify-between">
                {isUnlocked ? (
                  <Award className="w-5 h-5 text-[#DBA016]" aria-hidden="true" />
                ) : (
                  <Lock className="w-4 h-4 text-[#7C6C5F]" aria-hidden="true" />
                )}
                <span className="text-[0.6875rem] font-bold text-[#7C6C5F]">{t(def.criteriaKey)}</span>
              </div>

              <div>
                <h2 className="text-sm font-bold text-[#2B231D]">{t(def.titleKey)}</h2>
                <p className="mt-1 text-xs text-[#5C4E43] leading-relaxed">
                  {t(def.descriptionKey)}
                </p>
              </div>

              <div className="pt-2 border-t border-[#EADBC8] text-[0.6875rem] font-medium text-[#7C6C5F]">
                {isUnlocked
                  ? t('achievements.unlockedOn', {
                      date: new Date(item.unlockedAt).toLocaleDateString(),
                    })
                  : t('achievements.locked')}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

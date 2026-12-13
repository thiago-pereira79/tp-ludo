import React from 'react';
import {useTranslation} from 'react-i18next';
import {useAppStore} from '../app/stores/useAppStore';
import {PWAInstallButton} from '../components/pwa/PWAControls';
import {AnimationSpeed, ThemeMode} from '../types/game';

export const SettingsPage: React.FC = () => {
  const {t} = useTranslation();
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);

  const activeTheme: 'light' | 'lavender' =
    preferences.theme === 'lavender' ? 'lavender' : 'light';

  return (
    <div className="mx-auto max-w-3xl px-3 sm:px-6 py-8 sm:py-10 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="type-h1 font-bold text-[#2B231D]">{t('settings.title')}</h1>
        <PWAInstallButton />
      </div>

      {/* Visual Look */}
      <section className="rounded-3xl border-2 border-[#EADBC8] bg-white p-4 sm:p-6 space-y-5 shadow-xs">
        <div className="space-y-2">
          <span className="block text-xs font-bold uppercase tracking-wide text-[#5C4E43]">
            {t('settings.themeLabel')}
          </span>
          <div className="flex flex-wrap gap-2.5">
            {(
              [
                {mode: 'light' as ThemeMode, swatch: '#FFF8ED'},
                {mode: 'lavender' as ThemeMode, swatch: '#F0E8FF'},
              ] as const
            ).map(({mode, swatch}) => (
              <button
                key={mode}
                type="button"
                aria-pressed={activeTheme === mode}
                onClick={() => updatePreferences({theme: mode})}
                className={`flex-1 basis-[6rem] min-w-0 flex items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-bold border-2 transition-colors ${
                  activeTheme === mode
                    ? 'border-[#A78BFA] bg-[#F0E8FF] text-[#2B231D]'
                    : 'border-[#EADBC8] bg-[#FFFDF9] text-[#5C4E43]'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-[#D8C3A8] shrink-0"
                  style={{backgroundColor: swatch}}
                  aria-hidden="true"
                />
                <span>{t(`settings.themes.${mode}`)}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Sounds, Speed & Reduced Motion */}
      <section className="rounded-3xl border-2 border-[#EADBC8] bg-white p-4 sm:p-6 space-y-5 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2 min-w-0">
            <span className="block text-xs font-bold uppercase tracking-wide text-[#5C4E43]">
              {t('setup.animSpeedLabel')}
            </span>
            <div className="flex flex-wrap gap-2">
              {(['normal', 'fast', 'instant'] as AnimationSpeed[]).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  aria-pressed={preferences.animationSpeed === spd}
                  onClick={() => updatePreferences({animationSpeed: spd})}
                  className={`flex-1 basis-[5.1rem] min-w-0 rounded-xl px-2 py-2 text-xs font-bold border-2 ${
                    preferences.animationSpeed === spd
                      ? 'border-[#43C98B] bg-[#E4F9EF] text-[#2B231D]'
                      : 'border-[#EADBC8] bg-[#FFF8ED] text-[#5C4E43]'
                  }`}
                >
                  {t(`common.${spd}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 min-w-0">
            <span className="block text-xs font-bold uppercase tracking-wide text-[#5C4E43]">
              {t('setup.botSpeedLabel')}
            </span>
            <div className="flex flex-wrap gap-2">
              {(['normal', 'fast', 'instant'] as AnimationSpeed[]).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  aria-pressed={preferences.botSpeed === spd}
                  onClick={() => updatePreferences({botSpeed: spd})}
                  className={`flex-1 basis-[5.1rem] min-w-0 rounded-xl px-2 py-2 text-xs font-bold border-2 ${
                    preferences.botSpeed === spd
                      ? 'border-[#43C98B] bg-[#E4F9EF] text-[#2B231D]'
                      : 'border-[#EADBC8] bg-[#FFF8ED] text-[#5C4E43]'
                  }`}
                >
                  {t(`common.${spd}`)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#EADBC8]">
          {(
            [
              {key: 'soundEnabled', label: t('setup.soundToggle'), val: preferences.soundEnabled},
              {key: 'reducedMotion', label: t('setup.reducedMotionToggle'), val: preferences.reducedMotion},
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between gap-4 text-sm font-bold text-[#2B231D] cursor-pointer"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={item.val}
                onChange={(e) => updatePreferences({[item.key]: e.target.checked})}
                className="h-5 w-5 rounded accent-[#43C98B]"
              />
            </label>
          ))}
        </div>
      </section>
    </div>
  );
};

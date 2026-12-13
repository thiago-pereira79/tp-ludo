import {Modal} from '../Modal';
import React, {useEffect, useState} from 'react';
import {Download, Share, WifiOff} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {registerSW} from 'virtual:pwa-register';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as {standalone?: boolean}).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const {outcome} = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}

/**
 * Registers the PWA Service Worker silently in background for offline caching
 * without showing any update banner or interrupting active matches.
 */
export const SilentOfflineRegistrar: React.FC = () => {
  useEffect(() => {
    registerSW({immediate: true});
  }, []);
  return null;
};

export const PWAInstallButton: React.FC = () => {
  const {t} = useTranslation();
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center gap-2 rounded-xl border border-[#EADBC8] bg-white px-3.5 py-2 text-xs font-bold text-[#2B231D] hover:bg-[#F5EBDD] transition-colors"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{t('common.installApp')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-[#EADBC8] bg-white px-3.5 py-2 text-xs font-bold text-[#2B231D] hover:bg-[#F5EBDD] transition-colors"
        >
          <Share className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('common.installIOS')}</span>
        </button>

        {showIOSGuide && (
          <Modal titleId="ios-install-title" onDismiss={() => setShowIOSGuide(false)}>
            <div className="w-full max-w-sm overflow-y-auto rounded-3xl border-2 border-[#EADBC8] bg-white p-6 shadow-xl">
              <h3 id="ios-install-title" className="text-base font-bold text-[#2B231D]">
                {t('common.installIOS')}
              </h3>
              <p className="mt-2 text-sm text-[#5C4E43] leading-relaxed">
                1. Toque em Compartilhar na barra do Safari.
                <br />
                2. Toque em Adicionar à Tela de Início.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#43C98B] py-2.5 text-sm font-bold text-[#2B231D] shadow-sm"
              >
                {t('common.close')}
              </button>
            </div>
          </Modal>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const {t} = useTranslation();
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="pointer-events-none fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-40 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-2xl border border-[#EADBC8] bg-white px-3.5 py-2 text-xs font-semibold text-[#2B231D] shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0 text-[#FFC83D]" aria-hidden="true" />
      <span>{t('common.offlineBanner')}</span>
    </div>
  );
};

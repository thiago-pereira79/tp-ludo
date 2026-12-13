import React, {Suspense, useEffect, useRef, useState} from 'react';
import {Menu, X} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {NavLink, Outlet, useLocation} from 'react-router-dom';
import {OfflineIndicator, SilentOfflineRegistrar} from '../components/pwa/PWAControls';

export const AppLayout: React.FC = () => {
  const {t} = useTranslation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    const desktop = window.matchMedia('(min-width: 48rem)');
    const closeMenu = () => setMobileMenuOpen(false);
    const closeOnFocusOutside = (event: FocusEvent) => {
      if (event.target instanceof Element && !event.target.closest('header')) closeMenu();
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', closeOnFocusOutside);
    desktop.addEventListener('change', closeMenu);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('focusin', closeOnFocusOutside);
      desktop.removeEventListener('change', closeMenu);
    };
  }, [mobileMenuOpen]);

  const navLinks = [
    {to: '/', label: t('nav.play'), matchPlay: true},
    {to: '/how-to-play', label: t('nav.howToPlay'), matchPlay: false},
    {to: '/history', label: t('nav.history'), matchPlay: false},
    {to: '/settings', label: t('nav.settings'), matchPlay: false},
  ];

  return (
    <div
      className="min-h-dvh flex flex-col"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      <SilentOfflineRegistrar />

      {/* Clean, playful 4-link Header */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md pt-[env(safe-area-inset-top)]"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 88%, transparent)',
        }}
      >
        <div className="mx-auto flex min-h-15 max-w-6xl items-center justify-end md:justify-center gap-4 px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] py-1.5">
          <nav aria-label="Principal" className="hidden md:flex flex-wrap items-center justify-center gap-1.5 lg:gap-2">
            {navLinks.map((item) => {
              const forceActive = item.matchPlay && location.pathname === '/play';
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({isActive}) =>
                    `rounded-xl px-3 lg:px-4 py-2 text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                      isActive || forceActive
                        ? 'bg-[#F5EBDD] text-[#2B231D]'
                        : 'text-[#5C4E43] hover:bg-[#F5EBDD]/60 hover:text-[#2B231D]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            ref={menuButton}
            aria-expanded={mobileMenuOpen}
            aria-label="Menu"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border bg-white text-[#2B231D]"
            style={{borderColor: 'var(--border-subtle)'}}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            className="md:hidden border-t bg-white px-4 py-3 space-y-1.5 shadow-sm max-h-[calc(100dvh-4rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain"
            style={{borderColor: 'var(--border-subtle)'}}
          >
            {navLinks.map((item) => {
              const forceActive = item.matchPlay && location.pathname === '/play';
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({isActive}) =>
                    `block rounded-xl px-3.5 py-2.5 text-sm font-bold ${
                      isActive || forceActive
                        ? 'bg-[#F5EBDD] text-[#2B231D]'
                        : 'text-[#5C4E43] hover:bg-[#FFF8ED]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex items-center justify-center text-sm font-bold text-[#7C6C5F]">
              {t('common.loading')}
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>

      {/* Discreet, centered copyright footer */}
      <footer className="pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-center text-xs font-medium text-[#7C6C5F]">
        © 2026 Thiago Pereira
      </footer>

      <OfflineIndicator />
    </div>
  );
};

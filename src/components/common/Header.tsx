import React from 'react';
import { AlertTriangle, Globe2, Radio, ShieldCheck, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { setAppLanguage } from '../../i18n';
import { ServiceStatus, SupportedLanguage } from '../../types/domain';

interface HeaderProps {
  serviceStatus: ServiceStatus;
  isOffline: boolean;
  onOpenSos: () => void;
}

const LANGUAGES: Array<{ code: SupportedLanguage; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ta', label: 'தமிழ்' }
];

export const Header: React.FC<HeaderProps> = ({ serviceStatus, isOffline, onOpenSos }) => {
  const { t, i18n } = useTranslation();
  const currentLang = (i18n.language as SupportedLanguage) || 'en';
  const anyLive =
    serviceStatus.googleMaps === 'live' ||
    serviceStatus.gemini === 'live' ||
    serviceStatus.weather === 'live';

  return (
    <header className="sticky top-0 z-40 border-b border-cyan-500/20 bg-slate-950/90 backdrop-blur-md">
      <a href="#main-content" className="skip-link">
        {t('brand.skipToContent')}
      </a>
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/10 shadow-glowCyan">
            <ShieldCheck className="h-5 w-5 text-cyan-300" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-wider text-white">
                {t('brand.name')}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  isOffline
                    ? 'border border-amber-400/40 bg-amber-500/15 text-amber-200'
                    : anyLive
                      ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                }`}
              >
                {isOffline ? (
                  <WifiOff className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Radio className="h-3 w-3 animate-pulse" aria-hidden="true" />
                )}
                {isOffline
                  ? t('status.offline')
                  : anyLive
                    ? t('status.live')
                    : t('status.demo')}
              </span>
            </div>
            <p className="text-xs text-slate-300">{t('brand.tagline')}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/90 p-1"
            role="group"
            aria-label="Language switcher"
          >
            <Globe2 className="mx-1.5 h-4 w-4 text-cyan-300" aria-hidden="true" />
            {LANGUAGES.map((lang) => {
              const active = currentLang === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => void setAppLanguage(lang.code)}
                  aria-pressed={active}
                  data-testid={`lang-btn-${lang.code}`}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? 'bg-cyan-400 text-slate-950 shadow-sm'
                      : 'text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenSos}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/20 px-4 py-2.5 text-sm font-bold text-rose-100 shadow-sm transition hover:bg-rose-500/30"
          >
            <AlertTriangle className="h-4 w-4 text-rose-300" aria-hidden="true" />
            <span>{t('actions.sos')}</span>
          </button>
        </div>
      </div>
    </header>
  );
};

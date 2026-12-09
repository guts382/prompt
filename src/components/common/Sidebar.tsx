import React from 'react';
import {
  Activity,
  CloudRain,
  Compass,
  Package,
  RefreshCw,
  Truck,
  Waves
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { setAppLanguage } from '../../i18n';
import { SupportedLanguage, WeatherSnapshot } from '../../types/domain';

export type NavSection = 'overview' | 'dashboard' | 'swarm' | 'orders' | 'suppliers';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  weather: WeatherSnapshot;
  onPollWeather: () => void;
  onSimulateSurge: () => void;
  onResetDemo: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  key: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', key: 'nav.overview', icon: Compass },
  { id: 'dashboard', key: 'nav.dashboard', icon: Activity },
  { id: 'swarm', key: 'nav.swarm', icon: Truck },
  { id: 'orders', key: 'nav.orders', icon: Package },
  { id: 'suppliers', key: 'nav.suppliers', icon: Waves }
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  weather,
  onPollWeather,
  onSimulateSurge,
  onResetDemo
}) => {
  const { t, i18n } = useTranslation();
  const currentLang = (i18n.language as SupportedLanguage) || 'en';

  return (
    <aside
      aria-label="Mission navigation"
      className="glass-panel flex flex-col justify-between gap-5 rounded-2xl p-4 lg:sticky lg:top-20 lg:h-[calc(100vh-6.5rem)]"
    >
      <div className="space-y-5">
        <nav aria-label="Primary sections" className="space-y-1.5">
          {NAV_ITEMS.map(({ id, key, icon: Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectSection(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? 'border border-cyan-400/40 bg-cyan-500/15 text-cyan-200 shadow-glowCyan'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t(key)}</span>
              </button>
            );
          })}
        </nav>

        <section
          aria-label={t('weather.title')}
          className="rounded-xl border border-slate-700/70 bg-slate-900/80 p-3.5"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <CloudRain className="h-4 w-4" aria-hidden="true" />
              {t('weather.title')}
            </span>
          </div>
          <p className="text-xs text-slate-300">{weather.condition}</p>
          <dl className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-slate-950/70 p-2">
              <dt className="text-slate-400">{t('weather.rainfall')}</dt>
              <dd className="font-semibold text-cyan-200">{weather.rainfallMmHr} mm/hr</dd>
            </div>
            <div className="rounded-lg bg-slate-950/70 p-2">
              <dt className="text-slate-400">{t('weather.wind')}</dt>
              <dd className="font-semibold text-emerald-200">{weather.windKmh} km/h</dd>
            </div>
          </dl>
          <div className="mt-2.5 flex items-center justify-between text-xs">
            <span className="text-slate-400">{t('weather.risk')}</span>
            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-200">
              {t(`weather.riskLevels.${weather.floodRisk}`)}
            </span>
          </div>
          <button
            type="button"
            onClick={onPollWeather}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {t('actions.refreshWeather')}
          </button>
        </section>
      </div>

      <div className="space-y-2 border-t border-slate-800 pt-3">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
          <label htmlFor="sidebar-lang-select" className="font-medium">
            Language
          </label>
          <select
            id="sidebar-lang-select"
            value={currentLang}
            onChange={(e) => void setAppLanguage(e.target.value as SupportedLanguage)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-100"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
            <option value="ta">தமிழ்</option>
          </select>
        </div>

        <button
          type="button"
          onClick={onSimulateSurge}
          className="w-full rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
        >
          {t('actions.simulateSurge')}
        </button>

        <button
          type="button"
          onClick={onResetDemo}
          className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
        >
          {t('actions.resetDemo')}
        </button>
      </div>
    </aside>
  );
};

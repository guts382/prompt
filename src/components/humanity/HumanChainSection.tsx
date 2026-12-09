import React from 'react';
import { HeartHandshake, PackageCheck, ShieldAlert, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SwarmMetrics } from '../../types/domain';

interface HumanChainSectionProps {
  metrics: SwarmMetrics;
}

const CHAIN_STEPS = ['donors', 'suppliers', 'drivers', 'volunteers', 'families'] as const;

export const HumanChainSection: React.FC<HumanChainSectionProps> = ({ metrics }) => {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="human-chain-heading"
      className="glass-panel rounded-2xl p-5 shadow-glowEmerald"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="human-chain-heading" className="font-display text-lg font-bold text-white">
            {t('values.humanChainTitle')}
          </h2>
          <p className="mt-1 text-sm text-emerald-300">{t('values.humanChainSubtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-cyan-200">
            {t('values.noOneAlone')}
          </span>
          <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-emerald-200">
            {t('values.speedSaves')}
          </span>
          <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-amber-200">
            {t('values.togetherRise')}
          </span>
        </div>
      </div>

      {/* Connected Human Chain visual */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
        {CHAIN_STEPS.map((role, idx) => (
          <React.Fragment key={role}>
            <div className="flex items-center gap-2 rounded-xl border border-cyan-500/25 bg-slate-900/90 px-3 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
              <span className="text-xs font-semibold text-slate-100">
                {t(`values.roles.${role}`)}
              </span>
            </div>
            {idx < CHAIN_STEPS.length - 1 && (
              <div
                aria-hidden="true"
                className="hidden h-0.5 flex-1 bg-gradient-to-r from-cyan-400/60 via-emerald-400/70 to-cyan-400/60 md:block"
              />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Animated Counters */}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Users className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            <span>{t('metrics.peopleHelped')}</span>
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-white">
            {metrics.peopleHelped.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <PackageCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            <span>{t('metrics.deliveriesCompleted')}</span>
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-300">
            {metrics.deliveriesCompleted}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <HeartHandshake className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            <span>{t('metrics.suppliesMoved')}</span>
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-cyan-200">
            {metrics.suppliesMoved.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <ShieldAlert className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <span>{t('metrics.activeAlerts')}</span>
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-amber-300">
            {metrics.activeAlerts}
          </p>
        </div>
      </div>
    </section>
  );
};

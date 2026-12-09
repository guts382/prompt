import React, { Component, Suspense, lazy, useState } from 'react';
import { ArrowRight, RadioTower, ShieldAlert } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { GLOBE_HUBS } from '../../data/chennaiSeed';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const LazyGlobe3D = lazy(() => import('./Globe3D'));

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const Globe2DFallback: React.FC<{ label: string }> = ({ label }) => (
  <div
    className="flex h-[320px] flex-col items-center justify-center rounded-2xl border border-cyan-500/20 bg-slate-950/70 p-4"
    role="img"
    aria-label={label}
  >
    <svg viewBox="0 0 320 220" className="h-56 w-full max-w-sm">
      <circle cx="160" cy="110" r="84" fill="#0b1b36" stroke="#22d3ee" strokeOpacity="0.35" />
      <ellipse cx="160" cy="110" rx="84" ry="32" fill="none" stroke="#22d3ee" strokeOpacity="0.2" />
      <ellipse cx="160" cy="110" rx="34" ry="84" fill="none" stroke="#22d3ee" strokeOpacity="0.2" />
      {GLOBE_HUBS.slice(1).map((hub, idx) => {
        const x = 95 + idx * 24;
        const y = 68 + (idx % 3) * 28;
        return (
          <g key={hub.id}>
            <line
              x1={x}
              y1={y}
              x2={175}
              y2={132}
              stroke="#10b981"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <circle cx={x} cy={y} r="4.5" fill={hub.kind === 'supplier' ? '#10b981' : '#22d3ee'} />
          </g>
        );
      })}
      <circle cx="175" cy="132" r="7" fill="#f43f5e" />
    </svg>
    <p className="text-xs font-medium text-cyan-200">{label}</p>
  </div>
);

interface HeroLandingProps {
  onOpenSos: () => void;
  onLaunchMission: () => void;
}

export const HeroLanding: React.FC<HeroLandingProps> = ({ onOpenSos, onLaunchMission }) => {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [prefer2D, setPrefer2D] = useState(false);

  const fallbackView = <Globe2DFallback label={t('hero.fallback2d')} />;

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      aria-labelledby="hero-heading"
      className="glass-panel relative overflow-hidden rounded-3xl p-6 shadow-glowCyan lg:p-8"
    >
      <div className="grid items-center gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-cyan-200">
            <RadioTower className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            <span>{t('hero.badge')}</span>
          </div>

          <h1
            id="hero-heading"
            className="font-display text-2xl font-bold leading-tight text-white sm:text-3xl lg:text-4xl"
          >
            {t('hero.title')}
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {t('hero.description')}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenSos}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-glowCyan transition hover:brightness-110"
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span>{t('hero.ctaPrimary')}</span>
            </button>

            <button
              type="button"
              onClick={onLaunchMission}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-slate-900/80 px-5 py-3 text-sm font-semibold text-cyan-100 transition hover:bg-slate-800"
            >
              <span>{t('hero.ctaSecondary')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative rounded-2xl border border-cyan-500/20 bg-slate-950/60 p-2">
            {reducedMotion || prefer2D ? (
              fallbackView
            ) : (
              <WebGLErrorBoundary fallback={fallbackView}>
                <Suspense fallback={fallbackView}>
                  <LazyGlobe3D />
                </Suspense>
              </WebGLErrorBoundary>
            )}
            <div className="mt-2 flex items-center justify-between px-2 pb-1 text-[11px] text-slate-400">
              <span>{t('values.humanChainSubtitle')}</span>
              <button
                type="button"
                onClick={() => setPrefer2D((v) => !v)}
                className="text-cyan-300 underline-offset-2 hover:underline"
              >
                {prefer2D ? '3D Globe' : '2D View'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};

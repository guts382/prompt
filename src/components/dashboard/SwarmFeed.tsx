import React, { useEffect, useState } from 'react';
import { ArrowRight, Bot, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { translateDynamicText } from '../../services/translationService';
import { DangerZone, SupportedLanguage, SwarmLogEntry } from '../../types/domain';

interface SwarmFeedProps {
  logs: SwarmLogEntry[];
  dangerZones: DangerZone[];
}

export const SwarmFeed: React.FC<SwarmFeedProps> = ({ logs, dangerZones }) => {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language as SupportedLanguage) || 'en';
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    if (lang === 'en') {
      setTranslatedMap({});
      return;
    }

    (async () => {
      const updates: Record<string, string> = {};
      await Promise.all(
        logs.slice(0, 12).map(async (entry) => {
          updates[entry.id] = await translateDynamicText(entry.summary, lang);
        })
      );
      if (active) setTranslatedMap(updates);
    })();

    return () => {
      active = false;
    };
  }, [logs, lang]);

  return (
    <section aria-labelledby="swarm-feed-heading" className="glass-panel flex flex-col gap-4 rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          <h2 id="swarm-feed-heading" className="font-display text-sm font-bold text-white">
            {t('agents.title')}
          </h2>
        </div>
        <span className="text-[11px] text-emerald-300">{logs.length} events</span>
      </div>

      {/* Active Flood Danger Alerts */}
      <div className="space-y-2" aria-live="polite">
        {dangerZones
          .filter((z) => z.active)
          .slice(0, 3)
          .map((zone) => (
            <div
              key={zone.id}
              className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-rose-100">{zone.name}</p>
                  <p className="text-[11px] text-rose-200/80">
                    {zone.rainfallMm} mm/hr · {zone.floodDepthCm} cm water
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-rose-500/25 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-200">
                {zone.severity}
              </span>
            </div>
          ))}
      </div>

      {/* Inter-agent conversation stream */}
      <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
        {logs.map((entry) => {
          const text = translatedMap[entry.id] ?? entry.summary;
          return (
            <article
              key={entry.id}
              className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                <div className="flex items-center gap-1 font-semibold text-cyan-300">
                  <span>{t(`agents.names.${entry.fromAgent}`)}</span>
                  <ArrowRight className="h-3 w-3 text-slate-500" aria-hidden="true" />
                  <span className="text-emerald-300">
                    {entry.toAgent === 'all' ? 'Swarm' : t(`agents.names.${entry.toAgent}`)}
                  </span>
                </div>
                <time className="text-slate-400" dateTime={entry.timestamp}>
                  {new Date(entry.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </time>
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-100">{text}</p>
              {entry.detail && <p className="mt-1 text-[11px] text-slate-400">{entry.detail}</p>}
            </article>
          );
        })}
      </div>
    </section>
  );
};

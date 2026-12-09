import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Navigation, Package, Truck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { translateDynamicText } from '../../services/translationService';
import { OrderStatus, ReliefOrder, SupportedLanguage } from '../../types/domain';
import { StateBanner } from '../common/StateBanner';

interface OrderTimelineProps {
  orders: ReliefOrder[];
  onMarkDelivered: (orderId: string) => void;
}

const STEPS: OrderStatus[] = ['Requested', 'Matched', 'In transit', 'Delivered'];

export const OrderTimeline: React.FC<OrderTimelineProps> = ({ orders, onMarkDelivered }) => {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language as SupportedLanguage) || 'en';
  const [translatedExplanations, setTranslatedExplanations] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    if (lang === 'en') {
      setTranslatedExplanations({});
      return;
    }

    (async () => {
      const next: Record<string, string> = {};
      await Promise.all(
        orders.map(async (order) => {
          if (order.aiExplanation) {
            next[order.id] = await translateDynamicText(order.aiExplanation, lang);
          }
        })
      );
      if (active) setTranslatedExplanations(next);
    })();

    return () => {
      active = false;
    };
  }, [orders, lang]);

  return (
    <section aria-labelledby="orders-timeline-heading" className="glass-panel rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5 text-cyan-300" aria-hidden="true" />
          <h2 id="orders-timeline-heading" className="font-display text-base font-bold text-white">
            {t('orders.title')}
          </h2>
        </div>
        <span className="text-xs text-slate-300">
          {orders.length} active / completed orders
        </span>
      </div>

      {orders.length === 0 ? (
        <StateBanner kind="empty" message={t('status.emptyOrders')} />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const currentIdx = STEPS.indexOf(order.status);
            const explanation = translatedExplanations[order.id] ?? order.aiExplanation;

            return (
              <article
                key={order.id}
                className="rounded-xl border border-slate-800 bg-slate-900/75 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">
                        {order.quantity} × {t(`orders.categories.${order.category}`)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          order.urgency === 'critical'
                            ? 'bg-rose-500/20 text-rose-200'
                            : order.urgency === 'high'
                              ? 'bg-amber-500/20 text-amber-200'
                              : 'bg-cyan-500/20 text-cyan-200'
                        }`}
                      >
                        {t(`orders.urgency.${order.urgency}`)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">
                      {order.locationName} · {order.requesterName}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {order.etaMinutes !== null && order.status !== 'Delivered' && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-cyan-200">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('orders.eta')}: {order.etaMinutes}m
                      </span>
                    )}
                    {order.riskScore !== null && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-emerald-200">
                        <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('orders.risk')}: {order.riskScore}/100
                      </span>
                    )}
                    {order.status !== 'Delivered' && (
                      <button
                        type="button"
                        onClick={() => onMarkDelivered(order.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('actions.markDelivered')}
                      </button>
                    )}
                  </div>
                </div>

                {/* Status Progress Pipeline */}
                <ol
                  aria-label={`Order ${order.id} progress`}
                  className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"
                >
                  {STEPS.map((step, idx) => {
                    const completed = idx <= currentIdx;
                    return (
                      <li
                        key={step}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                          completed
                            ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
                            : 'border-slate-800 bg-slate-950/60 text-slate-400'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            completed ? 'bg-emerald-400' : 'bg-slate-600'
                          }`}
                        />
                        <span>{t(`orders.statuses.${step}`)}</span>
                      </li>
                    );
                  })}
                </ol>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-300">
                  {order.supplierName && (
                    <span>
                      <strong className="text-slate-200">{t('orders.supplier')}:</strong>{' '}
                      {order.supplierName}
                    </span>
                  )}
                  {order.vehicleCallsign && (
                    <span className="inline-flex items-center gap-1">
                      <Truck className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                      <strong className="text-slate-200">{t('orders.vehicle')}:</strong>{' '}
                      {order.vehicleCallsign}
                    </span>
                  )}
                </div>

                {explanation && (
                  <p className="mt-2 rounded-lg border border-cyan-500/15 bg-slate-950/60 px-3 py-2 text-xs text-cyan-100">
                    {explanation}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

import React from 'react';
import { Phone, Warehouse } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Supplier } from '../../types/domain';

interface SupplierDirectoryProps {
  suppliers: Supplier[];
}

export const SupplierDirectory: React.FC<SupplierDirectoryProps> = ({ suppliers }) => {
  const { t } = useTranslation();

  return (
    <section aria-labelledby="suppliers-heading" className="glass-panel rounded-2xl p-5">
      <div className="mb-4 flex items-center gap-2">
        <Warehouse className="h-5 w-5 text-emerald-300" aria-hidden="true" />
        <h2 id="suppliers-heading" className="font-display text-base font-bold text-white">
          {t('nav.suppliers')}
        </h2>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {suppliers.map((sup) => (
          <article
            key={sup.id}
            className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white">{sup.name}</h3>
                <p className="text-slate-400">{sup.area}</p>
              </div>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-200">
                {sup.source === 'places' ? 'Google Places' : 'Verified Hub'}
              </span>
            </div>

            <dl className="mt-3 grid grid-cols-5 gap-1.5 text-center">
              {(['water', 'food', 'medicine', 'blankets', 'fuel'] as const).map((cat) => (
                <div key={cat} className="rounded-lg bg-slate-950/75 p-1.5">
                  <dt className="text-[10px] capitalize text-slate-400">{cat}</dt>
                  <dd className="font-semibold text-cyan-200">{sup.inventory[cat]}</dd>
                </div>
              ))}
            </dl>

            <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-400">
              <Phone className="h-3 w-3 text-cyan-300" aria-hidden="true" />
              {sup.contactPhone}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
};

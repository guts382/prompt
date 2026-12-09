import React from 'react';
import { Heart, Shield, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const MoralValuesBar: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div className="glass-panel flex items-center gap-3 rounded-xl px-4 py-3">
        <Heart className="h-5 w-5 text-rose-300" aria-hidden="true" />
        <span className="text-sm font-semibold text-slate-100">{t('values.noOneAlone')}</span>
      </div>
      <div className="glass-panel flex items-center gap-3 rounded-xl px-4 py-3">
        <Zap className="h-5 w-5 text-amber-300" aria-hidden="true" />
        <span className="text-sm font-semibold text-slate-100">{t('values.speedSaves')}</span>
      </div>
      <div className="glass-panel flex items-center gap-3 rounded-xl px-4 py-3">
        <Shield className="h-5 w-5 text-emerald-300" aria-hidden="true" />
        <span className="text-sm font-semibold text-slate-100">{t('values.togetherRise')}</span>
      </div>
    </div>
  );
};

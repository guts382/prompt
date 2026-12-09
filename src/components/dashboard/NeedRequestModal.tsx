import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { validateNeedRequest } from '../../services/sanitize';
import { NeedRequestInput, SupplyCategory, UrgencyLevel } from '../../types/domain';

interface NeedRequestModalProps {
  open: boolean;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (input: NeedRequestInput) => Promise<void>;
}

export const NeedRequestModal: React.FC<NeedRequestModalProps> = ({
  open,
  submitting,
  onClose,
  onSubmit
}) => {
  const { t } = useTranslation();
  const [requesterName, setRequesterName] = useState('Velachery Community Desk');
  const [category, setCategory] = useState<SupplyCategory>('water');
  const [quantity, setQuantity] = useState('200');
  const [locationName, setLocationName] = useState('Velachery Flood Zone, Chennai');
  const [urgency, setUrgency] = useState<UrgencyLevel>('critical');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const validated = validateNeedRequest({
        requesterName,
        category,
        quantity: Number(quantity),
        locationName,
        urgency,
        notes
      });
      await onSubmit(validated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please check all fields and try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sos-modal-title"
    >
      <div className="glass-panel w-full max-w-lg rounded-2xl p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-rose-300" aria-hidden="true" />
            <div>
              <h2 id="sos-modal-title" className="font-display text-lg font-bold text-white">
                {t('form.title')}
              </h2>
              <p className="mt-0.5 text-xs text-slate-300">{t('form.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('actions.close')}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">{t('form.quickPresets')}:</span>
          <button
            type="button"
            onClick={() => {
              setCategory('water');
              setQuantity('200');
              setLocationName('Velachery Flood Zone, Chennai');
              setUrgency('critical');
            }}
            className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20"
          >
            {t('form.presetWater')}
          </button>
          <button
            type="button"
            onClick={() => {
              setCategory('medicine');
              setQuantity('80');
              setLocationName('Adyar River Bank Zone, Chennai');
              setUrgency('high');
            }}
            className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20"
          >
            {t('form.presetMedicine')}
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="sos-requester" className="mb-1 block text-xs font-medium text-slate-200">
              {t('form.requesterLabel')}
            </label>
            <input
              id="sos-requester"
              type="text"
              required
              value={requesterName}
              onChange={(e) => setRequesterName(e.target.value)}
              placeholder={t('form.requesterPlaceholder')}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sos-category" className="mb-1 block text-xs font-medium text-slate-200">
                {t('form.categoryLabel')}
              </label>
              <select
                id="sos-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SupplyCategory)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              >
                <option value="water">{t('orders.categories.water')}</option>
                <option value="food">{t('orders.categories.food')}</option>
                <option value="medicine">{t('orders.categories.medicine')}</option>
                <option value="blankets">{t('orders.categories.blankets')}</option>
                <option value="fuel">{t('orders.categories.fuel')}</option>
              </select>
            </div>

            <div>
              <label htmlFor="sos-quantity" className="mb-1 block text-xs font-medium text-slate-200">
                {t('form.quantityLabel')}
              </label>
              <input
                id="sos-quantity"
                type="number"
                min={1}
                max={10000}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sos-location" className="mb-1 block text-xs font-medium text-slate-200">
                {t('form.locationLabel')}
              </label>
              <input
                id="sos-location"
                type="text"
                required
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder={t('form.locationPlaceholder')}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label htmlFor="sos-urgency" className="mb-1 block text-xs font-medium text-slate-200">
                {t('form.urgencyLabel')}
              </label>
              <select
                id="sos-urgency"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              >
                <option value="critical">{t('orders.urgency.critical')}</option>
                <option value="high">{t('orders.urgency.high')}</option>
                <option value="normal">{t('orders.urgency.normal')}</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="sos-notes" className="mb-1 block text-xs font-medium text-slate-200">
              {t('form.notesLabel')}
            </label>
            <textarea
              id="sos-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('form.notesPlaceholder')}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              {t('actions.cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-2 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-60"
            >
              {submitting ? 'Dispatching...' : t('actions.submitRequest')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

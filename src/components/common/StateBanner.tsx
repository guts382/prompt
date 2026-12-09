import React from 'react';
import { HeartHandshake, Info, WifiOff } from 'lucide-react';

interface StateBannerProps {
  kind: 'empty' | 'error' | 'offline';
  message: string;
}

export const StateBanner: React.FC<StateBannerProps> = ({ kind, message }) => {
  const styles =
    kind === 'offline'
      ? 'border-amber-400/35 bg-amber-500/10 text-amber-100'
      : kind === 'error'
        ? 'border-cyan-400/35 bg-cyan-500/10 text-cyan-100'
        : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100';

  const Icon = kind === 'offline' ? WifiOff : kind === 'error' ? Info : HeartHandshake;

  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${styles}`}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
};

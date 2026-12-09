import React from 'react';

interface SkeletonCardProps {
  label?: string;
  heightClass?: string;
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({
  label = 'Loading...',
  heightClass = 'h-40'
}) => (
  <div
    role="status"
    aria-label={label}
    className={`glass-panel animate-pulse rounded-2xl p-4 ${heightClass}`}
  >
    <div className="h-4 w-1/3 rounded bg-slate-700/70" />
    <div className="mt-3 h-3 w-2/3 rounded bg-slate-800/80" />
    <div className="mt-4 h-20 w-full rounded-xl bg-slate-800/60" />
  </div>
);

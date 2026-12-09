export type HelplineCategory =
  | 'erss'
  | 'police'
  | 'fire'
  | 'medical'
  | 'women'
  | 'child'
  | 'disaster'
  | 'highway'
  | 'cyber';

export interface HelplineItem {
  id: string;
  category: HelplineCategory;
  primaryNumber: string;
  secondaryNumber?: string;
  telHref: string;
  featured?: boolean;
  accentClass: string;
  badgeClass: string;
  i18nKey: string;
}

export const INDIA_HELPLINES: HelplineItem[] = [
  {
    id: 'hl-erss',
    category: 'erss',
    primaryNumber: '112',
    telHref: 'tel:112',
    featured: true,
    accentClass: 'border-rose-400/60 bg-rose-500/15',
    badgeClass: 'border-rose-400/40 bg-rose-500/25 text-rose-100',
    i18nKey: 'erss'
  },
  {
    id: 'hl-police',
    category: 'police',
    primaryNumber: '100',
    secondaryNumber: '112',
    telHref: 'tel:100',
    accentClass: 'border-sky-400/35 bg-sky-500/10',
    badgeClass: 'border-sky-400/35 bg-sky-500/20 text-sky-100',
    i18nKey: 'police'
  },
  {
    id: 'hl-fire',
    category: 'fire',
    primaryNumber: '101',
    secondaryNumber: '112',
    telHref: 'tel:101',
    accentClass: 'border-orange-400/35 bg-orange-500/10',
    badgeClass: 'border-orange-400/35 bg-orange-500/20 text-orange-100',
    i18nKey: 'fire'
  },
  {
    id: 'hl-medical',
    category: 'medical',
    primaryNumber: '108',
    secondaryNumber: '102',
    telHref: 'tel:108',
    accentClass: 'border-emerald-400/35 bg-emerald-500/10',
    badgeClass: 'border-emerald-400/35 bg-emerald-500/20 text-emerald-100',
    i18nKey: 'medical'
  },
  {
    id: 'hl-women',
    category: 'women',
    primaryNumber: '1091',
    telHref: 'tel:1091',
    accentClass: 'border-fuchsia-400/35 bg-fuchsia-500/10',
    badgeClass: 'border-fuchsia-400/35 bg-fuchsia-500/20 text-fuchsia-100',
    i18nKey: 'women'
  },
  {
    id: 'hl-child',
    category: 'child',
    primaryNumber: '1098',
    telHref: 'tel:1098',
    accentClass: 'border-amber-400/35 bg-amber-500/10',
    badgeClass: 'border-amber-400/35 bg-amber-500/20 text-amber-100',
    i18nKey: 'child'
  },
  {
    id: 'hl-disaster',
    category: 'disaster',
    primaryNumber: '1077',
    telHref: 'tel:1077',
    accentClass: 'border-cyan-400/35 bg-cyan-500/10',
    badgeClass: 'border-cyan-400/35 bg-cyan-500/20 text-cyan-100',
    i18nKey: 'disaster'
  },
  {
    id: 'hl-highway',
    category: 'highway',
    primaryNumber: '1033',
    telHref: 'tel:1033',
    accentClass: 'border-teal-400/35 bg-teal-500/10',
    badgeClass: 'border-teal-400/35 bg-teal-500/20 text-teal-100',
    i18nKey: 'highway'
  },
  {
    id: 'hl-cyber',
    category: 'cyber',
    primaryNumber: '1930',
    telHref: 'tel:1930',
    accentClass: 'border-indigo-400/35 bg-indigo-500/10',
    badgeClass: 'border-indigo-400/35 bg-indigo-500/20 text-indigo-100',
    i18nKey: 'cyber'
  }
];

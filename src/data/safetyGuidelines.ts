export type SafetyPhase = 'before' | 'during' | 'after';
export type SafetyPriority = 'critical' | 'important';
export type SafetyIconKey =
  | 'kit'
  | 'map'
  | 'phone'
  | 'radio'
  | 'package'
  | 'mountain'
  | 'car'
  | 'zap'
  | 'power'
  | 'footprints'
  | 'droplets'
  | 'alert'
  | 'shield'
  | 'glass'
  | 'sos'
  | 'utensils'
  | 'wrench'
  | 'trash'
  | 'plug'
  | 'sparkles'
  | 'home';

export interface SafetyTip {
  id: string;
  phase: SafetyPhase;
  priority: SafetyPriority;
  icon: SafetyIconKey;
  i18nKey: string;
}

export const NDMA_FLOOD_GUIDELINES: Record<SafetyPhase, SafetyTip[]> = {
  before: [
    { id: 'bf-1', phase: 'before', priority: 'critical', icon: 'kit', i18nKey: 'before.kit' },
    { id: 'bf-2', phase: 'before', priority: 'critical', icon: 'map', i18nKey: 'before.route' },
    { id: 'bf-3', phase: 'before', priority: 'critical', icon: 'phone', i18nKey: 'before.phones' },
    { id: 'bf-4', phase: 'before', priority: 'important', icon: 'radio', i18nKey: 'before.alerts' },
    { id: 'bf-5', phase: 'before', priority: 'important', icon: 'package', i18nKey: 'before.valuables' }
  ],
  during: [
    { id: 'dr-1', phase: 'during', priority: 'critical', icon: 'mountain', i18nKey: 'during.higherGround' },
    { id: 'dr-2', phase: 'during', priority: 'critical', icon: 'car', i18nKey: 'during.noWalkDrive' },
    { id: 'dr-3', phase: 'during', priority: 'critical', icon: 'zap', i18nKey: 'during.powerLines' },
    { id: 'dr-4', phase: 'during', priority: 'critical', icon: 'power', i18nKey: 'during.switchOff' },
    { id: 'dr-5', phase: 'during', priority: 'important', icon: 'footprints', i18nKey: 'during.useStick' },
    { id: 'dr-6', phase: 'during', priority: 'important', icon: 'droplets', i18nKey: 'during.avoidContact' },
    { id: 'dr-7', phase: 'during', priority: 'critical', icon: 'alert', i18nKey: 'during.drains' },
    { id: 'dr-8', phase: 'during', priority: 'critical', icon: 'shield', i18nKey: 'during.children' },
    { id: 'dr-9', phase: 'during', priority: 'critical', icon: 'glass', i18nKey: 'during.boiledWater' },
    { id: 'dr-10', phase: 'during', priority: 'critical', icon: 'sos', i18nKey: 'during.trapped' }
  ],
  after: [
    { id: 'af-1', phase: 'after', priority: 'critical', icon: 'utensils', i18nKey: 'after.food' },
    { id: 'af-2', phase: 'after', priority: 'critical', icon: 'wrench', i18nKey: 'after.electrician' },
    { id: 'af-3', phase: 'after', priority: 'critical', icon: 'trash', i18nKey: 'after.debris' },
    { id: 'af-4', phase: 'after', priority: 'important', icon: 'plug', i18nKey: 'after.appliances' },
    { id: 'af-5', phase: 'after', priority: 'important', icon: 'sparkles', i18nKey: 'after.disinfect' },
    { id: 'af-6', phase: 'after', priority: 'critical', icon: 'home', i18nKey: 'after.returnSafe' }
  ]
};

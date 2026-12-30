import { CombatStatKey, PrimaryStatKey, SebnemId, TalismanId } from '../types/game';

export const TALISMAN_MAX_LEVEL = 300;
export const SEBNEM_MAX_LEVEL = 300;

export interface RelicStatScaling {
  stat: CombatStatKey | PrimaryStatKey;
  perLevel: number;
  baseAtLv1: number;
}

export interface TalismanDef {
  id: TalismanId;
  name: string;
  desc: string;
  color: string;
  accentBg: string;
  unlockCost: number;
  baseUpgradeCost: number;
  costGrowth: number;
  bonuses: RelicStatScaling[];
}

export interface SebnemDef {
  id: SebnemId;
  name: string;
  desc: string;
  color: string;
  accentBg: string;
  unlockCost: number;
  baseUpgradeCost: number;
  costGrowth: number;
  bonuses: RelicStatScaling[];
}

export const TALISMAN_ORDER: TalismanId[] = [
  'fire',
  'earth',
  'ice',
  'wind',
  'lightning',
  'dark',
];

export const TALISMAN_DEFS: Record<TalismanId, TalismanDef> = {
  fire: {
    id: 'fire',
    name: 'Ateş Tılsımı',
    desc: 'Saldırı hasarını ve Güç değerini kalıcı olarak yükseltir.',
    color: '#f97316',
    accentBg: 'bg-orange-950/35',
    unlockCost: 15_000,
    baseUpgradeCost: 2_000,
    costGrowth: 1.092,
    bonuses: [
      { stat: 'bonusDamagePct', baseAtLv1: 4, perLevel: 0.85 },
      { stat: 'str', baseAtLv1: 4, perLevel: 1.5 },
    ],
  },
  earth: {
    id: 'earth',
    name: 'Toprak Tılsımı',
    desc: 'Maksimum can ve Dayanıklılık ile sarsılmaz bir savunma sağlar.',
    color: '#84cc16',
    accentBg: 'bg-lime-950/30',
    unlockCost: 16_000,
    baseUpgradeCost: 2_100,
    costGrowth: 1.092,
    bonuses: [
      { stat: 'maxHpFlat', baseAtLv1: 180, perLevel: 55 },
      { stat: 'vit', baseAtLv1: 4, perLevel: 1.5 },
    ],
  },
  ice: {
    id: 'ice',
    name: 'Buz Tılsımı',
    desc: 'Zırh ve kaçınma oranını artırarak alınan darbeleri kırar.',
    color: '#38bdf8',
    accentBg: 'bg-sky-950/35',
    unlockCost: 18_000,
    baseUpgradeCost: 2_250,
    costGrowth: 1.092,
    bonuses: [
      { stat: 'armorFlat', baseAtLv1: 22, perLevel: 6.5 },
      { stat: 'dodgePct', baseAtLv1: 1.2, perLevel: 0.16 },
    ],
  },
  wind: {
    id: 'wind',
    name: 'Rüzgar Tılsımı',
    desc: 'Saldırı hızını ve Çevikliği yükselterek temponu uçurur.',
    color: '#2dd4bf',
    accentBg: 'bg-teal-950/35',
    unlockCost: 22_000,
    baseUpgradeCost: 2_600,
    costGrowth: 1.093,
    bonuses: [
      { stat: 'attackSpeedPct', baseAtLv1: 4, perLevel: 0.45 },
      { stat: 'agi', baseAtLv1: 4, perLevel: 1.5 },
    ],
  },
  lightning: {
    id: 'lightning',
    name: 'Yıldırım Tılsımı',
    desc: 'Kritik vurma ihtimalini ve kritik hasar çarpanını güçlendirir.',
    color: '#facc15',
    accentBg: 'bg-yellow-950/30',
    unlockCost: 28_000,
    baseUpgradeCost: 3_100,
    costGrowth: 1.094,
    bonuses: [
      { stat: 'critChance', baseAtLv1: 2.0, perLevel: 0.24 },
      { stat: 'critDamage', baseAtLv1: 10, perLevel: 1.5 },
    ],
  },
  dark: {
    id: 'dark',
    name: 'Karanlık Tılsımı',
    desc: 'Yetenek hasarını ve can çalma etkisini besleyen kadim mühür.',
    color: '#c084fc',
    accentBg: 'bg-purple-950/35',
    unlockCost: 35_000,
    baseUpgradeCost: 3_600,
    costGrowth: 1.095,
    bonuses: [
      { stat: 'skillDamagePct', baseAtLv1: 5, perLevel: 1.05 },
      { stat: 'lifestealPct', baseAtLv1: 0.8, perLevel: 0.12 },
    ],
  },
};

export const SEBNEM_ORDER: SebnemId[] = [
  'green',
  'yellow',
  'red',
  'pink',
  'blue',
  'white',
];

export const SEBNEM_DEFS: Record<SebnemId, SebnemDef> = {
  green: {
    id: 'green',
    name: 'Yeşil Şebnem',
    desc: 'Büyü direnci ve çelik zırh kazandırarak hayatta kalmanı sağlar.',
    color: '#10b981',
    accentBg: 'bg-emerald-950/35',
    unlockCost: 20_000,
    baseUpgradeCost: 2_800,
    costGrowth: 1.093,
    bonuses: [
      { stat: 'armorFlat', baseAtLv1: 28, perLevel: 8 },
      { stat: 'maxHpFlat', baseAtLv1: 160, perLevel: 42 },
    ],
  },
  yellow: {
    id: 'yellow',
    name: 'Sarı Şebnem',
    desc: 'Sinirlerini keskinleştirir; saldırı hızını sürekli artırır.',
    color: '#fbbf24',
    accentBg: 'bg-amber-950/35',
    unlockCost: 24_000,
    baseUpgradeCost: 3_000,
    costGrowth: 1.093,
    bonuses: [
      { stat: 'attackSpeedPct', baseAtLv1: 5, perLevel: 0.55 },
      { stat: 'agi', baseAtLv1: 3, perLevel: 1.1 },
    ],
  },
  red: {
    id: 'red',
    name: 'Kırmızı Şebnem',
    desc: 'Kanını kaynatır; kritik vuruş şansını belirgin şekilde yükseltir.',
    color: '#f43f5e',
    accentBg: 'bg-rose-950/35',
    unlockCost: 26_000,
    baseUpgradeCost: 3_200,
    costGrowth: 1.094,
    bonuses: [
      { stat: 'critChance', baseAtLv1: 2.5, perLevel: 0.28 },
    ],
  },
  pink: {
    id: 'pink',
    name: 'Pembe Şebnem',
    desc: 'Kritik vuruşlarının yıkıcı etkisini devasa boyutlara taşır.',
    color: '#f472b6',
    accentBg: 'bg-pink-950/35',
    unlockCost: 30_000,
    baseUpgradeCost: 3_400,
    costGrowth: 1.094,
    bonuses: [
      { stat: 'critDamage', baseAtLv1: 14, perLevel: 1.75 },
    ],
  },
  blue: {
    id: 'blue',
    name: 'Mavi Şebnem',
    desc: 'Hem fiziksel saldırı hem de yetenek hasarını birlikte güçlendirir.',
    color: '#60a5fa',
    accentBg: 'bg-blue-950/35',
    unlockCost: 34_000,
    baseUpgradeCost: 3_800,
    costGrowth: 1.095,
    bonuses: [
      { stat: 'bonusDamagePct', baseAtLv1: 5, perLevel: 0.9 },
      { stat: 'skillDamagePct', baseAtLv1: 5, perLevel: 0.95 },
    ],
  },
  white: {
    id: 'white',
    name: 'Beyaz Şebnem',
    desc: 'Saf şans iksiri: EXP, Altın ve Eşya Düşürme oranını büyütür.',
    color: '#e2e8f0',
    accentBg: 'bg-slate-800/45',
    unlockCost: 42_000,
    baseUpgradeCost: 4_500,
    costGrowth: 1.096,
    bonuses: [
      { stat: 'expBonusPct', baseAtLv1: 8, perLevel: 1.15 },
      { stat: 'goldBonusPct', baseAtLv1: 8, perLevel: 1.2 },
      { stat: 'itemDropPct', baseAtLv1: 5, perLevel: 0.65 },
    ],
  },
};

export function getRelicPrestigeMultiplier(prestigeCount = 0): number {
  return Math.pow(1.45, Math.max(0, prestigeCount));
}

export function getRelicPrestigeCost(
  def: { unlockCost: number; baseUpgradeCost: number; costGrowth: number },
  prestigeCount = 0
): number {
  return Math.round(def.unlockCost * 35 * Math.pow(2.4, Math.max(0, prestigeCount)));
}

export function getRelicBonusValue(
  bonus: RelicStatScaling,
  level: number,
  prestigeCount = 0
): number {
  if (level <= 0 && prestigeCount <= 0) return 0;
  const effectiveLv = Math.max(1, level);
  const raw =
    (bonus.baseAtLv1 + (effectiveLv - 1) * bonus.perLevel) *
    getRelicPrestigeMultiplier(prestigeCount);
  const needsDecimal =
    bonus.stat === 'critChance' ||
    bonus.stat === 'lifestealPct' ||
    bonus.stat === 'dodgePct' ||
    bonus.stat === 'attackSpeedPct';
  return needsDecimal ? Number(raw.toFixed(1)) : Math.round(raw);
}

export function getSingleRelicUpgradeCost(
  def: { unlockCost: number; baseUpgradeCost: number; costGrowth: number },
  currentLevel: number,
  prestigeCount = 0
): number {
  const pMult = Math.pow(2.05, Math.max(0, prestigeCount));
  if (currentLevel <= 0) return Math.round(def.unlockCost * pMult);
  return Math.round(def.baseUpgradeCost * Math.pow(def.costGrowth, currentLevel - 1) * pMult);
}

export function getBulkRelicUpgradeCost(
  def: { unlockCost: number; baseUpgradeCost: number; costGrowth: number },
  currentLevel: number,
  steps: number,
  maxLevel: number,
  prestigeCount = 0
): { cost: number; actualSteps: number } {
  const targetSteps = Math.max(0, Math.min(steps, maxLevel - currentLevel));
  let total = 0;
  for (let i = 0; i < targetSteps; i++) {
    total += getSingleRelicUpgradeCost(def, currentLevel + i, prestigeCount);
  }
  return { cost: total, actualSteps: targetSteps };
}

export function getMaxAffordableRelicSteps(
  def: { unlockCost: number; baseUpgradeCost: number; costGrowth: number },
  currentLevel: number,
  gold: number,
  maxLevel: number,
  prestigeCount = 0
): { cost: number; actualSteps: number } {
  let total = 0;
  let steps = 0;
  while (currentLevel + steps < maxLevel) {
    const nextCost = getSingleRelicUpgradeCost(def, currentLevel + steps, prestigeCount);
    if (total + nextCost > gold) break;
    total += nextCost;
    steps += 1;
  }
  return { cost: total, actualSteps: steps };
}


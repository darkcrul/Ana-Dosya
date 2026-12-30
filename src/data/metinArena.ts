import { PlayerProgress } from '../types/game';

export type MetinStoneId =
  | 'uzuntu'
  | 'karanlik'
  | 'kiskanclik'
  | 'ruh'
  | 'golge'
  | 'olum'
  | 'katil'
  | 'pung_ma'
  | 'jeon_un'
  | 'kozmik';

export type MetinLootFocus = 'balanced' | 'smith' | 'metin2' | 'essence';

export interface MetinArenaState {
  stoneId: MetinStoneId;
  level: number;
  multiplier: number; // 1, 5, 10, ..., 100
  focus: MetinLootFocus;
  totalShattered: number;
  bestBurstDps: number;
}

export interface MetinStoneDef {
  id: MetinStoneId;
  name: string;
  defaultLevel: number;
  primaryColor: string;
  glowColor: string;
  coreColor: string;
  hpScale: number;
  rewardScale: number;
  specialty: string;
}

export const METIN_MULTIPLIERS: number[] = [
  1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100,
];

export const METIN_MIN_LEVEL = 10;
export const METIN_MAX_LEVEL = 1000;

export const METIN_FOCUS_DEFS: Array<{ id: MetinLootFocus; label: string; desc: string; color: string }> = [
  { id: 'balanced', label: 'Dengeli', desc: 'Tüm materyaller eşit oranda düşer.', color: '#fbbf24' },
  { id: 'smith', label: 'Demirci', desc: 'Demir, Deri, Büyü Özü, Toz ve Kadim +%60.', color: '#38bdf8' },
  { id: 'metin2', label: 'Metin2', desc: 'Cor Draconis, Biyolog Özütü ve Monster Stone +%70.', color: '#34d399' },
  { id: 'essence', label: 'Öz Avı', desc: 'Kader Özü ve Ruh Özü +%75.', color: '#c084fc' },
];

export const METIN_STONE_DEFS: MetinStoneDef[] = [
  {
    id: 'uzuntu',
    name: 'Üzüntü Metini',
    defaultLevel: 10,
    primaryColor: '#78716c',
    glowColor: '#f59e0b',
    coreColor: '#fde68a',
    hpScale: 1.0,
    rewardScale: 1.0,
    specialty: 'Altın & Demir',
  },
  {
    id: 'karanlik',
    name: 'Karanlık Metini',
    defaultLevel: 25,
    primaryColor: '#4c1d95',
    glowColor: '#a855f7',
    coreColor: '#e9d5ff',
    hpScale: 1.25,
    rewardScale: 1.22,
    specialty: 'Deri & Toz',
  },
  {
    id: 'kiskanclik',
    name: 'Kıskançlık Metini',
    defaultLevel: 45,
    primaryColor: '#14532d',
    glowColor: '#22c55e',
    coreColor: '#bbf7d0',
    hpScale: 1.5,
    rewardScale: 1.48,
    specialty: 'Büyü Özü & Toz',
  },
  {
    id: 'ruh',
    name: 'Ruh Metini',
    defaultLevel: 65,
    primaryColor: '#1e3a8a',
    glowColor: '#38bdf8',
    coreColor: '#bae6fd',
    hpScale: 1.85,
    rewardScale: 1.8,
    specialty: 'Ruh Özü & Cor',
  },
  {
    id: 'golge',
    name: 'Gölge Metini',
    defaultLevel: 85,
    primaryColor: '#312e81',
    glowColor: '#818cf8',
    coreColor: '#c7d2fe',
    hpScale: 2.3,
    rewardScale: 2.15,
    specialty: 'Efsun & Biyolog',
  },
  {
    id: 'olum',
    name: 'Ölüm Metini',
    defaultLevel: 105,
    primaryColor: '#7f1d1d',
    glowColor: '#f87171',
    coreColor: '#fecaca',
    hpScale: 2.8,
    rewardScale: 2.6,
    specialty: 'Kadim Parça',
  },
  {
    id: 'katil',
    name: 'Katil Metini',
    defaultLevel: 130,
    primaryColor: '#881337',
    glowColor: '#fb7185',
    coreColor: '#ffe4e6',
    hpScale: 3.5,
    rewardScale: 3.2,
    specialty: 'Monster Stone & Cor',
  },
  {
    id: 'pung_ma',
    name: 'Pung-Ma Metini',
    defaultLevel: 160,
    primaryColor: '#78350f',
    glowColor: '#fbbf24',
    coreColor: '#fef3c7',
    hpScale: 4.5,
    rewardScale: 4.0,
    specialty: 'Kader & Ruh Özü',
  },
  {
    id: 'jeon_un',
    name: 'Jeon-Un Metini',
    defaultLevel: 195,
    primaryColor: '#581c87',
    glowColor: '#e879f9',
    coreColor: '#fae8ff',
    hpScale: 6.0,
    rewardScale: 5.2,
    specialty: 'Tüm Endgame Özler',
  },
  {
    id: 'kozmik',
    name: 'Kıyamet Metini',
    defaultLevel: 240,
    primaryColor: '#0e7490',
    glowColor: '#22d3ee',
    coreColor: '#cffafe',
    hpScale: 8.2,
    rewardScale: 7.0,
    specialty: 'Kozmik Yağmur',
  },
];

export function getMetinStoneDef(id: MetinStoneId): MetinStoneDef {
  return METIN_STONE_DEFS.find((s) => s.id === id) ?? METIN_STONE_DEFS[0];
}

export function ensureMetinArenaState(player: Pick<PlayerProgress, 'metinArena' | 'level'>): MetinArenaState {
  const existing = player.metinArena;
  const fallbackLevel = Math.max(METIN_MIN_LEVEL, Math.min(METIN_MAX_LEVEL, Math.round((player.level || 10) / 5) * 5));
  if (!existing) {
    const match =
      [...METIN_STONE_DEFS].reverse().find((s) => s.defaultLevel <= fallbackLevel) ?? METIN_STONE_DEFS[0];
    return {
      stoneId: match.id,
      level: fallbackLevel,
      multiplier: 1,
      focus: 'balanced',
      totalShattered: 0,
      bestBurstDps: 0,
    };
  }
  const validMult = METIN_MULTIPLIERS.includes(existing.multiplier) ? existing.multiplier : 1;
  return {
    stoneId: METIN_STONE_DEFS.some((s) => s.id === existing.stoneId) ? existing.stoneId : 'uzuntu',
    level: Math.max(METIN_MIN_LEVEL, Math.min(METIN_MAX_LEVEL, Math.round(existing.level || 10))),
    multiplier: validMult,
    focus: METIN_FOCUS_DEFS.some((f) => f.id === existing.focus) ? existing.focus : 'balanced',
    totalShattered: Math.max(0, Math.floor(existing.totalShattered || 0)),
    bestBurstDps: Math.max(0, Math.floor(existing.bestBurstDps || 0)),
  };
}

export function getSingleMetinHp(stone: MetinStoneDef, level: number): number {
  const lv = Math.max(METIN_MIN_LEVEL, Math.min(METIN_MAX_LEVEL, level));
  // Smooth curve so low-level heroes feel strong at Sv.10-45 and endgame +30/★12 heroes are challenged at Sv.200-300
  const base = 1800 + Math.pow(lv, 2.35) * 4.2 + Math.pow(1.036, Math.max(0, lv - 60)) * 8500;
  return Math.max(1500, Math.round(base * stone.hpScale));
}

export function getStackedMetinHp(stone: MetinStoneDef, level: number, multiplier: number): number {
  const m = Math.max(1, Math.min(100, multiplier));
  return Math.round(getSingleMetinHp(stone, level) * m);
}

export interface MetinRewardBundle {
  gold: number;
  ironOre: number;
  shadowLeather: number;
  arcaneDust: number;
  enchantPowder: number;
  ancientFragment: number;
  corDraconis: number;
  bioExtract: number;
  monsterStones: number;
  astralEssence: number;
  soulEssence: number;
}

export function computeMetinRewards(
  stone: MetinStoneDef,
  level: number,
  multiplier: number,
  focus: MetinLootFocus
): MetinRewardBundle {
  const lv = Math.max(METIN_MIN_LEVEL, Math.min(METIN_MAX_LEVEL, level));
  const m = Math.max(1, Math.min(100, multiplier));
  // Match high-level HP exponential climb with a balanced catch-up reward curve so Sv.100–1000 stays lucrative
  const hpCatchup = Math.pow(1.018, Math.max(0, Math.min(340, lv - 60)));
  const scale = stone.rewardScale * (1 + lv / 32) * Math.pow(1.0085, Math.max(0, lv - 80)) * (1 + (hpCatchup - 1) * 0.55);

  const smithMult = focus === 'smith' ? 1.65 : focus === 'balanced' ? 1.0 : 0.85;
  const m2Mult = focus === 'metin2' ? 1.75 : focus === 'balanced' ? 1.0 : 0.85;
  const essMult = focus === 'essence' ? 1.85 : focus === 'balanced' ? 1.0 : 0.85;

  const gold = Math.round((1050 + lv * 185 + Math.pow(lv, 1.85) * 22) * stone.rewardScale * hpCatchup * m);
  const ironOre = Math.max(1, Math.round((2.4 + lv * 0.16) * scale * 0.68 * smithMult * m));
  const shadowLeather = Math.max(1, Math.round((1.8 + lv * 0.12) * scale * 0.62 * smithMult * m));
  const arcaneDust = Math.max(1, Math.round((1.4 + lv * 0.095) * scale * 0.58 * smithMult * m));
  const enchantPowder = Math.max(1, Math.round((1.6 + lv * 0.11) * scale * 0.62 * smithMult * m));
  const ancientFragment =
    lv >= 30 || m >= 5
      ? Math.max(0, Math.floor((0.35 + Math.max(0, lv - 20) * 0.03) * scale * 0.56 * smithMult * m))
      : 0;

  const corDraconis =
    lv >= 25 || m >= 5
      ? Math.max(0, Math.floor((0.28 + Math.max(0, lv - 18) * 0.026) * scale * 0.48 * m2Mult * m))
      : 0;
  const bioExtract =
    lv >= 35 || m >= 5
      ? Math.max(0, Math.floor((0.24 + Math.max(0, lv - 25) * 0.022) * scale * 0.46 * m2Mult * m))
      : 0;
  const monsterStones =
    lv >= 45 || m >= 10
      ? Math.max(0, Math.floor((0.1 + Math.max(0, lv - 35) * 0.01) * scale * 0.38 * m2Mult * m))
      : 0;

  const astralEssence =
    lv >= 35 || m >= 5
      ? Math.max(0, Math.floor((0.75 + Math.max(0, lv - 25) * 0.075) * scale * 0.52 * essMult * m))
      : 0;
  const soulEssence =
    lv >= 30 || m >= 5
      ? Math.max(0, Math.floor((0.85 + Math.max(0, lv - 20) * 0.09) * scale * 0.56 * essMult * m))
      : 0;

  return {
    gold,
    ironOre,
    shadowLeather,
    arcaneDust,
    enchantPowder,
    ancientFragment,
    corDraconis,
    bioExtract,
    monsterStones,
    astralEssence,
    soulEssence,
  };
}

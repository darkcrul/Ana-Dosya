import { Item, PlayerProgress, Rarity, RuneItem, RuneTypeId, Stone, StoneKind } from '../types/game';
import { countGreaterAffixes } from './crossoverSystems';

export const BASE_MAX_INVENTORY = 80;
export const BASE_MAX_STONES = 150;
export const INVENTORY_EXPAND_STEP = 20;
export const STONE_BAG_EXPAND_STEP = 30;
export const MAX_EQUIPPED_RUNES = 9;

export function getPlayerMaxInventory(player: Pick<PlayerProgress, 'inventoryBonusSlots'>): number {
  return BASE_MAX_INVENTORY + Math.max(0, Math.floor(player.inventoryBonusSlots ?? 0));
}

export function getPlayerMaxStones(player: Pick<PlayerProgress, 'stoneBagBonusSlots'>): number {
  return BASE_MAX_STONES + Math.max(0, Math.floor(player.stoneBagBonusSlots ?? 0));
}

export function getBagExpansionCost(bonusSlots: number, isStoneBag: boolean): {
  gold: number;
  ancientFragment: number;
} {
  const step = isStoneBag ? STONE_BAG_EXPAND_STEP : INVENTORY_EXPAND_STEP;
  const purchases = Math.floor(Math.max(0, bonusSlots) / step);
  const gold = Math.round((isStoneBag ? 18_000 : 22_000) * Math.pow(1.32, Math.min(purchases, 40)));
  const ancientFragment = Math.max(2, Math.round(2 + purchases * 1.5));
  return { gold, ancientFragment };
}

export function isVaultWorthyItem(
  item: Item,
  minTier = 0,
  equippedTier?: number
): boolean {
  const invested = (item.evolutionTier ?? 0) >= 1 || (item.upgradeLevel ?? 0) >= 12;
  if (invested) return true;
  const itemTier = item.itemTier ?? 0;
  if (minTier === -1 && equippedTier !== undefined && itemTier < equippedTier) {
    return false;
  }
  if (minTier > 0 && itemTier < minTier) {
    return false;
  }
  if (item.rarity === 'mythic' && ((item.qualityPct ?? 100) >= 112 || countGreaterAffixes(item) >= 2)) {
    return true;
  }
  return false;
}

export const CRAFTABLE_STONE_KINDS: StoneKind[] = [
  'ruby',
  'sapphire',
  'emerald',
  'diamond',
  'bloodstone',
  'wisdom',
  'treasure',
  'rune',
];

export function getStoneCraftCost(kind: StoneKind, tier: 1 | 2 | 3 | 4 | 5 | 6): {
  gold: number;
  enchantPowder: number;
  arcaneDust: number;
  ancientFragment: number;
} {
  const runeMult = kind === 'rune' ? 1.85 : 1;
  const tierFactor = Math.pow(2.25, tier - 1);
  return {
    gold: Math.round(1_200 * tierFactor * runeMult),
    enchantPowder: Math.max(1, Math.round(2 * Math.pow(1.85, tier - 1) * runeMult)),
    arcaneDust: Math.max(1, Math.round(3 * Math.pow(1.9, tier - 1) * runeMult)),
    ancientFragment: tier >= 4 ? Math.max(1, Math.round(Math.pow(2, tier - 4) * runeMult)) : 0,
  };
}

export function getStoneTierLabelSafe(tier: number): string {
  if (tier <= 1) return 'Ham';
  if (tier === 2) return 'İşlenmiş';
  if (tier === 3) return 'Saf';
  if (tier === 4) return 'Kusursuz';
  if (tier === 5) return 'Efsanevi';
  if (tier === 6) return 'Kadim';
  if (tier === 7) return 'Melez K7';
  return `Melez K${tier}`;
}

// ============================================================
// KADİM RÜN SİSTEMİ (SINIRSIZ KADEME & PARLATMA)
// ============================================================
export interface RuneTypeMeta {
  id: RuneTypeId;
  name: string;
  color: string;
  desc: string;
  primaryLabel: string;
  secondaryLabel: string;
  basePrimary: number; // % per tier scale
  baseSecondary: number; // % per tier scale
}

export const RUNE_TYPES_META: Record<RuneTypeId, RuneTypeMeta> = {
  war: {
    id: 'war',
    name: 'Savaş Rünü',
    color: '#f97316',
    desc: 'Saldırı gücünü çarpan olarak artırır.',
    primaryLabel: 'Saldırı Çarpanı',
    secondaryLabel: 'Fazladan Hasar',
    basePrimary: 12,
    baseSecondary: 18,
  },
  arcane: {
    id: 'arcane',
    name: 'Büyü Rünü',
    color: '#38bdf8',
    desc: 'Yetenek gücünü çarpan olarak artırır.',
    primaryLabel: 'Yetenek Çarpanı',
    secondaryLabel: 'Yetenek Hasarı',
    basePrimary: 12,
    baseSecondary: 20,
  },
  crit: {
    id: 'crit',
    name: 'İsabet Rünü',
    color: '#facc15',
    desc: 'Kritik hasar ve kritik şansını büyütür.',
    primaryLabel: 'Kritik Hasar',
    secondaryLabel: 'Kritik Şansı',
    basePrimary: 28,
    baseSecondary: 2.5,
  },
  titan: {
    id: 'titan',
    name: 'Titan Rünü',
    color: '#10b981',
    desc: 'Maksimum canı çarpan olarak artırır ve zırh verir.',
    primaryLabel: 'Can Çarpanı',
    secondaryLabel: 'Zırh',
    basePrimary: 14,
    baseSecondary: 180,
  },
  slayer: {
    id: 'slayer',
    name: 'Avcı Rünü',
    color: '#f43f5e',
    desc: 'Boss hasarını ve saldırı hızını katlar.',
    primaryLabel: 'Boss Hasarı',
    secondaryLabel: 'Saldırı Hızı',
    basePrimary: 24,
    baseSecondary: 4,
  },
  fortune: {
    id: 'fortune',
    name: 'Talih Rünü',
    color: '#a855f7',
    desc: 'Altın, EXP ve eşya düşme şansını yükseltir.',
    primaryLabel: 'Altın & EXP',
    secondaryLabel: 'Eşya Düşme',
    basePrimary: 22,
    baseSecondary: 14,
  },
};

export const ALL_RUNE_TYPES: RuneTypeId[] = ['war', 'arcane', 'crit', 'titan', 'slayer', 'fortune'];

export function getRuneRarityForTier(tier: number): Rarity {
  if (tier >= 7) return 'mythic';
  if (tier >= 5) return 'legendary';
  if (tier >= 3) return 'epic';
  if (tier === 2) return 'rare';
  return 'common';
}

export function getRuneValues(rune: Pick<RuneItem, 'type' | 'tier' | 'polish'>): {
  primary: number;
  secondary: number;
} {
  const meta = RUNE_TYPES_META[rune.type];
  const tierScale = Math.pow(1.42, Math.max(0, Math.min(rune.tier - 1, 80)));
  const polishMult = 1 + Math.max(0, rune.polish) * 0.14;
  const totalMult = Math.min(1e9, tierScale * polishMult);
  return {
    primary: Number((meta.basePrimary * totalMult).toFixed(1)),
    secondary: Number((meta.baseSecondary * totalMult).toFixed(1)),
  };
}

export function createRune(type: RuneTypeId, tier = 1, polish = 0): RuneItem {
  const safeTier = Math.max(1, Math.floor(tier));
  const safePolish = Math.max(0, Math.floor(polish));
  const meta = RUNE_TYPES_META[type];
  return {
    id: `rune-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    name: `${meta.name}`,
    tier: safeTier,
    polish: safePolish,
    rarity: getRuneRarityForTier(safeTier),
  };
}

export function getRuneCraftCost(selected: boolean): {
  gold: number;
  runeShards: number;
  arcaneDust: number;
} {
  return {
    gold: selected ? 45_000 : 20_000,
    runeShards: selected ? 10 : 5,
    arcaneDust: selected ? 20 : 10,
  };
}

export function getRuneUpgradeTierCost(tier: number): {
  gold: number;
  runeShards: number;
  ancientFragment: number;
} {
  const scale = Math.pow(1.48, Math.min(Math.max(0, tier - 1), 45));
  return {
    gold: Math.round(35_000 * scale),
    runeShards: Math.max(4, Math.round(4 * Math.pow(1.32, Math.min(Math.max(0, tier - 1), 45)))),
    ancientFragment: Math.max(1, Math.round(1 + (tier - 1) * 1.2)),
  };
}

export function getRunePolishCost(polish: number, tier: number): {
  gold: number;
  enchantPowder: number;
  runeShards: number;
} {
  const scale = Math.pow(1.24, Math.min(polish, 60)) * (1 + (tier - 1) * 0.25);
  return {
    gold: Math.round(12_000 * scale),
    enchantPowder: Math.max(3, Math.round(4 * scale)),
    runeShards: Math.max(1, Math.round(1 + polish * 0.6)),
  };
}

export interface RuneStatTotals {
  atkMultPct: number;
  skillMultPct: number;
  hpMultPct: number;
  bonusDamagePct: number;
  skillDamagePct: number;
  critDamage: number;
  critChance: number;
  armorFlat: number;
  bossDamagePct: number;
  attackSpeedPct: number;
  goldBonusPct: number;
  expBonusPct: number;
  itemDropPct: number;
}

export function computeRuneTotals(player: Pick<PlayerProgress, 'runes' | 'equippedRuneIds'>): RuneStatTotals {
  const out: RuneStatTotals = {
    atkMultPct: 0,
    skillMultPct: 0,
    hpMultPct: 0,
    bonusDamagePct: 0,
    skillDamagePct: 0,
    critDamage: 0,
    critChance: 0,
    armorFlat: 0,
    bossDamagePct: 0,
    attackSpeedPct: 0,
    goldBonusPct: 0,
    expBonusPct: 0,
    itemDropPct: 0,
  };
  const runes = player.runes ?? [];
  const eqIds = new Set(player.equippedRuneIds ?? []);
  if (runes.length === 0 || eqIds.size === 0) return out;

  const eqTypes = new Set<RuneTypeId>();
  for (const r of runes) {
    if (!eqIds.has(r.id)) continue;
    eqTypes.add(r.type);
    const vals = getRuneValues(r);
    if (r.type === 'war') {
      out.atkMultPct += vals.primary;
      out.bonusDamagePct += vals.secondary;
    } else if (r.type === 'arcane') {
      out.skillMultPct += vals.primary;
      out.skillDamagePct += vals.secondary;
    } else if (r.type === 'crit') {
      out.critDamage += vals.primary;
      out.critChance += Math.min(25, vals.secondary);
    } else if (r.type === 'titan') {
      out.hpMultPct += vals.primary;
      out.armorFlat += vals.secondary;
    } else if (r.type === 'slayer') {
      out.bossDamagePct += vals.primary;
      out.attackSpeedPct += Math.min(180, vals.secondary);
    } else if (r.type === 'fortune') {
      out.goldBonusPct += vals.primary;
      out.expBonusPct += vals.primary;
      out.itemDropPct += vals.secondary;
    }
  }

  // Rün Rezonans Set Bonusları
  const res = computeRuneResonancesFromSet(eqTypes);
  out.atkMultPct += res.atkMultPct;
  out.skillMultPct += res.skillMultPct;
  out.hpMultPct += res.hpMultPct;
  out.bossDamagePct += res.bossDamagePct;
  out.goldBonusPct += res.goldExpPct;
  out.expBonusPct += res.goldExpPct;
  return out;
}

export interface RuneResonanceResult {
  labels: string[];
  atkMultPct: number;
  skillMultPct: number;
  hpMultPct: number;
  bossDamagePct: number;
  goldExpPct: number;
}

function computeRuneResonancesFromSet(eqTypes: Set<RuneTypeId>): RuneResonanceResult {
  const out: RuneResonanceResult = {
    labels: [],
    atkMultPct: 0,
    skillMultPct: 0,
    hpMultPct: 0,
    bossDamagePct: 0,
    goldExpPct: 0,
  };
  if (eqTypes.has('war') && eqTypes.has('crit') && eqTypes.has('slayer')) {
    out.labels.push('Boss Celladı (Savaş+İsabet+Avcı: +%25 Saldırı, +%45 Boss)');
    out.atkMultPct += 25;
    out.bossDamagePct += 45;
  }
  if (eqTypes.has('arcane') && eqTypes.has('titan') && eqTypes.has('fortune')) {
    out.labels.push('Kadim Akış (Büyü+Titan+Talih: +%35 Yetenek/Can, +%40 Altın/EXP)');
    out.skillMultPct += 35;
    out.hpMultPct += 35;
    out.goldExpPct += 40;
  }
  if (eqTypes.size >= 6) {
    out.labels.push('Tekillik Rezonansı (6 Farklı Rün: +%60 Tüm Hasar & Can)');
    out.atkMultPct += 60;
    out.skillMultPct += 60;
    out.hpMultPct += 60;
  }
  return out;
}

export function getActiveRuneResonances(
  player: Pick<PlayerProgress, 'runes' | 'equippedRuneIds'>
): string[] {
  const eqIds = new Set(player.equippedRuneIds ?? []);
  const eqTypes = new Set<RuneTypeId>();
  for (const r of player.runes ?? []) {
    if (eqIds.has(r.id)) eqTypes.add(r.type);
  }
  return computeRuneResonancesFromSet(eqTypes).labels;
}

export function getStoneSalvageYield(stone: Stone): {
  runeShards: number;
  enchantPowder: number;
  ancientFragment: number;
} {
  const tier = Math.max(1, stone.tier);
  if (stone.kind === 'hybrid' || tier >= 7) {
    return {
      runeShards: Math.round(6 + (tier - 6) * 4),
      enchantPowder: Math.round(12 + (tier - 6) * 6),
      ancientFragment: Math.round(2 + (tier - 6)),
    };
  }
  return {
    runeShards: tier >= 5 ? 3 : tier >= 3 ? 2 : 1,
    enchantPowder: Math.round(Math.pow(1.65, tier - 1) * 2),
    ancientFragment: tier >= 6 ? 2 : tier >= 5 ? 1 : 0,
  };
}

export function computeSaveSizeKb(player: PlayerProgress): number {
  try {
    return Math.round((JSON.stringify(player).length / 1024) * 10) / 10;
  } catch {
    return 0;
  }
}

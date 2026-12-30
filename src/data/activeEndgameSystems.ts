import type {
  ActiveGateBuff,
  BossMechanicKind,
  Item,
  ItemAwakenPerk,
  ItemAwakenPerkId,
  Rarity,
  Stone,
} from '../types/game';

// ============================================================
// 1. KADEMELİ EŞYA SİSTEMİ (Item Tier K0 → K59 → K60 Saf Beyaz → K120 Ezeli → K150)
// ============================================================

export const MAX_ITEM_TIER = 300;

const K59_BASE_MULT = Math.pow(1.28, 59);
const K59_AFFIX_MULT = 1 + 59 * 0.14;
const K119_BASE_MULT = K59_BASE_MULT * 5 * Math.pow(1.18, 59);
const K119_AFFIX_MULT = K59_AFFIX_MULT * 5 * (1 + 59 * 0.08);
const K199_BASE_MULT = Math.min(1e15, K119_BASE_MULT * 5 * Math.pow(1.16, 79));
const K199_AFFIX_MULT = Math.min(1e9, K119_AFFIX_MULT * 5 * (1 + 79 * 0.1));

export function getItemTierBaseMult(itemTier = 0): number {
  const t = Math.max(0, Math.min(MAX_ITEM_TIER, Math.floor(itemTier)));
  if (t >= 200) {
    return Number(Math.min(1e21, K199_BASE_MULT * 4 * Math.pow(1.12, t - 200)).toFixed(3));
  }
  if (t >= 120) {
    // K120+: 5x stronger than the strongest K60-era (K119) item!
    return Number(Math.min(1e18, K119_BASE_MULT * 5 * Math.pow(1.16, t - 120)).toFixed(3));
  }
  if (t >= 60) {
    // K60+: 5x stronger than the strongest normal (K59) item!
    return Number(Math.min(1e15, K59_BASE_MULT * 5 * Math.pow(1.18, t - 60)).toFixed(3));
  }
  return Number(Math.pow(1.28, t).toFixed(3));
}

export function getItemTierAffixMult(itemTier = 0): number {
  const t = Math.max(0, Math.min(MAX_ITEM_TIER, Math.floor(itemTier)));
  if (t >= 200) {
    return Number(Math.min(1e12, K199_AFFIX_MULT * 3.5 * (1 + (t - 200) * 0.12)).toFixed(3));
  }
  if (t >= 120) {
    return Number(Math.min(1e9, K119_AFFIX_MULT * 5 * (1 + (t - 120) * 0.1)).toFixed(3));
  }
  if (t >= 60) {
    return Number(Math.min(1e9, K59_AFFIX_MULT * 5 * (1 + (t - 60) * 0.08)).toFixed(3));
  }
  return Number((1 + t * 0.14).toFixed(3));
}

export function getItemTierGearSpec(itemTier = 0): {
  affixCountOverride?: number;
  socketsOverride?: number;
  gaChanceOverride?: number;
  namePrefix?: string;
} {
  const t = Math.max(0, Math.floor(itemTier));
  if (t >= 250) {
    return {
      affixCountOverride: 16,
      socketsOverride: 12,
      gaChanceOverride: 0.75,
      namePrefix: 'Tanrısal',
    };
  }
  if (t >= 200) {
    return {
      affixCountOverride: 14,
      socketsOverride: 11,
      gaChanceOverride: 0.65,
      namePrefix: 'Astral',
    };
  }
  if (t >= 120) {
    return {
      affixCountOverride: 12,
      socketsOverride: 10,
      gaChanceOverride: 0.55,
      namePrefix: 'Ezeli',
    };
  }
  if (t >= 60) {
    return {
      affixCountOverride: 10,
      socketsOverride: 8,
      gaChanceOverride: 0.4,
      namePrefix: 'Saf Beyaz',
    };
  }
  return {};
}

export function getItemTierLabel(itemTier = 0): string {
  const t = Math.max(0, Math.floor(itemTier));
  if (t <= 0) return '';
  if (t >= 250) return `K${t} Tanrısal`;
  if (t >= 200) return `K${t} Astral`;
  if (t >= 120) return `K${t} Ezeli`;
  if (t >= 60) return `K${t} Saf Beyaz`;
  if (t >= 10) return `K${t} Kozmik`;
  if (t >= 5) return `K${t} Ebedi`;
  return `K${t}`;
}

export function getItemTierColor(itemTier = 0): string {
  const t = Math.max(0, Math.floor(itemTier));
  if (t >= 250) return '#fde047'; // K250 Tanrısal Altın
  if (t >= 200) return '#22d3ee'; // K200 Astral Turkuaz
  if (t >= 120) return '#ff4d94'; // K120 Ezeli Kızıl-Gül
  if (t >= 60) return '#ffffff';  // K60 Saf Beyaz
  if (t >= 10) return '#e879f9';  // Kozmik fuchsia
  if (t >= 5) return '#38bdf8';   // Ebedi cyan
  if (t >= 3) return '#fbbf24';   // Altın
  return '#a3e635';               // Canlı yeşil
}

export function rollItemTierForDrop(
  dungeonTier = 0,
  isBoss = false,
  bonusTier = 0
): number {
  const base = Math.max(0, Math.floor(dungeonTier));
  if (base <= 0 && bonusTier <= 0) return 0;
  const luckRoll = Math.random();
  let extra = 0;
  if (isBoss && luckRoll < 0.25) extra = 1;
  else if (!isBoss && luckRoll < 0.1) extra = 1;
  return Math.max(0, Math.min(MAX_ITEM_TIER, base + extra + Math.max(0, Math.floor(bonusTier))));
}

// ============================================================
// 2. UYANAN EŞYA (Item Awakening — Boss Keserek Gizli Pasif Açma)
// ============================================================

export interface AwakenPerkDef {
  id: ItemAwakenPerkId;
  label: string;
  desc: string;
  color: string;
  bonus: {
    bonusDamagePct?: number;
    skillDamagePct?: number;
    critChance?: number;
    critDamage?: number;
    lifestealPct?: number;
    goldBonusPct?: number;
    itemDropPct?: number;
    expBonusPct?: number;
    maxHpPct?: number;
    bossDamagePct?: number;
  };
}

export const AWAKEN_PERKS: AwakenPerkDef[] = [
  {
    id: 'executioner',
    label: 'İnfazcı',
    desc: '+%35 Boss Hasarı · +%14 Fazladan Hasar',
    color: '#fb7185',
    bonus: { bossDamagePct: 35, bonusDamagePct: 14 },
  },
  {
    id: 'shield_breaker',
    label: 'Kalkan Kıran',
    desc: '+%24 Yetenek Hasarı · +%12 Fazladan Hasar',
    color: '#38bdf8',
    bonus: { skillDamagePct: 24, bonusDamagePct: 12 },
  },
  {
    id: 'crit_doom',
    label: 'Kritik Kıyamet',
    desc: '+%7 Kritik Şansı · +%55 Kritik Hasar',
    color: '#facc15',
    bonus: { critChance: 7, critDamage: 55 },
  },
  {
    id: 'vampire_lord',
    label: 'Vampir Lordu',
    desc: '+%4.5 Can Çalma · +%16 Maks. Can',
    color: '#ef4444',
    bonus: { lifestealPct: 4.5, maxHpPct: 16 },
  },
  {
    id: 'storm_touch',
    label: 'Fırtına Dokunuşu',
    desc: '+%28 Yetenek Hasarı · +%35 Kritik Hasar',
    color: '#c084fc',
    bonus: { skillDamagePct: 28, critDamage: 35 },
  },
  {
    id: 'fortune_hunter',
    label: 'Hazine Avcısı',
    desc: '+%45 Altın · +%25 Eşya Düşürme',
    color: '#f59e0b',
    bonus: { goldBonusPct: 45, itemDropPct: 25 },
  },
  {
    id: 'rune_echo',
    label: 'Kadim Yankı',
    desc: '+%30 EXP · +%20 Fazladan Hasar',
    color: '#2dd4bf',
    bonus: { expBonusPct: 30, bonusDamagePct: 20 },
  },
  {
    id: 'immortal_core',
    label: 'Ölümsüz Öz',
    desc: '+%28 Maks. Can · +%20 Boss Hasarı',
    color: '#4ade80',
    bonus: { maxHpPct: 28, bossDamagePct: 20 },
  },
];

export function rollAwakenGoal(rarity: Rarity, itemTier = 0): number | undefined {
  if (rarity === 'mythic') return Math.max(3, 4 - (itemTier >= 5 ? 1 : 0));
  if (rarity === 'legendary') return 3;
  if (itemTier >= 2) return 3;
  return undefined;
}

export function rollAwakenPerk(excludeId?: ItemAwakenPerkId): ItemAwakenPerk {
  const pool = excludeId ? AWAKEN_PERKS.filter((p) => p.id !== excludeId) : AWAKEN_PERKS;
  const pick = pool[Math.floor(Math.random() * pool.length)] ?? AWAKEN_PERKS[0];
  return {
    id: pick.id,
    label: pick.label,
    desc: pick.desc,
    color: pick.color,
    bonus: { ...pick.bonus },
  };
}

export function getAwakenRerollCost(item: Item): {
  gold: number;
  ancientFragment: number;
  arcaneDust: number;
} {
  const tier = Math.max(0, item.itemTier ?? 0);
  return {
    gold: Math.round(18_000 * Math.pow(1.22, Math.min(tier, 20))),
    ancientFragment: 3 + Math.min(8, Math.floor(tier / 2)),
    arcaneDust: 10 + Math.min(40, tier * 3),
  };
}

// ============================================================
// 3. EŞYA AKTARIMI (Infusion — Emeği Yeni Kademeli Eşyaya Aktar)
// ============================================================

export function getInfusionCost(equipped: Item, candidate: Item): {
  gold: number;
  enchantPowder: number;
  ancientFragment: number;
} {
  const tier = Math.max(equipped.itemTier ?? 0, candidate.itemTier ?? 0);
  const mw = equipped.masterworkLevel ?? 0;
  const evo = equipped.evolutionTier ?? 0;
  return {
    gold: Math.round((12_000 + mw * 1_500 + evo * 4_000) * Math.pow(1.18, Math.min(tier, 20))),
    enchantPowder: 8 + mw * 2 + evo * 3,
    ancientFragment: Math.max(1, Math.floor((mw + evo * 2) / 4)),
  };
}

export function canInfuseInto(equipped: Item | null | undefined, candidate: Item): boolean {
  if (!equipped || equipped.id === candidate.id) return false;
  if (equipped.slot !== candidate.slot) return false;
  const hasProgress =
    equipped.upgradeLevel > candidate.upgradeLevel ||
    (equipped.evolutionTier ?? 0) > (candidate.evolutionTier ?? 0) ||
    (equipped.masterworkLevel ?? 0) > (candidate.masterworkLevel ?? 0) ||
    equipped.maxSockets > candidate.maxSockets ||
    equipped.sockets.some((s) => s !== null) ||
    Boolean(equipped.imprintedAspect && !candidate.imprintedAspect);
  return hasProgress;
}

/**
 * Transfers enhancement, evolution, masterwork, aspect, and socketed stones
 * from `equipped` into `candidate` without duplicating a single stone or upgrade.
 */
export function performItemInfusion(
  equipped: Item,
  candidate: Item
): { nextEquipped: Item; strippedOld: Item; returnedStones: Stone[] } {
  const mergedMaxSockets = Math.min(10, Math.max(equipped.maxSockets, candidate.maxSockets));

  // Keep existing stones from both items without duplicating; overflow goes safely to stone bag
  const allStones: Stone[] = [
    ...equipped.sockets.filter((s): s is Stone => s !== null),
    ...candidate.sockets.filter((s): s is Stone => s !== null),
  ];
  const keptStones = allStones.slice(0, mergedMaxSockets);
  const returnedStones = allStones.slice(mergedMaxSockets);
  const nextSockets: (Stone | null)[] = Array.from(
    { length: mergedMaxSockets },
    (_, i) => keptStones[i] ?? null
  );

  // Use higher masterwork state cleanly
  const eqMw = equipped.masterworkLevel ?? 0;
  const caMw = candidate.masterworkLevel ?? 0;
  const useEqMw = eqMw >= caMw;

  const nextEquipped: Item = {
    ...candidate,
    upgradeLevel: Math.max(equipped.upgradeLevel, candidate.upgradeLevel),
    evolutionTier: Math.max(equipped.evolutionTier ?? 0, candidate.evolutionTier ?? 0),
    qualityPct: Math.max(equipped.qualityPct ?? 100, candidate.qualityPct ?? 100),
    maxSockets: mergedMaxSockets,
    sockets: nextSockets,
    masterworkLevel: useEqMw ? eqMw : caMw,
    masterworkCrits: useEqMw ? equipped.masterworkCrits : candidate.masterworkCrits,
    imprintedAspect: candidate.imprintedAspect ?? equipped.imprintedAspect,
    transmogId: candidate.transmogId ?? equipped.transmogId,
    transmogName: candidate.transmogName ?? equipped.transmogName,
    locked: true,
  };

  // Strip transferred assets from old item so nothing is ever duplicated
  const strippedOld: Item = {
    ...equipped,
    upgradeLevel: 0,
    evolutionTier: 0,
    masterworkLevel: 0,
    masterworkCrits: undefined,
    imprintedAspect: equipped.imprintedAspect && !candidate.imprintedAspect ? undefined : equipped.imprintedAspect,
    sockets: Array.from({ length: equipped.maxSockets }, () => null),
    locked: false,
  };

  return { nextEquipped, strippedOld, returnedStones };
}

// ============================================================
// 4. BOSS "BUILD KIRICI" MEKANİKLERİ (Taktiksel Sayaçlar)
// ============================================================

export interface BossMechanicMeta {
  id: BossMechanicKind;
  name: string;
  shortTag: string;
  counterHint: string;
  color: string;
  maxCharges: number;
}

export const BOSS_MECHANIC_META: Record<BossMechanicKind, BossMechanicMeta> = {
  iron_carapace: {
    id: 'iron_carapace',
    name: 'Zırh Kabuğu',
    shortTag: 'KABUK',
    counterHint: '5 Yetenek/Kritik vuruşla kır! (-%45 normal hasar)',
    color: '#94a3b8',
    maxCharges: 5,
  },
  blood_frenzy: {
    id: 'blood_frenzy',
    name: 'Kan Coşkusu',
    shortTag: 'YENİLEME',
    counterHint: 'Saldırı Bozma (Kes) ile %2.5/sn yenilenmeyi kapat!',
    color: '#ef4444',
    maxCharges: 1,
  },
  element_ward: {
    id: 'element_ward',
    name: 'Element Kalkanı',
    shortTag: 'ELEMENT',
    counterHint: 'Zayıf element ile x1.8 hasar (uyumsuz x0.65)!',
    color: '#38bdf8',
    maxCharges: 1,
  },
  spell_reflect: {
    id: 'spell_reflect',
    name: 'Büyü Yansıması',
    shortTag: 'YANSITMA',
    counterHint: 'Aktifken dikkat! Bozma (Kes) ile anında parçala.',
    color: '#c084fc',
    maxCharges: 1,
  },
};

export function rollBossMechanic(floor: number, dungeonTier = 0): BossMechanicKind | undefined {
  if (dungeonTier <= 0 && floor < 20) return undefined;
  const roll = Math.random();
  if (dungeonTier <= 0 && floor < 40 && roll > 0.65) return undefined;
  const pool: BossMechanicKind[] = [
    'iron_carapace',
    'blood_frenzy',
    'element_ward',
    'spell_reflect',
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function isGateBuffActive(buff: ActiveGateBuff | null | undefined, now = Date.now()): boolean {
  if (!buff) return false;
  if (buff.expiresAt && buff.expiresAt <= now) return false;
  if (buff.charges !== undefined && buff.charges <= 0) return false;
  return true;
}

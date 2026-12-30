import {
  AspectId,
  BiologistQuestId,
  BiologistState,
  DragonStone,
  DragonStoneElement,
  EnemyEntity,
  Item,
  SashState,
  UniqueAccessoryId,
  UniqueAccessoryItem,
} from '../types/game';

// ============================================================
// 1. METİN2 — BİYOLOG ARAŞTIRMA GÖREVLERİ
// ============================================================
export interface BiologistQuestDef {
  id: BiologistQuestId;
  itemName: string;
  title: string;
  target: number;
  minFloor: number;
  dropChance: number;
  baseSuccessChance: number;
  bonusText: string;
  color: string;
  bonus: {
    attackSpeedPct?: number;
    damagePct?: number;
    armorFlat?: number;
    hpPct?: number;
    critDamage?: number;
    bossDmgPct?: number;
  };
}

export const BIOLOGIST_QUESTS: BiologistQuestDef[] = [
  {
    id: 'orc_tooth',
    itemName: 'Ork Dişi',
    title: 'Orkların Sırrı',
    target: 10,
    minFloor: 1,
    dropChance: 0.22,
    baseSuccessChance: 0.65,
    bonusText: '+%10 Saldırı Hızı',
    color: '#22c55e',
    bonus: { attackSpeedPct: 10 },
  },
  {
    id: 'curse_book',
    itemName: 'Lanet Kitabı',
    title: 'Karanlık Parşömen',
    target: 12,
    minFloor: 12,
    dropChance: 0.2,
    baseSuccessChance: 0.62,
    bonusText: '+%8 Tüm Hasar',
    color: '#a855f7',
    bonus: { damagePct: 8 },
  },
  {
    id: 'demon_keepsake',
    itemName: 'Şeytan Hatırası',
    title: 'Kızıl Arma',
    target: 15,
    minFloor: 24,
    dropChance: 0.18,
    baseSuccessChance: 0.6,
    bonusText: '+80 Zırh',
    color: '#f43f5e',
    bonus: { armorFlat: 80 },
  },
  {
    id: 'ice_marble',
    itemName: 'Buz Topu',
    title: 'Buzul Çekirdeği',
    target: 15,
    minFloor: 36,
    dropChance: 0.16,
    baseSuccessChance: 0.58,
    bonusText: '+%12 Maks. Can',
    color: '#38bdf8',
    bonus: { hpPct: 12 },
  },
  {
    id: 'zelkova_branch',
    itemName: 'Zelkova Dalı',
    title: 'Kadim Ağaç Özü',
    target: 18,
    minFloor: 48,
    dropChance: 0.15,
    baseSuccessChance: 0.55,
    bonusText: '+%25 Kritik Hasar',
    color: '#fbbf24',
    bonus: { critDamage: 25 },
  },
  {
    id: 'red_ghost_branch',
    itemName: 'Kırmızı Hayalet Dalı',
    title: 'Kızıl Orman Mührü',
    target: 20,
    minFloor: 60,
    dropChance: 0.14,
    baseSuccessChance: 0.52,
    bonusText: '+%18 Boss Hasarı · +%10 Hasar',
    color: '#ef4444',
    bonus: { bossDmgPct: 18, damagePct: 10 },
  },
];

export const BIOLOGIST_EXTRACT_GOLD_COST = 15_000;

export function createDefaultBiologistState(): BiologistState {
  return {
    stageIndex: 0,
    delivered: 0,
    collected: 0,
    useExtract: false,
  };
}

export function computeBiologistBonuses(state?: BiologistState) {
  const out = {
    attackSpeedPct: 0,
    damagePct: 0,
    armorFlat: 0,
    hpPct: 0,
    critDamage: 0,
    bossDmgPct: 0,
  };
  const completedCount = Math.min(BIOLOGIST_QUESTS.length, state?.stageIndex ?? 0);
  for (let i = 0; i < completedCount; i++) {
    const b = BIOLOGIST_QUESTS[i].bonus;
    if (b.attackSpeedPct) out.attackSpeedPct += b.attackSpeedPct;
    if (b.damagePct) out.damagePct += b.damagePct;
    if (b.armorFlat) out.armorFlat += b.armorFlat;
    if (b.hpPct) out.hpPct += b.hpPct;
    if (b.critDamage) out.critDamage += b.critDamage;
    if (b.bossDmgPct) out.bossDmgPct += b.bossDmgPct;
  }
  return out;
}

// ============================================================
// 2. METİN2 — EJDERHA TAŞI SİMYASI (6'LI ÇARK)
// ============================================================
export const DRAGON_ELEMENTS: DragonStoneElement[] = [
  'ruby',
  'jade',
  'sapphire',
  'garnet',
  'diamond',
  'onyx',
];

export const DRAGON_MAX_TIER = 12;
export const DRAGON_WHEEL_MAX_PLUS = 30;
export const SASH_MAX_PLUS = 30;

export const DRAGON_TIER_NAMES = [
  'İşlenmemiş',
  'Yontulmuş',
  'Ender',
  'Antika',
  'Efsanevi',
  'Mitsi',
  'Kadim',
  'İlahi',
  'Aşkın Mitsi',
  'Kozmik',
  'Astral',
  'Ebedi',
  'Tanrısal',
] as const;

export const DRAGON_TIER_COLORS = [
  '#94a3b8',
  '#38bdf8',
  '#22c55e',
  '#a855f7',
  '#fbbf24',
  '#f43f5e',
  '#fb923c',
  '#e879f9',
  '#22d3ee',
  '#f8fafc',
  '#67e8f9',
  '#ff4d94',
  '#fde047',
] as const;

export interface DragonElementDef {
  element: DragonStoneElement;
  name: string;
  color: string;
  statLabel: string;
  baseValue: number; // multiplied by tier scale
}

export const DRAGON_ELEMENT_DEFS: Record<DragonStoneElement, DragonElementDef> = {
  ruby: { element: 'ruby', name: 'Yakut', color: '#ef4444', statLabel: '+% Hasar', baseValue: 6 },
  jade: { element: 'jade', name: 'Yeşim', color: '#10b981', statLabel: '+% Maks. Can', baseValue: 7 },
  sapphire: { element: 'sapphire', name: 'Safir', color: '#3b82f6', statLabel: '+% Yetenek Hasarı', baseValue: 8 },
  garnet: { element: 'garnet', name: 'Grena', color: '#f97316', statLabel: '+% EXP & Altın', baseValue: 8 },
  diamond: { element: 'diamond', name: 'Elmas', color: '#38bdf8', statLabel: '+% Kritik Hasar', baseValue: 12 },
  onyx: { element: 'onyx', name: 'Oniks', color: '#a855f7', statLabel: '+% Kaçınma & Zırh', baseValue: 2 },
};

export const DRAGON_WHEEL_MAX_ENERGY_SEC = 10800; // 180 min (3 saat) full charge
export const COR_DRACONIS_GOLD_COST = 18_000;
export const TIME_ELIXIR_GOLD_COST = 20_000;

export function getDragonStoneValue(element: DragonStoneElement, tier: number, slotPlus = 0): number {
  const mults = [1, 1.6, 2.5, 3.8, 5.5, 8, 11.5, 16.5, 24, 36, 54, 82, 125];
  const m = mults[Math.max(0, Math.min(DRAGON_MAX_TIER, tier))];
  const plusMult = 1 + Math.max(0, Math.min(DRAGON_WHEEL_MAX_PLUS, slotPlus)) * 0.08;
  return Math.round(DRAGON_ELEMENT_DEFS[element].baseValue * m * plusMult);
}

export const MAX_UNIQUE_EQUIPPED = 4;

export function getDragonWheelPlusCost(currentPlus = 0): {
  gold: number;
  enchantPowder: number;
  arcaneDust: number;
  ancientFragment: number;
} {
  const p = Math.max(0, currentPlus);
  const clampedExp = Math.min(p, 24);
  return {
    gold: Math.round(35_000 * Math.pow(1.48, clampedExp) * (p > 24 ? 1 + (p - 24) * 0.45 : 1)),
    enchantPowder: Math.round(10 + p * 6),
    arcaneDust: Math.round(8 + p * 5),
    ancientFragment: p >= 5 ? Math.round(2 + (p - 5) * 2) : 0,
  };
}

export function getDragonStoneName(ds: DragonStone): string {
  return `${DRAGON_TIER_NAMES[ds.tier] ?? 'Kozmik'} Ejderha ${DRAGON_ELEMENT_DEFS[ds.element].name}u`;
}

export function rollDragonStone(
  forcedTier?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12
): DragonStone {
  const element = DRAGON_ELEMENTS[Math.floor(Math.random() * DRAGON_ELEMENTS.length)];
  const r = Math.random();
  const tier: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 =
    forcedTier ?? (r < 0.04 ? 2 : r < 0.28 ? 1 : 0);
  return {
    id: `ds-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    element,
    tier,
  };
}

export const DRAGON_FUSE_CHANCES = [0.75, 0.65, 0.55, 0.45, 0.38, 0.32, 0.28, 0.24, 0.2, 0.16, 0.13, 0.1] as const;
const MAX_TOP_BAG_PER_ELEMENT = 6;

function sampleBinomial(n: number, p: number): number {
  if (n <= 0 || p <= 0) return 0;
  if (p >= 1) return n;
  if (n <= 150) {
    let wins = 0;
    for (let i = 0; i < n; i++) {
      if (Math.random() < p) wins += 1;
    }
    return wins;
  }
  // Box-Muller normal approximation for instant O(1) large-batch fusion
  const u1 = Math.max(1e-7, Math.random());
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const mean = n * p;
  const sd = Math.sqrt(n * p * (1 - p));
  return Math.max(0, Math.min(n, Math.round(mean + z * sd)));
}

function makeEmptyDragonCountMatrix(): Record<DragonStoneElement, number[]> {
  return {
    ruby: Array(DRAGON_MAX_TIER + 1).fill(0),
    jade: Array(DRAGON_MAX_TIER + 1).fill(0),
    sapphire: Array(DRAGON_MAX_TIER + 1).fill(0),
    garnet: Array(DRAGON_MAX_TIER + 1).fill(0),
    diamond: Array(DRAGON_MAX_TIER + 1).fill(0),
    onyx: Array(DRAGON_MAX_TIER + 1).fill(0),
  };
}

function distributeCorCountsO1(
  count: number,
  target: Record<DragonStoneElement, number[]>
): void {
  if (count <= 0) return;
  if (count <= 120) {
    for (let i = 0; i < count; i++) {
      const el = DRAGON_ELEMENTS[Math.floor(Math.random() * DRAGON_ELEMENTS.length)];
      const r = Math.random();
      const tier = r < 0.04 ? 2 : r < 0.28 ? 1 : 0;
      target[el][tier] += 1;
    }
    return;
  }
  // Exact proportional split + slight randomness via binomial cascade
  let remaining = count;
  for (let i = 0; i < DRAGON_ELEMENTS.length; i++) {
    const el = DRAGON_ELEMENTS[i];
    const leftEls = DRAGON_ELEMENTS.length - i;
    const elCount =
      leftEls === 1 ? remaining : sampleBinomial(remaining, 1 / leftEls);
    remaining -= elCount;
    const t2 = sampleBinomial(elCount, 0.04);
    const remAfterT2 = elCount - t2;
    const t1 = sampleBinomial(remAfterT2, 0.24 / 0.96);
    const t0 = remAfterT2 - t1;
    target[el][0] += t0;
    target[el][1] += t1;
    target[el][2] += t2;
  }
}

export interface DragonBatchResult {
  bag: DragonStone[];
  equipped: Partial<Record<DragonStoneElement, DragonStone | null>>;
  opened: number;
  totalAttempts: number;
  totalSuccess: number;
  swappedCount: number;
  mitsiCreated: number;
  overflowTrimmed: number;
}

export function batchProcessDragonStones(options: {
  openCorCount: number;
  fuseAll: boolean;
  autoEquip: boolean;
  existingBag: DragonStone[];
  equipped: Partial<Record<DragonStoneElement, DragonStone | null>>;
}): DragonBatchResult {
  const { openCorCount, fuseAll, autoEquip, existingBag, equipped } = options;
  const counts = makeEmptyDragonCountMatrix();
  for (const ds of existingBag) {
    const t = Math.max(0, Math.min(DRAGON_MAX_TIER, ds.tier));
    counts[ds.element][t] += 1;
  }

  distributeCorCountsO1(openCorCount, counts);

  let totalAttempts = 0;
  let totalSuccess = 0;
  let mitsiCreated = 0;

  if (fuseAll) {
    for (const el of DRAGON_ELEMENTS) {
      const row = counts[el];
      for (let tier = 0; tier < DRAGON_MAX_TIER; tier++) {
        const chance = DRAGON_FUSE_CHANCES[tier] ?? 0.2;
        while (row[tier] >= 2) {
          const pairs = Math.floor(row[tier] / 2);
          const odd = row[tier] % 2;
          const wins = sampleBinomial(pairs, chance);
          const losses = pairs - wins;
          totalAttempts += pairs;
          totalSuccess += wins;
          row[tier + 1] += wins;
          if (tier >= 4) mitsiCreated += wins;
          row[tier] = odd + losses;
        }
      }
    }
  }

  const nextEquipped: Partial<Record<DragonStoneElement, DragonStone | null>> = { ...equipped };
  let swappedCount = 0;
  const now = Date.now();
  let seq = 0;
  const makeStone = (el: DragonStoneElement, tier: number): DragonStone => {
    seq += 1;
    return {
      id: `ds-${now}-${seq}-${Math.random().toString(36).slice(2, 6)}`,
      element: el,
      tier: Math.max(0, Math.min(DRAGON_MAX_TIER, tier)) as DragonStone['tier'],
    };
  };

  if (autoEquip) {
    for (const el of DRAGON_ELEMENTS) {
      const curEq = nextEquipped[el];
      const curTier = curEq ? curEq.tier : -1;
      for (let tier = DRAGON_MAX_TIER; tier > curTier; tier--) {
        if (counts[el][tier] > 0) {
          counts[el][tier] -= 1;
          if (curEq) counts[el][curEq.tier] += 1;
          nextEquipped[el] = makeStone(el, tier);
          swappedCount += 1;
          break;
        }
      }
    }
  }

  const bag: DragonStone[] = [];
  let overflowTrimmed = 0;
  for (const el of DRAGON_ELEMENTS) {
    for (let tier = DRAGON_MAX_TIER; tier >= 0; tier--) {
      const avail = counts[el][tier];
      if (avail <= 0) continue;
      const cap = tier === DRAGON_MAX_TIER ? MAX_TOP_BAG_PER_ELEMENT : fuseAll ? 4 : 12;
      const keep = Math.min(avail, cap);
      if (avail > keep) overflowTrimmed += avail - keep;
      for (let k = 0; k < keep; k++) {
        bag.push(makeStone(el, tier));
      }
    }
  }

  return {
    bag,
    equipped: nextEquipped,
    opened: openCorCount,
    totalAttempts,
    totalSuccess,
    swappedCount,
    mitsiCreated,
    overflowTrimmed,
  };
}

export function computeDragonWheelBonuses(
  equipped?: Partial<Record<DragonStoneElement, DragonStone | null>>,
  active?: boolean,
  energySec = 0,
  slotPlusMap?: Partial<Record<DragonStoneElement, number>>
) {
  const out = {
    damagePct: 0,
    hpPct: 0,
    skillDamagePct: 0,
    expGoldPct: 0,
    critDamage: 0,
    dodgePct: 0,
    armorFlat: 0,
    setActive: false,
    equippedCount: 0,
  };
  if (!equipped) return out;
  let count = 0;
  for (const el of DRAGON_ELEMENTS) {
    if (equipped[el]) count += 1;
  }
  out.equippedCount = count;
  if (!active || energySec <= 0) return out;

  for (const el of DRAGON_ELEMENTS) {
    const ds = equipped[el];
    if (!ds) continue;
    const slotPlus = slotPlusMap?.[el] ?? 0;
    const val = getDragonStoneValue(el, ds.tier, slotPlus);
    if (el === 'ruby') out.damagePct += val;
    if (el === 'jade') out.hpPct += val;
    if (el === 'sapphire') out.skillDamagePct += val;
    if (el === 'garnet') out.expGoldPct += val;
    if (el === 'diamond') out.critDamage += val;
    if (el === 'onyx') {
      out.dodgePct += Math.min(24, Math.round(val * 0.45));
      out.armorFlat += val * 15;
    }
  }

  // Full 6-stone wheel set bonus!
  if (count === 6) {
    out.setActive = true;
    const minTier = Math.min(...DRAGON_ELEMENTS.map((el) => equipped[el]?.tier ?? 0));
    const tierBoost = minTier >= 8 ? 2.2 : minTier >= 6 ? 1.6 : 1;
    out.damagePct += Math.round(18 * tierBoost);
    out.hpPct += Math.round(15 * tierBoost);
    out.critDamage += Math.round(25 * tierBoost);
  }
  return out;
}

// ============================================================
// 3. METİN2 — OMUZ KUŞAĞI (10 KADEME + +0..+15 GELİŞTİRME)
// ============================================================
export const SASH_GRADES = [
  { grade: 0, name: 'Basit Omuz Kuşağı', pct: 5, costGold: 0, costPowder: 0, costDust: 0, color: '#94a3b8' },
  { grade: 1, name: 'Usta Omuz Kuşağı', pct: 10, costGold: 25_000, costPowder: 12, costDust: 0, color: '#38bdf8' },
  { grade: 2, name: 'Hakim Omuz Kuşağı', pct: 15, costGold: 75_000, costPowder: 24, costDust: 0, color: '#a855f7' },
  { grade: 3, name: 'Kral Omuz Kuşağı', pct: 20, costGold: 180_000, costPowder: 40, costDust: 0, color: '#fbbf24' },
  { grade: 4, name: 'İmparator Kuşağı', pct: 25, costGold: 420_000, costPowder: 65, costDust: 0, color: '#f43f5e' },
  { grade: 5, name: 'Kadim Omuz Kuşağı', pct: 30, costGold: 950_000, costPowder: 100, costDust: 55, color: '#fb923c' },
  { grade: 6, name: 'Ejderha Omuz Kuşağı', pct: 36, costGold: 2_100_000, costPowder: 150, costDust: 95, color: '#ef4444' },
  { grade: 7, name: 'İlahi Omuz Kuşağı', pct: 42, costGold: 4_500_000, costPowder: 220, costDust: 150, color: '#e879f9' },
  { grade: 8, name: 'Kozmik Omuz Kuşağı', pct: 48, costGold: 9_800_000, costPowder: 320, costDust: 240, color: '#22d3ee' },
  { grade: 9, name: 'Aşkın Sonsuzluk Kuşağı', pct: 55, costGold: 22_000_000, costPowder: 480, costDust: 380, color: '#f8fafc' },
] as const;

export function getSashPlusCost(currentPlus = 0, grade = 0): {
  gold: number;
  enchantPowder: number;
  arcaneDust: number;
} {
  const p = Math.max(0, currentPlus);
  const gMult = 1 + Math.max(0, grade) * 0.25;
  return {
    gold: Math.round(45_000 * Math.pow(1.42, p) * gMult),
    enchantPowder: Math.round((12 + p * 6) * (1 + Math.max(0, grade) * 0.12)),
    arcaneDust: Math.round((8 + p * 5) * (1 + Math.max(0, grade) * 0.12)),
  };
}

export function createDefaultSash(): SashState {
  return { grade: 0, plus: 0, absorbedItem: null };
}

export function getSashAbsorptionPct(sash?: SashState): number {
  const g = Math.max(0, Math.min(SASH_GRADES.length - 1, sash?.grade ?? 0));
  const plus = Math.max(0, Math.min(SASH_MAX_PLUS, sash?.plus ?? 0));
  return SASH_GRADES[g].pct + plus * 2;
}

// ============================================================
// 4. KNIGHT ONLINE — UNIQUE TAKILAR (OLD → NORMAL → +1/+2/+3)
// ============================================================
export const UNIQUE_TIER_LABELS = ['Old', 'Normal', '+1', '+2', '+3'] as const;
export const UNIQUE_TIER_COLORS = ['#94a3b8', '#38bdf8', '#22c55e', '#fbbf24', '#f43f5e'] as const;

export interface UniqueAccessoryDef {
  id: UniqueAccessoryId;
  name: string;
  desc: string;
  color: string;
  statsAtTier0: {
    damagePct?: number;
    hpPct?: number;
    armorFlat?: number;
    critChance?: number;
    critDamage?: number;
    bossDmgPct?: number;
    expPct?: number;
    goldPct?: number;
    dropPct?: number;
    lifestealPct?: number;
  };
}

export const UNIQUE_ACCESSORY_ORDER: UniqueAccessoryId[] = [
  'iron_neck',
  'ring_of_life',
  'ring_of_courage',
  'diamond_ring',
  'elf_belt',
  'spirit_earring',
];

export const UNIQUE_ACCESSORY_DEFS: Record<UniqueAccessoryId, UniqueAccessoryDef> = {
  iron_neck: {
    id: 'iron_neck',
    name: 'Demir Kolye (Iron Neck)',
    desc: 'Zırh ve hayatta kalmanın efsanesi',
    color: '#94a3b8',
    statsAtTier0: { armorFlat: 45, hpPct: 6 },
  },
  ring_of_life: {
    id: 'ring_of_life',
    name: 'Yaşam Yüzüğü (ROL)',
    desc: 'Can çalma ve dayanıklılık sağlar',
    color: '#10b981',
    statsAtTier0: { hpPct: 8, lifestealPct: 1.5 },
  },
  ring_of_courage: {
    id: 'ring_of_courage',
    name: 'Cesaret Yüzüğü (ROC)',
    desc: 'Saf saldırı ve boss gücü',
    color: '#ef4444',
    statsAtTier0: { damagePct: 6, bossDmgPct: 8 },
  },
  diamond_ring: {
    id: 'diamond_ring',
    name: 'Elmas Yüzük',
    desc: 'Kritik vuruş ustalarının tercihi',
    color: '#38bdf8',
    statsAtTier0: { critChance: 2.5, critDamage: 14 },
  },
  elf_belt: {
    id: 'elf_belt',
    name: 'Elf Kemeri',
    desc: 'Hazine ve tecrübe şansı artırır',
    color: '#fbbf24',
    statsAtTier0: { expPct: 8, goldPct: 10, dropPct: 8 },
  },
  spirit_earring: {
    id: 'spirit_earring',
    name: 'Ruh Küpesi',
    desc: 'Dengeli hasar ve kritik dengesi',
    color: '#a855f7',
    statsAtTier0: { damagePct: 5, critDamage: 10, hpPct: 4 },
  },
};

export function getUniqueTierMult(tier: number): number {
  const mults = [1, 1.45, 2.0, 2.75, 3.8];
  return mults[Math.max(0, Math.min(4, tier))];
}

export function getUniqueMergeCostGold(tier: number): number {
  return [20_000, 60_000, 150_000, 350_000][Math.max(0, Math.min(3, tier))];
}

export function getUniqueAccessoryName(u: UniqueAccessoryItem): string {
  const base = UNIQUE_ACCESSORY_DEFS[u.kind].name;
  const t = UNIQUE_TIER_LABELS[u.tier];
  return u.tier === 0 ? `Old ${base}` : u.tier === 1 ? base : `${base} ${t}`;
}

export function rollOldUniqueAccessory(forcedKind?: UniqueAccessoryId): UniqueAccessoryItem {
  const kind =
    forcedKind ?? UNIQUE_ACCESSORY_ORDER[Math.floor(Math.random() * UNIQUE_ACCESSORY_ORDER.length)];
  return {
    id: `uq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind,
    tier: 0,
  };
}

export function computeEquippedUniqueBonuses(
  all?: UniqueAccessoryItem[],
  equippedIds?: string[]
) {
  const out = {
    damagePct: 0,
    hpPct: 0,
    armorFlat: 0,
    critChance: 0,
    critDamage: 0,
    bossDmgPct: 0,
    expPct: 0,
    goldPct: 0,
    dropPct: 0,
    lifestealPct: 0,
  };
  if (!all || !equippedIds || equippedIds.length === 0) return out;
  const set = new Set(equippedIds);
  for (const u of all) {
    if (!set.has(u.id)) continue;
    const def = UNIQUE_ACCESSORY_DEFS[u.kind];
    const m = getUniqueTierMult(u.tier);
    const s = def.statsAtTier0;
    if (s.damagePct) out.damagePct += Math.round(s.damagePct * m);
    if (s.hpPct) out.hpPct += Math.round(s.hpPct * m);
    if (s.armorFlat) out.armorFlat += Math.round(s.armorFlat * m);
    if (s.critChance) out.critChance += Number((s.critChance * m).toFixed(1));
    if (s.critDamage) out.critDamage += Math.round(s.critDamage * m);
    if (s.bossDmgPct) out.bossDmgPct += Math.round(s.bossDmgPct * m);
    if (s.expPct) out.expPct += Math.round(s.expPct * m);
    if (s.goldPct) out.goldPct += Math.round(s.goldPct * m);
    if (s.dropPct) out.dropPct += Math.round(s.dropPct * m);
    if (s.lifestealPct) out.lifestealPct += Number((s.lifestealPct * m).toFixed(1));
  }
  return out;
}

// ============================================================
// 5. KNIGHT ONLINE — CHAOS STONE & MONSTER STONE ENEMIES
// ============================================================
export const CHAOS_STONE_KILL_REQ = 60;

export function createChaosStoneEnemy(
  wave: number,
  floor: number,
  prestige: number,
  charPrestige: number
): EnemyEntity {
  const tier = Math.floor(Math.max(prestige, charPrestige) / 10);
  const pHpMult = tier > 0 ? Math.pow(1.45, tier) : 1;
  const pAtkMult = tier > 0 ? Math.pow(1.28, tier) : 1;
  const baseFloor = Math.max(10, floor);
  const scale = Math.pow(1.11, baseFloor - 1) * (1 + prestige * 0.3) * pHpMult;

  if (wave === 1) {
    const maxHp = Math.round(1600 * scale);
    return {
      id: `chaos-stone-${Date.now()}`,
      name: 'Kaos Taşı (Chaos Stone)',
      title: 'Kırınca Mini-Bosslar Fırlar!',
      isBoss: true,
      floor: Math.min(100, baseFloor),
      hp: maxHp,
      maxHp,
      attack: Math.round(25 * Math.pow(1.06, baseFloor - 1) * pAtkMult),
      armor: Math.round(45 * Math.pow(1.04, baseFloor - 1)),
      attackCooldown: 2.4,
      maxAttackCooldown: 2.4,
      color: '#a855f7',
      kind: 'golem',
      x: 78,
      hitFlash: 0,
      bleedStacks: 0,
      frozenTimer: 0,
      variant: 'normal',
      shield: Math.round(maxHp * 0.2),
      maxShield: Math.round(maxHp * 0.2),
    };
  }

  const bosses = [
    { name: 'Talos Muhafızı', color: '#f59e0b', kind: 'golem' as const },
    { name: 'Yılan Kraliçe', color: '#22c55e', kind: 'wraith' as const },
    { name: 'Felankor Yankısı', color: '#ef4444', kind: 'boss' as const },
  ];
  const chosen = bosses[(wave - 2) % bosses.length];
  const maxHp = Math.round((wave === 4 ? 2200 : 1250) * scale);
  return {
    id: `chaos-boss-${wave}-${Date.now()}`,
    name: chosen.name,
    title: 'Kaos Taşı İstila Bossu',
    isBoss: true,
    floor: Math.min(100, baseFloor),
    hp: maxHp,
    maxHp,
    attack: Math.round((wave === 4 ? 72 : 52) * Math.pow(1.08, baseFloor - 1) * pAtkMult),
    armor: Math.round(40 * Math.pow(1.05, baseFloor - 1)),
    attackCooldown: 1.65,
    maxAttackCooldown: 1.65,
    color: chosen.color,
    kind: chosen.kind,
    x: 82,
    hitFlash: 0,
    bleedStacks: 0,
    frozenTimer: 0,
    variant: 'normal',
    shield: wave === 4 ? Math.round(maxHp * 0.15) : 0,
    maxShield: wave === 4 ? Math.round(maxHp * 0.15) : 0,
  };
}

export function createMonsterStoneEnemy(
  wave: number,
  floor: number,
  prestige: number,
  charPrestige: number
): EnemyEntity {
  const isBoss = wave >= 4;
  const tier = Math.floor(Math.max(prestige, charPrestige) / 10);
  const pHpMult = tier > 0 ? Math.pow(1.45, tier) : 1;
  const pAtkMult = tier > 0 ? Math.pow(1.28, tier) : 1;
  const baseFloor = Math.max(8, floor);
  const scale = Math.pow(1.1, baseFloor - 1) * (1 + prestige * 0.25) * pHpMult;
  const maxHp = Math.round((isBoss ? 1450 : 420) * scale);
  return {
    id: `ms-mob-${wave}-${Date.now()}`,
    name: isBoss ? 'Harpy Efendisi (MS Boss)' : `Taş Muhafızı ${wave}`,
    title: isBoss ? 'Garanti Old Unique Takı Düşürür!' : 'Monster Stone Yaratığı',
    isBoss,
    floor: Math.min(100, baseFloor),
    hp: maxHp,
    maxHp,
    attack: Math.round((isBoss ? 56 : 28) * Math.pow(1.07, baseFloor - 1) * pAtkMult),
    armor: Math.round((isBoss ? 38 : 18) * Math.pow(1.04, baseFloor - 1)),
    attackCooldown: isBoss ? 1.6 : 1.9,
    maxAttackCooldown: isBoss ? 1.6 : 1.9,
    color: isBoss ? '#38bdf8' : '#64748b',
    kind: isBoss ? 'boss' : 'skeleton',
    x: 82,
    hitFlash: 0,
    bleedStacks: 0,
    frozenTimer: 0,
    variant: isBoss ? 'normal' : 'elite',
  };
}

// ============================================================
// 6. DIABLO 4 — GÜÇ KODEKSİ (ASPECT IMPRINTING)
// ============================================================
export interface AspectDef {
  id: AspectId;
  name: string;
  desc: string;
  color: string;
  valueAtTier1: number;
  stepPerTier: number;
  unit: string;
}

export const ASPECT_ORDER: AspectId[] = [
  'storm_call',
  'frost_breaker',
  'immortal_aegis',
  'vampire_night',
  'fury_surge',
  'dragon_heart',
  'golden_shower',
  'shadow_step',
  'rune_echo',
  'boss_executioner',
];

export const ASPECT_DEFS: Record<AspectId, AspectDef> = {
  storm_call: {
    id: 'storm_call',
    name: 'Yıldırım Çağı',
    desc: 'Kritik vuruşlar ekstra yıldırım darbesi indirir (% saldırı gücü).',
    color: '#38bdf8',
    valueAtTier1: 35,
    stepPerTier: 12,
    unit: '%',
  },
  frost_breaker: {
    id: 'frost_breaker',
    name: 'Buz Kıran',
    desc: 'Donmuş düşmanlara verilen tüm hasarı artırır.',
    color: '#67e8f9',
    valueAtTier1: 30,
    stepPerTier: 10,
    unit: '%',
  },
  immortal_aegis: {
    id: 'immortal_aegis',
    name: 'Ölümsüz Kalkan',
    desc: 'Can %40 altındayken darbe alınca otomatik kalkan verir (% Maks. Can).',
    color: '#60a5fa',
    valueAtTier1: 20,
    stepPerTier: 6,
    unit: '%',
  },
  vampire_night: {
    id: 'vampire_night',
    name: 'Vampir Gecesi',
    desc: 'Kalıcı can çalma ve maksimum can bonusu.',
    color: '#ef4444',
    valueAtTier1: 3,
    stepPerTier: 1,
    unit: '%',
  },
  fury_surge: {
    id: 'fury_surge',
    name: 'Fırtına Öfkesi',
    desc: 'Kalıcı saldırı hızını ve kritik şansını artırır.',
    color: '#f59e0b',
    valueAtTier1: 8,
    stepPerTier: 3,
    unit: '%',
  },
  dragon_heart: {
    id: 'dragon_heart',
    name: 'Ejderha Kalbi',
    desc: 'Tüm hasar ve maksimum canı kalıcı büyütür.',
    color: '#f97316',
    valueAtTier1: 12,
    stepPerTier: 4,
    unit: '%',
  },
  golden_shower: {
    id: 'golden_shower',
    name: 'Altın Yağmuru',
    desc: 'Altın ve eşya düşürme şansını katlar.',
    color: '#fbbf24',
    valueAtTier1: 20,
    stepPerTier: 8,
    unit: '%',
  },
  shadow_step: {
    id: 'shadow_step',
    name: 'Gölge Yürüyüşü',
    desc: 'Kaçınma şansı ve kritik hasarı artırır.',
    color: '#a855f7',
    valueAtTier1: 5,
    stepPerTier: 2,
    unit: '%',
  },
  rune_echo: {
    id: 'rune_echo',
    name: 'Rün Yankısı',
    desc: 'Yetenek hasarını güçlü şekilde artırır.',
    color: '#c084fc',
    valueAtTier1: 16,
    stepPerTier: 6,
    unit: '%',
  },
  boss_executioner: {
    id: 'boss_executioner',
    name: 'Boss Celladı',
    desc: 'Bosslara karşı ekstra hasar verir.',
    color: '#f43f5e',
    valueAtTier1: 18,
    stepPerTier: 6,
    unit: '%',
  },
};

export const ASPECT_IMPRINT_GOLD = 25_000;
export const ASPECT_IMPRINT_POWDER = 8;

export function getAspectPowerValue(id: AspectId, tier = 1): number {
  const def = ASPECT_DEFS[id];
  const clamped = Math.max(1, Math.min(15, tier));
  return def.valueAtTier1 + (clamped - 1) * def.stepPerTier;
}

export function rollRandomAspect(): AspectId {
  return ASPECT_ORDER[Math.floor(Math.random() * ASPECT_ORDER.length)];
}

// ============================================================
// 7. DIABLO 4 — MASTERWORKING (24 KADEMELİ + 4/8/12/16/20/24 CRIT!)
// ============================================================
export const MAX_MASTERWORK_LEVEL = 24;

export function getMasterworkCost(currentMw = 0): {
  gold: number;
  enchantPowder: number;
  arcaneDust: number;
  ancientFragment: number;
} {
  return {
    gold: Math.round(14_000 * Math.pow(1.32, Math.min(currentMw, 40))),
    enchantPowder: 4 + currentMw * 2,
    arcaneDust: 2 + Math.floor(currentMw * 1.4),
    ancientFragment: currentMw >= 3 ? Math.floor((currentMw - 1) / 2) : 0,
  };
}

export const MASTERWORK_RESET_GOLD = 30_000;

export function getMasterworkCritColor(critCount = 0): string {
  if (critCount >= 6) return '#67e8f9'; // Prizmatik (6x Crit!)
  if (critCount >= 4) return '#f43f5e'; // Kızıl (4-5x Crit!)
  if (critCount >= 3) return '#f97316'; // Turuncu (Triple Crit!)
  if (critCount === 2) return '#facc15'; // Sarı (Double Crit!)
  if (critCount === 1) return '#38bdf8'; // Mavi (Single Crit!)
  return 'transparent';
}

export function countGreaterAffixes(item: Item): number {
  return item.affixes.filter((a) => a.isGreater).length;
}

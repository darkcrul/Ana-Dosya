import {
  CombatStatKey,
  EquipSlot,
  HeroClass,
  Item,
  ItemAffix,
  MutatorId,
  OmegaState,
  ParagonBranchId,
  PlayerProgress,
  Rarity,
  Stone,
  StoneKind,
  TriggerRuneId,
} from '../types/game';
import { HERO_CLASSES } from './classes';
import { ALL_EQUIP_SLOTS } from './deepSystems';
import { rollSingleAffix } from './itemsAndStones';
import { getBestiaryStars } from './deepSystems';

// =========================================================================
// DEFAULT STATE & NORMALIZER
// =========================================================================
export function createDefaultOmegaState(): OmegaState {
  return {
    paragonPoints: 0,
    paragonXp: 0,
    paragonNodes: {},
    gemEssence: 0,
    gemMasteryLevel: 0,
    codexCounts: {},
    skillRunes: {},
    activeTriggerRunes: [],
    affixLockStones: 3,
    corruptSeals: 2,
    claimedJournalIds: [],
    contractProgress: {},
    contractCompletions: {},
    activeMutators: [],
    classLegacyPoints: {},
    corruptCount: 0,
    rerollCount: 0,
    gemMeltCount: 0,
    totalAdaptiveKills: 0,
  };
}

export function ensureOmegaState(omega?: OmegaState): OmegaState {
  const base = createDefaultOmegaState();
  if (!omega) return base;
  return {
    ...base,
    ...omega,
    paragonNodes: omega.paragonNodes ?? {},
    codexCounts: omega.codexCounts ?? {},
    skillRunes: omega.skillRunes ?? {},
    activeTriggerRunes: Array.isArray(omega.activeTriggerRunes)
      ? omega.activeTriggerRunes.slice(0, 2)
      : [],
    claimedJournalIds: Array.isArray(omega.claimedJournalIds)
      ? omega.claimedJournalIds
      : [],
    contractProgress: omega.contractProgress ?? {},
    contractCompletions: omega.contractCompletions ?? {},
    activeMutators: Array.isArray(omega.activeMutators) ? omega.activeMutators : [],
    classLegacyPoints: omega.classLegacyPoints ?? {},
  };
}

// =========================================================================
// 1. PARAGON / KADİM ÇARK (4 BRANCHES × 5 NODES = 20 NODES)
// =========================================================================
export interface ParagonNodeDef {
  id: string;
  branch: ParagonBranchId;
  name: string;
  desc: string;
  stat: CombatStatKey | 'hpPct' | 'armorPct' | 'attackPct';
  perLevel: number;
  maxLevel: number;
  suffix: string;
}

export const PARAGON_BRANCH_META: Record<
  ParagonBranchId,
  { label: string; color: string; desc: string }
> = {
  destruction: {
    label: 'Yıkım',
    color: '#f43f5e',
    desc: 'Saf saldırı, kritik patlama ve boss eritme.',
  },
  bastion: {
    label: 'Kale',
    color: '#38bdf8',
    desc: 'Maksimum can, zırh, kaçınma ve can çalma.',
  },
  fortune: {
    label: 'Hazine',
    color: '#fbbf24',
    desc: 'Altın, ganimet, EXP ve nadir düşürme.',
  },
  mastery: {
    label: 'Ustalık',
    color: '#a855f7',
    desc: 'Yetenek gücü, saldırı hızı ve tüm stat çarpanı.',
  },
};

export const PARAGON_NODES: ParagonNodeDef[] = [
  // Yıkım
  { id: 'p_des_atk', branch: 'destruction', name: 'Kızıl Bıçak', desc: 'Saldırı Gücü +%3', stat: 'attackPct', perLevel: 3, maxLevel: 40, suffix: '%' },
  { id: 'p_des_crit', branch: 'destruction', name: 'Keskin Göz', desc: 'Kritik Şansı +%0.8', stat: 'critChance', perLevel: 0.8, maxLevel: 30, suffix: '%' },
  { id: 'p_des_cdmg', branch: 'destruction', name: 'İnfaz Darbesi', desc: 'Kritik Hasar +%6', stat: 'critDamage', perLevel: 6, maxLevel: 40, suffix: '%' },
  { id: 'p_des_boss', branch: 'destruction', name: 'Kral Avcısı', desc: 'Tüm Hasar +%4', stat: 'bonusDamagePct', perLevel: 4, maxLevel: 35, suffix: '%' },
  { id: 'p_des_dmg', branch: 'destruction', name: 'Yıkım Mührü', desc: 'Yetenek Hasarı +%4', stat: 'skillDamagePct', perLevel: 4, maxLevel: 50, suffix: '%' },
  // Kale
  { id: 'p_bas_hp', branch: 'bastion', name: 'Titan Kanı', desc: 'Maksimum Can +%4', stat: 'hpPct', perLevel: 4, maxLevel: 40, suffix: '%' },
  { id: 'p_bas_arm', branch: 'bastion', name: 'Çelik Deri', desc: 'Zırh +%4', stat: 'armorPct', perLevel: 4, maxLevel: 35, suffix: '%' },
  { id: 'p_bas_ls', branch: 'bastion', name: 'Kan Paktı', desc: 'Can Çalma +%0.6', stat: 'lifestealPct', perLevel: 0.6, maxLevel: 25, suffix: '%' },
  { id: 'p_bas_ddg', branch: 'bastion', name: 'Rüzgar Adımı', desc: 'Kaçınma +%0.6', stat: 'dodgePct', perLevel: 0.6, maxLevel: 25, suffix: '%' },
  { id: 'p_bas_flat', branch: 'bastion', name: 'Kale Yüreği', desc: 'Maksimum Can +350', stat: 'maxHpFlat', perLevel: 350, maxLevel: 50, suffix: '' },
  // Hazine
  { id: 'p_for_gold', branch: 'fortune', name: 'Altın Dokunuş', desc: 'Altın +%6', stat: 'goldBonusPct', perLevel: 6, maxLevel: 40, suffix: '%' },
  { id: 'p_for_exp', branch: 'fortune', name: 'Bilgelik Çarkı', desc: 'EXP +%6', stat: 'expBonusPct', perLevel: 6, maxLevel: 40, suffix: '%' },
  { id: 'p_for_drop', branch: 'fortune', name: 'Ganimet Mıknatısı', desc: 'Eşya Drop +%3', stat: 'itemDropPct', perLevel: 3, maxLevel: 30, suffix: '%' },
  { id: 'p_for_bossg', branch: 'fortune', name: 'Hazine Avcısı', desc: 'Hasar +%2.5', stat: 'bonusDamagePct', perLevel: 2.5, maxLevel: 30, suffix: '%' },
  { id: 'p_for_flatg', branch: 'fortune', name: 'Kral Hazinesi', desc: 'Altın +%10', stat: 'goldBonusPct', perLevel: 10, maxLevel: 50, suffix: '%' },
  // Ustalık
  { id: 'p_mas_sk', branch: 'mastery', name: 'Rünik Akış', desc: 'Yetenek Hasarı +%4', stat: 'skillDamagePct', perLevel: 4, maxLevel: 40, suffix: '%' },
  { id: 'p_mas_spd', branch: 'mastery', name: 'Yıldırım Refleks', desc: 'Saldırı Hızı +%2', stat: 'attackSpeedPct', perLevel: 2, maxLevel: 25, suffix: '%' },
  { id: 'p_mas_crit', branch: 'mastery', name: 'Usta Vuruş', desc: 'Kritik Hasar +%5', stat: 'critDamage', perLevel: 5, maxLevel: 30, suffix: '%' },
  { id: 'p_mas_all', branch: 'mastery', name: 'Kadim Denge', desc: 'Tüm Hasar +%2.5', stat: 'bonusDamagePct', perLevel: 2.5, maxLevel: 40, suffix: '%' },
  { id: 'p_mas_vit', branch: 'mastery', name: 'Ölümsüz Ruh', desc: 'Can +%3', stat: 'hpPct', perLevel: 3, maxLevel: 40, suffix: '%' },
];

export function getParagonXpNeeded(totalParagonPointsEarned: number): number {
  return Math.round(18000 + totalParagonPointsEarned * 4500);
}

/**
 * O(1) arithmetic series solver for Paragon overflow XP so massive high-tier
 * EXP drops (e.g. Kademe 54+) never stall or loop forever on float precision loss.
 */
export function resolveParagonXpGain(
  currentParagonXp: number,
  totalEarnedPoints: number,
  gainedExp: number
): { gainedPoints: number; remainingXp: number } {
  const safeStartXp = Number.isFinite(currentParagonXp) && currentParagonXp > 0 ? currentParagonXp : 0;
  const safeGain = Number.isFinite(gainedExp) && gainedExp > 0 ? gainedExp : 0;
  const safeBase = Number.isFinite(totalEarnedPoints) && totalEarnedPoints > 0 ? Math.floor(totalEarnedPoints) : 0;
  const totalXp = safeStartXp + safeGain;
  if (!Number.isFinite(totalXp) || totalXp <= 0) {
    return { gainedPoints: 0, remainingXp: 0 };
  }
  const d = 4500;
  const a = 18000 + safeBase * d;
  if (totalXp < a) {
    return { gainedPoints: 0, remainingXp: totalXp };
  }
  const costOf = (k: number) => k * a + (d * k * (k - 1)) / 2;
  const hb = (a - d / 2) / d;
  let k = Math.max(0, Math.floor(Math.sqrt(hb * hb + (2 * totalXp) / d) - hb));
  let guard = 0;
  while (guard++ < 8 && k > 0 && costOf(k) > totalXp) k -= 1;
  guard = 0;
  while (guard++ < 8 && costOf(k + 1) <= totalXp) k += 1;
  const remaining = Math.max(0, totalXp - costOf(k));
  return { gainedPoints: k, remainingXp: Number.isFinite(remaining) ? remaining : 0 };
}

// =========================================================================
// 1B. SONSUZ PARAGON ÇEKİRDEĞİ & KAYNAK DÖNÜŞÜMÜ (Sınırsız Endgame Harcama)
// =========================================================================
export interface InfiniteParagonNodeDef {
  id: string;
  name: string;
  desc: string;
  color: string;
  effects: Array<{
    stat: CombatStatKey | 'hpPct' | 'armorPct' | 'attackPct';
    perLevel: number;
    label: string;
    suffix: string;
  }>;
}

export const INFINITE_PARAGON_NODES: InfiniteParagonNodeDef[] = [
  {
    id: 'inf_might',
    name: 'Sonsuz Kudret',
    desc: 'Her seviye kalıcı Saldırı Gücünü artırır (sınırsız).',
    color: '#f43f5e',
    effects: [{ stat: 'attackPct', perLevel: 2, label: 'Saldırı', suffix: '%' }],
  },
  {
    id: 'inf_arcane',
    name: 'Sonsuz Bilgelik',
    desc: 'Her seviye kalıcı Yetenek Hasarını büyütür (sınırsız).',
    color: '#a855f7',
    effects: [{ stat: 'skillDamagePct', perLevel: 3, label: 'Yetenek Hasarı', suffix: '%' }],
  },
  {
    id: 'inf_vital',
    name: 'Sonsuz Yaşam',
    desc: 'Her seviye Maksimum Can ve Zırh kazandırır (sınırsız).',
    color: '#38bdf8',
    effects: [
      { stat: 'hpPct', perLevel: 2, label: 'Maks. Can', suffix: '%' },
      { stat: 'armorPct', perLevel: 2, label: 'Zırh', suffix: '%' },
    ],
  },
  {
    id: 'inf_fortune',
    name: 'Sonsuz Talih',
    desc: 'Her seviye Altın ve Eşya Düşürme şansını artırır (sınırsız).',
    color: '#fbbf24',
    effects: [
      { stat: 'goldBonusPct', perLevel: 4, label: 'Altın', suffix: '%' },
      { stat: 'itemDropPct', perLevel: 1, label: 'Eşya Drop', suffix: '%' },
    ],
  },
];

export function getInfiniteParagonCost(currentLevel: number): number {
  return 1 + Math.floor(Math.max(0, currentLevel) / 25);
}

export function computeInfiniteParagonSpend(
  currentLevel: number,
  availablePoints: number,
  wantedLevels: number
): { levelsGained: number; totalCost: number } {
  let lv = Math.max(0, Math.floor(currentLevel));
  let remaining = Math.max(0, Math.floor(availablePoints));
  let gained = 0;
  let spent = 0;
  const maxTry = Math.max(0, Math.floor(wantedLevels));
  let blockGuard = 0;
  while (gained < maxTry && blockGuard++ < 10_000) {
    const cost = getInfiniteParagonCost(lv);
    if (remaining < cost) break;
    const levelsLeftInBlock = 25 - (lv % 25);
    const maxAffordable = Math.floor(remaining / cost);
    const take = Math.min(maxTry - gained, levelsLeftInBlock, maxAffordable);
    if (take <= 0) break;
    remaining -= take * cost;
    spent += take * cost;
    lv += take;
    gained += take;
  }
  return { levelsGained: gained, totalCost: spent };
}

export type ParagonExchangeId =
  | 'lock_stone'
  | 'corrupt_seal'
  | 'rune_shards'
  | 'soul_essence'
  | 'cor_draconis'
  | 'astral_essence';

export interface ParagonExchangeDef {
  id: ParagonExchangeId;
  name: string;
  desc: string;
  costParagon: number;
  rewardQty: number;
  rewardLabel: string;
  color: string;
}

export const PARAGON_EXCHANGE_DEFS: ParagonExchangeDef[] = [
  {
    id: 'lock_stone',
    name: 'Affix Kilit Taşı',
    desc: 'Efsun çevirirken istediğin statları kilitli tutar.',
    costParagon: 2,
    rewardQty: 1,
    rewardLabel: '+1 Kilit Taşı',
    color: '#38bdf8',
  },
  {
    id: 'corrupt_seal',
    name: 'Karanlık Mühür',
    desc: 'İtem Lab’da eşyalara güçlü Corrupt özelliği basar.',
    costParagon: 3,
    rewardQty: 1,
    rewardLabel: '+1 Karanlık Mühür',
    color: '#f43f5e',
  },
  {
    id: 'rune_shards',
    name: 'Rün Özü',
    desc: 'Kadim Rünleri yükseltmek ve parlatmak için.',
    costParagon: 2,
    rewardQty: 15,
    rewardLabel: '+15 Rün Özü',
    color: '#c084fc',
  },
  {
    id: 'soul_essence',
    name: 'Ruh Özü',
    desc: 'Yükseliş 3.0 Ruh Bağı ve binek açılışları için.',
    costParagon: 2,
    rewardQty: 12,
    rewardLabel: '+12 Ruh Özü',
    color: '#a855f7',
  },
  {
    id: 'cor_draconis',
    name: 'Cor Draconis',
    desc: 'Ejderha Taşı simyası için işlenmemiş kristal sandığı.',
    costParagon: 5,
    rewardQty: 2,
    rewardLabel: '+2 Cor Draconis',
    color: '#fb923c',
  },
  {
    id: 'astral_essence',
    name: 'Kader Özü',
    desc: 'Astral kalıcı yükseliş ağacını besler.',
    costParagon: 3,
    rewardQty: 1,
    rewardLabel: '+1 Kader Özü',
    color: '#fbbf24',
  },
];

// =========================================================================
// 2. ITEM CODEX (7 SLOTS × 3 TIERS = 21 PERMANENT BONUSES)
// =========================================================================
export const CODEX_SLOTS: Array<{
  slot: EquipSlot;
  label: string;
  stat: CombatStatKey | 'hpPct' | 'attackPct';
  bonusPerTier: number;
  suffix: string;
}> = [
  { slot: 'weapon', label: 'Silah Arşivi', stat: 'attackPct', bonusPerTier: 4, suffix: '%' },
  { slot: 'armor', label: 'Zırh Arşivi', stat: 'hpPct', bonusPerTier: 4, suffix: '%' },
  { slot: 'helmet', label: 'Miğfer Arşivi', stat: 'armorFlat', bonusPerTier: 45, suffix: '' },
  { slot: 'boots', label: 'Çizme Arşivi', stat: 'dodgePct', bonusPerTier: 1.5, suffix: '%' },
  { slot: 'ring1', label: 'Sağ Yüzük Arşivi', stat: 'critChance', bonusPerTier: 1.5, suffix: '%' },
  { slot: 'ring2', label: 'Sol Yüzük Arşivi', stat: 'critDamage', bonusPerTier: 8, suffix: '%' },
  { slot: 'necklace', label: 'Kolye Arşivi', stat: 'bonusDamagePct', bonusPerTier: 5, suffix: '%' },
];

export const CODEX_THRESHOLDS = [3, 12, 30];

export function getCodexTier(count = 0): number {
  return CODEX_THRESHOLDS.filter((t) => count >= t).length;
}

// =========================================================================
// 3. KARANLIK MÜHÜR (CORRUPT / VAAL 8 HIGH-RISK OUTCOMES)
// =========================================================================
export interface CorruptResult {
  item: Item;
  label: string;
  outcome: 'god' | 'great' | 'good' | 'cursed';
  desc: string;
}

export function corruptItem(item: Item): CorruptResult {
  if (item.corrupted) {
    return { item, label: item.corruptLabel ?? 'Mühürlü', outcome: 'good', desc: 'Bu eşya zaten mühürlü.' };
  }
  const r = Math.random();
  const next: Item = {
    ...item,
    affixes: item.affixes.map((a) => ({ ...a })),
    sockets: [...item.sockets],
    corrupted: true,
  };

  if (r < 0.14) {
    // God roll: extra socket + +15% base stats
    if (next.maxSockets < 4) {
      next.maxSockets += 1;
      next.sockets.push(null);
    }
    next.baseAttack = Math.round(next.baseAttack * 1.18);
    next.baseArmor = Math.round(next.baseArmor * 1.18);
    next.baseHp = Math.round(next.baseHp * 1.18);
    next.corruptLabel = 'Kadim Kırılma';
    return { item: next, label: next.corruptLabel, outcome: 'god', desc: '+1 Soket & +%18 Taban Stat!' };
  }
  if (r < 0.30) {
    next.baseAttack = Math.round(next.baseAttack * 1.28);
    next.corruptLabel = 'Yıkım Mührü';
    return { item: next, label: next.corruptLabel, outcome: 'great', desc: '+%28 Saldırı Gücü!' };
  }
  if (r < 0.46) {
    next.affixes.push({
      id: `corrupt-cdmg-${Date.now()}`,
      stat: 'critDamage',
      value: 18,
      isGreater: true,
    });
    next.corruptLabel = 'Kızıl Göz';
    return { item: next, label: next.corruptLabel, outcome: 'great', desc: '+%18 Kritik Hasar Efsunu!' };
  }
  if (r < 0.62) {
    next.affixes.push({
      id: `corrupt-boss-${Date.now()}`,
      stat: 'bonusDamagePct',
      value: 20,
      isGreater: true,
    });
    next.corruptLabel = 'Hükümdar Katili';
    return { item: next, label: next.corruptLabel, outcome: 'good', desc: '+%20 Tüm Hasar!' };
  }
  if (r < 0.76) {
    next.baseHp = Math.round(next.baseHp * 1.25);
    next.baseArmor = Math.round(next.baseArmor * 1.25);
    next.corruptLabel = 'Titan Kabuğu';
    return { item: next, label: next.corruptLabel, outcome: 'good', desc: '+%25 Can & Zırh!' };
  }
  if (r < 0.87) {
    next.affixes.push({
      id: `corrupt-ls-${Date.now()}`,
      stat: 'lifestealPct',
      value: 3,
    });
    next.corruptLabel = 'Vampir Damgası';
    return { item: next, label: next.corruptLabel, outcome: 'good', desc: '+%3 Can Çalma!' };
  }
  if (r < 0.94) {
    next.affixes.push({
      id: `corrupt-all-${Date.now()}`,
      stat: 'bonusDamagePct',
      value: 12,
    });
    next.corruptLabel = 'Stabil Mühür';
    return { item: next, label: next.corruptLabel, outcome: 'good', desc: '+%12 Tüm Hasar!' };
  }
  // Cursed risk outcome: slight base drop but huge loot bonus!
  next.baseAttack = Math.max(1, Math.round(next.baseAttack * 0.92));
  next.affixes.push({
    id: `corrupt-loot-${Date.now()}`,
    stat: 'goldBonusPct',
    value: 35,
  });
  next.corruptLabel = 'Lanetli Hazine';
  return { item: next, label: next.corruptLabel, outcome: 'cursed', desc: '-%8 Saldırı ama +%35 Altın!' };
}

export function rerollUnlockedAffixes(item: Item): Item {
  const lockedSet = new Set(item.lockedAffixIds ?? []);
  const newAffixes: ItemAffix[] = item.affixes.map((a) => {
    if (lockedSet.has(a.id)) return a;
    const rolled = rollSingleAffix(item.heroClass, item.itemLevel, item.rarity);
    return { ...rolled, id: a.id };
  });
  return { ...item, affixes: newAffixes };
}

// =========================================================================
// 4. SOCKET RESONANCE (12 COMBINATIONS)
// =========================================================================
export interface SocketResonanceDef {
  id: string;
  name: string;
  desc: string;
  color: string;
  check: (counts: Record<StoneKind, number>, total: number) => boolean;
  bonus: Partial<Record<CombatStatKey | 'hpPct', number>>;
}

export const SOCKET_RESONANCES: SocketResonanceDef[] = [
  { id: 'res_ruby3', name: 'Kızıl Üçlü', desc: '3+ Yakut takılı → +%14 Tüm Hasar', color: '#ef4444', check: (c) => c.ruby >= 3, bonus: { bonusDamagePct: 14 } },
  { id: 'res_sapph3', name: 'Safir Ahenk', desc: '3+ Safir takılı → +%16 Yetenek Hasarı', color: '#3b82f6', check: (c) => c.sapphire >= 3, bonus: { skillDamagePct: 16 } },
  { id: 'res_eme3', name: 'Zümrüt Rüzgarı', desc: '3+ Zümrüt takılı → +%10 Saldırı Hızı & +%4 Kaçınma', color: '#10b981', check: (c) => c.emerald >= 3, bonus: { attackSpeedPct: 10, dodgePct: 4 } },
  { id: 'res_dia3', name: 'Elmas Koro', desc: '3+ Elmas takılı → +%6 Krit Şans & +%24 Krit Hasar', color: '#e2e8f0', check: (c) => c.diamond >= 3, bonus: { critChance: 6, critDamage: 24 } },
  { id: 'res_blood2', name: 'Kan Rezonansı', desc: '2+ Kan Taşı takılı → +%3 Can Çalma & +%10 Can', color: '#e11d48', check: (c) => c.bloodstone >= 2, bonus: { lifestealPct: 3, hpPct: 10 } },
  { id: 'res_wis2', name: 'Bilgelik Çemberi', desc: '2+ Bilgelik takılı → +%28 EXP', color: '#38bdf8', check: (c) => c.wisdom >= 2, bonus: { expBonusPct: 28 } },
  { id: 'res_tre2', name: 'Altın Yansıma', desc: '2+ Hazine takılı → +%32 Altın & +%8 Drop', color: '#fbbf24', check: (c) => c.treasure >= 2, bonus: { goldBonusPct: 32, itemDropPct: 8 } },
  { id: 'res_rune2', name: 'Rün Senfonisi', desc: '2+ Rün takılı → +%18 Tüm Hasar & +%12 Yetenek', color: '#a855f7', check: (c) => c.rune >= 2, bonus: { bonusDamagePct: 18, skillDamagePct: 12 } },
  { id: 'res_hyb1', name: 'Melez Kıvılcım', desc: '1+ Melez Taş takılı → +%10 Tüm Hasar & +%10 Can', color: '#f472b6', check: (c) => c.hybrid >= 1, bonus: { bonusDamagePct: 10, hpPct: 10 } },
  { id: 'res_prism', name: 'Prizmatik Uyum', desc: '4+ farklı taş türü → +%12 Tüm Hasar & +%12 Drop', color: '#22d3ee', check: (c) => Object.values(c).filter((v) => v > 0).length >= 4, bonus: { bonusDamagePct: 12, itemDropPct: 12 } },
  { id: 'res_full10', name: 'Taş Ustası', desc: '10+ toplam taş takılı → +%15 Can & +%18 Krit Hasar', color: '#f59e0b', check: (_, t) => t >= 10, bonus: { hpPct: 15, critDamage: 18 } },
  { id: 'res_full18', name: 'Kusursuz Koleksiyon', desc: '18+ toplam taş takılı → +%25 Tüm Hasar & +%20 Yetenek', color: '#facc15', check: (_, t) => t >= 18, bonus: { bonusDamagePct: 25, skillDamagePct: 20 } },
];

export function evaluateSocketResonances(player: PlayerProgress) {
  const counts: Record<StoneKind, number> = {
    ruby: 0, sapphire: 0, emerald: 0, diamond: 0, bloodstone: 0, wisdom: 0, treasure: 0, rune: 0, hybrid: 0,
  };
  let total = 0;
  for (const s of ALL_EQUIP_SLOTS) {
    const item = player.equipment[s];
    if (!item) continue;
    for (const st of item.sockets) {
      if (!st) continue;
      counts[st.kind] = (counts[st.kind] ?? 0) + 1;
      total += 1;
    }
  }
  const active = SOCKET_RESONANCES.filter((r) => r.check(counts, total));
  return { counts, total, active };
}

// =========================================================================
// 5. GEM ESSENCE & GLOBAL GEM MASTERY (LV 1..500)
// =========================================================================
export const GEM_MASTERY_MAX = 500;

export function getStoneEssenceYield(stone: Stone): number {
  return Math.round(Math.pow(2.2, stone.tier - 1) * (3 + (stone.blessLevel ?? 0) * 2) * (stone.kind === 'hybrid' ? 2.5 : 1));
}

export function getGemMasteryCost(level = 0): number {
  return Math.round(12 + level * 9 + Math.pow(level, 1.35) * 2.5);
}

// =========================================================================
// 6. ACTIVE TRIGGER RUNES (8 COMBAT PROCS — EQUIP UP TO 2)
// =========================================================================
export interface TriggerRuneDef {
  id: TriggerRuneId;
  name: string;
  desc: string;
  color: string;
  unlockCostEssence: number;
  procChancePct: number;
}

export const TRIGGER_RUNES: TriggerRuneDef[] = [
  { id: 'chain_lightning', name: 'Yıldırım Zinciri', desc: 'Saldırıda %16 şansla +%90 ek yıldırım hasarı.', color: '#38bdf8', unlockCostEssence: 0, procChancePct: 16 },
  { id: 'emergency_aegis', name: 'Acil Kalkan', desc: 'Can %40 altında saldırıda maks canın %18’i kadar kalkan verir.', color: '#60a5fa', unlockCostEssence: 0, procChancePct: 28 },
  { id: 'boss_opener', name: 'Boss Açılış Patlaması', desc: 'Boss’un canı %80 üstündeyken +%120 ekstra açılış hasarı.', color: '#f59e0b', unlockCostEssence: 0, procChancePct: 25 },
  { id: 'crit_echo', name: 'Kritik Yankı', desc: 'Kritik vuruşlarda %24 şansla hasarın %65’i tekrar vurulur.', color: '#f43f5e', unlockCostEssence: 0, procChancePct: 24 },
  { id: 'vampiric_surge', name: 'Vampir Dalga', desc: 'Her vuruşta %18 şansla verilen hasarın %12’si kadar can yeniler.', color: '#10b981', unlockCostEssence: 0, procChancePct: 18 },
  { id: 'execute_seal', name: 'İnfaz Mührü', desc: 'Düşman canı %30 altındayken +%110 infaz hasarı.', color: '#e11d48', unlockCostEssence: 0, procChancePct: 35 },
  { id: 'frost_nova', name: 'Buz Nova', desc: '%14 şansla düşmanı 1.5sn dondurur ve +%70 buz hasarı vurur.', color: '#7dd3fc', unlockCostEssence: 0, procChancePct: 14 },
  { id: 'meteor_proc', name: 'Meteor Çağı', desc: '%9 şansla gökten dev meteor düşürüp +%210 alan hasarı vurur.', color: '#fb923c', unlockCostEssence: 0, procChancePct: 9 },
];

// =========================================================================
// 7. SKILL RUNE MODIFIERS (3 CHOICES PER ACTIVE SKILL = 54+ COMBOS)
// =========================================================================
export interface SkillRuneOption {
  index: 0 | 1 | 2;
  name: string;
  tag: string;
  dmgMult: number;
  cdMult: number;
  lifestealBonusPct: number;
  critBonusPct: number;
  color: string;
}

export const SKILL_RUNE_OPTIONS: SkillRuneOption[] = [
  { index: 0, name: 'Yıkım', tag: '+%32 Hasar · +%10 Krit', dmgMult: 1.32, cdMult: 1.08, lifestealBonusPct: 0, critBonusPct: 10, color: '#f43f5e' },
  { index: 1, name: 'Yankı', tag: '-%22 Bekleme · +%12 Hasar', dmgMult: 1.12, cdMult: 0.78, lifestealBonusPct: 0, critBonusPct: 0, color: '#38bdf8' },
  { index: 2, name: 'Sömürü', tag: '+%14 Can Çalma · +%16 Hasar', dmgMult: 1.16, cdMult: 0.95, lifestealBonusPct: 14, critBonusPct: 0, color: '#10b981' },
];

export function getSkillRuneMod(player: PlayerProgress, skillId: string): SkillRuneOption {
  const idx = player.omega?.skillRunes?.[skillId] ?? 0;
  return SKILL_RUNE_OPTIONS[idx] ?? SKILL_RUNE_OPTIONS[0];
}

// =========================================================================
// 8. CROSS-CLASS LEGACY (6 CLASSES × 5 TIERS = 30 PERMANENT PERKS)
// =========================================================================
export const LEGACY_PERK_TIERS = [1, 3, 6, 10, 15];
export const CLASS_LEGACY_META: Record<
  HeroClass,
  { label: string; stat: CombatStatKey | 'hpPct' | 'attackPct'; perTier: number; suffix: string; color: string }
> = {
  warrior: { label: 'Savaşçı Mirası', stat: 'armorFlat', perTier: 40, suffix: ' Zırh', color: '#f59e0b' },
  paladin: { label: 'Paladin Mirası', stat: 'hpPct', perTier: 5, suffix: '% Can', color: '#facc15' },
  mage: { label: 'Büyücü Mirası', stat: 'skillDamagePct', perTier: 6, suffix: '% Yetenek', color: '#818cf8' },
  necromancer: { label: 'Nekro Mirası', stat: 'lifestealPct', perTier: 1.2, suffix: '% Can Çalma', color: '#10b981' },
  archer: { label: 'Okçu Mirası', stat: 'bonusDamagePct', perTier: 6, suffix: '% Hasar', color: '#4ade80' },
  ninja: { label: 'Ninja Mirası', stat: 'critDamage', perTier: 10, suffix: '% Krit Hasar', color: '#f43f5e' },
};

export function getLegacyTier(pts = 0): number {
  return LEGACY_PERK_TIERS.filter((t) => pts >= t).length;
}

// =========================================================================
// 9. PARTY SYNERGY AURAS (8 COMPOSITIONS)
// =========================================================================
export interface PartyAuraDef {
  id: string;
  name: string;
  desc: string;
  color: string;
  check: (counts: Record<HeroClass, number>, size: number) => boolean;
  bonus: Partial<Record<CombatStatKey | 'hpPct', number>>;
}

export const PARTY_SYNERGY_AURAS: PartyAuraDef[] = [
  { id: 'syn_tank', name: 'Demir Ön Hat', desc: '2+ Savaşçı/Paladin → +%18 Can & +80 Zırh', color: '#94a3b8', check: (c) => c.warrior + c.paladin >= 2, bonus: { hpPct: 18, armorFlat: 80 } },
  { id: 'syn_arcane', name: 'Büyü Konseyi', desc: '2+ Büyücü/Nekro → +%22 Yetenek Hasarı', color: '#818cf8', check: (c) => c.mage + c.necromancer >= 2, bonus: { skillDamagePct: 22 } },
  { id: 'syn_shadow', name: 'Gölge Avcıları', desc: '2+ Ninja/Okçu → +%6 Krit Şans & +%22 Krit Hasar', color: '#f43f5e', check: (c) => c.ninja + c.archer >= 2, bonus: { critChance: 6, critDamage: 22 } },
  { id: 'syn_holy', name: 'Kutsal Birlik', desc: 'Paladin + Nekromanser → +%3 Can Çalma & +%10 Can', color: '#fbbf24', check: (c) => c.paladin >= 1 && c.necromancer >= 1, bonus: { lifestealPct: 3, hpPct: 10 } },
  { id: 'syn_trio', name: 'Üçlü İttifak', desc: '3+ farklı sınıf → +%12 Tüm Hasar & +%15 EXP', color: '#38bdf8', check: (c) => Object.values(c).filter((v) => v > 0).length >= 3, bonus: { bonusDamagePct: 12, expBonusPct: 15 } },
  { id: 'syn_quint', name: 'Beşli Senfoni', desc: '5+ farklı sınıf → +%20 Tüm Hasar & +%20 Altın', color: '#c084fc', check: (c) => Object.values(c).filter((v) => v > 0).length >= 5, bonus: { bonusDamagePct: 20, goldBonusPct: 20 } },
  { id: 'syn_army', name: 'Tam Ordu', desc: '6+ grup üyesi → +%15 Tüm Hasar & +%12 Drop', color: '#34d399', check: (_, sz) => sz >= 6, bonus: { bonusDamagePct: 15, itemDropPct: 12 } },
  { id: 'syn_legend', name: 'Efsane Tugay', desc: '10/10 tam kadro → +%35 Tüm Hasar & +%25 Can', color: '#facc15', check: (_, sz) => sz >= 10, bonus: { bonusDamagePct: 35, hpPct: 25 } },
];

export function evaluatePartySynergies(player: PlayerProgress) {
  const counts: Record<HeroClass, number> = {
    warrior: 0, paladin: 0, mage: 0, necromancer: 0, archer: 0, ninja: 0,
  };
  counts[player.heroClass] = 1;
  for (const m of player.party ?? []) {
    counts[m.heroClass] = (counts[m.heroClass] ?? 0) + 1;
  }
  const size = 1 + (player.party?.length ?? 0);
  return { counts, size, active: PARTY_SYNERGY_AURAS.filter((a) => a.check(counts, size)) };
}

// =========================================================================
// 10. HERO JOURNAL MILESTONES (24 EARLY / MID / END)
// =========================================================================
export interface JournalMilestoneDef {
  id: string;
  phase: 'Erken' | 'Orta' | 'Son';
  title: string;
  desc: string;
  progress: (p: PlayerProgress) => number;
  target: number;
  reward: {
    gold?: number;
    gemEssence?: number;
    paragonPoints?: number;
    affixLockStones?: number;
    corruptSeals?: number;
  };
  permBonus?: { stat: CombatStatKey | 'hpPct'; amount: number; label: string };
}

export const JOURNAL_MILESTONES: JournalMilestoneDef[] = [
  // Erken (8)
  { id: 'j_fl5', phase: 'Erken', title: 'İlk Adım', desc: 'Kat 5’e ulaş.', progress: (p) => p.highestFloor, target: 5, reward: { gold: 5000, gemEssence: 10 }, permBonus: { stat: 'bonusDamagePct', amount: 3, label: '+%3 Hasar' } },
  { id: 'j_fl15', phase: 'Erken', title: 'Taş Mahzen Fatihi', desc: 'Kat 15’e ulaş.', progress: (p) => p.highestFloor, target: 15, reward: { gold: 15000, affixLockStones: 2 }, permBonus: { stat: 'hpPct', amount: 4, label: '+%4 Can' } },
  { id: 'j_lv20', phase: 'Erken', title: 'Usta Çırak', desc: 'Sv.20’ye ulaş.', progress: (p) => p.level, target: 20, reward: { gold: 12000, gemEssence: 15 }, permBonus: { stat: 'expBonusPct', amount: 6, label: '+%6 EXP' } },
  { id: 'j_gem1', phase: 'Erken', title: 'Taş Öğütücü', desc: '10 taş erit.', progress: (p) => p.omega?.gemMeltCount ?? 0, target: 10, reward: { gemEssence: 25 }, permBonus: { stat: 'critChance', amount: 1.5, label: '+%1.5 Krit' } },
  { id: 'j_party1', phase: 'Erken', title: 'İlk Yoldaş', desc: '1 grup üyesi al.', progress: (p) => p.party?.length ?? 0, target: 1, reward: { gold: 18000, affixLockStones: 1 } },
  { id: 'j_reroll1', phase: 'Erken', title: 'Demirci Çırağı', desc: '3 kez Efsun çevir.', progress: (p) => p.omega?.rerollCount ?? 0, target: 3, reward: { affixLockStones: 2, gemEssence: 15 } },
  { id: 'j_kill100', phase: 'Erken', title: 'Zindan Süpürgesi', desc: '100 düşman kes.', progress: (p) => p.totalKills, target: 100, reward: { gold: 20000, paragonPoints: 1 }, permBonus: { stat: 'goldBonusPct', amount: 6, label: '+%6 Altın' } },
  { id: 'j_rune1', phase: 'Erken', title: 'Rün Bilgesi', desc: '1 aktif tetik rünü tak.', progress: (p) => p.omega?.activeTriggerRunes?.length ?? 0, target: 1, reward: { gemEssence: 30, corruptSeals: 1 } },
  // Orta (8)
  { id: 'j_fl40', phase: 'Orta', title: 'Ayaz Kırıcı', desc: 'Kat 40’a ulaş.', progress: (p) => p.highestFloor, target: 40, reward: { gold: 75000, paragonPoints: 2 }, permBonus: { stat: 'bonusDamagePct', amount: 6, label: '+%6 Hasar' } },
  { id: 'j_lv55', phase: 'Orta', title: 'Savaş Gazisi', desc: 'Sv.55’e ulaş.', progress: (p) => p.level, target: 55, reward: { gold: 80000, affixLockStones: 3 }, permBonus: { stat: 'bonusDamagePct', amount: 5, label: '+%5 Hasar' } },
  { id: 'j_gm10', phase: 'Orta', title: 'Taş Ustası I', desc: 'Taş Ustalığı Sv.10.', progress: (p) => p.omega?.gemMasteryLevel ?? 0, target: 10, reward: { gemEssence: 60, paragonPoints: 2 }, permBonus: { stat: 'critDamage', amount: 12, label: '+%12 Krit Hasar' } },
  { id: 'j_codex10', phase: 'Orta', title: 'Kodeks Koleksiyoncusu', desc: 'Kodeks toplam 10 eşya.', progress: (p) => Object.values(p.omega?.codexCounts ?? {}).reduce((a, b) => a + b, 0), target: 10, reward: { corruptSeals: 2, gold: 90000 }, permBonus: { stat: 'itemDropPct', amount: 6, label: '+%6 Drop' } },
  { id: 'j_corrupt3', phase: 'Orta', title: 'Cesur Kumarbaz', desc: '3 Karanlık Mühür bas.', progress: (p) => p.omega?.corruptCount ?? 0, target: 3, reward: { corruptSeals: 2, paragonPoints: 2 } },
  { id: 'j_adapt50', phase: 'Orta', title: 'Uyum Avcısı', desc: '50 Uyumlu mob kes.', progress: (p) => p.omega?.totalAdaptiveKills ?? 0, target: 50, reward: { gemEssence: 50, gold: 100000 }, permBonus: { stat: 'bonusDamagePct', amount: 6, label: '+%6 Hasar' } },
  { id: 'j_boss25', phase: 'Orta', title: 'Boss Katili', desc: '25 Boss devir.', progress: (p) => p.totalBossKills, target: 25, reward: { paragonPoints: 3, affixLockStones: 3 }, permBonus: { stat: 'bonusDamagePct', amount: 8, label: '+%8 Hasar' } },
  { id: 'j_party5', phase: 'Orta', title: 'Tugay Komutanı', desc: '5 grup üyesi kur.', progress: (p) => p.party?.length ?? 0, target: 5, reward: { gold: 140000, paragonPoints: 2 }, permBonus: { stat: 'hpPct', amount: 8, label: '+%8 Can' } },
  // Son (8)
  { id: 'j_fl80', phase: 'Son', title: 'Göklerin Efendisi', desc: 'Kat 80’e ulaş.', progress: (p) => p.highestFloor, target: 80, reward: { gold: 280000, paragonPoints: 5 }, permBonus: { stat: 'bonusDamagePct', amount: 10, label: '+%10 Hasar' } },
  { id: 'j_fl100', phase: 'Son', title: 'Hiçlik Fatihi', desc: 'Kat 100’ü aç.', progress: (p) => p.highestFloor, target: 100, reward: { gold: 500000, paragonPoints: 8, corruptSeals: 4 }, permBonus: { stat: 'bonusDamagePct', amount: 15, label: '+%15 Hasar' } },
  { id: 'j_lv99', phase: 'Son', title: 'Zirve Kahraman', desc: 'Sv.99’a ulaş.', progress: (p) => p.level, target: 99, reward: { paragonPoints: 10, affixLockStones: 6 }, permBonus: { stat: 'hpPct', amount: 12, label: '+%12 Can' } },
  { id: 'j_gm30', phase: 'Son', title: 'Taş Efsanesi', desc: 'Taş Ustalığı Sv.30.', progress: (p) => p.omega?.gemMasteryLevel ?? 0, target: 30, reward: { gemEssence: 180, paragonPoints: 6 }, permBonus: { stat: 'critDamage', amount: 24, label: '+%24 Krit Hasar' } },
  { id: 'j_corrupt12', phase: 'Son', title: 'Karanlık Mühürdar', desc: '12 Karanlık Mühür bas.', progress: (p) => p.omega?.corruptCount ?? 0, target: 12, reward: { corruptSeals: 5, paragonPoints: 5 } },
  { id: 'j_kill2500', phase: 'Son', title: 'Ölüm Meleği', desc: '2.500 düşman kes.', progress: (p) => p.totalKills, target: 2500, reward: { gold: 450000, paragonPoints: 6 }, permBonus: { stat: 'bonusDamagePct', amount: 12, label: '+%12 Hasar' } },
  { id: 'j_boss120', phase: 'Son', title: 'Titanların Kabusu', desc: '120 Boss devir.', progress: (p) => p.totalBossKills, target: 120, reward: { paragonPoints: 8, corruptSeals: 4 }, permBonus: { stat: 'bonusDamagePct', amount: 18, label: '+%18 Hasar' } },
  { id: 'j_adapt500', phase: 'Son', title: 'Omega Avcısı', desc: '500 Uyumlu mob kes.', progress: (p) => p.omega?.totalAdaptiveKills ?? 0, target: 500, reward: { paragonPoints: 12, gemEssence: 220 }, permBonus: { stat: 'bonusDamagePct', amount: 18, label: '+%18 Hasar' } },
];

// =========================================================================
// 11. REPEATABLE HUNTING CONTRACTS (10 ACROSS ACTS 1..5)
// =========================================================================
export interface ContractDef {
  id: string;
  act: number;
  title: string;
  kind: 'kill' | 'boss' | 'elite' | 'adaptive' | 'goblin';
  target: number;
  reward: { gold: number; gemEssence: number; affixLockStones?: number; corruptSeals?: number; paragonPoints?: number };
}

export const HUNTING_CONTRACTS: ContractDef[] = [
  { id: 'c_a1_k', act: 1, title: 'Mahzen Temizliği', kind: 'kill', target: 40, reward: { gold: 18000, gemEssence: 18, affixLockStones: 1 } },
  { id: 'c_a1_b', act: 1, title: 'Gardiyan Avı', kind: 'boss', target: 3, reward: { gold: 28000, gemEssence: 24, corruptSeals: 1 } },
  { id: 'c_a2_e', act: 2, title: 'Ayaz Elitleri', kind: 'elite', target: 10, reward: { gold: 45000, gemEssence: 34, affixLockStones: 2 } },
  { id: 'c_a2_g', act: 2, title: 'Buz Goblini Yakala', kind: 'goblin', target: 3, reward: { gold: 65000, gemEssence: 40, corruptSeals: 1 } },
  { id: 'c_a3_k', act: 3, title: 'Çöl Akını', kind: 'kill', target: 80, reward: { gold: 70000, gemEssence: 48, affixLockStones: 2 } },
  { id: 'c_a3_a', act: 3, title: 'Uyumlu Sınav', kind: 'adaptive', target: 20, reward: { gold: 95000, gemEssence: 60, paragonPoints: 1 } },
  { id: 'c_a4_b', act: 4, title: 'Gök Muhafızları', kind: 'boss', target: 8, reward: { gold: 140000, gemEssence: 75, corruptSeals: 2 } },
  { id: 'c_a4_e', act: 4, title: 'Fırtına Elitleri', kind: 'elite', target: 18, reward: { gold: 130000, gemEssence: 70, affixLockStones: 3 } },
  { id: 'c_a5_a', act: 5, title: 'Hiçlik Adaptasyonu', kind: 'adaptive', target: 40, reward: { gold: 240000, gemEssence: 110, paragonPoints: 2, corruptSeals: 2 } },
  { id: 'c_a5_b', act: 5, title: 'Kıyamet Bossları', kind: 'boss', target: 12, reward: { gold: 320000, gemEssence: 140, paragonPoints: 3, affixLockStones: 4 } },
];

// =========================================================================
// 12. CHAOS MUTATORS (6 OPT-IN RISK / REWARD MODIFIERS)
// =========================================================================
export interface MutatorDef {
  id: MutatorId;
  name: string;
  risk: string;
  reward: string;
  enemyHpMult: number;
  enemyAtkMult: number;
  goldMult: number;
  xpMult: number;
  essenceMult: number;
  dropPct: number;
  color: string;
}

export const CHAOS_MUTATORS: MutatorDef[] = [
  { id: 'blood_haste', name: 'Kanlı Hız', risk: 'Düşman +25% Saldırı', reward: '+35% Altın & +25% Özüt', enemyHpMult: 1, enemyAtkMult: 1.25, goldMult: 1.35, xpMult: 1.15, essenceMult: 1.25, dropPct: 0, color: '#f43f5e' },
  { id: 'iron_shell', name: 'Demir Kabuk', risk: 'Düşman +45% Can', reward: '+45% EXP & +30% Özüt', enemyHpMult: 1.45, enemyAtkMult: 1, goldMult: 1.1, xpMult: 1.45, essenceMult: 1.3, dropPct: 0, color: '#94a3b8' },
  { id: 'greedy_depths', name: 'Açgözlü Zindan', risk: 'Düşman +30% Can & +15% ATK', reward: '+60% Altın & +12% Drop', enemyHpMult: 1.3, enemyAtkMult: 1.15, goldMult: 1.6, xpMult: 1.1, essenceMult: 1.15, dropPct: 12, color: '#fbbf24' },
  { id: 'rune_storm', name: 'Rün Fırtınası', risk: 'Düşman +35% Can & +20% ATK', reward: '+75% Taş Özü', enemyHpMult: 1.35, enemyAtkMult: 1.2, goldMult: 1.15, xpMult: 1.2, essenceMult: 1.75, dropPct: 6, color: '#a855f7' },
  { id: 'boss_wrath', name: 'Kıyamet İradesi', risk: 'Düşman +60% Can & +30% ATK', reward: '+60% Altın, EXP & +20% Drop', enemyHpMult: 1.6, enemyAtkMult: 1.3, goldMult: 1.6, xpMult: 1.6, essenceMult: 1.6, dropPct: 20, color: '#ef4444' },
  { id: 'double_elite', name: 'Kabus Yankısı', risk: 'Düşman +25% Can & +35% ATK', reward: '+22% Drop & +40% Özüt', enemyHpMult: 1.25, enemyAtkMult: 1.35, goldMult: 1.25, xpMult: 1.35, essenceMult: 1.4, dropPct: 22, color: '#ec4899' },
];

export function computeMutatorMods(activeIds: MutatorId[] = []) {
  let enemyHpMult = 1;
  let enemyAtkMult = 1;
  let goldMult = 1;
  let xpMult = 1;
  let essenceMult = 1;
  let dropPct = 0;
  for (const id of activeIds) {
    const m = CHAOS_MUTATORS.find((x) => x.id === id);
    if (!m) continue;
    enemyHpMult *= m.enemyHpMult;
    enemyAtkMult *= m.enemyAtkMult;
    goldMult *= m.goldMult;
    xpMult *= m.xpMult;
    essenceMult *= m.essenceMult;
    dropPct += m.dropPct;
  }
  return { enemyHpMult, enemyAtkMult, goldMult, xpMult, essenceMult, dropPct };
}

// =========================================================================
// 13. GLOBAL ACCOUNT POWER SCORE (10 MULTIPLICATIVE TIERS)
// =========================================================================
export const GLOBAL_POWER_TIERS = [
  { threshold: 0, label: 'Çaylak', mult: 1.0, color: '#94a3b8' },
  { threshold: 50, label: 'Bronz Ruh', mult: 1.04, color: '#d97706' },
  { threshold: 120, label: 'Gümüş İrade', mult: 1.09, color: '#cbd5e1' },
  { threshold: 220, label: 'Altın Şövalye', mult: 1.16, color: '#fbbf24' },
  { threshold: 360, label: 'Platin Avcı', mult: 1.25, color: '#38bdf8' },
  { threshold: 540, label: 'Elmas Lord', mult: 1.36, color: '#818cf8' },
  { threshold: 760, label: 'Efsane Hükümdar', mult: 1.5, color: '#c084fc' },
  { threshold: 1050, label: 'Mitik Öncü', mult: 1.68, color: '#f472b6' },
  { threshold: 1450, label: 'Kadim Titan', mult: 1.9, color: '#fb923c' },
  { threshold: 2000, label: 'Omega İmparator', mult: 2.2, color: '#facc15' },
];

export function computeGlobalPowerScore(player: PlayerProgress) {
  const om = ensureOmegaState(player.omega);
  const paragonTotal = Object.values(om.paragonNodes).reduce((a, b) => a + b, 0);
  const codexTotal = Object.values(om.codexCounts).reduce((a, b) => a + b, 0);
  const legacyTotal = Object.values(om.classLegacyPoints).reduce((a, b) => a + b, 0);
  const bestiaryStars = Object.entries(player.bestiary ?? {}).reduce(
    (s, [name, kills]) => s + getBestiaryStars(kills, /kral|lord|vezir|imparator|kraliçe|rahip|general|demirci/i.test(name)),
    0
  );
  const townLevels = Object.values(player.town?.buildings ?? {}).reduce((a, b) => a + b, 0);
  const abyssTotal = Object.values(player.abyssRelics ?? {}).reduce((a, b) => a + b, 0);
  const achievements = player.claimedAchievements?.length ?? 0;

  const score =
    paragonTotal * 4 +
    om.gemMasteryLevel * 6 +
    codexTotal * 5 +
    om.claimedJournalIds.length * 14 +
    legacyTotal * 8 +
    bestiaryStars * 4 +
    townLevels * 6 +
    abyssTotal * 8 +
    achievements * 5 +
    (player.prestige ?? 0) * 18 +
    (player.charPrestige ?? 0) * 25;

  let tierIdx = 0;
  for (let i = 0; i < GLOBAL_POWER_TIERS.length; i++) {
    if (score >= GLOBAL_POWER_TIERS[i].threshold) tierIdx = i;
  }
  const tier = GLOBAL_POWER_TIERS[tierIdx];
  const nextTier = GLOBAL_POWER_TIERS[tierIdx + 1] ?? null;
  return { score, tier, tierIdx, nextTier };
}

// =========================================================================
// 14. AGGREGATE ALL OMEGA STAT BONUSES FOR statsEngine.ts
// =========================================================================
export interface OmegaBonusSummary {
  entries: Array<{ stat: CombatStatKey | 'hpPct'; amount: number }>;
  attackPct: number;
  armorPct: number;
  globalMult: number;
  gemEffectivenessPct: number;
  mutatorDropPct: number;
  activeResonances: SocketResonanceDef[];
  activePartyAuras: PartyAuraDef[];
  globalScore: ReturnType<typeof computeGlobalPowerScore>;
}

export function computeOmegaSummary(player: PlayerProgress): OmegaBonusSummary {
  const om = ensureOmegaState(player.omega);
  const entries: Array<{ stat: CombatStatKey | 'hpPct'; amount: number }> = [];
  let attackPct = 0;
  let armorPct = 0;

  const push = (stat: CombatStatKey | 'hpPct' | 'attackPct' | 'armorPct', amount: number) => {
    if (!amount) return;
    if (stat === 'attackPct') attackPct += amount;
    else if (stat === 'armorPct') armorPct += amount;
    else entries.push({ stat, amount });
  };

  // Paragon nodes
  for (const node of PARAGON_NODES) {
    const lv = om.paragonNodes[node.id] ?? 0;
    if (lv > 0) push(node.stat, node.perLevel * lv);
  }

  // Sonsuz Paragon Çekirdeği (sınırsız endgame nodes)
  for (const inf of INFINITE_PARAGON_NODES) {
    const lv = om.paragonNodes[inf.id] ?? 0;
    if (lv > 0) {
      for (const eff of inf.effects) {
        push(eff.stat, eff.perLevel * lv);
      }
    }
  }

  // Item Codex (24 tiers)
  for (const slotDef of CODEX_SLOTS) {
    const tier = getCodexTier(om.codexCounts[slotDef.slot] ?? 0);
    if (tier > 0) push(slotDef.stat, slotDef.bonusPerTier * tier);
  }

  // Socket Resonances (12)
  const { active: activeResonances } = evaluateSocketResonances(player);
  for (const res of activeResonances) {
    for (const [k, v] of Object.entries(res.bonus)) {
      if (typeof v === 'number') push(k as CombatStatKey | 'hpPct', v);
    }
  }

  // Global Gem Mastery
  const gemEffectivenessPct = om.gemMasteryLevel * 2;
  if (om.gemMasteryLevel > 0) {
    push('bonusDamagePct', om.gemMasteryLevel * 1.2);
    push('hpPct', om.gemMasteryLevel * 0.8);
  }

  // Cross-class Legacy (30 tiers)
  for (const hc of Object.keys(HERO_CLASSES) as HeroClass[]) {
    const meta = CLASS_LEGACY_META[hc];
    const pts = om.classLegacyPoints[hc] ?? 0;
    const tier = getLegacyTier(pts);
    if (tier > 0) push(meta.stat, meta.perTier * tier);
  }

  // Party Synergies (8)
  const { active: activePartyAuras } = evaluatePartySynergies(player);
  for (const aura of activePartyAuras) {
    for (const [k, v] of Object.entries(aura.bonus)) {
      if (typeof v === 'number') push(k as CombatStatKey | 'hpPct', v);
    }
  }

  // Claimed Journal permanent bonuses
  for (const id of om.claimedJournalIds) {
    const j = JOURNAL_MILESTONES.find((m) => m.id === id);
    if (j?.permBonus) push(j.permBonus.stat, j.permBonus.amount);
  }

  // Chaos Mutators reward drops
  const mut = computeMutatorMods(om.activeMutators);
  if (mut.dropPct > 0) push('itemDropPct', mut.dropPct);

  const globalScore = computeGlobalPowerScore(player);

  return {
    entries,
    attackPct,
    armorPct,
    globalMult: globalScore.tier.mult,
    gemEffectivenessPct,
    mutatorDropPct: mut.dropPct,
    activeResonances,
    activePartyAuras,
    globalScore,
  };
}

// Utility: check if player has ANY upgradeable skill or mastery rank
export function countUpgradeableSkills(player: PlayerProgress): number {
  const cls = HERO_CLASSES[player.heroClass];
  const masteryMap = player.skillMastery ?? {};
  let count = 0;
  for (const sk of cls.skills) {
    const rank = player.skillRanks[sk.id] || 0;
    const mastery = Math.min(3, Math.max(0, masteryMap[sk.id] || 0));
    if (rank < sk.maxRank) {
      const reqOk = !sk.requiredSkillId || (player.skillRanks[sk.requiredSkillId] || 0) >= 1;
      if (player.level >= sk.requiredLevel && reqOk) count++;
    } else if (mastery < 3) {
      const cost = mastery === 0 ? 3 : mastery === 1 ? 4 : 5;
      if (player.skillPoints >= cost) count++;
    }
  }
  return count;
}

export function canSpendAnySkillPoint(player: PlayerProgress): boolean {
  return player.skillPoints > 0 && countUpgradeableSkills(player) > 0;
}

export function getSkillPointsNeededToMaxAll(player: PlayerProgress): number {
  const cls = HERO_CLASSES[player.heroClass];
  const masteryMap = player.skillMastery ?? {};
  let need = 0;
  for (const sk of cls.skills) {
    const rank = player.skillRanks[sk.id] || 0;
    const mastery = Math.min(3, Math.max(0, masteryMap[sk.id] || 0));
    if (rank < sk.maxRank) need += sk.maxRank - rank;
    if (mastery === 0) need += 3 + 4 + 5;
    else if (mastery === 1) need += 4 + 5;
    else if (mastery === 2) need += 5;
  }
  return need;
}

export function getRarityCodexWeight(rarity: Rarity): number {
  return rarity === 'mythic' ? 2 : rarity === 'legendary' ? 1 : 0;
}

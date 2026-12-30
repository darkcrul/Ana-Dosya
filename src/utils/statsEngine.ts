import { HERO_CLASSES } from '../data/classes';
import { getActiveStanceDef } from '../data/combatStances';
import { computeLegendaryTotals } from '../data/legendarySystems';
import { computeReawakeningBonuses, getBossSlayerCombatBonuses } from '../data/reawakening';
import { computeBossSlayerTreeBonuses } from '../data/bossSlayerShop';
import {
  ActiveSetBonus,
  AstralLevels,
  CombatStatKey,
  ComputedStats,
  CustomDifficultyConfig,
  DifficultyMode,
  EquipSlot,
  HeroClass,
  Item,
  ItemAffix,
  MaterialId,
  PartyMember,
  PlayerProgress,
  PrimaryStatKey,
  SebnemId,
  SpecialAbilityId,
  Stone,
  StoneKind,
  TalismanId,
} from '../types/game';
import { generateItem, getSalvageYield, STAT_LABELS, STONE_KINDS_META } from '../data/itemsAndStones';
import { computeCollectionProgress } from '../data/v2Systems';
import { getActiveRunewords } from '../data/v3Systems';
import { computeV4BonusEntries } from '../data/v4Systems';
import { computeOmegaSummary } from '../data/omegaSystems';
import { getActiveWorldEvent, LEGACY_SKILL_DEFS } from '../data/v5Systems';
import { computeRuneTotals, getActiveRuneResonances } from '../data/runeAndCraftSystems';
import { computeSpec2Totals } from './spec2Engine';
import { computeAscensionTotals } from './ascensionEngine';
import {
  getItemTierAffixMult,
  getItemTierBaseMult,
  isGateBuffActive,
} from '../data/activeEndgameSystems';
import {
  getRelicBonusValue,
  SEBNEM_DEFS,
  SEBNEM_ORDER,
  TALISMAN_DEFS,
  TALISMAN_ORDER,
} from '../data/talismansAndDew';
import {
  createInitialBounties,
  getPetBonusValue,
  PET_DEFS,
} from '../data/petsAndQuests';
import {
  ALL_EQUIP_SLOTS,
  COMPANION_RANK_META,
  computeConstellationBonuses,
  getBestiaryBonuses,
  getItemQualityMult,
  getStoneBlessMult,
  ITEM_SET_META,
  MAX_COMPANION_RANK,
  MAX_RUNE_LEVEL,
  RELIC_DEFS,
} from '../data/deepSystems';
import {
  computeTacticMods,
  FORMATION_META,
  getPetCollarMult,
  getPetEvolutionStage,
  getSlotMasteryBonusPct,
  getTowerPermanentBonus,
  TITLE_DEFS,
} from '../data/grandSystems';
import {
  computeBiologistBonuses,
  computeDragonWheelBonuses,
  computeEquippedUniqueBonuses,
  createDefaultBiologistState,
  createDefaultSash,
  DRAGON_WHEEL_MAX_ENERGY_SEC,
  getAspectPowerValue,
  getSashAbsorptionPct,
  MAX_MASTERWORK_LEVEL,
} from '../data/crossoverSystems';
import {
  ConstellationNodeId,
  ItemSetId,
  RelicId,
  SlotMasteryState,
  SubclassId,
  TacticId,
  TitleId,
} from '../types/game';

export const MAX_LEVEL = 99;

export const POTION_MAX_LEVEL = 30;

export function getPotionHealPct(level: number): number {
  const lv = Math.max(1, Math.min(POTION_MAX_LEVEL, level));
  return Math.min(0.95, 0.22 + (lv - 1) * 0.025);
}

export function getPotionCooldown(level: number): number {
  const lv = Math.max(1, Math.min(POTION_MAX_LEVEL, level));
  return Number(Math.max(3, 14 - (lv - 1) * 0.4).toFixed(1));
}

export function getPotionUpgradeCost(level: number): number {
  const lv = Math.max(1, level);
  const clamped = Math.min(lv - 1, 22);
  return Math.round(120 * Math.pow(1.48, clamped) * (lv - 1 > 22 ? 1 + (lv - 23) * 0.45 : 1));
}

export interface DifficultyMeta {
  label: string;
  shortLabel: string;
  desc: string;
  hpMult: number;
  atkMult: number;
  armorMult: number;
  enemyAtkSpeedMult: number;
  bossPowerMult: number;
  killsPerFloor: number;
  expMult: number;
  goldMult: number;
  dropMult: number;
  rarityMult: number;
  matMult: number;
  stoneChanceMult: number;
  upgradeCostMult: number;
  bossExtraEssence: number;
  walkSpeed: number;
  rewardMult: number;
  heroDamageMult: number;
  heroHpMult: number;
  heroArmorMult: number;
  heroAttackSpeedMult: number;
  color: string;
}

export const DIFFICULTY_ORDER: DifficultyMode[] = [
  'torment',
  'torment_2',
  'torment_3',
  'torment_4',
  'torment_5',
  'torment_6',
  'custom',
];

export const DIFFICULTY_META: Record<DifficultyMode, DifficultyMeta> = {
  torment: {
    label: 'İşkence',
    shortLabel: 'İşkence',
    desc: 'Başlangıç modu · +1 Kader Özü/Boss',
    hpMult: 3.6,
    atkMult: 2.55,
    armorMult: 2.2,
    enemyAtkSpeedMult: 1,
    bossPowerMult: 1,
    killsPerFloor: 6,
    expMult: 0.38,
    goldMult: 1.35,
    dropMult: 1.42,
    rarityMult: 1.0,
    matMult: 1.5,
    stoneChanceMult: 1.42,
    upgradeCostMult: 1.45,
    bossExtraEssence: 1,
    walkSpeed: 14,
    rewardMult: 1.35,
    heroDamageMult: 1,
    heroHpMult: 1,
    heroArmorMult: 1,
    heroAttackSpeedMult: 1,
    color: '#f87171',
  },
  torment_2: {
    label: 'İşkence 2',
    shortLabel: 'İşkence 2',
    desc: 'Sertleşen düşmanlar · +2 Kader Özü/Boss',
    hpMult: 4.6,
    atkMult: 3.0,
    armorMult: 2.75,
    enemyAtkSpeedMult: 1.04,
    bossPowerMult: 1.06,
    killsPerFloor: 6,
    expMult: 0.55,
    goldMult: 1.9,
    dropMult: 1.7,
    rarityMult: 1.2,
    matMult: 1.85,
    stoneChanceMult: 1.7,
    upgradeCostMult: 1.55,
    bossExtraEssence: 2,
    walkSpeed: 15,
    rewardMult: 1.9,
    heroDamageMult: 1,
    heroHpMult: 1,
    heroArmorMult: 1,
    heroAttackSpeedMult: 1,
    color: '#ef4444',
  },
  torment_3: {
    label: 'İşkence 3',
    shortLabel: 'İşkence 3',
    desc: 'Ağır sınav · +3 Kader Özü/Boss',
    hpMult: 5.7,
    atkMult: 3.5,
    armorMult: 3.35,
    enemyAtkSpeedMult: 1.08,
    bossPowerMult: 1.12,
    killsPerFloor: 7,
    expMult: 0.78,
    goldMult: 2.65,
    dropMult: 2.05,
    rarityMult: 1.45,
    matMult: 2.3,
    stoneChanceMult: 2.05,
    upgradeCostMult: 1.65,
    bossExtraEssence: 3,
    walkSpeed: 15.5,
    rewardMult: 2.65,
    heroDamageMult: 1,
    heroHpMult: 1,
    heroArmorMult: 1,
    heroAttackSpeedMult: 1,
    color: '#f97316',
  },
  torment_4: {
    label: 'İşkence 4',
    shortLabel: 'İşkence 4',
    desc: 'Kabus seviyesi · +5 Kader Özü/Boss',
    hpMult: 7.0,
    atkMult: 4.05,
    armorMult: 4.05,
    enemyAtkSpeedMult: 1.12,
    bossPowerMult: 1.2,
    killsPerFloor: 7,
    expMult: 1.08,
    goldMult: 3.7,
    dropMult: 2.5,
    rarityMult: 1.75,
    matMult: 2.9,
    stoneChanceMult: 2.45,
    upgradeCostMult: 1.75,
    bossExtraEssence: 5,
    walkSpeed: 16,
    rewardMult: 3.7,
    heroDamageMult: 1,
    heroHpMult: 1,
    heroArmorMult: 1,
    heroAttackSpeedMult: 1,
    color: '#ec4899',
  },
  torment_5: {
    label: 'İşkence 5',
    shortLabel: 'İşkence 5',
    desc: 'Cehennem kapıları · +8 Kader Özü/Boss',
    hpMult: 8.3,
    atkMult: 4.6,
    armorMult: 4.8,
    enemyAtkSpeedMult: 1.16,
    bossPowerMult: 1.28,
    killsPerFloor: 8,
    expMult: 1.45,
    goldMult: 5.2,
    dropMult: 3.1,
    rarityMult: 2.15,
    matMult: 3.7,
    stoneChanceMult: 2.95,
    upgradeCostMult: 1.85,
    bossExtraEssence: 8,
    walkSpeed: 17,
    rewardMult: 5.2,
    heroDamageMult: 1,
    heroHpMult: 1,
    heroArmorMult: 1,
    heroAttackSpeedMult: 1,
    color: '#c084fc',
  },
  torment_6: {
    label: 'İşkence 6',
    shortLabel: 'İşkence 6',
    desc: 'Efsanevi azap · +12 Kader Özü/Boss',
    hpMult: 9.8,
    atkMult: 5.2,
    armorMult: 5.6,
    enemyAtkSpeedMult: 1.2,
    bossPowerMult: 1.38,
    killsPerFloor: 9,
    expMult: 1.95,
    goldMult: 7.5,
    dropMult: 3.85,
    rarityMult: 2.75,
    matMult: 4.8,
    stoneChanceMult: 3.6,
    upgradeCostMult: 2.0,
    bossExtraEssence: 12,
    walkSpeed: 18,
    rewardMult: 7.5,
    heroDamageMult: 1,
    heroHpMult: 1,
    heroArmorMult: 1,
    heroAttackSpeedMult: 1,
    color: '#fde047',
  },
  custom: {
    label: 'Özel Ayar',
    shortLabel: 'Özel',
    desc: 'Her rakam senin elinde · Sınırsız özgürlük',
    hpMult: 1,
    atkMult: 1,
    armorMult: 1,
    enemyAtkSpeedMult: 1,
    bossPowerMult: 1,
    killsPerFloor: 4,
    expMult: 1,
    goldMult: 1,
    dropMult: 1,
    rarityMult: 1,
    matMult: 1,
    stoneChanceMult: 1,
    upgradeCostMult: 1,
    bossExtraEssence: 0,
    walkSpeed: 16,
    rewardMult: 1,
    heroDamageMult: 1,
    heroHpMult: 1,
    heroArmorMult: 1,
    heroAttackSpeedMult: 1,
    color: '#38bdf8',
  },
};

export const DEFAULT_CUSTOM_DIFFICULTY: CustomDifficultyConfig = {
  hpMult: 1,
  atkMult: 1,
  armorMult: 1,
  enemyAtkSpeedMult: 1,
  bossPowerMult: 1,
  killsPerFloor: 4,
  walkSpeed: 16,
  heroDamageMult: 1,
  heroHpMult: 1,
  heroArmorMult: 1,
  heroAttackSpeedMult: 1,
  expMult: 1,
  goldMult: 1,
  dropMult: 1,
  rarityMult: 1,
  matMult: 1,
  stoneChanceMult: 1,
  upgradeCostMult: 1,
  bossExtraEssence: 0,
  startingLevel: 1,
  startingGold: 50,
  startingFloor: 1,
  startingStatPoints: 0,
  startingSkillPoints: 1,
};

export function createCustomPresetFromMode(mode: DifficultyMode): CustomDifficultyConfig {
  const m = DIFFICULTY_META[mode] ?? DIFFICULTY_META.torment;
  return {
    hpMult: m.hpMult,
    atkMult: m.atkMult,
    armorMult: m.armorMult,
    enemyAtkSpeedMult: m.enemyAtkSpeedMult,
    bossPowerMult: m.bossPowerMult,
    killsPerFloor: m.killsPerFloor,
    walkSpeed: m.walkSpeed,
    heroDamageMult: 1,
    heroHpMult: 1,
    heroArmorMult: 1,
    heroAttackSpeedMult: 1,
    expMult: m.expMult,
    goldMult: m.goldMult,
    dropMult: m.dropMult,
    rarityMult: m.rarityMult,
    matMult: m.matMult,
    stoneChanceMult: m.stoneChanceMult,
    upgradeCostMult: m.upgradeCostMult,
    bossExtraEssence: m.bossExtraEssence,
    startingLevel: 1,
    startingGold: 50,
    startingFloor: 1,
    startingStatPoints: 0,
    startingSkillPoints: 1,
  };
}

function safePos(val: unknown, fallback: number, min = 0): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, val);
}

export function resolveDifficultyMeta(
  difficulty?: DifficultyMode,
  custom?: CustomDifficultyConfig
): DifficultyMeta {
  const base = DIFFICULTY_META[difficulty ?? 'torment'] ?? DIFFICULTY_META.torment;
  if (difficulty !== 'custom' || !custom) return base;
  return {
    ...base,
    hpMult: safePos(custom.hpMult, 1, 0.0001),
    atkMult: safePos(custom.atkMult, 1, 0),
    armorMult: safePos(custom.armorMult, 1, 0),
    enemyAtkSpeedMult: safePos(custom.enemyAtkSpeedMult, 1, 0.05),
    bossPowerMult: safePos(custom.bossPowerMult, 1, 0.01),
    killsPerFloor: Math.max(1, Math.round(safePos(custom.killsPerFloor, 4, 1))),
    walkSpeed: safePos(custom.walkSpeed, 16, 1),
    heroDamageMult: safePos(custom.heroDamageMult, 1, 0.01),
    heroHpMult: safePos(custom.heroHpMult, 1, 0.01),
    heroArmorMult: safePos(custom.heroArmorMult, 1, 0),
    heroAttackSpeedMult: safePos(custom.heroAttackSpeedMult, 1, 0.05),
    expMult: safePos(custom.expMult, 1, 0),
    goldMult: safePos(custom.goldMult, 1, 0),
    dropMult: safePos(custom.dropMult, 1, 0),
    rarityMult: safePos(custom.rarityMult, 1, 0.01),
    matMult: safePos(custom.matMult, 1, 0),
    stoneChanceMult: safePos(custom.stoneChanceMult, 1, 0),
    upgradeCostMult: safePos(custom.upgradeCostMult, 1, 0),
    bossExtraEssence: Math.max(0, Math.round(safePos(custom.bossExtraEssence, 0, 0))),
    rewardMult: safePos(custom.goldMult, 1, 0),
  };
}

export function getPrestigeDifficultyTier(dungeonPrestige: number, charPrestige: number): {
  tier: number;
  hpMult: number;
  atkMult: number;
  armorMult: number;
  rewardMult: number;
} {
  // Every 10 prestiges in EITHER Dungeon or Character Prestige raises the Tier by +1!
  const highest = Math.max(dungeonPrestige, charPrestige);
  const tier = Math.floor(highest / 10);
  if (tier <= 0) {
    return { tier: 0, hpMult: 1, atkMult: 1, armorMult: 1, rewardMult: 1 };
  }
  return {
    tier,
    hpMult: Number(Math.pow(1.45, tier).toFixed(2)),
    atkMult: Number(Math.pow(1.28, tier).toFixed(2)),
    armorMult: Number(Math.pow(1.22, tier).toFixed(2)),
    rewardMult: Number((1 + tier * 0.4).toFixed(2)),
  };
}

export const ASTRAL_UPGRADES_META: Record<
  keyof AstralLevels,
  { label: string; desc: string; stepPct: number; baseEssence: number; growth: number; color: string }
> = {
  damage: {
    label: 'Sonsuz Yıkım',
    desc: 'Tüm saldırı ve yetenek hasarını kalıcı olarak katlar.',
    stepPct: 12,
    baseEssence: 2,
    growth: 0.65,
    color: '#f59e0b',
  },
  hp: {
    label: 'Ölümsüz Öz',
    desc: 'Maksimum canı ve dayanıklılığı kalıcı olarak artırır.',
    stepPct: 12,
    baseEssence: 2,
    growth: 0.65,
    color: '#10b981',
  },
  critDmg: {
    label: 'Kader Darbesi',
    desc: 'Kritik vuruş hasarını sınırsız şekilde büyütür.',
    stepPct: 15,
    baseEssence: 2,
    growth: 0.7,
    color: '#f43f5e',
  },
  fortune: {
    label: 'Bereket Rünü',
    desc: 'EXP, Altın ve Eşya Düşürme oranını kalıcı olarak artırır.',
    stepPct: 10,
    baseEssence: 3,
    growth: 0.75,
    color: '#38bdf8',
  },
};

export function getAstralUpgradeCost(key: keyof AstralLevels, currentLevel: number): number {
  const meta = ASTRAL_UPGRADES_META[key];
  return Math.max(1, Math.round(meta.baseEssence + currentLevel * meta.growth));
}

export const MAX_PARTY_TOTAL = 10; // 1 main hero + up to 9 companions
export const MAX_PARTY_COMPANIONS = 9;

export function getPartyRecruitCost(existingCompanions: number): number {
  // Starts at 100,000 gold and doubles for each new member!
  return Math.round(100_000 * Math.pow(2, existingCompanions));
}

export function getPartyDifficultyMult(partySize: number): {
  hpMult: number;
  atkMult: number;
  armorMult: number;
} {
  const extra = Math.max(0, partySize - 1);
  return {
    hpMult: Number((1 + extra * 0.72).toFixed(2)),
    atkMult: Number((1 + extra * 0.28).toFixed(2)),
    armorMult: Number((1 + extra * 0.2).toFixed(2)),
  };
}

export function getPartyRewardMult(partySize: number): {
  expBonusPct: number;
  goldBonusPct: number;
  dropBonusPct: number;
} {
  const extra = Math.max(0, partySize - 1);
  return {
    expBonusPct: extra * 22,
    goldBonusPct: extra * 25,
    dropBonusPct: extra * 20,
  };
}

export function createEmptyPartyMember(heroClass: HeroClass, name: string): PartyMember {
  return {
    id: `pm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    heroClass,
    level: 1,
    exp: 0,
    expToNext: expNeededForLevel(1),
    statPoints: 0,
    skillPoints: 0,
    allocatedStats: { str: 0, int: 0, agi: 0, vit: 0 },
    skillRanks: {},
    skillMastery: {},
    equipment: {
      weapon: null,
      helmet: null,
      armor: null,
      boots: null,
      ring1: null,
      ring2: null,
      necklace: null,
    },
    inventory: [],
    autoManage: true,
    rank: 0,
    formation: 'front',
  };
}

export function computePartyMemberStats(
  member: PartyMember,
  prestige = 0,
  charPrestige = 0
): ComputedStats {
  const pseudoPlayer: PlayerProgress = {
    heroClass: member.heroClass,
    level: member.level,
    exp: member.exp,
    expToNext: member.expToNext,
    gold: 0,
    statPoints: member.statPoints,
    skillPoints: member.skillPoints,
    allocatedStats: member.allocatedStats,
    training: {
      bonusDamagePct: 0,
      critChance: 0,
      critDamage: 0,
      attackSpeedPct: 0,
      skillDamagePct: 0,
      lifestealPct: 0,
      maxHpFlat: 0,
      armorFlat: 0,
    },
    skillRanks: member.skillRanks,
    skillMastery: member.skillMastery,
    equipment: member.equipment,
    inventory: member.inventory,
    stones: [],
    chests: [],
    materials: { ironOre: 0, arcaneDust: 0, shadowLeather: 0, enchantPowder: 0, ancientFragment: 0 },
    currentFloor: 1,
    highestFloor: 1,
    floorKillCount: 0,
    floorTargetKills: 3,
    autoAdvance: false,
    autoSkill: true,
    prestige,
    badges: [],
    charPrestige,
    charBadges: [],
    totalKills: 0,
    totalBossKills: 0,
    soundEnabled: false,
  };
  const base = computePlayerStats(pseudoPlayer);
  const rankMeta = COMPANION_RANK_META[Math.max(0, Math.min(3, member.rank ?? 0))];
  const fMeta = FORMATION_META[member.formation ?? 'front'];
  const atkMult = rankMeta.statMult * fMeta.dmgMult;
  const armMult = rankMeta.statMult * fMeta.armorMult;
  return {
    ...base,
    maxHp: Math.round(base.maxHp * rankMeta.statMult),
    attackPower: Math.round(base.attackPower * atkMult),
    skillPower: Math.round(base.skillPower * atkMult),
    armor: Math.round(base.armor * armMult),
  };
}

export function autoManagePartyMember(member: PartyMember): {
  member: PartyMember;
  goldGained: number;
  matGains: Partial<Record<MaterialId, number>>;
} {
  let goldGained = 0;
  const matGains: Partial<Record<MaterialId, number>> = {};

  if (!member.autoManage) {
    return { member, goldGained, matGains };
  }

  const cls = HERO_CLASSES[member.heroClass];
  const primary = cls.primaryStat;
  const nextAllocated = { ...member.allocatedStats };
  let nextStatPts = member.statPoints;

  // 1. Auto-distribute stat points (~65% primary stat, ~35% VIT)
  while (nextStatPts > 0) {
    const primaryRatio =
      (nextAllocated[primary] + 1) / Math.max(1, nextAllocated[primary] + nextAllocated.vit + 1);
    if (primaryRatio < 0.65) {
      nextAllocated[primary] += 1;
    } else {
      nextAllocated.vit += 1;
    }
    nextStatPts -= 1;
  }

  // 2. Auto-upgrade skills (base ranks first, then M/G/P mastery)
  const nextRanks = { ...member.skillRanks };
  const nextMastery = { ...(member.skillMastery ?? {}) };
  let nextSkillPts = member.skillPoints;

  let spentSkill = true;
  while (spentSkill && nextSkillPts > 0) {
    spentSkill = false;
    // Try base ranks in order
    for (const sk of cls.skills) {
      const curRank = nextRanks[sk.id] || 0;
      if (
        curRank < sk.maxRank &&
        member.level >= sk.requiredLevel &&
        (!sk.requiredSkillId || (nextRanks[sk.requiredSkillId] || 0) >= 1)
      ) {
        nextRanks[sk.id] = curRank + 1;
        nextSkillPts -= 1;
        spentSkill = true;
        break;
      }
    }
    if (spentSkill) continue;
    // Try Mastery (M/G/P) when base rank is maxed
    for (const sk of cls.skills) {
      const curRank = nextRanks[sk.id] || 0;
      if (curRank < sk.maxRank) continue;
      const curM = Math.min(3, Math.max(0, nextMastery[sk.id] || 0)) as 0 | 1 | 2 | 3;
      if (curM >= 3) continue;
      const cost = SKILL_MASTERY_META[curM].costToNext;
      if (nextSkillPts >= cost) {
        nextMastery[sk.id] = curM + 1;
        nextSkillPts -= cost;
        spentSkill = true;
        break;
      }
    }
  }

  // 3. Auto-equip strictly stronger items matching member level
  const nextEq: Record<EquipSlot, Item | null> = { ...member.equipment };
  let nextInv = [...member.inventory];

  for (const slot of ALL_EQUIP_SLOTS) {
    let bestIdx = -1;
    let bestDiff = 0;
    for (let i = 0; i < nextInv.length; i++) {
      const candidate = nextInv[i];
      if (candidate.slot !== slot || candidate.itemLevel > member.level) continue;
      const cmp = compareItems(candidate, nextEq[slot]);
      if (cmp.netScoreDiff > bestDiff) {
        bestDiff = cmp.netScoreDiff;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      const chosen = nextInv[bestIdx];
      const prevEq = nextEq[slot];
      nextEq[slot] = chosen;
      nextInv.splice(bestIdx, 1);
      if (prevEq) {
        nextInv.push(prevEq);
      }
    }
  }

  // 4. Clean up strictly weaker overflow items (keep higher-level future upgrades)
  if (nextInv.length > 14) {
    const kept: Item[] = [];
    for (const it of nextInv) {
      const cmp = compareItems(it, nextEq[it.slot]);
      const isFutureUpgrade = it.itemLevel > member.level && cmp.netScoreDiff > 0;
      if (it.locked || isFutureUpgrade || kept.length < 10) {
        kept.push(it);
      } else {
        // Alternate sell/salvage based on rarity so companion also feeds shared economy
        if (it.rarity === 'common') {
          goldGained += it.sellPrice;
        } else {
          const y = getSalvageYield(it);
          matGains.ironOre = (matGains.ironOre || 0) + y.ironOre;
          matGains.arcaneDust = (matGains.arcaneDust || 0) + y.arcaneDust;
          matGains.shadowLeather = (matGains.shadowLeather || 0) + y.shadowLeather;
          matGains.enchantPowder = (matGains.enchantPowder || 0) + y.enchantPowder;
          matGains.ancientFragment = (matGains.ancientFragment || 0) + y.ancientFragment;
        }
      }
    }
    nextInv = kept;
  }

  return {
    member: {
      ...member,
      allocatedStats: nextAllocated,
      statPoints: nextStatPts,
      skillRanks: nextRanks,
      skillMastery: nextMastery,
      skillPoints: nextSkillPts,
      equipment: nextEq,
      inventory: nextInv,
    },
    goldGained,
    matGains,
  };
}

// 6 skills total: base maxRanks sum = 27.
// Mastery costs per skill: M=3, G=4, P=5 (12 total per skill × 6 = 72).
// 27 + 72 = 99 total skill points — perfectly aligned with Level 99 cap!
export const SKILL_MASTERY_META: Record<
  0 | 1 | 2 | 3,
  {
    code: string;
    label: string;
    costToNext: number;
    activeMultBonus: number;   // multiplier added on top of base skill mult
    cdReduction: number;       // 0..0.22 cooldown reduction
    passiveExtraRanks: number; // effective extra passive ranks
    color: string;
  }
> = {
  0: { code: '', label: 'Normal', costToNext: 3, activeMultBonus: 0, cdReduction: 0, passiveExtraRanks: 0, color: '#cbd5e1' },
  1: { code: 'M', label: 'Master (M)', costToNext: 4, activeMultBonus: 0.25, cdReduction: 0.08, passiveExtraRanks: 2, color: '#38bdf8' },
  2: { code: 'G', label: 'Grand Master (G)', costToNext: 5, activeMultBonus: 0.55, cdReduction: 0.15, passiveExtraRanks: 4, color: '#c084fc' },
  3: { code: 'P', label: 'Perfect Master (P)', costToNext: 0, activeMultBonus: 0.95, cdReduction: 0.22, passiveExtraRanks: 7, color: '#fbbf24' },
};

export function getSkillMasterySpent(masteryLevel: number): number {
  if (masteryLevel === 1) return 3;
  if (masteryLevel === 2) return 7;
  if (masteryLevel >= 3) return 12;
  return 0;
}

export const GOLD_TRAINING_COSTS: Record<
  keyof PlayerProgress['training'],
  { label: string; step: number; suffix: string; baseCost: number; growth: number }
> = {
  bonusDamagePct: { label: 'Fazladan Hasar', step: 2, suffix: '%', baseCost: 85, growth: 1.42 },
  critChance: { label: 'Kritik Şansı', step: 0.8, suffix: '%', baseCost: 120, growth: 1.45 },
  critDamage: { label: 'Kritik Hasar', step: 4, suffix: '%', baseCost: 100, growth: 1.42 },
  attackSpeedPct: { label: 'Saldırı Hızı', step: 2, suffix: '%', baseCost: 110, growth: 1.44 },
  skillDamagePct: { label: 'Yetenek Hasarı', step: 3, suffix: '%', baseCost: 95, growth: 1.42 },
  lifestealPct: { label: 'Can Çalma', step: 0.4, suffix: '%', baseCost: 150, growth: 1.48 },
  maxHpFlat: { label: 'Maksimum Can', step: 25, suffix: '', baseCost: 70, growth: 1.38 },
  armorFlat: { label: 'Zırh Gücü', step: 4, suffix: '', baseCost: 80, growth: 1.4 },
};

export function getTrainingCost(key: keyof PlayerProgress['training'], level: number): number {
  const cfg = GOLD_TRAINING_COSTS[key];
  return Math.round(cfg.baseCost * Math.pow(cfg.growth, level));
}

export function expNeededForLevel(level: number, charPrestige = 0): number {
  const base = 70 + level * 50 + Math.pow(level, 1.85) * 16;
  const p = Math.max(0, Math.floor(charPrestige || 0));
  if (p <= 0) return Math.round(base);
  // Karakter prestiji sonrası Sv.99 yolculuğunu yeniden anlamlı ve tatmin edici kılar
  const prestigeMult = Math.pow(1 + p * 1.45, 1.38);
  const lateCurve = level >= 65 ? 1 + Math.pow((level - 65) / 18, 1.75) * 1.2 : 1;
  return Math.round(base * prestigeMult * lateCurve);
}

export const MAX_ITEM_UPGRADE = 15; // Güvenli klasik geliştirme tavanı
export const MAX_ITEM_TRANSCEND_UPGRADE = 50; // Aşkın Dövme (+16..+50) tavanı
export const CLASSIC_EVOLUTION_CAP = 5; // Bu kademeden sonra Kademe Atlamak + seviyesini SIFIRLAMAZ
export const MAX_ITEM_EVOLUTION = 20; // ★0..★20 (Kademe 1..21)

export interface EvolutionRankInfo {
  label: 'Klasik' | 'Kadim' | 'İlahi' | 'Kozmik' | 'Astral' | 'Tanrısal' | 'Ebedi';
  color: string;
}

export function getEvolutionRankInfo(evolutionTier = 0): EvolutionRankInfo {
  if (evolutionTier >= 20) return { label: 'Ebedi', color: '#f43f5e' };
  if (evolutionTier >= 18) return { label: 'Tanrısal', color: '#fde047' };
  if (evolutionTier >= 15) return { label: 'Astral', color: '#34d399' };
  if (evolutionTier >= 12) return { label: 'Kozmik', color: '#67e8f9' };
  if (evolutionTier >= 9) return { label: 'İlahi', color: '#e879f9' };
  if (evolutionTier >= 6) return { label: 'Kadim', color: '#fbbf24' };
  return { label: 'Klasik', color: '#fcd34d' };
}

export interface ItemTranscendMilestone {
  level: number;
  name: string;
  desc: string;
  basePct?: number;
  critChance?: number;
  critDamage?: number;
  skillDamagePct?: number;
  bossDamagePct?: number;
  lifestealPct?: number;
}

export const ITEM_TRANSCEND_MILESTONES: ItemTranscendMilestone[] = [
  { level: 18, name: 'Uyanmış Çelik', desc: '+%4 Taban Güç', basePct: 4 },
  { level: 20, name: 'Kadim Mühür', desc: '+%2 Kritik · +%12 Krit. Hasar', critChance: 2, critDamage: 12 },
  { level: 22, name: 'Efsun Yankısı', desc: '+%6 Yetenek Hasarı', skillDamagePct: 6 },
  { level: 25, name: 'İlahi Keskinlik', desc: '+%6 Boss Hasarı · +%1 Can Çalma', bossDamagePct: 6, lifestealPct: 1 },
  { level: 28, name: 'Yıldız Kırıcı', desc: '+%12 Krit. Hasar · +%8 Boss Hasarı', critDamage: 12, bossDamagePct: 8 },
  { level: 30, name: 'Kozmik Efsane', desc: '+%15 Taban · +%10 Boss · +%3 Kritik', basePct: 15, bossDamagePct: 10, critChance: 3 },
  { level: 35, name: 'Astral Dövme', desc: '+%22 Taban · +%16 Yetenek · +%20 Krit. Hasar', basePct: 22, skillDamagePct: 16, critDamage: 20 },
  { level: 40, name: 'İlahi Rezonans', desc: '+%30 Taban · +%18 Boss · +%4 Kritik · +%2 Can Çalma', basePct: 30, bossDamagePct: 18, critChance: 4, lifestealPct: 2 },
  { level: 45, name: 'Sonsuzluk Damgası', desc: '+%40 Taban · +%25 Yetenek · +%35 Krit. Hasar', basePct: 40, skillDamagePct: 25, critDamage: 35 },
  { level: 50, name: 'Tanrısal Zirve', desc: '+%60 Taban · +%35 Boss · +%6 Kritik · +%50 Krit. Hasar', basePct: 60, bossDamagePct: 35, critChance: 6, critDamage: 50 },
];

export function getItemTranscendMilestoneTotals(upgradeLevel = 0): {
  basePct: number;
  critChance: number;
  critDamage: number;
  skillDamagePct: number;
  bossDamagePct: number;
  lifestealPct: number;
} {
  const out = { basePct: 0, critChance: 0, critDamage: 0, skillDamagePct: 0, bossDamagePct: 0, lifestealPct: 0 };
  for (const m of ITEM_TRANSCEND_MILESTONES) {
    if (upgradeLevel >= m.level) {
      out.basePct += m.basePct ?? 0;
      out.critChance += m.critChance ?? 0;
      out.critDamage += m.critDamage ?? 0;
      out.skillDamagePct += m.skillDamagePct ?? 0;
      out.bossDamagePct += m.bossDamagePct ?? 0;
      out.lifestealPct += m.lifestealPct ?? 0;
    }
  }
  return out;
}

export function getEvolutionBonusMultiplier(evolutionTier = 0): number {
  const tier = Math.max(0, Math.min(MAX_ITEM_EVOLUTION, evolutionTier));
  let mult = 1;
  for (let i = 1; i <= tier; i++) {
    if (i <= 5) mult *= 1.42;
    else if (i <= 8) mult *= 1.48;
    else if (i <= 11) mult *= 1.55;
    else if (i <= 15) mult *= 1.62;
    else mult *= 1.7;
  }
  return Number(Math.min(1e9, mult).toFixed(3));
}

export function getUpgradeBonusMultiplier(upgradeLevel: number, evolutionTier = 0): number {
  const lv = Math.max(0, Math.min(MAX_ITEM_TRANSCEND_UPGRADE, upgradeLevel));
  const classic = Math.min(lv, 15) * 0.09;
  const ancient = Math.max(0, Math.min(lv, 20) - 15) * 0.14;
  const divine = Math.max(0, Math.min(lv, 25) - 20) * 0.2;
  const cosmic = Math.max(0, Math.min(lv, 30) - 25) * 0.28;
  const astral = Math.max(0, Math.min(lv, 40) - 30) * 0.36;
  const eternal = Math.max(0, lv - 40) * 0.48;
  const milestoneBasePct = getItemTranscendMilestoneTotals(lv).basePct;
  return (1 + classic + ancient + divine + cosmic + astral + eternal) * (1 + milestoneBasePct / 100) * getEvolutionBonusMultiplier(evolutionTier);
}

export function getAffixUpgradeMultiplier(upgradeLevel: number, evolutionTier = 0): number {
  const lv = Math.max(0, Math.min(MAX_ITEM_TRANSCEND_UPGRADE, upgradeLevel));
  const classic = Math.min(lv, 15) * 0.035;
  const ancient = Math.max(0, Math.min(lv, 20) - 15) * 0.06;
  const divine = Math.max(0, Math.min(lv, 25) - 20) * 0.09;
  const cosmic = Math.max(0, Math.min(lv, 30) - 25) * 0.12;
  const astral = Math.max(0, Math.min(lv, 40) - 30) * 0.16;
  const eternal = Math.max(0, lv - 40) * 0.22;
  const evo = Math.max(0, Math.min(MAX_ITEM_EVOLUTION, evolutionTier));
  const evoBonus = Math.min(evo, 5) * 0.18 + Math.max(0, Math.min(evo, 12) - 5) * 0.26 + Math.max(0, evo - 12) * 0.36;
  return 1 + classic + ancient + divine + cosmic + astral + eternal + evoBonus;
}

export function getEvolutionTierLabel(evolutionTier = 0): string {
  if (evolutionTier <= 0) return '';
  return `★${evolutionTier}`;
}

export interface ItemHoneConfig {
  tierLabel: 'Kadim' | 'İlahi' | 'Kozmik';
  chance: number; // 0..1 base success chance (1 when honePity >= 100)
  pityGain: number; // Artisan's Energy added on failure
  gold: number;
  powder: number;
  arcaneDust: number;
  ancientFragment: number;
  astralEssence: number;
}

export function getItemHoneConfig(
  item: Item,
  difficulty: DifficultyMode = 'torment',
  customDifficulty?: CustomDifficultyConfig
): ItemHoneConfig {
  const nextLv = Math.max(16, Math.min(MAX_ITEM_TRANSCEND_UPGRADE, (item.upgradeLevel ?? 15) + 1));
  const step = nextLv - 15; // 1..15
  const evo = Math.max(0, item.evolutionTier ?? 0);
  const diffCostMult = resolveDifficultyMeta(difficulty, customDifficulty).upgradeCostMult;
  const evoMult = 1 + Math.max(0, evo - 5) * 0.22;

  let tierLabel: 'Kadim' | 'İlahi' | 'Kozmik' = 'Kadim';
  let chance = 0.7;
  let pityGain = 35;
  let ancientFragment = 0;
  let astralEssence = 0;

  if (nextLv <= 20) {
    tierLabel = 'Kadim';
    const chances = [0.7, 0.62, 0.55, 0.48, 0.42];
    const pities = [40, 34, 30, 26, 22];
    chance = chances[step - 1] ?? 0.42;
    pityGain = pities[step - 1] ?? 22;
  } else if (nextLv <= 25) {
    tierLabel = 'İlahi';
    const chances = [0.38, 0.33, 0.28, 0.24, 0.2];
    const pities = [20, 18, 16, 14, 12];
    chance = chances[step - 6] ?? 0.2;
    pityGain = pities[step - 6] ?? 12;
    ancientFragment = 2 + (step - 6);
  } else if (nextLv <= 30) {
    tierLabel = 'Kozmik';
    const chances = [0.18, 0.16, 0.14, 0.12, 0.1];
    const pities = [12, 11, 10, 9, 8];
    chance = chances[step - 11] ?? 0.1;
    pityGain = pities[step - 11] ?? 8;
    ancientFragment = 6 + (step - 11) * 2;
    astralEssence = 15 + (step - 11) * 15;
  } else {
    tierLabel = 'Kozmik';
    const extra = nextLv - 30;
    chance = Math.max(0.05, Number((0.1 - extra * 0.0025).toFixed(3)));
    pityGain = Math.max(4, 8 - Math.floor(extra / 5));
    ancientFragment = 16 + extra * 3;
    astralEssence = 90 + extra * 25;
  }

  const expStep = Math.min(step - 1, 24);
  const tailMult = step - 1 > 24 ? 1 + (step - 25) * 0.45 : 1;
  const gold = Math.round((12_000 + item.itemLevel * 450) * Math.pow(1.38, expStep) * tailMult * evoMult * diffCostMult);
  const powder = Math.round((14 + step * 5) * (1 + Math.max(0, evo - 5) * 0.12));
  const arcaneDust = Math.round((10 + step * 4) * (1 + Math.max(0, evo - 5) * 0.12));

  return {
    tierLabel,
    chance,
    pityGain,
    gold,
    powder,
    arcaneDust,
    ancientFragment,
    astralEssence,
  };
}

export function getEffectiveItemStats(item: Item): {
  attack: number;
  armor: number;
  hp: number;
  baseMult: number;
  affixMult: number;
  evolutionTier: number;
} {
  const evoTier = Math.max(0, item.evolutionTier ?? 0);
  const upg = Math.max(0, item.upgradeLevel ?? 0);
  const qMult = getItemQualityMult(item.qualityPct);
  const tierBaseMult = getItemTierBaseMult(item.itemTier ?? 0);
  const tierAffixMult = getItemTierAffixMult(item.itemTier ?? 0);
  const baseMult = getUpgradeBonusMultiplier(upg, evoTier) * qMult * tierBaseMult;
  const affixMult = getAffixUpgradeMultiplier(upg, evoTier) * (0.9 + qMult * 0.1) * tierAffixMult;
  const minBump = upg + evoTier * 2 + (item.itemTier ?? 0) * 3;
  const attack = item.baseAttack > 0 ? Math.max(item.baseAttack + minBump, Math.round(item.baseAttack * baseMult)) : 0;
  const armor = item.baseArmor > 0 ? Math.max(item.baseArmor + minBump, Math.round(item.baseArmor * baseMult)) : 0;
  const hp = item.baseHp > 0 ? Math.max(item.baseHp + minBump * 2, Math.round(item.baseHp * baseMult)) : 0;
  return { attack, armor, hp, baseMult, affixMult, evolutionTier: evoTier };
}

export function getEffectiveAffixValue(affix: ItemAffix, item: Item): number {
  const qMult = getItemQualityMult(item.qualityPct);
  const mwLv = Math.max(0, Math.min(MAX_MASTERWORK_LEVEL, item.masterworkLevel ?? 0));
  const mwCrits = item.masterworkCrits?.[affix.id] ?? 0;
  const mwMult = 1 + mwLv * 0.05 + mwCrits * 0.25;
  const tierAffixMult = getItemTierAffixMult(item.itemTier ?? 0);
  const mult =
    getAffixUpgradeMultiplier(item.upgradeLevel ?? 0, item.evolutionTier ?? 0) *
    (0.9 + qMult * 0.1) *
    mwMult *
    tierAffixMult;
  const needsDecimal =
    affix.stat === 'critChance' ||
    affix.stat === 'lifestealPct' ||
    affix.stat === 'dodgePct' ||
    affix.stat === 'attackSpeedPct';
  const scaled = affix.value * mult;
  return needsDecimal ? Number(scaled.toFixed(1)) : Math.max(affix.value, Math.round(scaled));
}

export function getItemUpgradeCost(
  item: Item,
  difficulty: DifficultyMode = 'torment',
  customDifficulty?: CustomDifficultyConfig
): { gold: number; powder: number } {
  const evo = Math.max(0, item.evolutionTier ?? 0);
  const evoCostMult = Math.pow(1.65, evo);
  const diffCostMult = resolveDifficultyMeta(difficulty, customDifficulty).upgradeCostMult;
  const gold = Math.round(
    (65 + item.upgradeLevel * 75 + item.itemLevel * 6) * evoCostMult * diffCostMult
  );
  const powder = Math.round((1 + Math.floor(item.upgradeLevel / 2) + evo * 2) * (1 + evo * 0.25));
  return { gold, powder };
}

export function getItemEvolutionCost(
  item: Item,
  difficulty: DifficultyMode = 'torment',
  customDifficulty?: CustomDifficultyConfig
): {
  gold: number;
  powder: number;
  ironOre: number;
  ancientFragment: number;
  arcaneDust: number;
  astralEssence: number;
} {
  const evo = Math.max(0, item.evolutionTier ?? 0);
  const diffCostMult = resolveDifficultyMeta(difficulty, customDifficulty).upgradeCostMult;
  const overCap = Math.max(0, evo - (CLASSIC_EVOLUTION_CAP - 1)); // >=1 when going ★5->★6+
  const goldScale = evo < 5 ? Math.pow(2.15, evo) : Math.pow(2.15, 4) * Math.pow(1.75, overCap);
  return {
    gold: Math.round((3_500 + item.itemLevel * 120) * goldScale * diffCostMult),
    powder: 10 + evo * 6 + overCap * 8,
    ironOre: 16 + evo * 10 + overCap * 10,
    ancientFragment: 2 + evo * 2 + overCap * 3,
    arcaneDust: evo >= 5 ? 18 + (evo - 5) * 14 : 0,
    astralEssence: evo >= 7 ? 40 + (evo - 7) * 55 : 0,
  };
}

const STAT_SET_BONUS_MIN: Record<CombatStatKey | PrimaryStatKey, number> = {
  str: 12,
  int: 12,
  agi: 12,
  vit: 12,
  bonusDamagePct: 12,
  critChance: 5,
  critDamage: 22,
  attackSpeedPct: 9,
  skillDamagePct: 14,
  lifestealPct: 2.5,
  dodgePct: 4,
  armorFlat: 32,
  maxHpFlat: 160,
  expBonusPct: 18,
  goldBonusPct: 18,
  itemDropPct: 14,
};

const STONE_SET_BONUS_CONFIG: Record<
  StoneKind,
  { label: string; stat: CombatStatKey | PrimaryStatKey; val: number; secStat?: CombatStatKey; secVal?: number }
> = {
  ruby: { label: 'Yakut Seti', stat: 'bonusDamagePct', val: 14, secStat: 'armorFlat', secVal: 35 },
  sapphire: { label: 'Safir Seti', stat: 'skillDamagePct', val: 18, secStat: 'expBonusPct', secVal: 12 },
  emerald: { label: 'Zümrüt Seti', stat: 'attackSpeedPct', val: 12, secStat: 'dodgePct', secVal: 5 },
  diamond: { label: 'Elmas Seti', stat: 'critChance', val: 7, secStat: 'critDamage', secVal: 26 },
  bloodstone: { label: 'Kan Taşı Seti', stat: 'lifestealPct', val: 3, secStat: 'maxHpFlat', secVal: 180 },
  wisdom: { label: 'Bilgelik Seti', stat: 'expBonusPct', val: 28 },
  treasure: { label: 'Hazine Seti', stat: 'goldBonusPct', val: 30 },
  rune: { label: 'Rün Seti', stat: 'bonusDamagePct', val: 10, secStat: 'itemDropPct', secVal: 15 },
  hybrid: { label: 'Melez Kadim Seti', stat: 'bonusDamagePct', val: 18, secStat: 'critDamage', secVal: 30 },
};

export function computePlayerStats(player: PlayerProgress): ComputedStats {
  const cls = HERO_CLASSES[player.heroClass];
  const charPrestige = player.charPrestige ?? 0;
  const skillMastery = player.skillMastery ?? {};

  // Primary stats
  let str = cls.baseStats.str + player.allocatedStats.str + player.prestige * 4;
  let int = cls.baseStats.int + player.allocatedStats.int + player.prestige * 4;
  let agi = cls.baseStats.agi + player.allocatedStats.agi + player.prestige * 4;
  let vit = cls.baseStats.vit + player.allocatedStats.vit + player.prestige * 4;

  let gearAttack = 0;
  let gearArmor = 0;
  let gearHp = 0;

  const collectionBonus = computeCollectionProgress(player);
  let bonusDamagePct =
    player.training.bonusDamagePct * GOLD_TRAINING_COSTS.bonusDamagePct.step +
    collectionBonus.milestoneBonusDmgPct;
  let critChance =
    cls.baseStats.critChance +
    player.training.critChance * GOLD_TRAINING_COSTS.critChance.step +
    charPrestige * 2.5;
  let critDamage =
    cls.baseStats.critDamage +
    player.training.critDamage * GOLD_TRAINING_COSTS.critDamage.step +
    charPrestige * 12;
  let attackSpeedPct =
    player.training.attackSpeedPct * GOLD_TRAINING_COSTS.attackSpeedPct.step +
    charPrestige * 4;
  let skillDamagePct =
    player.training.skillDamagePct * GOLD_TRAINING_COSTS.skillDamagePct.step +
    charPrestige * 10;
  let lifestealPct = player.training.lifestealPct * GOLD_TRAINING_COSTS.lifestealPct.step;
  let armorFlat = player.training.armorFlat * GOLD_TRAINING_COSTS.armorFlat.step;
  let maxHpFlat = player.training.maxHpFlat * GOLD_TRAINING_COSTS.maxHpFlat.step;
  let dodgePct = 2;

  let affixExpPct = 0;
  let affixGoldPct = collectionBonus.milestoneBonusGoldPct;
  let awakenHpPct = 0;
  let itemDropPct = charPrestige * 15;
  let stoneExpRawPct = 0;
  let stoneGoldRawPct = 0;

  const activeAbilitiesSet = new Set<SpecialAbilityId>();
  const runeLevels: Partial<Record<SpecialAbilityId, number>> = {};
  let bossDamagePct = 0;

  const applyStat = (stat: string, val: number, isStone: boolean) => {
    switch (stat) {
      case 'str':
        str += val;
        break;
      case 'int':
        int += val;
        break;
      case 'agi':
        agi += val;
        break;
      case 'vit':
        vit += val;
        break;
      case 'bonusDamagePct':
        bonusDamagePct += val;
        break;
      case 'critChance':
        critChance += val;
        break;
      case 'critDamage':
        critDamage += val;
        break;
      case 'attackSpeedPct':
        attackSpeedPct += val;
        break;
      case 'skillDamagePct':
        skillDamagePct += val;
        break;
      case 'lifestealPct':
        lifestealPct += val;
        break;
      case 'armorFlat':
        armorFlat += val;
        break;
      case 'maxHpFlat':
        maxHpFlat += val;
        break;
      case 'dodgePct':
        dodgePct += val;
        break;
      case 'itemDropPct':
        itemDropPct += val;
        break;
      case 'expBonusPct':
        if (isStone) stoneExpRawPct += val;
        else affixExpPct += val;
        break;
      case 'goldBonusPct':
        if (isStone) stoneGoldRawPct += val;
        else affixGoldPct += val;
        break;
    }
  };

  // Track presence across all equipment slots for Set Bonuses
  const statPresenceCount = new Map<CombatStatKey | PrimaryStatKey, number>();
  const statGearSum = new Map<CombatStatKey | PrimaryStatKey, number>();
  const stoneKindCount = new Map<StoneKind, number>();
  const itemSetCount = new Map<ItemSetId, number>();
  let efsunSlotCount = 0;
  const earlyOmegaSummary = computeOmegaSummary(player);

  for (const slot of ALL_EQUIP_SLOTS) {
    const item = player.equipment[slot];
    if (!item) continue;
    const eff = getEffectiveItemStats(item);
    const slotMult = 1 + getSlotMasteryBonusPct(player.slotMastery?.[slot]?.level ?? 0) / 100;
    gearAttack += Math.round(eff.attack * slotMult);
    gearArmor += Math.round(eff.armor * slotMult);
    gearHp += Math.round(eff.hp * slotMult);

    if ((item.upgradeLevel ?? 0) >= 18) {
      const ms = getItemTranscendMilestoneTotals(item.upgradeLevel ?? 0);
      critChance += ms.critChance;
      critDamage += ms.critDamage;
      skillDamagePct += ms.skillDamagePct;
      bossDamagePct += ms.bossDamagePct;
      lifestealPct += ms.lifestealPct;
    }

    if (item.setId) {
      itemSetCount.set(item.setId, (itemSetCount.get(item.setId) || 0) + 1);
    }

    const slotStats = new Set<CombatStatKey | PrimaryStatKey>();
    const slotStoneKinds = new Set<StoneKind>();
    let hasEfsun = false;

    for (const afx of item.affixes) {
      const scaledVal = getEffectiveAffixValue(afx, item);
      applyStat(afx.stat, scaledVal, false);
      slotStats.add(afx.stat);
      statGearSum.set(afx.stat, (statGearSum.get(afx.stat) || 0) + scaledVal);
      if (afx.isEfsun) hasEfsun = true;
    }

    // Omega Gem Mastery empowers socketed stone bonuses
    const stoneGemBoost = 1 + earlyOmegaSummary.gemEffectivenessPct / 100;
    for (const stone of item.sockets) {
      if (!stone) continue;
      slotStoneKinds.add(stone.kind);
      const blessMult = getStoneBlessMult(stone.blessLevel ?? 0) * stoneGemBoost;
      if (stone.stat && stone.statValue) {
        const v1 = Number((stone.statValue * blessMult).toFixed(1));
        applyStat(stone.stat, v1, true);
        slotStats.add(stone.stat);
        statGearSum.set(stone.stat, (statGearSum.get(stone.stat) || 0) + v1);
      }
      if (stone.secondaryStat && stone.secondaryValue) {
        const v2 = Number((stone.secondaryValue * blessMult).toFixed(1));
        applyStat(stone.secondaryStat, v2, true);
        slotStats.add(stone.secondaryStat);
        statGearSum.set(
          stone.secondaryStat,
          (statGearSum.get(stone.secondaryStat) || 0) + v2
        );
      }
      if (stone.specialAbility) {
        activeAbilitiesSet.add(stone.specialAbility);
        const rLv = Math.max(1, Math.min(MAX_RUNE_LEVEL, stone.runeLevel ?? 1));
        runeLevels[stone.specialAbility] = Math.max(runeLevels[stone.specialAbility] ?? 0, rLv);
      }
    }

    for (const stKey of slotStats) {
      statPresenceCount.set(stKey, (statPresenceCount.get(stKey) || 0) + 1);
    }
    for (const kind of slotStoneKinds) {
      stoneKindCount.set(kind, (stoneKindCount.get(kind) || 0) + 1);
    }
    if (hasEfsun) efsunSlotCount += 1;

    // Uyanan Eşya (Awakened Perk) bonuses
    if (item.awakenedPerk) {
      const b = item.awakenedPerk.bonus;
      if (b.bonusDamagePct) bonusDamagePct += b.bonusDamagePct;
      if (b.skillDamagePct) skillDamagePct += b.skillDamagePct;
      if (b.critChance) critChance += b.critChance;
      if (b.critDamage) critDamage += b.critDamage;
      if (b.lifestealPct) lifestealPct += b.lifestealPct;
      if (b.goldBonusPct) affixGoldPct += b.goldBonusPct;
      if (b.itemDropPct) itemDropPct += b.itemDropPct;
      if (b.expBonusPct) affixExpPct += b.expBonusPct;
      if (b.maxHpPct) awakenHpPct += b.maxHpPct;
      if (b.bossDamagePct) bossDamagePct += b.bossDamagePct;
    }
  }

  // Evaluate & Apply Set Bonuses
  const setBonuses: ActiveSetBonus[] = [];

  for (const [statKey, count] of statPresenceCount.entries()) {
    if (count < 3) continue;
    const isActive = count >= 4;
    const meta = STAT_LABELS[statKey];
    const gearTotal = statGearSum.get(statKey) || 0;
    const minVal = STAT_SET_BONUS_MIN[statKey];
    const bonusVal = Number(Math.max(minVal, gearTotal * 0.25).toFixed(statKey === 'lifestealPct' || statKey === 'dodgePct' || statKey === 'critChance' ? 1 : 0));
    if (isActive) {
      applyStat(statKey, bonusVal, false);
    }
    setBonuses.push({
      id: `set-stat-${statKey}`,
      label: `${meta.label} Seti`,
      kind: 'stat',
      count,
      active: isActive,
      bonusText: `+${bonusVal}${meta.suffix} ${meta.label}`,
      color: isActive ? '#fbbf24' : '#94a3b8',
    });
  }

  for (const [kind, count] of stoneKindCount.entries()) {
    if (count < 3) continue;
    const isActive = count >= 4;
    const cfg = STONE_SET_BONUS_CONFIG[kind];
    const parts: string[] = [];
    const meta1 = STAT_LABELS[cfg.stat];
    parts.push(`+${cfg.val}${meta1.suffix} ${meta1.label}`);
    if (isActive) {
      applyStat(cfg.stat, cfg.val, kind === 'wisdom' || kind === 'treasure');
    }
    if (cfg.secStat && cfg.secVal) {
      const meta2 = STAT_LABELS[cfg.secStat];
      parts.push(`+${cfg.secVal}${meta2.suffix} ${meta2.label}`);
      if (isActive) {
        applyStat(cfg.secStat, cfg.secVal, kind === 'sapphire' && cfg.secStat === 'expBonusPct');
      }
    }
    setBonuses.push({
      id: `set-stone-${kind}`,
      label: cfg.label,
      kind: 'stone',
      count,
      active: isActive,
      bonusText: parts.join(' · '),
      color: isActive ? STONE_KINDS_META[kind].color : '#94a3b8',
    });
  }

  if (efsunSlotCount >= 3) {
    const isActive = efsunSlotCount >= 4;
    if (isActive) {
      bonusDamagePct += 12;
      skillDamagePct += 12;
    }
    setBonuses.push({
      id: 'set-efsun-master',
      label: 'Efsun Ustası Seti',
      kind: 'efsun',
      count: efsunSlotCount,
      active: isActive,
      bonusText: '+%12 Fazladan Hasar · +%12 Yetenek Hasarı',
      color: isActive ? '#f59e0b' : '#94a3b8',
    });
  }

  // Named Item Set Bonuses (2-piece & 4-piece)
  for (const [sId, count] of itemSetCount.entries()) {
    const meta = ITEM_SET_META[sId];
    if (count >= 2) {
      for (const [stKey, val] of Object.entries(meta.twoPiece)) {
        if (val) applyStat(stKey, val, false);
      }
      setBonuses.push({
        id: `itemset-2-${sId}`,
        label: `${meta.name} (2/4)`,
        kind: 'stat',
        count,
        active: true,
        bonusText: meta.twoPieceText,
        color: meta.color,
      });
    }
    if (count >= 4) {
      for (const [stKey, val] of Object.entries(meta.fourPiece)) {
        if (val) applyStat(stKey, val, false);
      }
      if (meta.fourPieceBossDmgPct) bossDamagePct += meta.fourPieceBossDmgPct;
      setBonuses.push({
        id: `itemset-4-${sId}`,
        label: `${meta.name} (4/4)`,
        kind: 'stat',
        count,
        active: true,
        bonusText: meta.fourPieceText,
        color: meta.color,
      });
    }
  }

  // Apply Talismans (6 permanent relics, +1..+99 with ★ Prestige!)
  const talismans = player.talismans ?? {};
  const talismanPrestige = player.talismanPrestige ?? {};
  for (const tId of TALISMAN_ORDER) {
    const lv = talismans[tId] ?? 0;
    const pCnt = talismanPrestige[tId] ?? 0;
    if (lv <= 0 && pCnt <= 0) continue;
    const def = TALISMAN_DEFS[tId];
    for (const b of def.bonuses) {
      applyStat(b.stat, getRelicBonusValue(b, lv, pCnt), false);
    }
  }

  // Apply Sebnemler (6 permanent elixirs, +1..+99 with ★ Prestige!)
  const sebnemler = player.sebnemler ?? {};
  const sebnemPrestige = player.sebnemPrestige ?? {};
  for (const sId of SEBNEM_ORDER) {
    const lv = sebnemler[sId] ?? 0;
    const pCnt = sebnemPrestige[sId] ?? 0;
    if (lv <= 0 && pCnt <= 0) continue;
    const def = SEBNEM_DEFS[sId];
    for (const b of def.bonuses) {
      applyStat(b.stat, getRelicBonusValue(b, lv, pCnt), false);
    }
  }

  // Active Pet Companion passive bonuses (scaled by Evolution Stage + Pet Collar!)
  if (player.activePetId) {
    const petLv = player.pets?.[player.activePetId] ?? 0;
    const petDef = PET_DEFS[player.activePetId];
    if (petLv > 0 && petDef) {
      const evoStage = getPetEvolutionStage(petLv);
      const evoMult = evoStage === 2 ? 1.55 : evoStage === 1 ? 1.25 : 1;
      const collarMult = getPetCollarMult(player.petGearLevels?.[player.activePetId] ?? 0);
      const totalPetMult = evoMult * collarMult;
      for (const b of petDef.bonuses) {
        applyStat(b.stat, Number((getPetBonusValue(b, petLv) * totalPetMult).toFixed(1)), false);
      }
    }
  }

  // Party Class Synergy (unique classes across hero + companions)
  const classSet = new Set<HeroClass>([player.heroClass]);
  for (const m of player.party ?? []) {
    classSet.add(m.heroClass);
  }
  const distinctClasses = classSet.size;
  const partySynergy =
    distinctClasses >= 3
      ? {
          distinctClasses,
          label: 'Tam Sinerji (3/3 Sınıf)',
          damagePct: 18,
          expPct: 20,
          goldPct: 12,
          dropPct: 10,
        }
      : distinctClasses === 2
      ? {
          distinctClasses,
          label: 'İkili Sinerji (2/3 Sınıf)',
          damagePct: 8,
          expPct: 10,
          goldPct: 5,
          dropPct: 0,
        }
      : {
          distinctClasses,
          label: 'Tek Sınıf',
          damagePct: 0,
          expPct: 0,
          goldPct: 0,
          dropPct: 0,
        };
  bonusDamagePct += partySynergy.damagePct;
  itemDropPct += partySynergy.dropPct;

  // Companion Leadership Aura from ranked party members
  let auraDmgPct = 0;
  let auraExpPct = 0;
  for (const m of player.party ?? []) {
    const rMeta = COMPANION_RANK_META[Math.max(0, Math.min(MAX_COMPANION_RANK, m.rank ?? 0))] ?? COMPANION_RANK_META[3];
    auraDmgPct += rMeta.auraDmgPct;
    auraExpPct += rMeta.auraExpPct;
  }
  bonusDamagePct += auraDmgPct;

  // Party Formation Warband Aura (4+ / 6+ / 8+ companions)
  const partyCount = (player.party ?? []).length;
  if (partyCount >= 4) {
    armorFlat += partyCount * 35;
    bonusDamagePct += 18;
  }
  if (partyCount >= 6) {
    bossDamagePct += 24;
    critDamage += 30;
  }
  if (partyCount >= 8) {
    bonusDamagePct += 40;
    itemDropPct += 35;
  }

  // Monster Bestiary permanent bonuses
  const bestiaryBonus = getBestiaryBonuses(player.bestiary);
  bonusDamagePct += bestiaryBonus.damagePct;
  bossDamagePct += bestiaryBonus.bossDmgPct;

  // Lost Relics permanent passive bonuses
  for (const rId of player.relics ?? []) {
    const def = RELIC_DEFS[rId];
    if (!def) continue;
    for (const [k, v] of Object.entries(def.bonuses)) {
      if (v) applyStat(k, v, false);
    }
    if (def.bossDmgPct) bossDamagePct += def.bossDmgPct;
  }

  // Awakening / Constellation Tree permanent bonuses
  const conBonus = computeConstellationBonuses(player.constellation);
  bonusDamagePct += conBonus.damagePct;
  critChance += conBonus.critChance;
  critDamage += conBonus.critDamage;
  bossDamagePct += conBonus.bossDmgPct;
  armorFlat += conBonus.armorFlat;
  dodgePct += conBonus.dodgePct;
  lifestealPct += conBonus.lifestealPct;
  itemDropPct += conBonus.dropPct;

  // Endless Tower permanent bonus (+2% dmg / +1.5% HP per 5 floors)
  const towerBonus = getTowerPermanentBonus(player.highestTowerFloor ?? 0);
  bonusDamagePct += towerBonus.damagePct;

  // Tactic Wheel mods
  const tacticMods = computeTacticMods(player.activeTactics);
  bossDamagePct += tacticMods.bossDmgPct;
  bonusDamagePct += tacticMods.normalDmgPct;
  lifestealPct += tacticMods.lifestealPct;
  attackSpeedPct += tacticMods.atkSpeedPct;
  skillDamagePct += tacticMods.skillDmgPct;
  itemDropPct += tacticMods.dropPct;

  // Titles permanent bonuses (Active Title bonus is DOUBLED!)
  let titleHpPct = 0;
  let titleExpPct = 0;
  let titleGoldPct = 0;
  for (const tId of player.unlockedTitles ?? []) {
    const def = TITLE_DEFS[tId];
    if (!def) continue;
    const mult = player.activeTitle === tId ? 2 : 1;
    if (def.bonus.damagePct) bonusDamagePct += def.bonus.damagePct * mult;
    if (def.bonus.hpPct) titleHpPct += def.bonus.hpPct * mult;
    if (def.bonus.bossDmgPct) bossDamagePct += def.bonus.bossDmgPct * mult;
    if (def.bonus.critChance) critChance += def.bonus.critChance * mult;
    if (def.bonus.expPct) titleExpPct += def.bonus.expPct * mult;
    if (def.bonus.goldPct) titleGoldPct += def.bonus.goldPct * mult;
    if (def.bonus.dropPct) itemDropPct += def.bonus.dropPct * mult;
  }

  // === Metin2 / Knight Online / Diablo 4 Crossover Pack ===
  // 1. Biologist permanent quest rewards
  const bioBonus = computeBiologistBonuses(player.biologist);
  attackSpeedPct += bioBonus.attackSpeedPct;
  bonusDamagePct += bioBonus.damagePct;
  armorFlat += bioBonus.armorFlat;
  critDamage += bioBonus.critDamage;
  bossDamagePct += bioBonus.bossDmgPct;

  // 2. Dragon Stone Alchemy 6-slot wheel (0..9 tiers + slot +0..+15)
  const dragonBonus = computeDragonWheelBonuses(
    player.equippedDragonStones,
    player.dragonWheelActive,
    player.dragonWheelEnergySec ?? 0,
    player.dragonWheelPlus
  );
  bonusDamagePct += dragonBonus.damagePct;
  skillDamagePct += dragonBonus.skillDamagePct;
  critDamage += dragonBonus.critDamage;
  dodgePct += dragonBonus.dodgePct;
  armorFlat += dragonBonus.armorFlat;

  // World Reawakening & Boss Katili (K150) aura
  const rwBonuses = computeReawakeningBonuses(player.reawakening, player.bossSlayerLevel ?? 0);
  const bsCombat = getBossSlayerCombatBonuses(player.bossSlayerLevel ?? 0);
  const bsTree = computeBossSlayerTreeBonuses(player);
  itemDropPct += rwBonuses.dropBonusPct + bsTree.itemDropPct;
  bonusDamagePct += bsCombat.bonusDamagePct + bsTree.bonusDamagePct;
  bossDamagePct += bsCombat.bossDamagePct + bsTree.bossDamagePct;
  critDamage += bsTree.critDamage;
  critChance += bsTree.critChance;
  affixExpPct += bsCombat.expBonusPct + bsTree.expBonusPct;
  attackSpeedPct += bsCombat.attackSpeedPct;

  // 3. Omuz Kuşağı (Sash absorbed weapon/armor stats & affixes)
  const sashAbsorbPct = getSashAbsorptionPct(player.sash);
  const sashItem = player.sash?.absorbedItem;
  if (sashItem && sashAbsorbPct > 0) {
    const sRatio = sashAbsorbPct / 100;
    const sEff = getEffectiveItemStats(sashItem);
    gearAttack += Math.round(sEff.attack * sRatio);
    gearArmor += Math.round(sEff.armor * sRatio);
    gearHp += Math.round(sEff.hp * sRatio);
    for (const afx of sashItem.affixes) {
      const val = getEffectiveAffixValue(afx, sashItem) * sRatio;
      applyStat(afx.stat, Number(val.toFixed(1)), false);
    }
  }

  // 4. Knight Online Unique Accessories (up to 2 equipped)
  const uqBonus = computeEquippedUniqueBonuses(
    player.uniqueAccessories,
    player.equippedUniqueIds
  );
  bonusDamagePct += uqBonus.damagePct;
  armorFlat += uqBonus.armorFlat;
  critChance += uqBonus.critChance;
  critDamage += uqBonus.critDamage;
  bossDamagePct += uqBonus.bossDmgPct;
  itemDropPct += uqBonus.dropPct;
  lifestealPct += uqBonus.lifestealPct;

  // 5. Diablo 4 Imprinted Aspects passive stats
  let aspectHpPct = 0;
  let aspectGoldPct = 0;
  for (const slot of ALL_EQUIP_SLOTS) {
    const asp = player.equipment[slot]?.imprintedAspect;
    if (!asp) continue;
    const aTier = Math.max(1, Math.min(5, player.unlockedAspects?.[asp] ?? 1));
    const aVal = getAspectPowerValue(asp, aTier);
    if (asp === 'vampire_night') {
      lifestealPct += aVal;
      aspectHpPct += aVal * 3;
    } else if (asp === 'fury_surge') {
      attackSpeedPct += aVal;
      critChance += Number((aVal * 0.35).toFixed(1));
    } else if (asp === 'dragon_heart') {
      bonusDamagePct += aVal;
      aspectHpPct += aVal;
    } else if (asp === 'golden_shower') {
      aspectGoldPct += aVal;
      itemDropPct += Math.round(aVal * 0.7);
    } else if (asp === 'shadow_step') {
      dodgePct += aVal;
      critDamage += aVal * 4;
    } else if (asp === 'rune_echo') {
      skillDamagePct += aVal;
    } else if (asp === 'boss_executioner') {
      bossDamagePct += aVal;
    }
  }

  // Passive skill tree bonuses (includes Master/Grand/Perfect extra ranks!)
  const ranks = player.skillRanks;
  const effRank = (id: string) => {
    const r = ranks[id] || 0;
    if (r <= 0) return 0;
    const m = Math.min(3, Math.max(0, skillMastery[id] || 0)) as 0 | 1 | 2 | 3;
    return r + SKILL_MASTERY_META[m].passiveExtraRanks;
  };

  let hpPercentBonus =
    bestiaryBonus.hpPct +
    conBonus.hpPct +
    towerBonus.hpPct +
    tacticMods.hpPct +
    titleHpPct +
    bioBonus.hpPct +
    dragonBonus.hpPct +
    uqBonus.hpPct +
    aspectHpPct +
    awakenHpPct;

  // Class Specialization / Subclass bonuses
  if (player.subclass === 'blademaster') {
    attackSpeedPct += 12;
    critChance += 8;
    critDamage += 35;
  } else if (player.subclass === 'ironwarden') {
    hpPercentBonus += 25;
    armorFlat += 120;
  } else if (player.subclass === 'firelord') {
    skillDamagePct += 25;
  } else if (player.subclass === 'stormsage') {
    attackSpeedPct += 15;
    critChance += 10;
  } else if (player.subclass === 'shadowassassin') {
    critDamage += 40;
  } else if (player.subclass === 'poisonmaster') {
    dodgePct += 10;
    lifestealPct += 3;
  } else if (player.subclass === 'crusader') {
    bonusDamagePct += 22;
    bossDamagePct += 18;
    armorFlat += 60;
    hpPercentBonus += 10;
  } else if (player.subclass === 'saint') {
    hpPercentBonus += 25;
    lifestealPct += 6;
    skillDamagePct += 15;
  } else if (player.subclass === 'lich') {
    skillDamagePct += 28;
    critDamage += 35;
    critChance += 12;
  } else if (player.subclass === 'reaper') {
    lifestealPct += 7;
    hpPercentBonus += 18;
    bonusDamagePct += 15;
  } else if (player.subclass === 'sniper') {
    critDamage += 45;
    critChance += 10;
    bossDamagePct += 22;
  } else if (player.subclass === 'beastmaster') {
    attackSpeedPct += 22;
    dodgePct += 10;
    bonusDamagePct += 15;
  }
  if (player.heroClass === 'warrior') {
    const rIron = effRank('w_iron_skin');
    armorFlat += rIron * 8;
    hpPercentBonus += rIron * 5;
    const rCry = effRank('w_war_cry');
    bonusDamagePct += rCry * 5;
    lifestealPct += rCry * 1.2;
    const rExec = effRank('w_executioner');
    critChance += rExec * 3;
    critDamage += rExec * 12;
  } else if (player.heroClass === 'mage') {
    const rMind = effRank('m_arcane_mind');
    skillDamagePct += rMind * 7;
    const rSurge = effRank('m_mana_surge');
    critChance += rSurge * 3;
    attackSpeedPct += rSurge * 4;
    const rOver = effRank('m_overcharge');
    critDamage += rOver * 14;
    int += rOver * 4;
  } else if (player.heroClass === 'ninja') {
    const rSwift = effRank('n_swiftness');
    attackSpeedPct += rSwift * 6;
    dodgePct += rSwift * 2;
    const rEdge = effRank('n_lethal_edge');
    critChance += rEdge * 3.5;
    critDamage += rEdge * 14;
    const rSiphon = effRank('n_shadow_siphon');
    lifestealPct += rSiphon * 1.4;
    bonusDamagePct += rSiphon * 5;
  } else if (player.heroClass === 'paladin') {
    const rAegis = effRank('p_aegis');
    armorFlat += rAegis * 11;
    hpPercentBonus += rAegis * 6;
    const rDev = effRank('p_devotion');
    bossDamagePct += rDev * 6;
    lifestealPct += rDev * 1.5;
    const rZeal = effRank('p_zeal');
    bonusDamagePct += rZeal * 5;
    critChance += rZeal * 2.5;
  } else if (player.heroClass === 'necromancer') {
    const rPact = effRank('ne_dark_pact');
    skillDamagePct += rPact * 6;
    hpPercentBonus += rPact * 4;
    const rHarv = effRank('ne_soul_harvest');
    lifestealPct += rHarv * 1.8;
    int += rHarv * 4;
    const rChill = effRank('ne_grave_chill');
    critChance += rChill * 3;
    critDamage += rChill * 14;
  } else if (player.heroClass === 'archer') {
    const rEye = effRank('a_eagle_eye');
    critChance += rEye * 3.5;
    critDamage += rEye * 14;
    const rWind = effRank('a_wind_runner');
    attackSpeedPct += rWind * 6;
    dodgePct += rWind * 2.5;
    const rMark = effRank('a_hunter_mark');
    bossDamagePct += rMark * 8;
    bonusDamagePct += rMark * 5;
  }

  // Dungeon Prestige + Infinite Astral Power bonuses
  const astral = player.astralLevels ?? { damage: 0, hp: 0, critDmg: 0, fortune: 0 };
  const astralDmgMult = 1 + astral.damage * (ASTRAL_UPGRADES_META.damage.stepPct / 100);
  const astralHpMult = 1 + astral.hp * (ASTRAL_UPGRADES_META.hp.stepPct / 100);
  const astralCritBonus = astral.critDmg * ASTRAL_UPGRADES_META.critDmg.stepPct;
  const astralFortuneBonus = astral.fortune * ASTRAL_UPGRADES_META.fortune.stepPct;

  const prestigeDmgMult = (1 + player.prestige * 0.3) * astralDmgMult;
  const prestigeHpMult = (1 + player.prestige * 0.25) * astralHpMult;
  // Stone EXP & Gold bonuses multiply with Dungeon Prestige levels!
  const prestigeBonusMultiplier = 1 + player.prestige * 0.5;
  critDamage += astralCritBonus;
  itemDropPct += astralFortuneBonus;

  // V3: Active Runeword bonuses (Diablo 2-style socket sequences!)
  const activeRunewords = getActiveRunewords(player);
  for (const { rw } of activeRunewords) {
    for (const [statKey, val] of Object.entries(rw.bonuses)) {
      if (typeof val === 'number') {
        applyStat(statKey, val, false);
      }
    }
  }

  // V4: Town buildings, Acts 1-5 Reputation, Abyss Relics, Pet Gear & Hybrid Fusions
  for (const entry of computeV4BonusEntries(player)) {
    if (entry.stat === 'hpPct') {
      hpPercentBonus += entry.amount;
    } else {
      applyStat(entry.stat, entry.amount, false);
    }
  }

  // Omega Progression Pack: Paragon, Codex, Socket Resonances, Gem Mastery, Legacy, Party Auras, Journal, Mutators
  const omegaSummary = earlyOmegaSummary;
  for (const entry of omegaSummary.entries) {
    if (entry.stat === 'hpPct') {
      hpPercentBonus += entry.amount;
    } else {
      applyStat(entry.stat, entry.amount, false);
    }
  }
  const omegaAtkMult = 1 + omegaSummary.attackPct / 100;
  const omegaArmMult = 1 + omegaSummary.armorPct / 100;
  const omegaGlobalMult = omegaSummary.globalMult;

  // Full Equipment Evolution Resonance (all 7 slots >= ★5 / ★10 / ★15 / ★20)
  const minSlotEvo = ALL_EQUIP_SLOTS.reduce(
    (min, slot) => Math.min(min, player.equipment[slot]?.evolutionTier ?? 0),
    player.equipment[ALL_EQUIP_SLOTS[0]] ? (player.equipment[ALL_EQUIP_SLOTS[0]]?.evolutionTier ?? 0) : 0
  );
  if (minSlotEvo >= 5) {
    bonusDamagePct += 25;
    hpPercentBonus += 20;
    critDamage += 25;
  }
  if (minSlotEvo >= 10) {
    bonusDamagePct += 50;
    hpPercentBonus += 35;
    bossDamagePct += 35;
    critDamage += 45;
  }
  if (minSlotEvo >= 15) {
    bonusDamagePct += 90;
    hpPercentBonus += 60;
    bossDamagePct += 65;
    critDamage += 80;
  }
  if (minSlotEvo >= 20) {
    bonusDamagePct += 160;
    hpPercentBonus += 100;
    bossDamagePct += 120;
    critDamage += 140;
  }

  // Slot Mastery Milestone Bonuses (Sv.40 / 60 / 80 / 100)
  for (const slot of ALL_EQUIP_SLOTS) {
    const smLv = player.slotMastery?.[slot]?.level ?? 0;
    if (smLv >= 40) bonusDamagePct += 8;
    if (smLv >= 60) critDamage += 12;
    if (smLv >= 80) bossDamagePct += 14;
    if (smLv >= 100) {
      bonusDamagePct += 20;
      hpPercentBonus += 12;
    }
  }

  // Gem Mastery Tier Milestones (Sv.150 / 300 / 450)
  const gemLv = player.omega?.gemMasteryLevel ?? 0;
  if (gemLv >= 150) {
    critDamage += 40;
    bonusDamagePct += 30;
  }
  if (gemLv >= 300) {
    bossDamagePct += 50;
    bonusDamagePct += 60;
  }
  if (gemLv >= 450) {
    critDamage += 100;
    bossDamagePct += 100;
    hpPercentBonus += 50;
  }

  // V5: Legacy Subclass passive, Active Shadow Mercenary & World Event damage bonus
  if (player.legacyClassId && player.legacyClassId !== player.heroClass) {
    const leg = LEGACY_SKILL_DEFS[player.legacyClassId];
    if (leg) {
      if (leg.bonusDamagePct) bonusDamagePct += leg.bonusDamagePct;
      if (leg.skillDamagePct) skillDamagePct += leg.skillDamagePct;
      if (leg.critChance) critChance += leg.critChance;
      if (leg.critDamage) critDamage += leg.critDamage;
      if (leg.attackSpeedPct) attackSpeedPct += leg.attackSpeedPct;
      if (leg.lifestealPct) lifestealPct += leg.lifestealPct;
      if (leg.hpPct) hpPercentBonus += leg.hpPct;
      if (leg.armorFlat) armorFlat += leg.armorFlat;
      if (leg.dodgePct) dodgePct += leg.dodgePct;
      if (leg.bossDamagePct) bossDamagePct += leg.bossDamagePct;
    }
  }
  if (player.activeShadowMerc && player.activeShadowMerc.expiresAt > Date.now()) {
    bonusDamagePct += Math.min(40, Math.max(0, player.activeShadowMerc.atkBonusPct));
    hpPercentBonus += Math.min(30, Math.max(0, player.activeShadowMerc.hpBonusPct));
  }
  const activeWorldEvt = getActiveWorldEvent();
  if (activeWorldEvt.id === 'dragon_awakening') {
    bonusDamagePct += 15;
  }
  // Aktif Oyun Paketi: Kutsama Sunağı Kapı Etkisi
  if (player.activeGateBuff?.kind === 'blessing_shrine' && isGateBuffActive(player.activeGateBuff)) {
    bonusDamagePct += 40;
    affixGoldPct += 50;
    affixExpPct += 50;
  }

  // Kadim Rün Sistemi (Sınırsız kademe & parlatma çarpanları)
  const runeTotals = computeRuneTotals(player);
  bonusDamagePct += runeTotals.bonusDamagePct;
  skillDamagePct += runeTotals.skillDamagePct;
  critDamage += runeTotals.critDamage;
  critChance += runeTotals.critChance;
  armorFlat += runeTotals.armorFlat;
  bossDamagePct += runeTotals.bossDamagePct;
  attackSpeedPct += runeTotals.attackSpeedPct;
  itemDropPct += runeTotals.itemDropPct;
  const runeAtkMult = 1 + runeTotals.atkMultPct / 100;
  const runeSkillMult = 1 + runeTotals.skillMultPct / 100;
  const runeHpMult = 1 + runeTotals.hpMultPct / 100;

  // Uzmanlık 2.0 – Merkezi Hesaplama (Overcap öncesi, tek seferlik uygulama)
  const spec2Totals = computeSpec2Totals(player);
  bonusDamagePct += spec2Totals.bonusDmgPct + spec2Totals.elemDmgPct * 0.55;
  skillDamagePct += spec2Totals.skillDmgPct + spec2Totals.elemDmgPct * 0.65;
  critChance += spec2Totals.critChance;
  critDamage += spec2Totals.critDamage;
  attackSpeedPct += spec2Totals.atkSpdPct;
  lifestealPct += spec2Totals.lifestealPct;
  dodgePct += spec2Totals.dodgePct;
  bossDamagePct += spec2Totals.bossDmgPct;
  armorFlat += spec2Totals.armorFlat;
  itemDropPct += spec2Totals.dropPct;
  const specAtkMult = 1 + Math.min(4.5, spec2Totals.atkPct / 100);
  const specSkillMult = 1 + Math.min(4.5, spec2Totals.skillPct / 100);
  const specHpMult = 1 + Math.min(4.5, spec2Totals.hpPct / 100);
  const specArmorMult = 1 + Math.min(3.5, spec2Totals.armorPct / 100);

  // Yükseliş 3.0 – 6 Yeni Gelişim Sistemi (Overcap öncesi, tek seferlik uygulama)
  const ascensionTotals = computeAscensionTotals(player);
  bonusDamagePct += ascensionTotals.bonusDmgPct;
  skillDamagePct += ascensionTotals.skillDmgPct;
  critChance += ascensionTotals.critChance;
  critDamage += ascensionTotals.critDamage;
  attackSpeedPct += ascensionTotals.atkSpdPct;
  lifestealPct += ascensionTotals.lifestealPct;
  bossDamagePct += ascensionTotals.bossDmgPct;
  itemDropPct += ascensionTotals.dropPct;
  const ascAtkMult = 1 + ascensionTotals.atkPct / 100;
  const ascHpMult = 1 + ascensionTotals.hpPct / 100;
  const ascArmorMult = 1 + ascensionTotals.armorPct / 100;

  const baseAttackStat =
    player.heroClass === 'warrior'
      ? str * 1.9
      : player.heroClass === 'paladin'
      ? str * 1.45 + vit * 0.75
      : player.heroClass === 'mage' || player.heroClass === 'necromancer'
      ? int * 1.3 + str * 0.4
      : agi * 1.24 + str * 0.5;

  const diffMeta = resolveDifficultyMeta(player.difficulty, player.customDifficulty);
  const isCustomMode = player.difficulty === 'custom';
  const stanceDef = getActiveStanceDef(player.heroClass, player.activeStance);
  const legTotals = computeLegendaryTotals(player);

  critChance += legTotals.critChance;
  critDamage += stanceDef.critDmgAdd + legTotals.critDmg;
  lifestealPct += stanceDef.lifestealAdd + legTotals.lifestealPct;
  bossDamagePct += legTotals.bossDmgPct;
  bonusDamagePct += legTotals.atkPct;
  hpPercentBonus += legTotals.hpPct;

  const baseCritTotal = critChance + agi * 0.1;
  const overcapCrit = Math.max(0, baseCritTotal - 90);
  const overcapCritDmg = Math.round(overcapCrit * 4);
  critDamage += overcapCritDmg;

  const baseDodgeTotal = dodgePct + agi * 0.1;
  const overcapDodge = Math.max(0, baseDodgeTotal - 50);
  const overcapDmgRedPct = Number(Math.min(60, overcapDodge * 0.6).toFixed(1));

  const overcapLifesteal = Math.max(0, lifestealPct - 35);
  const overcapHpPct = Number((overcapLifesteal * 2).toFixed(1));

  const rawAtkSpdPre =
    cls.baseStats.attackSpeed *
    (1 + (attackSpeedPct + agi * 0.12) / 100) *
    stanceDef.atkSpdMult *
    diffMeta.heroAttackSpeedMult;
  const overcapAtkSpd = isCustomMode ? 0 : Math.max(0, rawAtkSpdPre - 4.0);
  const overcapBonusDmgPct = Math.round(overcapAtkSpd * 30);
  const overcapMultiHitPct = Number(Math.min(100, overcapAtkSpd * 25).toFixed(1));
  bonusDamagePct += overcapBonusDmgPct;
  hpPercentBonus += overcapHpPct;

  const activeRuneResonances = getActiveRuneResonances(player);

  const attackPower = Math.max(
    1,
    Math.round(
      (cls.baseStats.attack + (player.level - 1) * 2.5 + baseAttackStat + gearAttack) *
        (1 + bonusDamagePct / 100) *
        omegaAtkMult *
        omegaGlobalMult *
        runeAtkMult *
        specAtkMult *
        ascAtkMult *
        prestigeDmgMult *
        bsCombat.allStatsMult *
        stanceDef.dmgMult *
        diffMeta.heroDamageMult
    )
  );

  const skillPower = Math.max(
    1,
    Math.round(
      (cls.baseStats.attack + (player.level - 1) * 2.8 + int * 2.05 + str * 0.5 + agi * 0.5 + gearAttack) *
        (1 + (skillDamagePct + bonusDamagePct * 0.5) / 100) *
        omegaAtkMult *
        omegaGlobalMult *
        runeSkillMult *
        specSkillMult *
        ascAtkMult *
        prestigeDmgMult *
        bsCombat.allStatsMult *
        stanceDef.dmgMult *
        diffMeta.heroDamageMult
    )
  );

  const maxHp = Math.max(
    1,
    Math.round(
      (cls.baseStats.hp + (player.level - 1) * 16 + vit * 11 + str * 1.2 + gearHp + maxHpFlat) *
        (1 + hpPercentBonus / 100) *
        omegaGlobalMult *
        runeHpMult *
        specHpMult *
        ascHpMult *
        prestigeHpMult *
        bsCombat.allStatsMult *
        stanceDef.hpMult *
        diffMeta.heroHpMult
    )
  );

  const rMindMp = effRank('m_arcane_mind') * 25;
  const maxMp = Math.round(cls.baseStats.mp + int * 5 + (player.level - 1) * 4 + rMindMp);

  const armor = Math.max(
    0,
    Math.round(
      (cls.baseStats.armor + vit * 0.85 + gearArmor + armorFlat) *
        omegaArmMult *
        Math.sqrt(omegaGlobalMult) *
        specArmorMult *
        bsCombat.allStatsMult *
        ascArmorMult *
        tacticMods.armorMult *
        stanceDef.armorMult *
        (1 + legTotals.armorPct / 100) *
        diffMeta.heroArmorMult
    )
  );
  const rawAtkSpd = rawAtkSpdPre;
  const attackSpeed = Number(
    (isCustomMode ? Math.max(0.1, rawAtkSpd) : Math.min(4.0, Math.max(0.35, rawAtkSpd))).toFixed(2)
  );
  const finalCritChance = Number(Math.min(90, baseCritTotal).toFixed(1));
  const finalDodge = Number(Math.min(50, baseDodgeTotal).toFixed(1));
  const cappedLifesteal = Number(Math.min(35, lifestealPct).toFixed(1));

  const expBonusPct = Number(
    (
      affixExpPct +
      stoneExpRawPct * prestigeBonusMultiplier +
      player.prestige * 20 +
      astralFortuneBonus +
      partySynergy.expPct +
      auraExpPct +
      bestiaryBonus.expPct +
      conBonus.expPct +
      titleExpPct +
      dragonBonus.expGoldPct +
      uqBonus.expPct +
      runeTotals.expBonusPct +
      spec2Totals.expPct +
      ascensionTotals.expPct +
      legTotals.expPct
    ).toFixed(1)
  );

  const goldBonusPct = Number(
    (
      affixGoldPct +
      stoneGoldRawPct * prestigeBonusMultiplier +
      player.prestige * 20 +
      astralFortuneBonus +
      partySynergy.goldPct +
      bestiaryBonus.goldPct +
      conBonus.goldPct +
      tacticMods.goldPct +
      titleGoldPct +
      dragonBonus.expGoldPct +
      uqBonus.goldPct +
      aspectGoldPct +
      runeTotals.goldBonusPct +
      spec2Totals.goldPct +
      ascensionTotals.goldPct +
      legTotals.goldPct +
      Math.round((rwBonuses.matDropMult - 1) * 100) +
      (activeAbilitiesSet.has('goldRain') ? 25 : 0)
    ).toFixed(1)
  );

  return {
    maxHp,
    maxMp,
    attackPower,
    skillPower,
    armor,
    attackSpeed,
    critChance: finalCritChance,
    critDamage: Math.round(critDamage),
    lifestealPct: cappedLifesteal,
    dodgePct: finalDodge,
    bonusDamagePct: Math.round(bonusDamagePct),
    skillDamagePct: Math.round(skillDamagePct),
    expBonusPct,
    goldBonusPct,
    itemDropPct: Number(itemDropPct.toFixed(1)),
    stoneExpRawPct: Number(stoneExpRawPct.toFixed(1)),
    stoneGoldRawPct: Number(stoneGoldRawPct.toFixed(1)),
    prestigeBonusMultiplier,
    str: Math.round(str),
    int: Math.round(int),
    agi: Math.round(agi),
    vit: Math.round(vit),
    activeAbilities: Array.from(activeAbilitiesSet),
    runeLevels,
    bossDamagePct: Math.round(bossDamagePct),
    setBonuses,
    partySynergy,
    overcapCritDmg,
    overcapMultiHitPct,
    overcapDmgRedPct,
    overcapBonusDmgPct,
    overcapHpPct,
    activeRuneResonances,
    spec2Totals,
    ascensionTotals,
  };
}

export interface ItemComparisonDiff {
  atkDiff: number;
  armDiff: number;
  hpDiff: number;
  statDiffs: Array<{ stat: CombatStatKey | PrimaryStatKey; diff: number }>;
  netScoreDiff: number;
}

export function compareItems(candidate: Item, equipped: Item | null): ItemComparisonDiff {
  const getTotals = (it: Item | null) => {
    const statMap = new Map<CombatStatKey | PrimaryStatKey, number>();
    if (!it) return { atk: 0, arm: 0, hp: 0, statMap };
    const eff = getEffectiveItemStats(it);
    const atk = eff.attack;
    const arm = eff.armor;
    const hp = eff.hp;
    for (const afx of it.affixes) {
      const scaled = getEffectiveAffixValue(afx, it);
      statMap.set(afx.stat, (statMap.get(afx.stat) || 0) + scaled);
    }
    for (const st of it.sockets) {
      if (!st) continue;
      const blessMult = getStoneBlessMult(st.blessLevel ?? 0);
      if (st.stat && st.statValue) {
        statMap.set(st.stat, (statMap.get(st.stat) || 0) + Number((st.statValue * blessMult).toFixed(1)));
      }
      if (st.secondaryStat && st.secondaryValue) {
        statMap.set(st.secondaryStat, (statMap.get(st.secondaryStat) || 0) + Number((st.secondaryValue * blessMult).toFixed(1)));
      }
    }
    return { atk, arm, hp, statMap };
  };

  const c = getTotals(candidate);
  const e = getTotals(equipped);

  const atkDiff = c.atk - e.atk;
  const armDiff = c.arm - e.arm;
  const hpDiff = c.hp - e.hp;

  const allKeys = new Set<CombatStatKey | PrimaryStatKey>([
    ...c.statMap.keys(),
    ...e.statMap.keys(),
  ]);

  const statDiffs: Array<{ stat: CombatStatKey | PrimaryStatKey; diff: number }> = [];
  let affixScore = 0;

  for (const key of allKeys) {
    const diff = Number(((c.statMap.get(key) || 0) - (e.statMap.get(key) || 0)).toFixed(1));
    if (Math.abs(diff) > 0.05) {
      statDiffs.push({ stat: key, diff });
      const weight =
        key === 'critChance' || key === 'lifestealPct'
          ? 5
          : key === 'bonusDamagePct' || key === 'skillDamagePct' || key === 'attackSpeedPct'
          ? 3
          : key === 'maxHpFlat'
          ? 0.25
          : 1.5;
      affixScore += diff * weight;
    }
  }

  const netScoreDiff = Math.round(atkDiff * 2 + armDiff * 1.4 + hpDiff * 0.2 + affixScore);
  return { atkDiff, armDiff, hpDiff, statDiffs, netScoreDiff };
}

export function createInitialPlayerState(
  heroClass: HeroClass,
  carryOverPrestige?: {
    prestige: number;
    badges: PlayerProgress['badges'];
    soundEnabled: boolean;
    materials?: Record<MaterialId, number>;
    stones?: Stone[];
    charPrestige?: number;
    charBadges?: PlayerProgress['charBadges'];
    claimedAchievements?: string[];
    potionLevel?: number;
    autoPotion?: boolean;
    autoLootMode?: PlayerProgress['autoLootMode'];
    autoLootMaxRarity?: PlayerProgress['autoLootMaxRarity'];
    party?: PartyMember[];
    playerName?: string;
    difficulty?: DifficultyMode;
    customDifficulty?: CustomDifficultyConfig;
    applyCustomStart?: boolean;
    astralEssence?: number;
    astralLevels?: AstralLevels;
    talismans?: Partial<Record<TalismanId, number>>;
    sebnemler?: Partial<Record<SebnemId, number>>;
    combatSpeed?: 1 | 1.5 | 2;
    activePetId?: PlayerProgress['activePetId'];
    pets?: PlayerProgress['pets'];
    dungeonTickets?: number;
    bountyQuests?: PlayerProgress['bountyQuests'];
    records?: PlayerProgress['records'];
    bestiary?: Record<string, number>;
    relics?: RelicId[];
    starPoints?: number;
    constellation?: Partial<Record<ConstellationNodeId, number>>;
    subclass?: SubclassId | null;
    activeCurses?: PlayerProgress['activeCurses'];
    grantedStarMilestones?: string[];
    towerFloor?: number;
    highestTowerFloor?: number;
    slotMastery?: Partial<Record<EquipSlot, SlotMasteryState>>;
    activeTactics?: TacticId[];
    petGearLevels?: PlayerProgress['petGearLevels'];
    partyBondXp?: number;
    partyBondLevel?: number;
    unlockedTitles?: TitleId[];
    activeTitle?: TitleId | null;
    biologist?: PlayerProgress['biologist'];
    biologistExtracts?: number;
    corDraconis?: number;
    dragonStones?: PlayerProgress['dragonStones'];
    equippedDragonStones?: PlayerProgress['equippedDragonStones'];
    dragonWheelActive?: boolean;
    dragonWheelEnergySec?: number;
    sash?: PlayerProgress['sash'];
    uniqueAccessories?: PlayerProgress['uniqueAccessories'];
    equippedUniqueIds?: string[];
    unlockedAspects?: PlayerProgress['unlockedAspects'];
    chaosKillCounter?: number;
    chaosStoneReady?: boolean;
    monsterStones?: number;
  }
): PlayerProgress {
  const prestige = carryOverPrestige?.prestige ?? 0;
  const starterWeapon = generateItem(heroClass, 1, {
    forcedRarity: 'common',
    forcedSlot: 'weapon',
    prestige,
    exactLevel: 1,
  });

  const starterArmor = generateItem(heroClass, 1, {
    forcedRarity: 'common',
    forcedSlot: 'armor',
    prestige,
    exactLevel: 1,
  });

  const firstSkillId = HERO_CLASSES[heroClass].skills[0].id;

  const initDiff: DifficultyMode = carryOverPrestige?.difficulty ?? 'torment';
  const initCustom = carryOverPrestige?.customDifficulty;
  const initMeta = resolveDifficultyMeta(initDiff, initCustom);
  const applyStart = Boolean(carryOverPrestige?.applyCustomStart && initDiff === 'custom' && initCustom);
  const startLevel = applyStart ? Math.max(1, Math.round(initCustom?.startingLevel ?? 1)) : 1;
  const startFloor = applyStart ? Math.max(1, Math.min(100, Math.round(initCustom?.startingFloor ?? 1))) : 1;
  const startGold = applyStart ? Math.max(0, Math.round(initCustom?.startingGold ?? 50)) : prestige > 0 ? 150 * prestige : 50;
  const startStatPts = applyStart ? Math.max(0, Math.round(initCustom?.startingStatPoints ?? 0)) : prestige * 5;
  const startSkillPts = applyStart ? Math.max(0, Math.round(initCustom?.startingSkillPoints ?? 1)) : 1;

  return {
    heroClass,
    level: startLevel,
    exp: 0,
    expToNext: expNeededForLevel(startLevel),
    gold: startGold,
    statPoints: startStatPts,
    skillPoints: startSkillPts,
    allocatedStats: { str: 0, int: 0, agi: 0, vit: 0 },
    training: {
      bonusDamagePct: 0,
      critChance: 0,
      critDamage: 0,
      attackSpeedPct: 0,
      skillDamagePct: 0,
      lifestealPct: 0,
      maxHpFlat: 0,
      armorFlat: 0,
    },
    skillRanks: { [firstSkillId]: 1 },
    skillMastery: {},
    equipment: {
      weapon: starterWeapon,
      helmet: null,
      armor: starterArmor,
      boots: null,
      ring1: null,
      ring2: null,
      necklace: null,
    },
    inventory: [],
    stones: carryOverPrestige?.stones ?? [],
    chests: [],
    materials: carryOverPrestige?.materials ?? {
      ironOre: 5,
      arcaneDust: 2,
      shadowLeather: 3,
      enchantPowder: 4,
      ancientFragment: 0,
    },
    currentFloor: startFloor,
    highestFloor: startFloor,
    floorKillCount: 0,
    floorTargetKills: initMeta.killsPerFloor,
    autoAdvance: true,
    autoSkill: true,
    pauseAfterBoss: true,
    prestige,
    badges: carryOverPrestige?.badges ?? [],
    charPrestige: carryOverPrestige?.charPrestige ?? 0,
    charBadges: carryOverPrestige?.charBadges ?? [],
    totalKills: 0,
    totalBossKills: 0,
    soundEnabled: carryOverPrestige?.soundEnabled ?? true,
    autoLootMode: carryOverPrestige?.autoLootMode ?? 'off',
    autoLootMaxRarity: carryOverPrestige?.autoLootMaxRarity ?? 'common',
    claimedAchievements: carryOverPrestige?.claimedAchievements ?? [],
    potionLevel: carryOverPrestige?.potionLevel ?? 1,
    autoPotion: carryOverPrestige?.autoPotion ?? true,
    party: carryOverPrestige?.party ?? [],
    playerName: carryOverPrestige?.playerName ?? 'Maceracı',
    difficulty: initDiff,
    customDifficulty: initCustom,
    astralEssence: carryOverPrestige?.astralEssence ?? 0,
    astralLevels: carryOverPrestige?.astralLevels ?? {
      damage: 0,
      hp: 0,
      critDmg: 0,
      fortune: 0,
    },
    talismans: carryOverPrestige?.talismans ?? {},
    sebnemler: carryOverPrestige?.sebnemler ?? {},
    combatSpeed: carryOverPrestige?.combatSpeed ?? 1,
    activePetId: carryOverPrestige?.activePetId ?? null,
    pets: carryOverPrestige?.pets ?? {},
    dungeonTickets: carryOverPrestige?.dungeonTickets ?? 3,
    lastTicketRegenAt: Date.now(),
    bountyQuests: carryOverPrestige?.bountyQuests ?? createInitialBounties(1, prestige),
    loadouts: {},
    records: carryOverPrestige?.records ?? {
      maxCritHit: 0,
      totalElitesKilled: 0,
      totalGoblinsKilled: 0,
      fastestPrestige1Sec: null,
      highestDps: 0,
    },
    runStartedAt: Date.now(),
    lastSavedAt: Date.now(),
    bestiary: carryOverPrestige?.bestiary ?? {},
    relics: carryOverPrestige?.relics ?? [],
    starPoints: carryOverPrestige?.starPoints ?? 0,
    constellation: carryOverPrestige?.constellation ?? {},
    subclass: carryOverPrestige?.subclass ?? null,
    activeCurses: carryOverPrestige?.activeCurses ?? [],
    grantedStarMilestones: carryOverPrestige?.grantedStarMilestones ?? [],
    towerFloor: carryOverPrestige?.towerFloor ?? 1,
    highestTowerFloor: carryOverPrestige?.highestTowerFloor ?? 0,
    slotMastery: carryOverPrestige?.slotMastery ?? {},
    pendingDoors: [],
    activeTactics: carryOverPrestige?.activeTactics ?? [],
    petGearLevels: carryOverPrestige?.petGearLevels ?? {},
    partyBondXp: carryOverPrestige?.partyBondXp ?? 0,
    partyBondLevel: carryOverPrestige?.partyBondLevel ?? 1,
    unlockedTitles: carryOverPrestige?.unlockedTitles ?? [],
    activeTitle: carryOverPrestige?.activeTitle ?? null,
    biologist: carryOverPrestige?.biologist ?? createDefaultBiologistState(),
    biologistExtracts: carryOverPrestige?.biologistExtracts ?? 0,
    corDraconis: carryOverPrestige?.corDraconis ?? 0,
    dragonStones: carryOverPrestige?.dragonStones ?? [],
    equippedDragonStones: carryOverPrestige?.equippedDragonStones ?? {},
    dragonWheelActive: carryOverPrestige?.dragonWheelActive ?? false,
    dragonWheelEnergySec: carryOverPrestige?.dragonWheelEnergySec ?? DRAGON_WHEEL_MAX_ENERGY_SEC,
    sash: carryOverPrestige?.sash ?? createDefaultSash(),
    uniqueAccessories: carryOverPrestige?.uniqueAccessories ?? [],
    equippedUniqueIds: carryOverPrestige?.equippedUniqueIds ?? [],
    unlockedAspects: carryOverPrestige?.unlockedAspects ?? {},
    chaosKillCounter: carryOverPrestige?.chaosKillCounter ?? 0,
    chaosStoneReady: carryOverPrestige?.chaosStoneReady ?? false,
    monsterStones: carryOverPrestige?.monsterStones ?? 0,
  };
}

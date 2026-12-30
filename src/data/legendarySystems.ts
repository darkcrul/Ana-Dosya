import { DRAGON_ELEMENTS } from './crossoverSystems';
import { HeroClass, PlayerProgress } from '../types/game';

export type LegendaryTab = 'stone' | 'atlas' | 'relic_pet' | 'legion' | 'journal';
export type PetRoleId = 'tank' | 'dps' | 'healer';
export type AbilityStoneStatKey = 'atkPct' | 'bossDmgPct' | 'critDmg' | 'hpPct' | 'armorPct';

export interface AbilityStoneRow {
  label: string;
  statKey: AbilityStoneStatKey | 'curse';
  perPip: number;
  slots: (boolean | null)[]; // length 10: null=unfaceted, true=success, false=fail
}

export interface AbilityStoneState {
  name: string;
  row1: AbilityStoneRow;
  row2: AbilityStoneRow;
  curse: AbilityStoneRow;
  probPct: number; // 75 -> 25
  completed: boolean;
}

export interface LegendarySystemsState {
  // Lost Ark Ability Stone
  activeStone: AbilityStoneState | null;
  equippedStone: AbilityStoneState | null;
  bestStoneScore: number; // row1 + row2 successes
  stonesFaceted: number;
  // PoE Dungeon Atlas Tree
  atlasNodes: Record<string, number>;
  // FFXIV Relic Weapon Evolution
  relicStage: number; // 0..5
  relicKills: number;
  relicBossKills: number;
  relicActiveGlow: boolean;
  // FFXIV / L2 Pet Role & Evolution
  petRole: PetRoleId;
  petEvoTier: number; // 0=Yavru, 1=Usta, 2=Kadim
  // MapleStory Legion / Link Synergy
  claimedLinks: string[];
  // BDO Adventure Journal
  claimedJournalIds: string[];
  // BDO Failstack for guaranteed MW Crit
  mwFailstack: number;
  // Misc progress tracking
  stancesTried: string[];
}

export const ABILITY_STONE_FACET_GOLD = 250_000;
export const ABILITY_STONE_FACET_POWDER = 15;
export const ABILITY_STONE_NEW_GOLD = 1_500_000;
export const ABILITY_STONE_NEW_POWDER = 80;
export const MW_FAILSTACK_THRESHOLD = 5;

export const DEFAULT_LEGENDARY_STATE: LegendarySystemsState = {
  activeStone: null,
  equippedStone: null,
  bestStoneScore: 0,
  stonesFaceted: 0,
  atlasNodes: {},
  relicStage: 0,
  relicKills: 0,
  relicBossKills: 0,
  relicActiveGlow: true,
  petRole: 'dps',
  petEvoTier: 0,
  claimedLinks: [],
  claimedJournalIds: [],
  mwFailstack: 0,
  stancesTried: ['balanced'],
};

export function ensureLegendaryState(player: PlayerProgress): LegendarySystemsState {
  const raw = player.legendary;
  if (!raw) return { ...DEFAULT_LEGENDARY_STATE };
  return {
    activeStone: raw.activeStone ?? null,
    equippedStone: raw.equippedStone ?? null,
    bestStoneScore: raw.bestStoneScore ?? 0,
    stonesFaceted: raw.stonesFaceted ?? 0,
    atlasNodes: { ...(raw.atlasNodes ?? {}) },
    relicStage: Math.max(0, Math.min(5, raw.relicStage ?? 0)),
    relicKills: raw.relicKills ?? 0,
    relicBossKills: raw.relicBossKills ?? 0,
    relicActiveGlow: raw.relicActiveGlow ?? true,
    petRole: raw.petRole ?? 'dps',
    petEvoTier: Math.max(0, Math.min(2, raw.petEvoTier ?? 0)),
    claimedLinks: Array.isArray(raw.claimedLinks) ? raw.claimedLinks : [],
    claimedJournalIds: Array.isArray(raw.claimedJournalIds) ? raw.claimedJournalIds : [],
    mwFailstack: Math.max(0, raw.mwFailstack ?? 0),
    stancesTried: Array.isArray(raw.stancesTried) ? raw.stancesTried : ['balanced'],
  };
}

// ============================================================
// 1. LOST ARK — ABILITY STONE (Yetenek Taşı Oyma)
// ============================================================
const POSITIVE_ROW_POOL: Array<{ label: string; statKey: AbilityStoneStatKey; perPip: number }> = [
  { label: 'Keskin Güç (%Saldırı)', statKey: 'atkPct', perPip: 3 },
  { label: 'Boss Avcısı (%Boss Hasarı)', statKey: 'bossDmgPct', perPip: 9 },
  { label: 'Ölümcül Darbe (%Krit Hasarı)', statKey: 'critDmg', perPip: 14 },
  { label: 'Titan Kalbi (%Maks. Can)', statKey: 'hpPct', perPip: 4 },
  { label: 'Demir Siper (%Zırh)', statKey: 'armorPct', perPip: 5 },
];

const CURSE_ROW_POOL: string[] = [
  'Zırh Çatlağı (-%1.5 Zırh)',
  'Yorgunluk (-%1 Saldırı)',
  'Kırılganlık (-%1.5 Can)',
];

const STONE_NAMES = [
  'Kadim Çekiç Taşı',
  'Gölge Oyması',
  'Ejderha Çekirdek Taşı',
  'Kozmik Ruh Taşı',
  'Kader Prizması',
];

export function createNewAbilityStone(): AbilityStoneState {
  const pool = [...POSITIVE_ROW_POOL].sort(() => Math.random() - 0.5);
  const p1 = pool[0];
  const p2 = pool[1];
  const curseLabel = CURSE_ROW_POOL[Math.floor(Math.random() * CURSE_ROW_POOL.length)];
  const name = STONE_NAMES[Math.floor(Math.random() * STONE_NAMES.length)];
  return {
    name,
    row1: { ...p1, slots: Array(10).fill(null) },
    row2: { ...p2, slots: Array(10).fill(null) },
    curse: { label: curseLabel, statKey: 'curse', perPip: 1.5, slots: Array(10).fill(null) },
    probPct: 75,
    completed: false,
  };
}

export function countStoneSuccess(row: AbilityStoneRow): number {
  return row.slots.reduce((acc, s) => acc + (s === true ? 1 : 0), 0);
}

export function facetAbilityStone(
  stone: AbilityStoneState,
  target: 'row1' | 'row2' | 'curse'
): { next: AbilityStoneState; success: boolean } | null {
  const row = stone[target];
  const nextIdx = row.slots.findIndex((s) => s === null);
  if (nextIdx === -1) return null;

  const success = Math.random() * 100 < stone.probPct;
  const nextSlots = [...row.slots];
  nextSlots[nextIdx] = success;

  const nextProb = success
    ? Math.max(25, stone.probPct - 10)
    : Math.min(75, stone.probPct + 10);

  const next: AbilityStoneState = {
    ...stone,
    [target]: { ...row, slots: nextSlots },
    probPct: nextProb,
  };
  next.completed =
    next.row1.slots.every((s) => s !== null) &&
    next.row2.slots.every((s) => s !== null) &&
    next.curse.slots.every((s) => s !== null);

  return { next, success };
}

export function getAbilityStoneBonuses(stone: AbilityStoneState | null) {
  const out = { atkPct: 0, bossDmgPct: 0, critDmg: 0, hpPct: 0, armorPct: 0 };
  if (!stone) return out;
  for (const row of [stone.row1, stone.row2]) {
    const cnt = countStoneSuccess(row);
    // Milestone resonance bonus at 7+ and 9+ successes!
    const mult = cnt >= 9 ? 1.6 : cnt >= 7 ? 1.3 : 1;
    if (row.statKey !== 'curse') {
      out[row.statKey] += Math.round(cnt * row.perPip * mult);
    }
  }
  const curseCnt = countStoneSuccess(stone.curse);
  if (curseCnt >= 5) {
    // Only triggers penalty if player hits 5+ curse pips (classic Lost Ark rule!)
    const pen = (curseCnt - 4) * 2;
    out.armorPct -= pen;
    out.atkPct -= Math.floor(pen * 0.5);
  }
  return out;
}

// ============================================================
// 2. PATH OF EXILE — ZİNDAN ATLAS AĞACI
// ============================================================
export interface AtlasNodeDef {
  id: string;
  name: string;
  desc: string;
  color: string;
  maxRank: number;
  baseAstral: number;
  baseSoul: number;
  effectPerRank: string;
}

export const ATLAS_NODES: AtlasNodeDef[] = [
  {
    id: 'cor_rain',
    name: 'Cor Draconis Yağmuru',
    desc: 'Boss ve Elitlerden düşen Cor Draconis şansını ve adedini büyütür.',
    color: '#38bdf8',
    maxRank: 5,
    baseAstral: 40,
    baseSoul: 120,
    effectPerRank: '+%15 Cor şansı / +1 bonus olasılığı',
  },
  {
    id: 'boss_double',
    name: 'İkiz Boss Hazinesi',
    desc: 'Boss öldürdüğünde ekstra ganimet ve Cor Draconis düşürme şansı verir.',
    color: '#f59e0b',
    maxRank: 5,
    baseAstral: 60,
    baseSoul: 160,
    effectPerRank: '+%12 çift ganimet şansı',
  },
  {
    id: 'unique_hunter',
    name: 'Unique Avcısı',
    desc: 'Bosslardan Unique Takı düşme ihtimalini kalıcı olarak artırır.',
    color: '#a855f7',
    maxRank: 5,
    baseAstral: 50,
    baseSoul: 140,
    effectPerRank: '+%8 Unique Takı düşme şansı',
  },
  {
    id: 'gold_deluge',
    name: 'Altın & EXP Fırtınası',
    desc: 'Tüm zindanlarda kazanılan Altın ve EXP çarpanını büyütür.',
    color: '#eab308',
    maxRank: 10,
    baseAstral: 30,
    baseSoul: 100,
    effectPerRank: '+%18 Altın · +%12 EXP',
  },
  {
    id: 'titan_slayer',
    name: 'Titan Katili',
    desc: 'Bosslara karşı kalıcı hasar ve kritik hasar artışı sağlar.',
    color: '#f43f5e',
    maxRank: 10,
    baseAstral: 35,
    baseSoul: 110,
    effectPerRank: '+%20 Boss Hasarı · +%15 Krit Hasarı',
  },
  {
    id: 'monster_surge',
    name: 'Monster Stone Rezonansı',
    desc: 'Boss ve Elitlerden Monster Stone düşme olasılığını artırır.',
    color: '#10b981',
    maxRank: 5,
    baseAstral: 45,
    baseSoul: 130,
    effectPerRank: '+%6 Monster Stone şansı',
  },
];

export function getAtlasUpgradeCost(node: AtlasNodeDef, currentRank: number) {
  const mult = Math.pow(1.45, currentRank);
  return {
    astral: Math.round(node.baseAstral * mult),
    soul: Math.round(node.baseSoul * mult),
  };
}

export function getAtlasTotals(nodes: Record<string, number>) {
  return {
    corBonusPct: (nodes.cor_rain ?? 0) * 0.15,
    bossDoubleChance: (nodes.boss_double ?? 0) * 0.12,
    uniqueBonusChance: (nodes.unique_hunter ?? 0) * 0.08,
    goldPct: (nodes.gold_deluge ?? 0) * 18,
    expPct: (nodes.gold_deluge ?? 0) * 12,
    bossDmgPct: (nodes.titan_slayer ?? 0) * 20,
    critDmg: (nodes.titan_slayer ?? 0) * 15,
    monsterStoneBonus: (nodes.monster_surge ?? 0) * 0.06,
  };
}

// ============================================================
// 3. FFXIV — EVRİMLEŞEN RELIC SİLAH
// ============================================================
export interface RelicStageDef {
  stage: number;
  name: string;
  color: string;
  reqKills: number;
  reqBossKills: number;
  costDust: number;
  costFragments: number;
  atkPct: number;
  bossDmgPct: number;
  critDmg: number;
}

export const RELIC_STAGES: RelicStageDef[] = [
  { stage: 0, name: 'Uyuyan Yadigâr', color: '#94a3b8', reqKills: 0, reqBossKills: 0, costDust: 0, costFragments: 0, atkPct: 0, bossDmgPct: 0, critDmg: 0 },
  { stage: 1, name: 'Uyanmış Kılıç', color: '#38bdf8', reqKills: 100, reqBossKills: 10, costDust: 5000, costFragments: 2500, atkPct: 12, bossDmgPct: 20, critDmg: 25 },
  { stage: 2, name: 'Şafak Relic', color: '#f59e0b', reqKills: 300, reqBossKills: 35, costDust: 20000, costFragments: 10000, atkPct: 28, bossDmgPct: 45, critDmg: 55 },
  { stage: 3, name: 'Ruh Dövmesi', color: '#a855f7', reqKills: 700, reqBossKills: 80, costDust: 60000, costFragments: 30000, atkPct: 48, bossDmgPct: 80, critDmg: 95 },
  { stage: 4, name: 'Kozmik Efsane', color: '#f43f5e', reqKills: 1500, reqBossKills: 160, costDust: 150000, costFragments: 80000, atkPct: 75, bossDmgPct: 130, critDmg: 150 },
  { stage: 5, name: 'Sonsuz Relic', color: '#fde047', reqKills: 3000, reqBossKills: 300, costDust: 400000, costFragments: 200000, atkPct: 120, bossDmgPct: 210, critDmg: 240 },
];

export function getRelicStageDef(stage: number): RelicStageDef {
  return RELIC_STAGES[Math.max(0, Math.min(RELIC_STAGES.length - 1, stage))];
}

// ============================================================
// 4. FFXIV / L2 — PET ROLÜ & GÖRSEL EVRİM
// ============================================================
export interface PetRoleDef {
  id: PetRoleId;
  name: string;
  desc: string;
  color: string;
  atkPct: number;
  hpPct: number;
  armorPct: number;
  lifestealPct: number;
}

export const PET_ROLE_DEFS: Record<PetRoleId, PetRoleDef> = {
  dps: {
    id: 'dps',
    name: 'Saldırgan (Hasar)',
    desc: 'Saldırı gücünü artırır ve pet her 4 sn ekstra güçlü darbe vurur.',
    color: '#ef4444',
    atkPct: 12,
    hpPct: 0,
    armorPct: 0,
    lifestealPct: 0,
  },
  tank: {
    id: 'tank',
    name: 'Koruyucu (Tank)',
    desc: 'Zırh ve canı artırır; pet saldırıda kahramana koruyucu kalkan verir.',
    color: '#38bdf8',
    atkPct: 0,
    hpPct: 16,
    armorPct: 22,
    lifestealPct: 0,
  },
  healer: {
    id: 'healer',
    name: 'Şifacı (Destek)',
    desc: 'Can çalma ekler; pet her 4 sn kahramanın canını yeniler.',
    color: '#10b981',
    atkPct: 0,
    hpPct: 10,
    armorPct: 6,
    lifestealPct: 4,
  },
};

export interface PetEvoDef {
  tier: number;
  name: string;
  scaleMult: number;
  bonusMult: number; // multiplies role bonuses
  costSoul: number;
  costFragments: number;
}

export const PET_EVO_DEFS: PetEvoDef[] = [
  { tier: 0, name: 'Yavru', scaleMult: 1, bonusMult: 1, costSoul: 0, costFragments: 0 },
  { tier: 1, name: 'Usta', scaleMult: 1.24, bonusMult: 1.85, costSoul: 400, costFragments: 15000 },
  { tier: 2, name: 'Kadim', scaleMult: 1.5, bonusMult: 3.1, costSoul: 1200, costFragments: 60000 },
];

// ============================================================
// 5. MAPLESTORY — LEGION / LINK SİNERJİSİ
// ============================================================
export interface LegionLinkDef {
  id: string;
  heroClass: HeroClass;
  name: string;
  desc: string;
  color: string;
  reqPartyLevel: number; // 0 = auto unlocked if main is this class or party has this class
  bonus: {
    atkPct?: number;
    bossDmgPct?: number;
    critChance?: number;
    critDmg?: number;
    hpPct?: number;
    armorPct?: number;
    goldPct?: number;
    expPct?: number;
  };
}

export const LEGION_LINK_DEFS: LegionLinkDef[] = [
  { id: 'link_warrior', heroClass: 'warrior', name: 'Savaşçı Bağı', desc: '+%15 Saldırı · +%20 Krit Hasarı', color: '#ef4444', reqPartyLevel: 10, bonus: { atkPct: 15, critDmg: 20 } },
  { id: 'link_mage', heroClass: 'mage', name: 'Büyücü Bağı', desc: '+%25 Boss Hasarı · +%15 EXP', color: '#a855f7', reqPartyLevel: 10, bonus: { bossDmgPct: 25, expPct: 15 } },
  { id: 'link_ninja', heroClass: 'ninja', name: 'Ninja Bağı', desc: '+%5 Kritik Şansı · +%25 Krit Hasarı', color: '#22d3ee', reqPartyLevel: 10, bonus: { critChance: 5, critDmg: 25 } },
  { id: 'link_paladin', heroClass: 'paladin', name: 'Paladin Bağı', desc: '+%22 Maks. Can · +%22 Zırh', color: '#facc15', reqPartyLevel: 10, bonus: { hpPct: 22, armorPct: 22 } },
  { id: 'link_necromancer', heroClass: 'necromancer', name: 'Nekromancer Bağı', desc: '+%30 Boss Hasarı · +%12 Saldırı', color: '#10b981', reqPartyLevel: 10, bonus: { bossDmgPct: 30, atkPct: 12 } },
  { id: 'link_archer', heroClass: 'archer', name: 'Okçu Bağı', desc: '+%25 Altın · +%18 Saldırı', color: '#84cc16', reqPartyLevel: 10, bonus: { goldPct: 25, atkPct: 18 } },
];

export function isLegionLinkEligible(player: PlayerProgress, link: LegionLinkDef): boolean {
  if (player.heroClass === link.heroClass) return true;
  if ((player.omega?.classLegacyPoints?.[link.heroClass] ?? 0) > 0) return true;
  return (player.party ?? []).some((m) => m.heroClass === link.heroClass && m.level >= link.reqPartyLevel);
}

// ============================================================
// 6. BDO — MACERA GÜNLÜĞÜ
// ============================================================
export interface JournalMilestoneDef {
  id: string;
  title: string;
  desc: string;
  rewardLabel: string;
  bonus: {
    atkPct?: number;
    hpPct?: number;
    bossDmgPct?: number;
    critDmg?: number;
    goldPct?: number;
    expPct?: number;
  };
  check: (player: PlayerProgress, leg: LegendarySystemsState) => boolean;
}

export const JOURNAL_MILESTONES: JournalMilestoneDef[] = [
  {
    id: 'j_floor_100',
    title: 'Zirve Fatihi',
    desc: '100. kata ulaş.',
    rewardLabel: '+%15 Saldırı · +%15 Can',
    bonus: { atkPct: 15, hpPct: 15 },
    check: (p) => p.highestFloor >= 100,
  },
  {
    id: 'j_tier_10',
    title: 'Kademe Kaşifi',
    desc: 'Zindan Kademesi K10+ seviyesine çık.',
    rewardLabel: '+%25 Boss Hasarı',
    bonus: { bossDmgPct: 25 },
    check: (p) => (p.dungeonTier ?? 0) >= 10,
  },
  {
    id: 'j_tier_30',
    title: 'Kozmik Fatih',
    desc: 'Zindan Kademesi K30+ seviyesine ulaş.',
    rewardLabel: '+%30 Saldırı · +%40 Boss Hasarı',
    bonus: { atkPct: 30, bossDmgPct: 40 },
    check: (p) => (p.dungeonTier ?? 0) >= 30,
  },
  {
    id: 'j_mitsi_6',
    title: 'Simya Efendisi',
    desc: 'Ejderha Çarkını 6/6 Mitsi yap.',
    rewardLabel: '+%45 Krit Hasarı',
    bonus: { critDmg: 45 },
    check: (p) =>
      DRAGON_ELEMENTS.every((el) => (p.equippedDragonStones?.[el]?.tier ?? -1) >= 5),
  },
  {
    id: 'j_stances_3',
    title: 'Duruş Ustası',
    desc: 'Üç savaş duruşunun hepsini dene.',
    rewardLabel: '+%20 Altın · +%15 EXP',
    bonus: { goldPct: 20, expPct: 15 },
    check: (_, l) => l.stancesTried.length >= 3,
  },
  {
    id: 'j_stone_10',
    title: 'Taş Oymacısı',
    desc: 'Bir Yetenek Taşında toplam 10+ başarı yakala (örn. 5/5).',
    rewardLabel: '+%25 Boss Hasarı · +%20 Krit Hasarı',
    bonus: { bossDmgPct: 25, critDmg: 20 },
    check: (_, l) => l.bestStoneScore >= 10,
  },
  {
    id: 'j_stone_14',
    title: 'Efsane 7/7 Oymacısı',
    desc: 'Bir Yetenek Taşında toplam 14+ başarı yakala (7/7+).',
    rewardLabel: '+%40 Saldırı · +%60 Krit Hasarı',
    bonus: { atkPct: 40, critDmg: 60 },
    check: (_, l) => l.bestStoneScore >= 14,
  },
  {
    id: 'j_relic_1',
    title: 'Yadigâr Uyandırıcı',
    desc: 'Relic Silahı Kademe 1 veya üstüne evrimleştir.',
    rewardLabel: '+%20 Saldırı',
    bonus: { atkPct: 20 },
    check: (_, l) => l.relicStage >= 1,
  },
  {
    id: 'j_pet_evo',
    title: 'Evrim Rehberi',
    desc: 'Petini Usta (Kademe 1+) aşamasına evrimleştir.',
    rewardLabel: '+%25 Can · +%20 Altın',
    bonus: { hpPct: 25, goldPct: 20 },
    check: (_, l) => l.petEvoTier >= 1,
  },
  {
    id: 'j_legion_3',
    title: 'Lejyon Komutanı',
    desc: 'En az 3 Legion / Link Bağı aktif et.',
    rewardLabel: '+%30 Boss Hasarı · +%25 EXP',
    bonus: { bossDmgPct: 30, expPct: 25 },
    check: (_, l) => l.claimedLinks.length >= 3,
  },
];

// ============================================================
// AGGREGATED TOTALS FOR statsEngine.ts
// ============================================================
export interface LegendaryCombatTotals {
  atkPct: number;
  hpPct: number;
  armorPct: number;
  critChance: number;
  critDmg: number;
  bossDmgPct: number;
  lifestealPct: number;
  goldPct: number;
  expPct: number;
  corBonusPct: number;
  bossDoubleChance: number;
  uniqueBonusChance: number;
  monsterStoneBonus: number;
}

export function computeLegendaryTotals(player: PlayerProgress): LegendaryCombatTotals {
  const leg = ensureLegendaryState(player);
  const out: LegendaryCombatTotals = {
    atkPct: 0,
    hpPct: 0,
    armorPct: 0,
    critChance: 0,
    critDmg: 0,
    bossDmgPct: 0,
    lifestealPct: 0,
    goldPct: 0,
    expPct: 0,
    corBonusPct: 0,
    bossDoubleChance: 0,
    uniqueBonusChance: 0,
    monsterStoneBonus: 0,
  };

  // Ability Stone
  const stBonus = getAbilityStoneBonuses(leg.equippedStone);
  out.atkPct += stBonus.atkPct;
  out.bossDmgPct += stBonus.bossDmgPct;
  out.critDmg += stBonus.critDmg;
  out.hpPct += stBonus.hpPct;
  out.armorPct += stBonus.armorPct;

  // Atlas
  const atl = getAtlasTotals(leg.atlasNodes);
  out.goldPct += atl.goldPct;
  out.expPct += atl.expPct;
  out.bossDmgPct += atl.bossDmgPct;
  out.critDmg += atl.critDmg;
  out.corBonusPct = atl.corBonusPct;
  out.bossDoubleChance = atl.bossDoubleChance;
  out.uniqueBonusChance = atl.uniqueBonusChance;
  out.monsterStoneBonus = atl.monsterStoneBonus;

  // Relic Weapon
  const relic = getRelicStageDef(leg.relicStage);
  out.atkPct += relic.atkPct;
  out.bossDmgPct += relic.bossDmgPct;
  out.critDmg += relic.critDmg;

  // Pet Role & Evolution
  const role = PET_ROLE_DEFS[leg.petRole];
  const evo = PET_EVO_DEFS[leg.petEvoTier];
  out.atkPct += Math.round(role.atkPct * evo.bonusMult);
  out.hpPct += Math.round(role.hpPct * evo.bonusMult);
  out.armorPct += Math.round(role.armorPct * evo.bonusMult);
  out.lifestealPct += Number((role.lifestealPct * evo.bonusMult).toFixed(1));

  // Legion / Link Synergies
  for (const link of LEGION_LINK_DEFS) {
    if (leg.claimedLinks.includes(link.id)) {
      out.atkPct += link.bonus.atkPct ?? 0;
      out.bossDmgPct += link.bonus.bossDmgPct ?? 0;
      out.critChance += link.bonus.critChance ?? 0;
      out.critDmg += link.bonus.critDmg ?? 0;
      out.hpPct += link.bonus.hpPct ?? 0;
      out.armorPct += link.bonus.armorPct ?? 0;
      out.goldPct += link.bonus.goldPct ?? 0;
      out.expPct += link.bonus.expPct ?? 0;
    }
  }

  // Adventure Journal
  for (const jm of JOURNAL_MILESTONES) {
    if (leg.claimedJournalIds.includes(jm.id)) {
      out.atkPct += jm.bonus.atkPct ?? 0;
      out.hpPct += jm.bonus.hpPct ?? 0;
      out.bossDmgPct += jm.bonus.bossDmgPct ?? 0;
      out.critDmg += jm.bonus.critDmg ?? 0;
      out.goldPct += jm.bonus.goldPct ?? 0;
      out.expPct += jm.bonus.expPct ?? 0;
    }
  }

  return out;
}

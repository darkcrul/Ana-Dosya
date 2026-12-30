import { PlayerProgress } from '../types/game';

export type BossSlayerNodeId =
  | 'slayer_power'
  | 'slayer_boss_bane'
  | 'slayer_crit'
  | 'slayer_loot'
  | 'slayer_passive'
  | 'slayer_tier_boost';

export interface BossSlayerNodeDef {
  id: BossSlayerNodeId;
  name: string;
  desc: string;
  color: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  perLevelLabel: string;
}

export const BOSS_SLAYER_NODES: BossSlayerNodeDef[] = [
  {
    id: 'slayer_power',
    name: 'Kıyamet Kudreti',
    desc: 'Tüm saldırı ve yetenek hasarını kalıcı olarak artırır (tüm sıfırlamalarda korunur).',
    color: '#fb7185',
    maxLevel: 20,
    baseCost: 1,
    costStep: 1,
    perLevelLabel: '+%80 Hasar',
  },
  {
    id: 'slayer_boss_bane',
    name: 'Taht Yıkıcı',
    desc: 'Boss ve K150 Efsanevi Bosslara verilen hasarı kalıcı yükseltir.',
    color: '#f59e0b',
    maxLevel: 20,
    baseCost: 1,
    costStep: 1,
    perLevelLabel: '+%90 Boss Hsr',
  },
  {
    id: 'slayer_crit',
    name: 'Kızıl Keskinlik',
    desc: 'Kritik hasar çarpanını ve şansını kalıcı olarak büyütür.',
    color: '#facc15',
    maxLevel: 15,
    baseCost: 1,
    costStep: 1,
    perLevelLabel: '+%60 Krit Hsr · +%2 Şans',
  },
  {
    id: 'slayer_loot',
    name: 'Hükümdar Bereketi',
    desc: 'Eşya düşürme ve EXP kazanım oranını kalıcı olarak katlar.',
    color: '#34d399',
    maxLevel: 20,
    baseCost: 1,
    costStep: 1,
    perLevelLabel: '+%100 Drop · +%120 EXP',
  },
  {
    id: 'slayer_passive',
    name: 'Sonsuz Yankı',
    desc: 'Uyanış ve Boss Katili pasif materyal akışını kalıcı güçlendirir.',
    color: '#38bdf8',
    maxLevel: 15,
    baseCost: 2,
    costStep: 1,
    perLevelLabel: '+%50 Pasif Akış',
  },
  {
    id: 'slayer_tier_boost',
    name: 'Kademe Hâkimiyeti',
    desc: 'Düşen eşyaların Kademe (K) seviyesine kalıcı ekstra kademe ekler.',
    color: '#e879f9',
    maxLevel: 10,
    baseCost: 2,
    costStep: 2,
    perLevelLabel: '+2 Eşya Kademesi',
  },
];

export type BossSlayerShopItemId =
  | 'k60_white_gear'
  | 'k120_crimson_gear'
  | 'cor_pack_150'
  | 'essence_vault'
  | 'material_storm';

export interface BossSlayerShopItemDef {
  id: BossSlayerShopItemId;
  name: string;
  desc: string;
  costPoints: number;
  minRank: number;
  color: string;
}

export const BOSS_SLAYER_SHOP_ITEMS: BossSlayerShopItemDef[] = [
  {
    id: 'k60_white_gear',
    name: 'K60 Saf Beyaz Eşya',
    desc: '10 efsunlu, 8 yuvalı garanti K60 Saf Beyaz efsanevi ekipman düşürür.',
    costPoints: 1,
    minRank: 1,
    color: '#ffffff',
  },
  {
    id: 'cor_pack_150',
    name: 'Kadim Cor Paketi (×150)',
    desc: 'Ejderha Taşı arındırma ve Kozmik yuva için anında +150 Cor Draconis verir.',
    costPoints: 1,
    minRank: 1,
    color: '#38bdf8',
  },
  {
    id: 'essence_vault',
    name: 'Kader & Ruh Özü Sandığı',
    desc: 'Anında +500 Kader Özü, +500 Ruh Özü ve +150 Biyolog Özütü kazandırır.',
    costPoints: 1,
    minRank: 1,
    color: '#c084fc',
  },
  {
    id: 'material_storm',
    name: 'Demirci Fırtına Sandığı',
    desc: 'Her temel demirci materyalinden bolca +2500 ve +500 Kadim Parça verir.',
    costPoints: 1,
    minRank: 1,
    color: '#fbbf24',
  },
  {
    id: 'k120_crimson_gear',
    name: 'K120 Ezeli Eşya',
    desc: '12 efsunlu, 10 yuvalı garanti K120 Ezeli kızıl-gül ekipman düşürür.',
    costPoints: 2,
    minRank: 1,
    color: '#ff4d94',
  },
];

export function getBossSlayerNodeCost(def: BossSlayerNodeDef, currentLevel: number): number {
  return def.baseCost + Math.max(0, currentLevel) * def.costStep;
}

export function getBossSlayerPointsForRank(nextRank: number): number {
  return Math.max(3, 2 + Math.max(1, Math.floor(nextRank)));
}

export function getBossSlayerNodeMap(
  player?: Pick<PlayerProgress, 'bossSlayerNodes'> | null
): Partial<Record<BossSlayerNodeId, number>> {
  return { ...(player?.bossSlayerNodes ?? {}) };
}

export interface BossSlayerTreeBonuses {
  bonusDamagePct: number;
  bossDamagePct: number;
  critDamage: number;
  critChance: number;
  itemDropPct: number;
  expBonusPct: number;
  passiveBonusMult: number;
  bonusItemTier: number;
}

export function computeBossSlayerTreeBonuses(
  player?: Pick<PlayerProgress, 'bossSlayerNodes'> | null
): BossSlayerTreeBonuses {
  const n = player?.bossSlayerNodes ?? {};
  const powerLv = Math.max(0, n.slayer_power ?? 0);
  const bossLv = Math.max(0, n.slayer_boss_bane ?? 0);
  const critLv = Math.max(0, n.slayer_crit ?? 0);
  const lootLv = Math.max(0, n.slayer_loot ?? 0);
  const passLv = Math.max(0, n.slayer_passive ?? 0);
  const tierLv = Math.max(0, n.slayer_tier_boost ?? 0);
  return {
    bonusDamagePct: powerLv * 80,
    bossDamagePct: bossLv * 90,
    critDamage: critLv * 60,
    critChance: critLv * 2,
    itemDropPct: lootLv * 100,
    expBonusPct: lootLv * 120,
    passiveBonusMult: 1 + passLv * 0.5,
    bonusItemTier: tierLv * 2,
  };
}

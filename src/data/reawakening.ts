import { PlayerProgress } from '../types/game';

export type ReawakeningNodeId =
  | 'world_loot'
  | 'rarity_shift'
  | 'innate_power'
  | 'passive_forge'
  | 'boss_metin_boon'
  | 'prestige_echo';

export interface ReawakeningState {
  level: number;
  shards: number;
  nodes: Partial<Record<ReawakeningNodeId, number>>;
}

export interface ReawakeningNodeDef {
  id: ReawakeningNodeId;
  name: string;
  desc: string;
  color: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  perLevelText: string;
}

export const REAWAKENING_NODES: ReawakeningNodeDef[] = [
  {
    id: 'world_loot',
    name: 'Malzeme Yağmuru',
    desc: 'Tüm düşen materyalleri ve Metin Arenası kazançlarını kalıcı artırır (her uyanışta katlanır).',
    color: '#fbbf24',
    maxLevel: 25,
    baseCost: 1,
    costStep: 1,
    perLevelText: '+%70 Materyal',
  },
  {
    id: 'rarity_shift',
    name: 'Nadirlik Evrimi',
    desc: 'Düşen eşyaların Efsanevi / Mitsi olma şansını kalıcı yükseltir (her uyanışta katlanır).',
    color: '#e879f9',
    maxLevel: 20,
    baseCost: 1,
    costStep: 1,
    perLevelText: '+%30 Nadirlik',
  },
  {
    id: 'innate_power',
    name: 'Doğuştan Efsane',
    desc: 'Düşen tüm yeni eşyalara kalıcı ekstra taban güç ve kalite kazandırır (her uyanışta katlanır).',
    color: '#38bdf8',
    maxLevel: 25,
    baseCost: 1,
    costStep: 1,
    perLevelText: '+%24 Eşya Gücü',
  },
  {
    id: 'passive_forge',
    name: 'Pasif Dünya Akışı',
    desc: 'Her dakika otomatik biriken tüm gerekli materyal üretimini hızlandırır (her uyanışta ×2 katlanır).',
    color: '#34d399',
    maxLevel: 30,
    baseCost: 1,
    costStep: 1,
    perLevelText: '+%110 Pasif Üretim',
  },
  {
    id: 'boss_metin_boon',
    name: 'Boss & Metin Bereketi',
    desc: 'Bosslardan ve Metin taşlarından düşen nadir materyal miktarını büyütür (her uyanışta katlanır).',
    color: '#fb7185',
    maxLevel: 20,
    baseCost: 2,
    costStep: 1,
    perLevelText: '+%60 Boss/Metin',
  },
  {
    id: 'prestige_echo',
    name: 'Kadim Yankı',
    desc: 'Pasif Kader Özü, Ruh Özü ve Cor Draconis üretimini ekstra güçlendirir (her uyanışta katlanır).',
    color: '#c084fc',
    maxLevel: 20,
    baseCost: 2,
    costStep: 1,
    perLevelText: '+%50 Öz Akışı',
  },
];

export function ensureReawakeningState(player?: Partial<PlayerProgress> | null): ReawakeningState {
  const r = player?.reawakening;
  if (!r) return { level: 0, shards: 0, nodes: {} };
  return {
    level: Math.max(0, Math.floor(r.level || 0)),
    shards: Math.max(0, Math.floor(r.shards || 0)),
    nodes: { ...(r.nodes ?? {}) },
  };
}

export function getReawakeningNodeCost(def: ReawakeningNodeDef, currentLevel: number): number {
  return def.baseCost + currentLevel * def.costStep;
}

export function canReawakenWorld(player: Pick<PlayerProgress, 'prestige' | 'charPrestige'>): boolean {
  return (player.prestige ?? 0) >= 1 && (player.charPrestige ?? 0) >= 1;
}

export function getReawakeningShardGain(player: Pick<PlayerProgress, 'prestige' | 'charPrestige'>): number {
  const zp = Math.max(0, player.prestige ?? 0);
  const kp = Math.max(0, player.charPrestige ?? 0);
  if (zp < 1 || kp < 1) return 0;
  return Math.max(2, Math.floor(1 + (zp + kp) * 0.85));
}

export interface ReawakeningBonuses {
  level: number;
  bossSlayerLevel: number;
  matDropMult: number; // compounds x1.9^lv, boosted 10x+ per Boss Katili
  dropBonusPct: number;
  rarityShiftPct: number;
  itemPowerBonusPct: number;
  bossMetinMult: number; // compounds x1.4^lv, boosted per Boss Katili
  passiveMult: number; // doubles every reawakening, boosted 10x+ per Boss Katili
  essenceEchoMult: number; // compounds x1.4^lv, boosted per Boss Katili
}

export interface BossSlayerCombatBonuses {
  level: number;
  allStatsMult: number; // x3.5^N ATK/Skill/HP/ARM
  bonusDamagePct: number;
  bossDamagePct: number;
  expBonusPct: number;
  attackSpeedPct: number;
  worldMultLabel: string;
}

export function getBossSlayerCombatBonuses(rawLevel = 0): BossSlayerCombatBonuses {
  const bs = Math.max(0, Math.floor(rawLevel || 0));
  if (bs <= 0) {
    return {
      level: 0,
      allStatsMult: 1,
      bonusDamagePct: 0,
      bossDamagePct: 0,
      expBonusPct: 0,
      attackSpeedPct: 0,
      worldMultLabel: '×1',
    };
  }
  const worldMult = Math.pow(10, bs);
  return {
    level: bs,
    allStatsMult: Math.pow(3.5, bs),
    bonusDamagePct: bs * 150,
    bossDamagePct: bs * 120,
    expBonusPct: bs * 200,
    attackSpeedPct: Math.min(200, bs * 35),
    worldMultLabel: worldMult >= 1000 ? `×${worldMult.toExponential(0)}` : `×${worldMult}`,
  };
}

export function computeReawakeningBonuses(
  rw?: ReawakeningState | null,
  bossSlayerLevel = 0
): ReawakeningBonuses {
  const lv = Math.max(0, Math.floor(rw?.level ?? 0));
  const bs = Math.max(0, Math.floor(bossSlayerLevel || 0));
  const nodes = rw?.nodes ?? {};
  const lootLv = nodes.world_loot ?? 0;
  const rarLv = nodes.rarity_shift ?? 0;
  const powLv = nodes.innate_power ?? 0;
  const passLv = nodes.passive_forge ?? 0;
  const bossLv = nodes.boss_metin_boon ?? 0;
  const echoLv = nodes.prestige_echo ?? 0;

  // 2x previous base values at ★1 and compounding exponentially on every reawakening
  const matCompound = lv > 0 ? Math.pow(1.9, lv) : 1;
  const dropCompound = lv > 0 ? Math.round((36 * (Math.pow(1.8, lv) - 1)) / 0.8) : 0;
  const rarCompound = lv > 0 ? Math.round((24 * (Math.pow(1.75, lv) - 1)) / 0.75) : 0;
  const powCompound = lv > 0 ? Math.round((36 * (Math.pow(1.8, lv) - 1)) / 0.8) : 0;
  const nodeScale = lv > 0 ? Math.pow(1.75, lv - 1) : 1;
  const bossCompound = lv > 0 ? Math.pow(1.4, lv) : 1;
  const passiveCompound = lv > 0 ? Math.pow(2, lv - 1) : 1;
  const echoCompound = lv > 0 ? Math.pow(1.4, lv) : 1;

  // Boss Katili (K150 Full Reset): 10x Reawakening base world bonuses, compounding every rank!
  const bsTenX = bs > 0 ? 10 * Math.pow(3, bs - 1) : 1;
  const bsFlatMult = bs > 0 ? Math.pow(2.5, bs - 1) : 1;
  const bsBossBoost = bs > 0 ? 5 * Math.pow(1.8, bs - 1) : 1;
  const bsEchoBoost = bs > 0 ? 5 * Math.pow(1.6, bs - 1) : 1;

  return {
    level: lv,
    bossSlayerLevel: bs,
    matDropMult: matCompound * (1 + lootLv * 0.7) * bsTenX,
    dropBonusPct: Math.round((dropCompound + lootLv * 24 * nodeScale) * (bs > 0 ? 1 + bs : 1) + 360 * bs * bsFlatMult),
    rarityShiftPct: Math.round((rarCompound + rarLv * 30 * nodeScale) * (bs > 0 ? 1 + bs : 1) + 240 * bs * bsFlatMult),
    itemPowerBonusPct: Math.round((powCompound + powLv * 24 * nodeScale) * (bs > 0 ? 1 + bs : 1) + 360 * bs * bsFlatMult),
    bossMetinMult: bossCompound * (1 + bossLv * 0.6) * bsBossBoost,
    passiveMult: passiveCompound * (1 + passLv * 1.1) * bsTenX,
    essenceEchoMult: echoCompound * (1 + echoLv * 0.5) * bsEchoBoost,
  };
}

export interface ReawakeningPassiveYield {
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

/** Passive world material income per MINUTE (credited every 10s tick at /6). Doubles every reawakening & x10+ per Boss Katili! */
export function getReawakeningPassivePerMin(
  rw?: ReawakeningState | null,
  bossSlayerLevel = 0
): ReawakeningPassiveYield {
  const b = computeReawakeningBonuses(rw, bossSlayerLevel);
  if (b.level <= 0 && b.bossSlayerLevel <= 0) {
    return {
      gold: 0,
      ironOre: 0,
      shadowLeather: 0,
      arcaneDust: 0,
      enchantPowder: 0,
      ancientFragment: 0,
      corDraconis: 0,
      bioExtract: 0,
      monsterStones: 0,
      astralEssence: 0,
      soulEssence: 0,
    };
  }
  const m = b.passiveMult;
  const e = b.essenceEchoMult;
  const goldScale = Math.pow(1.5, Math.max(0, b.level - 1) + b.bossSlayerLevel * 2);
  return {
    gold: Math.round(12000 * m * goldScale),
    ironOre: Math.round(36 * m),
    shadowLeather: Math.round(28 * m),
    arcaneDust: Math.round(24 * m),
    enchantPowder: Math.round(32 * m),
    ancientFragment: Math.round(12 * m),
    corDraconis: Math.round(8 * m * e),
    bioExtract: Math.round(6 * m),
    monsterStones: Math.max(1, Math.round(3 * m)),
    astralEssence: Math.round(24 * m * e),
    soulEssence: Math.round(30 * m * e),
  };
}

import {
  CombatStatKey,
  ConstellationNodeId,
  CurseId,
  DifficultyMode,
  EquipSlot,
  HeroClass,
  Item,
  ItemSetId,
  PrimaryStatKey,
  Rarity,
  RelicId,
  Stone,
  StoneKind,
  SubclassId,
} from '../types/game';

export const ALL_EQUIP_SLOTS: EquipSlot[] = [
  'weapon',
  'helmet',
  'armor',
  'boots',
  'ring1',
  'ring2',
  'necklace',
];

export const MAX_SOCKETS_LIMIT = 6;
export const MAX_STONE_BLESS = 10;
export const MAX_RUNE_LEVEL = 10;
export const MAX_COMPANION_RANK = 10;
export const SUBCLASS_UNLOCK_LEVEL = 50;
export const SUBCLASS_SWITCH_GOLD = 150_000;

export const ITEM_SET_ORDER: ItemSetId[] = ['shadow', 'dragon', 'star', 'ironwall'];

export const ITEM_SET_META: Record<
  ItemSetId,
  {
    name: string;
    color: string;
    twoPieceText: string;
    fourPieceText: string;
    twoPiece: Partial<Record<CombatStatKey | PrimaryStatKey, number>>;
    fourPiece: Partial<Record<CombatStatKey | PrimaryStatKey, number>>;
    fourPieceBossDmgPct?: number;
  }
> = {
  shadow: {
    name: 'Gölge Seti',
    color: '#a78bfa',
    twoPieceText: '+%12 Saldırı Hızı · +%5 Kaçınma',
    fourPieceText: '+%10 Kritik Şansı · +%35 Kritik Hasar',
    twoPiece: { attackSpeedPct: 12, dodgePct: 5 },
    fourPiece: { critChance: 10, critDamage: 35 },
  },
  dragon: {
    name: 'Ejderha Seti',
    color: '#f97316',
    twoPieceText: '+%16 Fazladan Hasar · +%12 Altın',
    fourPieceText: '+%25 Boss Hasarı · +%20 Kritik Hasar',
    twoPiece: { bonusDamagePct: 16, goldBonusPct: 12 },
    fourPiece: { critDamage: 20 },
    fourPieceBossDmgPct: 25,
  },
  star: {
    name: 'Yıldız Seti',
    color: '#38bdf8',
    twoPieceText: '+%18 Yetenek Hasarı · +%15 EXP',
    fourPieceText: '+%20 Eşya Düşürme · +%22 Yetenek Hasarı',
    twoPiece: { skillDamagePct: 18, expBonusPct: 15 },
    fourPiece: { itemDropPct: 20, skillDamagePct: 22 },
  },
  ironwall: {
    name: 'Demir Duvar Seti',
    color: '#94a3b8',
    twoPieceText: '+80 Zırh · +320 Maks. Can',
    fourPieceText: '+%3.5 Can Çalma · +%18 Fazladan Hasar',
    twoPiece: { armorFlat: 80, maxHpFlat: 320 },
    fourPiece: { lifestealPct: 3.5, bonusDamagePct: 18 },
  },
};

export function rollItemSet(rarity: Rarity): ItemSetId | undefined {
  if (rarity === 'common') return undefined;
  const chance =
    rarity === 'mythic' ? 0.85 : rarity === 'legendary' ? 0.68 : rarity === 'epic' ? 0.45 : 0.25;
  if (Math.random() > chance) return undefined;
  return ITEM_SET_ORDER[Math.floor(Math.random() * ITEM_SET_ORDER.length)];
}

// Item Quality & Blacksmith Deep Actions
export function getItemQualityMult(qualityPct = 100): number {
  const q = Math.max(70, Math.min(120, qualityPct));
  return q / 100;
}

export function rollItemQuality(rarity: Rarity): number {
  const min =
    rarity === 'mythic' ? 95 : rarity === 'legendary' ? 88 : rarity === 'epic' ? 82 : 72;
  const max = rarity === 'mythic' ? 120 : rarity === 'legendary' ? 115 : 108;
  return Math.round(min + Math.random() * (max - min));
}

export function getPolishCost(item: Item, diffMult = 1): { gold: number; ironOre: number } {
  const q = item.qualityPct ?? 100;
  const stepsDone = Math.max(0, Math.floor((q - 80) / 5));
  return {
    gold: Math.round((900 + item.itemLevel * 55) * Math.pow(1.28, stepsDone) * diffMult),
    ironOre: 6 + stepsDone * 2,
  };
}

export function getDrillSocketCost(item: Item, diffMult = 1): { gold: number; ancientFragment: number; arcaneDust: number } {
  const cur = item.maxSockets;
  return {
    gold: Math.round((4500 + item.itemLevel * 120) * Math.pow(1.9, Math.max(0, cur - 1)) * diffMult),
    ancientFragment: Math.max(2, cur * 2),
    arcaneDust: 6 + cur * 3,
  };
}

export function getSetSealCost(item: Item, diffMult = 1): { gold: number; enchantPowder: number; ancientFragment: number } {
  return {
    gold: Math.round((2800 + item.itemLevel * 85) * diffMult),
    enchantPowder: 8,
    ancientFragment: 2,
  };
}

export function getTransferCost(source: Item, diffMult = 1): { gold: number; enchantPowder: number; arcaneDust: number } {
  const power = (source.upgradeLevel ?? 0) + (source.evolutionTier ?? 0) * 8;
  return {
    gold: Math.round((1500 + power * 450) * diffMult),
    enchantPowder: Math.max(4, 3 + Math.floor(power / 2)),
    arcaneDust: Math.max(2, 2 + (source.evolutionTier ?? 0) * 2),
  };
}

// Stone Alchemy: Blessing, Rune Evolution, Hybrid K7 Synthesis
export function getStoneBlessMult(blessLevel = 0): number {
  const lv = Math.max(0, Math.min(MAX_STONE_BLESS, blessLevel));
  return 1 + lv * 0.12;
}

export const STONE_BLESS_LABELS: Record<number, string> = {
  0: '',
  1: 'Parlak',
  2: 'Kutsanmış',
  3: 'İlahi',
};

export function getStoneBlessCost(stone: Stone): { gold: number; powder: number; fragment: number } {
  const b = stone.blessLevel ?? 0;
  return {
    gold: Math.round((1200 + stone.tier * 900) * Math.pow(2.1, b)),
    powder: 5 + stone.tier * 2 + b * 5,
    fragment: b >= 1 ? b + 1 : 0,
  };
}

export function getRuneLevelMult(runeLevel = 1): { dmgMult: number; procBonus: number; label: string } {
  const lv = Math.max(1, Math.min(MAX_RUNE_LEVEL, runeLevel));
  if (lv === 3) return { dmgMult: 2.0, procBonus: 0.12, label: 'III' };
  if (lv === 2) return { dmgMult: 1.45, procBonus: 0.06, label: 'II' };
  return { dmgMult: 1.0, procBonus: 0, label: 'I' };
}

export function buildHybridStone(s1: Stone, s2: Stone): Stone {
  const bothHybrid = s1.kind === 'hybrid' && s2.kind === 'hybrid';
  const nextTier = bothHybrid ? Math.max(s1.tier, s2.tier) + 1 : 7;
  const stat1 = s1.stat;
  const mult1 = bothHybrid ? 1.32 : 1.18;
  const mult2 = bothHybrid ? 1.28 : 1.12;
  const base1 = bothHybrid ? Math.max(s1.statValue ?? 0, s2.statValue ?? 0) : (s1.statValue ?? 0);
  const val1 = Number((base1 * mult1).toFixed(1));
  const stat2 = s2.stat !== stat1 ? s2.stat : (s2.secondaryStat ?? s1.secondaryStat);
  const base2 = bothHybrid
    ? Math.max(s1.secondaryValue ?? 0, s2.secondaryValue ?? 0)
    : ((s2.stat !== stat1 ? s2.statValue : s2.secondaryValue) ?? 0);
  const val2 = Number((base2 * mult2).toFixed(1));
  const cleanName = (n: string) =>
    n.replace(/Melez\s*/g, '').replace(/Kadim\s*/g, '').replace(/\s*Taşı/g, '').replace(/\s*K\d+/g, '').trim();
  const labelA = cleanName(s1.name) || 'Öz';
  const labelB = cleanName(s2.name) || 'Güç';
  const title = bothHybrid
    ? `Melez K${nextTier} ${labelA.split('-')[0]}-${labelB.split('-').slice(-1)[0]} Taşı`
    : `Melez ${labelA}-${labelB} Taşı`;
  return {
    id: `hyb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: 'hybrid',
    tier: nextTier,
    rarity: 'mythic',
    name: title,
    stat: stat1,
    statValue: val1,
    secondaryStat: (stat2 as CombatStatKey | undefined),
    secondaryValue: val2 > 0 ? val2 : undefined,
    hybridFrom: [s1.kind === 'hybrid' ? (s1.hybridFrom?.[0] ?? 'ruby') : s1.kind, s2.kind === 'hybrid' ? (s2.hybridFrom?.[1] ?? 'diamond') : s2.kind],
    blessLevel: Math.max(s1.blessLevel ?? 0, s2.blessLevel ?? 0),
  };
}

export function canSynthesizeHybrid(s1: Stone, s2: Stone): boolean {
  if (s1.id === s2.id) return false;
  // Melez + Melez Sınırsız Birleştirme (K7+K7 -> K8, K8+K8 -> K9, ...)
  if (s1.kind === 'hybrid' && s2.kind === 'hybrid') {
    return s1.tier >= 7 && s2.tier >= 7;
  }
  const nonHybrid: StoneKind[] = ['ruby', 'sapphire', 'emerald', 'diamond', 'bloodstone', 'wisdom', 'treasure'];
  return (
    s1.tier === 6 &&
    s2.tier === 6 &&
    s1.kind !== s2.kind &&
    nonHybrid.includes(s1.kind) &&
    nonHybrid.includes(s2.kind)
  );
}

// Monster Bestiary (permanent account bonuses as kills hit milestones)
export const BESTIARY_NORMAL_MILESTONES = [25, 100, 300];
export const BESTIARY_BOSS_MILESTONES = [5, 20, 50];

export function isBestiaryBossName(name: string): boolean {
  const lower = name.toLocaleLowerCase('tr');
  return (
    lower.includes('malakor') ||
    lower.includes('lord') ||
    lower.includes('kral') ||
    lower.includes('ejder') ||
    lower.includes('boss') ||
    lower.includes('efendi') ||
    lower.includes('hükümdar') ||
    lower.includes('imparator') ||
    lower.includes('dev ') ||
    lower.includes('titân') ||
    lower.includes('titan')
  );
}

export function getBestiaryStars(kills: number, isBoss: boolean): number {
  const ms = isBoss ? BESTIARY_BOSS_MILESTONES : BESTIARY_NORMAL_MILESTONES;
  let stars = 0;
  for (const m of ms) {
    if (kills >= m) stars += 1;
  }
  return stars;
}

export function getBestiaryBonuses(bestiary: Record<string, number> | undefined): {
  totalEntries: number;
  totalStars: number;
  damagePct: number;
  hpPct: number;
  bossDmgPct: number;
  goldPct: number;
  expPct: number;
} {
  const map = bestiary ?? {};
  let totalEntries = 0;
  let totalStars = 0;
  let bossStars = 0;
  for (const [name, kills] of Object.entries(map)) {
    if (kills <= 0) continue;
    totalEntries += 1;
    const isBoss = isBestiaryBossName(name);
    const stars = getBestiaryStars(kills, isBoss);
    totalStars += stars;
    if (isBoss) bossStars += stars;
  }
  return {
    totalEntries,
    totalStars,
    damagePct: Number((totalStars * 1.5).toFixed(1)),
    hpPct: Number((totalStars * 1.5).toFixed(1)),
    bossDmgPct: Number((bossStars * 3.5).toFixed(1)),
    goldPct: Number((totalStars * 2).toFixed(1)),
    expPct: Number((totalStars * 2).toFixed(1)),
  };
}

// Lost Relics Collection Album (permanent passive bonuses on discovery)
export interface RelicDef {
  id: RelicId;
  name: string;
  desc: string;
  source: string;
  color: string;
  bonuses: Partial<Record<CombatStatKey | PrimaryStatKey, number>>;
  bossDmgPct?: number;
}

export const RELIC_ORDER: RelicId[] = [
  'crown',
  'hourglass',
  'malakor_heart',
  'shadow_fang',
  'dragon_scale',
  'astral_lens',
  'goblin_dice',
  'titan_core',
];

export const RELIC_DEFS: Record<RelicId, RelicDef> = {
  crown: {
    id: 'crown',
    name: 'Kırık Kral Tacı',
    desc: 'Kalıcı +%10 Fazladan Hasar & +%10 Altın.',
    source: 'Kat 20+ Bossları',
    color: '#fbbf24',
    bonuses: { bonusDamagePct: 10, goldBonusPct: 10 },
  },
  hourglass: {
    id: 'hourglass',
    name: 'Sonsuz Kum Saati',
    desc: 'Kalıcı +%12 Saldırı Hızı & +%12 EXP.',
    source: 'Kat 10+ Bossları',
    color: '#38bdf8',
    bonuses: { attackSpeedPct: 12, expBonusPct: 12 },
  },
  malakor_heart: {
    id: 'malakor_heart',
    name: 'Malakor’un Kalbi',
    desc: 'Kalıcı +%25 Boss Hasarı & +%4 Can Çalma.',
    source: 'Kat 100 Bossu & Boss Rush',
    color: '#f43f5e',
    bonuses: { lifestealPct: 4 },
    bossDmgPct: 25,
  },
  shadow_fang: {
    id: 'shadow_fang',
    name: 'Gölge Dişi',
    desc: 'Kalıcı +%6 Kritik Şansı & +%25 Kritik Hasar.',
    source: 'Elit Düşmanlar',
    color: '#a78bfa',
    bonuses: { critChance: 6, critDamage: 25 },
  },
  dragon_scale: {
    id: 'dragon_scale',
    name: 'Kadim Ejderha Pulu',
    desc: 'Kalıcı +120 Zırh & +450 Maks. Can.',
    source: 'Kat 50+ Bossları',
    color: '#f97316',
    bonuses: { armorFlat: 120, maxHpFlat: 450 },
  },
  astral_lens: {
    id: 'astral_lens',
    name: 'Astral Mercek',
    desc: 'Kalıcı +%20 Yetenek Hasarı & +%15 Eşya Düşürme.',
    source: 'Taş & Efsun Yarığı',
    color: '#60a5fa',
    bonuses: { skillDamagePct: 20, itemDropPct: 15 },
  },
  goblin_dice: {
    id: 'goblin_dice',
    name: 'Goblin Şans Zarı',
    desc: 'Kalıcı +%30 Altın & +%20 Eşya Düşürme.',
    source: 'Hazine Goblini & Altın Mağarası',
    color: '#facc15',
    bonuses: { goldBonusPct: 30, itemDropPct: 20 },
  },
  titan_core: {
    id: 'titan_core',
    name: 'Titan Çekirdeği',
    desc: 'Kalıcı +25 Güç/Zeka/Çeviklik/Dayanıklılık.',
    source: 'Boss Rush',
    color: '#10b981',
    bonuses: { str: 25, int: 25, agi: 25, vit: 25 },
  },
};

export function tryRollRelicDrop(
  owned: RelicId[],
  context: 'boss' | 'goblin' | 'elite' | 'special',
  floor: number,
  specialMode?: string | null
): RelicId | null {
  const ownedSet = new Set(owned);
  const candidates: Array<{ id: RelicId; chance: number }> = [];
  if (context === 'goblin' || specialMode === 'gold_cave') {
    candidates.push({ id: 'goblin_dice', chance: 0.14 });
  }
  if (context === 'elite') {
    candidates.push({ id: 'shadow_fang', chance: 0.04 });
  }
  if (specialMode === 'stone_rift') {
    candidates.push({ id: 'astral_lens', chance: 0.18 });
  }
  if (specialMode === 'boss_rush') {
    candidates.push({ id: 'titan_core', chance: 0.18 }, { id: 'malakor_heart', chance: 0.14 });
  }
  if (context === 'boss') {
    if (floor >= 10) candidates.push({ id: 'hourglass', chance: 0.1 });
    if (floor >= 20) candidates.push({ id: 'crown', chance: 0.09 });
    if (floor >= 50) candidates.push({ id: 'dragon_scale', chance: 0.08 });
    if (floor >= 100) candidates.push({ id: 'malakor_heart', chance: 0.3 });
  }
  for (const c of candidates) {
    if (!ownedSet.has(c.id) && Math.random() < c.chance) {
      return c.id;
    }
  }
  return null;
}

// Awakening / Constellation Tree (permanent across prestiges)
export interface ConstellationNodeDef {
  id: ConstellationNodeId;
  branch: 'combat' | 'survival' | 'fortune';
  name: string;
  desc: string;
  maxLevel: number;
  color: string;
  perLevelText: string;
}

export const CONSTELLATION_NODES: ConstellationNodeDef[] = [
  { id: 'c_might', branch: 'combat', name: 'Savaş Yıldızı', desc: 'Tüm saldırı ve büyü hasarını artırır.', maxLevel: 5, color: '#f97316', perLevelText: '+%6 Hasar' },
  { id: 'c_crit', branch: 'combat', name: 'Kızıl Kartal', desc: 'Kritik şansı ve kritik hasarı büyütür.', maxLevel: 5, color: '#ef4444', perLevelText: '+%2 Krit / +%12 Krit H.' },
  { id: 'c_boss', branch: 'combat', name: 'Boss Avcısı', desc: 'Bosslara karşı yıkıcı hasar verir.', maxLevel: 5, color: '#f43f5e', perLevelText: '+%10 Boss Hasarı' },
  { id: 's_vital', branch: 'survival', name: 'Yaşam Kökü', desc: 'Maksimum canı ve dayanıklılığı artırır.', maxLevel: 5, color: '#10b981', perLevelText: '+%7 Maks. Can' },
  { id: 's_aegis', branch: 'survival', name: 'Yıldız Kalkanı', desc: 'Zırh ve kaçınma oranını yükseltir.', maxLevel: 5, color: '#38bdf8', perLevelText: '+30 Zırh / +%1.5 Kaçınma' },
  { id: 's_leech', branch: 'survival', name: 'Ruh Akışı', desc: 'Can çalma ve savaşta toparlanmayı güçlendirir.', maxLevel: 5, color: '#22c55e', perLevelText: '+%1 Can Çalma' },
  { id: 'f_exp', branch: 'fortune', name: 'Bilge Takımyıldız', desc: 'EXP kazanımını kalıcı olarak büyütür.', maxLevel: 5, color: '#a855f7', perLevelText: '+%12 EXP' },
  { id: 'f_gold', branch: 'fortune', name: 'Altın Ejder', desc: 'Altın kazancını kalıcı olarak artırır.', maxLevel: 5, color: '#fbbf24', perLevelText: '+%14 Altın' },
  { id: 'f_drop', branch: 'fortune', name: 'Hazine Pusulası', desc: 'Eşya ve taş düşme şansını artırır.', maxLevel: 5, color: '#eab308', perLevelText: '+%10 Düşürme' },
];

export function computeConstellationBonuses(levels: Partial<Record<ConstellationNodeId, number>> | undefined) {
  const lv = (id: ConstellationNodeId) => Math.max(0, Math.min(5, levels?.[id] ?? 0));
  return {
    damagePct: lv('c_might') * 6,
    critChance: lv('c_crit') * 2,
    critDamage: lv('c_crit') * 12,
    bossDmgPct: lv('c_boss') * 10,
    hpPct: lv('s_vital') * 7,
    armorFlat: lv('s_aegis') * 30,
    dodgePct: lv('s_aegis') * 1.5,
    lifestealPct: lv('s_leech') * 1,
    expPct: lv('f_exp') * 12,
    goldPct: lv('f_gold') * 14,
    dropPct: lv('f_drop') * 10,
  };
}

// Class Specialization / Subclasses
export interface SubclassDef {
  id: SubclassId;
  heroClass: HeroClass;
  name: string;
  tagline: string;
  desc: string;
  color: string;
}

export const SUBCLASS_DEFS: Record<SubclassId, SubclassDef> = {
  blademaster: {
    id: 'blademaster',
    heroClass: 'warrior',
    name: 'Kılıç Ustası',
    tagline: 'Yüksek Kritik & Hız',
    desc: '+%12 Saldırı Hızı, +%8 Kritik Şansı ve +%35 Kritik Hasar.',
    color: '#f97316',
  },
  ironwarden: {
    id: 'ironwarden',
    heroClass: 'warrior',
    name: 'Demir Muhafız',
    tagline: 'Kalkan & Hasar Yansıtma',
    desc: '+%25 Maks. Can, +120 Zırh ve gelen saldırıların %25’ini düşmana yansıtır.',
    color: '#60a5fa',
  },
  firelord: {
    id: 'firelord',
    heroClass: 'mage',
    name: 'Ateş Lordu',
    tagline: 'Yakıcı Patlama Hasarı',
    desc: '+%25 Yetenek Hasarı ve her yetenek düşmana ekstra yanma hasarı ekler.',
    color: '#ef4444',
  },
  stormsage: {
    id: 'stormsage',
    heroClass: 'mage',
    name: 'Fırtına Bilgini',
    tagline: 'Dondurma & Zincir Şimşek',
    desc: '+%15 Saldırı Hızı, +%10 Kritik Şansı ve saldırılarda %22 şansla yıldırım çarpar.',
    color: '#38bdf8',
  },
  shadowassassin: {
    id: 'shadowassassin',
    heroClass: 'ninja',
    name: 'Gölge Suikastçısı',
    tagline: 'İnfaz Hasarı',
    desc: '+%40 Kritik Hasar ve canı %35 altındaki düşmanlara +%45 infaz hasarı vurur.',
    color: '#a855f7',
  },
  poisonmaster: {
    id: 'poisonmaster',
    heroClass: 'ninja',
    name: 'Zehir Ustası',
    tagline: 'Kaçınma & Zehir İstifi',
    desc: '+%10 Kaçınma, +%3 Can Çalma ve normal saldırılar zehir istifi ekler.',
    color: '#22c55e',
  },
  crusader: {
    id: 'crusader',
    heroClass: 'paladin',
    name: 'Haçlı',
    tagline: 'Kutsal Yıkım & Boss Avcısı',
    desc: '+%22 Tüm Hasar, +%18 Boss Hasarı ve +%12 Zırh sağlar.',
    color: '#f59e0b',
  },
  saint: {
    id: 'saint',
    heroClass: 'paladin',
    name: 'Aziz',
    tagline: 'Ölümsüz Muhafız & Şifa',
    desc: '+%25 Maks. Can, +%6 Can Çalma ve +%15 Yetenek Gücü verir.',
    color: '#fde047',
  },
  lich: {
    id: 'lich',
    heroClass: 'necromancer',
    name: 'Lich',
    tagline: 'Ölüm Büyüsü & Kritik',
    desc: '+%28 Yetenek Gücü, +%35 Kritik Hasar ve +%12 Kritik Şansı sağlar.',
    color: '#a855f7',
  },
  reaper: {
    id: 'reaper',
    heroClass: 'necromancer',
    name: 'Orakçı',
    tagline: 'Ruh Emme & Dayanıklılık',
    desc: '+%7 Can Çalma, +%18 Maks. Can ve +%15 Tüm Hasar kazandırır.',
    color: '#10b981',
  },
  sniper: {
    id: 'sniper',
    heroClass: 'archer',
    name: 'Keskin Nişancı',
    tagline: 'Kritik & Boss İnfazı',
    desc: '+%45 Kritik Hasar, +%10 Kritik Şansı ve +%22 Boss Hasarı sağlar.',
    color: '#2dd4bf',
  },
  beastmaster: {
    id: 'beastmaster',
    heroClass: 'archer',
    name: 'Vahşi Avcı',
    tagline: 'Fırtına Hızı & Çeviklik',
    desc: '+%22 Saldırı Hızı, +%10 Kaçınma ve +%15 Tüm Hasar verir.',
    color: '#4ade80',
  },
};

export function getSubclassesForHero(heroClass: HeroClass): SubclassDef[] {
  return Object.values(SUBCLASS_DEFS).filter((s) => s.heroClass === heroClass);
}

// Risk-Reward Cursed Dungeon Pacts
export interface CurseDef {
  id: CurseId;
  name: string;
  penaltyText: string;
  rewardText: string;
  color: string;
}

export const CURSE_ORDER: CurseId[] = ['frenzy', 'noPotion', 'armored'];

export const CURSE_DEFS: Record<CurseId, CurseDef> = {
  frenzy: {
    id: 'frenzy',
    name: 'Hız Laneti',
    penaltyText: 'Düşmanlar %40 daha hızlı saldırır',
    rewardText: '+%50 EXP · +%35 Taş Şansı',
    color: '#f97316',
  },
  noPotion: {
    id: 'noPotion',
    name: 'Susuzluk Anlaşması',
    penaltyText: 'Can İksiri kullanılamaz',
    rewardText: '+%75 Altın · +%40 Eşya Düşürme',
    color: '#f43f5e',
  },
  armored: {
    id: 'armored',
    name: 'Taş Deri Laneti',
    penaltyText: 'Düşmanlar +%50 Can & Zırh alır',
    rewardText: '+%100 Malzeme & Kadim Parça',
    color: '#38bdf8',
  },
};

export function computeCurseMods(activeCurses: CurseId[] | undefined) {
  const set = new Set(activeCurses ?? []);
  return {
    frenzy: set.has('frenzy'),
    noPotion: set.has('noPotion'),
    armored: set.has('armored'),
    enemySpeedMult: set.has('frenzy') ? 1.4 : 1,
    enemyHpMult: set.has('armored') ? 1.5 : 1,
    enemyArmorMult: set.has('armored') ? 1.5 : 1,
    expMult: set.has('frenzy') ? 1.5 : 1,
    stoneMult: set.has('frenzy') ? 1.35 : 1,
    goldMult: set.has('noPotion') ? 1.75 : 1,
    dropMult: set.has('noPotion') ? 1.4 : 1,
    matMult: set.has('armored') ? 2.0 : 1,
  };
}

// Companion Ranks & Leadership Aura
export const COMPANION_RANK_META: Record<
  number,
  { label: string; statMult: number; auraDmgPct: number; auraExpPct: number; costGold: number; costPowder: number; color: string }
> = {
  0: { label: 'Acemi', statMult: 1.0, auraDmgPct: 0, auraExpPct: 0, costGold: 0, costPowder: 0, color: '#94a3b8' },
  1: { label: 'Çırak', statMult: 1.18, auraDmgPct: 2, auraExpPct: 3, costGold: 35_000, costPowder: 12, color: '#38bdf8' },
  2: { label: 'Usta', statMult: 1.38, auraDmgPct: 4, auraExpPct: 6, costGold: 140_000, costPowder: 28, color: '#c084fc' },
  3: { label: 'Efsane', statMult: 1.65, auraDmgPct: 7, auraExpPct: 10, costGold: 450_000, costPowder: 60, color: '#f59e0b' },
  4: { label: 'Kahraman', statMult: 1.98, auraDmgPct: 11, auraExpPct: 15, costGold: 1_250_000, costPowder: 110, color: '#fb7185' },
  5: { label: 'Destansı', statMult: 2.38, auraDmgPct: 16, auraExpPct: 21, costGold: 3_500_000, costPowder: 190, color: '#e879f9' },
  6: { label: 'Kadim', statMult: 2.86, auraDmgPct: 22, auraExpPct: 28, costGold: 9_500_000, costPowder: 320, color: '#22d3ee' },
  7: { label: 'İlahi', statMult: 3.45, auraDmgPct: 29, auraExpPct: 36, costGold: 26_000_000, costPowder: 540, color: '#fde047' },
  8: { label: 'Kozmik', statMult: 4.15, auraDmgPct: 37, auraExpPct: 45, costGold: 72_000_000, costPowder: 900, color: '#a78bfa' },
  9: { label: 'Astral', statMult: 5.0, auraDmgPct: 46, auraExpPct: 56, costGold: 190_000_000, costPowder: 1_450, color: '#34d399' },
  10: { label: 'Mutlak', statMult: 6.1, auraDmgPct: 60, auraExpPct: 70, costGold: 500_000_000, costPowder: 2_300, color: '#f43f5e' },
};

export function getDifficultyCostMult(
  diff?: DifficultyMode,
  customCostMult?: number
): number {
  if (diff === 'custom') {
    return typeof customCostMult === 'number' && Number.isFinite(customCostMult) && customCostMult >= 0
      ? customCostMult
      : 1;
  }
  if (diff === 'torment_2') return 1.55;
  if (diff === 'torment_3') return 1.65;
  if (diff === 'torment_4') return 1.75;
  if (diff === 'torment_5') return 1.85;
  if (diff === 'torment_6') return 2.0;
  return 1.45;
}

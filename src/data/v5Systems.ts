import {
  ActiveShadowMerc,
  BlackMarketV5Offer,
  BlackMarketV5State,
  EquipSlot,
  ExtractionRunState,
  HeroClass,
  Item,
  PlayerProgress,
  PrimaryStatKey,
  Rarity,
  TransmogEntry,
} from '../types/game';
import { getCurrentIsoWeekKey } from './v2Systems';

// ============================================================
// 1. HAFTALIK DÜNYA OLAYLARI (ISO Hafta Döngüsü)
// ============================================================
export type WorldEventId = 'blood_moon' | 'gold_rain' | 'stone_festival' | 'dragon_awakening';

export interface WorldEventDef {
  id: WorldEventId;
  name: string;
  badge: string;
  desc: string;
  color: string;
  dropMult: number;
  goldMult: number;
  expMult: number;
  enemyHpMult: number;
  enemyAtkMult: number;
  stoneBonusChance: number;
  corBonusChance: number;
}

export const WORLD_EVENTS: WorldEventDef[] = [
  {
    id: 'blood_moon',
    name: 'Kanlı Ay',
    badge: 'KANLI AY',
    desc: 'Düşmanlar +%20 daha öfkeli, ancak eşya düşürme ve EXP ×2.0!',
    color: '#f43f5e',
    dropMult: 2.0,
    goldMult: 1.25,
    expMult: 1.6,
    enemyHpMult: 1.15,
    enemyAtkMult: 1.2,
    stoneBonusChance: 0.1,
    corBonusChance: 0.08,
  },
  {
    id: 'gold_rain',
    name: 'Altın Yağmuru',
    badge: 'ALTIN YAĞMURU',
    desc: 'Tüm zindanlarda ×2.2 Altın ve +%35 EXP kazancı!',
    color: '#facc15',
    dropMult: 1.15,
    goldMult: 2.2,
    expMult: 1.35,
    enemyHpMult: 1.0,
    enemyAtkMult: 1.0,
    stoneBonusChance: 0.05,
    corBonusChance: 0.05,
  },
  {
    id: 'stone_festival',
    name: 'Taş Şöleni',
    badge: 'TAŞ ŞÖLENİ',
    desc: 'Taş ve malzeme düşme oranı ×2.0 · Bosslardan ekstra Kadim Parça!',
    color: '#38bdf8',
    dropMult: 1.45,
    goldMult: 1.2,
    expMult: 1.2,
    enemyHpMult: 1.05,
    enemyAtkMult: 1.05,
    stoneBonusChance: 0.25,
    corBonusChance: 0.1,
  },
  {
    id: 'dragon_awakening',
    name: 'Ejderha Uyanışı',
    badge: 'EJDERHA',
    desc: 'Cor Draconis ve Boss ödülleri patladı! Ek +%15 hasar bonusu!',
    color: '#f97316',
    dropMult: 1.4,
    goldMult: 1.4,
    expMult: 1.45,
    enemyHpMult: 1.08,
    enemyAtkMult: 1.08,
    stoneBonusChance: 0.1,
    corBonusChance: 0.25,
  },
];

export function getActiveWorldEvent(nowMs = Date.now()): WorldEventDef {
  const weekKey = getCurrentIsoWeekKey();
  const match = weekKey.match(/W(\d+)/);
  const weekNum = match ? parseInt(match[1], 10) : Math.floor(nowMs / (7 * 86_400_000));
  return WORLD_EVENTS[Math.abs(weekNum) % WORLD_EVENTS.length];
}

// ============================================================
// 2. ELEMENT TEPKİMELERİ (Buz/Yıldırım/Ateş/Zehir/Karanlık)
// ============================================================
export type ReactionId = 'superconduct' | 'acid_burst' | 'melt' | 'void_shock' | 'blood_storm';

export interface ElementReactionDef {
  id: ReactionId;
  name: string;
  desc: string;
  color: string;
  bonusDmgMult: number; // fraction of hit damage added
  extraBleed?: number;
  extraFreezeSec?: number;
  shredStaggerPct?: number;
  healPct?: number;
}

export const ELEMENT_REACTIONS: Record<ReactionId, ElementReactionDef> = {
  superconduct: {
    id: 'superconduct',
    name: 'Süperiletken',
    desc: 'Buz + Yıldırım: Ekstra yıldırım hasarı & Boss kalkanı kırılımı',
    color: '#38bdf8',
    bonusDmgMult: 0.65,
    shredStaggerPct: 0.16,
  },
  acid_burst: {
    id: 'acid_burst',
    name: 'Asit Patlaması',
    desc: 'Ateş + Zehir: Zehir yüklerini patlatır ve yanık hasarı vurur',
    color: '#84cc16',
    bonusDmgMult: 0.75,
    extraBleed: 2,
  },
  melt: {
    id: 'melt',
    name: 'Erime',
    desc: 'Ateş + Buz: Devasa erime patlaması & serinletme',
    color: '#fb923c',
    bonusDmgMult: 0.85,
    extraFreezeSec: 1.0,
  },
  void_shock: {
    id: 'void_shock',
    name: 'Hiçlik Şoku',
    desc: 'Karanlık + Yıldırım: Zırh delen karanlık şok',
    color: '#c084fc',
    bonusDmgMult: 0.7,
    shredStaggerPct: 0.12,
  },
  blood_storm: {
    id: 'blood_storm',
    name: 'Kanlı Fırtına',
    desc: 'Kan + Fırtına: Ekstra hasar & %4 can yenileme',
    color: '#f43f5e',
    bonusDmgMult: 0.55,
    healPct: 0.04,
  },
};

export function getActiveElementsFromPlayer(player: PlayerProgress): string[] {
  const els = new Set<string>();
  const t = player.talismans ?? {};
  if ((t.fire ?? 0) > 0) els.add('fire');
  if ((t.ice ?? 0) > 0) els.add('ice');
  if ((t.lightning ?? 0) > 0) els.add('lightning');
  if ((t.dark ?? 0) > 0) els.add('dark');
  if ((t.wind ?? 0) > 0) els.add('wind');
  if ((t.earth ?? 0) > 0) els.add('poison');

  const d = player.equippedDragonStones ?? {};
  if (d.ruby) els.add('fire');
  if (d.jade) els.add('poison');
  if (d.sapphire) els.add('ice');
  if (d.diamond) els.add('lightning');
  if (d.onyx) els.add('dark');
  if (d.garnet) els.add('blood');

  // Class natural element
  if (player.heroClass === 'mage') els.add('fire');
  if (player.heroClass === 'ninja') els.add('poison');
  if (player.heroClass === 'necromancer') els.add('dark');
  if (player.heroClass === 'paladin') els.add('lightning');
  if (player.heroClass === 'archer') els.add('wind');
  if (player.heroClass === 'warrior') els.add('blood');

  return Array.from(els);
}

export function detectPossibleReactions(player: PlayerProgress): ElementReactionDef[] {
  const els = new Set(getActiveElementsFromPlayer(player));
  const out: ElementReactionDef[] = [];
  if (els.has('ice') && els.has('lightning')) out.push(ELEMENT_REACTIONS.superconduct);
  if (els.has('fire') && els.has('poison')) out.push(ELEMENT_REACTIONS.acid_burst);
  if (els.has('fire') && els.has('ice')) out.push(ELEMENT_REACTIONS.melt);
  if (els.has('dark') && els.has('lightning')) out.push(ELEMENT_REACTIONS.void_shock);
  if (els.has('blood') && (els.has('wind') || els.has('lightning'))) out.push(ELEMENT_REACTIONS.blood_storm);
  return out;
}

export function rollElementReaction(
  player: PlayerProgress,
  enemyFrozen: boolean,
  enemyBleed: number,
  isCrit: boolean
): ElementReactionDef | null {
  const possible = detectPossibleReactions(player);
  if (possible.length === 0) return null;
  const chance = isCrit ? 0.36 : 0.16;
  if (Math.random() > chance) return null;
  if (enemyFrozen && possible.includes(ELEMENT_REACTIONS.melt)) return ELEMENT_REACTIONS.melt;
  if (enemyBleed >= 2 && possible.includes(ELEMENT_REACTIONS.acid_burst)) return ELEMENT_REACTIONS.acid_burst;
  return possible[Math.floor(Math.random() * possible.length)];
}

// ============================================================
// 3. BOSS KIRILMA BARI (STAGGER)
// ============================================================
export const STAGGER_DURATION_MS = 5000;
export const STAGGER_DMG_MULT = 2.0;

export function getBossMaxStagger(bossMaxHp: number): number {
  return Math.max(100, Math.round(bossMaxHp * 0.32));
}

// ============================================================
// 4. SINIF ULTIMATE'LERİ
// ============================================================
export interface UltimateDef {
  id: string;
  name: string;
  subtitle: string;
  dmgMult: number; // applied to skillPower / attackPower
  staggerPct: number; // fraction of boss stagger shredded instantly
  healPct: number;
  freezeSec?: number;
  bleedStacks?: number;
  color: string;
}

export const ULTIMATE_DEFS: Record<HeroClass, UltimateDef> = {
  warrior: {
    id: 'ult_warrior',
    name: 'Kıyamet Kesişi',
    subtitle: 'Yeri yaran 5.8× darbe + %40 Kalkan Kırımı',
    dmgMult: 5.8,
    staggerPct: 0.4,
    healPct: 0.15,
    color: '#f59e0b',
  },
  mage: {
    id: 'ult_mage',
    name: 'Astral Süpernova',
    subtitle: '6.4× kozmik patlama + 3 sn dondurma',
    dmgMult: 6.4,
    staggerPct: 0.32,
    healPct: 0.08,
    freezeSec: 3.0,
    color: '#6366f1',
  },
  ninja: {
    id: 'ult_ninja',
    name: 'Gölge Fırtınası',
    subtitle: '6.0× ölümcül infaz + 6 zehir yükü',
    dmgMult: 6.0,
    staggerPct: 0.35,
    healPct: 0.1,
    bleedStacks: 6,
    color: '#f43f5e',
  },
  paladin: {
    id: 'ult_paladin',
    name: 'Kutsal Yargı',
    subtitle: '5.2× ışık sütunu + %30 can yenileme',
    dmgMult: 5.2,
    staggerPct: 0.48,
    healPct: 0.3,
    color: '#facc15',
  },
  necromancer: {
    id: 'ult_necromancer',
    name: 'Ruh Tutulması',
    subtitle: '5.7× ruh emme + 4 zehir + %25 can yenileme',
    dmgMult: 5.7,
    staggerPct: 0.3,
    healPct: 0.25,
    bleedStacks: 4,
    color: '#10b981',
  },
  archer: {
    id: 'ult_archer',
    name: 'Ok Sağanağı',
    subtitle: '6.2× delici ok yağmuru + %38 Kalkan Kırımı',
    dmgMult: 6.2,
    staggerPct: 0.38,
    healPct: 0.08,
    color: '#22c55e',
  },
};

// ============================================================
// 5. ALT-SINIF (MİRAS YETENEĞİ)
// ============================================================
export interface LegacySkillDef {
  heroClass: HeroClass;
  name: string;
  shortDesc: string;
  color: string;
  bonusDamagePct?: number;
  skillDamagePct?: number;
  critChance?: number;
  critDamage?: number;
  attackSpeedPct?: number;
  lifestealPct?: number;
  hpPct?: number;
  armorFlat?: number;
  dodgePct?: number;
  bossDamagePct?: number;
}

export const LEGACY_SKILL_DEFS: Record<HeroClass, LegacySkillDef> = {
  warrior: {
    heroClass: 'warrior',
    name: 'Savaşçı İradesi',
    shortDesc: '+%18 Toplam Hasar · +%10 Maks Can',
    color: '#f59e0b',
    bonusDamagePct: 18,
    hpPct: 10,
  },
  mage: {
    heroClass: 'mage',
    name: 'Büyücü Bilgeliği',
    shortDesc: '+%24 Yetenek Hasarı · +%8 Kritik Şansı',
    color: '#6366f1',
    skillDamagePct: 24,
    critChance: 8,
  },
  ninja: {
    heroClass: 'ninja',
    name: 'Gölge Refleksi',
    shortDesc: '+%18 Saldırı Hızı · +%10 Kaçınma · +%25 Kritik Hasar',
    color: '#f43f5e',
    attackSpeedPct: 18,
    dodgePct: 10,
    critDamage: 25,
  },
  paladin: {
    heroClass: 'paladin',
    name: 'Kutsal Siper',
    shortDesc: '+%16 Maks Can · +180 Zırh · +%16 Boss Hasarı',
    color: '#facc15',
    hpPct: 16,
    armorFlat: 180,
    bossDamagePct: 16,
  },
  necromancer: {
    heroClass: 'necromancer',
    name: 'Karanlık Hasat',
    shortDesc: '+%6 Can Çalma · +%18 Yetenek Hasarı',
    color: '#10b981',
    lifestealPct: 6,
    skillDamagePct: 18,
  },
  archer: {
    heroClass: 'archer',
    name: 'Keskin Nişan',
    shortDesc: '+%10 Kritik Şansı · +%35 Kritik Hasar · +%14 Boss Hasarı',
    color: '#22c55e',
    critChance: 10,
    critDamage: 35,
    bossDamagePct: 14,
  },
};

export function canUnlockLegacySubclass(player: PlayerProgress): boolean {
  return player.level >= 99 || player.prestige >= 1 || (player.charPrestige ?? 0) >= 1;
}

// ============================================================
// 6. GİZEMLİ KARA BORSA TÜCCARI (10 Dakika Döngüsü)
// ============================================================
export const BLACK_MARKET_V5_DURATION_MS = 10 * 60 * 1000;

export function generateBlackMarketV5(player: PlayerProgress, nowMs = Date.now()): BlackMarketV5State {
  const windowId = Math.floor(nowMs / BLACK_MARKET_V5_DURATION_MS);
  const scale = Math.max(1, Math.round(player.highestFloor * 1200 + player.level * 500));

  // Deterministic pseudo-random based on windowId
  const seed = (n: number) => {
    const x = Math.sin((windowId + 1) * 9301 + n * 49297) * 233280;
    return x - Math.floor(x);
  };

  const offers: BlackMarketV5Offer[] = [
    {
      id: `bm5_${windowId}_cor`,
      label: 'Cor Draconis Paketi',
      desc: '4 adet işlenmemiş Ejderha Taşı sandığı',
      kind: 'cor',
      qty: 4,
      costGold: Math.round(scale * 0.9),
      sold: false,
      color: '#f97316',
    },
    {
      id: `bm5_${windowId}_frag`,
      label: 'Kadim Parça Kesesi',
      desc: '18 adet Kadim Parça (Yüksek seviye yükseltme)',
      kind: 'fragment',
      qty: 18,
      costGold: Math.round(scale * 1.1),
      sold: false,
      color: '#38bdf8',
    },
    {
      id: `bm5_${windowId}_ext`,
      label: 'Biyolog Özütü',
      desc: '3 adet garantili Biyolog Özütü',
      kind: 'extract',
      qty: 3,
      costGold: Math.round(scale * 1.35),
      sold: false,
      color: '#10b981',
    },
    {
      id: `bm5_${windowId}_ms`,
      label: 'Gizli Monster Stone',
      desc: '2 adet nadir canavar taşı',
      kind: 'monster_stone',
      qty: 2,
      costGold: Math.round(scale * 1.25),
      sold: false,
      color: '#a855f7',
    },
    {
      id: `bm5_${windowId}_box`,
      label: 'Karanlık Sürpriz Kutusu',
      desc: 'Yüksek şansla Efsanevi/Mitik eşya + Toz + Altın!',
      kind: 'mystery_box',
      qty: 1,
      costGold: Math.round(scale * (1.2 + seed(1) * 0.5)),
      sold: false,
      color: '#facc15',
    },
    {
      id: `bm5_${windowId}_myth`,
      label: 'Kadim Dövme Özü',
      desc: '120 Kadim Öz + 40 Efsun Tozu',
      kind: 'mythic_essence',
      qty: 120,
      costGold: Math.round(scale * 1.5),
      sold: false,
      color: '#e879f9',
    },
  ];

  return {
    windowId,
    expiresAt: (windowId + 1) * BLACK_MARKET_V5_DURATION_MS,
    offers,
  };
}

// ============================================================
// 7. BASKIN / ÇIKIŞ MODU (EXTRACTION)
// ============================================================
export function createExtractionState(prevBest = 0): ExtractionRunState {
  return {
    active: true,
    depth: 1,
    bankedGold: 0,
    bankedPowder: 0,
    bankedFragments: 0,
    bankedCor: 0,
    bankedChests: 0,
    bestDepth: prevBest,
    startedAt: Date.now(),
  };
}

export function getExtractionStepLoot(depth: number, floorRef: number) {
  const mult = Math.pow(1.22, Math.min(25, depth - 1));
  const baseGold = Math.round((8_000 + floorRef * 1_600) * mult);
  const powder = Math.max(3, Math.round((5 + depth * 1.4) * (1 + floorRef * 0.01)));
  const fragments = Math.max(1, Math.round(1 + depth * 0.45));
  const cor = depth >= 3 && depth % 2 === 1 ? 1 : depth >= 8 ? 2 : 0;
  const chests = depth % 3 === 0 ? 1 : 0;
  return { gold: baseGold, powder, fragments, cor, chests };
}

export function getExtractionRiskWinChance(powerScore: number, depth: number): number {
  const required = 1200 * Math.pow(1.32, Math.min(30, depth - 1));
  const ratio = powerScore / Math.max(1, required);
  return Math.max(18, Math.min(96, Math.round(52 * Math.pow(ratio, 0.72))));
}

// ============================================================
// 8. HAZIR STATÜ ŞABLONLARI
// ============================================================
export type StatPresetId = 'full_dps' | 'balanced' | 'tank';

export interface StatPresetDef {
  id: StatPresetId;
  name: string;
  desc: string;
  color: string;
  ratios: Record<PrimaryStatKey, number>;
}

export const STAT_PRESETS: StatPresetDef[] = [
  {
    id: 'full_dps',
    name: 'Tam Hasar',
    desc: 'Ana stat %65 · Çeviklik %25 · Can %10',
    color: '#f43f5e',
    ratios: { str: 0.65, int: 0.65, agi: 0.25, vit: 0.1 },
  },
  {
    id: 'balanced',
    name: 'Dengeli',
    desc: 'Ana stat %45 · Çeviklik %25 · Can %30',
    color: '#38bdf8',
    ratios: { str: 0.45, int: 0.45, agi: 0.25, vit: 0.3 },
  },
  {
    id: 'tank',
    name: 'Tank',
    desc: 'Can %55 · Ana stat %30 · Çeviklik %15',
    color: '#10b981',
    ratios: { str: 0.3, int: 0.3, agi: 0.15, vit: 0.55 },
  },
];

export function computePresetAllocation(
  heroClass: HeroClass,
  points: number,
  presetId: StatPresetId
): Record<PrimaryStatKey, number> {
  const out: Record<PrimaryStatKey, number> = { str: 0, int: 0, agi: 0, vit: 0 };
  if (points <= 0) return out;
  const primary: PrimaryStatKey =
    heroClass === 'mage' || heroClass === 'necromancer'
      ? 'int'
      : heroClass === 'ninja' || heroClass === 'archer'
      ? 'agi'
      : 'str';

  const w: Record<PrimaryStatKey, number> = { str: 0, int: 0, agi: 0, vit: 0 };
  if (presetId === 'full_dps') {
    w[primary] = 0.65;
    w.vit = 0.12;
    const secondary: PrimaryStatKey = primary === 'agi' ? 'str' : 'agi';
    w[secondary] = 0.23;
  } else if (presetId === 'balanced') {
    w[primary] = 0.45;
    w.vit = 0.3;
    const secondary: PrimaryStatKey = primary === 'agi' ? 'str' : 'agi';
    w[secondary] = 0.25;
  } else {
    w.vit = 0.55;
    w[primary] = 0.3;
    const secondary: PrimaryStatKey = primary === 'agi' ? 'str' : 'agi';
    w[secondary] = 0.15;
  }

  let used = 0;
  (['str', 'int', 'agi', 'vit'] as PrimaryStatKey[]).forEach((k) => {
    const val = Math.floor(points * w[k]);
    out[k] = val;
    used += val;
  });
  out[primary] += Math.max(0, points - used);
  return out;
}

// ============================================================
// 9. TRANSMOG YARDIMCILARI
// ============================================================
export const TRANSMOG_RARITY_COLOR: Record<Rarity, string> = {
  common: '#a8a29e',
  rare: '#38bdf8',
  epic: '#c084fc',
  legendary: '#f59e0b',
  mythic: '#e879f9',
};

export function registerTransmogFromItem(
  existing: TransmogEntry[] | undefined,
  item: Item
): TransmogEntry[] {
  const list = Array.isArray(existing) ? existing : [];
  if (list.some((t) => t.slot === item.slot && t.name === item.name)) return list;
  const entry: TransmogEntry = {
    id: `tm_${item.slot}_${item.name.toLowerCase().replace(/[^a-z0-9çğıöşü]+/gi, '_')}`,
    slot: item.slot,
    name: item.name,
    rarity: item.rarity,
    color: TRANSMOG_RARITY_COLOR[item.rarity] ?? '#facc15',
  };
  return [entry, ...list].slice(0, 60);
}

export function getDisplayItemName(item: Item): string {
  return item.transmogName || item.name;
}

export function getShadowMercBonusLabel(merc: ActiveShadowMerc | null | undefined): string | null {
  if (!merc || merc.expiresAt <= Date.now()) return null;
  const minLeft = Math.max(1, Math.ceil((merc.expiresAt - Date.now()) / 60_000));
  return `${merc.displayName} (+%${merc.atkBonusPct} Hasar · ${minLeft} dk)`;
}

export const TRANSMOG_SLOTS: Array<{ slot: EquipSlot; label: string }> = [
  { slot: 'weapon', label: 'Silah' },
  { slot: 'armor', label: 'Zırh' },
  { slot: 'helmet', label: 'Miğfer' },
  { slot: 'boots', label: 'Çizme' },
];

// ============================================================
// 10. SINIRSIZ ZİNDAN KADEMESİ (WORLD TIER — ∞)
// ============================================================
export const MAX_DUNGEON_TIER = 999999;

function safePow(base: number, exp: number, maxVal = 1e30): number {
  const safeExp = Math.max(0, Math.min(exp, 200));
  const v = Math.pow(base, safeExp);
  let scaled = Number.isFinite(v) ? v : maxVal;
  if (exp > 200) {
    // Smooth logarithmic continuation past K200 so rewards/challenge keep climbing without hitting Infinity
    scaled *= 1 + Math.log10(1 + (exp - 200) * 0.5) * 4;
  }
  if (!Number.isFinite(scaled)) return maxVal;
  return Math.min(maxVal, scaled);
}

export interface MilestoneBossMeta {
  tier: number;
  rankTier: 150 | 200 | 300 | 500 | 1000;
  title: string;
  hpMult: number;
  atkMult: number;
  armorMult: number;
  shieldPct: number;
  themeColor: string;
  glowRgba: string;
  mechanicLabel: string;
  specials: [string, string, string, string];
  maxPhases: 3 | 4;
}

export function getMilestoneBossMeta(rawTier?: number): MilestoneBossMeta | null {
  const t = Math.max(0, Math.floor(rawTier ?? 0));
  if (t >= 1000) {
    return {
      tier: t,
      rankTier: 1000,
      title: `Mutlak Yaratan — K${t} [MUTLAK]`,
      hpMult: 5.0,
      atkMult: 2.5,
      armorMult: 1.6,
      shieldPct: 0.45,
      themeColor: '#f43f5e',
      glowRgba: 'rgba(244,63,94,0.58)',
      mechanicLabel: 'Evren Yarılması (4 Faz)',
      specials: ['Yaratılış Darbesi', 'Süpernova Şoku', 'Kızıl Tutulma', 'Mutlak Kıyamet'],
      maxPhases: 4,
    };
  }
  if (t >= 500) {
    return {
      tier: t,
      rankTier: 500,
      title: `Sonsuzluk Lordu — K${t} [SONSUZ]`,
      hpMult: 4.0,
      atkMult: 2.2,
      armorMult: 1.5,
      shieldPct: 0.42,
      themeColor: '#c084fc',
      glowRgba: 'rgba(192,132,252,0.55)',
      mechanicLabel: 'Zaman Çöküşü & Çift Darbe',
      specials: ['Boyut Kesiği', 'Zaman Çöküşü', 'Sonsuz Yankı', 'Sonsuz Yankı'],
      maxPhases: 3,
    };
  }
  if (t >= 300) {
    return {
      tier: t,
      rankTier: 300,
      title: `Tanrısal Hükümdar — K${t} [TANRISAL]`,
      hpMult: 3.4,
      atkMult: 2.0,
      armorMult: 1.4,
      shieldPct: 0.4,
      themeColor: '#facc15',
      glowRgba: 'rgba(250,204,21,0.5)',
      mechanicLabel: 'İlahi Zırh & Zincir Yıldırım',
      specials: ['Altın Mızrak', 'Yıldırım Hükmü', 'İlahi Kıyamet', 'İlahi Kıyamet'],
      maxPhases: 3,
    };
  }
  if (t >= 200) {
    return {
      tier: t,
      rankTier: 200,
      title: `Astral İmparator — K${t} [ASTRAL]`,
      hpMult: 2.9,
      atkMult: 1.8,
      armorMult: 1.32,
      shieldPct: 0.38,
      themeColor: '#22d3ee',
      glowRgba: 'rgba(34,211,238,0.5)',
      mechanicLabel: 'Astral Kalkan & Mana Emme',
      specials: ['Yıldız Yağmuru', 'Nebula Şoku', 'Astral Çöküş', 'Astral Çöküş'],
      maxPhases: 3,
    };
  }
  if (t >= 150) {
    return {
      tier: t,
      rankTier: 150,
      title: `Ebedi Yaratan — K${t} [EFSANEVİ]`,
      hpMult: 2.5,
      atkMult: 1.6,
      armorMult: 1.25,
      shieldPct: 0.35,
      themeColor: '#fb7185',
      glowRgba: 'rgba(244,63,94,0.5)',
      mechanicLabel: 'Üç Fazlı Taht Mührü',
      specials: ['Taht Darbesi', 'Kozmik Şok', 'Ebedi Kıyamet', 'Ebedi Kıyamet'],
      maxPhases: 3,
    };
  }
  return null;
}

export function getDungeonTierMults(rawTier?: number) {
  const tier = Math.max(0, Math.min(MAX_DUNGEON_TIER, Math.floor(rawTier ?? 0)));
  return {
    tier,
    hpMult: safePow(2.6, tier, 1e32),
    atkMult: safePow(1.55, tier, 1e22),
    armorMult: safePow(1.32, tier, 1e16),
    goldMult: safePow(1.65, tier, 1e26),
    expMult: safePow(1.52, tier, 1e24),
    matMult: safePow(1.34, tier, 1e16),
    dropBonusPct: tier * 25,
    extraEssence: Math.floor((tier + 1) / 2),
  };
}

export function formatBigNum(n: number): string {
  if (!Number.isFinite(n)) return '∞';
  const abs = Math.abs(n);
  if (abs >= 1e33) return `${(n / 1e33).toFixed(2)}Dc`;
  if (abs >= 1e30) return `${(n / 1e30).toFixed(2)}No`;
  if (abs >= 1e27) return `${(n / 1e27).toFixed(2)}Oc`;
  if (abs >= 1e24) return `${(n / 1e24).toFixed(2)}Sp`;
  if (abs >= 1e21) return `${(n / 1e21).toFixed(2)}Sx`;
  if (abs >= 1e18) return `${(n / 1e18).toFixed(2)}Qi`;
  if (abs >= 1e15) return `${(n / 1e15).toFixed(2)}Qa`;
  if (abs >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${(n / 1e9).toFixed(2)}Mr`;
  if (abs >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return Math.round(n).toLocaleString('tr-TR');
}

export function formatCompactMult(m: number): string {
  if (!Number.isFinite(m)) return '∞';
  if (m >= 1e33) return `${(m / 1e33).toFixed(1)}Dc`;
  if (m >= 1e30) return `${(m / 1e30).toFixed(1)}No`;
  if (m >= 1e27) return `${(m / 1e27).toFixed(1)}Oc`;
  if (m >= 1e24) return `${(m / 1e24).toFixed(1)}Sp`;
  if (m >= 1e21) return `${(m / 1e21).toFixed(1)}Sx`;
  if (m >= 1e18) return `${(m / 1e18).toFixed(1)}Qi`;
  if (m >= 1e15) return `${(m / 1e15).toFixed(1)}Qa`;
  if (m >= 1e12) return `${(m / 1e12).toFixed(1)}T`;
  if (m >= 1e9) return `${(m / 1e9).toFixed(1)}Mr`;
  if (m >= 1e6) return `${(m / 1e6).toFixed(1)}M`;
  if (m >= 1000) return `${(m / 1000).toFixed(1)}K`;
  if (m >= 10) return m.toFixed(0);
  return m.toFixed(1);
}

/**
 * Compact damage formatter:
 * 950 -> "950", 1000 -> "1k", 1500 -> "1.5k", 10000 -> "10k", 1000000 -> "1M", 1e9 -> "1B"
 */
export function formatDamageNum(n: number): string {
  if (!Number.isFinite(n)) return '∞';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  const trim = (v: number, digits = 1): string => {
    const s = v >= 100 ? Math.round(v).toString() : v.toFixed(digits);
    return s.replace(/\.0+$/, '');
  };
  if (abs >= 1e33) return `${sign}${trim(abs / 1e33)}Dc`;
  if (abs >= 1e30) return `${sign}${trim(abs / 1e30)}No`;
  if (abs >= 1e27) return `${sign}${trim(abs / 1e27)}Oc`;
  if (abs >= 1e24) return `${sign}${trim(abs / 1e24)}Sp`;
  if (abs >= 1e21) return `${sign}${trim(abs / 1e21)}Sx`;
  if (abs >= 1e18) return `${sign}${trim(abs / 1e18)}Qi`;
  if (abs >= 1e15) return `${sign}${trim(abs / 1e15)}Qa`;
  if (abs >= 1e12) return `${sign}${trim(abs / 1e12)}T`;
  if (abs >= 1e9) return `${sign}${trim(abs / 1e9)}B`;
  if (abs >= 1e6) return `${sign}${trim(abs / 1e6)}M`;
  if (abs >= 1e3) return `${sign}${trim(abs / 1e3)}k`;
  return `${sign}${Math.round(abs)}`;
}

/**
 * Replaces raw large numbers (4+ digits, dot-grouped integers like 12.345, or scientific notation)
 * inside floating combat text with compact 1k / 10k / 1.5M / 2B / 1Sp formatting.
 */
export function compactNumbersInCombatText(text: string): string {
  if (!text) return text;
  // Convert scientific notation numbers (e.g. 1.23e+21) first so downstream regexes don't split them
  let out = text;
  if (out.includes('e+') || out.includes('E+')) {
    out = out.replace(/\b\d+(?:\.\d+)?[eE]\+\d+\b/g, (match) => {
      const num = Number(match);
      return Number.isFinite(num) ? formatDamageNum(num) : '∞';
    });
  }
  // Convert Turkish dot-grouped integers (e.g. 12.345 or 1.234.567) not followed by a unit letter
  if (out.includes('.')) {
    out = out.replace(/\b\d{1,3}(?:\.\d{3})+(?![\d.,a-zA-Z])/g, (match) => {
      const num = Number(match.replace(/\./g, ''));
      return Number.isFinite(num) && num >= 1000 ? formatDamageNum(num) : match;
    });
  }
  // Convert plain 4+ digit integers (not already followed by a suffix like k/M/B/T/Qa/Qi or a dot/comma decimal)
  out = out.replace(/(^|[^.\d])(\d{4,})(?![\d.,kKmMbBtTqQsSoOnNdD])/g, (_m, prefix, digits) => {
    const num = Number(digits);
    return Number.isFinite(num) ? `${prefix}${formatDamageNum(num)}` : `${prefix}${digits}`;
  });
  // Normalize uppercase K suffix (e.g. from formatBigNum) to clean lowercase k without trailing .0
  if (out.includes('.0')) {
    out = out.replace(/(\d+)\.0+([kKmMbBtT])(?![a-zA-Z])/g, '$1$2');
  }
  if (out.includes('K')) {
    out = out.replace(/(\d+(?:\.\d+)?)K(?![a-zA-Z])/g, '$1k');
  }
  return out;
}

import {
  AutoRulesState,
  CombatStatKey,
  ComputedStats,
  EquipSlot,
  HeroClass,
  Item,
  ItemAffix,
  PetGearState,
  PlayerProgress,
  TownBuildingId,
  TownState,
} from '../types/game';
import { PvpFighterStats } from './v3Systems';

export type V4BonusStat = CombatStatKey | 'hpPct';

// ============================================================
// 1. TOWN & PRODUCTION EMPIRE (5 BUILDINGS + CARAVAN)
// ============================================================
export interface TownBuildingDef {
  id: TownBuildingId;
  name: string;
  shortDesc: string;
  maxLevel: number;
  baseGold: number;
  baseOre: number;
  color: string;
  effectText: (lv: number) => string;
}

export const TOWN_BUILDING_ORDER: TownBuildingId[] = [
  'mine',
  'alchemy_lab',
  'training_ground',
  'caravan',
  'treasury',
];

export const TOWN_BUILDINGS: Record<TownBuildingId, TownBuildingDef> = {
  mine: {
    id: 'mine',
    name: 'Maden Ocağı',
    shortDesc: 'Çevrimdışı Demir Külçesi ve Kadim Parça üretir.',
    maxLevel: 20,
    baseGold: 15_000,
    baseOre: 10,
    color: '#94a3b8',
    effectText: (lv) =>
      lv <= 0 ? 'Kurulu değil' : `Saatlik +${lv * 6} Demir, +${Math.floor(lv / 2)} Kadim Parça`,
  },
  alchemy_lab: {
    id: 'alchemy_lab',
    name: 'Simya Laboratuvarı',
    shortDesc: 'Zamanla Efsun Tozu, Büyü Özü ve Cor Draconis biriktirir.',
    maxLevel: 20,
    baseGold: 20_000,
    baseOre: 14,
    color: '#38bdf8',
    effectText: (lv) =>
      lv <= 0
        ? 'Kurulu değil'
        : `Saatlik +${lv * 4} Toz, +${lv * 2} Öz, +${(lv * 0.25).toFixed(2)} Cor`,
  },
  training_ground: {
    id: 'training_ground',
    name: 'Eğitim Alanı',
    shortDesc: 'Yedek grup üyelerine pasif EXP ve tüm gruba hasar bonusu verir.',
    maxLevel: 15,
    baseGold: 25_000,
    baseOre: 18,
    color: '#22c55e',
    effectText: (lv) =>
      lv <= 0 ? 'Kurulu değil' : `Saatlik +${(lv * 450).toLocaleString('tr-TR')} Yedek EXP · +%${lv * 2} Hasar`,
  },
  caravan: {
    id: 'caravan',
    name: 'Kervansaray',
    shortDesc: 'Keşif seferleriyle Sandık, Özüt, Monster Stone ve Takı getirir.',
    maxLevel: 5,
    baseGold: 30_000,
    baseOre: 20,
    color: '#f59e0b',
    effectText: (lv) =>
      lv <= 0 ? '1 sefer yuvası' : `Aynı anda ${1 + Math.min(3, Math.floor((lv + 1) / 2))} sefer · +%${lv * 12} ödül`,
  },
  treasury: {
    id: 'treasury',
    name: 'Kraliyet Hazinesi',
    shortDesc: 'Çevrimdışı kazanç süresini 8 saatten 24 saate çıkarır ve altını büyütür.',
    maxLevel: 8,
    baseGold: 35_000,
    baseOre: 24,
    color: '#facc15',
    effectText: (lv) => `Offline sınır: ${8 + lv * 2} saat · +%${lv * 5} Altın`,
  },
};

export function createDefaultTownState(): TownState {
  return {
    buildings: {
      mine: 1,
      alchemy_lab: 0,
      training_ground: 0,
      caravan: 1,
      treasury: 0,
    },
    lastCollectedAt: Date.now(),
    expeditions: [],
  };
}

export function ensureTownState(town?: TownState): TownState {
  if (!town) return createDefaultTownState();
  return {
    buildings: {
      mine: town.buildings?.mine ?? 1,
      alchemy_lab: town.buildings?.alchemy_lab ?? 0,
      training_ground: town.buildings?.training_ground ?? 0,
      caravan: town.buildings?.caravan ?? 1,
      treasury: town.buildings?.treasury ?? 0,
    },
    lastCollectedAt: town.lastCollectedAt || Date.now(),
    expeditions: Array.isArray(town.expeditions) ? town.expeditions : [],
  };
}

export function getTownUpgradeCost(id: TownBuildingId, curLv: number) {
  const def = TOWN_BUILDINGS[id];
  return {
    gold: Math.round(def.baseGold * Math.pow(1.65, curLv)),
    ore: Math.round(def.baseOre * Math.pow(1.42, curLv)),
  };
}

export function getMaxOfflineSeconds(player: PlayerProgress): number {
  const lv = player.town?.buildings?.treasury ?? 0;
  return (8 + Math.min(8, lv) * 2) * 3600;
}

export interface TownPendingYield {
  elapsedSec: number;
  ore: number;
  powder: number;
  dust: number;
  frag: number;
  cor: number;
  reserveExp: number;
}

export function computeTownPendingYield(player: PlayerProgress, now = Date.now()): TownPendingYield {
  const town = ensureTownState(player.town);
  const maxSec = getMaxOfflineSeconds(player);
  const elapsedSec = Math.max(0, Math.min(maxSec, Math.floor((now - town.lastCollectedAt) / 1000)));
  const hrs = elapsedSec / 3600;
  const mineLv = town.buildings.mine;
  const labLv = town.buildings.alchemy_lab;
  const trainLv = town.buildings.training_ground;
  return {
    elapsedSec,
    ore: Math.floor(hrs * mineLv * 6),
    frag: Math.floor(hrs * Math.floor(mineLv / 2)),
    powder: Math.floor(hrs * labLv * 4),
    dust: Math.floor(hrs * labLv * 2),
    cor: Math.floor(hrs * labLv * 0.25),
    reserveExp: Math.floor(hrs * trainLv * 450),
  };
}

export interface CaravanTierDef {
  id: 'short' | 'medium' | 'long';
  name: string;
  durationSec: number;
  costGold: number;
  rewardText: string;
  gold: number;
  chests: number;
  powder: number;
  cor: number;
  extract: number;
  monsterStone: number;
  uniqueChance: number;
}

export const CARAVAN_TIERS: CaravanTierDef[] = [
  {
    id: 'short',
    name: 'Kısa Keşif (15 dk)',
    durationSec: 15 * 60,
    costGold: 5_000,
    rewardText: '12K Altın · 15 Toz · 1 Cor Draconis',
    gold: 12_000,
    chests: 0,
    powder: 15,
    cor: 1,
    extract: 0,
    monsterStone: 0,
    uniqueChance: 0.12,
  },
  {
    id: 'medium',
    name: 'Orta Sefer (1 sa)',
    durationSec: 60 * 60,
    costGold: 18_000,
    rewardText: '45K Altın · 1 Sandık · 2 Cor · 1 Özüt',
    gold: 45_000,
    chests: 1,
    powder: 35,
    cor: 2,
    extract: 1,
    monsterStone: 0,
    uniqueChance: 0.35,
  },
  {
    id: 'long',
    name: 'Büyük Kervan (4 sa)',
    durationSec: 4 * 60 * 60,
    costGold: 50_000,
    rewardText: '150K Altın · 3 Sandık · 1 MS · 2 Özüt · Yüksek Takı',
    gold: 150_000,
    chests: 3,
    powder: 90,
    cor: 4,
    extract: 2,
    monsterStone: 1,
    uniqueChance: 0.75,
  },
];

export interface ScaledCaravanReward {
  gold: number;
  powder: number;
  cor: number;
  extract: number;
  monsterStone: number;
  chests: number;
  astralEssence: number;
  soulEssence: number;
  ancientFragment: number;
  costGold: number;
  tierMult: number;
}

export function computeScaledCaravanReward(
  def: CaravanTierDef,
  player: Pick<PlayerProgress, 'dungeonTier' | 'level' | 'prestige' | 'town'>
): ScaledCaravanReward {
  const caravanLv = player.town?.buildings?.caravan ?? 0;
  const dTier = Math.max(0, player.dungeonTier ?? 0);
  const lv = Math.max(1, player.level ?? 1);
  const pr = Math.max(0, player.prestige ?? 0);
  const buildingMult = 1 + caravanLv * 0.16;
  const progressionMult = 1 + lv * 0.08 + pr * 0.45 + dTier * 0.35 + Math.pow(1.018, Math.min(250, dTier)) - 1;
  const matMult = Math.max(1, 1 + Math.floor(dTier / 6) * 0.55 + pr * 0.25 + caravanLv * 0.18);
  const gold = Math.round(def.gold * buildingMult * progressionMult);
  const powder = Math.max(def.powder, Math.round(def.powder * matMult));
  const cor = Math.max(def.cor, Math.round(def.cor * (1 + dTier / 20 + caravanLv * 0.12)));
  const extract = def.extract > 0 || dTier >= 10
    ? Math.max(def.extract, Math.round((def.extract || 1) * (1 + dTier / 25 + caravanLv * 0.1)))
    : 0;
  const monsterStone = def.monsterStone > 0 || dTier >= 25
    ? Math.max(def.monsterStone, Math.round((def.monsterStone || 1) * (1 + dTier / 45 + caravanLv * 0.08)))
    : 0;
  const chests = Math.min(20, def.chests + (dTier >= 30 ? Math.floor(dTier / 45) : 0));
  const baseEss = def.id === 'long' ? 28 : def.id === 'medium' ? 12 : 5;
  const astralEssence = dTier >= 3 || lv >= 20 ? Math.round(baseEss * matMult) : 0;
  const soulEssence = dTier >= 5 || lv >= 30 ? Math.round(baseEss * 1.15 * matMult) : 0;
  const ancientFragment = def.id === 'long' || dTier >= 5 ? Math.round((def.id === 'long' ? 8 : def.id === 'medium' ? 4 : 2) * matMult) : 0;
  const costGold = Math.round(def.costGold * Math.min(250, 1 + dTier * 0.4 + lv * 0.02));
  return {
    gold,
    powder,
    cor,
    extract,
    monsterStone,
    chests,
    astralEssence,
    soulEssence,
    ancientFragment,
    costGold,
    tierMult: Number((buildingMult * progressionMult).toFixed(1)),
  };
}

// ============================================================
// 2. EXPLORABLE ACTS 1-5 & REGIONAL REPUTATION
// ============================================================
export interface ActDef {
  id: 'act1' | 'act2' | 'act3' | 'act4' | 'act5';
  title: string;
  subtitle: string;
  minFloor: number;
  maxFloor: number;
  bossName: string;
  color: string;
  lore: string;
  repBonusLabel: string;
  bonusPerTier: { stat: V4BonusStat; amount: number }; // max 5 tiers
}

export const ACT_DEFS: ActDef[] = [
  {
    id: 'act1',
    title: 'Bölüm I: Lanetlenmiş Mezarlık',
    subtitle: 'Kat 1 – 20',
    minFloor: 1,
    maxFloor: 20,
    bossName: 'Mezar Bekçisi Morvath',
    color: '#94a3b8',
    lore: 'Unutulmuş krallığın soğuk taş mezarlarında iskelet orduları uyanıyor. İlk mühür burada gizli.',
    repBonusLabel: 'Kademe başına +%4 Altın',
    bonusPerTier: { stat: 'goldBonusPct', amount: 4 },
  },
  {
    id: 'act2',
    title: 'Bölüm II: Buzul Kalesi',
    subtitle: 'Kat 21 – 40',
    minFloor: 21,
    maxFloor: 40,
    bossName: 'Ayaz Lordu Vaelen',
    color: '#38bdf8',
    lore: 'Yüzyıllardır donmuş burçların içinde zaman durmuş gibi. Savaşçıların zırhını kıran rüzgârlar esiyor.',
    repBonusLabel: 'Kademe başına +%5 Maksimum Can',
    bonusPerTier: { stat: 'hpPct', amount: 5 },
  },
  {
    id: 'act3',
    title: 'Bölüm III: Kızıl Çöl',
    subtitle: 'Kat 41 – 60',
    minFloor: 41,
    maxFloor: 60,
    bossName: 'Güneş Yutan Azir',
    color: '#f97316',
    lore: 'Kumların altına gömülü kadim demirhaneler hâlâ sıcak. Burada düşen parçalar efsanelere can verir.',
    repBonusLabel: 'Kademe başına +%5 Toplam Hasar',
    bonusPerTier: { stat: 'bonusDamagePct', amount: 5 },
  },
  {
    id: 'act4',
    title: 'Bölüm IV: Gökyüzü Harabeleri',
    subtitle: 'Kat 61 – 80',
    minFloor: 61,
    maxFloor: 80,
    bossName: 'Fırtına Başrahibi Kael',
    color: '#a855f7',
    lore: 'Bulutların üstünde süzülen kırık tapınaklar yıldırım ruhları tarafından korunuyor.',
    repBonusLabel: 'Kademe başına +%8 Kritik Hasar',
    bonusPerTier: { stat: 'critDamage', amount: 8 },
  },
  {
    id: 'act5',
    title: 'Bölüm V: Hiçlik Tahtı',
    subtitle: 'Kat 81 – 100',
    minFloor: 81,
    maxFloor: 100,
    bossName: 'Hiçlik Lordu Malakor',
    color: '#f43f5e',
    lore: 'Gerçekliğin çatladığı son durak. Burada kazanılan itibar tüm krallığın kaderini değiştirir.',
    repBonusLabel: 'Kademe başına +%6 Eşya Düşürme',
    bonusPerTier: { stat: 'itemDropPct', amount: 6 },
  },
];

export const ACT_REP_THRESHOLDS = [100, 300, 700, 1400, 2500];

export function getActForFloor(floor: number): ActDef {
  return ACT_DEFS.find((a) => floor >= a.minFloor && floor <= a.maxFloor) ?? ACT_DEFS[ACT_DEFS.length - 1];
}

export function getActRepTier(rep = 0): number {
  let tier = 0;
  for (const t of ACT_REP_THRESHOLDS) {
    if (rep >= t) tier += 1;
  }
  return tier;
}

// ============================================================
// 3. ARTIFACT FORGE (CRAFT CUSTOM IMPERIAL MYTHIC ITEM)
// ============================================================
export interface ForgeAffixChoice {
  stat: CombatStatKey;
  label: string;
  baseAtLv1: number;
  perLv: number;
}

export const FORGE_AFFIX_CHOICES: ForgeAffixChoice[] = [
  { stat: 'bonusDamagePct', label: 'Toplam Hasar %', baseAtLv1: 12, perLv: 0.25 },
  { stat: 'skillDamagePct', label: 'Yetenek Hasarı %', baseAtLv1: 14, perLv: 0.3 },
  { stat: 'critChance', label: 'Kritik Şansı %', baseAtLv1: 6, perLv: 0.14 },
  { stat: 'critDamage', label: 'Kritik Hasar %', baseAtLv1: 22, perLv: 0.45 },
  { stat: 'maxHpFlat', label: 'Maksimum Can', baseAtLv1: 240, perLv: 42 },
  { stat: 'lifestealPct', label: 'Can Çalma %', baseAtLv1: 2.5, perLv: 0.05 },
  { stat: 'armorFlat', label: 'Zırh', baseAtLv1: 42, perLv: 6.5 },
  { stat: 'dodgePct', label: 'Kaçınma %', baseAtLv1: 4, perLv: 0.08 },
  { stat: 'attackSpeedPct', label: 'Saldırı Hızı %', baseAtLv1: 9, perLv: 0.15 },
  { stat: 'goldBonusPct', label: 'Altın Bonusu %', baseAtLv1: 18, perLv: 0.3 },
  { stat: 'itemDropPct', label: 'Eşya Düşürme %', baseAtLv1: 14, perLv: 0.25 },
];

export const FORGE_COST_ESSENCE = 12;
export const FORGE_COST_GOLD = 80_000;
export const FORGE_COST_FRAG = 12;

export function getMeltEssenceYield(item: Item): number {
  if (item.rarity === 'mythic') return 5 + Math.floor(item.upgradeLevel / 3);
  if (item.rarity === 'legendary') return 3 + Math.floor(item.upgradeLevel / 5);
  return 1;
}

export function craftCustomArtifactItem(params: {
  name: string;
  slot: EquipSlot;
  heroClass: HeroClass;
  level: number;
  selectedStats: CombatStatKey[];
}): Item {
  const cleanName = params.name.trim().slice(0, 28) || 'İmparatorluk Eseri';
  const itemLevel = Math.min(99, Math.max(10, params.level));
  const idPrefix = `art_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const affixes: ItemAffix[] = params.selectedStats.slice(0, 4).map((stat, idx) => {
    const def = FORGE_AFFIX_CHOICES.find((c) => c.stat === stat) ?? FORGE_AFFIX_CHOICES[0];
    const val = def.baseAtLv1 + itemLevel * def.perLv;
    const isDec = stat === 'lifestealPct' || stat === 'critChance' || stat === 'dodgePct';
    return {
      id: `${idPrefix}_a${idx}`,
      stat,
      value: isDec ? Number(val.toFixed(1)) : Math.round(val),
      isGreater: idx === 0,
    };
  });

  const isWeapon = params.slot === 'weapon';
  const isArmor = params.slot === 'armor' || params.slot === 'helmet' || params.slot === 'boots';

  return {
    id: idPrefix,
    name: cleanName,
    slot: params.slot,
    heroClass: params.heroClass,
    rarity: 'mythic',
    itemLevel,
    qualityPct: 100,
    upgradeLevel: 0,
    evolutionTier: 0,
    baseAttack: isWeapon ? Math.round(45 + itemLevel * 9.5) : Math.round(12 + itemLevel * 2.2),
    baseArmor: isArmor ? Math.round(35 + itemLevel * 6.5) : Math.round(10 + itemLevel * 1.5),
    baseHp: isWeapon ? Math.round(120 + itemLevel * 22) : Math.round(320 + itemLevel * 65),
    affixes,
    sockets: [null, null, null, null],
    maxSockets: 4,
    sellPrice: 25_000 + itemLevel * 1_200,
    locked: true,
  };
}

// ============================================================
// 4. INFINITE ABYSS (OFFLINE ROGUELITE CARD-DRAFTING)
// ============================================================
export interface AbyssCardDef {
  id: string;
  name: string;
  desc: string;
  color: string;
  atkMult?: number;
  hpMult?: number;
  critBonus?: number;
  lifestealBonus?: number;
  shieldPct?: number;
  shardMult?: number;
}

export const ABYSS_CARDS: AbyssCardDef[] = [
  { id: 'c_thunder', name: 'Yıldırım Darbesi', desc: '+%35 Saldırı, +%10 Kritik Şansı', color: '#38bdf8', atkMult: 0.35, critBonus: 10 },
  { id: 'c_blood', name: 'Kızıl Susamışlık', desc: '+%15 Can Çalma, +%20 Saldırı', color: '#f43f5e', atkMult: 0.2, lifestealBonus: 15 },
  { id: 'c_aegis', name: 'Kadim Kalkan', desc: '+%45 Maks Can & başlangıç kalkanı', color: '#10b981', hpMult: 0.45, shieldPct: 0.25 },
  { id: 'c_overload', name: 'Aşırı Yük', desc: '+%60 Saldırı (yüksek risk)', color: '#f97316', atkMult: 0.6 },
  { id: 'c_greed', name: 'Uçurum Açgözlülüğü', desc: '+%50 Uçurum Parçası kazancı', color: '#facc15', shardMult: 0.5 },
  { id: 'c_shadow', name: 'Gölge Dansı', desc: '+%25 Saldırı, +%25 Can', color: '#a855f7', atkMult: 0.25, hpMult: 0.25 },
];

export interface AbyssRelicDef {
  id: string;
  name: string;
  stat: V4BonusStat;
  perLv: number;
  maxLv: number;
  baseCost: number;
  label: string;
}

export const ABYSS_RELICS: AbyssRelicDef[] = [
  { id: 'ar_atk', name: 'Uçurum Kılıcı', stat: 'bonusDamagePct', perLv: 4, maxLv: 15, baseCost: 15, label: '+%4 Hasar / sv' },
  { id: 'ar_hp', name: 'Karanlık Kalp', stat: 'hpPct', perLv: 5, maxLv: 15, baseCost: 15, label: '+%5 Can / sv' },
  { id: 'ar_crit', name: 'Kırık Ayna', stat: 'critDamage', perLv: 8, maxLv: 15, baseCost: 20, label: '+%8 Kritik Hasar / sv' },
  { id: 'ar_gold', name: 'Kayıp Taç', stat: 'goldBonusPct', perLv: 10, maxLv: 15, baseCost: 18, label: '+%10 Altın / sv' },
  { id: 'ar_drop', name: 'Sis Feneri', stat: 'itemDropPct', perLv: 6, maxLv: 15, baseCost: 22, label: '+%6 Eşya Düşürme / sv' },
  { id: 'ar_speed', name: 'Zaman Çarkı', stat: 'attackSpeedPct', perLv: 3, maxLv: 10, baseCost: 25, label: '+%3 Saldırı Hızı / sv' },
];

export interface AbyssRunState {
  active: boolean;
  room: number;
  hp: number;
  maxHp: number;
  cards: string[];
  pendingDraft: AbyssCardDef[] | null;
  shardsEarned: number;
  log: string[];
}

export function startAbyssRun(stats: ComputedStats): AbyssRunState {
  const maxHp = Math.max(100, stats.maxHp);
  return {
    active: true,
    room: 1,
    hp: maxHp,
    maxHp,
    cards: [],
    pendingDraft: null,
    shardsEarned: 0,
    log: ['Sonsuz Uçurum koşusu başladı!'],
  };
}

export function rollAbyssDraft(): AbyssCardDef[] {
  const pool = [...ABYSS_CARDS];
  const picks: AbyssCardDef[] = [];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    picks.push(pool.splice(idx, 1)[0]);
  }
  return picks;
}

export function stepAbyssRoom(run: AbyssRunState, stats: ComputedStats): AbyssRunState {
  if (!run.active || run.pendingDraft) return run;
  const activeCards = run.cards
    .map((id) => ABYSS_CARDS.find((c) => c.id === id))
    .filter(Boolean) as AbyssCardDef[];

  const atkMult = 1 + activeCards.reduce((s, c) => s + (c.atkMult ?? 0), 0);
  const hpMult = 1 + activeCards.reduce((s, c) => s + (c.hpMult ?? 0), 0);
  const critBonus = activeCards.reduce((s, c) => s + (c.critBonus ?? 0), 0);
  const lifestealPct = Math.min(40, stats.lifestealPct + activeCards.reduce((s, c) => s + (c.lifestealBonus ?? 0), 0));
  const shardMult = 1 + activeCards.reduce((s, c) => s + (c.shardMult ?? 0), 0);
  const shieldBonus = activeCards.reduce((s, c) => s + (c.shieldPct ?? 0), 0);

  const heroAtk = Math.round((stats.attackPower + stats.skillPower * 0.45) * atkMult);
  const heroMaxHp = Math.round(stats.maxHp * hpMult);
  let heroHp = Math.min(heroMaxHp, run.hp + Math.round(heroMaxHp * shieldBonus * 0.35));

  const isBoss = run.room % 5 === 0;
  const scale = Math.pow(1.13, run.room - 1);
  let mobHp = Math.round((isBoss ? stats.maxHp * 2.1 : stats.maxHp * 0.85) * scale);
  const mobAtk = Math.round((isBoss ? stats.maxHp * 0.14 : stats.maxHp * 0.085) * scale);

  let turns = 0;
  while (mobHp > 0 && heroHp > 0 && turns < 20) {
    turns += 1;
    const crit = Math.random() * 100 < stats.critChance + critBonus;
    const dmg = Math.round(heroAtk * (crit ? stats.critDamage / 100 : 1));
    mobHp -= dmg;
    heroHp = Math.min(heroMaxHp, heroHp + Math.round((dmg * lifestealPct) / 100));
    if (mobHp <= 0) break;
    heroHp -= Math.max(1, Math.round(mobAtk * (1 - Math.min(0.65, stats.armor / (stats.armor + 1800)))));
  }

  if (heroHp <= 0) {
    return {
      ...run,
      active: false,
      hp: 0,
      maxHp: heroMaxHp,
      log: [`💀 Oda ${run.room}’de yenildin! Toplam +${run.shardsEarned} Uçurum Parçası.`, ...run.log].slice(0, 14),
    };
  }

  const gainShards = Math.round((isBoss ? 12 : 4) * (1 + run.room * 0.12) * shardMult);
  const nextRoom = run.room + 1;
  const shouldDraft = run.room % 3 === 0;
  return {
    ...run,
    room: nextRoom,
    hp: Math.max(1, heroHp),
    maxHp: heroMaxHp,
    shardsEarned: run.shardsEarned + gainShards,
    pendingDraft: shouldDraft ? rollAbyssDraft() : null,
    log: [
      `${isBoss ? '👑 BOSS ' : ''}Oda ${run.room} temizlendi (${turns} tur) · +${gainShards} Parça`,
      ...run.log,
    ].slice(0, 14),
  };
}

// ============================================================
// 5. OFFLINE NPC TOURNAMENT (12 CHAMPIONS) & WAVE SURVIVAL
// ============================================================
export interface NpcChampionDef {
  id: string;
  tier: string;
  fighter: PvpFighterStats;
  rewardGold: number;
  rewardShards: number;
  rewardChests: number;
}

const NPC_RAW: Array<{
  id: string;
  name: string;
  tier: string;
  cls: HeroClass;
  lv: number;
  mult: number;
  gold: number;
  shards: number;
  chests: number;
}> = [
  { id: 'npc1', name: 'Demir Kılıç Baran', tier: 'Bronz III', cls: 'warrior', lv: 12, mult: 0.45, gold: 8_000, shards: 3, chests: 0 },
  { id: 'npc2', name: 'Kül Büyücüsü Mira', tier: 'Bronz I', cls: 'mage', lv: 18, mult: 0.7, gold: 12_000, shards: 4, chests: 0 },
  { id: 'npc3', name: 'Sessiz Okçu Arda', tier: 'Gümüş III', cls: 'archer', lv: 25, mult: 1.0, gold: 18_000, shards: 5, chests: 1 },
  { id: 'npc4', name: 'Gölge Pençe Selin', tier: 'Gümüş I', cls: 'ninja', lv: 32, mult: 1.45, gold: 25_000, shards: 7, chests: 1 },
  { id: 'npc5', name: 'Kutsal Kalkan Tamer', tier: 'Altın III', cls: 'paladin', lv: 40, mult: 2.0, gold: 38_000, shards: 9, chests: 1 },
  { id: 'npc6', name: 'Ruh Efendisi Veyn', tier: 'Altın I', cls: 'necromancer', lv: 48, mult: 2.8, gold: 52_000, shards: 12, chests: 1 },
  { id: 'npc7', name: 'Buzul Avcısı Ela', tier: 'Elmas III', cls: 'archer', lv: 56, mult: 3.9, gold: 72_000, shards: 16, chests: 2 },
  { id: 'npc8', name: 'Kızıl Yıkım Kaan', tier: 'Elmas I', cls: 'warrior', lv: 65, mult: 5.5, gold: 98_000, shards: 20, chests: 2 },
  { id: 'npc9', name: 'Fırtına Kâhini Nisa', tier: 'Usta II', cls: 'mage', lv: 74, mult: 7.8, gold: 140_000, shards: 26, chests: 2 },
  { id: 'npc10', name: 'Gece Katili Efe', tier: 'Usta I', cls: 'ninja', lv: 82, mult: 11.0, gold: 190_000, shards: 32, chests: 3 },
  { id: 'npc11', name: 'Işık Azizi Hakan', tier: 'Büyükusta', cls: 'paladin', lv: 90, mult: 15.5, gold: 260_000, shards: 40, chests: 3 },
  { id: 'npc12', name: 'Ebedi İmparator Malakor', tier: 'Şampiyon', cls: 'necromancer', lv: 99, mult: 22.0, gold: 450_000, shards: 60, chests: 5 },
];

export const NPC_CHAMPIONS: NpcChampionDef[] = NPC_RAW.map((n, i) => ({
  id: n.id,
  tier: n.tier,
  rewardGold: n.gold,
  rewardShards: n.shards,
  rewardChests: n.chests,
  fighter: {
    userId: n.id,
    displayName: n.name,
    heroClass: n.cls,
    level: n.lv,
    prestige: Math.floor(i / 4),
    rating: 900 + i * 110,
    wins: 10 + i * 8,
    losses: Math.max(0, 14 - i),
    maxHp: Math.round(1_200 * n.mult * (1 + i * 0.15)),
    attackPower: Math.round(140 * n.mult * (1 + i * 0.1)),
    skillPower: Math.round(160 * n.mult * (1 + i * 0.1)),
    armor: Math.round(90 * n.mult),
    critChance: Math.min(55, 12 + i * 3),
    critDamage: 155 + i * 10,
    attackSpeed: Number((1.1 + i * 0.08).toFixed(2)),
    lifestealPct: Math.min(18, 2 + i * 1.2),
    dodgePct: Math.min(30, 5 + i * 2),
  },
}));

export function simulateWaveSurvival(
  stats: ComputedStats,
  stance: 'offensive' | 'balanced' | 'defensive'
): { wavesCleared: number; score: number; gold: number; shards: number; summary: string } {
  const atkStance = stance === 'offensive' ? 1.28 : stance === 'defensive' ? 0.85 : 1.0;
  const defStance = stance === 'defensive' ? 0.68 : stance === 'offensive' ? 1.25 : 1.0;

  let heroHp = stats.maxHp;
  let wave = 0;
  const heroDps = (stats.attackPower * 1.15 + stats.skillPower * 0.6) * (1 + stats.critChance / 180) * atkStance;

  for (let w = 1; w <= 50; w++) {
    const waveHp = Math.round(stats.maxHp * 0.5 * Math.pow(1.16, w));
    const waveAtk = Math.round(stats.maxHp * 0.05 * Math.pow(1.14, w) * defStance);
    const killSec = Math.max(1.2, waveHp / Math.max(1, heroDps));
    const taken = Math.round(waveAtk * killSec * (1 - Math.min(0.65, stats.armor / (stats.armor + 1600))));
    const healed = Math.round((heroDps * killSec * Math.min(35, stats.lifestealPct)) / 100);
    heroHp = Math.min(stats.maxHp, heroHp - taken + healed);
    if (heroHp <= 0) break;
    wave = w;
  }

  const score = wave * 250 + Math.round(heroDps / 10);
  const gold = wave * 3_500;
  const shards = Math.max(2, Math.floor(wave * 1.6));
  return {
    wavesCleared: wave,
    score,
    gold,
    shards,
    summary: `${wave} dalga dayandın! +${gold.toLocaleString('tr-TR')} Altın, +${shards} Uçurum Parçası.`,
  };
}

// ============================================================
// 6. PET EQUIPMENT & HYBRID FUSIONS
// ============================================================
export const PET_GEAR_MAX_LEVEL = 100;

export function ensurePetGear(pg?: PetGearState): PetGearState {
  return {
    collarLevel: pg?.collarLevel ?? 0,
    clawLevel: pg?.clawLevel ?? 0,
  };
}

export function getPetGearCost(level: number) {
  const safeLv = Math.min(Math.max(0, level), 60);
  return {
    gold: Math.round(12_000 * Math.pow(1.38, safeLv)),
    dust: Math.round(6 * Math.pow(1.22, safeLv)),
  };
}

export interface PetFusionDef {
  id: string;
  name: string;
  reqA: string;
  reqB: string;
  reqLv: number;
  color: string;
  bonusText: string;
  bonuses: Partial<Record<CombatStatKey, number>>;
  costGold: number;
}

export const PET_FUSIONS: PetFusionDef[] = [
  {
    id: 'ember_owl',
    name: 'Köz Baykuşu (Hibrit)',
    reqA: 'fox',
    reqB: 'owl',
    reqLv: 10,
    color: '#fb923c',
    bonusText: '+%15 Hasar · +%20 EXP · +%8 Saldırı Hızı',
    bonuses: { bonusDamagePct: 15, expBonusPct: 20, attackSpeedPct: 8 },
    costGold: 60_000,
  },
  {
    id: 'gilded_fox',
    name: 'Altın Tilki (Hibrit)',
    reqA: 'fox',
    reqB: 'dragon',
    reqLv: 12,
    color: '#facc15',
    bonusText: '+%30 Altın · +%25 Kritik Hasar · +%10 Hasar',
    bonuses: { goldBonusPct: 30, critDamage: 25, bonusDamagePct: 10 },
    costGold: 95_000,
  },
  {
    id: 'void_dragon',
    name: 'Hiçlik Ejderhası (Efsane)',
    reqA: 'dragon',
    reqB: 'cat',
    reqLv: 15,
    color: '#c084fc',
    bonusText: '+%25 Eşya Düşürme · +%3 Can Çalma · +%22 Hasar',
    bonuses: { itemDropPct: 25, lifestealPct: 3, bonusDamagePct: 22 },
    costGold: 160_000,
  },
  {
    id: 'astral_chimera',
    name: 'Astral Kimera (Üst Hibrit)',
    reqA: 'owl',
    reqB: 'cat',
    reqLv: 50,
    color: '#22d3ee',
    bonusText: '+%45 Hasar · +%35 Kritik Hasar · +%30 Yetenek Hasarı · +%18 Hız',
    bonuses: { bonusDamagePct: 45, critDamage: 35, skillDamagePct: 30, attackSpeedPct: 18 },
    costGold: 1_200_000,
  },
  {
    id: 'cosmic_sovereign',
    name: 'Kozmik Hükümdar (Ebedi)',
    reqA: 'dragon',
    reqB: 'owl',
    reqLv: 100,
    color: '#fde047',
    bonusText: '+%95 Hasar · +%60 Boss Hasarı · +%50 Drop · +%5 Can Çalma',
    bonuses: { bonusDamagePct: 95, critDamage: 60, itemDropPct: 50, lifestealPct: 5 },
    costGold: 8_500_000,
  },
];

// ============================================================
// 7. OFFLINE BRAIN (AUTOMATION RULES)
// ============================================================
export function ensureAutoRules(ar?: AutoRulesState): AutoRulesState {
  return {
    autoPotionOnBossHpPct: ar?.autoPotionOnBossHpPct ?? 0,
    autoFilterBagPct: ar?.autoFilterBagPct ?? 0,
    autoRetreatOnDeath: ar?.autoRetreatOnDeath ?? false,
    retreatUntilAt: ar?.retreatUntilAt,
    autoFuseStones: ar?.autoFuseStones ?? false,
    autoPolishGear: ar?.autoPolishGear ?? false,
    retreatLowHpPct: ar?.retreatLowHpPct ?? 0,
    farmPrevFloorOnBossFail: ar?.farmPrevFloorOnBossFail ?? false,
    farmPrevFloorMinutes: ar?.farmPrevFloorMinutes ?? 5,
    autoParagonBalanced: ar?.autoParagonBalanced ?? false,
    autoCorProcess: ar?.autoCorProcess ?? false,
    autoUpgradeTalisman: ar?.autoUpgradeTalisman ?? false,
    autoDeliverBiologist: ar?.autoDeliverBiologist ?? false,
    ultraPerfMode: ar?.ultraPerfMode ?? false,
  };
}

// ============================================================
// STAT ENGINE HELPER: COLLECT ALL V4 PERMANENT BONUSES
// ============================================================
export function computeV4BonusEntries(player: PlayerProgress): Array<{ stat: V4BonusStat; amount: number }> {
  const out: Array<{ stat: V4BonusStat; amount: number }> = [];

  // Town buildings
  const trainLv = player.town?.buildings?.training_ground ?? 0;
  if (trainLv > 0) out.push({ stat: 'bonusDamagePct', amount: trainLv * 2 });
  const treasLv = player.town?.buildings?.treasury ?? 0;
  if (treasLv > 0) out.push({ stat: 'goldBonusPct', amount: treasLv * 5 });

  // Regional Act Reputations
  for (const act of ACT_DEFS) {
    const tier = getActRepTier(player.actReputation?.[act.id] ?? 0);
    if (tier > 0) {
      out.push({ stat: act.bonusPerTier.stat, amount: act.bonusPerTier.amount * tier });
    }
  }

  // Abyss Relics
  for (const rel of ABYSS_RELICS) {
    const lv = player.abyssRelics?.[rel.id] ?? 0;
    if (lv > 0) out.push({ stat: rel.stat, amount: rel.perLv * lv });
  }

  // Pet Gear (Collar = HP & Armor, Claw = Damage & Crit Dmg)
  const pg = ensurePetGear(player.petGear);
  if (pg.collarLevel > 0) {
    out.push({ stat: 'hpPct', amount: pg.collarLevel * 2 });
    out.push({ stat: 'armorFlat', amount: pg.collarLevel * 12 });
  }
  if (pg.clawLevel > 0) {
    out.push({ stat: 'bonusDamagePct', amount: pg.clawLevel * 2 });
    out.push({ stat: 'critDamage', amount: pg.clawLevel * 3 });
  }

  // Pet Fusions
  for (const fId of player.petFusions ?? []) {
    const def = PET_FUSIONS.find((x) => x.id === fId);
    if (!def) continue;
    for (const [k, v] of Object.entries(def.bonuses)) {
      if (typeof v === 'number') out.push({ stat: k as CombatStatKey, amount: v });
    }
  }

  return out;
}

import {
  BuildPreset,
  DailyGoalsState,
  EnemyEntity,
  Item,
  LootFilterConfig,
  PlayerProgress,
  Rarity,
} from '../types/game';
import { ASPECT_DEFS, UNIQUE_ACCESSORY_DEFS } from './crossoverSystems';
import { ITEM_SET_ORDER, RELIC_DEFS } from './deepSystems';
import { PET_DEFS } from './petsAndQuests';
import { TITLE_DEFS } from './grandSystems';

// ============================================================
// 0. ITEM POWER SCORING (LOOT FILTER 2.0 & DELTA BADGES)
// ============================================================
const RARITY_POWER_MULT: Record<Rarity, number> = {
  common: 1,
  rare: 1.08,
  epic: 1.18,
  legendary: 1.32,
  mythic: 1.5,
};

export function computeItemPower(item: Item | null | undefined): number {
  if (!item) return 0;
  let score = 0;
  score += (item.baseAttack ?? 0) * 1.5;
  score += (item.baseArmor ?? 0) * 1.1;
  score += (item.baseHp ?? 0) * 0.16;

  for (const af of item.affixes ?? []) {
    const mult = af.isGreater ? 1.45 : 1;
    const weight =
      af.stat === 'maxHpFlat'
        ? 0.18
        : af.stat === 'critChance'
        ? 7.5
        : af.stat === 'attackSpeedPct'
        ? 6.0
        : af.stat === 'critDamage'
        ? 1.6
        : 2.0;
    score += Math.abs(af.value ?? 0) * weight * mult;
  }
  score *= 1 + (item.upgradeLevel ?? 0) * 0.08 + (item.evolutionTier ?? 0) * 0.18 + (item.masterworkLevel ?? 0) * 0.05;
  score *= (item.qualityPct ?? 100) / 100;
  score *= RARITY_POWER_MULT[item.rarity] ?? 1;
  if (item.setId) score *= 1.1;
  if (item.imprintedAspect) score *= 1.08;
  score += (item.sockets?.filter(Boolean).length ?? 0) * 22 + (item.maxSockets ?? 0) * 6;
  return Math.max(1, Math.round(score));
}

export function compareItemPowerPct(candidate: Item, equipped: Item | null | undefined): number {
  if (!equipped) return 100;
  const cPow = computeItemPower(candidate);
  const ePow = Math.max(1, computeItemPower(equipped));
  return Math.round(((cPow - ePow) / ePow) * 100);
}

export function compareItemPotentialPct(candidate: Item, equipped: Item | null | undefined): number {
  if (!equipped) return 100;
  const eqFilled = equipped.sockets?.filter(Boolean).length ?? 0;
  const candFilled = candidate.sockets?.filter(Boolean).length ?? 0;
  const maxS = candidate.maxSockets ?? 0;
  const projectedFilled = Math.min(maxS, Math.max(candFilled, eqFilled));
  const projectedSockets = Array.from({ length: Math.max(maxS, projectedFilled) }, (_, i) =>
    i < projectedFilled ? candidate.sockets?.[i] ?? equipped.sockets?.[i] ?? null : null
  );
  const projectedCandidate: Item = {
    ...candidate,
    upgradeLevel: Math.max(candidate.upgradeLevel ?? 0, equipped.upgradeLevel ?? 0),
    evolutionTier: Math.max(candidate.evolutionTier ?? 0, equipped.evolutionTier ?? 0),
    masterworkLevel: Math.max(candidate.masterworkLevel ?? 0, equipped.masterworkLevel ?? 0),
    imprintedAspect: candidate.imprintedAspect ?? equipped.imprintedAspect,
    sockets: projectedSockets,
  };
  const pPow = computeItemPower(projectedCandidate);
  const ePow = Math.max(1, computeItemPower(equipped));
  return Math.round(((pPow - ePow) / ePow) * 100);
}

// ============================================================
// 1. SMART LOOT FILTER (AKILLI GANİMET FİLTRESİ 2.0)
// ============================================================
export const RARITY_ORDER: Rarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];

export function createDefaultLootFilter(): LootFilterConfig {
  return {
    enabled: false,
    action: 'salvage',
    minKeepRarity: 'rare',
    keepSets: true,
    keepGreaterAffix: true,
    minKeepSockets: 3,
    minKeepQuality: 108,
    autoLockMythic: true,
    autoLockLegendary: false,
    keepIfUpgrade: true,
    keepIfPotentialUpgrade: true,
    keepMinItemTier: 0,
    autoLockMinItemTier: 120,
  };
}

export function evaluateLootFilter(
  item: Item,
  filter: LootFilterConfig,
  equippedInSlot?: Item | null
): { keep: boolean; autoLock: boolean; reason?: string } {
  const itemTier = item.itemTier ?? 0;
  const autoLockTier = filter.autoLockMinItemTier ?? 0;
  const autoLock =
    (filter.autoLockMythic && item.rarity === 'mythic') ||
    (filter.autoLockLegendary && item.rarity === 'legendary') ||
    (autoLockTier > 0 && itemTier >= autoLockTier);

  if (!filter.enabled) {
    return { keep: true, autoLock };
  }

  // Always preserve locked items or items meeting special rules
  if (item.locked) return { keep: true, autoLock };
  if ((filter.keepMinItemTier ?? 0) > 0 && itemTier >= (filter.keepMinItemTier ?? 0)) {
    return { keep: true, autoLock, reason: `K${itemTier}+` };
  }
  if (filter.keepIfUpgrade && equippedInSlot !== undefined) {
    if (!equippedInSlot || computeItemPower(item) > computeItemPower(equippedInSlot)) {
      return { keep: true, autoLock, reason: 'Güç Artışı' };
    }
  }
  if (filter.keepIfPotentialUpgrade && equippedInSlot !== undefined) {
    if (!equippedInSlot || compareItemPotentialPct(item, equippedInSlot) > 0) {
      return { keep: true, autoLock, reason: 'Potansiyel Artış' };
    }
  }
  if (filter.keepSets && item.setId) return { keep: true, autoLock, reason: 'Set' };
  if (filter.keepGreaterAffix && item.affixes.some((a) => a.isGreater)) {
    return { keep: true, autoLock, reason: 'Büyük Efsun' };
  }
  if (filter.minKeepSockets > 0 && item.maxSockets >= filter.minKeepSockets) {
    return { keep: true, autoLock, reason: `${item.maxSockets} Soket` };
  }
  if (filter.minKeepQuality > 0 && (item.qualityPct ?? 100) >= filter.minKeepQuality) {
    return { keep: true, autoLock, reason: `K%${item.qualityPct}` };
  }

  const itemIdx = RARITY_ORDER.indexOf(item.rarity);
  const minIdx = RARITY_ORDER.indexOf(filter.minKeepRarity);
  if (itemIdx >= minIdx) {
    return { keep: true, autoLock };
  }
  return { keep: false, autoLock: false };
}

/**
 * Returns true when an unlocked bag item is strictly weaker than equipped
 * even after projecting matching upgrades, evolution, sockets, and aspect.
 */
export function isSafeWeakerSalvageCandidate(
  item: Item,
  equippedInSlot: Item | null | undefined
): boolean {
  if (item.locked) return false;
  if (!equippedInSlot) return false;
  if ((item.upgradeLevel ?? 0) > 0 || (item.evolutionTier ?? 0) > 0) return false;
  if (item.awakenedPerk) return false;
  // Protect higher K-tier items (e.g. K120 drop when wearing K60)
  if ((item.itemTier ?? 0) > (equippedInSlot.itemTier ?? 0) && (item.itemTier ?? 0) >= 60) {
    return false;
  }
  if (compareItemPowerPct(item, equippedInSlot) > 0) return false;
  if (compareItemPotentialPct(item, equippedInSlot) > 0) return false;
  return true;
}

// ============================================================
// 2. REAL-TIME DPS TRACKER TYPES
// ============================================================
export type DpsSourceKey =
  | 'hero_basic'
  | 'hero_skill'
  | 'hero_combo'
  | 'party'
  | 'pet'
  | 'bond_ult';

export const DPS_SOURCE_META: Record<DpsSourceKey, { label: string; color: string }> = {
  hero_basic: { label: 'Normal Saldırı', color: '#f59e0b' },
  hero_skill: { label: 'Aktif Yetenekler', color: '#38bdf8' },
  hero_combo: { label: 'Kombo / Rün / Aspect', color: '#c084fc' },
  party: { label: 'Grup Arkadaşları', color: '#10b981' },
  pet: { label: 'Yoldaş (Pet)', color: '#fb7185' },
  bond_ult: { label: 'Grup Bağı Ultisi', color: '#facc15' },
};

export interface DpsSnapshot {
  elapsedSec: number;
  totalDamage: number;
  peakHit: number;
  peakHitLabel: string;
  bySource: Record<DpsSourceKey, number>;
  bySkill: Record<string, { name: string; damage: number; hits: number; color: string }>;
  kills: number;
}

export function createEmptyDpsSnapshot(): DpsSnapshot {
  return {
    elapsedSec: 0,
    totalDamage: 0,
    peakHit: 0,
    peakHitLabel: '',
    bySource: {
      hero_basic: 0,
      hero_skill: 0,
      hero_combo: 0,
      party: 0,
      pet: 0,
      bond_ult: 0,
    },
    bySkill: {},
    kills: 0,
  };
}

// ============================================================
// 3. WEEKLY CHALLENGE RIFT (GERÇEK ISO HAFTAYA GÖRE DEĞİŞEN!)
// ============================================================
export interface WeeklyChallengeDef {
  weekKey: string;
  title: string;
  desc: string;
  color: string;
  playerDmgMult: number;
  skillDmgMult: number;
  critDmgBonus: number;
  atkSpeedMult: number;
  lifestealMult: number;
  enemyHpMult: number;
  enemyAtkMult: number;
  enemyArmorMult: number;
}

const WEEKLY_POOL: Omit<WeeklyChallengeDef, 'weekKey'>[] = [
  {
    title: 'Kızıl Kritik Haftası',
    desc: 'Kritik Hasar +%120, ancak Can Çalma %50 azalır ve düşmanlar +%25 Can kazanır.',
    color: '#ef4444',
    playerDmgMult: 1,
    skillDmgMult: 1,
    critDmgBonus: 120,
    atkSpeedMult: 1,
    lifestealMult: 0.5,
    enemyHpMult: 1.25,
    enemyAtkMult: 1.1,
    enemyArmorMult: 1,
  },
  {
    title: 'Büyü Fırtınası Haftası',
    desc: 'Yetenek Hasarı +%85! Ancak düşman zırhları +%40 ve saldırıları +%15 güçlenir.',
    color: '#38bdf8',
    playerDmgMult: 0.95,
    skillDmgMult: 1.85,
    critDmgBonus: 0,
    atkSpeedMult: 1,
    lifestealMult: 1,
    enemyHpMult: 1.15,
    enemyAtkMult: 1.15,
    enemyArmorMult: 1.4,
  },
  {
    title: 'Şimşek Temposu Haftası',
    desc: 'Saldırı Hızı +%45! Fakat boss ve canavarlar %30 daha dayanıklı.',
    color: '#facc15',
    playerDmgMult: 1.1,
    skillDmgMult: 1,
    critDmgBonus: 30,
    atkSpeedMult: 1.45,
    lifestealMult: 0.85,
    enemyHpMult: 1.3,
    enemyAtkMult: 1.12,
    enemyArmorMult: 1.1,
  },
  {
    title: 'Çelik İrade Haftası',
    desc: 'Tüm Hasar +%50 ve Can Çalma +%35! Ama düşman saldırıları +%35 tehlikeli.',
    color: '#a855f7',
    playerDmgMult: 1.5,
    skillDmgMult: 1.2,
    critDmgBonus: 0,
    atkSpeedMult: 1,
    lifestealMult: 1.35,
    enemyHpMult: 1.25,
    enemyAtkMult: 1.35,
    enemyArmorMult: 1.2,
  },
];

export function getCurrentIsoWeekKey(now = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getCurrentWeeklyChallenge(): WeeklyChallengeDef {
  const weekKey = getCurrentIsoWeekKey();
  const numeric = weekKey
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 0);
  const chosen = WEEKLY_POOL[numeric % WEEKLY_POOL.length];
  return { weekKey, ...chosen };
}

export function createWeeklyRiftEnemy(
  wave: number,
  floor: number,
  prestige: number,
  charPrestige: number,
  challenge: WeeklyChallengeDef
): EnemyEntity {
  const isBoss = wave % 3 === 0;
  const baseFloor = Math.max(15, floor) + (wave - 1) * 2;
  const tier = Math.floor(Math.max(prestige, charPrestige) / 10);
  const pHpMult = tier > 0 ? Math.pow(1.45, tier) : 1;
  const pAtkMult = tier > 0 ? Math.pow(1.28, tier) : 1;
  const scale = Math.pow(1.09, baseFloor - 1) * (1 + prestige * 0.28) * pHpMult;
  const maxHp = Math.round((isBoss ? 1400 : 480) * scale * challenge.enemyHpMult);

  return {
    id: `weekly-${wave}-${Date.now()}`,
    name: isBoss ? `Haftalık Muhafız D${wave}` : `Meydan Okuma Avcısı D${wave}`,
    title: challenge.title,
    isBoss,
    floor: Math.min(100, baseFloor),
    hp: maxHp,
    maxHp,
    attack: Math.round((isBoss ? 64 : 32) * Math.pow(1.06, baseFloor - 1) * pAtkMult * challenge.enemyAtkMult),
    armor: Math.round((isBoss ? 48 : 22) * Math.pow(1.04, baseFloor - 1) * challenge.enemyArmorMult),
    attackCooldown: isBoss ? 1.55 : 1.75,
    maxAttackCooldown: isBoss ? 1.55 : 1.75,
    color: challenge.color,
    kind: isBoss ? 'boss' : 'wraith',
    x: 82,
    hitFlash: 0,
    bleedStacks: 0,
    frozenTimer: 0,
    variant: isBoss ? 'normal' : 'elite',
    shield: isBoss ? Math.round(maxHp * 0.14) : 0,
    maxShield: isBoss ? Math.round(maxHp * 0.14) : 0,
  };
}

// ============================================================
// 4. WORLD BOSS (60 SANİYELİK HASAR REKORU SINAVI)
// ============================================================
export const WORLD_BOSS_DURATION_SEC = 60;

export const WORLD_BOSS_TIERS = [
  { id: 'bronze', label: 'Bronz', minDmg: 10_000, color: '#d97706', gold: 20_000, powder: 10, frag: 2, chests: 1, essence: 0 },
  { id: 'silver', label: 'Gümüş', minDmg: 60_000, color: '#cbd5e1', gold: 65_000, powder: 25, frag: 5, chests: 2, essence: 1 },
  { id: 'gold', label: 'Altın', minDmg: 250_000, color: '#facc15', gold: 180_000, powder: 50, frag: 12, chests: 3, essence: 2 },
  { id: 'diamond', label: 'Elmas', minDmg: 1_000_000, color: '#38bdf8', gold: 450_000, powder: 95, frag: 25, chests: 4, essence: 4 },
  { id: 'mythic', label: 'Mitik', minDmg: 5_000_000, color: '#f43f5e', gold: 1_200_000, powder: 180, frag: 50, chests: 6, essence: 8 },
] as const;

export interface WorldBossTierReward {
  id: string;
  label: string;
  minDmg: number;
  color: string;
  gold: number;
  powder: number;
  frag: number;
  chests: number;
  essence: number;
}

export function getWorldBossRewardTier(totalDmg: number): WorldBossTierReward | null {
  if (!Number.isFinite(totalDmg) || totalDmg < WORLD_BOSS_TIERS[0].minDmg) return null;
  let best: WorldBossTierReward | null = null;
  for (const t of WORLD_BOSS_TIERS) {
    if (totalDmg >= t.minDmg) best = t;
  }
  if (totalDmg < 25_000_000) return best;
  // Infinite logarithmic tiers past Mitik (every 10x damage = +1 Cosmic Rank!)
  const extraSteps = Math.max(0, Math.floor(Math.log10(totalDmg / 5_000_000)));
  const named = ['S', 'SS', 'SSS', 'X', 'Ω'];
  const label =
    extraSteps <= named.length
      ? `${named[extraSteps - 1]}`
      : `Kozmik ${extraSteps - named.length}`;
  const goldMult = Math.pow(3.2, Math.min(extraSteps, 18));
  return {
    id: `cosmic_${extraSteps}`,
    label,
    minDmg: 5_000_000 * Math.pow(10, extraSteps),
    color: extraSteps >= 5 ? '#fde047' : extraSteps >= 3 ? '#e879f9' : '#22d3ee',
    gold: Math.round(1_200_000 * goldMult),
    powder: Math.round(180 + extraSteps * 140),
    frag: Math.round(50 + extraSteps * 45),
    chests: Math.min(25, 6 + extraSteps * 2),
    essence: Math.round(8 + extraSteps * 6),
  };
}

export function createWorldBossEnemy(floor: number, prestige: number, charPrestige: number): EnemyEntity {
  const megaHp = 999_999_999_999;
  const baseFloor = Math.max(25, floor);
  const tier = Math.floor(Math.max(prestige, charPrestige) / 10);
  const pAtkMult = tier > 0 ? Math.pow(1.22, tier) : 1;
  return {
    id: `world-boss-${Date.now()}`,
    name: 'Kadim Felankor (Dünya Bossu)',
    title: '60 Saniyede Maksimum Hasar Vur!',
    isBoss: true,
    floor: Math.min(100, baseFloor),
    hp: megaHp,
    maxHp: megaHp,
    attack: Math.round(38 * Math.pow(1.055, baseFloor - 1) * pAtkMult),
    armor: Math.round(32 + baseFloor * 1.1),
    attackCooldown: 1.9,
    maxAttackCooldown: 1.9,
    color: '#f43f5e',
    kind: 'boss',
    x: 79,
    hitFlash: 0,
    bleedStacks: 0,
    frozenTimer: 0,
    variant: 'normal',
  };
}

// ============================================================
// 5. RANDOM RISK-REWARD EVENT ROOMS (KAT ARASI OLAY ODALARI)
// ============================================================
export type EventRoomId =
  | 'blood_altar'
  | 'twin_treasure'
  | 'wandering_alchemist'
  | 'gambler_shrine'
  | 'ancient_blacksmith'
  | 'soul_well'
  | 'cursed_library'
  | 'minion_ambush';

export interface EventRoomChoice {
  id: string;
  label: string;
  riskText: string;
  rewardText: string;
  accent: string;
}

export interface EventRoomDef {
  id: EventRoomId;
  title: string;
  desc: string;
  color: string;
  choices: EventRoomChoice[];
}

export const EVENT_ROOMS: EventRoomDef[] = [
  {
    id: 'blood_altar',
    title: 'Lanetli Kan Sunağı',
    desc: 'Antik taş sunak senin kanını istiyor. Cesaretin kadar ödül alırsın.',
    color: '#ef4444',
    choices: [
      {
        id: 'sacrifice',
        label: 'Kan Feda Et (-%40 Can)',
        riskText: 'Anlık canının %40’ını kaybedersin',
        rewardText: '+3 Kadim Parça, +15 Efsun Tozu ve +1 Sandık',
        accent: '#ef4444',
      },
      {
        id: 'pray',
        label: 'Sessizce Dua Et (Güvenli)',
        riskText: 'Risk yok',
        rewardText: 'Canın tamamen dolar ve biraz altın kazanırsın',
        accent: '#10b981',
      },
    ],
  },
  {
    id: 'twin_treasure',
    title: 'Çifte Hazine Odası',
    desc: 'Önünde biri sakin parlayan, diğeri kıvılcımlar saçan iki antik sandık duruyor.',
    color: '#f59e0b',
    choices: [
      {
        id: 'safe_chest',
        label: 'Güvenli Sandığı Aç',
        riskText: 'Risk yok',
        rewardText: 'Garanti +1 Hazine Sandığı ve +1 Yüksek Taş',
        accent: '#38bdf8',
      },
      {
        id: 'trapped_chest',
        label: 'Tuzaklı Kasayı Zorla',
        riskText: '%35 ihtimalle tuzak patlar (-%35 Can)',
        rewardText: 'Efsanevi/Mitik şanslı eşya + bol Altın + +2 Taş',
        accent: '#f59e0b',
      },
    ],
  },
  {
    id: 'wandering_alchemist',
    title: 'Gezgin Simyacı',
    desc: 'Gizemli bir simyacı nadir şişelerini önüne seriyor.',
    color: '#a855f7',
    choices: [
      {
        id: 'buy_bundle',
        label: 'Simya Kesesi Al (15.000 Altın)',
        riskText: '15.000 Altın harcarsın',
        rewardText: '+2 Araştırmacı Özütü, +2 Cor Draconis ve +1 Monster Stone',
        accent: '#a855f7',
      },
      {
        id: 'trade_dust',
        label: 'Takas İste (Ücretsiz)',
        riskText: 'Risk yok',
        rewardText: '+10 Büyü Özü ve +15 Efsun Tozu',
        accent: '#10b981',
      },
    ],
  },
  {
    id: 'gambler_shrine',
    title: 'Kader & Kumar Sunağı',
    desc: 'Kader zarları dönüyor. Ya büyük vurursun ya da biraz altın bırakırsın.',
    color: '#ec4899',
    choices: [
      {
        id: 'high_stakes',
        label: 'Büyük Zar At (%55 Şans)',
        riskText: 'Kaybedersen mevcut altının %12’sini kaybedersin',
        rewardText: 'Kazanırsan +1 Kader Özü, +4 Kadim Parça ve +%25 Altın!',
        accent: '#ec4899',
      },
      {
        id: 'walk_away',
        label: 'Masadan Kalk (Güvenli)',
        riskText: 'Risk yok',
        rewardText: '+1 Zindan Bileti (limit uygunsa) veya +15 Demir Külçesi',
        accent: '#94a3b8',
      },
    ],
  },
  {
    id: 'ancient_blacksmith',
    title: 'Kadim Demirci',
    desc: 'Unutulmuş bir usta çekiçini kaldırdı. Kuşandığın eşyalardan birine ücretsiz dokunabilir!',
    color: '#f97316',
    choices: [
      {
        id: 'free_upgrade',
        label: 'Cesur Dövüş (+1 / +2 Şans)',
        riskText: '%25 ihtimalle başarısız olur ama eşya kırılmaz',
        rewardText: 'Başarılıysa kuşanılı bir eşya +1 veya +2 seviye yükselir!',
        accent: '#f97316',
      },
      {
        id: 'take_ingots',
        label: 'Malzeme İste (Güvenli)',
        riskText: 'Risk yok',
        rewardText: '+25 Demir Külçesi, +18 Gölge Derisi ve +15 Efsun Tozu',
        accent: '#38bdf8',
      },
    ],
  },
  {
    id: 'soul_well',
    title: 'Ruh Kuyusu',
    desc: 'Kuyunun dibinden biyolog ve ejderha simyası enerjisi taşıyor.',
    color: '#2dd4bf',
    choices: [
      {
        id: 'harvest_bio',
        label: 'Biyolog Özü Çek',
        riskText: 'Risk yok',
        rewardText: '+3 Araştırmacı Özütü ve mevcut Biyolog görevine +2 malzeme!',
        accent: '#2dd4bf',
      },
      {
        id: 'harvest_dragon',
        label: 'Ejderha Ruhu Çek',
        riskText: 'Risk yok',
        rewardText: '+4 Cor Draconis ve +10 Büyü Özü',
        accent: '#a855f7',
      },
    ],
  },
  {
    id: 'cursed_library',
    title: 'Lanetli Kütüphane',
    desc: 'Fısıldayan raflarda kadim Aspect ve yetenek parşömenleri parlıyor.',
    color: '#8b5cf6',
    choices: [
      {
        id: 'read_aspect',
        label: 'Yasaklı Aspect Kitabı Oku',
        riskText: 'Anlık canının %20’sini kaybedersin',
        rewardText: 'Rastgele 1 Aspect kademesini +1 yükseltir (veya açar)!',
        accent: '#8b5cf6',
      },
      {
        id: 'study_scrolls',
        label: 'Güvenli Notları Topla',
        riskText: 'Risk yok',
        rewardText: '+20 Efsun Tozu ve +4 Kadim Parça',
        accent: '#10b981',
      },
    ],
  },
  {
    id: 'minion_ambush',
    title: 'Minyon Pusu Odası',
    desc: 'Her köşeden küçük ganimet taşıyıcıları fırlıyor! Hızlı davranıp toplayabilirsin.',
    color: '#eab308',
    choices: [
      {
        id: 'rush_all',
        label: 'Tümünü Avla (Malzeme Yağmuru)',
        riskText: 'Anlık canının %25’ini kaybedersin',
        rewardText: 'Büyük malzeme yağmuru (+35 Demir, +25 Toz, +6 Kadim Parça) + Altın!',
        accent: '#eab308',
      },
      {
        id: 'ambush_safe',
        label: 'Kenardan Yağmala',
        riskText: 'Risk yok',
        rewardText: '+1 Hazine Sandığı ve +1 Monster Stone',
        accent: '#94a3b8',
      },
    ],
  },
];

export function rollRandomEventRoom(): EventRoomDef {
  return EVENT_ROOMS[Math.floor(Math.random() * EVENT_ROOMS.length)];
}

// ============================================================
// 7. COLLECTION SHOWCASE (KOLEKSİYON VİTRİNİ)
// ============================================================
export interface CollectionBucket {
  id: string;
  label: string;
  owned: number;
  total: number;
  pct: number;
  color: string;
}

export interface CollectionProgress {
  buckets: CollectionBucket[];
  overallPct: number;
  milestoneBonusDmgPct: number;
  milestoneBonusGoldPct: number;
  activeTier: 0 | 25 | 50 | 75 | 100;
}

export function computeCollectionProgress(player: PlayerProgress): CollectionProgress {
  const uniqueTotal = Object.keys(UNIQUE_ACCESSORY_DEFS).length;
  const uniqueOwned = new Set((player.uniqueAccessories ?? []).map((u) => u.kind)).size;

  const setTotal = ITEM_SET_ORDER.length;
  const seenSets = new Set<string>(player.seenSetIds ?? []);
  for (const it of Object.values(player.equipment)) if (it?.setId) seenSets.add(it.setId);
  for (const it of player.inventory) if (it.setId) seenSets.add(it.setId);
  const setOwned = ITEM_SET_ORDER.filter((id) => seenSets.has(id)).length;

  const aspectTotal = Object.keys(ASPECT_DEFS).length;
  const aspectOwned = Object.values(player.unlockedAspects ?? {}).filter((lv) => (lv ?? 0) > 0).length;

  const relicTotal = Object.keys(RELIC_DEFS).length;
  const relicOwned = new Set(player.relics ?? []).size;

  const petTotal = Object.keys(PET_DEFS).length;
  const petOwned = Object.values(player.pets ?? {}).filter((lv) => (lv ?? 0) > 0).length;

  const titleTotal = Object.keys(TITLE_DEFS).length;
  const titleOwned = new Set(player.unlockedTitles ?? []).size;

  const mk = (id: string, label: string, owned: number, total: number, color: string): CollectionBucket => ({
    id,
    label,
    owned: Math.min(total, owned),
    total,
    pct: total > 0 ? Math.min(100, Math.round((Math.min(total, owned) / total) * 100)) : 0,
    color,
  });

  const buckets: CollectionBucket[] = [
    mk('uniques', 'Unique Takılar', uniqueOwned, uniqueTotal, '#f59e0b'),
    mk('sets', 'Eşya Setleri', setOwned, setTotal, '#10b981'),
    mk('aspects', 'Aspect Kodeksi', aspectOwned, aspectTotal, '#c084fc'),
    mk('relics', 'Kalıntılar (Relic)', relicOwned, relicTotal, '#38bdf8'),
    mk('pets', 'Yoldaşlar (Pet)', petOwned, petTotal, '#fb7185'),
    mk('titles', 'Unvanlar', titleOwned, titleTotal, '#facc15'),
  ];

  const sumOwned = buckets.reduce((a, b) => a + b.owned, 0);
  const sumTotal = Math.max(1, buckets.reduce((a, b) => a + b.total, 0));
  const overallPct = Math.round((sumOwned / sumTotal) * 100);

  const activeTier: 0 | 25 | 50 | 75 | 100 =
    overallPct >= 100 ? 100 : overallPct >= 75 ? 75 : overallPct >= 50 ? 50 : overallPct >= 25 ? 25 : 0;

  return {
    buckets,
    overallPct,
    activeTier,
    milestoneBonusDmgPct:
      activeTier === 100 ? 30 : activeTier === 75 ? 18 : activeTier === 50 ? 10 : activeTier === 25 ? 4 : 0,
    milestoneBonusGoldPct:
      activeTier === 100 ? 40 : activeTier === 75 ? 25 : activeTier === 50 ? 15 : activeTier === 25 ? 6 : 0,
  };
}

// ============================================================
// 8. DAILY 3 MINI GOALS (UTC TARİH BAZLI GÜNLÜK HEDEFLER)
// ============================================================
export interface DailyGoalDef {
  id: 'kills' | 'bosses' | 'upgrades';
  label: string;
  target: number;
  rewardText: string;
  gold: number;
  powder: number;
  frag: number;
  essence: number;
  chests: number;
}

export const DAILY_GOAL_DEFS: DailyGoalDef[] = [
  {
    id: 'kills',
    label: '50 Canavar Avla',
    target: 50,
    rewardText: '+25.000 Altın, +15 Efsun Tozu, +1 Sandık',
    gold: 25_000,
    powder: 15,
    frag: 0,
    essence: 0,
    chests: 1,
  },
  {
    id: 'bosses',
    label: '5 Boss Yen',
    target: 5,
    rewardText: '+4 Kadim Parça, +1 Kader Özü, +1 Sandık',
    gold: 0,
    powder: 0,
    frag: 4,
    essence: 1,
    chests: 1,
  },
  {
    id: 'upgrades',
    label: '3 Eşya Yükselt / Döv',
    target: 3,
    rewardText: '+20 Efsun Tozu, +3 Kadim Parça',
    gold: 0,
    powder: 20,
    frag: 3,
    essence: 0,
    chests: 0,
  },
];

export function getCurrentUtcDateKey(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(
    now.getUTCDate()
  ).padStart(2, '0')}`;
}

export function createDailyGoalsState(dateKey = getCurrentUtcDateKey(), streak = 0): DailyGoalsState {
  return {
    dateKey,
    kills: 0,
    bosses: 0,
    upgrades: 0,
    claimed: [],
    streak,
  };
}

export function ensureDailyGoalsFresh(cur?: DailyGoalsState): DailyGoalsState {
  const today = getCurrentUtcDateKey();
  if (!cur || cur.dateKey !== today) {
    const yesterday = getCurrentUtcDateKey(new Date(Date.now() - 86400000));
    const keepStreak = cur?.dateKey === yesterday && (cur.claimed?.length ?? 0) >= 3 ? (cur.streak ?? 0) : 0;
    return createDailyGoalsState(today, keepStreak);
  }
  return cur;
}

// ============================================================
// 6. BUILD PRESET SHARE CODE (ZY2:...)
// ============================================================
export function encodeBuildShareCode(preset: BuildPreset, meta: { heroClass: string; level: number; floor: number }): string {
  const payload = {
    v: 2,
    n: preset.name,
    c: meta.heroClass,
    lv: meta.level,
    fl: meta.floor,
    sr: preset.skillRanks,
    sm: preset.skillMastery ?? {},
    t: preset.activeTactics ?? [],
    cu: preset.activeCurses ?? [],
    pet: preset.activePetId ?? null,
    ti: preset.activeTitle ?? null,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `ZY2:${btoa(bin)}`;
}

export interface DecodedBuildShare {
  name: string;
  heroClass: string;
  level: number;
  floor: number;
  skillRanks: Record<string, number>;
  skillMastery: Record<string, number>;
  activeTactics: string[];
  activeCurses: string[];
  activePetId: string | null;
  activeTitle: string | null;
}

export function decodeBuildShareCode(code: string): DecodedBuildShare | null {
  try {
    const clean = code.trim();
    if (!clean.startsWith('ZY2:')) return null;
    const bin = atob(clean.slice(4));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const raw = JSON.parse(new TextDecoder().decode(bytes));
    if (!raw || typeof raw !== 'object' || raw.v !== 2) return null;
    return {
      name: String(raw.n || 'Paylaşılan Build').slice(0, 32),
      heroClass: String(raw.c || 'warrior'),
      level: Number(raw.lv || 1),
      floor: Number(raw.fl || 1),
      skillRanks: raw.sr && typeof raw.sr === 'object' ? raw.sr : {},
      skillMastery: raw.sm && typeof raw.sm === 'object' ? raw.sm : {},
      activeTactics: Array.isArray(raw.t) ? raw.t : [],
      activeCurses: Array.isArray(raw.cu) ? raw.cu : [],
      activePetId: raw.pet ? String(raw.pet) : null,
      activeTitle: raw.ti ? String(raw.ti) : null,
    };
  } catch {
    return null;
  }
}

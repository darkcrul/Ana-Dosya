import {
  BountyQuest,
  BountyQuestKind,
  CombatStatKey,
  OfflineRewardSummary,
  PetId,
  PlayerProgress,
  SpecialDungeonMode,
} from '../types/game';
import { getDungeonTierMults } from './v5Systems';
import { computeSpec2Totals } from '../utils/spec2Engine';

export const PET_MAX_LEVEL = 200;
export const MAX_DUNGEON_TICKETS = 20;
export const TICKET_REGEN_MS = 15 * 60 * 1000; // 1 ticket every 15 minutes

export interface PetDef {
  id: PetId;
  name: string;
  role: string;
  color: string;
  unlockCost: number;
  baseFeedCost: number;
  costGrowth: number;
  bonuses: Array<{ stat: CombatStatKey; baseAtLv1: number; perLevel: number }>;
  hpRegenPctPerSec: number; // small passive heal
}

export const PET_ORDER: PetId[] = ['fox', 'owl', 'dragon', 'cat'];

export const PET_DEFS: Record<PetId, PetDef> = {
  fox: {
    id: 'fox',
    name: 'Ateş Tilkisi',
    role: 'Saldırı & Hız Yoldaşı',
    color: '#f97316',
    unlockCost: 12_000,
    baseFeedCost: 1_200,
    costGrowth: 1.11,
    bonuses: [
      { stat: 'bonusDamagePct', baseAtLv1: 6, perLevel: 0.7 },
      { stat: 'attackSpeedPct', baseAtLv1: 4, perLevel: 0.35 },
    ],
    hpRegenPctPerSec: 0.002,
  },
  owl: {
    id: 'owl',
    name: 'Buz Baykuşu',
    role: 'Bilgelik & Zırh Yoldaşı',
    color: '#38bdf8',
    unlockCost: 14_000,
    baseFeedCost: 1_350,
    costGrowth: 1.11,
    bonuses: [
      { stat: 'expBonusPct', baseAtLv1: 12, perLevel: 1.2 },
      { stat: 'armorFlat', baseAtLv1: 18, perLevel: 5 },
    ],
    hpRegenPctPerSec: 0.0035,
  },
  dragon: {
    id: 'dragon',
    name: 'Altın Ejdercik',
    role: 'Hazine & Kritik Yoldaşı',
    color: '#facc15',
    unlockCost: 22_000,
    baseFeedCost: 1_800,
    costGrowth: 1.12,
    bonuses: [
      { stat: 'goldBonusPct', baseAtLv1: 16, perLevel: 1.5 },
      { stat: 'critDamage', baseAtLv1: 12, perLevel: 1.3 },
    ],
    hpRegenPctPerSec: 0.0025,
  },
  cat: {
    id: 'cat',
    name: 'Hiçlik Kedisi',
    role: 'Şans & Yaşam Yoldaşı',
    color: '#c084fc',
    unlockCost: 28_000,
    baseFeedCost: 2_100,
    costGrowth: 1.12,
    bonuses: [
      { stat: 'itemDropPct', baseAtLv1: 14, perLevel: 1.2 },
      { stat: 'lifestealPct', baseAtLv1: 0.8, perLevel: 0.1 },
    ],
    hpRegenPctPerSec: 0.005,
  },
};

export function getPetBonusValue(
  b: { stat: CombatStatKey; baseAtLv1: number; perLevel: number },
  level: number
): number {
  if (level <= 0) return 0;
  const val = b.baseAtLv1 + (level - 1) * b.perLevel;
  const dec = b.stat === 'lifestealPct' || b.stat === 'critChance' || b.stat === 'dodgePct';
  return dec ? Number(val.toFixed(1)) : Math.round(val);
}

export function getPetFeedCost(def: PetDef, currentLevel: number): number {
  if (currentLevel <= 0) return def.unlockCost;
  return Math.round(def.baseFeedCost * Math.pow(def.costGrowth, currentLevel - 1));
}

export interface SpecialDungeonDef {
  id: SpecialDungeonMode;
  name: string;
  desc: string;
  waves: number;
  color: string;
  border: string;
  bg: string;
  rewardSummary: string;
  ticketCost: number;
}

export const SPECIAL_DUNGEON_ORDER: SpecialDungeonMode[] = [
  'gold_cave',
  'stone_rift',
  'boss_rush',
];

export const SPECIAL_DUNGEON_DEFS: Record<SpecialDungeonMode, SpecialDungeonDef> = {
  gold_cave: {
    id: 'gold_cave',
    name: 'Altın Mağarası',
    desc: 'Düşük hasarlı düşmanlar, dev altın yağmuru!',
    waves: 5,
    color: '#fbbf24',
    border: 'border-amber-500/45',
    bg: 'bg-amber-950/25',
    rewardSummary: 'Büyük Altın Ödülü + Demir',
    ticketCost: 1,
  },
  stone_rift: {
    id: 'stone_rift',
    name: 'Taş & Efsun Yarığı',
    desc: 'Rün taşları ve efsun tozu dolu kadim geçit.',
    waves: 5,
    color: '#38bdf8',
    border: 'border-sky-500/45',
    bg: 'bg-sky-950/25',
    rewardSummary: 'Garanti Taş + Efsun Tozu + Büyü Özü',
    ticketCost: 1,
  },
  boss_rush: {
    id: 'boss_rush',
    name: 'Boss Rush',
    desc: 'Arka arkaya 3 güçlü Boss ile nefes kesen mücadele.',
    waves: 3,
    color: '#f43f5e',
    border: 'border-rose-500/45',
    bg: 'bg-rose-950/25',
    rewardSummary: 'Kader Özü + Boss Sandığı + Efsanevi Şans',
    ticketCost: 1,
  },
  endless_tower: {
    id: 'endless_tower',
    name: 'Kadim Kule (Sonsuz)',
    desc: 'Bilet harcamadan sonsuz tırmanış; her 5 katta kalıcı bonus!',
    waves: 9999,
    color: '#c084fc',
    border: 'border-purple-500/45',
    bg: 'bg-purple-950/25',
    rewardSummary: 'Kalıcı +%2 Hasar / +%1.5 Can (her 5 kat) + Taş & Sandık',
    ticketCost: 0,
  },
  endless_boss_rush: {
    id: 'endless_boss_rush',
    name: 'Sonsuz Boss Rush',
    desc: 'Bilet harcamadan arka arkaya güçlenen boss dalgaları ve kişisel rekorlar!',
    waves: 9999,
    color: '#fb923c',
    border: 'border-orange-500/45',
    bg: 'bg-orange-950/25',
    rewardSummary: 'Her 5 dalgada +2 Kader Özü, +1 Sandık, +3 Cor Draconis ve Yüksek Taş',
    ticketCost: 0,
  },
  chaos_stone: {
    id: 'chaos_stone',
    name: 'Kaos Taşı İstila (KO)',
    desc: 'Taşı kır → 3 rastgele Mini-Boss fırlar! Unique takı yağmuru.',
    waves: 4,
    color: '#a855f7',
    border: 'border-purple-500/50',
    bg: 'bg-purple-950/30',
    rewardSummary: 'Garanti Old Unique Takı + Cor Draconis + Araştırmacı Özütü',
    ticketCost: 0,
  },
  monster_stone: {
    id: 'monster_stone',
    name: 'Monster Stone (KO)',
    desc: 'Kısa özel av zindanı; sonunda garanti Old Unique takı!',
    waves: 4,
    color: '#38bdf8',
    border: 'border-sky-500/50',
    bg: 'bg-sky-950/30',
    rewardSummary: 'Garanti Old Unique Takı + Cor Draconis + Yüksek EXP',
    ticketCost: 0,
  },
  weekly_rift: {
    id: 'weekly_rift',
    name: 'Haftalık Yarık (V2)',
    desc: 'Her hafta değişen kurallarla sonsuz meydan okuma zindanı.',
    waves: 9999,
    color: '#f59e0b',
    border: 'border-amber-500/50',
    bg: 'bg-amber-950/25',
    rewardSummary: 'Her 3. dalgada Sandık + Kadim Parça + Kader Özü',
    ticketCost: 0,
  },
  world_boss: {
    id: 'world_boss',
    name: 'Dünya Bossu (V2)',
    desc: '60 saniyede ölümsüz dev bossa maksimum hasarı vur!',
    waves: 1,
    color: '#f43f5e',
    border: 'border-rose-500/50',
    bg: 'bg-rose-950/25',
    rewardSummary: 'Hasar kademesine göre Bronz → Mitik ödül sandıkları',
    ticketCost: 0,
  },
};

export const ELITE_AFFIX_META = {
  vampire: { label: 'Vampir', color: '#ef4444', desc: 'Saldırılarında can yeniler.' },
  shielded: { label: 'Kalkanlı', color: '#38bdf8', desc: 'Başlangıçta enerji kalkanı taşır.' },
  poison: { label: 'Zehirli', color: '#22c55e', desc: 'Ekstra hasar verir.' },
  swift: { label: 'Çevik', color: '#facc15', desc: 'Daha hızlı saldırır.' },
} as const;

let questSeq = 0;

export function generateBountyQuest(
  floor: number,
  prestige: number,
  forcedKind?: BountyQuestKind
): BountyQuest {
  const pool: BountyQuestKind[] = ['kills', 'bosses', 'fuse', 'upgrade', 'elites'];
  const kind = forcedKind ?? pool[Math.floor(Math.random() * pool.length)];
  const pScale = Math.pow(1.45, Math.min(12, prestige));
  const fScale = 1 + floor * 0.08;
  const goldBase = Math.round(650 * fScale * pScale);
  const id = `bq-${Date.now()}-${++questSeq}-${Math.random().toString(36).slice(2, 6)}`;

  if (kind === 'kills') {
    return {
      id,
      kind,
      title: '25 Düşman Avla',
      target: 25,
      progress: 0,
      rewardGold: goldBase,
      rewardPowder: 4,
      rewardFragment: 0,
      rewardEssence: 0,
      rewardTickets: 1,
    };
  }
  if (kind === 'bosses') {
    return {
      id,
      kind,
      title: '2 Boss Yen',
      target: 2,
      progress: 0,
      rewardGold: Math.round(goldBase * 1.6),
      rewardPowder: 6,
      rewardFragment: 2,
      rewardEssence: 1,
      rewardTickets: 1,
    };
  }
  if (kind === 'elites') {
    return {
      id,
      kind,
      title: '3 Elit veya Goblin Avla',
      target: 3,
      progress: 0,
      rewardGold: Math.round(goldBase * 1.4),
      rewardPowder: 6,
      rewardFragment: 1,
      rewardEssence: 0,
      rewardTickets: 1,
    };
  }
  if (kind === 'fuse') {
    return {
      id,
      kind,
      title: '3 Taş Birleştir',
      target: 3,
      progress: 0,
      rewardGold: Math.round(goldBase * 1.2),
      rewardPowder: 8,
      rewardFragment: 1,
      rewardEssence: 0,
      rewardTickets: 1,
    };
  }
  return {
    id,
    kind,
    title: '2 Eşya Yükselt (+Bas)',
    target: 2,
    progress: 0,
    rewardGold: Math.round(goldBase * 1.1),
    rewardPowder: 7,
    rewardFragment: 1,
    rewardEssence: 0,
    rewardTickets: 0,
  };
}

export function createInitialBounties(floor = 1, prestige = 0): BountyQuest[] {
  return [
    generateBountyQuest(floor, prestige, 'kills'),
    generateBountyQuest(floor, prestige, 'bosses'),
    generateBountyQuest(floor, prestige, 'fuse'),
  ];
}

export function computeOfflineReward(
  player: PlayerProgress,
  elapsedSec: number,
  diffGoldMult: number,
  diffExpMult: number,
  diffMatMult: number
): OfflineRewardSummary | null {
  const clamped = Math.min(12 * 3600, Math.floor(elapsedSec));
  if (clamped < 60) return null;

  const mins = clamped / 60;
  const f = Math.max(1, player.currentFloor);
  const dtMults = getDungeonTierMults(player.dungeonTier);
  const pMult = Math.pow(1.5, player.prestige);
  const partyMult = 1 + (player.party?.length ?? 0) * 0.12;
  const petLv = player.activePetId ? player.pets?.[player.activePetId] ?? 0 : 0;
  const petBoost = 1 + petLv * 0.015;

  const killsPerMin = 4.5;
  const totalEstKills = mins * killsPerMin;

  const goldPerKill = (10 + f * 5.2 + Math.pow(f, 1.3) * 1.0) * pMult * diffGoldMult * dtMults.goldMult;
  const expPerKill = (16 + f * 10 + Math.pow(f, 1.45) * 1.4) * pMult * diffExpMult * dtMults.expMult;

  const spec2T = computeSpec2Totals(player);
  const specGoldMult = 1 + spec2T.goldPct / 100;
  const specExpMult = 1 + spec2T.expPct / 100;

  const efficiency = 0.55; // Idle efficiency so active play stays rewarding
  const gold = Math.max(25, Math.round(totalEstKills * goldPerKill * partyMult * petBoost * specGoldMult * efficiency));
  const exp = Math.max(25, Math.round(totalEstKills * expPerKill * partyMult * petBoost * specExpMult * efficiency));
  const ironOre = Math.max(1, Math.round(mins * 0.45 * diffMatMult * dtMults.matMult));
  const enchantPowder = Math.max(1, Math.round(mins * 0.32 * diffMatMult * dtMults.matMult));
  const ancientFragment = f >= 40 && mins >= 20 ? Math.max(1, Math.round((mins / 45) * diffMatMult * dtMults.matMult)) : 0;
  const runeShards = Math.max(1, Math.round((mins / 10) * (1 + dtMults.tier * 0.35)));

  return { elapsedSec: clamped, gold, exp, ironOre, enchantPowder, ancientFragment, runeShards };
}

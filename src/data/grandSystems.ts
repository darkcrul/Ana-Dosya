import {
  BlackMarketOffer,
  ComputedStats,
  DungeonDoorOption,
  EnemyEntity,
  EquipSlot,
  HeroClass,
  Item,
  MaterialId,
  PetId,
  PlayerProgress,
  TacticId,
  TitleId,
} from '../types/game';
import { generateItem, generateStone } from './itemsAndStones';

// 1. Kadim Kule (Endless Tower)
export function getTowerPermanentBonus(highestTowerFloor = 0): {
  milestones: number;
  damagePct: number;
  hpPct: number;
} {
  const milestones = Math.floor(Math.max(0, highestTowerFloor) / 5);
  return {
    milestones,
    damagePct: milestones * 2,
    hpPct: Number((milestones * 1.5).toFixed(1)),
  };
}

export function createTowerEnemy(
  towerFloor: number,
  prestige: number,
  charPrestige: number
): EnemyEntity {
  const isBoss = towerFloor % 5 === 0;
  const tier = Math.floor(Math.max(prestige, charPrestige) / 10);
  const pHpMult = tier > 0 ? Math.pow(1.45, tier) : 1;
  const pAtkMult = tier > 0 ? Math.pow(1.28, tier) : 1;
  const pArmorMult = tier > 0 ? Math.pow(1.22, tier) : 1;
  const scale = Math.pow(1.13, Math.max(0, towerFloor - 1)) * (1 + prestige * 0.25) * pHpMult;
  const bossNames = ['Kule Bekçisi', 'Rün Devi', 'Gölge Titanı', 'Yıldız Ejderi', 'Zaman Hükümdarı'];
  const mobNames = ['Kule Şövalyesi', 'Taş Muhafız', 'Alev Ruhu', 'Buz Nöbetçisi', 'Boşluk Avcısı'];
  const pool = isBoss ? bossNames : mobNames;
  const name = pool[(towerFloor - 1) % pool.length];

  const maxHp = Math.round((isBoss ? 1400 : 420) * scale);
  const attack = Math.round((isBoss ? 72 : 34) * Math.pow(1.09, Math.max(0, towerFloor - 1)) * (1 + prestige * 0.15) * pAtkMult);
  const armor = Math.round((isBoss ? 55 : 22) * Math.pow(1.06, Math.max(0, towerFloor - 1)) * pArmorMult);

  return {
    id: `tower-${towerFloor}-${Date.now()}`,
    name: `${name} (Kule ${towerFloor})`,
    title: isBoss ? 'Kadim Kule Bossu' : 'Sonsuz Kule Muhafızı',
    isBoss,
    floor: Math.min(100, Math.max(1, towerFloor)),
    hp: maxHp,
    maxHp,
    attack,
    armor,
    attackCooldown: isBoss ? 1.55 : 1.75,
    maxAttackCooldown: isBoss ? 1.55 : 1.75,
    color: isBoss ? '#c084fc' : '#38bdf8',
    kind: isBoss ? 'boss' : towerFloor % 3 === 0 ? 'golem' : 'wraith',
    x: 82,
    hitFlash: 0,
    bleedStacks: 0,
    frozenTimer: 0,
    variant: isBoss ? 'normal' : 'elite',
    shield: isBoss ? Math.round(maxHp * 0.18) : 0,
    maxShield: isBoss ? Math.round(maxHp * 0.18) : 0,
  };
}

// 2. Ruh Aynası / Yuva Ustalığı (Slot Mastery)
export const MAX_SLOT_MASTERY_LEVEL = 100;

export function getSlotMasteryXpNeeded(level: number): number {
  return Math.round(100 + level * 85 + Math.pow(level, 1.5) * 35);
}

export function getItemAbsorbXp(item: Item): number {
  const rarMult =
    item.rarity === 'mythic' ? 3.5 : item.rarity === 'legendary' ? 2.4 : item.rarity === 'epic' ? 1.6 : item.rarity === 'rare' ? 1.1 : 0.6;
  const base = 30 + item.itemLevel * 2 + item.upgradeLevel * 38 + (item.evolutionTier ?? 0) * 260;
  return Math.max(15, Math.round(base * rarMult));
}

export function getSlotMasteryBonusPct(level = 0): number {
  return Math.max(0, Math.min(MAX_SLOT_MASTERY_LEVEL, level)) * 3;
}

// 3. Zindan Rastgele Kapıları (Dungeon Mystery Doors & Risk/Reward Gates)
export function generateDungeonDoors(floor: number, prestige: number): DungeonDoorOption[] {
  const now = Date.now();
  const riskRewardPool: DungeonDoorOption[] = [
    {
      id: `door-cursed-${now}`,
      kind: 'cursed_loot',
      title: 'Lanetli Ganimet Odası',
      desc: 'Sonraki boss +%60 Can & +%35 Hasar kazanır; yenince Kademe+1 garantili Kadim/Efsanevi eşya + 2 Sandık!',
      costText: 'Yüksek Risk · x2 Ödül',
    },
    {
      id: `door-shrine-${now}`,
      kind: 'blessing_shrine',
      title: 'Kutsama Sunağı',
      desc: 'Anında full Can/MP + 90sn (+%40 Hasar, +%50 Altın/EXP) + tüm uykudaki eşyalara +1 Uyanış ilerlemesi!',
    },
    {
      id: `door-elite-${now}`,
      kind: 'elite_hunt',
      title: 'Elit Avı Kapısı',
      desc: 'Anında +20 Rün Özü, +15 Ruh Özü ve Kademeli Taş kap!',
    },
  ];
  const classicPool: DungeonDoorOption[] = [
    {
      id: `door-bs-${now}`,
      kind: 'blacksmith',
      title: 'Demirci Odası',
      desc: 'Kuşanılı en düşük +seviyeli eşyana ücretsiz +1 veya +%5 Kalite basar.',
    },
    {
      id: `door-altar-${now}`,
      kind: 'altar',
      title: 'Lanetli Sunak',
      desc: 'Canının %20’sini feda et: Yüksek kademe Taş + Kadim Parça kap.',
      costText: '-%20 Can',
    },
    {
      id: `door-merch-${now}`,
      kind: 'merchant',
      title: 'Gezgin Tüccar Kapısı',
      desc: 'Özel indirimle +1 Özel Zindan Bileti ve Efsun Tozu al.',
      costText: `${Math.round((8000 + floor * 350) * (1 + prestige * 0.4)).toLocaleString('tr-TR')} Altın`,
    },
    {
      id: `door-treas-${now}`,
      kind: 'treasure',
      title: 'Hazine Odası',
      desc: 'Anında bonus Altın ve Boss Sandığı kazan!',
    },
  ];
  // Always include 2 new high-stakes risk/reward gates + 1 shuffled classic door
  const pickedRisk = [...riskRewardPool].sort(() => Math.random() - 0.5).slice(0, 2);
  const pickedClassic = [...classicPool].sort(() => Math.random() - 0.5).slice(0, 1);
  return [...pickedRisk, ...pickedClassic];
}

// 4. Kara Borsa / Gezgin Tüccar (Timed Rotating Stock)
export const MARKET_REFRESH_MS = 15 * 60 * 1000;
export const MARKET_REFRESH_GOLD = 25_000;

export function generateBlackMarketStock(
  floor: number,
  prestige: number,
  heroClass: HeroClass
): BlackMarketOffer[] {
  const pMult = 1 + prestige * 0.45;
  const stoneTier = floor >= 70 ? 6 : floor >= 40 ? 5 : floor >= 20 ? 4 : 3;
  const st = generateStone(floor, stoneTier as 1 | 2 | 3 | 4 | 5 | 6);
  const it = generateItem(heroClass, Math.min(99, floor + 2), {
    forcedRarity: Math.random() < 0.25 ? 'mythic' : Math.random() < 0.65 ? 'legendary' : 'epic',
    prestige,
    playerLevel: Math.min(99, Math.max(1, floor)),
  });

  return [
    {
      id: `bm-stone-${Date.now()}`,
      kind: 'stone',
      label: st.name,
      desc: `Garantili K${st.tier} taş fırsatı`,
      color: '#c084fc',
      costGold: Math.round((12_000 + st.tier * 8_000) * pMult),
      costMaterial: 'ironOre',
      costMaterialQty: 20,
      sold: false,
      stone: st,
    },
    {
      id: `bm-item-${Date.now()}`,
      kind: 'item',
      label: it.name,
      desc: `Sv.${it.itemLevel} · %${it.qualityPct ?? 100} Kalite`,
      color: it.rarity === 'mythic' ? '#f43f5e' : it.rarity === 'legendary' ? '#f59e0b' : '#a855f7',
      costGold: Math.round((18_000 + floor * 700) * pMult),
      costMaterial: 'shadowLeather',
      costMaterialQty: 18,
      sold: false,
      item: it,
    },
    {
      id: `bm-ticket-${Date.now()}`,
      kind: 'ticket',
      label: 'Özel Zindan Bileti x1',
      desc: 'Altın Mağarası, Taş Yarığı veya Boss Rush için',
      color: '#fbbf24',
      costGold: Math.round(28_000 * pMult),
      sold: false,
      qty: 1,
    },
    {
      id: `bm-frag-${Date.now()}`,
      kind: 'fragment',
      label: 'Kadim Parça x4',
      desc: 'Evrim, yuva delme ve rün simyasında kullanılır',
      color: '#38bdf8',
      costGold: Math.round(16_000 * pMult),
      costMaterial: 'ironOre',
      costMaterialQty: 30,
      sold: false,
      qty: 4,
    },
    {
      id: `bm-essence-${Date.now()}`,
      kind: 'essence',
      label: 'Kader Özü x1',
      desc: 'Astral sonsuz geliştirmeler için nadir öz',
      color: '#f472b6',
      costGold: Math.round(85_000 * pMult),
      costMaterial: 'enchantPowder',
      costMaterialQty: 25,
      sold: false,
      qty: 1,
    },
  ];
}

// 5. Yetenek Komboları (Skill Link Synergies)
export const SKILL_COMBOS_BY_CLASS: Record<
  HeroClass,
  Array<{ title: string; desc: string; color: string }>
> = {
  warrior: [
    {
      title: 'Kılıç Savur → Kanlı Darbe',
      desc: 'Kılıç Savur sonrası Kanlı Darbe +%30 hasar ve +%25 can yenileme kazanır.',
      color: '#f97316',
    },
    {
      title: 'Kanlı Darbe → Ölümsüz Öfke',
      desc: 'Kanlı Darbe vuruşu Ölümsüz Öfke bekleme süresini 2 sn kısaltır.',
      color: '#ef4444',
    },
  ],
  mage: [
    {
      title: 'Buz Mızrağı → Meteor',
      desc: 'Düşman donmuşken atılan Meteor +%35 hasar verir ve beklemesi 2 sn kısalır.',
      color: '#38bdf8',
    },
    {
      title: 'Ateş Topu → Buz Mızrağı',
      desc: 'Ateş Topu sonrası Buz Mızrağı +%25 hasar kazanır.',
      color: '#f59e0b',
    },
  ],
  ninja: [
    {
      title: 'Zehirli Bıçak → Gölge Fırtınası',
      desc: 'Gölge Fırtınası, düşmandaki her zehir istifi başına +%10 bonus hasar verir (maks. +%60).',
      color: '#22c55e',
    },
    {
      title: 'Yıldız Fırlat → Zehirli Bıçak',
      desc: 'Yıldız Fırlat isabeti Zehirli Bıçak bekleme süresini 1.5 sn kısaltır.',
      color: '#a855f7',
    },
  ],
  paladin: [
    {
      title: 'Kutsal Darbe → Kutsal Işık',
      desc: 'Kutsal Darbe sonrası Kutsal Işık +%30 hasar ve ekstra +%8 can yenileme sağlar.',
      color: '#fbbf24',
    },
    {
      title: 'Kutsal Işık → Güneş Yargısı',
      desc: 'Kutsal Işık kullanımı Güneş Yargısı bekleme süresini 2 sn kısaltır.',
      color: '#fde047',
    },
  ],
  necromancer: [
    {
      title: 'Ruh Sömürüsü → Ölüler Ordusu',
      desc: 'Düşmandaki her lanet istifi başına Ölüler Ordusu +%10 bonus hasar verir (maks. +%60).',
      color: '#10b981',
    },
    {
      title: 'Ruh Oku → Ruh Sömürüsü',
      desc: 'Ruh Oku sonrası Ruh Sömürüsü +%25 hasar ve ekstra can emme kazanır.',
      color: '#a855f7',
    },
  ],
  archer: [
    {
      title: 'Ok Yağmuru → Delici Atış',
      desc: 'Ok Yağmuru sonrası Delici Atış garantili kritik vurur ve +%20 bonus hasar verir.',
      color: '#4ade80',
    },
    {
      title: 'Delici Atış → Yıldız Yağmuru Oku',
      desc: 'Delici Atış, Yıldız Yağmuru Oku bekleme süresini 1.5 sn kısaltır.',
      color: '#2dd4bf',
    },
  ],
};

// 6. Taktik Çarkı (Passive Risk/Reward Tactics)
export interface TacticDef {
  id: TacticId;
  name: string;
  proText: string;
  conText: string;
  color: string;
}

export const TACTIC_ORDER: TacticId[] = [
  'hunter',
  'vampire_soul',
  'storm_tempo',
  'iron_fortress',
  'fortune_seeker',
  'arcane_surge',
];

export const TACTIC_DEFS: Record<TacticId, TacticDef> = {
  hunter: {
    id: 'hunter',
    name: 'Avcı Modu',
    proText: '+%22 Boss Hasarı',
    conText: '-%10 Normal Hasar',
    color: '#f43f5e',
  },
  vampire_soul: {
    id: 'vampire_soul',
    name: 'Vampir Ruhu',
    proText: '+%5 Can Çalma',
    conText: 'İksir etkisi -%40',
    color: '#ef4444',
  },
  storm_tempo: {
    id: 'storm_tempo',
    name: 'Fırtına Hızı',
    proText: '+%20 Saldırı Hızı',
    conText: '-%15 Zırh',
    color: '#38bdf8',
  },
  iron_fortress: {
    id: 'iron_fortress',
    name: 'Demir Kale',
    proText: '+%25 Zırh · +%15 Can',
    conText: '-%10 Saldırı Hızı',
    color: '#94a3b8',
  },
  fortune_seeker: {
    id: 'fortune_seeker',
    name: 'Hazine Avcısı',
    proText: '+%25 Altın · +%25 Eşya Düşürme',
    conText: '-%15 Maks. Can',
    color: '#fbbf24',
  },
  arcane_surge: {
    id: 'arcane_surge',
    name: 'Büyü Taşkını',
    proText: '+%30 Yetenek Hasarı',
    conText: '-%12 Normal Hasar',
    color: '#a855f7',
  },
};

export function getMaxActiveTactics(prestige = 0, charPrestige = 0): number {
  return prestige >= 1 || charPrestige >= 1 ? 3 : 2;
}

export function computeTacticMods(active?: TacticId[]) {
  const set = new Set(active ?? []);
  return {
    bossDmgPct: set.has('hunter') ? 22 : 0,
    normalDmgPct: (set.has('hunter') ? -10 : 0) + (set.has('arcane_surge') ? -12 : 0),
    lifestealPct: set.has('vampire_soul') ? 5 : 0,
    potionMult: set.has('vampire_soul') ? 0.6 : 1,
    atkSpeedPct: (set.has('storm_tempo') ? 20 : 0) + (set.has('iron_fortress') ? -10 : 0),
    armorMult: (set.has('storm_tempo') ? 0.85 : 1) * (set.has('iron_fortress') ? 1.25 : 1),
    hpPct: (set.has('iron_fortress') ? 15 : 0) + (set.has('fortune_seeker') ? -15 : 0),
    goldPct: set.has('fortune_seeker') ? 25 : 0,
    dropPct: set.has('fortune_seeker') ? 25 : 0,
    skillDmgPct: set.has('arcane_surge') ? 30 : 0,
  };
}

// 7. Pet Evolution & Pet Collar (Tasma/Amulet)
export function getPetEvolutionStage(level = 0): 0 | 1 | 2 {
  if (level >= 50) return 2;
  if (level >= 25) return 1;
  return 0;
}

export const PET_EVOLUTION_TITLES: Record<PetId, [string, string, string]> = {
  fox: ['Yavru Tilki', 'Kızıl Ruh Tilkisi', 'Dokuz Kuyruk Efsanesi'],
  owl: ['Gece Baykuşu', 'Bilge Astral Baykuş', 'Yıldız Kâhini'],
  dragon: ['Küçük Ejder', 'Alev Püskürten Ejder', 'Kadim İmparator Ejder'],
  cat: ['Gölge Kedisi', 'Kara Panter Yoldaş', 'Hayalet Avcı'],
};

export const PET_ATTACK_LABELS: Record<PetId, { label: string; color: string; mult: number }> = {
  fox: { label: 'Tilki Alevi', color: '#fb923c', mult: 0.7 },
  owl: { label: 'Astral Işın', color: '#38bdf8', mult: 0.65 },
  dragon: { label: 'Ejder Nefesi', color: '#ef4444', mult: 1.05 },
  cat: { label: 'Gölge Pençesi', color: '#a855f7', mult: 0.85 },
};

export const MAX_PET_COLLAR_LEVEL = 50;

export function getPetCollarCost(currentLevel = 0): { gold: number; arcaneDust: number } {
  return {
    gold: Math.round(12_000 * Math.pow(1.65, currentLevel)),
    arcaneDust: 4 + currentLevel * 3,
  };
}

export function getPetCollarMult(collarLevel = 0): number {
  return 1 + Math.max(0, Math.min(MAX_PET_COLLAR_LEVEL, collarLevel)) * 0.12;
}

// 8. Material Alchemy / Conversion Desk
export interface AlchemyRecipe {
  id: string;
  label: string;
  from: MaterialId;
  fromQty: number;
  to: MaterialId | 'astralEssence';
  toQty: number;
  costGold: number;
  color: string;
}

export const MATERIAL_ALCHEMY_RECIPES: AlchemyRecipe[] = [
  {
    id: 'iron-to-powder',
    label: 'Demir Cevheri → Efsun Tozu',
    from: 'ironOre',
    fromQty: 20,
    to: 'enchantPowder',
    toQty: 4,
    costGold: 600,
    color: '#fbbf24',
  },
  {
    id: 'leather-to-powder',
    label: 'Gölge Derisi → Efsun Tozu',
    from: 'shadowLeather',
    fromQty: 15,
    to: 'enchantPowder',
    toQty: 4,
    costGold: 600,
    color: '#a78bfa',
  },
  {
    id: 'powder-to-dust',
    label: 'Efsun Tozu → Büyü Özü',
    from: 'enchantPowder',
    fromQty: 12,
    to: 'arcaneDust',
    toQty: 5,
    costGold: 1_500,
    color: '#38bdf8',
  },
  {
    id: 'dust-to-frag',
    label: 'Büyü Özü → Kadim Parça',
    from: 'arcaneDust',
    fromQty: 15,
    to: 'ancientFragment',
    toQty: 3,
    costGold: 4_500,
    color: '#f97316',
  },
  {
    id: 'frag-to-essence',
    label: 'Kadim Parça → Kader Özü',
    from: 'ancientFragment',
    fromQty: 12,
    to: 'astralEssence',
    toQty: 1,
    costGold: 35_000,
    color: '#f472b6',
  },
];

// 9. Party Formation & Bond Ultimate
export const FORMATION_META: Record<'front' | 'back', { label: string; armorMult: number; dmgMult: number; aggroWeight: number; desc: string }> = {
  front: { label: 'Ön Hat (Tank)', armorMult: 1.25, dmgMult: 0.92, aggroWeight: 2.2, desc: '+%25 Zırh · Daha çok darbe alır' },
  back: { label: 'Arka Hat (DPS)', armorMult: 0.88, dmgMult: 1.22, aggroWeight: 0.65, desc: '+%22 Hasar · Az darbe alır' },
};

export function getBondXpNeeded(level = 1): number {
  return Math.round(60 + level * 45 + Math.pow(level, 1.4) * 20);
}

// 10. Titles / Challenge Badges
export interface TitleDef {
  id: TitleId;
  name: string;
  desc: string;
  requirement: string;
  color: string;
  bonusText: string;
  bonus: {
    damagePct?: number;
    hpPct?: number;
    bossDmgPct?: number;
    critChance?: number;
    expPct?: number;
    goldPct?: number;
    dropPct?: number;
  };
}

export const TITLE_ORDER: TitleId[] = [
  'iron_will',
  'boss_slayer',
  'shadow_hunter',
  'tower_conqueror',
  'relic_keeper',
  'legend_party',
  'time_bender',
  'torment_lord',
];

export const TITLE_DEFS: Record<TitleId, TitleDef> = {
  iron_will: {
    id: 'iron_will',
    name: 'Demir İrade',
    desc: 'Zorluklara rağmen ayağa kalktı.',
    requirement: 'Toplam 500 düşman avla',
    color: '#94a3b8',
    bonusText: '+%6 Maks. Can · +%4 Hasar',
    bonus: { hpPct: 6, damagePct: 4 },
  },
  boss_slayer: {
    id: 'boss_slayer',
    name: 'Boss Kasabı',
    desc: 'Zindanın efendilerini dize getirdi.',
    requirement: 'Toplam 25 Boss kes',
    color: '#f43f5e',
    bonusText: '+%10 Boss Hasarı',
    bonus: { bossDmgPct: 10 },
  },
  shadow_hunter: {
    id: 'shadow_hunter',
    name: 'Gölge Avcısı',
    desc: 'Elit ve goblinlerin korkulu rüyası.',
    requirement: '15 Elit + 3 Hazine Goblini kes',
    color: '#a855f7',
    bonusText: '+%3 Kritik · +%8 Eşya Düşürme',
    bonus: { critChance: 3, dropPct: 8 },
  },
  tower_conqueror: {
    id: 'tower_conqueror',
    name: 'Kule Fatihi',
    desc: 'Kadim Kule’nin yüksek katlarını fethetti.',
    requirement: 'Kadim Kule Kat 15+',
    color: '#38bdf8',
    bonusText: '+%8 Tüm Hasar · +%6 EXP',
    bonus: { damagePct: 8, expPct: 6 },
  },
  relic_keeper: {
    id: 'relic_keeper',
    name: 'Yadigâr Koruyucusu',
    desc: 'Kayıp eserleri topladı.',
    requirement: 'En az 3 Kayıp Yadigâr bul',
    color: '#fbbf24',
    bonusText: '+%10 Altın · +%8 Eşya Düşürme',
    bonus: { goldPct: 10, dropPct: 8 },
  },
  legend_party: {
    id: 'legend_party',
    name: 'Efsanevi Komutan',
    desc: 'Güçlü bir grup kurup yönetti.',
    requirement: 'Grupta en az 2 yoldaş',
    color: '#10b981',
    bonusText: '+%10 EXP · +%6 Hasar',
    bonus: { expPct: 10, damagePct: 6 },
  },
  time_bender: {
    id: 'time_bender',
    name: 'Zaman Bükücü',
    desc: 'Prestij döngüsüne ulaştı.',
    requirement: 'En az Prestij 1 (Zindan veya Karakter)',
    color: '#22d3ee',
    bonusText: '+%10 EXP · +%10 Altın',
    bonus: { expPct: 10, goldPct: 10 },
  },
  torment_lord: {
    id: 'torment_lord',
    name: 'İşkence Hükümdarı',
    desc: 'En acımasız modda zirveye meydan okudu.',
    requirement: 'İşkence 1-6 modunda Kat 30+',
    color: '#ef4444',
    bonusText: '+%15 Tüm Hasar · +%15 Boss Hasarı',
    bonus: { damagePct: 15, bossDmgPct: 15 },
  },
};

export function evaluateTitleUnlocked(
  id: TitleId,
  player: PlayerProgress,
  _stats?: ComputedStats
): boolean {
  const rec = player.records;
  switch (id) {
    case 'iron_will':
      return player.totalKills >= 500;
    case 'boss_slayer':
      return player.totalBossKills >= 25;
    case 'shadow_hunter':
      return (rec?.totalElitesKilled ?? 0) >= 15 && (rec?.totalGoblinsKilled ?? 0) >= 3;
    case 'tower_conqueror':
      return (player.highestTowerFloor ?? 0) >= 15;
    case 'relic_keeper':
      return (player.relics?.length ?? 0) >= 3;
    case 'legend_party':
      return (player.party?.length ?? 0) >= 2;
    case 'time_bender':
      return player.prestige >= 1 || (player.charPrestige ?? 0) >= 1;
    case 'torment_lord':
      return (
        player.difficulty !== 'custom' &&
        player.highestFloor >= 30
      );
  }
}

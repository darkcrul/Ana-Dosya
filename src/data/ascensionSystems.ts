import type { EnemyEntity, HeroClass } from '../types/game';

export type AscensionTab =
  | 'bestiary'
  | 'elements'
  | 'ego'
  | 'mounts'
  | 'soullink'
  | 'conquest';

export type ElementCoreId = 'fire' | 'frost' | 'lightning' | 'shadow' | 'holy';

export type EgoPersonalityId =
  | 'bloodthirst'
  | 'guardian'
  | 'sage'
  | 'greed'
  | 'apocalypse';

export type MountId = 'warhorse' | 'frostwolf' | 'bonedragon' | 'voidlion';

export type BestiaryKind = EnemyEntity['kind'];

export interface AscensionState {
  // Ortak gelişim kaynağı
  soulEssence: number;

  // 1. Canavar Ansiklopedisi & Av Ustalığı (Mevcut player.bestiary alanına dokunmaz)
  bestiaryKills: Partial<Record<BestiaryKind, number>>;
  equippedSeals: BestiaryKind[]; // En fazla 2 aktif Av Mührü

  // 2. Element Reaksiyonları (Çekirdek Sistemi)
  elementLevels: Record<ElementCoreId, number>; // Lv.1..50
  activeElements: ElementCoreId[]; // En fazla 2 bağlı element

  // 3. Yaşayan Silah Ruhu (Ego Weapon)
  egoXp: number;
  egoLevel: number;
  egoCharge: number; // 0..100 Ruh Patlaması barı
  egoPersonality: EgoPersonalityId;
  egoBurstUntil: number; // timestamp (ms)

  // 4. Binek & Süvari Ustalığı
  unlockedMounts: MountId[];
  activeMountId: MountId | null;
  saddleLevels: Partial<Record<MountId, number>>; // Lv.1..30

  // 5. Hesap Çaplı Ruh Bağı (Ruh Özü yatırımı; yan karakter slotları canlı okunur)
  soulLinkLevels: Record<HeroClass, number>; // Lv.0..25

  // 6. Bölge Hakimiyeti (Kat 1-100, 10 bölge)
  conquestPoints: Record<number, number>; // zoneIndex 0..9 -> puan
  claimedZones: number[]; // %100 fethedilip bayrağı alınan bölgeler
}

// ============================================================
// 1. CANAVAR ANSİKLOPEDİSİ & AV USTALIĞI
// ============================================================
export interface BestiaryTierDef {
  tier: number;
  label: string;
  color: string;
  kills: number;
  vsKindDmgPct: number; // O türe karşı ekstra hasar %
  sealBonusDmgPct: number; // Mühür takılıyken genel hasar %
  sealDropPct: number; // Mühür takılıyken eşya düşürme %
}

export const BESTIARY_TIERS: BestiaryTierDef[] = [
  { tier: 0, label: 'Kayıtsız', color: '#78716c', kills: 0, vsKindDmgPct: 0, sealBonusDmgPct: 0, sealDropPct: 0 },
  { tier: 1, label: 'Bronz', color: '#cd7f32', kills: 20, vsKindDmgPct: 6, sealBonusDmgPct: 4, sealDropPct: 2 },
  { tier: 2, label: 'Gümüş', color: '#cbd5e1', kills: 80, vsKindDmgPct: 14, sealBonusDmgPct: 8, sealDropPct: 5 },
  { tier: 3, label: 'Altın', color: '#fbbf24', kills: 220, vsKindDmgPct: 24, sealBonusDmgPct: 14, sealDropPct: 9 },
  { tier: 4, label: 'Efsanevi', color: '#e879f9', kills: 550, vsKindDmgPct: 38, sealBonusDmgPct: 22, sealDropPct: 15 },
];

export interface BestiaryEntryDef {
  kind: BestiaryKind;
  name: string;
  subtitle: string;
  weakness: string;
  color: string;
  trophyLabel: string;
}

export const BESTIARY_ENTRIES: BestiaryEntryDef[] = [
  { kind: 'goblin', name: 'Goblin Yağmacısı', subtitle: 'Sürü halinde saldıran hızlı hırsız', weakness: 'Ateş', color: '#84cc16', trophyLabel: 'Hazine Mührü' },
  { kind: 'skeleton', name: 'Karanlık İskelet', subtitle: 'Kılıçlı mezarlık nöbetçisi', weakness: 'Kutsal', color: '#cbd5e1', trophyLabel: 'Kemik Mührü' },
  { kind: 'orc', name: 'Savaşçı Ork', subtitle: 'Ağır baltalı vahşi savaşçı', weakness: 'Yıldırım', color: '#22c55e', trophyLabel: 'Kudret Mührü' },
  { kind: 'wraith', name: 'Gölge Hayaleti', subtitle: 'Soğuk sisin içinden çıkan ruh', weakness: 'Kutsal', color: '#a78bfa', trophyLabel: 'Ruh Mührü' },
  { kind: 'golem', name: 'Taş Golem', subtitle: 'Yüksek zırhlı kadim muhafız', weakness: 'Yıldırım', color: '#94a3b8', trophyLabel: 'Kaya Mührü' },
  { kind: 'demon', name: 'Cehennem İblisi', subtitle: 'Alev ve öfkeyle yoğrulmuş varlık', weakness: 'Ayaz', color: '#f97316', trophyLabel: 'Alev Mührü' },
  { kind: 'dragon', name: 'Kadim Ejderha', subtitle: 'Gökyüzünü yakan efsanevi yırtıcı', weakness: 'Gölge', color: '#ef4444', trophyLabel: 'Ejderha Mührü' },
  { kind: 'boss', name: 'Zindan Lordu (Boss)', subtitle: 'Kat koruyucusu ve yıkım hükümdarı', weakness: 'Tümü', color: '#fbbf24', trophyLabel: 'Lord Mührü' },
];

export const MAX_BESTIARY_SEALS = 6;

export function getBestiaryTierInfo(kills: number): {
  current: BestiaryTierDef;
  next: BestiaryTierDef | null;
  progressPct: number;
} {
  let current = BESTIARY_TIERS[0];
  let next: BestiaryTierDef | null = BESTIARY_TIERS[1];
  for (let i = BESTIARY_TIERS.length - 1; i >= 0; i--) {
    if (kills >= BESTIARY_TIERS[i].kills) {
      current = BESTIARY_TIERS[i];
      next = BESTIARY_TIERS[i + 1] ?? null;
      break;
    }
  }
  const progressPct = next
    ? Math.min(100, Math.round(((kills - current.kills) / Math.max(1, next.kills - current.kills)) * 100))
    : 100;
  return { current, next, progressPct };
}

// ============================================================
// 2. ELEMENT REAKSİYONLARI (ÇEKİRDEK SİSTEMİ)
// ============================================================
export interface ElementCoreDef {
  id: ElementCoreId;
  name: string;
  shortDesc: string;
  color: string;
  dmgPctPerLv: number;
  critDmgPerLv: number;
  atkSpdPerLv: number;
  hpPctPerLv: number;
  skillDmgPerLv: number;
}

export const MAX_ELEMENT_LEVEL = 200;

export const ELEMENT_CORES: Record<ElementCoreId, ElementCoreDef> = {
  fire: {
    id: 'fire',
    name: 'Ateş Çekirdeği',
    shortDesc: 'Ham saldırı gücü ve yanma patlaması',
    color: '#f97316',
    dmgPctPerLv: 1.4,
    critDmgPerLv: 0.6,
    atkSpdPerLv: 0,
    hpPctPerLv: 0,
    skillDmgPerLv: 0.5,
  },
  frost: {
    id: 'frost',
    name: 'Ayaz Çekirdeği',
    shortDesc: 'Can dayanıklılığı ve yavaşlatma kontrolü',
    color: '#38bdf8',
    dmgPctPerLv: 0.7,
    critDmgPerLv: 0,
    atkSpdPerLv: 0,
    hpPctPerLv: 1.1,
    skillDmgPerLv: 0.9,
  },
  lightning: {
    id: 'lightning',
    name: 'Yıldırım Çekirdeği',
    shortDesc: 'Saldırı hızı ve zincir kritik gücü',
    color: '#facc15',
    dmgPctPerLv: 0.9,
    critDmgPerLv: 0.8,
    atkSpdPerLv: 0.55,
    hpPctPerLv: 0,
    skillDmgPerLv: 0.4,
  },
  shadow: {
    id: 'shadow',
    name: 'Gölge Çekirdeği',
    shortDesc: 'Kritik yıkım ve karanlık yetenek hasarı',
    color: '#a855f7',
    dmgPctPerLv: 1.0,
    critDmgPerLv: 1.1,
    atkSpdPerLv: 0.25,
    hpPctPerLv: 0,
    skillDmgPerLv: 0.8,
  },
  holy: {
    id: 'holy',
    name: 'Kutsal Çekirdek',
    shortDesc: 'Dengeli güç, yüksek can veboss arındırması',
    color: '#fde68a',
    dmgPctPerLv: 1.0,
    critDmgPerLv: 0.4,
    atkSpdPerLv: 0.2,
    hpPctPerLv: 0.8,
    skillDmgPerLv: 1.0,
  },
};

export const ELEMENT_ORDER: ElementCoreId[] = ['fire', 'frost', 'lightning', 'shadow', 'holy'];

export function getElementUpgradeCost(level: number): { gold: number; arcaneDust: number } {
  return {
    gold: Math.round(1800 * Math.pow(1.24, Math.max(0, level - 1))),
    arcaneDust: Math.max(2, Math.round(2 + level * 1.4)),
  };
}

export interface ElementReactionDef {
  id: string;
  pair: [ElementCoreId, ElementCoreId];
  name: string;
  color: string;
  effectText: string;
  procText: string;
  procChance: number; // 0..1
  procBonusMult: number; // Örn. 0.45 = ekstra %45 saldırı hasarı
  bonusDmgPct: number;
  critChance: number;
  critDamage: number;
  atkSpdPct: number;
  skillDmgPct: number;
  bossDmgPct: number;
  lifestealPct: number;
  armorPct: number;
  hpPct: number;
}

export function getReactionKey(a: ElementCoreId, b: ElementCoreId): string {
  return [a, b].sort().join('_');
}

export const ELEMENT_REACTIONS: Record<string, ElementReactionDef> = {
  fire_frost: {
    id: 'fire_frost',
    pair: ['fire', 'frost'],
    name: 'Termal Şok',
    color: '#fb923c',
    effectText: '+%14 Hasar, +%12 Yetenek · Savaşta erime patlaması',
    procText: 'TERMAL ŞOK!',
    procChance: 0.16,
    procBonusMult: 0.55,
    bonusDmgPct: 14,
    critChance: 0,
    critDamage: 0,
    atkSpdPct: 0,
    skillDmgPct: 12,
    bossDmgPct: 8,
    lifestealPct: 0,
    armorPct: 0,
    hpPct: 0,
  },
  fire_lightning: {
    id: 'fire_lightning',
    pair: ['fire', 'lightning'],
    name: 'Aşırı Yüklenme',
    color: '#fbbf24',
    effectText: '+%16 Hasar, +%8 Saldırı Hızı · Patlayıcı yıldırım',
    procText: 'AŞIRI YÜKLENME!',
    procChance: 0.15,
    procBonusMult: 0.65,
    bonusDmgPct: 16,
    critChance: 3,
    critDamage: 14,
    atkSpdPct: 8,
    skillDmgPct: 0,
    bossDmgPct: 0,
    lifestealPct: 0,
    armorPct: 0,
    hpPct: 0,
  },
  fire_shadow: {
    id: 'fire_shadow',
    pair: ['fire', 'shadow'],
    name: 'Kara Alev',
    color: '#c084fc',
    effectText: '+%18 Kritik Hasar, +%10 Boss · Zırh yakan gölge ateşi',
    procText: 'KARA ALEV!',
    procChance: 0.14,
    procBonusMult: 0.72,
    bonusDmgPct: 10,
    critChance: 4,
    critDamage: 18,
    atkSpdPct: 0,
    skillDmgPct: 10,
    bossDmgPct: 10,
    lifestealPct: 0,
    armorPct: 0,
    hpPct: 0,
  },
  fire_holy: {
    id: 'fire_holy',
    pair: ['fire', 'holy'],
    name: 'Arınma',
    color: '#fde047',
    effectText: '+%14 Boss Hasarı, +%10 Can · Kutsal güneş patlaması',
    procText: 'ARINMA!',
    procChance: 0.15,
    procBonusMult: 0.62,
    bonusDmgPct: 12,
    critChance: 0,
    critDamage: 0,
    atkSpdPct: 0,
    skillDmgPct: 12,
    bossDmgPct: 14,
    lifestealPct: 0,
    armorPct: 0,
    hpPct: 10,
  },
  frost_lightning: {
    id: 'frost_lightning',
    pair: ['frost', 'lightning'],
    name: 'Süper İletken',
    color: '#22d3ee',
    effectText: '+%10 Saldırı Hızı, +%6 Kritik Şansı · Buzul şoku',
    procText: 'SÜPER İLETKEN!',
    procChance: 0.18,
    procBonusMult: 0.52,
    bonusDmgPct: 8,
    critChance: 6,
    critDamage: 15,
    atkSpdPct: 10,
    skillDmgPct: 0,
    bossDmgPct: 0,
    lifestealPct: 0,
    armorPct: 0,
    hpPct: 0,
  },
  frost_shadow: {
    id: 'frost_shadow',
    pair: ['frost', 'shadow'],
    name: 'Ruh Donması',
    color: '#818cf8',
    effectText: '+%16 Yetenek, +%3 Can Çalma · Dondurucu lanet',
    procText: 'RUH DONMASI!',
    procChance: 0.15,
    procBonusMult: 0.55,
    bonusDmgPct: 8,
    critChance: 0,
    critDamage: 12,
    atkSpdPct: 0,
    skillDmgPct: 16,
    bossDmgPct: 0,
    lifestealPct: 3,
    armorPct: 0,
    hpPct: 8,
  },
  frost_holy: {
    id: 'frost_holy',
    pair: ['frost', 'holy'],
    name: 'Kristal Kalkan',
    color: '#7dd3fc',
    effectText: '+%16 Zırh, +%16 Can · Kutsal buz kırığı',
    procText: 'KRİSTAL KALKAN!',
    procChance: 0.14,
    procBonusMult: 0.45,
    bonusDmgPct: 6,
    critChance: 0,
    critDamage: 0,
    atkSpdPct: 0,
    skillDmgPct: 8,
    bossDmgPct: 6,
    lifestealPct: 2,
    armorPct: 16,
    hpPct: 16,
  },
  lightning_shadow: {
    id: 'lightning_shadow',
    pair: ['lightning', 'shadow'],
    name: 'Hiçlik Fırtınası',
    color: '#e879f9',
    effectText: '+%24 Kritik Hasar, +%9 Saldırı Hızı · Karanlık şimşek',
    procText: 'HİÇLİK FIRTINASI!',
    procChance: 0.16,
    procBonusMult: 0.68,
    bonusDmgPct: 10,
    critChance: 5,
    critDamage: 24,
    atkSpdPct: 9,
    skillDmgPct: 0,
    bossDmgPct: 0,
    lifestealPct: 0,
    armorPct: 0,
    hpPct: 0,
  },
  holy_lightning: {
    id: 'holy_lightning',
    pair: ['holy', 'lightning'],
    name: 'İlahi Yıldırım',
    color: '#fef08a',
    effectText: '+%16 Boss Hasarı, +%14 Yetenek · Cennet yargısı',
    procText: 'İLAHİ YILDIRIM!',
    procChance: 0.15,
    procBonusMult: 0.64,
    bonusDmgPct: 10,
    critChance: 4,
    critDamage: 10,
    atkSpdPct: 6,
    skillDmgPct: 14,
    bossDmgPct: 16,
    lifestealPct: 0,
    armorPct: 0,
    hpPct: 0,
  },
  holy_shadow: {
    id: 'holy_shadow',
    pair: ['holy', 'shadow'],
    name: 'Alacakaranlık',
    color: '#d8b4fe',
    effectText: '+%12 Hasar, +%12 Can, +%3 Can Çalma · Denge darbesi',
    procText: 'ALACAKARANLIK!',
    procChance: 0.15,
    procBonusMult: 0.66,
    bonusDmgPct: 12,
    critChance: 3,
    critDamage: 14,
    atkSpdPct: 0,
    skillDmgPct: 12,
    bossDmgPct: 12,
    lifestealPct: 3,
    armorPct: 0,
    hpPct: 12,
  },
};

// ============================================================
// 3. YAŞAYAN SİLAH RUHU (EGO WEAPON)
// ============================================================
export interface EgoPersonalityDef {
  id: EgoPersonalityId;
  name: string;
  unlockLevel: number;
  color: string;
  desc: string;
  bonusDmgPct: number;
  critChance: number;
  critDamage: number;
  lifestealPct: number;
  armorPct: number;
  hpPct: number;
  skillDmgPct: number;
  goldPct: number;
  dropPct: number;
  bossDmgPct: number;
  burstDurationSec: number;
  burstBonusDmgPct: number;
  quotes: string[];
}

export const EGO_PERSONALITIES: Record<EgoPersonalityId, EgoPersonalityDef> = {
  bloodthirst: {
    id: 'bloodthirst',
    name: 'Kana Susamış',
    unlockLevel: 1,
    color: '#f43f5e',
    desc: 'Her darbede daha çok güç ve can emilimi arzulayan savaşçı ruh.',
    bonusDmgPct: 10,
    critChance: 3,
    critDamage: 14,
    lifestealPct: 3,
    armorPct: 0,
    hpPct: 0,
    skillDmgPct: 0,
    goldPct: 0,
    dropPct: 0,
    bossDmgPct: 0,
    burstDurationSec: 12,
    burstBonusDmgPct: 40,
    quotes: ['Kan kokusu alıyorum!', 'Durma, bir tane daha!', 'Kılıcım doymadı!'],
  },
  guardian: {
    id: 'guardian',
    name: 'Gardiyan',
    unlockLevel: 3,
    color: '#38bdf8',
    desc: 'Seni yıkımdan koruyan sarsılmaz çelik ve kalkan bilinci.',
    bonusDmgPct: 4,
    critChance: 0,
    critDamage: 0,
    lifestealPct: 2,
    armorPct: 18,
    hpPct: 18,
    skillDmgPct: 0,
    goldPct: 0,
    dropPct: 0,
    bossDmgPct: 0,
    burstDurationSec: 14,
    burstBonusDmgPct: 28,
    quotes: ['Arkamdayken düşmezsin!', 'Sarsılmaz dur!', 'Bu kalkan kırılmaz!'],
  },
  sage: {
    id: 'sage',
    name: 'Bilge',
    unlockLevel: 5,
    color: '#a78bfa',
    desc: 'Kadim rün fısıltılarıyla yetenek yıkımını büyüten bilgin ruh.',
    bonusDmgPct: 6,
    critChance: 4,
    critDamage: 10,
    lifestealPct: 0,
    armorPct: 0,
    hpPct: 0,
    skillDmgPct: 22,
    goldPct: 0,
    dropPct: 0,
    bossDmgPct: 6,
    burstDurationSec: 12,
    burstBonusDmgPct: 36,
    quotes: ['Zayıf nokta açıldı.', 'Kadim söz yankılanıyor.', 'Mühürler çözüldü!'],
  },
  greed: {
    id: 'greed',
    name: 'Hazineci',
    unlockLevel: 7,
    color: '#fbbf24',
    desc: 'Altın ve nadide ganimet kokusunu kilometrelerce öteden alan ruh.',
    bonusDmgPct: 8,
    critChance: 2,
    critDamage: 0,
    lifestealPct: 0,
    armorPct: 0,
    hpPct: 0,
    skillDmgPct: 0,
    goldPct: 30,
    dropPct: 16,
    bossDmgPct: 0,
    burstDurationSec: 15,
    burstBonusDmgPct: 30,
    quotes: ['Parıltıyı hissediyorum!', 'Bu zindan bizim kasamız!', 'Altın yağsın!'],
  },
  apocalypse: {
    id: 'apocalypse',
    name: 'Kıyamet',
    unlockLevel: 10,
    color: '#e879f9',
    desc: 'Yalnızca en güçlü bossları biçmek için uyanan nihai kılıç iradesi.',
    bonusDmgPct: 16,
    critChance: 5,
    critDamage: 24,
    lifestealPct: 2,
    armorPct: 6,
    hpPct: 6,
    skillDmgPct: 14,
    goldPct: 0,
    dropPct: 0,
    bossDmgPct: 22,
    burstDurationSec: 12,
    burstBonusDmgPct: 55,
    quotes: ['YIKIM VAKTİ!', 'Lordlar diz çökecek!', 'Hiçlik benimle nefes alıyor!'],
  },
};

export const EGO_ORDER: EgoPersonalityId[] = [
  'bloodthirst',
  'guardian',
  'sage',
  'greed',
  'apocalypse',
];

export function getEgoXpForLevel(level: number): number {
  return Math.round(60 + Math.pow(Math.max(1, level), 1.65) * 45);
}

// ============================================================
// 4. BİNEK & SÜVARİ USTALIĞI
// ============================================================
export interface MountDef {
  id: MountId;
  name: string;
  subtitle: string;
  color: string;
  unlockGold: number;
  unlockEssence: number;
  unlockFloor: number;
  baseAtkSpdPct: number;
  baseHpPct: number;
  baseArmorPct: number;
  baseFirstStrikePct: number; // İlk Hücum bonusu %
  saddleAtkSpdPerLv: number;
  saddleHpPerLv: number;
  saddleArmorPerLv: number;
  saddleFirstStrikePerLv: number;
}

export const MAX_SADDLE_LEVEL = 100;

export const MOUNTS: Record<MountId, MountDef> = {
  warhorse: {
    id: 'warhorse',
    name: 'Demir Toynak',
    subtitle: 'Zırhlı Savaş Atı',
    color: '#f59e0b',
    unlockGold: 12000,
    unlockEssence: 0,
    unlockFloor: 1,
    baseAtkSpdPct: 6,
    baseHpPct: 8,
    baseArmorPct: 10,
    baseFirstStrikePct: 25,
    saddleAtkSpdPerLv: 0.4,
    saddleHpPerLv: 0.8,
    saddleArmorPerLv: 0.9,
    saddleFirstStrikePerLv: 2.5,
  },
  frostwolf: {
    id: 'frostwolf',
    name: 'Buzul Dişi',
    subtitle: 'Kuzey Ayaz Kurdu',
    color: '#38bdf8',
    unlockGold: 65000,
    unlockEssence: 25,
    unlockFloor: 15,
    baseAtkSpdPct: 11,
    baseHpPct: 10,
    baseArmorPct: 8,
    baseFirstStrikePct: 40,
    saddleAtkSpdPerLv: 0.6,
    saddleHpPerLv: 0.9,
    saddleArmorPerLv: 0.7,
    saddleFirstStrikePerLv: 3.5,
  },
  bonedragon: {
    id: 'bonedragon',
    name: 'Ölüm Kanadı',
    subtitle: 'Diriltilmiş Kemik Ejderi',
    color: '#a3e635',
    unlockGold: 240000,
    unlockEssence: 80,
    unlockFloor: 35,
    baseAtkSpdPct: 14,
    baseHpPct: 18,
    baseArmorPct: 16,
    baseFirstStrikePct: 58,
    saddleAtkSpdPerLv: 0.7,
    saddleHpPerLv: 1.2,
    saddleArmorPerLv: 1.1,
    saddleFirstStrikePerLv: 4.5,
  },
  voidlion: {
    id: 'voidlion',
    name: 'Karanlık Yele',
    subtitle: 'Hiçlik Aslanı',
    color: '#e879f9',
    unlockGold: 750000,
    unlockEssence: 180,
    unlockFloor: 60,
    baseAtkSpdPct: 18,
    baseHpPct: 24,
    baseArmorPct: 20,
    baseFirstStrikePct: 85,
    saddleAtkSpdPerLv: 0.85,
    saddleHpPerLv: 1.5,
    saddleArmorPerLv: 1.35,
    saddleFirstStrikePerLv: 6,
  },
};

export const MOUNT_ORDER: MountId[] = ['warhorse', 'frostwolf', 'bonedragon', 'voidlion'];

export function getSaddleUpgradeCost(level: number): { gold: number; shadowLeather: number } {
  return {
    gold: Math.round(3200 * Math.pow(1.26, Math.max(0, level - 1))),
    shadowLeather: Math.max(1, Math.round(1 + level * 1.1)),
  };
}

// ============================================================
// 5. HESAP ÇAPLI RUH BAĞI (YAN KARAKTER MİRASI)
// ============================================================
export interface SoulLinkClassDef {
  heroClass: HeroClass;
  className: string;
  linkName: string;
  color: string;
  desc: string;
  bonusDmgPerLv: number;
  skillDmgPerLv: number;
  critChancePerLv: number;
  atkSpdPerLv: number;
  armorPctPerLv: number;
  hpPctPerLv: number;
  lifestealPerLv: number;
  goldPctPerLv: number;
  dropPctPerLv: number;
  expPctPerLv: number;
}

export const MAX_SOUL_LINK_LEVEL = 100;

export const SOUL_LINK_DEFS: Record<HeroClass, SoulLinkClassDef> = {
  warrior: {
    heroClass: 'warrior',
    className: 'Savaşçı',
    linkName: 'Çelik İrade',
    color: '#ef4444',
    desc: 'Ham saldırı gücü ve yüksek dayanıklılık mirası.',
    bonusDmgPerLv: 1.8,
    skillDmgPerLv: 0,
    critChancePerLv: 0,
    atkSpdPerLv: 0,
    armorPctPerLv: 0.8,
    hpPctPerLv: 1.0,
    lifestealPerLv: 0,
    goldPctPerLv: 0,
    dropPctPerLv: 0,
    expPctPerLv: 0,
  },
  mage: {
    heroClass: 'mage',
    className: 'Büyücü',
    linkName: 'Eter Yankısı',
    color: '#60a5fa',
    desc: 'Yetenek hasarı ve EXP kazanım mirası.',
    bonusDmgPerLv: 0.6,
    skillDmgPerLv: 2.1,
    critChancePerLv: 0,
    atkSpdPerLv: 0,
    armorPctPerLv: 0,
    hpPctPerLv: 0,
    lifestealPerLv: 0,
    goldPctPerLv: 0,
    dropPctPerLv: 0,
    expPctPerLv: 1.8,
  },
  ninja: {
    heroClass: 'ninja',
    className: 'Ninja',
    linkName: 'Gölge Adımı',
    color: '#a855f7',
    desc: 'Saldırı hızı ve kritik şans mirası.',
    bonusDmgPerLv: 0.7,
    skillDmgPerLv: 0,
    critChancePerLv: 0.35,
    atkSpdPerLv: 0.85,
    armorPctPerLv: 0,
    hpPctPerLv: 0,
    lifestealPerLv: 0,
    goldPctPerLv: 0,
    dropPctPerLv: 0,
    expPctPerLv: 0,
  },
  paladin: {
    heroClass: 'paladin',
    className: 'Şövalye',
    linkName: 'Kutsal Yemin',
    color: '#fbbf24',
    desc: 'Yüksek zırh ve maksimum can mirası.',
    bonusDmgPerLv: 0.5,
    skillDmgPerLv: 0,
    critChancePerLv: 0,
    atkSpdPerLv: 0,
    armorPctPerLv: 1.6,
    hpPctPerLv: 1.8,
    lifestealPerLv: 0,
    goldPctPerLv: 0,
    dropPctPerLv: 0,
    expPctPerLv: 0,
  },
  necromancer: {
    heroClass: 'necromancer',
    className: 'Ölüçağıran',
    linkName: 'Ruh Emici',
    color: '#34d399',
    desc: 'Can çalma ve karanlık büyü mirası.',
    bonusDmgPerLv: 0.5,
    skillDmgPerLv: 1.2,
    critChancePerLv: 0,
    atkSpdPerLv: 0,
    armorPctPerLv: 0,
    hpPctPerLv: 0.8,
    lifestealPerLv: 0.25,
    goldPctPerLv: 0,
    dropPctPerLv: 0,
    expPctPerLv: 0,
  },
  archer: {
    heroClass: 'archer',
    className: 'Okçu',
    linkName: 'Keskin Göz',
    color: '#2dd4bf',
    desc: 'Ganimet, altın ve kritik isabet mirası.',
    bonusDmgPerLv: 0.6,
    skillDmgPerLv: 0,
    critChancePerLv: 0.25,
    atkSpdPerLv: 0.4,
    armorPctPerLv: 0,
    hpPctPerLv: 0,
    lifestealPerLv: 0,
    goldPctPerLv: 2.0,
    dropPctPerLv: 1.0,
    expPctPerLv: 0,
  },
};

export const SOUL_LINK_ORDER: HeroClass[] = [
  'warrior',
  'mage',
  'ninja',
  'paladin',
  'necromancer',
  'archer',
];

export function getSoulLinkUpgradeCost(level: number): number {
  return Math.round(12 + level * 9 + Math.pow(level, 1.35) * 2.5);
}

// ============================================================
// 6. BÖLGE HAKİMİYETİ (KAT 1-100 FETİH)
// ============================================================
export interface ZoneConquestDef {
  index: number;
  floorRange: string;
  minFloor: number;
  maxFloor: number;
  name: string;
  color: string;
  targetPoints: number;
  bonusGoldPct: number;
  bonusExpPct: number;
  bonusDropPct: number;
  bonusAtkPct: number;
  bonusHpPct: number;
  rewardGold: number;
  rewardEssence: number;
}

export const ZONE_CONQUEST_DEFS: ZoneConquestDef[] = [
  { index: 0, floorRange: 'Kat 1–10', minFloor: 1, maxFloor: 10, name: 'Lanetsiz Mahzen', color: '#a8a29e', targetPoints: 100, bonusGoldPct: 8, bonusExpPct: 8, bonusDropPct: 3, bonusAtkPct: 3, bonusHpPct: 4, rewardGold: 8000, rewardEssence: 10 },
  { index: 1, floorRange: 'Kat 11–20', minFloor: 11, maxFloor: 20, name: 'Unutulmuş Mezarlık', color: '#94a3b8', targetPoints: 130, bonusGoldPct: 10, bonusExpPct: 10, bonusDropPct: 4, bonusAtkPct: 4, bonusHpPct: 5, rewardGold: 18000, rewardEssence: 14 },
  { index: 2, floorRange: 'Kat 21–30', minFloor: 21, maxFloor: 30, name: 'Ork Kışlası', color: '#22c55e', targetPoints: 160, bonusGoldPct: 12, bonusExpPct: 12, bonusDropPct: 4, bonusAtkPct: 5, bonusHpPct: 6, rewardGold: 35000, rewardEssence: 18 },
  { index: 3, floorRange: 'Kat 31–40', minFloor: 31, maxFloor: 40, name: 'Sisli Ruh Ormanı', color: '#818cf8', targetPoints: 190, bonusGoldPct: 14, bonusExpPct: 14, bonusDropPct: 5, bonusAtkPct: 6, bonusHpPct: 7, rewardGold: 60000, rewardEssence: 22 },
  { index: 4, floorRange: 'Kat 41–50', minFloor: 41, maxFloor: 50, name: 'Kadim Taş Kale', color: '#fbbf24', targetPoints: 220, bonusGoldPct: 16, bonusExpPct: 16, bonusDropPct: 5, bonusAtkPct: 7, bonusHpPct: 8, rewardGold: 95000, rewardEssence: 28 },
  { index: 5, floorRange: 'Kat 51–60', minFloor: 51, maxFloor: 60, name: 'Buzul Mağarası', color: '#38bdf8', targetPoints: 250, bonusGoldPct: 18, bonusExpPct: 18, bonusDropPct: 6, bonusAtkPct: 8, bonusHpPct: 9, rewardGold: 145000, rewardEssence: 34 },
  { index: 6, floorRange: 'Kat 61–70', minFloor: 61, maxFloor: 70, name: 'Alevli Çöl Tapınağı', color: '#f97316', targetPoints: 280, bonusGoldPct: 20, bonusExpPct: 20, bonusDropPct: 6, bonusAtkPct: 9, bonusHpPct: 10, rewardGold: 220000, rewardEssence: 42 },
  { index: 7, floorRange: 'Kat 71–80', minFloor: 71, maxFloor: 80, name: 'Gölge Katedrali', color: '#a855f7', targetPoints: 320, bonusGoldPct: 22, bonusExpPct: 22, bonusDropPct: 7, bonusAtkPct: 10, bonusHpPct: 11, rewardGold: 320000, rewardEssence: 52 },
  { index: 8, floorRange: 'Kat 81–90', minFloor: 81, maxFloor: 90, name: 'Ejderha Zirvesi', color: '#ef4444', targetPoints: 360, bonusGoldPct: 25, bonusExpPct: 25, bonusDropPct: 8, bonusAtkPct: 12, bonusHpPct: 12, rewardGold: 480000, rewardEssence: 65 },
  { index: 9, floorRange: 'Kat 91–100', minFloor: 91, maxFloor: 100, name: 'Hiçlik Tahtı', color: '#e879f9', targetPoints: 420, bonusGoldPct: 32, bonusExpPct: 32, bonusDropPct: 10, bonusAtkPct: 16, bonusHpPct: 16, rewardGold: 800000, rewardEssence: 90 },
];

export function getZoneIndexForFloor(floor: number): number {
  const clamped = Math.max(1, Math.min(100, floor));
  return Math.min(9, Math.floor((clamped - 1) / 10));
}

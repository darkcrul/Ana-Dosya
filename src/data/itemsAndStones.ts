import {
  Chest,
  CombatStatKey,
  EquipSlot,
  HeroClass,
  Item,
  ItemAffix,
  MaterialId,
  PrestigeBadge,
  PrimaryStatKey,
  Rarity,
  SpecialAbilityId,
  Stone,
  StoneKind,
} from '../types/game';
import { HERO_CLASSES } from './classes';
import { ALL_EQUIP_SLOTS, rollItemQuality, rollItemSet } from './deepSystems';
import {
  MAX_ITEM_TIER,
  getItemTierBaseMult,
  getItemTierGearSpec,
  rollAwakenGoal,
  rollItemTierForDrop,
} from './activeEndgameSystems';

export const RARITY_META: Record<
  Rarity,
  { label: string; color: string; border: string; bg: string; mult: number; affixCount: number; sockets: number }
> = {
  common: {
    label: 'Sıradan',
    color: '#cbd5e1',
    border: 'border-slate-600/60',
    bg: 'bg-slate-800/40',
    mult: 1.0,
    affixCount: 1,
    sockets: 1,
  },
  rare: {
    label: 'Nadir',
    color: '#38bdf8',
    border: 'border-sky-500/50',
    bg: 'bg-sky-950/30',
    mult: 1.25,
    affixCount: 2,
    sockets: 1,
  },
  epic: {
    label: 'Destansı',
    color: '#c084fc',
    border: 'border-purple-500/50',
    bg: 'bg-purple-950/30',
    mult: 1.55,
    affixCount: 3,
    sockets: 2,
  },
  legendary: {
    label: 'Efsanevi',
    color: '#f59e0b',
    border: 'border-amber-500/60',
    bg: 'bg-amber-950/30',
    mult: 1.95,
    affixCount: 4,
    sockets: 2,
  },
  mythic: {
    label: 'Kadim',
    color: '#f43f5e',
    border: 'border-rose-500/60',
    bg: 'bg-rose-950/35',
    mult: 2.45,
    affixCount: 5,
    sockets: 3,
  },
};

export const SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'Silah',
  helmet: 'Kask',
  armor: 'Zırh',
  boots: 'Bot',
  ring1: 'Yüzük I',
  ring2: 'Yüzük II',
  necklace: 'Kolye',
};

export const STAT_LABELS: Record<CombatStatKey | PrimaryStatKey, { label: string; suffix: string }> = {
  str: { label: 'Güç', suffix: '' },
  int: { label: 'Zeka', suffix: '' },
  agi: { label: 'Çeviklik', suffix: '' },
  vit: { label: 'Dayanıklılık', suffix: '' },
  bonusDamagePct: { label: 'Fazladan Hasar', suffix: '%' },
  critChance: { label: 'Kritik Şansı', suffix: '%' },
  critDamage: { label: 'Kritik Hasar', suffix: '%' },
  attackSpeedPct: { label: 'Saldırı Hızı', suffix: '%' },
  skillDamagePct: { label: 'Yetenek Hasarı', suffix: '%' },
  lifestealPct: { label: 'Can Çalma', suffix: '%' },
  expBonusPct: { label: 'EXP Bonusu', suffix: '%' },
  goldBonusPct: { label: 'Altın Oranı', suffix: '%' },
  itemDropPct: { label: 'Eşya Düşürme', suffix: '%' },
  armorFlat: { label: 'Zırh', suffix: '' },
  maxHpFlat: { label: 'Maks. Can', suffix: '' },
  dodgePct: { label: 'Kaçınma', suffix: '%' },
};

export const MATERIAL_META: Record<MaterialId, { label: string; color: string; desc: string }> = {
  ironOre: { label: 'Demir Külçesi', color: '#94a3b8', desc: 'Zırh ve silah dövmede kullanılır.' },
  arcaneDust: { label: 'Büyü Özü', color: '#60a5fa', desc: 'Yüksek nadirlikte eşya üretimi için gerekir.' },
  shadowLeather: { label: 'Gölge Derisi', color: '#a78bfa', desc: 'Bot ve hafif ekipman üretiminde kullanılır.' },
  enchantPowder: { label: 'Efsun Tozu', color: '#f59e0b', desc: 'Eşyalara efsun basmak ve yükseltmek için gerekir.' },
  ancientFragment: { label: 'Kadim Parça', color: '#f43f5e', desc: 'Efsanevi ve Kadim ekipman üretiminin anahtarı.' },
};

export const SPECIAL_ABILITY_META: Record<SpecialAbilityId, { name: string; desc: string; color: string }> = {
  chainLightning: {
    name: 'Zincirleme Şimşek',
    desc: 'Saldırılarda %20 şansla +%55 Yıldırım büyü hasarı çarpar.',
    color: '#38bdf8',
  },
  vampireTouch: {
    name: 'Vampir Dokunuşu',
    desc: 'Her düşman öldürmede maksimum canın %6 kadarını yeniler.',
    color: '#ef4444',
  },
  armorPierce: {
    name: 'Zırh Delici',
    desc: 'Tüm saldırılar düşman zırhının %30 kısmını yok sayar.',
    color: '#f59e0b',
  },
  furyBurst: {
    name: 'Öfke Patlaması',
    desc: 'Kritik vuruşlar geçici olarak ek +%16 saldırı hızı kazandırır.',
    color: '#fb923c',
  },
  goldRain: {
    name: 'Altın Yağmuru',
    desc: 'Düşmanlardan ve Bosslardan ekstra +%25 altın düşürür.',
    color: '#fbbf24',
  },
  frostNova: {
    name: 'Buz Halkası',
    desc: 'Saldırılarda %15 şansla düşmanı 1.5 sn dondurur.',
    color: '#7dd3fc',
  },
  shieldGuard: {
    name: 'Aegis Kalkanı',
    desc: 'Canın %30 altına indiğinde 15 sn arayla maks. canın %22 kadar kalkan yeniler.',
    color: '#60a5fa',
  },
  critLightning: {
    name: 'Fırtına Mührü',
    desc: 'Her kritik vuruşta ek olarak +%40 yıldırım darbesi vurur.',
    color: '#a78bfa',
  },
  doubleFifth: {
    name: 'Çifte Yankı',
    desc: 'Her 5. normal saldırın 2x yıkıcı hasar verir.',
    color: '#f43f5e',
  },
};

export const STONE_TIER_NAMES: Record<1 | 2 | 3 | 4 | 5 | 6 | 7, { label: string; rarity: Rarity }> = {
  1: { label: 'Ham', rarity: 'common' },
  2: { label: 'İşlenmiş', rarity: 'rare' },
  3: { label: 'Saf', rarity: 'epic' },
  4: { label: 'Kusursuz', rarity: 'legendary' },
  5: { label: 'Efsanevi', rarity: 'legendary' },
  6: { label: 'Kadim', rarity: 'mythic' },
  7: { label: 'Melez Kadim', rarity: 'mythic' },
};

export const STONE_KINDS_META: Record<
  StoneKind,
  {
    baseName: string;
    color: string;
    stat?: CombatStatKey | PrimaryStatKey;
    baseVal?: number;
    secondaryStat?: CombatStatKey;
    secondaryVal?: number;
    desc: string;
  }
> = {
  ruby: {
    baseName: 'Yakut Taşı',
    color: '#ef4444',
    stat: 'bonusDamagePct',
    baseVal: 3,
    secondaryStat: 'armorFlat',
    secondaryVal: 5,
    desc: 'Fazladan Hasar ve Zırh kazandırır.',
  },
  sapphire: {
    baseName: 'Safir Taşı',
    color: '#3b82f6',
    stat: 'skillDamagePct',
    baseVal: 4,
    secondaryStat: 'expBonusPct',
    secondaryVal: 2.5,
    desc: 'Yetenek Hasarı ve az miktarda EXP Bonusu verir.',
  },
  emerald: {
    baseName: 'Zümrüt Taşı',
    color: '#10b981',
    stat: 'attackSpeedPct',
    baseVal: 3.5,
    secondaryStat: 'dodgePct',
    secondaryVal: 1.2,
    desc: 'Saldırı Hızı ve Kaçınma oranı verir.',
  },
  diamond: {
    baseName: 'Elmas Taşı',
    color: '#38bdf8',
    stat: 'critChance',
    baseVal: 1.8,
    secondaryStat: 'critDamage',
    secondaryVal: 8,
    desc: 'Kritik Vurma Şansı ve Kritik Hasar artırır.',
  },
  bloodstone: {
    baseName: 'Kan Taşı',
    color: '#dc2626',
    stat: 'lifestealPct',
    baseVal: 0.8,
    secondaryStat: 'maxHpFlat',
    secondaryVal: 35,
    desc: 'Can Çalma ve Maksimum Can sağlar.',
  },
  wisdom: {
    baseName: 'Bilgelik Taşı',
    color: '#a855f7',
    stat: 'expBonusPct',
    baseVal: 7,
    desc: 'EXP Bonusu sağlar. Prestij seviyesi ile etkisi katlanır!',
  },
  treasure: {
    baseName: 'Hazine Taşı',
    color: '#fbbf24',
    stat: 'goldBonusPct',
    baseVal: 9,
    desc: 'Altın Kazanma Oranı sağlar. Prestij seviyesi ile etkisi katlanır!',
  },
  rune: {
    baseName: 'Rün Taşı',
    color: '#f43f5e',
    desc: 'Ekipmana benzersiz savaş yeteneği ekler.',
  },
  hybrid: {
    baseName: 'Melez Taş',
    color: '#22d3ee',
    desc: 'İki farklı K6 taşın birleşiminden doğan K7 Kadim taş.',
  },
};

function rollAffixPoolForClass(heroClass: HeroClass): Array<CombatStatKey | PrimaryStatKey> {
  if (heroClass === 'warrior') {
    return ['str', 'vit', 'bonusDamagePct', 'lifestealPct', 'armorFlat', 'maxHpFlat', 'critChance', 'expBonusPct', 'goldBonusPct', 'itemDropPct'];
  }
  if (heroClass === 'paladin') {
    return ['vit', 'str', 'armorFlat', 'maxHpFlat', 'lifestealPct', 'bonusDamagePct', 'critChance', 'expBonusPct', 'goldBonusPct', 'itemDropPct'];
  }
  if (heroClass === 'mage' || heroClass === 'necromancer') {
    return ['int', 'skillDamagePct', 'critChance', 'critDamage', 'lifestealPct', 'bonusDamagePct', 'expBonusPct', 'goldBonusPct', 'itemDropPct', 'maxHpFlat'];
  }
  return ['agi', 'attackSpeedPct', 'critChance', 'critDamage', 'dodgePct', 'lifestealPct', 'bonusDamagePct', 'expBonusPct', 'goldBonusPct', 'itemDropPct'];
}

export function getMaxAffixesForRarity(rarity: Rarity): number {
  return Math.min(6, RARITY_META[rarity].affixCount + 1);
}

export function rollSingleAffix(
  heroClass: HeroClass,
  itemLevel: number,
  rarity: Rarity,
  forcedStat?: CombatStatKey | PrimaryStatKey,
  isEfsun = false
): ItemAffix {
  const pool = rollAffixPoolForClass(heroClass);
  const stat = forcedStat ?? pool[Math.floor(Math.random() * pool.length)];
  const mult = RARITY_META[rarity].mult;
  const pctFactor = 1 + (mult - 1) * 0.55;
  const flatFactor = mult * (1 + itemLevel * 0.045);
  const jitter = 0.85 + Math.random() * 0.3;

  let value = 1;
  switch (stat) {
    case 'str':
    case 'int':
    case 'agi':
    case 'vit':
      value = Math.max(2, Math.round(2.4 * flatFactor * jitter));
      break;
    case 'bonusDamagePct':
      value = Math.max(2, Math.round(3 * pctFactor * jitter));
      break;
    case 'skillDamagePct':
      value = Math.max(3, Math.round(4 * pctFactor * jitter));
      break;
    case 'critChance':
      value = Math.max(1, Number((1.4 * pctFactor * jitter).toFixed(1)));
      break;
    case 'critDamage':
      value = Math.max(4, Math.round(7 * pctFactor * jitter));
      break;
    case 'attackSpeedPct':
      value = Math.max(1.5, Number((2.4 * pctFactor * jitter).toFixed(1)));
      break;
    case 'lifestealPct':
      value = Math.max(0.5, Number((0.7 * pctFactor * jitter).toFixed(1)));
      break;
    case 'dodgePct':
      value = Math.max(0.6, Number((1.0 * pctFactor * jitter).toFixed(1)));
      break;
    case 'expBonusPct':
    case 'goldBonusPct':
      value = Math.max(2, Math.round(4 * pctFactor * jitter));
      break;
    case 'itemDropPct':
      value = Math.max(2, Math.round(3.5 * pctFactor * jitter));
      break;
    case 'armorFlat':
      value = Math.max(3, Math.round(4 * flatFactor * jitter));
      break;
    case 'maxHpFlat':
      value = Math.max(15, Math.round(22 * flatFactor * jitter));
      break;
  }

  return {
    id: `afx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    stat,
    value,
    isEfsun,
  };
}

export function rollRarity(floor: number, isBoss: boolean, rarityMult = 1): Rarity {
  const m = Math.max(0.01, Number.isFinite(rarityMult) ? rarityMult : 1);
  const r = Math.random() * 100;
  if (isBoss) {
    if (floor >= 40 && r < (5 + (floor - 40) * 0.28) * m) return 'mythic';
    if (floor >= 20 && r < (14 + (floor - 20) * 0.45) * m) return 'legendary';
    if (floor >= 10 && r < (floor === 10 ? 30 : 52 + floor * 0.25) * m) return 'epic';
    return 'rare';
  }
  if ((floor >= 55 || m >= 5) && r < (0.8 + Math.max(0, floor - 55) * 0.06) * m) return 'mythic';
  if ((floor >= 30 || m >= 3) && r < (2.5 + Math.max(0, floor - 30) * 0.09) * m) return 'legendary';
  if ((floor >= 12 || m >= 2) && r < (8 + Math.max(0, floor - 12) * 0.16) * m) return 'epic';
  if (r < (24 + Math.min(26, floor * 0.35)) * m) return 'rare';
  return 'common';
}

export function generateItem(
  heroClass: HeroClass,
  floor: number,
  options?: {
    forcedRarity?: Rarity;
    forcedSlot?: EquipSlot;
    prestige?: number;
    playerLevel?: number;
    exactLevel?: number;
    rarityMult?: number;
    dungeonTier?: number;
    isBoss?: boolean;
    bonusItemTier?: number;
    forcedItemTier?: number;
  }
): Item {
  const classDef = HERO_CLASSES[heroClass];
  const itemTier =
    options?.forcedItemTier !== undefined
      ? Math.max(0, Math.min(MAX_ITEM_TIER, Math.floor(options.forcedItemTier)))
      : rollItemTierForDrop(
          options?.dungeonTier ?? 0,
          options?.isBoss ?? false,
          options?.bonusItemTier ?? 0
        );
  const tierSpec = getItemTierGearSpec(itemTier);
  const slot =
    options?.forcedSlot ?? ALL_EQUIP_SLOTS[Math.floor(Math.random() * ALL_EQUIP_SLOTS.length)];
  let rarity = options?.forcedRarity ?? rollRarity(floor, false, options?.rarityMult ?? 1);
  if (itemTier >= 120) {
    rarity = 'mythic';
  } else if (itemTier >= 60 && (rarity === 'common' || rarity === 'rare' || rarity === 'epic')) {
    rarity = Math.random() < 0.55 ? 'mythic' : 'legendary';
  }
  const meta = RARITY_META[rarity];
  const prestige = options?.prestige ?? 0;

  const MAX_ITEM_LEVEL = 99;
  let itemLevel: number;
  if (options?.exactLevel !== undefined) {
    itemLevel = Math.max(1, Math.min(MAX_ITEM_LEVEL, options.exactLevel));
  } else {
    const rawLevel = Math.max(1, floor + Math.floor(Math.random() * 2) + Math.min(18, prestige * 4));
    itemLevel = Math.max(
      1,
      Math.min(
        MAX_ITEM_LEVEL,
        options?.playerLevel !== undefined ? Math.min(options.playerLevel + 10, rawLevel) : rawLevel
      )
    );
  }
  const namePool = classDef.slotNames[slot];
  const tierIdx = Math.min(namePool.length - 1, Math.floor(floor / 28));
  const baseName = namePool[tierIdx];

  const scale = meta.mult * (1 + itemLevel * 0.1 + Math.pow(itemLevel, 1.25) * 0.01);
  const armScale = meta.mult * (1 + itemLevel * 0.065);
  let baseAttack = 0;
  let baseArmor = 0;
  let baseHp = 0;
  const isJewelry = slot === 'ring1' || slot === 'ring2' || slot === 'necklace';

  if (slot === 'weapon') {
    baseAttack = Math.round(
      (heroClass === 'mage' || heroClass === 'necromancer'
        ? 11
        : heroClass === 'ninja'
        ? 10
        : heroClass === 'archer' || heroClass === 'paladin'
        ? 11.5
        : 12) * scale
    );
    baseHp = Math.round(8 * scale);
  } else if (slot === 'armor') {
    baseArmor = Math.round(
      (heroClass === 'paladin' ? 8 : heroClass === 'warrior' ? 7 : 5) * armScale
    );
    baseHp = Math.round(24 * scale);
  } else if (slot === 'helmet') {
    baseArmor = Math.round(4 * armScale);
    baseHp = Math.round(16 * scale);
    baseAttack = Math.round(3 * scale);
  } else if (slot === 'boots') {
    baseArmor = Math.round(3 * armScale);
    baseHp = Math.round(12 * scale);
    baseAttack = Math.round(3.5 * scale);
  } else if (slot === 'necklace') {
    baseAttack = Math.round(4 * scale);
    baseHp = Math.round(18 * scale);
  } else {
    baseAttack = Math.round(3 * scale);
    baseArmor = Math.round(2 * armScale);
  }

  // Diablo 4 Greater Affix chance per affix (K60+ = 40%, K120+ = 55%)
  const gaChance =
    tierSpec.gaChanceOverride ??
    (rarity === 'mythic'
      ? 0.28
      : rarity === 'legendary'
      ? 0.2
      : rarity === 'epic'
      ? 0.14
      : rarity === 'rare'
      ? 0.08
      : 0);

  const affixTargetCount = tierSpec.affixCountOverride ?? meta.affixCount;
  const socketTargetCount = tierSpec.socketsOverride ?? meta.sockets;

  const affixes: ItemAffix[] = [];
  for (let i = 0; i < affixTargetCount; i++) {
    let afx: ItemAffix;
    if (isJewelry && i === 0) {
      const jewelPool: Array<CombatStatKey | PrimaryStatKey> =
        slot === 'necklace'
          ? ['itemDropPct', 'expBonusPct', 'skillDamagePct']
          : ['critChance', 'critDamage', 'goldBonusPct', 'bonusDamagePct', 'attackSpeedPct'];
      afx = rollSingleAffix(
        heroClass,
        itemLevel,
        rarity,
        jewelPool[Math.floor(Math.random() * jewelPool.length)]
      );
    } else {
      afx = rollSingleAffix(heroClass, itemLevel, rarity);
    }
    if (gaChance > 0 && Math.random() < gaChance) {
      const isDecimal =
        afx.stat === 'critChance' ||
        afx.stat === 'lifestealPct' ||
        afx.stat === 'dodgePct' ||
        afx.stat === 'attackSpeedPct';
      afx = {
        ...afx,
        value: isDecimal ? Number((afx.value * 1.5).toFixed(1)) : Math.round(afx.value * 1.5),
        isGreater: true,
      };
    }
    affixes.push(afx);
  }

  const sellPrice = Math.round((14 + itemLevel * 4.5) * meta.mult * getItemTierBaseMult(itemTier));
  const qualityPct =
    itemTier >= 120
      ? Math.max(115, rollItemQuality(rarity))
      : itemTier >= 60
      ? Math.max(108, rollItemQuality(rarity))
      : rollItemQuality(rarity);
  const setId = rollItemSet(rarity);
  const awakenGoal = rollAwakenGoal(rarity, itemTier);
  const fullName = tierSpec.namePrefix
    ? `${tierSpec.namePrefix} ${baseName}`
    : `${meta.label} ${baseName}`;

  return {
    id: `itm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: fullName,
    slot,
    heroClass,
    rarity,
    itemLevel,
    upgradeLevel: 0,
    qualityPct,
    setId,
    baseAttack,
    baseArmor,
    baseHp,
    affixes,
    maxSockets: socketTargetCount,
    sockets: Array.from({ length: socketTargetCount }, () => null),
    sellPrice,
    ...(itemTier > 0 ? { itemTier } : {}),
    ...(awakenGoal ? { awakenGoal, awakenKills: 0 } : {}),
  };
}

export function generateStone(
  floor: number,
  forcedTier?: 1 | 2 | 3 | 4 | 5 | 6,
  forcedKind?: StoneKind,
  dungeonTier = 0
): Stone {
  const kinds: StoneKind[] = [
    'ruby',
    'sapphire',
    'emerald',
    'diamond',
    'bloodstone',
    'wisdom',
    'treasure',
    'rune',
  ];
  const kind = forcedKind ?? kinds[Math.floor(Math.random() * kinds.length)];

  let tier: 1 | 2 | 3 | 4 | 5 | 6 = forcedTier ?? 1;
  if (!forcedTier) {
    const roll = Math.random() * 100;
    if (dungeonTier >= 5 && roll < 8 + Math.min(18, (dungeonTier - 5) * 2)) tier = 6;
    else if (dungeonTier >= 2 && roll < 18 + Math.min(24, (dungeonTier - 2) * 3)) tier = 5;
    else if (floor >= 75 && roll < 12 + Math.min(20, dungeonTier * 3)) tier = 4;
    else if (floor >= 45 && roll < 26 + Math.min(18, dungeonTier * 2)) tier = 3;
    else if (floor >= 18 && roll < 44) tier = 2;
    else tier = 1;
  }

  return buildStoneByKindAndTier(kind, tier);
}

export function buildStoneByKindAndTier(
  kind: StoneKind,
  tier: 1 | 2 | 3 | 4 | 5 | 6,
  specialAbility?: SpecialAbilityId
): Stone {
  const safeKind: StoneKind = kind === 'hybrid' ? 'ruby' : kind;
  const meta = STONE_KINDS_META[safeKind];
  const tierMeta = STONE_TIER_NAMES[tier];
  const mult = Math.pow(1.48, tier - 1);

  if (safeKind === 'rune') {
    const abilities: SpecialAbilityId[] = [
      'chainLightning',
      'vampireTouch',
      'armorPierce',
      'furyBurst',
      'goldRain',
      'frostNova',
      'shieldGuard',
      'critLightning',
      'doubleFifth',
    ];
    const ab = specialAbility ?? abilities[Math.floor(Math.random() * abilities.length)];
    const abMeta = SPECIAL_ABILITY_META[ab];
    return {
      id: `stn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      kind: 'rune',
      tier,
      rarity: tierMeta.rarity,
      name: `${tierMeta.label} ${abMeta.name} Rünü`,
      specialAbility: ab,
      stat: 'bonusDamagePct',
      statValue: Math.round(1.5 * mult),
      runeLevel: 1,
      blessLevel: 0,
    };
  }

  return {
    id: `stn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind: safeKind,
    tier,
    rarity: tierMeta.rarity,
    name: `${tierMeta.label} ${meta.baseName}`,
    stat: meta.stat,
    statValue: meta.baseVal ? Number((meta.baseVal * mult).toFixed(1)) : undefined,
    secondaryStat: meta.secondaryStat,
    secondaryValue: meta.secondaryVal ? Number((meta.secondaryVal * mult).toFixed(1)) : undefined,
    blessLevel: 0,
  };
}

export function generateChest(floor: number): Chest {
  const rarity: Chest['rarity'] =
    floor >= 70 ? 'legendary' : floor >= 30 ? 'epic' : 'rare';
  const name =
    rarity === 'legendary'
      ? `Kat ${floor} Efsanevi Boss Sandığı`
      : rarity === 'epic'
      ? `Kat ${floor} Destansı Boss Sandığı`
      : `Kat ${floor} Nadir Boss Sandığı`;
  return {
    id: `chst-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    rarity,
    floorDropped: floor,
  };
}

export function getSalvageYield(item: Item): Record<MaterialId, number> {
  const mult = RARITY_META[item.rarity].mult;
  const lvScale = 1 + Math.floor(item.itemLevel / 18);
  const investScale = 1 + (item.upgradeLevel ?? 0) * 0.12 + (item.evolutionTier ?? 0) * 0.55;
  return {
    ironOre: Math.round(2 * mult * lvScale * investScale),
    arcaneDust: item.rarity !== 'common' ? Math.round(1.5 * mult * investScale) : 0,
    shadowLeather: Math.round((item.slot === 'boots' || item.slot === 'armor' ? 2 * mult : 1) * investScale),
    enchantPowder: Math.round(1.5 * mult * investScale),
    ancientFragment:
      item.rarity === 'legendary' || item.rarity === 'mythic' || (item.evolutionTier ?? 0) > 0
        ? Math.round(Math.max(1, 1 * mult) * (1 + (item.evolutionTier ?? 0) * 0.6))
        : 0,
  };
}

export function getPrestigeBadge(prestigeLevel: number): PrestigeBadge {
  const presets: Array<{ name: string; title: string; color: string }> = [
    { name: 'Çelik Yürek', title: 'İlk Zindan Fatihi', color: '#94a3b8' },
    { name: 'Gölge Avcısı', title: 'Kabusların Efendisi', color: '#38bdf8' },
    { name: 'Alev Taşıyıcı', title: 'Sönmeyen Meşale', color: '#f97316' },
    { name: 'Ejderha Katili', title: 'Kadim Pulların Hâkimi', color: '#a855f7' },
    { name: 'Ebedi Şampiyon', title: 'Zaman Dışı Savaşçı', color: '#f59e0b' },
  ];
  const idx = prestigeLevel - 1;
  if (idx < presets.length) {
    const p = presets[idx];
    return {
      level: prestigeLevel,
      name: p.name,
      title: p.title,
      bonusSummary: `Taş EXP/Altın x${(1 + prestigeLevel * 0.5).toFixed(1)} · +%${prestigeLevel * 30} Hasar · +%${prestigeLevel * 25} Can`,
      accentColor: p.color,
    };
  }
  return {
    level: prestigeLevel,
    name: `Hiçlik Hükümdarı #${prestigeLevel}`,
    title: `${prestigeLevel}. Prestij Mührü`,
    bonusSummary: `Taş EXP/Altın x${(1 + prestigeLevel * 0.5).toFixed(1)} · +%${prestigeLevel * 30} Hasar · +%${prestigeLevel * 25} Can`,
    accentColor: '#f43f5e',
  };
}

export function getCharacterPrestigeBadge(charPrestigeLevel: number): PrestigeBadge {
  const presets: Array<{ name: string; title: string; color: string }> = [
    { name: 'Çırak Üstat', title: 'Ruhunu Yeniden Döven', color: '#38bdf8' },
    { name: 'Bilinçli Usta', title: '99. Zirve Yolcusu', color: '#818cf8' },
    { name: 'Büyük Bilge', title: 'Yeteneklerin Efendisi', color: '#a855f7' },
    { name: 'Kusursuz Ruh', title: 'Ölümsüz Disiplin', color: '#ec4899' },
    { name: 'Efsanevi Üstat', title: 'Zamanı Aşan Kahraman', color: '#10b981' },
  ];
  const idx = charPrestigeLevel - 1;
  const bonusSummary = `+%${charPrestigeLevel * 10} Yet. Hasarı · +%${charPrestigeLevel * 4} Sal. Hızı · +%${(charPrestigeLevel * 2.5).toFixed(1)} Krit · +%${charPrestigeLevel * 15} Eşya Düşürme`;
  if (idx < presets.length) {
    const p = presets[idx];
    return {
      level: charPrestigeLevel,
      name: p.name,
      title: p.title,
      bonusSummary,
      accentColor: p.color,
    };
  }
  return {
    level: charPrestigeLevel,
    name: `Aşkın Üstat #${charPrestigeLevel}`,
    title: `${charPrestigeLevel}. Karakter Prestiji`,
    bonusSummary,
    accentColor: '#22d3ee',
  };
}

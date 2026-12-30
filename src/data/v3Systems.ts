import { CombatStatKey, EquipSlot, Item, PlayerProgress, StoneKind } from '../types/game';

// ============================================================
// 1. RUNEWORDS (DIABLO 2 TARZI RÜN KELİMELERİ)
// ============================================================
export interface RunewordDef {
  id: string;
  name: string;
  tagline: string;
  allowedSlots: EquipSlot[];
  sequence: StoneKind[];
  color: string;
  bonuses: Partial<Record<CombatStatKey, number>>;
  effectText: string;
}

export const RUNEWORD_DEFS: RunewordDef[] = [
  {
    id: 'void_breath',
    name: 'Hiçlik Nefesi',
    tagline: 'Gölgeyi keskinleştirir',
    allowedSlots: ['weapon'],
    sequence: ['ruby', 'diamond', 'rune'],
    color: '#c084fc',
    bonuses: {
      bonusDamagePct: 35,
      critChance: 10,
      critDamage: 45,
      lifestealPct: 4,
    },
    effectText: '+%35 Hasar, +%10 Kritik Şansı, +%45 Kritik Hasar, +%4 Can Çalma',
  },
  {
    id: 'dawn_oath',
    name: 'Şafak Yeminli',
    tagline: 'Büyü ve hızın kutsal birliği',
    allowedSlots: ['weapon'],
    sequence: ['sapphire', 'emerald', 'diamond'],
    color: '#38bdf8',
    bonuses: {
      skillDamagePct: 42,
      attackSpeedPct: 22,
      critChance: 8,
    },
    effectText: '+%42 Yetenek Hasarı, +%22 Saldırı Hızı, +%8 Kritik Şansı',
  },
  {
    id: 'immortal_steel',
    name: 'Ölümsüz Çelik',
    tagline: 'Kırılmaz duvar',
    allowedSlots: ['armor', 'helmet'],
    sequence: ['bloodstone', 'ruby', 'emerald'],
    color: '#10b981',
    bonuses: {
      maxHpFlat: 650,
      armorFlat: 85,
      lifestealPct: 5,
      dodgePct: 8,
    },
    effectText: '+650 Maks. Can, +85 Zırh, +%5 Can Çalma, +%8 Kaçınma',
  },
  {
    id: 'golden_reign',
    name: 'Altın Hüküm',
    tagline: 'Zenginlik ve bilgelik tacı',
    allowedSlots: ['helmet', 'armor'],
    sequence: ['treasure', 'wisdom', 'diamond'],
    color: '#facc15',
    bonuses: {
      goldBonusPct: 45,
      expBonusPct: 38,
      itemDropPct: 22,
      critDamage: 25,
    },
    effectText: '+%45 Altın, +%38 EXP, +%22 Eşya Düşürme, +%25 Kritik Hasar',
  },
  {
    id: 'storm_caller',
    name: 'Fırtına Çağı',
    tagline: 'Saf enerji akışı',
    allowedSlots: ['weapon'],
    sequence: ['emerald', 'sapphire', 'rune', 'diamond'],
    color: '#22d3ee',
    bonuses: {
      attackSpeedPct: 30,
      skillDamagePct: 55,
      critChance: 14,
      critDamage: 65,
    },
    effectText: '+%30 Saldırı Hızı, +%55 Yetenek Hasarı, +%14 Kritik Şansı, +%65 Kritik Hasar',
  },
  {
    id: 'crimson_mirror',
    name: 'Kızıl Ayna',
    tagline: 'Kanla beslenen zırh',
    allowedSlots: ['armor'],
    sequence: ['bloodstone', 'bloodstone', 'rune'],
    color: '#f43f5e',
    bonuses: {
      maxHpFlat: 900,
      lifestealPct: 7,
      bonusDamagePct: 28,
      armorFlat: 60,
    },
    effectText: '+900 Maks. Can, +%7 Can Çalma, +%28 Hasar, +60 Zırh',
  },
];

export function matchItemRuneword(item: Item | null | undefined): RunewordDef | null {
  if (!item || !item.sockets || item.sockets.length === 0) return null;
  const seq = item.sockets.filter(Boolean).map((s) => s!.kind);
  if (seq.length < 3) return null;
  for (const rw of RUNEWORD_DEFS) {
    if (!rw.allowedSlots.includes(item.slot)) continue;
    if (seq.length < rw.sequence.length) continue;
    let ok = true;
    for (let i = 0; i < rw.sequence.length; i++) {
      if (seq[i] !== rw.sequence[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return rw;
  }
  return null;
}

export function getActiveRunewords(player: PlayerProgress): Array<{ slot: EquipSlot; rw: RunewordDef }> {
  const out: Array<{ slot: EquipSlot; rw: RunewordDef }> = [];
  for (const [slot, item] of Object.entries(player.equipment)) {
    const rw = matchItemRuneword(item);
    if (rw) out.push({ slot: slot as EquipSlot, rw });
  }
  return out;
}

// ============================================================
// 2. COSMETICS: WINGS & AURAS (ARENA GÖRSEL EVRİMİ)
// ============================================================
export interface CosmeticDef {
  id: string;
  slot: 'wing' | 'aura';
  name: string;
  desc: string;
  primaryColor: string;
  secondaryColor: string;
  unlockLabel: string;
  isUnlocked: (player: PlayerProgress) => boolean;
}

export const COSMETIC_DEFS: CosmeticDef[] = [
  // Wings
  {
    id: 'wing_ember',
    slot: 'wing',
    name: 'Köz Kanatları',
    desc: 'Sıcak turuncu korlardan örülmüş ilk kanatlar.',
    primaryColor: '#f97316',
    secondaryColor: '#fde047',
    unlockLabel: 'Kat 10’a ulaş',
    isUnlocked: (p) => p.highestFloor >= 10 || (p.unlockedCosmetics?.includes('wing_ember') ?? false),
  },
  {
    id: 'wing_frost',
    slot: 'wing',
    name: 'Buzul Ruh Kanatları',
    desc: 'Soğuk kristal parıltılı zarif kanatlar.',
    primaryColor: '#38bdf8',
    secondaryColor: '#e0f2fe',
    unlockLabel: '25 Boss yen',
    isUnlocked: (p) => p.totalBossKills >= 25 || (p.unlockedCosmetics?.includes('wing_frost') ?? false),
  },
  {
    id: 'wing_seraph',
    slot: 'wing',
    name: 'Şafak Meleği Kanatları',
    desc: 'Altın ışık saçan kutsal kanat çifti.',
    primaryColor: '#facc15',
    secondaryColor: '#fef9c3',
    unlockLabel: 'Prestij 1+ veya Kat 50',
    isUnlocked: (p) =>
      p.prestige >= 1 || p.highestFloor >= 50 || (p.unlockedCosmetics?.includes('wing_seraph') ?? false),
  },
  {
    id: 'wing_void',
    slot: 'wing',
    name: 'Hiçlik Hükümdarı Kanatları',
    desc: 'Karanlık mor-kızıl çatlaklardan doğan kadim kanatlar.',
    primaryColor: '#a855f7',
    secondaryColor: '#f43f5e',
    unlockLabel: 'Sezon Pass 10 veya Kat 100',
    isUnlocked: (p) =>
      p.highestFloor >= 100 ||
      (p.seasonPass?.claimedTiers?.includes(10) ?? false) ||
      (p.unlockedCosmetics?.includes('wing_void') ?? false),
  },
  // Auras
  {
    id: 'aura_gold',
    slot: 'aura',
    name: 'Altın Şafak Hâlesi',
    desc: 'Karakterin etrafında dönen altın enerji halkası.',
    primaryColor: '#f59e0b',
    secondaryColor: '#fef08a',
    unlockLabel: '500 Canavar avla',
    isUnlocked: (p) => p.totalKills >= 500 || (p.unlockedCosmetics?.includes('aura_gold') ?? false),
  },
  {
    id: 'aura_storm',
    slot: 'aura',
    name: 'Şimşek Fırtınası Hâlesi',
    desc: 'Elektrik kıvılcımlı mavi savaş halkası.',
    primaryColor: '#38bdf8',
    secondaryColor: '#818cf8',
    unlockLabel: 'PvP 1100+ ELO veya Kule Kat 15',
    isUnlocked: (p) =>
      (p.pvp?.rating ?? 1000) >= 1100 ||
      (p.highestTowerFloor ?? 0) >= 15 ||
      (p.unlockedCosmetics?.includes('aura_storm') ?? false),
  },
  {
    id: 'aura_emerald',
    slot: 'aura',
    name: 'Zümrüt Yaşam Hâlesi',
    desc: 'Canlı yeşil doğa ve yenilenme enerjisi.',
    primaryColor: '#10b981',
    secondaryColor: '#6ee7b7',
    unlockLabel: 'Dünya Bossu 250K+ hasar',
    isUnlocked: (p) =>
      (p.worldBossBestDmg ?? 0) >= 250_000 || (p.unlockedCosmetics?.includes('aura_emerald') ?? false),
  },
  {
    id: 'aura_crimson',
    slot: 'aura',
    name: 'Kızıl Tutulma Hâlesi',
    desc: 'Sezon 1’e özel ateş ve gölge halkası.',
    primaryColor: '#ef4444',
    secondaryColor: '#c084fc',
    unlockLabel: 'Sezon Pass 15 veya Prestij 3',
    isUnlocked: (p) =>
      p.prestige >= 3 ||
      (p.seasonPass?.claimedTiers?.includes(15) ?? false) ||
      (p.unlockedCosmetics?.includes('aura_crimson') ?? false),
  },
];

export function getCosmeticById(id?: string | null): CosmeticDef | null {
  if (!id) return null;
  return COSMETIC_DEFS.find((c) => c.id === id) ?? null;
}

export function getWeaponGlowColor(upgradeLevel = 0, evolutionTier = 0): { color: string; intensity: number } | null {
  if (evolutionTier >= 12 || upgradeLevel >= 26) return { color: '#67e8f9', intensity: 1.0 }; // Kozmik
  if (evolutionTier >= 9 || upgradeLevel >= 21) return { color: '#e879f9', intensity: 1.0 };  // İlahi
  if (evolutionTier >= 6 || upgradeLevel >= 16) return { color: '#fbbf24', intensity: 1.0 };  // Kadim
  if (evolutionTier >= 1) return { color: '#f43f5e', intensity: 1.0 };
  if (upgradeLevel >= 15) return { color: '#f43f5e', intensity: 0.95 };
  if (upgradeLevel >= 12) return { color: '#c084fc', intensity: 0.8 };
  if (upgradeLevel >= 9) return { color: '#facc15', intensity: 0.65 };
  if (upgradeLevel >= 6) return { color: '#38bdf8', intensity: 0.5 };
  return null;
}

// ============================================================
// 3. SEASON PASS (SEZON 1: KIZIL TUTULMA — 20 AŞAMA)
// ============================================================
export const CURRENT_SEASON_ID = 'S1_KIZIL_TUTULMA';
export const CURRENT_SEASON_NAME = 'Sezon 1: Kızıl Tutulma';
export const SEASON_XP_PER_TIER = 400;

export interface SeasonTierDef {
  tier: number;
  xpReq: number;
  label: string;
  gold?: number;
  powder?: number;
  frag?: number;
  essence?: number;
  chests?: number;
  corDraconis?: number;
  bioExtract?: number;
  monsterStone?: number;
  cosmeticId?: string;
}

export const SEASON_TIERS: SeasonTierDef[] = Array.from({ length: 20 }, (_, i) => {
  const tier = i + 1;
  const xpReq = tier * SEASON_XP_PER_TIER;
  if (tier === 10) {
    return { tier, xpReq, label: 'Hiçlik Kanatları + 2 Sandık', chests: 2, cosmeticId: 'wing_void', frag: 8 };
  }
  if (tier === 15) {
    return { tier, xpReq, label: 'Kızıl Tutulma Hâlesi + 3 Kader Özü', essence: 3, cosmeticId: 'aura_crimson', frag: 12 };
  }
  if (tier === 20) {
    return { tier, xpReq, label: 'Büyük Final: 5 Sandık + 8 Kader Özü + 25 Kadim', chests: 5, essence: 8, frag: 25, gold: 500_000 };
  }
  if (tier % 5 === 0) {
    return { tier, xpReq, label: `${tier * 10}K Altın + 2 Sandık + 2 Kader Özü`, gold: tier * 10_000, chests: 2, essence: 2 };
  }
  if (tier % 3 === 0) {
    return { tier, xpReq, label: '+3 Cor Draconis + 2 Özüt + 1 Monster Stone', corDraconis: 3, bioExtract: 2, monsterStone: 1 };
  }
  return {
    tier,
    xpReq,
    label: `+${(tier * 6_000).toLocaleString('tr-TR')} Altın + ${10 + tier * 2} Efsun Tozu + ${Math.ceil(tier / 2)} Kadim`,
    gold: tier * 6_000,
    powder: 10 + tier * 2,
    frag: Math.ceil(tier / 2),
  };
});

export function getSeasonTierDef(tier: number): SeasonTierDef {
  const t = Math.max(1, Math.floor(tier));
  if (t <= SEASON_TIERS.length) return SEASON_TIERS[t - 1];
  const bonusIdx = t - SEASON_TIERS.length;
  return {
    tier: t,
    xpReq: t * SEASON_XP_PER_TIER,
    label: `Bonus K${bonusIdx}: ${2 + Math.floor(bonusIdx / 5)} Sandık + ${4 + bonusIdx} Kader Özü + ${10 + bonusIdx * 2} Kadim`,
    gold: Math.round(500_000 * Math.pow(1.15, Math.min(bonusIdx, 40))),
    chests: Math.min(10, 2 + Math.floor(bonusIdx / 5)),
    essence: 4 + bonusIdx,
    frag: 10 + bonusIdx * 2,
    corDraconis: bonusIdx % 2 === 0 ? 5 : 2,
  };
}

export function ensureSeasonPassState(cur?: { seasonId: string; xp: number; claimedTiers: number[] }) {
  if (!cur || cur.seasonId !== CURRENT_SEASON_ID) {
    return { seasonId: CURRENT_SEASON_ID, xp: 0, claimedTiers: [] };
  }
  return cur;
}

// ============================================================
// 4. ASYNC PVP ELO HELPERS & DUEL SIMULATOR
// ============================================================
export interface PvpFighterStats {
  userId: string;
  displayName: string;
  heroClass: string;
  level: number;
  prestige: number;
  rating: number;
  wins: number;
  losses: number;
  maxHp: number;
  attackPower: number;
  skillPower: number;
  armor: number;
  critChance: number;
  critDamage: number;
  attackSpeed: number;
  lifestealPct: number;
  dodgePct: number;
  activeTitle?: string | null;
  equippedWingId?: string | null;
  equippedAuraId?: string | null;
}

export function getPvpRankMeta(rating: number): { label: string; color: string } {
  if (rating >= 1800) return { label: 'Efsane', color: '#f43f5e' };
  if (rating >= 1500) return { label: 'Elmas', color: '#38bdf8' };
  if (rating >= 1300) return { label: 'Altın', color: '#facc15' };
  if (rating >= 1100) return { label: 'Gümüş', color: '#cbd5e1' };
  return { label: 'Bronz', color: '#d97706' };
}

export interface DuelRoundLog {
  round: number;
  actor: 'me' | 'opp';
  dmg: number;
  isCrit: boolean;
  isSkill: boolean;
  dodged: boolean;
  healed: number;
  meHp: number;
  oppHp: number;
}

export interface DuelSimulationResult {
  won: boolean;
  rounds: DuelRoundLog[];
  ratingDelta: number;
  finalMeHp: number;
  finalOppHp: number;
  meMaxHp: number;
  oppMaxHp: number;
}

export function simulatePvpDuel(me: PvpFighterStats, opp: PvpFighterStats): DuelSimulationResult {
  const meMax = Math.max(100, Math.round(me.maxHp));
  const oppMax = Math.max(100, Math.round(opp.maxHp));
  let meHp = meMax;
  let oppHp = oppMax;
  const rounds: DuelRoundLog[] = [];

  const swing = (
    atk: PvpFighterStats,
    def: PvpFighterStats,
    round: number,
    isMe: boolean
  ) => {
    const dodged = Math.random() * 100 < Math.min(45, def.dodgePct);
    if (dodged) return { dmg: 0, isCrit: false, isSkill: false, dodged: true, healed: 0 };
    const isSkill = round % 3 === 0;
    const base = isSkill ? atk.skillPower * 1.45 : atk.attackPower * Math.max(0.85, Math.min(1.5, atk.attackSpeed * 0.9));
    const mit = 100 / (100 + Math.max(0, def.armor));
    const isCrit = Math.random() * 100 < Math.min(85, atk.critChance);
    const variance = 0.92 + Math.random() * 0.16;
    const dmg = Math.max(1, Math.round(base * mit * (isCrit ? atk.critDamage / 100 : 1) * variance));
    const healed = Math.round(dmg * Math.min(0.25, atk.lifestealPct / 100));
    void isMe;
    return { dmg, isCrit, isSkill, dodged: false, healed };
  };

  for (let r = 1; r <= 24; r++) {
    // Me attacks
    const s1 = swing(me, opp, r, true);
    oppHp = Math.max(0, oppHp - s1.dmg);
    meHp = Math.min(meMax, meHp + s1.healed);
    rounds.push({ round: r, actor: 'me', ...s1, meHp, oppHp });
    if (oppHp <= 0) break;

    // Opponent attacks
    const s2 = swing(opp, me, r, false);
    meHp = Math.max(0, meHp - s2.dmg);
    oppHp = Math.min(oppMax, oppHp + s2.healed);
    rounds.push({ round: r, actor: 'opp', ...s2, meHp, oppHp });
    if (meHp <= 0) break;
  }

  const won = oppHp <= 0 || (meHp / meMax >= oppHp / oppMax);
  // Elo delta
  const expected = 1 / (1 + Math.pow(10, (opp.rating - me.rating) / 400));
  const ratingDelta = Math.round(32 * ((won ? 1 : 0) - expected));
  return {
    won,
    rounds,
    ratingDelta: won ? Math.max(8, ratingDelta) : Math.min(-6, ratingDelta),
    finalMeHp: meHp,
    finalOppHp: oppHp,
    meMaxHp: meMax,
    oppMaxHp: oppMax,
  };
}

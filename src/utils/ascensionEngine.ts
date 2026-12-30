import {
  AscensionState,
  BESTIARY_ENTRIES,
  BestiaryKind,
  EGO_PERSONALITIES,
  EgoPersonalityId,
  ELEMENT_CORES,
  ELEMENT_ORDER,
  ELEMENT_REACTIONS,
  ElementCoreId,
  ElementReactionDef,
  MAX_BESTIARY_SEALS,
  MAX_ELEMENT_LEVEL,
  MAX_SADDLE_LEVEL,
  MAX_SOUL_LINK_LEVEL,
  MOUNTS,
  MountId,
  SOUL_LINK_DEFS,
  SOUL_LINK_ORDER,
  ZONE_CONQUEST_DEFS,
  getBestiaryTierInfo,
  getEgoXpForLevel,
  getElementUpgradeCost,
  getReactionKey,
  getSaddleUpgradeCost,
  getSoulLinkUpgradeCost,
  getZoneIndexForFloor,
} from '../data/ascensionSystems';
import type {
  AscensionCombatTotals,
  EnemyEntity,
  HeroClass,
  PlayerProgress,
} from '../types/game';

const SLOTS_STORAGE_KEY = 'zindan_yukselisi_slots_v2';

export function createDefaultAscensionState(): AscensionState {
  return {
    soulEssence: 0,
    bestiaryKills: {},
    equippedSeals: [],
    elementLevels: {
      fire: 1,
      frost: 1,
      lightning: 1,
      shadow: 1,
      holy: 1,
    },
    activeElements: [],
    egoXp: 0,
    egoLevel: 1,
    egoCharge: 0,
    egoPersonality: 'bloodthirst',
    egoBurstUntil: 0,
    unlockedMounts: [],
    activeMountId: null,
    saddleLevels: {},
    soulLinkLevels: {
      warrior: 0,
      mage: 0,
      ninja: 0,
      paladin: 0,
      necromancer: 0,
      archer: 0,
    },
    conquestPoints: {},
    claimedZones: [],
  };
}

export function ensureAscensionState(
  player?: Partial<PlayerProgress> | null
): AscensionState {
  const def = createDefaultAscensionState();
  const raw = player?.ascension;
  if (!raw || typeof raw !== 'object') return def;

  const elementLevels: Record<ElementCoreId, number> = {
    fire: clampInt(raw.elementLevels?.fire, 1, MAX_ELEMENT_LEVEL),
    frost: clampInt(raw.elementLevels?.frost, 1, MAX_ELEMENT_LEVEL),
    lightning: clampInt(raw.elementLevels?.lightning, 1, MAX_ELEMENT_LEVEL),
    shadow: clampInt(raw.elementLevels?.shadow, 1, MAX_ELEMENT_LEVEL),
    holy: clampInt(raw.elementLevels?.holy, 1, MAX_ELEMENT_LEVEL),
  };

  const activeElements = Array.isArray(raw.activeElements)
    ? raw.activeElements
        .filter((e): e is ElementCoreId => ELEMENT_ORDER.includes(e as ElementCoreId))
        .slice(0, 2)
    : [];

  const validKinds = new Set(BESTIARY_ENTRIES.map((e) => e.kind));
  const equippedSeals = Array.isArray(raw.equippedSeals)
    ? raw.equippedSeals
        .filter((k): k is BestiaryKind => validKinds.has(k as BestiaryKind))
        .slice(0, MAX_BESTIARY_SEALS)
    : [];

  const unlockedMounts = Array.isArray(raw.unlockedMounts)
    ? Array.from(
        new Set(
          raw.unlockedMounts.filter((m): m is MountId => m in MOUNTS)
        )
      )
    : [];

  const activeMountId =
    raw.activeMountId && unlockedMounts.includes(raw.activeMountId)
      ? raw.activeMountId
      : unlockedMounts[0] ?? null;

  const egoPersonality: EgoPersonalityId =
    raw.egoPersonality && raw.egoPersonality in EGO_PERSONALITIES
      ? raw.egoPersonality
      : 'bloodthirst';

  const soulLinkLevels: Record<HeroClass, number> = {
    warrior: clampInt(raw.soulLinkLevels?.warrior, 0, MAX_SOUL_LINK_LEVEL),
    mage: clampInt(raw.soulLinkLevels?.mage, 0, MAX_SOUL_LINK_LEVEL),
    ninja: clampInt(raw.soulLinkLevels?.ninja, 0, MAX_SOUL_LINK_LEVEL),
    paladin: clampInt(raw.soulLinkLevels?.paladin, 0, MAX_SOUL_LINK_LEVEL),
    necromancer: clampInt(raw.soulLinkLevels?.necromancer, 0, MAX_SOUL_LINK_LEVEL),
    archer: clampInt(raw.soulLinkLevels?.archer, 0, MAX_SOUL_LINK_LEVEL),
  };

  const conquestPoints: Record<number, number> = {};
  if (raw.conquestPoints && typeof raw.conquestPoints === 'object') {
    for (const [k, v] of Object.entries(raw.conquestPoints)) {
      const idx = Number(k);
      if (Number.isInteger(idx) && idx >= 0 && idx < ZONE_CONQUEST_DEFS.length) {
        conquestPoints[idx] = Math.max(0, Math.floor(Number(v) || 0));
      }
    }
  }

  const claimedZones = Array.isArray(raw.claimedZones)
    ? Array.from(
        new Set(
          raw.claimedZones
            .map((z) => Number(z))
            .filter((z) => Number.isInteger(z) && z >= 0 && z < ZONE_CONQUEST_DEFS.length)
        )
      )
    : [];

  return {
    soulEssence: Math.max(0, Math.floor(Number(raw.soulEssence) || 0)),
    bestiaryKills:
      raw.bestiaryKills && typeof raw.bestiaryKills === 'object'
        ? { ...raw.bestiaryKills }
        : {},
    equippedSeals,
    elementLevels,
    activeElements,
    egoXp: Math.max(0, Math.floor(Number(raw.egoXp) || 0)),
    egoLevel: clampInt(raw.egoLevel, 1, 99),
    egoCharge: Math.max(0, Math.min(100, Number(raw.egoCharge) || 0)),
    egoPersonality,
    egoBurstUntil: Math.max(0, Number(raw.egoBurstUntil) || 0),
    unlockedMounts,
    activeMountId,
    saddleLevels:
      raw.saddleLevels && typeof raw.saddleLevels === 'object'
        ? { ...raw.saddleLevels }
        : {},
    soulLinkLevels,
    conquestPoints,
    claimedZones,
  };
}

function clampInt(val: unknown, min: number, max: number): number {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

// Cached cross-slot scan (reads real localStorage save slots safely)
let cachedSlotLevels: Record<HeroClass, number> | null = null;
let cachedSlotScanAt = 0;

export function scanOtherSaveSlotClassLevels(
  force = false
): Record<HeroClass, number> {
  const now = Date.now();
  if (!force && cachedSlotLevels && now - cachedSlotScanAt < 5000) {
    return cachedSlotLevels;
  }
  const best: Record<HeroClass, number> = {
    warrior: 0,
    mage: 0,
    ninja: 0,
    paladin: 0,
    necromancer: 0,
    archer: 0,
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(SLOTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const entry of parsed) {
            const hc = entry?.player?.heroClass as HeroClass | undefined;
            const lv = Number(entry?.player?.level) || 0;
            const pr = Number(entry?.player?.charPrestige) || 0;
            const effectiveLv = lv + pr * 20;
            if (hc && hc in best && effectiveLv > best[hc]) {
              best[hc] = effectiveLv;
            }
          }
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  cachedSlotLevels = best;
  cachedSlotScanAt = now;
  return best;
}

export function getActiveReactionPair(
  state: AscensionState
): ElementReactionDef | null {
  if (state.activeElements.length < 2) return null;
  const key = getReactionKey(state.activeElements[0], state.activeElements[1]);
  return ELEMENT_REACTIONS[key] ?? null;
}

export function getCrossSlotBonusLevel(rawSlotLevel: number): number {
  if (rawSlotLevel < 5) return 0;
  return Math.min(10, Math.floor(rawSlotLevel / 10));
}

export function getBestiaryEnemyDamageMult(
  player: PlayerProgress,
  enemyKind: EnemyEntity['kind']
): number {
  const asc = ensureAscensionState(player);
  const kills = asc.bestiaryKills[enemyKind] ?? 0;
  const { current } = getBestiaryTierInfo(kills);
  if (current.vsKindDmgPct <= 0) return 1;
  const sealActive = asc.equippedSeals.includes(enemyKind);
  const pct = current.vsKindDmgPct * (sealActive ? 1.5 : 1);
  return 1 + pct / 100;
}

export function getMountFirstStrikeMult(player: PlayerProgress): number {
  const asc = ensureAscensionState(player);
  if (!asc.activeMountId) return 1;
  const def = MOUNTS[asc.activeMountId];
  if (!def) return 1;
  const saddleLv = clampInt(asc.saddleLevels[asc.activeMountId], 1, MAX_SADDLE_LEVEL);
  const pct = def.baseFirstStrikePct + (saddleLv - 1) * def.saddleFirstStrikePerLv;
  return 1 + pct / 100;
}

export function getReadyConquestCount(state: AscensionState): number {
  let count = 0;
  for (const zone of ZONE_CONQUEST_DEFS) {
    const pts = state.conquestPoints[zone.index] ?? 0;
    if (pts >= zone.targetPoints && !state.claimedZones.includes(zone.index)) {
      count++;
    }
  }
  return count;
}

export function getAscensionBadgeCount(player: PlayerProgress): number {
  const asc = ensureAscensionState(player);
  let count = getReadyConquestCount(asc);
  if (asc.egoCharge >= 100) count++;
  // Can afford at least 1 soul link upgrade?
  for (const hc of SOUL_LINK_ORDER) {
    const lv = asc.soulLinkLevels[hc] ?? 0;
    if (lv < MAX_SOUL_LINK_LEVEL && asc.soulEssence >= getSoulLinkUpgradeCost(lv)) {
      count++;
      break;
    }
  }
  return count;
}

export function recordAscensionKill(
  prev: PlayerProgress,
  defeated: EnemyEntity,
  floor: number
): AscensionState {
  const asc = ensureAscensionState(prev);
  const isBoss = defeated.isBoss;
  const isElite = defeated.variant === 'elite';

  // 1. Canavar Ansiklopedisi
  const bestiaryKills = { ...asc.bestiaryKills };
  bestiaryKills[defeated.kind] = (bestiaryKills[defeated.kind] ?? 0) + 1;

  // 2. Ruh Özü (Soul Essence)
  const essenceGain = isBoss ? 8 + Math.floor(floor / 10) : isElite ? 2 : 1;

  // 3. Yaşayan Silah Ruhu (Ego XP & Charge)
  let egoXp = Number.isFinite(asc.egoXp) ? asc.egoXp + (isBoss ? 55 : isElite ? 16 : 6) : 0;
  let egoLevel = asc.egoLevel;
  let egoGuard = 0;
  while (egoGuard++ < 99 && egoLevel < 99) {
    const need = getEgoXpForLevel(egoLevel);
    if (!Number.isFinite(need) || need <= 0 || egoXp < need) break;
    egoXp -= need;
    egoLevel++;
  }
  const egoCharge = Math.min(100, asc.egoCharge + (isBoss ? 24 : isElite ? 8 : 3.5));

  // 4. Bölge Hakimiyeti (Conquest)
  const zoneIdx = getZoneIndexForFloor(floor);
  const zoneDef = ZONE_CONQUEST_DEFS[zoneIdx];
  const conquestPoints = { ...asc.conquestPoints };
  const prevPts = conquestPoints[zoneIdx] ?? 0;
  const ptsGain = isBoss ? 18 : isElite ? 5 : 2;
  conquestPoints[zoneIdx] = Math.min(zoneDef.targetPoints, prevPts + ptsGain);

  return {
    ...asc,
    soulEssence: asc.soulEssence + essenceGain,
    bestiaryKills,
    egoXp,
    egoLevel,
    egoCharge,
    conquestPoints,
  };
}

export function computeAscensionTotals(
  player: PlayerProgress
): AscensionCombatTotals {
  const asc = ensureAscensionState(player);
  const now = Date.now();

  let bonusDmgPct = 0;
  let skillDmgPct = 0;
  let atkPct = 0;
  let hpPct = 0;
  let armorPct = 0;
  let critChance = 0;
  let critDamage = 0;
  let atkSpdPct = 0;
  let lifestealPct = 0;
  let bossDmgPct = 0;
  let goldPct = 0;
  let expPct = 0;
  let dropPct = 0;
  let firstStrikePct = 0;

  // 1. Equipped Bestiary Seals (max 2)
  for (const kind of asc.equippedSeals) {
    const kills = asc.bestiaryKills[kind] ?? 0;
    const { current } = getBestiaryTierInfo(kills);
    bonusDmgPct += current.sealBonusDmgPct;
    dropPct += current.sealDropPct;
    if (kind === 'boss') {
      bossDmgPct += current.sealBonusDmgPct * 0.7;
    }
  }

  // 2. Element Cores & Active Reaction Pair
  for (const el of asc.activeElements) {
    const def = ELEMENT_CORES[el];
    const lv = clampInt(asc.elementLevels[el], 1, MAX_ELEMENT_LEVEL);
    const scale = lv - 1;
    bonusDmgPct += def.dmgPctPerLv * (1 + scale * 0.85);
    critDamage += def.critDmgPerLv * scale;
    atkSpdPct += def.atkSpdPerLv * scale;
    hpPct += def.hpPctPerLv * scale;
    skillDmgPct += def.skillDmgPerLv * scale;
  }
  const reaction = getActiveReactionPair(asc);
  if (reaction) {
    bonusDmgPct += reaction.bonusDmgPct;
    critChance += reaction.critChance;
    critDamage += reaction.critDamage;
    atkSpdPct += reaction.atkSpdPct;
    skillDmgPct += reaction.skillDmgPct;
    bossDmgPct += reaction.bossDmgPct;
    lifestealPct += reaction.lifestealPct;
    armorPct += reaction.armorPct;
    hpPct += reaction.hpPct;
  }

  // 3. Ego Weapon Personality & Active Burst
  const egoDef = EGO_PERSONALITIES[asc.egoPersonality];
  const egoScale = 1 + (asc.egoLevel - 1) * 0.08;
  bonusDmgPct += egoDef.bonusDmgPct * egoScale;
  critChance += egoDef.critChance;
  critDamage += egoDef.critDamage * (1 + (asc.egoLevel - 1) * 0.04);
  lifestealPct += egoDef.lifestealPct;
  armorPct += egoDef.armorPct * egoScale;
  hpPct += egoDef.hpPct * egoScale;
  skillDmgPct += egoDef.skillDmgPct * egoScale;
  goldPct += egoDef.goldPct * egoScale;
  dropPct += egoDef.dropPct * egoScale;
  bossDmgPct += egoDef.bossDmgPct * egoScale;

  const egoBurstActive = asc.egoBurstUntil > now;
  const egoBurstRemainingSec = egoBurstActive
    ? Math.max(0, Math.ceil((asc.egoBurstUntil - now) / 1000))
    : 0;
  if (egoBurstActive) {
    atkPct += egoDef.burstBonusDmgPct;
    atkSpdPct += 18;
    critChance += 8;
  }

  // 4. Mount & Saddle Mastery
  let activeMountName: string | null = null;
  let activeMountColor: string | null = null;
  if (asc.activeMountId && asc.unlockedMounts.includes(asc.activeMountId)) {
    const mDef = MOUNTS[asc.activeMountId];
    const saddleLv = clampInt(asc.saddleLevels[asc.activeMountId], 1, MAX_SADDLE_LEVEL);
    const sScale = saddleLv - 1;
    atkSpdPct += mDef.baseAtkSpdPct + sScale * mDef.saddleAtkSpdPerLv;
    hpPct += mDef.baseHpPct + sScale * mDef.saddleHpPerLv;
    armorPct += mDef.baseArmorPct + sScale * mDef.saddleArmorPerLv;
    firstStrikePct = mDef.baseFirstStrikePct + sScale * mDef.saddleFirstStrikePerLv;
    activeMountName = mDef.name;
    activeMountColor = mDef.color;
  }

  // 5. Cross-Slot Account Soul Links (real save slots + Soul Essence investment)
  const slotLevels = scanOtherSaveSlotClassLevels(false);
  for (const hc of SOUL_LINK_ORDER) {
    const def = SOUL_LINK_DEFS[hc];
    const investedLv = clampInt(asc.soulLinkLevels[hc], 0, MAX_SOUL_LINK_LEVEL);
    const slotBonusLv = getCrossSlotBonusLevel(slotLevels[hc] ?? 0);
    const totalLv = investedLv + slotBonusLv;
    if (totalLv <= 0) continue;
    bonusDmgPct += def.bonusDmgPerLv * totalLv;
    skillDmgPct += def.skillDmgPerLv * totalLv;
    critChance += def.critChancePerLv * totalLv;
    atkSpdPct += def.atkSpdPerLv * totalLv;
    armorPct += def.armorPctPerLv * totalLv;
    hpPct += def.hpPctPerLv * totalLv;
    lifestealPct += def.lifestealPerLv * totalLv;
    goldPct += def.goldPctPerLv * totalLv;
    dropPct += def.dropPctPerLv * totalLv;
    expPct += def.expPctPerLv * totalLv;
  }

  // 6. Claimed Zone Conquest Flags
  for (const zoneIdx of asc.claimedZones) {
    const zDef = ZONE_CONQUEST_DEFS[zoneIdx];
    if (!zDef) continue;
    goldPct += zDef.bonusGoldPct;
    expPct += zDef.bonusExpPct;
    dropPct += zDef.bonusDropPct;
    atkPct += zDef.bonusAtkPct;
    hpPct += zDef.bonusHpPct;
  }

  return {
    bonusDmgPct: Math.min(450, Math.round(bonusDmgPct)),
    skillDmgPct: Math.min(450, Math.round(skillDmgPct)),
    atkPct: Math.min(220, Math.round(atkPct)),
    hpPct: Math.min(260, Math.round(hpPct)),
    armorPct: Math.min(220, Math.round(armorPct)),
    critChance: Math.min(35, Number(critChance.toFixed(1))),
    critDamage: Math.min(260, Math.round(critDamage)),
    atkSpdPct: Math.min(110, Math.round(atkSpdPct)),
    lifestealPct: Math.min(20, Number(lifestealPct.toFixed(1))),
    bossDmgPct: Math.min(180, Math.round(bossDmgPct)),
    goldPct: Math.min(320, Math.round(goldPct)),
    expPct: Math.min(320, Math.round(expPct)),
    dropPct: Math.min(140, Math.round(dropPct)),
    firstStrikePct: Math.round(firstStrikePct),
    activeReactionName: reaction?.name ?? null,
    activeReactionColor: reaction?.color ?? null,
    activeReactionProcText: reaction?.procText ?? null,
    activeReactionProcChance: reaction?.procChance ?? 0,
    activeReactionProcMult: reaction?.procBonusMult ?? 0,
    egoLevel: asc.egoLevel,
    egoName: egoDef.name,
    egoColor: egoDef.color,
    egoCharge: Math.round(asc.egoCharge),
    egoBurstActive,
    egoBurstRemainingSec,
    activeMountName,
    activeMountColor,
    claimedZoneCount: asc.claimedZones.length,
    readyConquestCount: getReadyConquestCount(asc),
    soulEssence: asc.soulEssence,
  };
}

// ============================================================
// MUTATION HELPERS (Pure, immutable state updaters)
// ============================================================
export function toggleBestiarySeal(
  player: PlayerProgress,
  kind: BestiaryKind
): PlayerProgress | null {
  const asc = ensureAscensionState(player);
  const kills = asc.bestiaryKills[kind] ?? 0;
  const { current } = getBestiaryTierInfo(kills);
  if (current.tier < 1 && !asc.equippedSeals.includes(kind)) {
    return null; // Bronz kademe gerekli
  }
  const exists = asc.equippedSeals.includes(kind);
  let nextSeals: BestiaryKind[];
  if (exists) {
    nextSeals = asc.equippedSeals.filter((s) => s !== kind);
  } else if (asc.equippedSeals.length < MAX_BESTIARY_SEALS) {
    nextSeals = [...asc.equippedSeals, kind];
  } else {
    nextSeals = [asc.equippedSeals[1], kind];
  }
  return {
    ...player,
    ascension: { ...asc, equippedSeals: nextSeals },
  };
}

export function upgradeElementCore(
  player: PlayerProgress,
  core: ElementCoreId
): PlayerProgress | null {
  const asc = ensureAscensionState(player);
  const lv = asc.elementLevels[core] ?? 1;
  if (lv >= MAX_ELEMENT_LEVEL) return null;
  const cost = getElementUpgradeCost(lv);
  const dust = player.materials.arcaneDust ?? 0;
  if (player.gold < cost.gold || dust < cost.arcaneDust) return null;
  return {
    ...player,
    gold: player.gold - cost.gold,
    materials: {
      ...player.materials,
      arcaneDust: dust - cost.arcaneDust,
    },
    ascension: {
      ...asc,
      elementLevels: {
        ...asc.elementLevels,
        [core]: lv + 1,
      },
    },
  };
}

export function toggleElementBind(
  player: PlayerProgress,
  core: ElementCoreId
): PlayerProgress {
  const asc = ensureAscensionState(player);
  const exists = asc.activeElements.includes(core);
  let next: ElementCoreId[];
  if (exists) {
    next = asc.activeElements.filter((e) => e !== core);
  } else if (asc.activeElements.length < 2) {
    next = [...asc.activeElements, core];
  } else {
    next = [asc.activeElements[1], core];
  }
  return {
    ...player,
    ascension: { ...asc, activeElements: next },
  };
}

export function selectEgoPersonality(
  player: PlayerProgress,
  personality: EgoPersonalityId
): PlayerProgress | null {
  const asc = ensureAscensionState(player);
  const def = EGO_PERSONALITIES[personality];
  if (!def || asc.egoLevel < def.unlockLevel) return null;
  return {
    ...player,
    ascension: { ...asc, egoPersonality: personality },
  };
}

export function triggerEgoBurst(player: PlayerProgress): {
  next: PlayerProgress;
  quote: string;
  color: string;
} | null {
  const asc = ensureAscensionState(player);
  if (asc.egoCharge < 100) return null;
  const def = EGO_PERSONALITIES[asc.egoPersonality];
  const quote = def.quotes[Math.floor(Math.random() * def.quotes.length)] ?? 'RUH PATLAMASI!';
  return {
    next: {
      ...player,
      ascension: {
        ...asc,
        egoCharge: 0,
        egoBurstUntil: Date.now() + def.burstDurationSec * 1000,
      },
    },
    quote,
    color: def.color,
  };
}

export function unlockOrEquipMount(
  player: PlayerProgress,
  mountId: MountId
): PlayerProgress | null {
  const asc = ensureAscensionState(player);
  const def = MOUNTS[mountId];
  if (!def) return null;

  if (asc.unlockedMounts.includes(mountId)) {
    return {
      ...player,
      ascension: { ...asc, activeMountId: mountId },
    };
  }

  if (
    player.highestFloor < def.unlockFloor ||
    player.gold < def.unlockGold ||
    asc.soulEssence < def.unlockEssence
  ) {
    return null;
  }

  return {
    ...player,
    gold: player.gold - def.unlockGold,
    ascension: {
      ...asc,
      soulEssence: asc.soulEssence - def.unlockEssence,
      unlockedMounts: [...asc.unlockedMounts, mountId],
      activeMountId: mountId,
      saddleLevels: {
        ...asc.saddleLevels,
        [mountId]: 1,
      },
    },
  };
}

export function upgradeMountSaddle(
  player: PlayerProgress,
  mountId: MountId
): PlayerProgress | null {
  const asc = ensureAscensionState(player);
  if (!asc.unlockedMounts.includes(mountId)) return null;
  const lv = clampInt(asc.saddleLevels[mountId], 1, MAX_SADDLE_LEVEL);
  if (lv >= MAX_SADDLE_LEVEL) return null;
  const cost = getSaddleUpgradeCost(lv);
  const leather = player.materials.shadowLeather ?? 0;
  if (player.gold < cost.gold || leather < cost.shadowLeather) return null;
  return {
    ...player,
    gold: player.gold - cost.gold,
    materials: {
      ...player.materials,
      shadowLeather: leather - cost.shadowLeather,
    },
    ascension: {
      ...asc,
      saddleLevels: {
        ...asc.saddleLevels,
        [mountId]: lv + 1,
      },
    },
  };
}

export function upgradeSoulLink(
  player: PlayerProgress,
  heroClass: HeroClass
): PlayerProgress | null {
  const asc = ensureAscensionState(player);
  const lv = clampInt(asc.soulLinkLevels[heroClass], 0, MAX_SOUL_LINK_LEVEL);
  if (lv >= MAX_SOUL_LINK_LEVEL) return null;
  const cost = getSoulLinkUpgradeCost(lv);
  if (asc.soulEssence < cost) return null;
  return {
    ...player,
    ascension: {
      ...asc,
      soulEssence: asc.soulEssence - cost,
      soulLinkLevels: {
        ...asc.soulLinkLevels,
        [heroClass]: lv + 1,
      },
    },
  };
}

export function claimZoneConquest(
  player: PlayerProgress,
  zoneIndex: number
): PlayerProgress | null {
  const asc = ensureAscensionState(player);
  const zDef = ZONE_CONQUEST_DEFS[zoneIndex];
  if (!zDef) return null;
  const pts = asc.conquestPoints[zoneIndex] ?? 0;
  if (pts < zDef.targetPoints || asc.claimedZones.includes(zoneIndex)) return null;
  return {
    ...player,
    gold: player.gold + zDef.rewardGold,
    ascension: {
      ...asc,
      soulEssence: asc.soulEssence + zDef.rewardEssence,
      claimedZones: [...asc.claimedZones, zoneIndex],
    },
  };
}

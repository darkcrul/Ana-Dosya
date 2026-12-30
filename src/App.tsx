import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Backpack,
  BookOpen,
  Castle,
  Compass,
  Crown,
  Flame,
  Gift,
  Globe,
  Hammer,
  LayoutGrid,
  Menu,
  Pause,
  Play,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { EndgameConvertKind } from './components/AnalysisGuideModal';
import { BlacksmithPanel, CRAFT_RECIPES } from './components/BlacksmithPanel';
import { CharacterPanel } from './components/CharacterPanel';
import { CustomDifficultyEditor } from './components/CustomDifficultyEditor';
import { ArenaVfxEvent, DungeonArena2D } from './components/DungeonArena2D';
import { CombatStanceId, getActiveStanceDef } from './data/combatStances';
import { ensureMetinArenaState } from './data/metinArena';

const AnalysisGuideModal = lazy(() =>
  import('./components/AnalysisGuideModal').then((m) => ({ default: m.AnalysisGuideModal }))
);
const LegendarySystemsModal = lazy(() =>
  import('./components/LegendarySystemsModal').then((m) => ({ default: m.LegendarySystemsModal }))
);
const MetinArenaModal = lazy(() =>
  import('./components/MetinArenaModal').then((m) => ({ default: m.MetinArenaModal }))
);
import {
  ABILITY_STONE_FACET_GOLD,
  ABILITY_STONE_FACET_POWDER,
  ABILITY_STONE_NEW_GOLD,
  ABILITY_STONE_NEW_POWDER,
  ATLAS_NODES,
  countStoneSuccess,
  createNewAbilityStone,
  ensureLegendaryState,
  facetAbilityStone,
  getAtlasTotals,
  getAtlasUpgradeCost,
  isLegionLinkEligible,
  JOURNAL_MILESTONES as LEGENDARY_JOURNAL_MILESTONES,
  LEGION_LINK_DEFS,
  LegendaryTab,
  MW_FAILSTACK_THRESHOLD,
  PET_EVO_DEFS,
  PetRoleId,
  RELIC_STAGES,
} from './data/legendarySystems';
import { EventRoomModal } from './components/EventRoomModal';
import { InfoEncyclopediaModal, useGlobalEncyclopediaListener } from './components/InfoTogglePanel';
import { InventoryPanel } from './components/InventoryPanel';
import { OfflineIndicator, PWAInstallButton } from './components/PWAWidgets';
import type { V2HubTab } from './components/V2HubModal';
import type { V3HubTab } from './components/V3HubModal';
import type { V4HubTab } from './components/V4HubModal';
import type { V5HubTab } from './components/V5HubModal';
import { CenterCategory, CenterDestination, WorldCenterModal } from './components/WorldCenterModal';
import { ZONE_CONQUEST_DEFS, type AscensionTab } from './data/ascensionSystems';

const V2HubModal = lazy(() =>
  import('./components/V2HubModal').then((m) => ({ default: m.V2HubModal }))
);
const V3HubModal = lazy(() =>
  import('./components/V3HubModal').then((m) => ({ default: m.V3HubModal }))
);
const V4HubModal = lazy(() =>
  import('./components/V4HubModal').then((m) => ({ default: m.V4HubModal }))
);
const OmegaHubModal = lazy(() =>
  import('./components/OmegaHubModal').then((m) => ({ default: m.OmegaHubModal }))
);
const V5HubModal = lazy(() =>
  import('./components/V5HubModal').then((m) => ({ default: m.V5HubModal }))
);
const AscensionHubModal = lazy(() =>
  import('./components/AscensionHubModal').then((m) => ({ default: m.AscensionHubModal }))
);
import type { DiagnosticQuickAction } from './utils/saveAnalysis';
import { getClassElement, getZoneThemeForFloor } from './utils/zoneThemes';
import {
  BOSS_MECHANIC_META,
  canInfuseInto,
  getAwakenRerollCost,
  getInfusionCost,
  isGateBuffActive,
  performItemInfusion,
  rollAwakenPerk,
  rollBossMechanic,
} from './data/activeEndgameSystems';
import {
  claimZoneConquest,
  ensureAscensionState,
  getAscensionBadgeCount,
  getBestiaryEnemyDamageMult,
  getMountFirstStrikeMult,
  getReadyConquestCount,
  recordAscensionKill,
  selectEgoPersonality,
  toggleBestiarySeal,
  toggleElementBind,
  triggerEgoBurst,
  unlockOrEquipMount,
  upgradeElementCore,
  upgradeMountSaddle,
  upgradeSoulLink,
} from './utils/ascensionEngine';
import {
  compactNumbersInCombatText,
  computePresetAllocation,
  createExtractionState,
  generateBlackMarketV5,
  formatBigNum,
  formatCompactMult,
  getActiveWorldEvent,
  getBossMaxStagger,
  getDungeonTierMults,
  getExtractionRiskWinChance,
  getExtractionStepLoot,
  getMilestoneBossMeta,
  MAX_DUNGEON_TIER,
  registerTransmogFromItem,
  rollElementReaction,
  STAGGER_DMG_MULT,
  STAGGER_DURATION_MS,
  StatPresetId,
  ULTIMATE_DEFS,
} from './data/v5Systems';
import {
  ALL_RUNE_TYPES,
  computeSaveSizeKb,
  createRune,
  getBagExpansionCost,
  getPlayerMaxInventory,
  getPlayerMaxStones,
  getRuneCraftCost,
  getRunePolishCost,
  getRuneRarityForTier,
  getRuneUpgradeTierCost,
  getStoneCraftCost,
  getStoneSalvageYield,
  INVENTORY_EXPAND_STEP,
  isVaultWorthyItem,
  MAX_EQUIPPED_RUNES,
  RUNE_TYPES_META,
  STONE_BAG_EXPAND_STEP,
} from './data/runeAndCraftSystems';
import { computeHeroPowerScore, ShadowMercDoc, TRADE_MATERIAL_LABELS, TradeMaterialKey } from './utils/v5Online';
import {
  canSpendAnySkillPoint,
  computeMutatorMods,
  corruptItem,
  ensureOmegaState,
  GEM_MASTERY_MAX,
  getGemMasteryCost,
  resolveParagonXpGain,
  getRarityCodexWeight,
  getSkillRuneMod,
  getStoneEssenceYield,
  HUNTING_CONTRACTS,
  JOURNAL_MILESTONES,
  PARAGON_NODES,
  INFINITE_PARAGON_NODES,
  PARAGON_EXCHANGE_DEFS,
  ParagonExchangeId,
  computeInfiniteParagonSpend,
  rerollUnlockedAffixes,
} from './data/omegaSystems';
import { ensureSeasonPassState, getSeasonTierDef, SEASON_XP_PER_TIER } from './data/v3Systems';
import {
  ABYSS_RELICS,
  CARAVAN_TIERS,
  CaravanTierDef,
  computeScaledCaravanReward,
  computeTownPendingYield,
  craftCustomArtifactItem,
  ensureAutoRules,
  ensurePetGear,
  ensureTownState,
  FORGE_COST_ESSENCE,
  FORGE_COST_FRAG,
  FORGE_COST_GOLD,
  getActForFloor,
  getMaxOfflineSeconds,
  getMeltEssenceYield,
  getPetGearCost,
  getTownUpgradeCost,
  NpcChampionDef,
  PET_GEAR_MAX_LEVEL,
  PetFusionDef,
  TOWN_BUILDINGS,
} from './data/v4Systems';
import { InfoTopicId } from './data/gameEncyclopedia';
import {
  createEmptyDpsSnapshot,
  createWeeklyRiftEnemy,
  createWorldBossEnemy,
  DAILY_GOAL_DEFS,
  DecodedBuildShare,
  DpsSnapshot,
  DpsSourceKey,
  ensureDailyGoalsFresh,
  createDefaultLootFilter,
  evaluateLootFilter,
  EventRoomChoice,
  EventRoomDef,
  getCurrentWeeklyChallenge,
  getWorldBossRewardTier,
  rollRandomEventRoom,
  WORLD_BOSS_DURATION_SEC,
  compareItemPotentialPct,
  compareItemPowerPct,
  isSafeWeakerSalvageCandidate,
  getCurrentIsoWeekKey,
} from './data/v2Systems';
import { OfflineRewardModal } from './components/OfflineRewardModal';
import { PartyPanel } from './components/PartyPanel';
import { PrestigePanel } from './components/PrestigePanel';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { SkillTreePanel } from './components/SkillTreePanel';
import { SpecialDungeonModal } from './components/SpecialDungeonModal';
import { StoneForgePanel } from './components/StoneForgePanel';
import { TitleScreen } from './components/TitleScreen';
import { ACHIEVEMENTS, getClaimableAchievementCount } from './data/achievements';
import { HERO_CLASSES } from './data/classes';
import {
  applyAdaptiveAndMutatorScale,
  createEnemyForFloor,
  createSpecialDungeonEnemy,
  isBossFloor,
} from './data/dungeon';
import {
  buildStoneByKindAndTier,
  generateChest,
  generateItem,
  generateStone,
  getCharacterPrestigeBadge,
  getMaxAffixesForRarity,
  getPrestigeBadge,
  getSalvageYield,
  RARITY_META,
  rollRarity,
  rollSingleAffix,
  SLOT_LABELS,
  STAT_LABELS,
} from './data/itemsAndStones';
import {
  computeOfflineReward,
  createInitialBounties,
  generateBountyQuest,
  getPetFeedCost,
  MAX_DUNGEON_TICKETS,
  PET_DEFS,
  PET_MAX_LEVEL,
  SPECIAL_DUNGEON_DEFS,
  TICKET_REGEN_MS,
} from './data/petsAndQuests';
import {
  getBulkRelicUpgradeCost,
  getRelicPrestigeCost,
  SEBNEM_DEFS,
  SEBNEM_MAX_LEVEL,
  SEBNEM_ORDER,
  TALISMAN_DEFS,
  TALISMAN_MAX_LEVEL,
  TALISMAN_ORDER,
} from './data/talismansAndDew';
import {
  canReawakenWorld,
  computeReawakeningBonuses,
  ensureReawakeningState,
  getReawakeningNodeCost,
  getReawakeningPassivePerMin,
  getReawakeningShardGain,
  REAWAKENING_NODES,
  ReawakeningNodeId,
} from './data/reawakening';
import {
  BOSS_SLAYER_NODES,
  BOSS_SLAYER_SHOP_ITEMS,
  BossSlayerNodeId,
  BossSlayerShopItemId,
  computeBossSlayerTreeBonuses,
  getBossSlayerNodeCost,
  getBossSlayerPointsForRank,
} from './data/bossSlayerShop';
import {
  ALL_EQUIP_SLOTS,
  buildHybridStone,
  canSynthesizeHybrid,
  COMPANION_RANK_META,
  computeCurseMods,
  CONSTELLATION_NODES,
  CURSE_DEFS,
  getDifficultyCostMult,
  getDrillSocketCost,
  getPolishCost,
  getRuneLevelMult,
  getSetSealCost,
  getStoneBlessCost,
  getTransferCost,
  ITEM_SET_META,
  ITEM_SET_ORDER,
  MAX_COMPANION_RANK,
  MAX_RUNE_LEVEL,
  MAX_SOCKETS_LIMIT,
  MAX_STONE_BLESS,
  RELIC_DEFS,
  STONE_BLESS_LABELS,
  SUBCLASS_SWITCH_GOLD,
  SUBCLASS_UNLOCK_LEVEL,
  tryRollRelicDrop,
} from './data/deepSystems';
import {
  computeTacticMods,
  createTowerEnemy,
  evaluateTitleUnlocked,
  FORMATION_META,
  generateBlackMarketStock,
  generateDungeonDoors,
  getBondXpNeeded,
  getItemAbsorbXp,
  getMaxActiveTactics,
  getPetCollarCost,
  getPetCollarMult,
  getPetEvolutionStage,
  getSlotMasteryXpNeeded,
  MARKET_REFRESH_GOLD,
  MARKET_REFRESH_MS,
  MATERIAL_ALCHEMY_RECIPES,
  MAX_PET_COLLAR_LEVEL,
  MAX_SLOT_MASTERY_LEVEL,
  PET_ATTACK_LABELS,
  TITLE_DEFS,
  TITLE_ORDER,
} from './data/grandSystems';
import {
  ASPECT_DEFS,
  ASPECT_IMPRINT_GOLD,
  ASPECT_IMPRINT_POWDER,
  BIOLOGIST_EXTRACT_GOLD_COST,
  BIOLOGIST_QUESTS,
  CHAOS_STONE_KILL_REQ,
  COR_DRACONIS_GOLD_COST,
  createChaosStoneEnemy,
  createDefaultBiologistState,
  createDefaultSash,
  createMonsterStoneEnemy,
  DRAGON_ELEMENTS,
  DRAGON_WHEEL_MAX_ENERGY_SEC,
  batchProcessDragonStones,
  DRAGON_FUSE_CHANCES,
  DRAGON_MAX_TIER,
  DRAGON_WHEEL_MAX_PLUS,
  getAspectPowerValue,
  getDragonStoneName,
  getDragonWheelPlusCost,
  getMasterworkCost,
  getSashPlusCost,
  getUniqueAccessoryName,
  getUniqueMergeCostGold,
  MASTERWORK_RESET_GOLD,
  MAX_MASTERWORK_LEVEL,
  MAX_UNIQUE_EQUIPPED,
  rollDragonStone,
  rollOldUniqueAccessory,
  rollRandomAspect,
  SASH_GRADES,
  SASH_MAX_PLUS,
  TIME_ELIXIR_GOLD_COST,
} from './data/crossoverSystems';
import {
  AspectId,
  AstralLevels,
  BountyQuest,
  BountyQuestKind,
  BuildPreset,
  Chest,
  CombatText,
  ConstellationNodeId,
  CurseId,
  CustomDifficultyConfig,
  DifficultyMode,
  DragonStone,
  DragonStoneElement,
  DungeonDoorOption,
  EnemyEntity,
  EquipSlot,
  GameScreen,
  HeroClass,
  Item,
  ItemSetId,
  LootFilterConfig,
  MaterialId,
  OfflineRewardSummary,
  PauseReason,
  PetId,
  PlayerProgress,
  PrimaryStatKey,
  Rarity,
  RuneItem,
  RuneTypeId,
  SebnemId,
  SkillNode,
  SpecialDungeonMode,
  Stone,
  StoneKind,
  SubclassId,
  TacticId,
  TalismanId,
  TitleId,
  UniqueAccessoryItem,
  WorkspaceTab,
  AutoRulesState,
  CombatStatKey,
  MutatorId,
  TriggerRuneId,
  Spec2AutoMode,
  Spec2BranchId,
} from './types/game';
import { getSpec2ActiveSkillById, SPEC2_BRANCHES } from './data/spec2System';
import {
  autoAllocateSpec2,
  autoEquipSpec2ActivesForState,
  claimSpec2Quest,
  deleteSpec2Template,
  ensureSpec2State,
  loadSpec2Template,
  performSpec2Prestige,
  resetSpec2Branch,
  saveSpec2Template,
  SPEC2_MAX_EQUIPPED_ACTIVES,
  spendSpec2InfiniteMastery,
  Spec2InfiniteKey,
  syncSpec2MilestonesForValues,
  upgradeSpec2Node,
} from './utils/spec2Engine';
import {
  deleteSaveSlot,
  findFirstEmptySlot,
  getSlotPreviews,
  loadAllSaveSlots,
  SaveSlotEntry,
  saveToSlot,
} from './utils/saveManager';
import { GuideTarget, OmegaGuideTab, runLiveAnalysis } from './utils/liveAdvisor';
import { sound } from './utils/sound';
import {
  ASTRAL_UPGRADES_META,
  autoManagePartyMember,
  computePartyMemberStats,
  computePlayerStats,
  createEmptyPartyMember,
  createInitialPlayerState,
  DEFAULT_CUSTOM_DIFFICULTY,
  DIFFICULTY_META,
  expNeededForLevel,
  CLASSIC_EVOLUTION_CAP,
  getAstralUpgradeCost,
  getEvolutionRankInfo,
  getItemEvolutionCost,
  getItemHoneConfig,
  getItemUpgradeCost,
  resolveDifficultyMeta,
  getPartyRecruitCost,
  getPartyRewardMult,
  getPotionCooldown,
  getPotionHealPct,
  compareItems,
  getPotionUpgradeCost,
  getPrestigeDifficultyTier,
  getSkillMasterySpent,
  getTrainingCost,
  GOLD_TRAINING_COSTS,
  MAX_ITEM_EVOLUTION,
  MAX_ITEM_TRANSCEND_UPGRADE,
  MAX_ITEM_UPGRADE,
  MAX_LEVEL,
  MAX_PARTY_COMPANIONS,
  POTION_MAX_LEVEL,
  SKILL_MASTERY_META,
} from './utils/statsEngine';

const MAX_INVENTORY = 80;
const MAX_STONES = 150;

function applyCurseToEnemy(mob: EnemyEntity, activeCurses?: CurseId[]): EnemyEntity {
  const mods = computeCurseMods(activeCurses);
  if (mods.enemyHpMult === 1 && mods.enemyArmorMult === 1) return mob;
  const maxHp = Math.max(1, Math.round(mob.maxHp * mods.enemyHpMult));
  return {
    ...mob,
    maxHp,
    hp: maxHp,
    armor: Math.round(mob.armor * mods.enemyArmorMult),
  };
}

function applyDungeonTierToEnemy(mob: EnemyEntity, rawTier?: number): EnemyEntity {
  const mults = getDungeonTierMults(rawTier);
  const bossMechanic = mob.isBoss ? rollBossMechanic(mob.floor, mults.tier) : undefined;
  if (mults.tier <= 0) {
    return bossMechanic ? { ...mob, bossMechanic, mechanicProgress: 0 } : mob;
  }
  const milestone = mob.isBoss ? getMilestoneBossMeta(mults.tier) : null;
  const maxHp = Math.max(1, Math.round(mob.maxHp * mults.hpMult * (milestone ? milestone.hpMult : 1)));
  const maxShield = milestone
    ? Math.max(Math.round((mob.maxShield ?? 0) * mults.hpMult), Math.round(maxHp * milestone.shieldPct))
    : mob.maxShield && mob.maxShield > 0
    ? Math.round(mob.maxShield * mults.hpMult)
    : mob.maxShield;
  return {
    ...mob,
    ...(milestone
      ? {
          name: milestone.title,
          k150Phase: 1 as const,
          milestoneTier: milestone.rankTier,
          milestoneMechanicName: milestone.mechanicLabel,
          k150SpecialName: milestone.specials[0],
          k150SpecialTimer: milestone.rankTier >= 500 ? 5.2 : 6.2,
        }
      : {}),
    maxHp,
    hp: maxHp,
    attack: Math.max(1, Math.round(mob.attack * mults.atkMult * (milestone ? milestone.atkMult : 1))),
    armor: Math.round(mob.armor * mults.armorMult * (milestone ? milestone.armorMult : 1)),
    ...(maxShield !== undefined ? { maxShield, shield: maxShield } : {}),
    ...(bossMechanic ? { bossMechanic, mechanicProgress: 0 } : {}),
  };
}

const STAR_BOSS_MILESTONES = [10, 25, 50, 100, 200];

function grantStarMilestones(
  level: number,
  totalBossKills: number,
  existing: string[] | undefined
): { added: number; nextGranted: string[] } {
  const next = new Set(existing ?? []);
  let added = 0;
  for (let lv = 10; lv <= Math.min(90, level); lv += 10) {
    const key = `lv-${lv}`;
    if (!next.has(key)) {
      next.add(key);
      added += 1;
    }
  }
  for (const bm of STAR_BOSS_MILESTONES) {
    if (totalBossKills >= bm) {
      const key = `boss-${bm}`;
      if (!next.has(key)) {
        next.add(key);
        added += 1;
      }
    }
  }
  return { added, nextGranted: Array.from(next) };
}

function rescueItemStones(item: Item): Stone[] {
  return item.sockets.filter((s): s is Stone => s !== null);
}

function isProtectedItem(item: Item): boolean {
  return Boolean(
    item.locked ||
      item.upgradeLevel > 0 ||
      (item.evolutionTier ?? 0) > 0 ||
      (item.masterworkLevel ?? 0) > 0 ||
      Boolean(item.imprintedAspect) ||
      item.sockets.some((s) => s !== null)
  );
}

function routeDroppedItemsThroughFilter(items: Item[], prev: PlayerProgress) {
  const bulkAutoOn = prev.bulkAutoEnabled ?? true;
  const autoVaultOn = prev.autoVaultEnabled ?? false;
  const smartFilter = prev.lootFilter;
  const autoMode = prev.autoLootMode ?? 'off';
  const autoMax = prev.autoLootMaxRarity ?? 'common';
  const rarRank: Rarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];
  const maxAutoIdx = rarRank.indexOf(autoMax);

  const kept: Item[] = [];
  const vaulted: Item[] = [];
  let goldGain = 0;
  let soldCount = 0;
  let salvagedCount = 0;
  let lockedCount = 0;
  const matAdd = {
    ironOre: 0,
    arcaneDust: 0,
    shadowLeather: 0,
    enchantPowder: 0,
    ancientFragment: 0,
  };

  for (const it of items) {
    if (autoVaultOn && isVaultWorthyItem(it, prev.autoVaultMinTier ?? 0, prev.equipment[it.slot]?.itemTier ?? 0)) {
      vaulted.push({ ...it, locked: true });
      lockedCount += 1;
      continue;
    }
    if (!bulkAutoOn) {
      kept.push(it);
      continue;
    }
    if (smartFilter?.enabled) {
      const ev = evaluateLootFilter(it, smartFilter, prev.equipment[it.slot]);
      if (!ev.keep) {
        if (smartFilter.action === 'sell') {
          goldGain += it.sellPrice;
          soldCount += 1;
        } else {
          const y = getSalvageYield(it);
          matAdd.ironOre += y.ironOre;
          matAdd.arcaneDust += y.arcaneDust;
          matAdd.shadowLeather += y.shadowLeather;
          matAdd.enchantPowder += y.enchantPowder;
          matAdd.ancientFragment += y.ancientFragment;
          salvagedCount += 1;
        }
      } else if (ev.autoLock && !it.locked) {
        lockedCount += 1;
        kept.push({ ...it, locked: true });
      } else {
        kept.push(it);
      }
    } else if (autoMode !== 'off' && rarRank.indexOf(it.rarity) <= maxAutoIdx) {
      if (autoMode === 'sell') {
        goldGain += it.sellPrice;
        soldCount += 1;
      } else {
        const y = getSalvageYield(it);
        matAdd.ironOre += y.ironOre;
        matAdd.arcaneDust += y.arcaneDust;
        matAdd.shadowLeather += y.shadowLeather;
        matAdd.enchantPowder += y.enchantPowder;
        matAdd.ancientFragment += y.ancientFragment;
        salvagedCount += 1;
      }
    } else {
      kept.push(it);
    }
  }

  return { kept, vaulted, goldGain, matAdd, soldCount, salvagedCount, lockedCount };
}

function trimInventorySafely(items: Item[], max = MAX_INVENTORY): Item[] {
  if (items.length <= max) return items;
  const protectedItems: Item[] = [];
  const disposableItems: Item[] = [];
  for (const it of items) {
    if (isProtectedItem(it)) protectedItems.push(it);
    else disposableItems.push(it);
  }
  const keepDisposable = Math.max(0, max - protectedItems.length);
  const kept = new Set<string>([
    ...protectedItems.slice(0, Math.max(max, protectedItems.length)).map((i) => i.id),
    ...disposableItems.slice(0, keepDisposable).map((i) => i.id),
  ]);
  return items.filter((i) => kept.has(i.id));
}

function advanceBounties(
  quests: BountyQuest[] | undefined,
  kind: BountyQuestKind,
  amount = 1
): BountyQuest[] {
  const list = quests && quests.length > 0 ? quests : createInitialBounties(1, 0);
  if (amount <= 0) return list;
  return list.map((q) =>
    q.kind === kind && q.progress < q.target
      ? { ...q, progress: Math.min(q.target, q.progress + amount) }
      : q
  );
}

function applyShieldToEnemy(target: EnemyEntity, dmg: number, staggerFactor = 1): number {
  const now = Date.now();
  // Boss Stagger / Break Bar logic
  let effectiveDmg = dmg;
  if (target.isBoss) {
    if (!target.maxStagger || target.maxStagger <= 0) {
      target.maxStagger = getBossMaxStagger(target.maxHp);
      target.stagger = target.maxStagger;
    }
    if ((target.staggeredUntil ?? 0) > now) {
      effectiveDmg = Math.round(dmg * STAGGER_DMG_MULT);
    } else if ((target.stagger ?? 0) > 0) {
      const nextStagger = Math.max(0, (target.stagger ?? 0) - dmg * 0.45 * staggerFactor);
      target.stagger = nextStagger;
      if (nextStagger <= 0) {
        target.staggeredUntil = now + STAGGER_DURATION_MS;
        sound.playStaggerBreak();
      }
    } else if ((target.staggeredUntil ?? 0) <= now) {
      target.stagger = target.maxStagger;
    }
  }
  const curShield = target.shield ?? 0;
  if (curShield <= 0) {
    target.hp -= effectiveDmg;
    return effectiveDmg;
  }
  const absorbed = Math.min(curShield, effectiveDmg);
  target.shield = curShield - absorbed;
  const rem = effectiveDmg - absorbed;
  if (rem > 0) target.hp -= rem;
  return effectiveDmg;
}

export default function App() {
  const initialSlots = useMemo(() => loadAllSaveSlots(), []);
  const initialSaved = useMemo(
    () => initialSlots.find((s) => s !== null) ?? null,
    [initialSlots]
  );

  const [saveSlots, setSaveSlots] = useState<(SaveSlotEntry | null)[]>(() => initialSlots);
  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(() => {
    const first = initialSlots.findIndex((s) => s !== null);
    return first >= 0 ? first : null;
  });
  const [saveModalOpen, setSaveModalOpen] = useState<boolean>(false);

  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('character');
  const [mobileSection, setMobileSection] = useState<
    'arena' | 'character' | 'inventory' | 'workshop' | 'prestige'
  >('arena');
  const [player, setPlayer] = useState<PlayerProgress>(
    () => initialSaved?.player ?? createInitialPlayerState('warrior')
  );
  const [floor100Cleared, setFloor100Cleared] = useState<boolean>(
    () => initialSaved?.floor100Cleared ?? false
  );
  const [k150BossModalOpen, setK150BossModalOpen] = useState<boolean>(false);

  const stats = useMemo(() => computePlayerStats(player), [player]);
  const partyStatsMap = useMemo(() => {
    const out: Record<string, ReturnType<typeof computePartyMemberStats>> = {};
    for (const m of player.party ?? []) {
      out[m.id] = computePartyMemberStats(m, player.prestige, player.charPrestige ?? 0);
    }
    return out;
  }, [player.party, player.prestige, player.charPrestige]);
  const partyMaxHpMap = useMemo(() => {
    const out: Record<string, number> = {};
    for (const [id, st] of Object.entries(partyStatsMap)) {
      out[id] = st.maxHp;
    }
    return out;
  }, [partyStatsMap]);

  const [encyclopediaOpen, setEncyclopediaOpen] = useState(false);
  const [encyclopediaTopic, setEncyclopediaTopic] = useState<InfoTopicId | undefined>(undefined);
  const handleOpenEncyclopedia = useCallback((topicId?: InfoTopicId) => {
    setEncyclopediaTopic(topicId);
    setEncyclopediaOpen(true);
  }, []);
  useGlobalEncyclopediaListener(handleOpenEncyclopedia);

  // V2 Hub, Smart Loot Filter stats, Real-Time DPS, Event Rooms & World Boss
  const [v2ModalOpen, setV2ModalOpen] = useState(false);
  const [v2ModalTab, setV2ModalTab] = useState<V2HubTab>('town');
  // V3 Hub
  const [v3ModalOpen, setV3ModalOpen] = useState(false);
  const [v3ModalTab, setV3ModalTab] = useState<V3HubTab>('runewords');
  // V4 Hub (Offline Empire)
  const [v4ModalOpen, setV4ModalOpen] = useState(false);
  const [v4ModalTab, setV4ModalTab] = useState<V4HubTab>('town');
  // Omega Gelişim Merkezi
  const [omegaModalOpen, setOmegaModalOpen] = useState(false);
  const [omegaModalTab, setOmegaModalTab] = useState<OmegaGuideTab>('paragon');
  // V5 Efsanevi Merkez
  const [v5ModalOpen, setV5ModalOpen] = useState(false);
  const [v5ModalTab, setV5ModalTab] = useState<V5HubTab>('world');
  // Unified World Center & System menu
  const [worldCenterOpen, setWorldCenterOpen] = useState(false);
  const [worldCenterCategory, setWorldCenterCategory] = useState<CenterCategory>('today');
  const [systemMenuOpen, setSystemMenuOpen] = useState(false);
  // Yükseliş 3.0 – Kadim Gelişim Merkezi
  const [ascensionOpen, setAscensionOpen] = useState(false);
  const [ascensionTab, setAscensionTab] = useState<AscensionTab>('bestiary');
  // Efsanevi 5'li Sistem Merkezi
  const [legendaryOpen, setLegendaryOpen] = useState(false);
  const [metinOpen, setMetinOpen] = useState(false);
  const [legendaryTab, setLegendaryTab] = useState<LegendaryTab>('stone');
  const egoQuoteAtRef = useRef(0);
  const ultimateChargeRef = useRef(0);
  const [ultimateCharge, setUltimateCharge] = useState(0);
  const comboChargeRef = useRef(0);
  const [comboCharge, setComboCharge] = useState(0);
  const lastAutoV5TickRef = useRef(0);
  const handleCastUltimateRef = useRef<() => void>(() => {});
  const lastAutoFilterRef = useRef(0);
  const [pendingEventRoom, setPendingEventRoom] = useState<EventRoomDef | null>(null);
  const [eventRoomOpen, setEventRoomOpen] = useState(false);
  const dpsRef = useRef<DpsSnapshot>(createEmptyDpsSnapshot());
  const dpsSyncTimerRef = useRef(0);
  const dpsHistoryTimerRef = useRef(0);
  const dpsLastTotalRef = useRef(0);
  const [dpsHistory, setDpsHistory] = useState<number[]>([]);
  const [dpsSnapshot, setDpsSnapshot] = useState<DpsSnapshot>(createEmptyDpsSnapshot());
  const [lootStats, setLootStats] = useState({ salvaged: 0, sold: 0, goldEarned: 0, autoLocked: 0 });
  const [lootDropLabel, setLootDropLabel] = useState<string | null>(null);
  const worldBossTimeRef = useRef(0);
  const worldBossDmgRef = useRef(0);
  const [worldBossTimeLeft, setWorldBossTimeLeft] = useState(0);
  const [worldBossDamage, setWorldBossDamage] = useState(0);

  const recordDpsDamage = useCallback(
    (source: DpsSourceKey, amount: number, skillLabel?: string, skillColor?: string) => {
      if (!Number.isFinite(amount) || amount <= 0) return;
      const d = dpsRef.current;
      d.totalDamage += amount;
      d.bySource[source] = (d.bySource[source] ?? 0) + amount;
      if (amount > d.peakHit) {
        d.peakHit = amount;
        d.peakHitLabel = skillLabel ?? source;
      }
      if (skillLabel) {
        const cur = d.bySkill[skillLabel];
        if (cur) {
          cur.damage += amount;
          cur.hits += 1;
        } else {
          d.bySkill[skillLabel] = {
            name: skillLabel,
            damage: amount,
            hits: 1,
            color: skillColor ?? '#38bdf8',
          };
        }
      }
      if (specialModeRef.current === 'world_boss') {
        worldBossDmgRef.current += amount;
      }
    },
    []
  );

  const handleResetDps = useCallback(() => {
    const empty = createEmptyDpsSnapshot();
    dpsRef.current = empty;
    dpsLastTotalRef.current = 0;
    dpsHistoryTimerRef.current = 0;
    setDpsHistory([]);
    setDpsSnapshot(empty);
  }, []);

  const guideSummary = useMemo(() => {
    const res = runLiveAnalysis(player, stats);
    const urgent = res.items.filter((i) => i.priority === 'critical' || i.priority === 'high');
    return {
      urgentCount: res.criticalCount + res.highCount,
      topItems: urgent.slice(0, 3),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    player.level,
    player.currentFloor,
    player.highestFloor,
    player.highestTowerFloor,
    player.statPoints,
    player.skillPoints,
    player.starPoints,
    player.subclass,
    player.activeTitle,
    player.activePetId,
    player.gold,
    player.materials,
    player.equipment,
    player.inventory.length,
    player.stones.length,
    player.chests.length,
    player.party?.length,
    player.biologist,
    player.corDraconis,
    player.omega,
    player.dragonStones?.length,
    player.equippedDragonStones,
    player.dragonWheelActive,
    player.dragonWheelEnergySec,
    player.uniqueAccessories?.length,
    player.equippedUniqueIds?.length,
    player.unlockedAspects,
    player.sash,
    player.chaosStoneReady,
    player.monsterStones,
    player.prestige,
    player.charPrestige,
    floor100Cleared,
    stats,
  ]);
  const guideUrgentCount = guideSummary.urgentCount;

  const [heroHp, setHeroHp] = useState<number>(stats.maxHp);
  const [heroMp, setHeroMp] = useState<number>(stats.maxMp);
  const [partyHpMap, setPartyHpMap] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const m of initialSaved?.player?.party ?? []) {
      init[m.id] = computePartyMemberStats(
        m,
        initialSaved?.player?.prestige ?? 0,
        initialSaved?.player?.charPrestige ?? 0
      ).maxHp;
    }
    return init;
  });
  const [partyAttackAnims, setPartyAttackAnims] = useState<Record<string, number>>({});
  const [enemy, setEnemy] = useState<EnemyEntity | null>(() =>
    applyDungeonTierToEnemy(
      createEnemyForFloor(
        player.currentFloor,
        player.prestige,
        1 + (player.party?.length ?? 0),
        player.difficulty ?? 'torment',
        player.charPrestige ?? 0,
        player.customDifficulty
      ),
      player.dungeonTier
    )
  );
  const [customDiffModalOpen, setCustomDiffModalOpen] = useState<boolean>(false);
  const [combatTexts, setCombatTexts] = useState<CombatText[]>([]);
  const [vfxEvents, setVfxEvents] = useState<ArenaVfxEvent[]>([]);
  const [skillCooldowns, setSkillCooldowns] = useState<Record<string, number>>({});
  const [heroAttackAnim, setHeroAttackAnim] = useState<number>(0);
  const [potionCooldown, setPotionCooldown] = useState<number>(0);
  const [combatPaused, setCombatPaused] = useState<boolean>(false);
  const [pauseReason, setPauseReason] = useState<PauseReason>(null);
  const [lastClearedBossFloor, setLastClearedBossFloor] = useState<number | null>(null);
  const [battleLog, setBattleLog] = useState<string[]>([
    'Zindana hoş geldin! Kahramanın otomatik olarak düşmanlara saldırır.',
  ]);
  const [heroShield, setHeroShield] = useState<number>(0);
  const [specialMode, setSpecialMode] = useState<SpecialDungeonMode | null>(null);
  const [specialWave, setSpecialWave] = useState<number>(1);
  const [specialModalOpen, setSpecialModalOpen] = useState<boolean>(false);
  const [analysisModalOpen, setAnalysisModalOpen] = useState<boolean>(false);
  const [analysisModalTab, setAnalysisModalTab] = useState<'power' | 'guide'>('power');
  const [sfxVolume, setSfxVolume] = useState<number>(() => sound.volume);
  const telegraphWarnedRef = useRef<string>('');
  const [navRequest, setNavRequest] = useState<{
    nonce: number;
    tab: WorkspaceTab;
    subTab?: string;
    nestedTab?: string;
  } | null>(null);
  const [lootFlashRarity, setLootFlashRarity] = useState<'legendary' | 'mythic' | null>(null);
  const [offlineReward, setOfflineReward] = useState<OfflineRewardSummary | null>(null);
  const [sessionRates, setSessionRates] = useState<{
    expPerMin: number;
    goldPerMin: number;
    killsPerMin: number;
    elapsedMin: number;
  }>({ expPerMin: 0, goldPerMin: 0, killsPerMin: 0, elapsedMin: 0 });

  // Mutable refs for crisp 100ms game loop without stale closures
  const playerRef = useRef(player);
  const statsRef = useRef(stats);
  const partyStatsRef = useRef(partyStatsMap);
  const partyHpRef = useRef<Record<string, number>>(partyHpMap);
  const partyMpRef = useRef<Record<string, number>>({});
  const partyAtkTimerRef = useRef<Record<string, number>>({});
  const partySkillCdRef = useRef<Record<string, Record<string, number>>>({});
  const hpRef = useRef(heroHp);
  const mpRef = useRef(heroMp);
  const heroShieldRef = useRef(heroShield);
  const shieldCdRef = useRef(0);
  const basicHitCountRef = useRef(0);
  const lastKillAtRef = useRef<number>(Date.now());
  const fastKillStreakRef = useRef<number>(0);
  const autoPushDownCdRef = useRef<number>(0);
  const changeDungeonTierRef = useRef<(nextTier: number) => void>(() => {});
  const lastHudSyncRef = useRef<number>(0);
  const lastPartyHudSyncRef = useRef<number>(0);
  const maxCritHitRef = useRef<number>(player.records?.maxCritHit ?? 0);
  const lastEnemyWalkSyncRef = useRef<number>(0);
  const specialModeRef = useRef<SpecialDungeonMode | null>(specialMode);
  const specialWaveRef = useRef(specialWave);
  const lootFlashTimerRef = useRef<number | null>(null);
  const sessionStartRef = useRef<number>(Date.now());
  const sessionExpRef = useRef<number>(0);
  const sessionGoldRef = useRef<number>(0);
  const sessionKillsRef = useRef<number>(0);
  const lastRateUpdateRef = useRef<number>(Date.now());
  const enemyRef = useRef(enemy);
  const cdRef = useRef(skillCooldowns);
  const potionCdRef = useRef(potionCooldown);
  const attackTimerRef = useRef(0);
  const furyTimerRef = useRef(0);
  const petAttackTimerRef = useRef(0);
  const comboBuffRef = useRef<{
    cleave?: boolean;
    fireball?: boolean;
    smite?: boolean;
    soulBolt?: boolean;
    volley?: boolean;
  }>({});
  const bondChargeRef = useRef(0);
  const [bondCharge, setBondCharge] = useState(0);
  const [spec2Cooldowns, setSpec2Cooldowns] = useState<Record<string, number>>({});
  const spec2CdRef = useRef<Record<string, number>>({});
  const spec2BuffTimerRef = useRef(0);
  const spec2BuffDmgPctRef = useRef(0);
  const spec2BuffAtkSpdPctRef = useRef(0);
  const spec2KillBuffTimerRef = useRef(0);
  const spec2CritBatchRef = useRef(0);
  const floor100Ref = useRef(floor100Cleared);
  const pausedRef = useRef(combatPaused);

  playerRef.current = player;
  statsRef.current = stats;
  partyStatsRef.current = partyStatsMap;
  partyHpRef.current = partyHpMap;
  hpRef.current = heroHp;
  mpRef.current = heroMp;
  heroShieldRef.current = heroShield;
  specialModeRef.current = specialMode;
  specialWaveRef.current = specialWave;
  enemyRef.current = enemy;
  cdRef.current = skillCooldowns;
  potionCdRef.current = potionCooldown;
  floor100Ref.current = floor100Cleared;
  pausedRef.current = combatPaused;
  if ((player.records?.maxCritHit ?? 0) > maxCritHitRef.current) {
    maxCritHitRef.current = player.records?.maxCritHit ?? 0;
  }

  useEffect(() => {
    sound.enabled = player.soundEnabled;
  }, [player.soundEnabled]);

  // Auto-save to the currently active save slot (debounced so combat ticks never freeze mobile UI)
  useEffect(() => {
    if (screen !== 'PLAYING' || activeSlotIndex === null) return;
    const slotIdx = activeSlotIndex;
    const flushSave = () => {
      const withTimestamp = { ...playerRef.current, lastSavedAt: Date.now() };
      saveToSlot(slotIdx, withTimestamp, floor100Ref.current);
    };
    const timer = window.setTimeout(flushSave, 1500);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushSave();
    };
    window.addEventListener('pagehide', flushSave);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pagehide', flushSave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [player, floor100Cleared, screen, activeSlotIndex]);

  // Regenerate dungeon tickets & rotate Black Market stock over time
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const id = window.setInterval(() => {
      setPlayer((prev) => {
        const now = Date.now();
        let updated = prev;

        const curTickets = prev.dungeonTickets ?? 3;
        const lastRegen = prev.lastTicketRegenAt ?? now;
        if (curTickets < MAX_DUNGEON_TICKETS && now - lastRegen >= TICKET_REGEN_MS) {
          const gained = Math.floor((now - lastRegen) / TICKET_REGEN_MS);
          updated = {
            ...updated,
            dungeonTickets: Math.min(MAX_DUNGEON_TICKETS, curTickets + gained),
            lastTicketRegenAt: lastRegen + gained * TICKET_REGEN_MS,
          };
        }

        if (!prev.blackMarket || now >= prev.blackMarket.refreshesAt) {
          updated = {
            ...updated,
            blackMarket: {
              refreshesAt: now + MARKET_REFRESH_MS,
              offers: generateBlackMarketStock(prev.highestFloor, prev.prestige, prev.heroClass),
            },
          };
        }

        if (prev.dragonWheelActive && (prev.dragonWheelEnergySec ?? 0) > 0) {
          const nextEnergy = Math.max(0, (prev.dragonWheelEnergySec ?? 0) - 30);
          updated = {
            ...updated,
            dragonWheelEnergySec: nextEnergy,
            dragonWheelActive: nextEnergy > 0 ? updated.dragonWheelActive : false,
          };
        }

        return updated;
      });
    }, 30000);
    return () => window.clearInterval(id);
  }, [screen]);

  // Cleanup loot flash timer on unmount
  useEffect(() => {
    return () => {
      if (lootFlashTimerRef.current !== null) {
        window.clearTimeout(lootFlashTimerRef.current);
      }
    };
  }, []);

  const triggerLootFlash = useCallback((rarity: 'legendary' | 'mythic', itemName?: string) => {
    sound.playLegendaryDrop();
    setLootFlashRarity(rarity);
    setLootDropLabel(itemName ?? (rarity === 'mythic' ? 'Mitik Ganimet!' : 'Efsanevi Ganimet!'));
    if (lootFlashTimerRef.current !== null) {
      window.clearTimeout(lootFlashTimerRef.current);
    }
    lootFlashTimerRef.current = window.setTimeout(() => {
      setLootFlashRarity(null);
      setLootDropLabel(null);
      lootFlashTimerRef.current = null;
    }, 2600);
  }, []);

  const pushLog = useCallback((msg: string) => {
    setBattleLog((prev) => [msg, ...prev].slice(0, 20));
  }, []);

  const spawnCombatText = useCallback(
    (
      text: string,
      x: number,
      y: number,
      color: string,
      isCrit = false,
      size?: CombatText['size']
    ) => {
      const id = `ct-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const now = performance.now();
      const jitterX = x + (Math.random() * 10 - 5);
      const jitterY = y + (Math.random() * 6 - 3);
      const formattedText = compactNumbersInCombatText(text);
      setCombatTexts((prev) => {
        const filtered = prev.filter((c) => now - c.createdAt < 1150);
        const trimmed = filtered.length >= 18 ? filtered.slice(-17) : filtered;
        return [
          ...trimmed,
          { id, text: formattedText, x: jitterX, y: jitterY, color, isCrit, size, createdAt: now },
        ];
      });
    },
    []
  );

  const spawnVfx = useCallback((type: ArenaVfxEvent['type'], color: string) => {
    const id = `vfx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const now = performance.now();
    setVfxEvents((prev) => {
      const filtered = prev.filter((v) => now - v.createdAt < 500);
      const trimmed = filtered.length >= 10 ? filtered.slice(-9) : filtered;
      return [...trimmed, { id, type, color, createdAt: now }];
    });
  }, []);

  const triggerUsePotion = useCallback(
    (isAuto = false) => {
      const p = playerRef.current;
      const st = statsRef.current;
      if ((p.activeCurses ?? []).includes('noPotion')) {
        if (!isAuto) pushLog('Susuzluk Anlaşması aktif olduğu için iksir kullanılamaz!');
        return;
      }
      if (potionCdRef.current > 0 || hpRef.current <= 0 || hpRef.current >= st.maxHp) return;
      const pLv = p.potionLevel ?? 1;
      const tacticPotMult = computeTacticMods(p.activeTactics).potionMult;
      const healAmt = Math.max(1, Math.round(st.maxHp * getPotionHealPct(pLv) * tacticPotMult));
      const nextCd = getPotionCooldown(pLv);
      hpRef.current = Math.min(st.maxHp, hpRef.current + healAmt);
      setHeroHp(hpRef.current);
      potionCdRef.current = nextCd;
      setPotionCooldown(nextCd);
      spawnVfx('lifesteal', '#10b981');
      spawnCombatText(
        `${isAuto ? 'Oto İksir' : 'İksir'} +${healAmt}`,
        25,
        38,
        '#34d399',
        true,
        'md'
      );
      sound.playSkill();
    },
    [pushLog, spawnCombatText, spawnVfx]
  );

  const handleEnemyDefeated = useCallback(
    (defeated: EnemyEntity) => {
      const p = playerRef.current;
      const st = statsRef.current;
      const isBoss = defeated.isBoss;
      const isGoblin = defeated.variant === 'goblin';
      const isElite = defeated.variant === 'elite';
      const activeSpecial = specialModeRef.current;

      // Vampir Dokunuşu special ability (scales with Rune Evolution)
      if (st.activeAbilities.includes('vampireTouch')) {
        const vMult = getRuneLevelMult(st.runeLevels?.vampireTouch ?? 1).dmgMult;
        const healAmt = Math.round(st.maxHp * 0.06 * vMult);
        hpRef.current = Math.min(st.maxHp, hpRef.current + healAmt);
        setHeroHp(hpRef.current);
        spawnCombatText(`+${healAmt} Vampir`, 25, 48, '#ef4444', false, 'sm');
      }

      // V6: Akıllı Kademe Tırmanış (Auto-Push) — 5 fast kills (<1.2s) at HP > 65%
      {
        const nowKill = Date.now();
        const killDelta = nowKill - lastKillAtRef.current;
        lastKillAtRef.current = nowKill;
        if (p.autoTierPush && !activeSpecial) {
          const hpRatio = hpRef.current / Math.max(1, st.maxHp);
          if (killDelta > 0 && killDelta < 1200 && hpRatio > 0.65) {
            fastKillStreakRef.current += 1;
            if (fastKillStreakRef.current >= 5 && (p.dungeonTier ?? 0) < MAX_DUNGEON_TIER) {
              fastKillStreakRef.current = 0;
              changeDungeonTierRef.current((p.dungeonTier ?? 0) + 1);
            }
          } else {
            fastKillStreakRef.current = 0;
          }
        } else {
          fastKillStreakRef.current = 0;
        }
      }

      // Rewards calculation (scaled by party size, synergy, difficulty mode, curses & every-10-prestige tier!)
      const party = p.party ?? [];
      const partySize = 1 + party.length;
      const partyReward = getPartyRewardMult(partySize);
      const synergy = st.partySynergy;
      const curseMods = computeCurseMods(p.activeCurses);
      const diffMeta = resolveDifficultyMeta(p.difficulty, p.customDifficulty);
      const pTier = getPrestigeDifficultyTier(p.prestige, p.charPrestige ?? 0);
      const prestigeMult = Math.pow(1.6, p.prestige);
      const variantExpMult = isBoss ? 4.8 : isElite ? 1.75 : isGoblin ? 1.2 : 1;
      const variantGoldMult = isBoss ? 4.5 : isElite ? 1.75 : isGoblin ? 3.2 : 1;

      const baseExp =
        (18 + defeated.floor * 11 + Math.pow(defeated.floor, 1.5) * 1.65) *
        variantExpMult *
        prestigeMult *
        diffMeta.expMult *
        curseMods.expMult *
        pTier.rewardMult;
      const baseGold =
        (10 + defeated.floor * 5.5 + Math.pow(defeated.floor, 1.32) * 1.1) *
        variantGoldMult *
        prestigeMult *
        diffMeta.goldMult *
        curseMods.goldMult *
        pTier.rewardMult;

      const v5WorldEvt = getActiveWorldEvent();
      const dtMults = activeSpecial ? getDungeonTierMults(0) : getDungeonTierMults(p.dungeonTier);
      let gainedExp = Math.round(
        baseExp *
          (1 + (st.expBonusPct + partyReward.expBonusPct + synergy.expPct) / 100) *
          v5WorldEvt.expMult *
          dtMults.expMult
      );
      let gainedGold = Math.round(
        baseGold *
          (1 + (st.goldBonusPct + partyReward.goldBonusPct + synergy.goldPct) / 100) *
          v5WorldEvt.goldMult *
          dtMults.goldMult
      );
      let gainedEssence = isBoss
        ? (pTier.tier >= 1 ? 1 : 0) + diffMeta.bossExtraEssence + dtMults.extraEssence
        : 0;
      let gainedTickets = 0;

      // Loot drops
      const droppedItems: Item[] = [];
      const droppedStones: Stone[] = [];
      const droppedChests: Chest[] = [];
      const rwB = computeReawakeningBonuses(p.reawakening, p.bossSlayerLevel ?? 0);
      const effRarityMult = diffMeta.rarityMult * (1 + rwB.rarityShiftPct / 100);
      const rollScaledMat = (baseChance: number): number => {
        const total =
          baseChance *
          diffMeta.matMult *
          curseMods.matMult *
          dtMults.matMult *
          rwB.matDropMult *
          (isBoss ? rwB.bossMetinMult : 1);
        const guaranteed = Math.floor(total);
        const rem = total - guaranteed;
        return guaranteed + (Math.random() < rem ? 1 : 0);
      };
      const matGains: Partial<Record<MaterialId, number>> = {
        ironOre: rollScaledMat(isGoblin ? 1.6 : 0.5),
        enchantPowder: rollScaledMat(isGoblin ? 2.4 : isElite ? 0.75 : 0.28),
      };

      const dropMult =
        (1 + (st.itemDropPct + partyReward.dropBonusPct + synergy.dropPct) / 100) *
        diffMeta.dropMult *
        curseMods.dropMult *
        (1 + dtMults.dropBonusPct / 100);

      const dropDungeonTier = activeSpecial ? 0 : (p.dungeonTier ?? 0);
      const slayerBonusTier = computeBossSlayerTreeBonuses(p).bonusItemTier;
      if (activeSpecial === 'gold_cave') {
        gainedGold = Math.round(gainedGold * 2.4);
        matGains.ironOre = (matGains.ironOre || 0) + 2;
      } else if (activeSpecial === 'stone_rift') {
        droppedStones.push(generateStone(defeated.floor, undefined, undefined, dropDungeonTier));
        matGains.enchantPowder = (matGains.enchantPowder || 0) + 2;
        matGains.arcaneDust = (matGains.arcaneDust || 0) + 1;
      }

      if (isGoblin) {
        sound.playGoblin();
        droppedStones.push(generateStone(defeated.floor, undefined, undefined, dropDungeonTier));
        if (Math.random() < 0.65) {
          droppedStones.push(generateStone(defeated.floor, undefined, undefined, dropDungeonTier));
        }
        droppedItems.push(
          generateItem(p.heroClass, defeated.floor, {
            forcedRarity: Math.random() < 0.35 ? 'epic' : 'rare',
            prestige: p.prestige,
            playerLevel: p.level,
            rarityMult: effRarityMult,
            dungeonTier: dropDungeonTier,
            bonusItemTier: slayerBonusTier,
          })
        );
        spawnCombatText('HAZİNE!', defeated.x, 28, '#facc15', true, 'lg');
      } else if (isBoss) {
        const bossRarity = rollRarity(defeated.floor, true, effRarityMult);
        droppedItems.push(
          generateItem(p.heroClass, defeated.floor, {
            forcedRarity: bossRarity,
            prestige: p.prestige,
            playerLevel: p.level,
            rarityMult: effRarityMult,
            dungeonTier: dropDungeonTier,
            isBoss: true,
            bonusItemTier: slayerBonusTier,
          })
        );
        // Lanetli Ganimet Odası risk/reward bonus drop
        if (defeated.cursedBoss) {
          droppedItems.push(
            generateItem(p.heroClass, defeated.floor, {
              forcedRarity: Math.random() < 0.55 ? 'mythic' : 'legendary',
              prestige: p.prestige,
              playerLevel: p.level,
              rarityMult: effRarityMult,
              dungeonTier: dropDungeonTier,
              isBoss: true,
              bonusItemTier: 1 + slayerBonusTier,
            })
          );
          droppedChests.push(generateChest(defeated.floor));
          droppedChests.push(generateChest(defeated.floor));
          pushLog('🔥 Lanetli Boss Devrildi! Kademe+1 garantili eşya ve +2 Sandık düştü!');
        }
        // Bonus boss item drop from itemDropPct & difficulty dropMult
        if (Math.random() < Math.min(0.85, (0.08 + st.itemDropPct / 120) * diffMeta.dropMult)) {
          droppedItems.push(
            generateItem(p.heroClass, defeated.floor, {
              prestige: p.prestige,
              playerLevel: p.level,
              rarityMult: effRarityMult,
              dungeonTier: dropDungeonTier,
              isBoss: true,
              bonusItemTier: slayerBonusTier,
            })
          );
        }
        droppedStones.push(generateStone(defeated.floor, undefined, undefined, dropDungeonTier));
        droppedStones.push(generateStone(defeated.floor, undefined, undefined, dropDungeonTier));
        if (
          diffMeta.stoneChanceMult >= 1.4 &&
          Math.random() < Math.min(0.85, diffMeta.stoneChanceMult - 1)
        ) {
          droppedStones.push(generateStone(defeated.floor, undefined, undefined, dropDungeonTier));
        }
        droppedChests.push(generateChest(defeated.floor));
        const bossMatMult = diffMeta.matMult * dtMults.matMult * rwB.matDropMult * rwB.bossMetinMult;
        matGains.arcaneDust =
          (matGains.arcaneDust || 0) + Math.max(1, Math.round(2 * bossMatMult));
        matGains.enchantPowder =
          (matGains.enchantPowder || 0) + Math.max(1, Math.round(3 * bossMatMult));
        if (defeated.floor >= 40) {
          matGains.ancientFragment = Math.max(1, Math.round(1 * bossMatMult));
        }
        // Ticket drop chance from normal dungeon bosses
        if (!activeSpecial && (defeated.floor % 20 === 0 || Math.random() < 0.3)) {
          gainedTickets += 1;
        }
        sound.playLoot();
      } else if (isElite) {
        droppedItems.push(
          generateItem(p.heroClass, defeated.floor, {
            forcedRarity: Math.random() < 0.25 ? 'epic' : Math.random() < 0.7 ? 'rare' : undefined,
            prestige: p.prestige,
            playerLevel: p.level,
            rarityMult: effRarityMult,
            dungeonTier: dropDungeonTier,
            bonusItemTier: slayerBonusTier,
          })
        );
        if (Math.random() < 0.6) {
          droppedStones.push(generateStone(defeated.floor, undefined, undefined, dropDungeonTier));
        }
        matGains.arcaneDust = (matGains.arcaneDust || 0) + 1;
        sound.playLoot();
      } else {
        const rawItemChance = 0.28 * dropMult;
        if (Math.random() < Math.min(0.92, rawItemChance)) {
          droppedItems.push(
            generateItem(p.heroClass, defeated.floor, {
              prestige: p.prestige,
              playerLevel: p.level,
              rarityMult: effRarityMult,
              dungeonTier: dropDungeonTier,
              bonusItemTier: slayerBonusTier,
            })
          );
          sound.playLoot();
          // High itemDropPct or difficulty dropMult can roll a second item drop
          if (rawItemChance > 0.88 && Math.random() < Math.min(0.65, rawItemChance - 0.88)) {
            droppedItems.push(
              generateItem(p.heroClass, defeated.floor, {
                prestige: p.prestige,
                playerLevel: p.level,
                rarityMult: effRarityMult,
                dungeonTier: dropDungeonTier,
                bonusItemTier: slayerBonusTier,
              })
            );
          }
        }
        const stoneChance = Math.min(
          0.85,
          0.24 * (1 + st.itemDropPct / 250) * diffMeta.stoneChanceMult * curseMods.stoneMult
        );
        if (Math.random() < stoneChance) {
          droppedStones.push(generateStone(defeated.floor, undefined, undefined, dropDungeonTier));
        }
      }

      if (rwB.level > 0 && droppedItems.length > 0) {
        const powMult = 1 + rwB.itemPowerBonusPct / 100;
        const qualBoost = Math.min(25, Math.round(rwB.level * 4 + (rwB.itemPowerBonusPct / 18)));
        for (let i = 0; i < droppedItems.length; i++) {
          const it = droppedItems[i];
          droppedItems[i] = {
            ...it,
            baseAttack: it.baseAttack > 0 ? Math.round(it.baseAttack * powMult) : 0,
            baseArmor: it.baseArmor > 0 ? Math.round(it.baseArmor * powMult) : 0,
            baseHp: it.baseHp > 0 ? Math.round(it.baseHp * powMult) : 0,
            qualityPct: Math.min(120, (it.qualityPct ?? 100) + qualBoost),
          };
        }
      }

      // Special Dungeon wave completion bonus & Endless Tower progression
      let specialCompleted = false;
      let nextSpecialWave = specialWaveRef.current;
      let nextTowerFloor = p.towerFloor ?? 1;
      let nextHighestTowerFloor = p.highestTowerFloor ?? 0;
      let ebrClearedWave = 0;
      let ebrBonusCor = 0;

      if (activeSpecial === 'endless_tower') {
        const clearedTower = specialWaveRef.current;
        nextHighestTowerFloor = Math.max(nextHighestTowerFloor, clearedTower);
        nextTowerFloor = clearedTower + 1;
        nextSpecialWave = nextTowerFloor;
        if (clearedTower % 10 === 0) {
          gainedEssence += 1;
          droppedChests.push(generateChest(Math.max(25, Math.min(100, clearedTower))));
          droppedStones.push(
            generateStone(
              Math.min(100, clearedTower),
              Math.min(6, 3 + Math.floor(clearedTower / 25)) as 1 | 2 | 3 | 4 | 5 | 6,
              undefined,
              p.dungeonTier ?? 0
            )
          );
          pushLog(`Kadim Kule Kat ${clearedTower} aşıldı! +1 Kader Özü, Sandık ve Yüksek Taş kazandın!`);
          sound.playLevelUp();
        } else if (clearedTower % 5 === 0) {
          matGains.ancientFragment = (matGains.ancientFragment || 0) + 2;
          droppedStones.push(generateStone(Math.min(100, clearedTower), undefined, undefined, p.dungeonTier ?? 0));
          pushLog(`Kadim Kule Kat ${clearedTower} bossu yenildi! Kalıcı +%2 Hasar / +%1.5 Can açıldı!`);
          sound.playLevelUp();
        }
      } else if (activeSpecial === 'endless_boss_rush') {
        const clearedWave = specialWaveRef.current;
        ebrClearedWave = clearedWave;
        nextSpecialWave = clearedWave + 1;
        const prevBest = p.records?.bestEndlessBossRushWave ?? 0;
        if (clearedWave > prevBest) {
          pushLog(`🏆 YENİ REKOR! Sonsuz Boss Rush Dalga ${clearedWave} geçildi!`);
          sound.playLevelUp();
        }
        if (clearedWave % 5 === 0) {
          gainedEssence += 2;
          ebrBonusCor += 3;
          droppedChests.push(generateChest(Math.max(25, Math.min(100, defeated.floor))));
          droppedStones.push(
            generateStone(
              Math.min(100, defeated.floor),
              Math.min(6, 3 + Math.floor(clearedWave / 10)) as 1 | 2 | 3 | 4 | 5 | 6,
              undefined,
              dropDungeonTier
            )
          );
          pushLog(
            `🔥 Sonsuz Boss Rush Dalga ${clearedWave} ödülü: +2 Kader Özü, +1 Sandık, +3 Cor Draconis ve Yüksek Taş!`
          );
          sound.playLevelUp();
        }
      } else if (activeSpecial === 'weekly_rift') {
        const clearedWave = specialWaveRef.current;
        nextSpecialWave = clearedWave + 1;
        const wk = getCurrentWeeklyChallenge();
        if (clearedWave % 3 === 0) {
          gainedEssence += 1;
          matGains.ancientFragment = (matGains.ancientFragment || 0) + 2;
          droppedChests.push(generateChest(Math.max(25, defeated.floor)));
          pushLog(`🏆 Haftalık Yarık Dalga ${clearedWave} Boss geçildi! +1 Sandık, +2 Kadim Parça, +1 Kader Özü!`);
          sound.playLevelUp();
        }
        if (clearedWave > ((p.weeklyWeekKey === wk.weekKey ? p.weeklyBestWave : 0) ?? 0)) {
          setPlayer((prev) => ({
            ...prev,
            weeklyWeekKey: wk.weekKey,
            weeklyBestWave: clearedWave,
          }));
        }
      } else if (activeSpecial === 'world_boss') {
        // World Boss is immortal timer-based; ignore defeat fallback
      } else if (activeSpecial) {
        const modeDef = SPECIAL_DUNGEON_DEFS[activeSpecial];
        if (specialWaveRef.current >= modeDef.waves) {
          specialCompleted = true;
          if (activeSpecial === 'gold_cave') {
            const bonus = Math.round(
              (1800 + defeated.floor * 420) * prestigeMult * diffMeta.goldMult
            );
            gainedGold += bonus;
            pushLog(`Altın Mağarası tamamlandı! Ekstra +${bonus.toLocaleString('tr-TR')} Altın kazandın!`);
          } else if (activeSpecial === 'stone_rift') {
            droppedStones.push(generateStone(defeated.floor, 3, undefined, dropDungeonTier));
            droppedStones.push(generateStone(defeated.floor, 4, undefined, dropDungeonTier));
            matGains.enchantPowder = (matGains.enchantPowder || 0) + 12;
            matGains.arcaneDust = (matGains.arcaneDust || 0) + 6;
            pushLog('Taş & Efsun Yarığı tamamlandı! Yüksek kademe taş ve efsun tozu kazandın!');
          } else if (activeSpecial === 'chaos_stone') {
            pushLog('Kaos Taşı İstilası tamamlandı! Garanti Old Unique Takı, +2 Cor Draconis ve +1 Araştırmacı Özütü kazandın!');
          } else if (activeSpecial === 'monster_stone') {
            pushLog('Monster Stone tamamlandı! Garanti Old Unique Takı ve +1 Cor Draconis kazandın!');
          } else {
            gainedEssence += 2;
            droppedChests.push(generateChest(Math.max(20, defeated.floor)));
            droppedItems.push(
              generateItem(p.heroClass, defeated.floor, {
                forcedRarity: Math.random() < 0.25 ? 'mythic' : 'legendary',
                prestige: p.prestige,
                playerLevel: p.level,
                dungeonTier: dropDungeonTier,
                isBoss: true,
              })
            );
            pushLog('Boss Rush tamamlandı! +2 Kader Özü, Sandık ve Efsanevi/Mitik eşya kazandın!');
          }
          sound.playLevelUp();
        } else {
          nextSpecialWave = specialWaveRef.current + 1;
        }
      }

      let nextK150Defeated = Boolean(p.k150BossDefeated);
      if (!activeSpecial && isBoss && defeated.floor === 100) {
        setFloor100Cleared(true);
        pushLog('100. Kat Bossu İmparator Malakor yenildi! Zindan Prestiji açıldı!');
      }
      if (!activeSpecial && isBoss && (p.dungeonTier ?? 0) >= 150) {
        const wasAlreadyDefeated = Boolean(p.k150BossDefeated);
        nextK150Defeated = true;
        if (!wasAlreadyDefeated) {
          setCombatPaused(true);
          setK150BossModalOpen(true);
          sound.playLevelUp();
          pushLog(
            `👑 EFSANEVİ K${p.dungeonTier} BOSSU YENİLDİ! Uyanış dahil her şeyi sıfırlayıp Boss Katili ${(p.bossSlayerLevel ?? 0) + 1} olabilirsin!`
          );
        }
      }

      let nextFloor = p.currentFloor;
      let nextHighest = p.highestFloor;
      const targetForCurrent = isBossFloor(p.currentFloor) ? 1 : diffMeta.killsPerFloor;
      let nextKillCount = activeSpecial ? p.floorKillCount : isBoss ? 0 : p.floorKillCount + 1;
      let nextTarget = activeSpecial
        ? p.floorTargetKills
        : isBoss
        ? diffMeta.killsPerFloor
        : targetForCurrent;

      const shouldPauseAfterBoss = !activeSpecial && isBoss && (p.pauseAfterBoss ?? true);

      if (!activeSpecial) {
        const floorComplete = isBoss || nextKillCount >= targetForCurrent;
        if (floorComplete) {
          nextKillCount = 0;
          if (p.currentFloor < 100) {
            const unlockedFloor = p.currentFloor + 1;
            nextHighest = Math.max(nextHighest, unlockedFloor);
            if (p.autoAdvance && !shouldPauseAfterBoss) {
              nextFloor = unlockedFloor;
              nextTarget = isBossFloor(nextFloor) ? 1 : diffMeta.killsPerFloor;
            }
          }
        }
      }

      // Omega: Adaptive + Chaos Mutator reward multipliers & Lv 99 Paragon overflow XP
      const omegaPre = ensureOmegaState(p.omega);
      const mutMods = computeMutatorMods(omegaPre.activeMutators);
      const adaptiveBonusMult =
        defeated.adaptiveMult && defeated.adaptiveMult > 1.05
          ? 1 + (defeated.adaptiveMult - 1) * 0.25
          : 1;
      gainedExp = Math.round(gainedExp * adaptiveBonusMult * mutMods.xpMult);
      gainedGold = Math.round(gainedGold * adaptiveBonusMult * mutMods.goldMult);
      const gainedGemEssence = Math.max(
        1,
        Math.round((isBoss ? 8 : isElite ? 3 : 1) * adaptiveBonusMult * mutMods.essenceMult)
      );
      let gainedParagonPoints = 0;
      let nextParagonXp = omegaPre.paragonXp;

      let newLevel = p.level;
      let newExp = p.exp + gainedExp;
      let newExpNext = p.expToNext;
      let gainedStatPts = 0;
      let gainedSkillPts = 0;

      if (newLevel >= MAX_LEVEL) {
        newExp = newExpNext;
        const totalEarnedP =
          omegaPre.paragonPoints +
          Object.values(omegaPre.paragonNodes).reduce((a, b) => a + b, 0);
        const resolved = resolveParagonXpGain(nextParagonXp, totalEarnedP, gainedExp);
        gainedParagonPoints = resolved.gainedPoints;
        nextParagonXp = resolved.remainingXp;
        if (gainedParagonPoints > 0) {
          pushLog(`Ω +${gainedParagonPoints} Paragon Puanı kazandın! (Sv.99 taşma EXP)`);
        }
      } else {
        let lvGuard = 0;
        while (lvGuard++ < MAX_LEVEL && Number.isFinite(newExp) && newExpNext > 0 && newExp >= newExpNext && newLevel < MAX_LEVEL) {
          newExp -= newExpNext;
          newLevel += 1;
          newExpNext = expNeededForLevel(newLevel, p.charPrestige ?? 0);
          gainedStatPts += 5;
          gainedSkillPts += 1;
        }
        if (newLevel >= MAX_LEVEL || !Number.isFinite(newExp)) {
          newExp = newExpNext;
        }
        if (newLevel >= MAX_LEVEL) {
          newExp = newExpNext;
          pushLog('Seviye 99! Maksimum seviyeye ulaştın — taşan EXP artık Paragon Puanına akar!');
        }
      }

      if (gainedStatPts > 0) {
        sound.playLevelUp();
        spawnCombatText(`SEVİYE ${newLevel}!`, 25, 34, '#fbbf24', true, 'xl');
        pushLog(
          `Seviye ${newLevel} oldun! +${gainedStatPts} Statü ve +${gainedSkillPts} Yetenek Puanı kazandın.`
        );
      }

      // V2 Smart Loot Filter + Master Auto Toggle + Auto-Vault
      const bulkAutoOn = p.bulkAutoEnabled ?? true;
      const autoVaultOn = p.autoVaultEnabled ?? false;
      const smartFilter = p.lootFilter;
      const autoMode = p.autoLootMode ?? 'off';
      const autoMax = p.autoLootMaxRarity ?? 'common';
      const rarRank: Rarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];
      const maxAutoIdx = rarRank.indexOf(autoMax);

      const keptDroppedItems: Item[] = [];
      const vaultedDroppedItems: Item[] = [];
      let autoSoldGold = 0;
      let autoSoldCount = 0;
      let autoSalvagedCount = 0;
      let autoLockedCount = 0;

      for (const it of droppedItems) {
        if (autoVaultOn && isVaultWorthyItem(it, p.autoVaultMinTier ?? 0, p.equipment[it.slot]?.itemTier ?? 0)) {
          vaultedDroppedItems.push({ ...it, locked: true });
          autoLockedCount += 1;
          continue;
        }
        if (!bulkAutoOn) {
          keptDroppedItems.push(it);
          continue;
        }
        if (smartFilter?.enabled) {
          const ev = evaluateLootFilter(it, smartFilter, p.equipment[it.slot]);
          if (!ev.keep) {
            if (smartFilter.action === 'sell') {
              autoSoldGold += it.sellPrice;
              autoSoldCount += 1;
            } else {
              const y = getSalvageYield(it);
              matGains.ironOre = (matGains.ironOre || 0) + y.ironOre;
              matGains.arcaneDust = (matGains.arcaneDust || 0) + y.arcaneDust;
              matGains.shadowLeather = (matGains.shadowLeather || 0) + y.shadowLeather;
              matGains.enchantPowder = (matGains.enchantPowder || 0) + y.enchantPowder;
              matGains.ancientFragment = (matGains.ancientFragment || 0) + y.ancientFragment;
              autoSalvagedCount += 1;
            }
          } else {
            if (ev.autoLock && !it.locked) {
              autoLockedCount += 1;
              keptDroppedItems.push({ ...it, locked: true });
            } else {
              keptDroppedItems.push(it);
            }
          }
        } else if (autoMode !== 'off' && rarRank.indexOf(it.rarity) <= maxAutoIdx) {
          if (autoMode === 'sell') {
            autoSoldGold += it.sellPrice;
            autoSoldCount += 1;
          } else {
            const y = getSalvageYield(it);
            matGains.ironOre = (matGains.ironOre || 0) + y.ironOre;
            matGains.arcaneDust = (matGains.arcaneDust || 0) + y.arcaneDust;
            matGains.shadowLeather = (matGains.shadowLeather || 0) + y.shadowLeather;
            matGains.enchantPowder = (matGains.enchantPowder || 0) + y.enchantPowder;
            matGains.ancientFragment = (matGains.ancientFragment || 0) + y.ancientFragment;
            autoSalvagedCount += 1;
          }
        } else {
          keptDroppedItems.push(it);
        }
      }
      const gainedRuneShards =
        (isBoss ? Math.max(2, Math.round(3 + (p.dungeonTier ?? 0) * 0.6)) : isElite ? 1 : 0) +
        (Math.random() < (isBoss ? 1 : 0.08 + Math.min(0.4, (p.dungeonTier ?? 0) * 0.02)) ? 1 : 0);

      dpsRef.current.kills += 1;
      if (autoSalvagedCount > 0 || autoSoldCount > 0 || autoLockedCount > 0) {
        setLootStats((prev) => ({
          salvaged: prev.salvaged + autoSalvagedCount,
          sold: prev.sold + autoSoldCount,
          goldEarned: prev.goldEarned + autoSoldGold,
          autoLocked: prev.autoLocked + autoLockedCount,
        }));
      }

      // V2: 40% chance to spawn a Random Event Room after defeating a normal dungeon boss!
      if (!activeSpecial && isBoss && !pendingEventRoom && Math.random() < 0.4) {
        const room = rollRandomEventRoom();
        setPendingEventRoom(room);
        pushLog(`✨ Rastgele Olay Odası açıldı: ${room.title}! Arenadan veya V2 menüsünden girebilirsin.`);
      }

      // Legendary / Mythic loot flash
      const mythicDrop = keptDroppedItems.find((i) => i.rarity === 'mythic');
      const legDrop = keptDroppedItems.find((i) => i.rarity === 'legendary');
      if (mythicDrop) {
        triggerLootFlash('mythic', mythicDrop.name);
      } else if (legDrop) {
        triggerLootFlash('legendary', legDrop.name);
      }

      const lootSummary: string[] = [];
      if (keptDroppedItems.length > 0) {
        lootSummary.push(keptDroppedItems.map((i) => i.name).join(', '));
      }
      if (autoSoldCount > 0) {
        lootSummary.push(`${autoSoldCount} eşya oto satıldı (+${autoSoldGold} Altın)`);
      }
      if (autoSalvagedCount > 0) {
        lootSummary.push(`${autoSalvagedCount} eşya oto parçalandı`);
      }
      if (droppedStones.length > 0) {
        lootSummary.push(droppedStones.map((s) => s.name).join(', '));
      }
      if (droppedChests.length > 0) {
        lootSummary.push(droppedChests.map((c) => c.name).join(', '));
      }
      if (gainedTickets > 0) {
        lootSummary.push(`+${gainedTickets} Özel Zindan Bileti`);
      }

      // Update party companions: shared EXP, individual class-specific loot drops, autonomous growth!
      let partyBonusGold = 0;
      const nextParty = party.map((m) => {
        let mLevel = m.level;
        let mExp = m.exp + gainedExp;
        let mExpNext = m.expToNext;
        let mStatPts = m.statPoints;
        let mSkillPts = m.skillPoints;
        if (mLevel >= MAX_LEVEL) {
          mExp = mExpNext;
        } else {
          let mGuard = 0;
          while (mGuard++ < MAX_LEVEL && Number.isFinite(mExp) && mExpNext > 0 && mExp >= mExpNext && mLevel < MAX_LEVEL) {
            mExp -= mExpNext;
            mLevel += 1;
            mExpNext = expNeededForLevel(mLevel);
            mStatPts += 5;
            mSkillPts += 1;
          }
          if (mLevel >= MAX_LEVEL || !Number.isFinite(mExp)) mExp = mExpNext;
        }

        const newPersonalItems: Item[] = [];
        const personalChance = isBoss ? 1 : Math.min(0.75, 0.24 * dropMult);
        if (Math.random() < personalChance) {
          newPersonalItems.push(
            generateItem(m.heroClass, defeated.floor, {
              forcedRarity: isBoss ? rollRarity(defeated.floor, true) : undefined,
              prestige: p.prestige,
              playerLevel: mLevel,
              dungeonTier: dropDungeonTier,
              isBoss,
            })
          );
        }

        const progressedMember = {
          ...m,
          level: mLevel,
          exp: mExp,
          expToNext: mExpNext,
          statPoints: mStatPts,
          skillPoints: mSkillPts,
          inventory: [...newPersonalItems, ...m.inventory].slice(0, 30),
        };

        const autoRes = autoManagePartyMember(progressedMember);
        partyBonusGold += autoRes.goldGained;
        for (const [mk, mv] of Object.entries(autoRes.matGains)) {
          if (mv && mv > 0) {
            const key = mk as MaterialId;
            matGains[key] = (matGains[key] || 0) + mv;
          }
        }
        return autoRes.member;
      });

      // Gentle recovery / revive for companions between waves
      if (party.length > 0) {
        const nextHpMap = { ...partyHpRef.current };
        for (const m of nextParty) {
          const mMax = computePartyMemberStats(m, p.prestige, p.charPrestige ?? 0).maxHp;
          const cur = nextHpMap[m.id] ?? mMax;
          nextHpMap[m.id] =
            cur <= 0 ? Math.round(mMax * 0.4) : Math.min(mMax, Math.round(cur + mMax * 0.14));
        }
        partyHpRef.current = nextHpMap;
        setPartyHpMap(nextHpMap);
      }

      // Live session efficiency counters
      sessionExpRef.current += gainedExp;
      sessionGoldRef.current += gainedGold + autoSoldGold + partyBonusGold;
      sessionKillsRef.current += 1;

      const nowMs = Date.now();
      if (nowMs - lastRateUpdateRef.current >= 2500) {
        lastRateUpdateRef.current = nowMs;
        const elapsedMin = Math.max(0.05, (nowMs - sessionStartRef.current) / 60000);
        setSessionRates({
          expPerMin: Math.round(sessionExpRef.current / elapsedMin),
          goldPerMin: Math.round(sessionGoldRef.current / elapsedMin),
          killsPerMin: Number((sessionKillsRef.current / elapsedMin).toFixed(1)),
          elapsedMin: Math.floor(elapsedMin),
        });
      }

      pushLog(
        `${defeated.name} yenildi (+${gainedExp} EXP, +${gainedGold + partyBonusGold} Altın)${
          lootSummary.length > 0 ? ` · Ganimet: ${lootSummary.join(' · ')}` : ''
        }`
      );

      // Roll rare Lost Relic drop
      const relicContext: 'boss' | 'goblin' | 'elite' | 'special' | null = activeSpecial
        ? specialCompleted
          ? 'special'
          : isBoss
          ? 'boss'
          : null
        : isBoss
        ? 'boss'
        : isGoblin
        ? 'goblin'
        : isElite
        ? 'elite'
        : null;
      const droppedRelic = relicContext
        ? tryRollRelicDrop(p.relics ?? [], relicContext, defeated.floor, activeSpecial)
        : null;
      if (droppedRelic) {
        const rDef = RELIC_DEFS[droppedRelic];
        triggerLootFlash('mythic');
        spawnCombatText(`YADİGÂR!`, defeated.x, 22, rDef.color, true, 'xl');
        pushLog(`✨ KAYIP YADİGÂR BULUNDU: ${rDef.name}! (${rDef.desc})`);
      }

      // Charge Bond Ultimate on kill when party has companions
      if (party.length > 0) {
        bondChargeRef.current = Math.min(100, bondChargeRef.current + (isBoss ? 14 : 4));
        setBondCharge(Math.round(bondChargeRef.current));
      }

      setPlayer((prev) => {
        let nextBounties = advanceBounties(prev.bountyQuests, 'kills', 1);
        if (isBoss) nextBounties = advanceBounties(nextBounties, 'bosses', 1);
        if (isElite || isGoblin) nextBounties = advanceBounties(nextBounties, 'elites', 1);

        const prevRec = prev.records ?? {
          maxCritHit: 0,
          totalElitesKilled: 0,
          totalGoblinsKilled: 0,
          fastestPrestige1Sec: null,
          highestDps: 0,
        };
        const nextTotalBossKills = prev.totalBossKills + (isBoss ? 1 : 0);
        const ms = grantStarMilestones(newLevel, nextTotalBossKills, prev.grantedStarMilestones);
        if (ms.added > 0) {
          pushLog(`⭐ +${ms.added} Yıldız Puanı kazandın! Takımyıldız Ağacı'nda harcayabilirsin.`);
        }
        const nextRelics =
          droppedRelic && !(prev.relics ?? []).includes(droppedRelic)
            ? [...(prev.relics ?? []), droppedRelic]
            : prev.relics ?? [];
        const prevBestiary = prev.bestiary ?? {};
        const nextBestiary = {
          ...prevBestiary,
          [defeated.name]: (prevBestiary[defeated.name] ?? 0) + 1,
        };

        // Party Bond XP progression
        let nextBondLv = prev.partyBondLevel ?? 1;
        let nextBondXp = prev.partyBondXp ?? 0;
        if (party.length > 0) {
          nextBondXp = Number.isFinite(nextBondXp) ? nextBondXp + (isBoss ? 25 : 4) : 0;
          let bondGained = 0;
          while (bondGained < 25) {
            const need = getBondXpNeeded(nextBondLv);
            if (!Number.isFinite(need) || need <= 0 || nextBondXp < need) break;
            nextBondXp -= need;
            nextBondLv += 1;
            bondGained += 1;
          }
          if (bondGained > 0) {
            pushLog(`🤝 Grup Bağı Seviye ${nextBondLv} oldu! Birleşme Saldırısı güçlendi!`);
          }
        }

        // Mystery Doors after normal boss victory
        const nextPendingDoors =
          !activeSpecial && isBoss
            ? generateDungeonDoors(defeated.floor, prev.prestige)
            : prev.pendingDoors;

        // Uyanan Eşya (Awakening): Boss kesince kuşanılı uykudaki eşyaları uyandır!
        let nextEquipment = prev.equipment;
        if (isBoss) {
          let eqChanged = false;
          const updatedEq = { ...prev.equipment };
          for (const sl of ALL_EQUIP_SLOTS) {
            const it = updatedEq[sl];
            if (!it || it.awakenedPerk || !it.awakenGoal) continue;
            const kills = (it.awakenKills ?? 0) + 1;
            eqChanged = true;
            if (kills >= it.awakenGoal) {
              const perk = rollAwakenPerk();
              updatedEq[sl] = { ...it, awakenKills: kills, awakenedPerk: perk };
              sound.playLevelUp();
              pushLog(`🌟 ${it.name} UYANDI! [${perk.label}] — ${perk.desc}`);
            } else {
              updatedEq[sl] = { ...it, awakenKills: kills };
            }
          }
          if (eqChanged) nextEquipment = updatedEq;
        }

        const nextCandidate: PlayerProgress = {
          ...prev,
          equipment: nextEquipment,
          activeGateBuff:
            defeated.cursedBoss && prev.activeGateBuff?.kind === 'cursed_loot'
              ? null
              : isGateBuffActive(prev.activeGateBuff)
              ? prev.activeGateBuff
              : null,
          level: newLevel,
          exp: newExp,
          expToNext: newExpNext,
          gold: prev.gold + gainedGold + autoSoldGold + partyBonusGold,
          statPoints: prev.statPoints + gainedStatPts,
          skillPoints: prev.skillPoints + gainedSkillPts,
          inventory: trimInventorySafely(
            [...keptDroppedItems, ...prev.inventory],
            getPlayerMaxInventory(prev)
          ),
          vault:
            vaultedDroppedItems.length > 0
              ? [...vaultedDroppedItems, ...(prev.vault ?? [])]
              : prev.vault,
          stones: [...droppedStones, ...prev.stones].slice(0, getPlayerMaxStones(prev)),
          runeShards: (prev.runeShards ?? 0) + gainedRuneShards,
          chests: [...droppedChests, ...prev.chests],
          materials: {
            ironOre: prev.materials.ironOre + (matGains.ironOre || 0),
            arcaneDust: prev.materials.arcaneDust + (matGains.arcaneDust || 0),
            shadowLeather: prev.materials.shadowLeather + (matGains.shadowLeather || 0),
            enchantPowder: prev.materials.enchantPowder + (matGains.enchantPowder || 0),
            ancientFragment: prev.materials.ancientFragment + (matGains.ancientFragment || 0),
          },
          currentFloor: nextFloor,
          highestFloor: nextHighest,
          floorKillCount: nextKillCount,
          floorTargetKills: nextTarget,
          totalKills: prev.totalKills + 1,
          totalBossKills: nextTotalBossKills,
          astralEssence: (prev.astralEssence ?? 0) + gainedEssence,
          dungeonTickets: Math.min(
            MAX_DUNGEON_TICKETS,
            (prev.dungeonTickets ?? 3) + gainedTickets
          ),
          bountyQuests: nextBounties,
          bestiary: nextBestiary,
          relics: nextRelics,
          starPoints: (prev.starPoints ?? 0) + ms.added,
          grantedStarMilestones: ms.nextGranted,
          records: {
            ...prevRec,
            maxCritHit: Math.max(prevRec.maxCritHit ?? 0, maxCritHitRef.current),
            totalElitesKilled: prevRec.totalElitesKilled + (isElite ? 1 : 0),
            totalGoblinsKilled: prevRec.totalGoblinsKilled + (isGoblin ? 1 : 0),
            bestEndlessBossRushWave:
              ebrClearedWave > 0
                ? Math.max(prevRec.bestEndlessBossRushWave ?? 0, ebrClearedWave)
                : prevRec.bestEndlessBossRushWave,
            totalEndlessBossRushKills:
              ebrClearedWave > 0
                ? (prevRec.totalEndlessBossRushKills ?? 0) + 1
                : prevRec.totalEndlessBossRushKills,
          },
          party: nextParty,
          towerFloor: nextTowerFloor,
          highestTowerFloor: nextHighestTowerFloor,
          k150BossDefeated: nextK150Defeated,
          pendingDoors: nextPendingDoors,
          partyBondXp: nextBondXp,
          partyBondLevel: nextBondLv,
          dailyGoals: (() => {
            const dg = ensureDailyGoalsFresh(prev.dailyGoals);
            return {
              ...dg,
              kills: dg.kills + 1,
              bosses: dg.bosses + (isBoss ? 1 : 0),
            };
          })(),
          seenSetIds: (() => {
            const s = new Set(prev.seenSetIds ?? []);
            for (const it of droppedItems) if (it.setId) s.add(it.setId);
            return Array.from(s);
          })(),
          seasonPass: (() => {
            const sp = ensureSeasonPassState(prev.seasonPass);
            const spGain = isBoss ? 120 : isElite ? 25 : 10;
            return { ...sp, xp: sp.xp + spGain };
          })(),
          actReputation: (() => {
            const act = getActForFloor(defeated.floor);
            const cur = prev.actReputation ?? {};
            const gain = isBoss ? 18 : isElite ? 5 : 2;
            return { ...cur, [act.id]: (cur[act.id] ?? 0) + gain };
          })(),
          omega: (() => {
            const om = ensureOmegaState(prev.omega);
            const nextCP = { ...om.contractProgress };
            const isAdaptive = Boolean(defeated.adaptiveMult && defeated.adaptiveMult > 1.05);
            for (const c of HUNTING_CONTRACTS) {
              if (
                c.kind === 'kill' ||
                (c.kind === 'boss' && isBoss) ||
                (c.kind === 'elite' && isElite) ||
                (c.kind === 'goblin' && isGoblin) ||
                (c.kind === 'adaptive' && isAdaptive)
              ) {
                nextCP[c.id] = Math.min(c.target, (nextCP[c.id] ?? 0) + 1);
              }
            }
            return {
              ...om,
              paragonPoints: om.paragonPoints + gainedParagonPoints + (isBoss && defeated.floor % 20 === 0 ? 1 : 0),
              paragonXp: nextParagonXp,
              gemEssence: om.gemEssence + gainedGemEssence,
              contractProgress: nextCP,
              totalAdaptiveKills: om.totalAdaptiveKills + (isAdaptive ? 1 : 0),
            };
          })(),
          spec2: (() => {
            const flushedCrits = spec2CritBatchRef.current;
            spec2CritBatchRef.current = 0;
            const baseSpec = ensureSpec2State(prev);
            const progressed = {
              ...baseSpec,
              specKills: baseSpec.specKills + 1,
              specBossKills: baseSpec.specBossKills + (isBoss ? 1 : 0),
              specCrits: baseSpec.specCrits + flushedCrits,
              specSpecialClears: baseSpec.specSpecialClears + (specialCompleted ? 1 : 0),
            };
            const synced = syncSpec2MilestonesForValues(
              progressed,
              newLevel,
              nextTotalBossKills,
              prev.prestige,
              prev.charPrestige ?? 0
            );
            if (synced.added > 0) {
              pushLog(`👑 +${synced.added} Uzmanlık 2.0 Puanı kazandın!`);
            }
            return synced.state;
          })(),
          ascension: (() => {
            const prevAsc = ensureAscensionState(prev);
            const nextAsc = recordAscensionKill(prev, defeated, defeated.floor);
            if (prevAsc.egoCharge < 100 && nextAsc.egoCharge >= 100) {
              pushLog('⚔️ Silah Ruhu Patlaması %100 hazır! (Yükseliş 3.0)');
            }
            if (getReadyConquestCount(nextAsc) > getReadyConquestCount(prevAsc)) {
              pushLog('🚩 Bir bölgenin fethi %100 tamamlandı! Bayrağını alabilirsin.');
            }
            return nextAsc;
          })(),
        };

        // Trigger Uzmanlık 2.0 on-kill buff & optional auto-allocate
        if ((statsRef.current.spec2Totals?.onKillAtkPct ?? 0) > 0) {
          spec2KillBuffTimerRef.current = 4.0;
        }
        if (
          nextCandidate.spec2 &&
          nextCandidate.spec2.autoAllocateMode !== 'off' &&
          nextCandidate.spec2.specPoints > 0
        ) {
          nextCandidate.spec2 = autoAllocateSpec2(
            nextCandidate,
            nextCandidate.spec2.autoAllocateMode
          ).player.spec2;
        }

        // === Crossover Pack Drops & Progress ===
        // 1. Biologist drop
        const bio = prev.biologist ?? createDefaultBiologistState();
        const activeBioQuest = BIOLOGIST_QUESTS[bio.stageIndex];
        if (activeBioQuest && defeated.floor >= activeBioQuest.minFloor && Math.random() < activeBioQuest.dropChance) {
          nextCandidate.biologist = { ...bio, collected: bio.collected + 1 };
        }
        // 2. Biologist Extract & Cor Draconis & Monster Stone
        let addedExtract = 0;
        let addedCor = 0;
        let addedMs = 0;
        const evtCorBonus = getActiveWorldEvent().corBonusChance;
        const atlTotals = getAtlasTotals(ensureLegendaryState(prev).atlasNodes);
        if (isBoss && Math.random() < 0.35) addedExtract += 1;
        if (
          (isBoss && Math.random() < Math.min(0.98, 0.55 + evtCorBonus + atlTotals.corBonusPct)) ||
          (isElite && Math.random() < Math.min(0.85, 0.16 + evtCorBonus * 0.5 + atlTotals.corBonusPct * 0.5))
        ) {
          addedCor += 1;
          if (isBoss && atlTotals.corBonusPct > 0 && Math.random() < atlTotals.corBonusPct * 0.5) addedCor += 1;
        }
        if (isBoss && atlTotals.bossDoubleChance > 0 && Math.random() < atlTotals.bossDoubleChance) {
          addedCor += 1;
          pushLog('🗺️ Atlas İkiz Boss Hazinesi tetiklendi (+1 bonus Cor Draconis)!');
        }
        if (
          !activeSpecial &&
          ((isBoss && Math.random() < Math.min(0.85, 0.22 + atlTotals.monsterStoneBonus)) ||
            (isElite && Math.random() < Math.min(0.55, 0.08 + atlTotals.monsterStoneBonus * 0.5)))
        ) {
          addedMs += 1;
        }
        if (activeSpecial === 'chaos_stone' && specialCompleted) {
          addedCor += 2;
          addedExtract += 1;
        }
        if (activeSpecial === 'monster_stone' && specialCompleted) {
          addedCor += 1;
        }
        if (ebrBonusCor > 0) {
          addedCor += ebrBonusCor;
        }
        if (addedExtract > 0) nextCandidate.biologistExtracts = (prev.biologistExtracts ?? 0) + addedExtract;
        if (addedCor > 0) nextCandidate.corDraconis = (prev.corDraconis ?? 0) + addedCor;
        if (addedMs > 0) {
          nextCandidate.monsterStones = (prev.monsterStones ?? 0) + addedMs;
          pushLog('💎 Monster Stone düştü! Özel Zindanlar menüsünden kullanabilirsin.');
        }

        // Advance Relic Weapon kill/boss counters
        const curLegKill = ensureLegendaryState(prev);
        nextCandidate.legendary = {
          ...curLegKill,
          relicKills: curLegKill.relicKills + 1,
          relicBossKills: curLegKill.relicBossKills + (isBoss ? 1 : 0),
        };

        // 3. Unique Accessory drop (Old)
        let newUnique: UniqueAccessoryItem | null = null;
        if (
          (activeSpecial === 'chaos_stone' || activeSpecial === 'monster_stone') &&
          specialCompleted
        ) {
          newUnique = rollOldUniqueAccessory();
        } else if (isBoss && Math.random() < Math.min(0.65, 0.12 + atlTotals.uniqueBonusChance)) {
          newUnique = rollOldUniqueAccessory();
        }
        if (newUnique) {
          nextCandidate.uniqueAccessories = [newUnique, ...(prev.uniqueAccessories ?? [])].slice(0, 60);
          pushLog(`💎 Unique Takı Düştü: ${getUniqueAccessoryName(newUnique)}!`);
        }

        // 4. Diablo 4 Aspect unlock on legendary/mythic drop
        if (droppedItems.some((it) => it.rarity === 'legendary' || it.rarity === 'mythic') && Math.random() < 0.45) {
          const aspId = rollRandomAspect();
          const curTier = prev.unlockedAspects?.[aspId] ?? 0;
          if (curTier < 5) {
            nextCandidate.unlockedAspects = { ...(prev.unlockedAspects ?? {}), [aspId]: curTier + 1 };
            pushLog(
              curTier === 0
                ? `📖 Güç Kodeksi Açıldı: ${ASPECT_DEFS[aspId].name}!`
                : `📖 Güç Kodeksi Yükseldi: ${ASPECT_DEFS[aspId].name} → K${curTier + 1}!`
            );
          }
        }

        // V5: Register dropped item appearances into Transmog collection
        if (droppedItems.length > 0) {
          let tmList = prev.transmogCollection ?? [];
          for (const dIt of droppedItems) {
            tmList = registerTransmogFromItem(tmList, dIt);
          }
          nextCandidate.transmogCollection = tmList;
        }

        // 5. Knight Online Chaos Stone Kill Counter
        if (!activeSpecial && !(prev.chaosStoneReady ?? false)) {
          const nextCnt = (prev.chaosKillCounter ?? 0) + 1;
          if (nextCnt >= CHAOS_STONE_KILL_REQ) {
            nextCandidate.chaosKillCounter = 0;
            nextCandidate.chaosStoneReady = true;
            sound.playBossHorn();
            pushLog('🔥 KAOS TAŞI (Chaos Stone) HAZIR! Özel Zindanlar menüsünden kırabilirsin!');
          } else {
            nextCandidate.chaosKillCounter = nextCnt;
          }
        }

        // Evaluate Title unlocks
        const existingTitles = new Set<TitleId>(prev.unlockedTitles ?? []);
        let titleAdded = false;
        for (const tId of TITLE_ORDER) {
          if (!existingTitles.has(tId) && evaluateTitleUnlocked(tId, nextCandidate, st)) {
            existingTitles.add(tId);
            titleAdded = true;
            pushLog(`🏅 Yeni Ünvan Açıldı: ${TITLE_DEFS[tId].name}! (${TITLE_DEFS[tId].bonusText})`);
          }
        }
        if (titleAdded) {
          nextCandidate.unlockedTitles = Array.from(existingTitles);
        }

        return nextCandidate;
      });

      if (activeSpecial === 'endless_tower') {
        specialWaveRef.current = nextSpecialWave;
        setSpecialWave(nextSpecialWave);
        const nextTowerMob = applyCurseToEnemy(
          createTowerEnemy(nextSpecialWave, p.prestige, p.charPrestige ?? 0),
          p.activeCurses
        );
        if (nextTowerMob.isBoss) sound.playBossHorn();
        enemyRef.current = nextTowerMob;
        setEnemy(nextTowerMob);
      } else if (activeSpecial === 'chaos_stone' && !specialCompleted) {
        specialWaveRef.current = nextSpecialWave;
        setSpecialWave(nextSpecialWave);
        const nextChaos = applyCurseToEnemy(
          createChaosStoneEnemy(nextSpecialWave, p.currentFloor, p.prestige, p.charPrestige ?? 0),
          p.activeCurses
        );
        sound.playBossHorn();
        enemyRef.current = nextChaos;
        setEnemy(nextChaos);
      } else if (activeSpecial === 'monster_stone' && !specialCompleted) {
        specialWaveRef.current = nextSpecialWave;
        setSpecialWave(nextSpecialWave);
        const nextMs = applyCurseToEnemy(
          createMonsterStoneEnemy(nextSpecialWave, p.currentFloor, p.prestige, p.charPrestige ?? 0),
          p.activeCurses
        );
        if (nextMs.isBoss) sound.playBossHorn();
        enemyRef.current = nextMs;
        setEnemy(nextMs);
      } else if (activeSpecial === 'weekly_rift') {
        specialWaveRef.current = nextSpecialWave;
        setSpecialWave(nextSpecialWave);
        const nextWeekly = createWeeklyRiftEnemy(
          nextSpecialWave,
          p.currentFloor,
          p.prestige,
          p.charPrestige ?? 0,
          getCurrentWeeklyChallenge()
        );
        if (nextWeekly.isBoss) sound.playBossHorn();
        enemyRef.current = nextWeekly;
        setEnemy(nextWeekly);
      } else if (activeSpecial === 'endless_boss_rush') {
        specialWaveRef.current = nextSpecialWave;
        setSpecialWave(nextSpecialWave);
        const nextEbrMob = applyCurseToEnemy(
          createSpecialDungeonEnemy(
            'endless_boss_rush',
            nextSpecialWave,
            p.currentFloor,
            p.prestige,
            partySize,
            p.difficulty ?? 'torment',
            p.charPrestige ?? 0,
            p.customDifficulty
          ),
          p.activeCurses
        );
        sound.playBossHorn();
        enemyRef.current = nextEbrMob;
        setEnemy(nextEbrMob);
      } else if (activeSpecial === 'world_boss') {
        // World Boss stays alive until 60s timer ends
      } else if (activeSpecial && !specialCompleted) {
        specialWaveRef.current = nextSpecialWave;
        setSpecialWave(nextSpecialWave);
        const nextSpecialMob = applyCurseToEnemy(
          createSpecialDungeonEnemy(
            activeSpecial,
            nextSpecialWave,
            p.currentFloor,
            p.prestige,
            partySize,
            p.difficulty ?? 'torment',
            p.charPrestige ?? 0,
            p.customDifficulty
          ),
          p.activeCurses
        );
        if (nextSpecialMob.isBoss) sound.playBossHorn();
        enemyRef.current = nextSpecialMob;
        setEnemy(nextSpecialMob);
      } else if (specialCompleted) {
        specialModeRef.current = null;
        specialWaveRef.current = 1;
        setSpecialMode(null);
        setSpecialWave(1);
        const rawBackMob = applyCurseToEnemy(
          createEnemyForFloor(
            nextFloor,
            p.prestige,
            partySize,
            p.difficulty ?? 'torment',
            p.charPrestige ?? 0,
            p.customDifficulty
          ),
          p.activeCurses
        );
        const backMut = computeMutatorMods(p.omega?.activeMutators);
        const backMob = applyDungeonTierToEnemy(
          applyAdaptiveAndMutatorScale(
            rawBackMob,
            p.heroClass === 'mage' || p.heroClass === 'necromancer' ? st.skillPower * 0.9 : st.attackPower,
            backMut.enemyHpMult,
            backMut.enemyAtkMult
          ),
          p.dungeonTier
        );
        if (backMob.isBoss) sound.playBossHorn();
        enemyRef.current = backMob;
        setEnemy(backMob);
      } else if (shouldPauseAfterBoss) {
        pausedRef.current = true;
        setCombatPaused(true);
        setPauseReason('POST_BOSS');
        setLastClearedBossFloor(defeated.floor);
        hpRef.current = st.maxHp;
        mpRef.current = st.maxMp;
        setHeroHp(st.maxHp);
        setHeroMp(st.maxMp);
        const fullPartyHp: Record<string, number> = {};
        for (const m of nextParty) {
          fullPartyHp[m.id] = computePartyMemberStats(m, p.prestige, p.charPrestige ?? 0).maxHp;
        }
        partyHpRef.current = fullPartyHp;
        setPartyHpMap(fullPartyHp);
        enemyRef.current = null;
        setEnemy(null);
        pushLog(
          `Kat ${defeated.floor} Bossu yenildi!${gainedEssence > 0 ? ` (+${gainedEssence} Kader Özü)` : ''} Gelişim için savaş duraklatıldı. Hazır olduğunda devam et.`
        );
      } else {
        const rawNextMob = applyCurseToEnemy(
          createEnemyForFloor(
            nextFloor,
            p.prestige,
            partySize,
            p.difficulty ?? 'torment',
            p.charPrestige ?? 0,
            p.customDifficulty
          ),
          p.activeCurses
        );
        const nextMut = computeMutatorMods(p.omega?.activeMutators);
        const nextMob = applyDungeonTierToEnemy(
          applyAdaptiveAndMutatorScale(
            rawNextMob,
            p.heroClass === 'mage' || p.heroClass === 'necromancer' ? st.skillPower * 0.9 : st.attackPower,
            nextMut.enemyHpMult,
            nextMut.enemyAtkMult
          ),
          p.dungeonTier
        );
        if (nextMob.isBoss) {
          sound.playBossHorn();
        } else if (nextMob.variant === 'goblin') {
          sound.playGoblin();
          pushLog('Dikkat! Hazine Goblini belirdi — kaçmadan avla!');
        }
        enemyRef.current = nextMob;
        setEnemy(nextMob);
      }
    },
    [pushLog, spawnCombatText, triggerLootFlash]
  );

  const executeSkill = useCallback(
    (skill: SkillNode) => {
      const p = playerRef.current;
      const st = statsRef.current;
      const target = enemyRef.current;
      if (!target || target.hp <= 0) return;

      const rank = p.skillRanks[skill.id] || 0;
      if (rank <= 0) return;
      const manaCost = skill.manaCost || 0;
      if (mpRef.current < manaCost) return;
      if ((cdRef.current[skill.id] || 0) > 0) return;

      const mastery = Math.min(3, Math.max(0, (p.skillMastery ?? {})[skill.id] || 0)) as 0 | 1 | 2 | 3;
      const mMeta = SKILL_MASTERY_META[mastery];
      const skillRune = getSkillRuneMod(p, skill.id);

      mpRef.current = Math.max(0, mpRef.current - manaCost);
      setHeroMp(mpRef.current);

      const spec2CdrMult = Math.max(0.55, 1 - (st.spec2Totals?.cdrPct ?? 0) / 100);
      const effCd = Number(((skill.cooldownSec || 4) * (1 - mMeta.cdReduction) * skillRune.cdMult * spec2CdrMult).toFixed(2));
      const newCds = { ...cdRef.current, [skill.id]: effCd };
      cdRef.current = newCds;
      setSkillCooldowns(newCds);

      sound.playSkill();
      setHeroAttackAnim(performance.now());

      const armorBypass = st.activeAbilities.includes('armorPierce') ? 0.7 : 1;
      const effectiveArmor = target.armor * armorBypass;
      const mitigation = 100 / (100 + Math.max(0, effectiveArmor));

      let mult = 2.0;
      let isMagic = p.heroClass === 'mage' || p.heroClass === 'necromancer';
      let forceCrit = false;
      let healRatio = 0;
      let healMaxHpPct = 0;
      let addBleed = 0;
      let freezeSec = 0;
      let vfxType: ArenaVfxEvent['type'] = 'slash';

      let comboMult = 1;
      let comboLabel = '';
      if (skill.id === 'w_cleave') {
        mult = 1.75 + rank * 0.22;
        vfxType = 'slash';
        comboBuffRef.current.cleave = true;
      } else if (skill.id === 'w_blood_strike') {
        mult = 1.95 + rank * 0.25;
        healRatio = 0.3;
        vfxType = 'slash';
        if (comboBuffRef.current.cleave) {
          comboBuffRef.current.cleave = false;
          comboMult = 1.3;
          healRatio += 0.25;
          comboLabel = 'KOMBO! ';
        }
        if ((cdRef.current['w_immortal_wrath'] || 0) > 0) {
          const reduced = Math.max(0, Number(((cdRef.current['w_immortal_wrath'] || 0) - 2).toFixed(2)));
          cdRef.current = { ...cdRef.current, w_immortal_wrath: reduced };
          setSkillCooldowns(cdRef.current);
        }
      } else if (skill.id === 'w_immortal_wrath') {
        mult = 3.4 + rank * 0.45;
        healMaxHpPct = 0.16;
        vfxType = 'meteor';
      } else if (skill.id === 'm_fireball') {
        mult = 1.9 + rank * 0.25;
        vfxType = 'fireball';
        comboBuffRef.current.fireball = true;
      } else if (skill.id === 'm_frost_lance') {
        mult = 2.1 + rank * 0.28;
        freezeSec = 2.5;
        vfxType = 'frost';
        if (comboBuffRef.current.fireball) {
          comboBuffRef.current.fireball = false;
          comboMult = 1.25;
          comboLabel = 'KOMBO! ';
        }
      } else if (skill.id === 'm_meteor') {
        mult = 3.9 + rank * 0.55;
        vfxType = 'meteor';
        if (target.frozenTimer > 0) {
          comboMult = 1.35;
          comboLabel = 'BUZ KIRMA! ';
          const reduced = Math.max(0, Number(((cdRef.current['m_meteor'] || 0) - 2).toFixed(2)));
          cdRef.current = { ...cdRef.current, m_meteor: reduced };
          setSkillCooldowns(cdRef.current);
        }
      } else if (skill.id === 'n_shuriken') {
        mult = 1.75 + rank * 0.22;
        vfxType = 'shuriken';
        if ((cdRef.current['n_poison_blade'] || 0) > 0) {
          const reduced = Math.max(0, Number(((cdRef.current['n_poison_blade'] || 0) - 1.5).toFixed(2)));
          cdRef.current = { ...cdRef.current, n_poison_blade: reduced };
          setSkillCooldowns(cdRef.current);
        }
      } else if (skill.id === 'n_poison_blade') {
        mult = 1.85 + rank * 0.25;
        addBleed = 3;
        vfxType = 'slash';
      } else if (skill.id === 'n_shadow_storm') {
        mult = 3.6 + rank * 0.45;
        forceCrit = true;
        vfxType = 'shuriken';
        if (target.bleedStacks > 0) {
          const stacksBonus = Math.min(0.6, target.bleedStacks * 0.1);
          comboMult = 1 + stacksBonus;
          comboLabel = 'ZEHİR PATLAMASI! ';
        }
      } else if (skill.id === 'p_smite') {
        mult = 1.8 + rank * 0.24;
        healMaxHpPct = 0.06;
        vfxType = 'lightning';
        comboBuffRef.current.smite = true;
      } else if (skill.id === 'p_holy_light') {
        mult = 2.0 + rank * 0.26;
        healMaxHpPct = 0.18;
        vfxType = 'lightning';
        if (comboBuffRef.current.smite) {
          comboBuffRef.current.smite = false;
          comboMult = 1.3;
          healMaxHpPct += 0.08;
          comboLabel = 'KOMBO! ';
        }
        if ((cdRef.current['p_judgment'] || 0) > 0) {
          const reduced = Math.max(0, Number(((cdRef.current['p_judgment'] || 0) - 2).toFixed(2)));
          cdRef.current = { ...cdRef.current, p_judgment: reduced };
          setSkillCooldowns(cdRef.current);
        }
      } else if (skill.id === 'p_judgment') {
        mult = 3.75 + rank * 0.5;
        healMaxHpPct = 0.22;
        freezeSec = 1.5;
        vfxType = 'meteor';
      } else if (skill.id === 'ne_soul_bolt') {
        mult = 1.85 + rank * 0.24;
        addBleed = 1;
        vfxType = 'fireball';
        comboBuffRef.current.soulBolt = true;
      } else if (skill.id === 'ne_life_drain') {
        mult = 2.05 + rank * 0.28;
        healRatio = 0.38;
        addBleed = 2;
        vfxType = 'lifesteal';
        if (comboBuffRef.current.soulBolt) {
          comboBuffRef.current.soulBolt = false;
          comboMult = 1.25;
          healRatio += 0.18;
          comboLabel = 'KOMBO! ';
        }
      } else if (skill.id === 'ne_army_of_dead') {
        mult = 3.8 + rank * 0.52;
        addBleed = 4;
        healMaxHpPct = 0.14;
        vfxType = 'meteor';
        if (target.bleedStacks > 0) {
          const stacksBonus = Math.min(0.6, target.bleedStacks * 0.1);
          comboMult = 1 + stacksBonus;
          comboLabel = 'RUH PATLAMASI! ';
        }
      } else if (skill.id === 'a_volley') {
        mult = 1.8 + rank * 0.24;
        vfxType = 'shuriken';
        comboBuffRef.current.volley = true;
      } else if (skill.id === 'a_piercing_shot') {
        mult = 2.25 + rank * 0.3;
        freezeSec = 1.2;
        vfxType = 'lightning';
        if (comboBuffRef.current.volley) {
          comboBuffRef.current.volley = false;
          comboMult = 1.2;
          forceCrit = true;
          comboLabel = 'KOMBO! ';
        }
        if ((cdRef.current['a_starfall_arrow'] || 0) > 0) {
          const reduced = Math.max(0, Number(((cdRef.current['a_starfall_arrow'] || 0) - 1.5).toFixed(2)));
          cdRef.current = { ...cdRef.current, a_starfall_arrow: reduced };
          setSkillCooldowns(cdRef.current);
        }
      } else if (skill.id === 'a_starfall_arrow') {
        mult = 3.95 + rank * 0.5;
        forceCrit = true;
        vfxType = 'meteor';
      }

      if (p.subclass === 'firelord') {
        addBleed += 2;
      }
      const bossMult = target.isBoss ? 1 + (st.bossDamagePct ?? 0) / 100 : 1;
      const frostAsp = ALL_EQUIP_SLOTS.some((sl) => p.equipment[sl]?.imprintedAspect === 'frost_breaker');
      const frostMult =
        frostAsp && target.frozenTimer > 0
          ? 1 + getAspectPowerValue('frost_breaker', p.unlockedAspects?.frost_breaker ?? 1) / 100
          : 1;
      const executeMult =
        p.subclass === 'shadowassassin' && target.hp / Math.max(1, target.maxHp) <= 0.35 ? 1.45 : 1;
      const wkSkill = specialModeRef.current === 'weekly_rift' ? getCurrentWeeklyChallenge() : null;
      const wkDmgMult = wkSkill ? wkSkill.playerDmgMult * wkSkill.skillDmgMult : 1;
      const wkCritBonus = wkSkill ? wkSkill.critDmgBonus : 0;
      const wkLsMult = wkSkill ? wkSkill.lifestealMult : 1;
      const bestiaryMult = getBestiaryEnemyDamageMult(p, target.kind);
      const finalMult =
        mult * comboMult * (1 + mMeta.activeMultBonus) * skillRune.dmgMult * bossMult * frostMult * executeMult * wkDmgMult * bestiaryMult;
      const baseRaw = (isMagic ? st.skillPower : st.attackPower) * finalMult;
      const isCrit = forceCrit || Math.random() * 100 < st.critChance + skillRune.critBonusPct;
      const finalDmg = Math.max(
        1,
        Math.round(baseRaw * mitigation * (isCrit ? (st.critDamage + wkCritBonus) / 100 : 1))
      );
      recordDpsDamage(comboLabel ? 'hero_combo' : 'hero_skill', finalDmg, skill.name, skill.color);

      spawnVfx(vfxType, skill.color);
      spawnCombatText(
        `${comboLabel}${skill.name}: -${finalDmg}`,
        target.x,
        42,
        comboLabel ? '#22d3ee' : isCrit ? '#fbbf24' : skill.color,
        isCrit || Boolean(comboLabel),
        isCrit || Boolean(comboLabel) ? 'xl' : 'lg'
      );

      if (healRatio > 0 || healMaxHpPct > 0 || st.lifestealPct > 0 || skillRune.lifestealBonusPct > 0) {
        const lsHeal = Math.min(
          Math.round(st.maxHp * 0.1),
          Math.round(finalDmg * (healRatio + ((st.lifestealPct + skillRune.lifestealBonusPct) / 100) * wkLsMult))
        );
        const healAmt = lsHeal + Math.round(st.maxHp * healMaxHpPct);
        if (healAmt > 0) {
          hpRef.current = Math.min(st.maxHp, hpRef.current + healAmt);
          setHeroHp(hpRef.current);
          spawnVfx('lifesteal', '#10b981');
          spawnCombatText(`+${healAmt}`, 25, 44, '#10b981', false, 'sm');
        }
      }

      let skillFinalDmg = finalDmg;
      const updated: EnemyEntity = {
        ...target,
        hitFlash: 0.12,
        bleedStacks: target.bleedStacks + addBleed,
        frozenTimer: Math.max(target.frozenTimer, freezeSec),
      };
      // Aktif yetenekler de Boss Zırh Kabuğu (iron_carapace) kırma sayacını ilerletir
      if (
        updated.isBoss &&
        updated.bossMechanic === 'iron_carapace' &&
        (updated.mechanicDisabledUntil ?? 0) <= Date.now()
      ) {
        const curProg = updated.mechanicProgress ?? 0;
        const maxC = BOSS_MECHANIC_META.iron_carapace.maxCharges;
        if (curProg < maxC) {
          const np = curProg + 1;
          if (np >= maxC) {
            updated.mechanicDisabledUntil = Date.now() + 8000;
            updated.mechanicProgress = 0;
            skillFinalDmg += Math.round(updated.maxHp * 0.08);
            spawnCombatText('KABUK KIRILDI!', updated.x, 22, '#38bdf8', true, 'xl');
            pushLog(`💥 ${updated.name} Zırh Kabuğu yetenek darbesiyle parçalandı! (8sn açık + dev hasar)`);
          } else {
            updated.mechanicProgress = np;
            spawnCombatText(`Kabuk ${np}/${maxC}`, updated.x, 24, '#94a3b8', false, 'sm');
          }
        }
      }
      applyShieldToEnemy(updated, skillFinalDmg);

      if (updated.hp <= 0) {
        handleEnemyDefeated(updated);
      } else {
        enemyRef.current = updated;
        setEnemy(updated);
      }
    },
    [handleEnemyDefeated, spawnCombatText, spawnVfx]
  );

  // Main 100ms Auto-Combat Loop
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    const timer = setInterval(() => {
      if (pausedRef.current) return;

      const p = playerRef.current;
      const st = statsRef.current;
      const speedMult = p.combatSpeed ?? 1;
      const dt = 0.1 * speedMult;

      // Gentle in-combat HP/MP regen + Active Pet passive regen
      const activePet = p.activePetId ? PET_DEFS[p.activePetId] : null;
      const petRegenRate = activePet ? activePet.hpRegenPctPerSec : 0;
      hpRef.current = Math.min(st.maxHp, hpRef.current + st.maxHp * (0.004 + petRegenRate) * dt);
      mpRef.current = Math.min(st.maxMp, mpRef.current + st.maxMp * 0.045 * dt);

      if (shieldCdRef.current > 0) {
        shieldCdRef.current = Math.max(0, shieldCdRef.current - dt);
      }

      // Tick skill cooldowns
      let cdChanged = false;
      const nextCds: Record<string, number> = {};
      for (const [k, v] of Object.entries(cdRef.current)) {
        if (v > 0) {
          nextCds[k] = Math.max(0, Number((v - dt).toFixed(2)));
          cdChanged = true;
        }
      }
      if (cdChanged) {
        cdRef.current = nextCds;
      }

      // Uzmanlık 2.0 active skill cooldowns, buff timers & gentle HP regen
      let spec2CdChanged = false;
      const nextSpec2Cds: Record<string, number> = {};
      for (const [k, v] of Object.entries(spec2CdRef.current)) {
        if (v > 0) {
          nextSpec2Cds[k] = Math.max(0, Number((v - dt).toFixed(2)));
          spec2CdChanged = true;
        }
      }
      if (spec2CdChanged) {
        spec2CdRef.current = nextSpec2Cds;
      }
      if (spec2BuffTimerRef.current > 0) {
        spec2BuffTimerRef.current = Math.max(0, spec2BuffTimerRef.current - dt);
        if (spec2BuffTimerRef.current === 0) {
          spec2BuffDmgPctRef.current = 0;
          spec2BuffAtkSpdPctRef.current = 0;
        }
      }
      if (spec2KillBuffTimerRef.current > 0) {
        spec2KillBuffTimerRef.current = Math.max(0, spec2KillBuffTimerRef.current - dt);
      }
      const sp2Regen = st.spec2Totals?.hpRegenPct ?? 0;
      if (sp2Regen > 0 && hpRef.current > 0 && hpRef.current < st.maxHp) {
        hpRef.current = Math.min(st.maxHp, hpRef.current + st.maxHp * (sp2Regen / 100) * dt);
      }

      // Throttle frequent HUD React state updates (~4.5fps instead of 10fps)
      // while keeping underlying combat math accurate at 100ms ticks.
      const nowHudTs = performance.now();
      if (nowHudTs - lastHudSyncRef.current >= 220) {
        lastHudSyncRef.current = nowHudTs;
        setHeroHp(hpRef.current);
        setHeroMp(mpRef.current);
        if (cdChanged) {
          setSkillCooldowns(nextCds);
        }
        if (spec2CdChanged) {
          setSpec2Cooldowns(nextSpec2Cds);
        }
      }

      if (furyTimerRef.current > 0) {
        furyTimerRef.current = Math.max(0, furyTimerRef.current - dt);
      }

      // V2: Live DPS elapsed timer + periodic UI snapshot sync
      dpsRef.current.elapsedSec += dt;
      dpsSyncTimerRef.current += dt;
      if (dpsSyncTimerRef.current >= 0.5) {
        dpsSyncTimerRef.current = 0;
        const d = dpsRef.current;
        setDpsSnapshot({
          ...d,
          bySource: { ...d.bySource },
          bySkill: { ...d.bySkill },
        });
      }
      dpsHistoryTimerRef.current += dt;
      if (dpsHistoryTimerRef.current >= 2) {
        const interval = dpsHistoryTimerRef.current;
        dpsHistoryTimerRef.current = 0;
        const curTot = dpsRef.current.totalDamage;
        const deltaDps = Math.max(0, Math.round((curTot - dpsLastTotalRef.current) / interval));
        dpsLastTotalRef.current = curTot;
        setDpsHistory((prev) => [...prev.slice(-29), deltaDps]);
      }

      // V2: World Boss 60-second countdown & automatic tier reward payout!
      if (specialModeRef.current === 'world_boss') {
        worldBossTimeRef.current = Math.max(0, worldBossTimeRef.current - dt);
        setWorldBossTimeLeft(worldBossTimeRef.current);
        setWorldBossDamage(worldBossDmgRef.current);
        if (worldBossTimeRef.current <= 0) {
          const total = Math.round(worldBossDmgRef.current);
          const tier = getWorldBossRewardTier(total);
          specialModeRef.current = null;
          setSpecialMode(null);
          if (tier) {
            const rewardChests = Array.from({ length: tier.chests }, () =>
              generateChest(Math.max(25, p.currentFloor))
            );
            setPlayer((prev) => ({
              ...prev,
              gold: prev.gold + tier.gold,
              astralEssence: (prev.astralEssence ?? 0) + tier.essence,
              chests: [...rewardChests, ...prev.chests],
              materials: {
                ...prev.materials,
                enchantPowder: prev.materials.enchantPowder + tier.powder,
                ancientFragment: prev.materials.ancientFragment + tier.frag,
              },
              worldBossBestDmg: Math.max(prev.worldBossBestDmg ?? 0, total),
              worldBossBestTier:
                total >= (prev.worldBossBestDmg ?? 0) ? tier.label : prev.worldBossBestTier ?? tier.label,
              worldBossHistory: [
                { dmg: total, tier: tier.label, at: Date.now() },
                ...(prev.worldBossHistory ?? []),
              ].slice(0, 5),
            }));
            sound.playLevelUp();
            pushLog(
              `🔥 Dünya Bossu Bitti! Toplam ${total.toLocaleString('tr-TR')} hasar → ${tier.label} Kademe (+${tier.chests} Sandık, +${tier.frag} Kadim Parça${tier.essence > 0 ? `, +${tier.essence} Kader Özü` : ''}, +${tier.gold.toLocaleString('tr-TR')} Altın)!`
            );
          } else {
            setPlayer((prev) => ({
              ...prev,
              worldBossBestDmg: Math.max(prev.worldBossBestDmg ?? 0, total),
              worldBossHistory: [
                { dmg: total, tier: 'Derecesiz', at: Date.now() },
                ...(prev.worldBossHistory ?? []),
              ].slice(0, 5),
            }));
            pushLog(`Dünya Bossu Bitti! Toplam ${total.toLocaleString('tr-TR')} hasar.`);
          }
          const nextNormal = applyDungeonTierToEnemy(
            createEnemyForFloor(
              p.currentFloor,
              p.prestige,
              p.party?.length ?? 0,
              p.difficulty ?? 'torment',
              p.charPrestige ?? 0,
              p.customDifficulty
            ),
            p.dungeonTier
          );
          enemyRef.current = nextNormal;
          setEnemy(nextNormal);
          return;
        }
      }

      // Tick healing potion cooldown
      if (potionCdRef.current > 0) {
        const nextPotCd = Math.max(0, Number((potionCdRef.current - dt).toFixed(2)));
        potionCdRef.current = nextPotCd;
        setPotionCooldown(nextPotCd);
      }

      // Auto-drink healing potion (respects V4 Offline Brain Boss threshold!)
      const ar = ensureAutoRules(p.autoPotion ? p.autoRules : undefined);
      const hpPct = (hpRef.current / Math.max(1, st.maxHp)) * 100;
      const bossPotThreshold =
        enemyRef.current?.isBoss && ar.autoPotionOnBossHpPct > 0
          ? ar.autoPotionOnBossHpPct
          : 35;
      if (
        (p.autoPotion ?? true) &&
        hpRef.current > 0 &&
        hpPct <= bossPotThreshold &&
        potionCdRef.current <= 0
      ) {
        triggerUsePotion(true);
      }

      const curEnemy = enemyRef.current;
      if (!curEnemy) return;

      // Enemy walks toward center-right engagement line
      if (curEnemy.x > 58) {
        const walkSpeed = resolveDifficultyMeta(p.difficulty, p.customDifficulty).walkSpeed;
        const moved = {
          ...curEnemy,
          x: Math.max(58, curEnemy.x - walkSpeed * dt),
          hitFlash: Math.max(0, curEnemy.hitFlash - dt),
        };
        enemyRef.current = moved;
        if (nowHudTs - lastEnemyWalkSyncRef.current >= 160 || moved.x <= 58) {
          lastEnemyWalkSyncRef.current = nowHudTs;
          setEnemy(moved);
        }
        return;
      }

      // Auto-cast unlocked active skills
      if (p.autoSkill) {
        const cls = HERO_CLASSES[p.heroClass];
        const readySkill = cls.skills.find(
          (sk) =>
            sk.type === 'active' &&
            (p.skillRanks[sk.id] || 0) > 0 &&
            (cdRef.current[sk.id] || 0) <= 0 &&
            mpRef.current >= (sk.manaCost || 0)
        );
        if (readySkill) {
          executeSkill(readySkill);
          return;
        }
        // Auto-cast equipped Uzmanlık 2.0 active skill
        const eqSpecActives = p.spec2?.equippedActiveIds ?? [];
        const readySpecId = eqSpecActives.find((aid) => (spec2CdRef.current[aid] ?? 0) <= 0);
        if (readySpecId) {
          handleSpec2CastActiveRef.current(readySpecId);
          return;
        }
      }

      // Hero Basic Auto-Attack (with Weekly Rift modifier support)
      const wkBasic = specialModeRef.current === 'weekly_rift' ? getCurrentWeeklyChallenge() : null;
      const spec2AtkSpdBoost = spec2BuffTimerRef.current > 0 ? 1 + spec2BuffAtkSpdPctRef.current / 100 : 1;
      const effectiveAtkSpeed =
        st.attackSpeed *
        (furyTimerRef.current > 0 ? 1.16 : 1) *
        spec2AtkSpdBoost *
        (wkBasic ? wkBasic.atkSpeedMult : 1);
      attackTimerRef.current += dt;
      const atkInterval = 1 / Math.max(0.3, effectiveAtkSpeed);

      let workingEnemy: EnemyEntity = {
        ...curEnemy,
        hitFlash: Math.max(0, curEnemy.hitFlash - dt),
        frozenTimer: Math.max(0, curEnemy.frozenTimer - dt),
      };

      // Treasure Goblin flee timer
      if (workingEnemy.variant === 'goblin' && workingEnemy.fleeTimer !== undefined) {
        workingEnemy.fleeTimer = Math.max(0, workingEnemy.fleeTimer - dt);
        if (workingEnemy.fleeTimer <= 0) {
          pushLog('Hazine Goblini altınlarını alıp kaçtı!');
          const nextMob = applyDungeonTierToEnemy(
            createEnemyForFloor(
              p.currentFloor,
              p.prestige,
              1 + (p.party?.length ?? 0),
              p.difficulty ?? 'torment',
              p.charPrestige ?? 0,
              p.customDifficulty
            ),
            p.dungeonTier
          );
          enemyRef.current = nextMob;
          setEnemy(nextMob);
          return;
        }
      }

      // Poison / Bleed DoT ticks
      if (workingEnemy.bleedStacks > 0) {
        const dotDmg = Math.max(1, Math.round(st.attackPower * 0.14 * workingEnemy.bleedStacks * dt));
        applyShieldToEnemy(workingEnemy, dotDmg);
      }

      if (attackTimerRef.current >= atkInterval) {
        attackTimerRef.current = 0;
        basicHitCountRef.current += 1;
        setHeroAttackAnim(performance.now());

        const armorBypass = st.activeAbilities.includes('armorPierce') ? 0.7 : 1;
        const mitigation = 100 / (100 + Math.max(0, workingEnemy.armor * armorBypass));
        const isCrit = Math.random() * 100 < st.critChance;
        const isDoubleStrike =
          st.activeAbilities.includes('doubleFifth') && basicHitCountRef.current % 5 === 0;
        const doubleLv = st.runeLevels?.doubleFifth ?? 1;
        const doubleMult = doubleLv >= 3 ? 2.6 : doubleLv === 2 ? 2.3 : 2;
        const bossMult = workingEnemy.isBoss ? 1 + (st.bossDamagePct ?? 0) / 100 : 1;
        const frostAsp = ALL_EQUIP_SLOTS.some((sl) => p.equipment[sl]?.imprintedAspect === 'frost_breaker');
        const frostMult =
          frostAsp && workingEnemy.frozenTimer > 0
            ? 1 + getAspectPowerValue('frost_breaker', p.unlockedAspects?.frost_breaker ?? 1) / 100
            : 1;
        const executeMult =
          p.subclass === 'shadowassassin' && workingEnemy.hp / Math.max(1, workingEnemy.maxHp) <= 0.35
            ? 1.45
            : 1;
        const baseHit =
          p.heroClass === 'mage' || p.heroClass === 'necromancer'
            ? st.skillPower * 0.78
            : st.attackPower;
        const ascBestiaryMult = getBestiaryEnemyDamageMult(p, workingEnemy.kind);
        const isFirstStrike = workingEnemy.hp >= workingEnemy.maxHp;
        const ascFirstStrikeMult = isFirstStrike ? getMountFirstStrikeMult(p) : 1;
        let dmg = Math.max(
          1,
          Math.round(
            baseHit *
              mitigation *
              bossMult *
              frostMult *
              executeMult *
              ascBestiaryMult *
              ascFirstStrikeMult *
              (wkBasic ? wkBasic.playerDmgMult : 1) *
              (isCrit ? (st.critDamage + (wkBasic ? wkBasic.critDmgBonus : 0)) / 100 : 1) *
              (isDoubleStrike ? doubleMult : 1)
          )
        );
        if (ascFirstStrikeMult > 1.01) {
          spawnCombatText('İLK HÜCUM!', workingEnemy.x, 60, st.ascensionTotals?.activeMountColor ?? '#38bdf8', true, 'sm');
        }
        const rxChance = st.ascensionTotals?.activeReactionProcChance ?? 0;
        if (rxChance > 0 && st.ascensionTotals?.activeReactionProcText && Math.random() < rxChance) {
          const rxDmg = Math.max(1, Math.round(dmg * (st.ascensionTotals.activeReactionProcMult ?? 0.5)));
          dmg += rxDmg;
          const rxCol = st.ascensionTotals.activeReactionColor ?? '#f97316';
          recordDpsDamage('hero_combo', rxDmg, st.ascensionTotals.activeReactionName ?? 'Reaksiyon', rxCol);
          spawnCombatText(`${st.ascensionTotals.activeReactionProcText} -${rxDmg}`, workingEnemy.x + 4, 34, rxCol, true, 'md');
        }
        if (
          st.ascensionTotals?.egoBurstActive &&
          Date.now() - egoQuoteAtRef.current > 9000 &&
          Math.random() < 0.08
        ) {
          egoQuoteAtRef.current = Date.now();
          spawnCombatText('RUH PATLAMASI!', 24, 32, st.ascensionTotals.egoColor, true, 'sm');
        }
        recordDpsDamage('hero_basic', dmg);

        sound.playHit(isCrit || isDoubleStrike);
        spawnVfx(
          p.heroClass === 'mage' || p.heroClass === 'necromancer'
            ? 'fireball'
            : p.heroClass === 'ninja' || p.heroClass === 'archer'
            ? 'shuriken'
            : p.heroClass === 'paladin'
            ? 'lightning'
            : 'slash',
          isDoubleStrike
            ? '#fbbf24'
            : p.heroClass === 'mage'
            ? '#f59e0b'
            : p.heroClass === 'necromancer'
            ? '#10b981'
            : p.heroClass === 'paladin'
            ? '#fde047'
            : p.heroClass === 'archer'
            ? '#4ade80'
            : p.heroClass === 'ninja'
            ? '#94a3b8'
            : '#e2e8f0'
        );
        spawnCombatText(
          isDoubleStrike
            ? `ÇİFT ${dmg}!`
            : isCrit
            ? `${dmg}!`
            : `-${dmg}`,
          workingEnemy.x,
          48,
          isDoubleStrike ? '#f59e0b' : isCrit ? '#fbbf24' : '#f8fafc',
          isCrit || isDoubleStrike,
          isCrit || isDoubleStrike ? 'xl' : 'md'
        );

        if (isCrit && st.activeAbilities.includes('furyBurst')) {
          furyTimerRef.current = 3.0 * getRuneLevelMult(st.runeLevels?.furyBurst ?? 1).dmgMult;
        }

        // Crit Lightning Rune ability (scales with Rune Evolution)
        if (isCrit && st.activeAbilities.includes('critLightning')) {
          const clMult = getRuneLevelMult(st.runeLevels?.critLightning ?? 1).dmgMult;
          const critZap = Math.max(1, Math.round(dmg * 0.4 * clMult));
          dmg += critZap;
          recordDpsDamage('hero_combo', critZap, 'Krit Şimşek', '#38bdf8');
          spawnVfx('lightning', '#38bdf8');
          spawnCombatText(`Krit Şimşek -${critZap}`, workingEnemy.x + 6, 32, '#38bdf8', true, 'md');
        }

        // Storm Call Aspect (Diablo 4 Güç Kodeksi)
        if (
          isCrit &&
          ALL_EQUIP_SLOTS.some((sl) => p.equipment[sl]?.imprintedAspect === 'storm_call')
        ) {
          const stormPct = getAspectPowerValue('storm_call', p.unlockedAspects?.storm_call ?? 1);
          const stormZap = Math.max(1, Math.round(st.attackPower * (stormPct / 100)));
          dmg += stormZap;
          recordDpsDamage('hero_combo', stormZap, 'Yıldırım Çağı', '#38bdf8');
          spawnVfx('lightning', '#38bdf8');
          spawnCombatText(`Yıldırım Çağı -${stormZap}`, workingEnemy.x - 4, 24, '#38bdf8', true, 'md');
        }

        // Chain Lightning Rune ability (scales with Rune Evolution)
        const chainMeta = getRuneLevelMult(st.runeLevels?.chainLightning ?? 1);
        if (
          st.activeAbilities.includes('chainLightning') &&
          Math.random() < 0.2 + chainMeta.procBonus
        ) {
          const zapDmg = Math.round(st.skillPower * 0.55 * chainMeta.dmgMult);
          dmg += zapDmg;
          spawnVfx('lightning', '#38bdf8');
          spawnCombatText(`Şimşek -${zapDmg}`, workingEnemy.x + 4, 38, '#38bdf8', false, 'md');
        }

        // Frost Nova Rune ability (scales with Rune Evolution)
        const frostMeta = getRuneLevelMult(st.runeLevels?.frostNova ?? 1);
        if (
          st.activeAbilities.includes('frostNova') &&
          Math.random() < 0.15 + frostMeta.procBonus
        ) {
          workingEnemy.frozenTimer = Math.max(workingEnemy.frozenTimer, 1.5 * frostMeta.dmgMult);
        }

        // Subclass procs: Storm Sage lightning & Poison Master venom stack
        if (p.subclass === 'stormsage' && Math.random() < 0.22) {
          const sageZap = Math.max(1, Math.round(st.skillPower * 0.5));
          dmg += sageZap;
          spawnVfx('lightning', '#38bdf8');
          spawnCombatText(`Fırtına -${sageZap}`, workingEnemy.x + 3, 30, '#38bdf8', false, 'sm');
        }
        if (p.subclass === 'poisonmaster') {
          workingEnemy.bleedStacks = Math.min(20, workingEnemy.bleedStacks + 1);
        }

        // Omega Active Trigger Runes (up to 2 equipped)
        const triggerRunes = p.omega?.activeTriggerRunes ?? [];
        if (triggerRunes.length > 0) {
          const eRatio = workingEnemy.hp / Math.max(1, workingEnemy.maxHp);
          const hRatio = hpRef.current / Math.max(1, st.maxHp);
          for (const tr of triggerRunes) {
            if (tr === 'chain_lightning' && Math.random() < 0.16) {
              const zd = Math.max(1, Math.round(st.attackPower * 0.9));
              dmg += zd;
              spawnVfx('lightning', '#38bdf8');
              spawnCombatText(`Ω Zincir -${zd}`, workingEnemy.x + 2, 28, '#38bdf8', true, 'md');
            } else if (tr === 'emergency_aegis' && hRatio < 0.4 && Math.random() < 0.28) {
              const sh = Math.round(st.maxHp * 0.18);
              heroShieldRef.current = Math.max(heroShieldRef.current, sh);
              setHeroShield(heroShieldRef.current);
              spawnVfx('lifesteal', '#60a5fa');
              spawnCombatText(`Ω Kalkan +${sh}`, 25, 38, '#60a5fa', false, 'sm');
            } else if (tr === 'boss_opener' && workingEnemy.isBoss && eRatio >= 0.8 && Math.random() < 0.25) {
              const bd = Math.max(1, Math.round(st.attackPower * 1.2));
              dmg += bd;
              spawnVfx('meteor', '#f59e0b');
              spawnCombatText(`Ω Açılış -${bd}`, workingEnemy.x, 22, '#f59e0b', true, 'lg');
            } else if (tr === 'crit_echo' && isCrit && Math.random() < 0.24) {
              const ed = Math.max(1, Math.round(dmg * 0.65));
              dmg += ed;
              spawnVfx('slash', '#f43f5e');
              spawnCombatText(`Ω Yankı -${ed}`, workingEnemy.x - 3, 34, '#f43f5e', true, 'md');
            } else if (tr === 'vampiric_surge' && Math.random() < 0.18) {
              const vh = Math.max(1, Math.round(dmg * 0.12));
              hpRef.current = Math.min(st.maxHp, hpRef.current + vh);
              setHeroHp(hpRef.current);
              spawnVfx('lifesteal', '#10b981');
              spawnCombatText(`Ω +${vh}`, 24, 46, '#10b981', false, 'sm');
            } else if (tr === 'execute_seal' && eRatio <= 0.3 && Math.random() < 0.35) {
              const xd = Math.max(1, Math.round(st.attackPower * 1.1));
              dmg += xd;
              spawnVfx('slash', '#e11d48');
              spawnCombatText(`Ω İnfaz -${xd}`, workingEnemy.x, 26, '#e11d48', true, 'lg');
            } else if (tr === 'frost_nova' && Math.random() < 0.14) {
              const fd = Math.max(1, Math.round(st.skillPower * 0.7));
              dmg += fd;
              workingEnemy.frozenTimer = Math.max(workingEnemy.frozenTimer, 1.5);
              spawnVfx('frost', '#7dd3fc');
              spawnCombatText(`Ω Buz -${fd}`, workingEnemy.x + 5, 36, '#7dd3fc', false, 'md');
            } else if (tr === 'meteor_proc' && Math.random() < 0.09) {
              const md = Math.max(1, Math.round(st.attackPower * 2.1));
              dmg += md;
              spawnVfx('meteor', '#fb923c');
              spawnCombatText(`Ω Meteor -${md}!`, workingEnemy.x, 18, '#fb923c', true, 'xl');
            }
          }
        }

        // Record highest crit hit in ref (persisted on kill to avoid full App re-renders per hit)
        if (isCrit && Number.isFinite(dmg) && dmg > maxCritHitRef.current) {
          maxCritHitRef.current = dmg;
        }

        // Lifesteal (capped per basic hit; HUD sync is throttled to 220ms)
        if (st.lifestealPct > 0) {
          const rawHeal = Math.round(
            dmg * (st.lifestealPct / 100) * (wkBasic ? wkBasic.lifestealMult : 1)
          );
          const maxPerHit = Math.max(2, Math.round(st.maxHp * 0.045));
          const heal = Math.min(maxPerHit, rawHeal);
          if (heal > 0) {
            hpRef.current = Math.min(st.maxHp, hpRef.current + heal);
          }
        }

        // V5: Element Reaction burst on hit/crit
        const rx = rollElementReaction(p, workingEnemy.frozenTimer > 0, workingEnemy.bleedStacks, isCrit);
        if (rx) {
          const rxDmg = Math.max(1, Math.round(dmg * rx.bonusDmgMult));
          dmg += rxDmg;
          if (rx.extraBleed) workingEnemy.bleedStacks += rx.extraBleed;
          if (rx.extraFreezeSec) workingEnemy.frozenTimer = Math.max(workingEnemy.frozenTimer, rx.extraFreezeSec);
          if (rx.shredStaggerPct && workingEnemy.isBoss && (workingEnemy.maxStagger ?? 0) > 0) {
            workingEnemy.stagger = Math.max(0, (workingEnemy.stagger ?? 0) - (workingEnemy.maxStagger ?? 0) * rx.shredStaggerPct);
          }
          if (rx.healPct) {
            const rh = Math.max(1, Math.round(st.maxHp * rx.healPct));
            hpRef.current = Math.min(st.maxHp, hpRef.current + rh);
            setHeroHp(hpRef.current);
          }
          spawnVfx('lightning', rx.color);
          spawnCombatText(`${rx.name} -${rxDmg}!`, workingEnemy.x - 2, 22, rx.color, true, 'lg');
          sound.playReaction();
        }

        // V5: Charge Class Ultimate bar (boosted by Uzmanlık 2.0)
        const sp2 = st.spec2Totals;
        if (isCrit) spec2CritBatchRef.current += 1;
        const ultGainMult = 1 + (sp2?.ultChargePct ?? 0) / 100;
        const nextUlt = Math.min(100, ultimateChargeRef.current + (isCrit ? 14 : 7) * ultGainMult);
        if (Math.floor(nextUlt) !== Math.floor(ultimateChargeRef.current)) {
          setUltimateCharge(Math.round(nextUlt));
        }
        ultimateChargeRef.current = nextUlt;
        if (nextUlt >= 100 && (p.autoUltimate ?? true) && workingEnemy.hp > 0) {
          handleCastUltimateRef.current();
        }

        // Active Combo Bar (manual click burst — flavored by active class stance)
        const curStance = getActiveStanceDef(p.heroClass, p.activeStance);
        const comboGain = (isCrit ? 12 : 6) * curStance.comboGainMult;
        const nextCombo = Math.min(100, comboChargeRef.current + comboGain);
        if (Math.floor(nextCombo) !== Math.floor(comboChargeRef.current)) {
          setComboCharge(Math.round(nextCombo));
        }
        comboChargeRef.current = nextCombo;

        // Uzmanlık 2.0 cached combat procs (O(1), zero tree scan)
        if (sp2 && sp2.investedRanks > 0) {
          let sp2MultPct = 0;
          if (spec2BuffTimerRef.current > 0) sp2MultPct += spec2BuffDmgPctRef.current;
          if (spec2KillBuffTimerRef.current > 0 && sp2.onKillAtkPct > 0) sp2MultPct += sp2.onKillAtkPct;
          if (sp2.lowHpDmgPct > 0 && hpRef.current / Math.max(1, st.maxHp) < 0.45) {
            sp2MultPct += sp2.lowHpDmgPct;
          }
          if (sp2.armorPenPct > 0 && workingEnemy.armor > 0) {
            sp2MultPct += Math.min(40, sp2.armorPenPct * 0.45);
          }
          if (sp2.executeDmgPct > 0 && workingEnemy.hp / Math.max(1, workingEnemy.maxHp) < 0.35) {
            sp2MultPct += sp2.executeDmgPct;
          }
          if (sp2MultPct > 0) {
            dmg = Math.round(dmg * (1 + Math.min(2.8, sp2MultPct / 100)));
          }
          if (isCrit && sp2.critEchoPct > 0 && Math.random() < 0.35) {
            const echoDmg = Math.max(1, Math.round(dmg * (sp2.critEchoPct / 100)));
            dmg += echoDmg;
            spawnCombatText(`Yankı -${echoDmg}`, workingEnemy.x - 4, 30, '#c084fc', false, 'sm');
          }
          if (sp2.multiHitPct > 0 && Math.random() * 100 < sp2.multiHitPct) {
            const mhDmg = Math.max(1, Math.round(dmg * 0.55));
            dmg += mhDmg;
            spawnCombatText(`Çoklu -${mhDmg}`, workingEnemy.x + 6, 36, '#fbbf24', false, 'sm');
          }
        }

        // V6: Overcap Multi-Hit (from excess attack speed > 4.0)
        if ((st.overcapMultiHitPct ?? 0) > 0 && Math.random() * 100 < (st.overcapMultiHitPct ?? 0)) {
          const extraDmg = Math.max(1, Math.round(dmg * 0.65));
          dmg += extraDmg;
          spawnCombatText(`Çift Vuruş -${extraDmg}`, workingEnemy.x + 5, 28, '#facc15', false, 'sm');
        }

        // Aktif Oyun Paketi: Boss Build-Kırıcı Mekanikleri
        if (workingEnemy.isBoss && workingEnemy.bossMechanic) {
          const mechNow = Date.now();
          const mechDisabled = (workingEnemy.mechanicDisabledUntil ?? 0) > mechNow;
          if (!mechDisabled) {
            if (workingEnemy.bossMechanic === 'iron_carapace') {
              const curProg = workingEnemy.mechanicProgress ?? 0;
              if (curProg < BOSS_MECHANIC_META.iron_carapace.maxCharges) {
                dmg = Math.max(1, Math.round(dmg * 0.55));
                if (isCrit) {
                  const np = curProg + 1;
                  workingEnemy.mechanicProgress = np;
                  if (np >= BOSS_MECHANIC_META.iron_carapace.maxCharges) {
                    workingEnemy.mechanicDisabledUntil = mechNow + 8000;
                    workingEnemy.mechanicProgress = 0;
                    const shatterDmg = Math.round(workingEnemy.maxHp * 0.08);
                    dmg += shatterDmg;
                    spawnCombatText('KABUK KIRILDI!', workingEnemy.x, 22, '#38bdf8', true, 'xl');
                    pushLog(`💥 ${workingEnemy.name} Zırh Kabuğu parçalandı! (8sn açık + dev hasar)`);
                  } else {
                    workingEnemy.mechanicProgress = np;
                    spawnCombatText(`Kabuk ${np}/${BOSS_MECHANIC_META.iron_carapace.maxCharges}`, workingEnemy.x, 24, '#94a3b8', false, 'sm');
                  }
                }
              }
            } else if (workingEnemy.bossMechanic === 'element_ward') {
              const theme = getZoneThemeForFloor(workingEnemy.floor);
              const bound = p.ascension?.activeElements;
              const classEl = getClassElement(p.heroClass);
              const matches =
                classEl === theme.weakness ||
                (bound && bound.includes(theme.weakness as never));
              dmg = Math.max(1, Math.round(dmg * (matches ? 1.8 : 0.65)));
            } else if (workingEnemy.bossMechanic === 'spell_reflect') {
              const refDmg = Math.max(1, Math.round(st.maxHp * 0.01));
              hpRef.current = Math.max(1, hpRef.current - refDmg);
              setHeroHp(hpRef.current);
              spawnCombatText(`Yansıtma -${refDmg}`, 25, 32, '#c084fc', false, 'sm');
            }
          }
        }

        applyShieldToEnemy(workingEnemy, dmg);
        workingEnemy.hitFlash = 0.1;
      }

      // Party Companions Autonomous Combat Tick
      const activeParty = p.party ?? [];
      if (activeParty.length > 0 && workingEnemy.hp > 0) {
        let partyHpDirty = false;
        const nextPartyHp = { ...partyHpRef.current };
        let animUpdates: Record<string, number> | null = null;
        const nowTs = performance.now();

        for (const m of activeParty) {
          const mSt = partyStatsRef.current[m.id];
          if (!mSt) continue;
          const curHp = nextPartyHp[m.id] ?? mSt.maxHp;
          if (curHp <= 0) continue;

          // Gentle HP/MP regen
          const regenHp = Math.min(mSt.maxHp, curHp + mSt.maxHp * 0.005 * dt);
          if (regenHp !== curHp) {
            nextPartyHp[m.id] = regenHp;
            partyHpDirty = true;
          }
          const curMp = partyMpRef.current[m.id] ?? mSt.maxMp;
          partyMpRef.current[m.id] = Math.min(mSt.maxMp, curMp + mSt.maxMp * 0.05 * dt);

          // Tick companion skill cooldowns
          const mCds = partySkillCdRef.current[m.id] ?? {};
          for (const [skId, cdVal] of Object.entries(mCds)) {
            if (cdVal > 0) mCds[skId] = Math.max(0, cdVal - dt);
          }
          partySkillCdRef.current[m.id] = mCds;

          const mAtkTimer = (partyAtkTimerRef.current[m.id] ?? 0) + dt;
          const mAtkInterval = 1 / Math.max(0.35, mSt.attackSpeed);

          // Try casting an unlocked active skill first
          const mCls = HERO_CLASSES[m.heroClass];
          const readySk = mCls.skills.find(
            (sk) =>
              sk.type === 'active' &&
              (m.skillRanks[sk.id] || 0) > 0 &&
              (mCds[sk.id] || 0) <= 0 &&
              (partyMpRef.current[m.id] ?? 0) >= (sk.manaCost || 0)
          );

          if (readySk) {
            const rank = m.skillRanks[readySk.id] || 1;
            const mastery = Math.min(3, Math.max(0, (m.skillMastery ?? {})[readySk.id] || 0)) as
              | 0
              | 1
              | 2
              | 3;
            const mMeta = SKILL_MASTERY_META[mastery];
            partyMpRef.current[m.id] = Math.max(
              0,
              (partyMpRef.current[m.id] ?? 0) - (readySk.manaCost || 0)
            );
            mCds[readySk.id] = (readySk.cooldownSec || 5) * (1 - mMeta.cdReduction);

            const mit = 100 / (100 + Math.max(0, workingEnemy.armor));
            const isCrit = Math.random() * 100 < mSt.critChance;
            const basePow =
              m.heroClass === 'mage' || m.heroClass === 'necromancer'
                ? mSt.skillPower
                : mSt.attackPower;
            const mult = (1.85 + rank * 0.22) * (1 + mMeta.activeMultBonus);
            const skDmg = Math.max(
              1,
              Math.round(basePow * mult * mit * (isCrit ? mSt.critDamage / 100 : 1))
            );
            applyShieldToEnemy(workingEnemy, skDmg);
            workingEnemy.hitFlash = 0.08;
            if (!animUpdates) animUpdates = {};
            animUpdates[m.id] = nowTs;
            if (Math.random() < 0.65) {
              spawnCombatText(
                `-${skDmg}`,
                workingEnemy.x + (Math.random() * 8 - 4),
                56,
                readySk.color,
                false,
                'sm'
              );
            }
          } else if (mAtkTimer >= mAtkInterval) {
            partyAtkTimerRef.current[m.id] = 0;
            const mit = 100 / (100 + Math.max(0, workingEnemy.armor));
            const isCrit = Math.random() * 100 < mSt.critChance;
            const baseHit =
              m.heroClass === 'mage' || m.heroClass === 'necromancer'
                ? mSt.skillPower * 0.72
                : mSt.attackPower;
            const mDmg = Math.max(
              1,
              Math.round(baseHit * mit * (isCrit ? mSt.critDamage / 100 : 1))
            );
            applyShieldToEnemy(workingEnemy, mDmg);
            recordDpsDamage('party', mDmg, `${m.name}`, '#10b981');
            workingEnemy.hitFlash = 0.06;
            if (!animUpdates) animUpdates = {};
            animUpdates[m.id] = nowTs;

            if (mSt.lifestealPct > 0) {
              const heal = Math.min(
                Math.round(mSt.maxHp * 0.04),
                Math.round(mDmg * (mSt.lifestealPct / 100))
              );
              if (heal > 0) {
                nextPartyHp[m.id] = Math.min(mSt.maxHp, (nextPartyHp[m.id] ?? mSt.maxHp) + heal);
                partyHpDirty = true;
              }
            }
          } else {
            partyAtkTimerRef.current[m.id] = mAtkTimer;
          }
        }

        if (partyHpDirty) {
          partyHpRef.current = nextPartyHp;
          if (nowTs - lastPartyHudSyncRef.current >= 220) {
            lastPartyHudSyncRef.current = nowTs;
            setPartyHpMap(nextPartyHp);
          }
        }
        if (animUpdates) {
          setPartyAttackAnims((prev) => ({ ...prev, ...animUpdates! }));
        }
      }

      // Autonomous Active Pet Attack (every 4s, scaled by evolution & collar)
      if (p.activePetId && (p.pets?.[p.activePetId] ?? 0) > 0 && workingEnemy.hp > 0) {
        petAttackTimerRef.current += dt;
        if (petAttackTimerRef.current >= 4.0) {
          petAttackTimerRef.current = 0;
          const petLv = p.pets?.[p.activePetId] ?? 1;
          const evoStage = getPetEvolutionStage(petLv);
          const collarMult = getPetCollarMult(p.petGearLevels?.[p.activePetId] ?? 0);
          const petAtk = PET_ATTACK_LABELS[p.activePetId];
          const heroBase = Math.max(st.attackPower, st.skillPower);
          const legPet = ensureLegendaryState(p);
          const evoMult = (1 + evoStage * 0.45 + petLv * 0.025) * PET_EVO_DEFS[legPet.petEvoTier].bonusMult;
          const roleDmgMult = legPet.petRole === 'dps' ? 1.35 : 0.9;
          const mit = 100 / (100 + Math.max(0, workingEnemy.armor));
          const pDmg = Math.max(1, Math.round(heroBase * petAtk.mult * evoMult * collarMult * roleDmgMult * mit));
          applyShieldToEnemy(workingEnemy, pDmg);
          recordDpsDamage('pet', pDmg, petAtk.label, petAtk.color);
          workingEnemy.hitFlash = 0.08;
          spawnCombatText(`${petAtk.label} -${formatBigNum(pDmg)}`, workingEnemy.x - 4, 34, petAtk.color, false, 'sm');
          if (legPet.petRole === 'healer') {
            const healAmt = Math.max(1, Math.round(st.maxHp * (0.04 + legPet.petEvoTier * 0.025)));
            hpRef.current = Math.min(st.maxHp, hpRef.current + healAmt);
            setHeroHp(hpRef.current);
            spawnCombatText(`Pet Şifa +${formatBigNum(healAmt)}`, 22, 42, '#34d399', false, 'sm');
          } else if (legPet.petRole === 'tank') {
            const shieldAmt = Math.max(1, Math.round(st.maxHp * (0.06 + legPet.petEvoTier * 0.04)));
            heroShieldRef.current = Math.max(heroShieldRef.current, shieldAmt);
            setHeroShield(heroShieldRef.current);
          }
        }
      }

      // Passive Bond Ultimate charge while party fights
      if (activeParty.length > 0 && bondChargeRef.current < 100) {
        const nextCharge = Math.min(100, bondChargeRef.current + 1.8 * dt);
        if (Math.floor(nextCharge) !== Math.floor(bondChargeRef.current)) {
          setBondCharge(Math.floor(nextCharge));
        }
        bondChargeRef.current = nextCharge;
      }

      if (workingEnemy.hp <= 0) {
        handleEnemyDefeated(workingEnemy);
        return;
      }

      // K150/K200/K300/K500/K1000 Milestone Boss Multi-Phase Transitions
      if (workingEnemy.k150Phase !== undefined && workingEnemy.hp > 0) {
        const hpRatio = workingEnemy.hp / Math.max(1, workingEnemy.maxHp);
        const mTier = workingEnemy.milestoneTier ?? 150;
        const mMeta = getMilestoneBossMeta(mTier);
        if (workingEnemy.k150Phase === 1 && hpRatio <= 0.72) {
          workingEnemy.k150Phase = 2;
          workingEnemy.k150SpecialName = mMeta?.specials[1] ?? 'Kozmik Şok';
          workingEnemy.k150SpecialTimer = mTier >= 500 ? 4.8 : 5.4;
          workingEnemy.attack = Math.round(workingEnemy.attack * (mTier >= 500 ? 1.24 : 1.18));
          workingEnemy.maxAttackCooldown = Math.max(0.4, workingEnemy.maxAttackCooldown * (mTier >= 500 ? 0.84 : 0.88));
          if (mTier === 300) workingEnemy.armor = Math.round(workingEnemy.armor * 1.2);
          const eclipseShield = Math.round(workingEnemy.maxHp * (mTier >= 1000 ? 0.24 : mTier >= 200 ? 0.2 : 0.18));
          workingEnemy.maxShield = (workingEnemy.maxShield ?? 0) + eclipseShield;
          workingEnemy.shield = (workingEnemy.shield ?? 0) + eclipseShield;
          sound.playPhaseShift();
          spawnVfx('bossHit', mMeta?.themeColor ?? '#d946ef');
          spawnCombatText(`FAZ 2: ${workingEnemy.k150SpecialName.toUpperCase()}!`, workingEnemy.x, 22, mMeta?.themeColor ?? '#e879f9', true, 'xl');
          pushLog(`🌑 ${workingEnemy.name} FAZ 2 evresine geçti! (${mMeta?.mechanicLabel ?? 'Özel Faz'})`);
        } else if (workingEnemy.k150Phase === 2 && hpRatio <= 0.38) {
          workingEnemy.k150Phase = 3;
          workingEnemy.k150SpecialName = mMeta?.specials[2] ?? 'Ebedi Kıyamet';
          workingEnemy.k150SpecialTimer = mTier >= 500 ? 4.0 : 4.5;
          workingEnemy.attack = Math.round(workingEnemy.attack * 1.25);
          workingEnemy.maxAttackCooldown = Math.max(0.38, workingEnemy.maxAttackCooldown * 0.82);
          if (mTier === 300) workingEnemy.armor = Math.round(workingEnemy.armor * 1.25);
          const apocShield = Math.round(workingEnemy.maxHp * (mTier >= 1000 ? 0.28 : 0.22));
          workingEnemy.maxShield = (workingEnemy.maxShield ?? 0) + apocShield;
          workingEnemy.shield = (workingEnemy.shield ?? 0) + apocShield;
          sound.playPhaseShift();
          spawnVfx('bossHit', mMeta?.themeColor ?? '#f43f5e');
          spawnCombatText(`FAZ 3: ${workingEnemy.k150SpecialName.toUpperCase()}!`, workingEnemy.x, 20, mMeta?.themeColor ?? '#fb7185', true, 'xl');
          pushLog(`🔥 ${workingEnemy.name} FAZ 3 açıldı! (+Kalkan, ${workingEnemy.k150SpecialName} aktif)`);
        } else if (mTier >= 1000 && workingEnemy.k150Phase === 3 && hpRatio <= 0.15) {
          workingEnemy.k150Phase = 4;
          workingEnemy.k150SpecialName = mMeta?.specials[3] ?? 'Mutlak Kıyamet';
          workingEnemy.k150SpecialTimer = 3.6;
          workingEnemy.attack = Math.round(workingEnemy.attack * 1.35);
          workingEnemy.maxAttackCooldown = Math.max(0.32, workingEnemy.maxAttackCooldown * 0.8);
          const finalShield = Math.round(workingEnemy.maxHp * 0.3);
          workingEnemy.maxShield = (workingEnemy.maxShield ?? 0) + finalShield;
          workingEnemy.shield = (workingEnemy.shield ?? 0) + finalShield;
          sound.playPhaseShift();
          spawnVfx('bossHit', '#fde047');
          spawnCombatText('FAZ 4: EVREN YARILMASI!', workingEnemy.x, 18, '#fde047', true, 'xl');
          pushLog(`👑 ${workingEnemy.name} FAZ 4 (Evren Yarılması) açıldı! (+%30 Prizmatik Kalkan, Mutlak Kıyamet aktif)`);
        }
      }

      // Boss Phase 2 (Awakened) at <= 50% HP
      if (
        workingEnemy.isBoss &&
        !workingEnemy.bossPhase2 &&
        workingEnemy.hp > 0 &&
        workingEnemy.hp <= workingEnemy.maxHp * 0.5 &&
        specialModeRef.current !== 'world_boss'
      ) {
        workingEnemy.bossPhase2 = true;
        workingEnemy.attack = Math.round(workingEnemy.attack * 1.2);
        workingEnemy.maxAttackCooldown = Math.max(0.45, workingEnemy.maxAttackCooldown * 0.85);
        const phase2Shield = Math.round(workingEnemy.maxHp * 0.12);
        workingEnemy.maxShield = Math.max(workingEnemy.maxShield ?? 0, phase2Shield);
        workingEnemy.shield = Math.max(workingEnemy.shield ?? 0, phase2Shield);
        spawnVfx('bossHit', '#a855f7');
        spawnCombatText('FAZ 2: UYANMIŞ!', workingEnemy.x, 26, '#f43f5e', true, 'xl');
        pushLog(`⚠️ ${workingEnemy.name} FAZ 2: Uyanmış hale geçti!`);
      }

      // Boss Enrage Mode at <= 35% HP
      if (
        workingEnemy.isBoss &&
        !workingEnemy.bossEnraged &&
        workingEnemy.hp / Math.max(1, workingEnemy.maxHp) <= 0.35
      ) {
        workingEnemy.bossEnraged = true;
        workingEnemy.attack = Math.round(workingEnemy.attack * 1.35);
        const enrageShield = Math.round(workingEnemy.maxHp * 0.15);
        workingEnemy.maxShield = (workingEnemy.maxShield ?? 0) + enrageShield;
        workingEnemy.shield = (workingEnemy.shield ?? 0) + enrageShield;
        sound.playEnrage();
        spawnVfx('bossHit', '#ef4444');
        spawnCombatText('ÖFKE MODU!', workingEnemy.x, 26, '#f87171', true, 'xl');
        pushLog(`${workingEnemy.name} Öfke Modu'na girdi! (+%35 Saldırı ve Kalkan)`);
      }

      // Aktif Oyun Paketi: Kan Coşkusu yenileme & Lanetli Boss güçlendirmesi
      if (workingEnemy.isBoss) {
        if (
          !workingEnemy.cursedBoss &&
          p.activeGateBuff?.kind === 'cursed_loot' &&
          isGateBuffActive(p.activeGateBuff)
        ) {
          workingEnemy.cursedBoss = true;
          workingEnemy.maxHp = Math.round(workingEnemy.maxHp * 1.6);
          workingEnemy.hp = Math.round(workingEnemy.hp * 1.6);
          workingEnemy.attack = Math.round(workingEnemy.attack * 1.35);
          pushLog(`🔥 Lanetli Ganimet Odası devrede: ${workingEnemy.name} güçlendi (+%60 Can, +%35 Hasar)!`);
        }
        if (
          workingEnemy.bossMechanic === 'blood_frenzy' &&
          (workingEnemy.mechanicDisabledUntil ?? 0) <= Date.now() &&
          workingEnemy.hp > 0 &&
          workingEnemy.hp < workingEnemy.maxHp
        ) {
          const regen = Math.round(workingEnemy.maxHp * 0.025 * dt);
          if (regen > 0) {
            workingEnemy.hp = Math.min(workingEnemy.maxHp, workingEnemy.hp + regen);
          }
        }
      }

      // Enemy Attack Tick (with Boss Heavy Attack Telegraph & Cursed Frenzy speed!)
      const curseSpeed = computeCurseMods(p.activeCurses).enemySpeedMult;
      const enemyRate = (workingEnemy.frozenTimer > 0 ? dt * 0.45 : dt) * curseSpeed;

      // K150/K200/K300/K500/K1000 Milestone Boss Periodic Special Attack
      if (
        workingEnemy.k150Phase !== undefined &&
        workingEnemy.hp > 0 &&
        (workingEnemy.staggeredUntil ?? 0) <= Date.now()
      ) {
        workingEnemy.k150SpecialTimer = (workingEnemy.k150SpecialTimer ?? 6.2) - enemyRate;
        if (workingEnemy.k150SpecialTimer <= 1.65 && workingEnemy.k150SpecialTimer > 0) {
          const warnKey = `${workingEnemy.id}_${workingEnemy.k150Phase}`;
          if (telegraphWarnedRef.current !== warnKey) {
            telegraphWarnedRef.current = warnKey;
            sound.playBossTelegraph();
          }
        }
        if (workingEnemy.k150SpecialTimer <= 0) {
          telegraphWarnedRef.current = '';
          const ph = workingEnemy.k150Phase;
          const mTier = workingEnemy.milestoneTier ?? 150;
          const mMeta = getMilestoneBossMeta(mTier);
          workingEnemy.k150SpecialTimer = ph === 4 ? 3.8 : ph === 3 ? 4.6 : ph === 2 ? 5.4 : 6.2;
          const spLabel = `${(mMeta?.specials[Math.min(3, ph - 1)] ?? 'TAHT DARBESİ').toUpperCase()}!`;
          const spColor = mMeta?.themeColor ?? (ph >= 3 ? '#fb7185' : ph === 2 ? '#e879f9' : '#fbbf24');
          const spMult = ph === 4 ? 1.85 : ph === 3 ? 1.6 : ph === 2 ? 1.45 : 1.35;
          spawnVfx('bossHit', spColor);
          spawnCombatText(spLabel, 26, 28, spColor, true, 'lg');

          const heroMit = 160 / (160 + Math.max(0, st.armor));
          const overcapDrMult = Math.max(0.25, 1 - (st.overcapDmgRedPct ?? 0) / 100);
          let spIncoming = Math.max(1, Math.round(workingEnemy.attack * spMult * heroMit * overcapDrMult));

          // K500+: Time Collapse drains 10% hero shield directly before normal mitigation
          if (mTier >= 500 && heroShieldRef.current > 0) {
            const drained = Math.round(heroShieldRef.current * 0.1);
            heroShieldRef.current = Math.max(0, heroShieldRef.current - drained);
            setHeroShield(heroShieldRef.current);
          }

          if (heroShieldRef.current > 0) {
            const absorbed = Math.min(heroShieldRef.current, spIncoming);
            heroShieldRef.current -= absorbed;
            setHeroShield(heroShieldRef.current);
            spIncoming -= absorbed;
          }
          if (spIncoming > 0) {
            hpRef.current = Math.max(1, hpRef.current - spIncoming);
            setHeroHp(hpRef.current);
            spawnCombatText(`-${formatBigNum(spIncoming)}`, 22, 42, spColor, false, 'md');
          }

          // K200+: Astral Mana Drain pressure
          if (mTier >= 200 && mpRef.current > 0) {
            mpRef.current = Math.max(0, Math.round(mpRef.current * 0.88));
          }

          // K300+ (always) or any boss Phase 2+: Chain strike hits alive party
          if (mTier >= 300 || ph >= 2) {
            const aliveParty = (p.party ?? []).filter(
              (m) => (partyHpRef.current[m.id] ?? (partyStatsRef.current[m.id]?.maxHp ?? 0)) > 0
            );
            if (aliveParty.length > 0) {
              const updatedParty = { ...partyHpRef.current };
              const partyMult = ph === 4 ? 1.25 : ph === 3 ? 1.1 : mTier >= 300 ? 0.8 : 0.9;
              for (const m of aliveParty) {
                const mSt = partyStatsRef.current[m.id];
                if (!mSt) continue;
                const mMit = 160 / (160 + Math.max(0, mSt.armor));
                const mDmg = Math.max(1, Math.round(workingEnemy.attack * partyMult * mMit));
                updatedParty[m.id] = Math.max(0, (updatedParty[m.id] ?? mSt.maxHp) - mDmg);
              }
              partyHpRef.current = updatedParty;
              setPartyHpMap(updatedParty);
            }
          }

          // K200+: Regenerate small Astral shield; Phase 3/4: HP siphon
          if (mTier >= 200 && ph >= 2) {
            const regenSh = Math.round(workingEnemy.maxHp * 0.02);
            workingEnemy.shield = Math.min(workingEnemy.maxShield ?? regenSh * 2, (workingEnemy.shield ?? 0) + regenSh);
          }
          if (ph >= 3) {
            const siphon = Math.round(workingEnemy.maxHp * (ph === 4 ? 0.045 : 0.03));
            workingEnemy.hp = Math.min(workingEnemy.maxHp, workingEnemy.hp + siphon);
          }
        }
      }

      workingEnemy.attackCooldown -= enemyRate;
      if (workingEnemy.attackCooldown <= 0) {
        workingEnemy.attackCooldown = workingEnemy.maxAttackCooldown;
        const wasCharging = Boolean(workingEnemy.isBoss && workingEnemy.chargingSpecial);
        const nextCount = (workingEnemy.attackCount ?? 0) + 1;

        if (workingEnemy.isBoss) {
          workingEnemy.attackCount = nextCount;
          // Warn the player during the entire cooldown before every 3rd attack
          workingEnemy.chargingSpecial = (nextCount + 1) % 3 === 0;
        }

        // Weighted aggro selection based on Formation (front=2.2x, back=0.65x)
        const aliveCompanions = (p.party ?? []).filter(
          (m) => (partyHpRef.current[m.id] ?? (partyStatsRef.current[m.id]?.maxHp ?? 0)) > 0
        );
        let targetCompanion: (typeof aliveCompanions)[number] | null = null;
        if (aliveCompanions.length > 0 && Math.random() < 0.34) {
          const weights = aliveCompanions.map((m) => FORMATION_META[m.formation ?? 'front'].aggroWeight);
          const totalW = weights.reduce((a, b) => a + b, 0);
          let roll = Math.random() * totalW;
          for (let i = 0; i < aliveCompanions.length; i++) {
            roll -= weights[i];
            if (roll <= 0) {
              targetCompanion = aliveCompanions[i];
              break;
            }
          }
          if (!targetCompanion) targetCompanion = aliveCompanions[0];
        }

        if (targetCompanion) {
          const mSt = partyStatsRef.current[targetCompanion.id];
          if (mSt && Math.random() * 100 >= mSt.dodgePct) {
            const mit = 160 / (160 + Math.max(0, mSt.armor));
            const mult = wasCharging ? 1.5 : 1;
            const inc = Math.max(1, Math.round(workingEnemy.attack * mult * mit));
            const cur = partyHpRef.current[targetCompanion.id] ?? mSt.maxHp;
            const nextHp = Math.max(0, cur - inc);
            const updatedMap = { ...partyHpRef.current, [targetCompanion.id]: nextHp };
            partyHpRef.current = updatedMap;
            setPartyHpMap(updatedMap);
            if (workingEnemy.eliteAffix === 'vampire') {
              workingEnemy.hp = Math.min(workingEnemy.maxHp, workingEnemy.hp + Math.round(inc * 0.5));
            }
            if (nextHp <= 0) {
              pushLog(`${targetCompanion.name} bayıldı! Sonraki dalgada yeniden ayağa kalkacak.`);
            }
          }
        } else {
          const dodged = Math.random() * 100 < st.dodgePct;
          if (dodged) {
            spawnCombatText(wasCharging ? 'AĞIR KAÇINMA!' : 'KAÇINMA!', 25, 42, '#38bdf8');
          } else {
            const heroMit = 160 / (160 + Math.max(0, st.armor));
            const overcapDrMult = Math.max(0.25, 1 - (st.overcapDmgRedPct ?? 0) / 100);
            const sp2LowDef =
              (st.spec2Totals?.lowHpDefPct ?? 0) > 0 && hpRef.current / Math.max(1, st.maxHp) < 0.45
                ? Math.max(0.45, 1 - (st.spec2Totals?.lowHpDefPct ?? 0) / 100)
                : 1;
            const mult = wasCharging ? 1.65 : 1;
            let incoming = Math.max(1, Math.round(workingEnemy.attack * mult * heroMit * overcapDrMult * sp2LowDef));

            if (workingEnemy.eliteAffix === 'vampire') {
              workingEnemy.hp = Math.min(
                workingEnemy.maxHp,
                workingEnemy.hp + Math.round(incoming * 0.5)
              );
            }

            const rawBeforeShield = incoming;

            // Absorb with Hero Shield first
            if (heroShieldRef.current > 0) {
              const absorbed = Math.min(heroShieldRef.current, incoming);
              heroShieldRef.current -= absorbed;
              setHeroShield(heroShieldRef.current);
              incoming -= absorbed;
            }

            if (incoming > 0) {
              hpRef.current -= incoming;
              setHeroHp(hpRef.current);
              if (
                p.autoTierPush &&
                !specialModeRef.current &&
                (p.dungeonTier ?? 0) > 0 &&
                hpRef.current > 0 &&
                hpRef.current / Math.max(1, st.maxHp) < 0.25 &&
                Date.now() - autoPushDownCdRef.current > 3500
              ) {
                autoPushDownCdRef.current = Date.now();
                fastKillStreakRef.current = 0;
                changeDungeonTierRef.current((p.dungeonTier ?? 0) - 1);
              }
            }

            // Iron Warden subclass reflect (25% of incoming damage back to enemy)
            if (p.subclass === 'ironwarden' && rawBeforeShield > 0 && workingEnemy.hp > 0) {
              const reflectDmg = Math.max(1, Math.round(rawBeforeShield * 0.25));
              applyShieldToEnemy(workingEnemy, reflectDmg);
              spawnCombatText(`Yansıma -${reflectDmg}`, workingEnemy.x, 58, '#60a5fa', false, 'sm');
            }
            // Uzmanlık 2.0 counter attack reflect
            const sp2CounterPct = st.spec2Totals?.counterPct ?? 0;
            if (sp2CounterPct > 0 && rawBeforeShield > 0 && workingEnemy.hp > 0) {
              const cDmg = Math.max(1, Math.round(rawBeforeShield * (sp2CounterPct / 100)));
              applyShieldToEnemy(workingEnemy, cDmg);
              spawnCombatText(`Karşı -${cDmg}`, workingEnemy.x + 4, 52, '#fb923c', false, 'sm');
            }

            // Shield Guard Rune / Immortal Aegis Aspect passive
            const hasImmortalAegis = ALL_EQUIP_SLOTS.some(
              (sl) => p.equipment[sl]?.imprintedAspect === 'immortal_aegis'
            );
            if (
              (st.activeAbilities.includes('shieldGuard') || hasImmortalAegis) &&
              hpRef.current > 0 &&
              hpRef.current / Math.max(1, st.maxHp) <= (hasImmortalAegis ? 0.4 : 0.3) &&
              shieldCdRef.current <= 0
            ) {
              const sgLv = st.runeLevels?.shieldGuard ?? 1;
              const sgMult = getRuneLevelMult(sgLv).dmgMult;
              const aegisPct = hasImmortalAegis
                ? getAspectPowerValue('immortal_aegis', p.unlockedAspects?.immortal_aegis ?? 1) / 100
                : 0;
              const gainedShield = Math.round(st.maxHp * (0.22 * sgMult + aegisPct));
              heroShieldRef.current += gainedShield;
              setHeroShield(heroShieldRef.current);
              shieldCdRef.current = Math.max(8, 15 - (sgLv - 1) * 2);
              spawnCombatText(`KALKAN +${gainedShield}`, 25, 32, '#38bdf8', true, 'md');
              sound.playSkill();
            }

            if (wasCharging) {
              spawnVfx('bossHit', '#dc2626');
              spawnCombatText(`AĞIR DARBE -${incoming}!`, 25, 44, '#f87171', true, 'xl');
            } else if (incoming > 0) {
              spawnCombatText(`-${incoming}`, 25, 48, '#ef4444', false, 'md');
            } else {
              spawnCombatText('BLOKLANDI!', 25, 46, '#38bdf8', false, 'sm');
            }

            const lowHpPct = p.autoRules?.retreatLowHpPct ?? 0;
            const hitLowHpRetreat =
              !specialModeRef.current &&
              lowHpPct > 0 &&
              p.currentFloor > 1 &&
              hpRef.current > 0 &&
              (hpRef.current / Math.max(1, st.maxHp)) * 100 < lowHpPct;

            if (hitLowHpRetreat) {
              const safeFloor = Math.max(1, p.currentFloor - 1);
              hpRef.current = st.maxHp;
              setHeroHp(st.maxHp);
              setPlayer((prev) => ({
                ...prev,
                currentFloor: safeFloor,
                floorKillCount: 0,
              }));
              const retreatMob = applyDungeonTierToEnemy(
                createEnemyForFloor(safeFloor, p.prestige, 1 + activeParty.length, p.difficulty, p.charPrestige ?? 0, p.customDifficulty),
                p.dungeonTier
              );
              enemyRef.current = retreatMob;
              setEnemy(retreatMob);
              pushLog(`🛡️ Oto-Beyin 2.0: Can %${lowHpPct} altına düştü, Kat ${safeFloor}’a çekilindi.`);
              return;
            }

            if (hpRef.current <= 0) {
              const bossFailFarm =
                !specialModeRef.current &&
                workingEnemy.isBoss &&
                (p.autoRules?.farmPrevFloorOnBossFail ?? false) &&
                p.currentFloor > 1;
              const autoRetreat =
                bossFailFarm ||
                (!specialModeRef.current && (p.autoRules?.autoRetreatOnDeath ?? false) && p.currentFloor > 2);
              if (autoRetreat) {
                const safeFloor = Math.max(1, p.currentFloor - (bossFailFarm ? 1 : 2));
                hpRef.current = st.maxHp;
                setHeroHp(st.maxHp);
                setPlayer((prev) => ({
                  ...prev,
                  currentFloor: safeFloor,
                  floorKillCount: 0,
                  lastBossFailFloor: bossFailFarm ? p.currentFloor : prev.lastBossFailFloor,
                  autoRules: {
                    ...ensureAutoRules(prev.autoRules),
                    retreatUntilAt: Date.now() + 5 * 60 * 1000,
                  },
                }));
                const retreatMob = applyDungeonTierToEnemy(
                  createEnemyForFloor(safeFloor, p.prestige, 1 + activeParty.length, p.difficulty, p.charPrestige ?? 0, p.customDifficulty),
                  p.dungeonTier
                );
                enemyRef.current = retreatMob;
                setEnemy(retreatMob);
                pushLog(
                  bossFailFarm
                    ? `🤖 Oto-Beyin 2.0: Boss zorladı, Kat ${safeFloor}’da farm moduna geçildi.`
                    : `🤖 Oto-Beyin: Yenilgi sonrası Kat ${safeFloor}’a güvenli geri çekilme yapıldı.`
                );
                return;
              }
              hpRef.current = 0;
              setHeroHp(0);
              pausedRef.current = true;
              setCombatPaused(true);
              setPauseReason('DEATH');
              if (specialModeRef.current) {
                specialModeRef.current = null;
                specialWaveRef.current = 1;
                setSpecialMode(null);
                setSpecialWave(1);
                pushLog('Özel zindanda yenildin! Normal kata dönmek için savaş duraklatıldı.');
              } else {
                pushLog(
                  `Kat ${p.currentFloor}'da yenildin! Ekipmanlarını güçlendirmek veya önceki katlarda farm yapmak için savaş duraklatıldı.`
                );
              }
              return;
            }
          }
        }
      }

      enemyRef.current = workingEnemy;
      if (
        workingEnemy.hp !== curEnemy.hp ||
        workingEnemy.shield !== curEnemy.shield ||
        workingEnemy.chargingSpecial !== curEnemy.chargingSpecial ||
        nowHudTs - lastEnemyWalkSyncRef.current >= 220
      ) {
        lastEnemyWalkSyncRef.current = nowHudTs;
        setEnemy(workingEnemy);
      }
    }, 100);

    return () => clearInterval(timer);
  }, [screen, executeSkill, handleEnemyDefeated, pushLog, spawnCombatText, spawnVfx, triggerUsePotion]);

  // Actions
  const loadSlotEntry = (slotIndex: number) => {
    const entry = loadAllSaveSlots()[slotIndex];
    if (!entry) return;
    const loadedRaw = entry.player;
    const loadedDiff = resolveDifficultyMeta(loadedRaw.difficulty, loadedRaw.customDifficulty);
    const normalizedTarget = isBossFloor(loadedRaw.currentFloor) ? 1 : loadedDiff.killsPerFloor;
    const now = Date.now();
    const lastSavedTs = loadedRaw.lastSavedAt || entry.savedAt || now;
    const elapsedSec = Math.max(0, (now - lastSavedTs) / 1000);
    const prevRegen = loadedRaw.lastTicketRegenAt ?? lastSavedTs;
    const regenGained = Math.max(0, Math.floor((now - prevRegen) / TICKET_REGEN_MS));
    const nextTickets = Math.min(MAX_DUNGEON_TICKETS, (loadedRaw.dungeonTickets ?? 3) + regenGained);

    const retroactiveMs = grantStarMilestones(
      loadedRaw.level,
      loadedRaw.totalBossKills ?? 0,
      loadedRaw.grantedStarMilestones
    );
    const loaded: PlayerProgress = {
      ...loadedRaw,
      floorTargetKills: normalizedTarget,
      floorKillCount: Math.min(loadedRaw.floorKillCount, Math.max(0, normalizedTarget - 1)),
      combatSpeed: loadedRaw.combatSpeed ?? 1,
      activePetId: loadedRaw.activePetId ?? null,
      pets: loadedRaw.pets ?? {},
      dungeonTickets: nextTickets,
      lastTicketRegenAt: prevRegen + regenGained * TICKET_REGEN_MS,
      bountyQuests:
        loadedRaw.bountyQuests && loadedRaw.bountyQuests.length > 0
          ? loadedRaw.bountyQuests
          : createInitialBounties(loadedRaw.currentFloor, loadedRaw.prestige),
      loadouts: loadedRaw.loadouts ?? {},
      bestiary: loadedRaw.bestiary ?? {},
      relics: loadedRaw.relics ?? [],
      starPoints: (loadedRaw.starPoints ?? 0) + retroactiveMs.added,
      constellation: loadedRaw.constellation ?? {},
      subclass: loadedRaw.subclass ?? null,
      activeCurses: loadedRaw.activeCurses ?? [],
      grantedStarMilestones: retroactiveMs.nextGranted,
      records: loadedRaw.records ?? {
        maxCritHit: 0,
        totalElitesKilled: 0,
        totalGoblinsKilled: 0,
        fastestPrestige1Sec: null,
        highestDps: 0,
      },
      towerFloor: loadedRaw.towerFloor ?? 1,
      highestTowerFloor: loadedRaw.highestTowerFloor ?? 0,
      slotMastery: loadedRaw.slotMastery ?? {},
      pendingDoors: loadedRaw.pendingDoors ?? [],
      blackMarket:
        loadedRaw.blackMarket && loadedRaw.blackMarket.refreshesAt > now
          ? loadedRaw.blackMarket
          : {
              refreshesAt: now + MARKET_REFRESH_MS,
              offers: generateBlackMarketStock(loadedRaw.highestFloor, loadedRaw.prestige, loadedRaw.heroClass),
            },
      activeTactics: loadedRaw.activeTactics ?? [],
      petGearLevels: loadedRaw.petGearLevels ?? {},
      partyBondXp: loadedRaw.partyBondXp ?? 0,
      partyBondLevel: loadedRaw.partyBondLevel ?? 1,
      unlockedTitles: loadedRaw.unlockedTitles ?? [],
      activeTitle: loadedRaw.activeTitle ?? null,
      biologist: loadedRaw.biologist ?? createDefaultBiologistState(),
      biologistExtracts: loadedRaw.biologistExtracts ?? 0,
      corDraconis: loadedRaw.corDraconis ?? 0,
      dragonStones: loadedRaw.dragonStones ?? [],
      equippedDragonStones: loadedRaw.equippedDragonStones ?? {},
      dragonWheelActive: loadedRaw.dragonWheelActive ?? false,
      dragonWheelEnergySec: loadedRaw.dragonWheelEnergySec ?? DRAGON_WHEEL_MAX_ENERGY_SEC,
      sash: loadedRaw.sash ?? createDefaultSash(),
      uniqueAccessories: loadedRaw.uniqueAccessories ?? [],
      equippedUniqueIds: loadedRaw.equippedUniqueIds ?? [],
      unlockedAspects: loadedRaw.unlockedAspects ?? {},
      chaosKillCounter: loadedRaw.chaosKillCounter ?? 0,
      chaosStoneReady: loadedRaw.chaosStoneReady ?? false,
      monsterStones: loadedRaw.monsterStones ?? 0,
      runStartedAt: loadedRaw.runStartedAt ?? now,
      lastSavedAt: now,
    };
    const lStats = computePlayerStats(loaded);
    const nextEnemy = applyDungeonTierToEnemy(
      applyCurseToEnemy(
        createEnemyForFloor(
          loaded.currentFloor,
          loaded.prestige,
          1 + (loaded.party?.length ?? 0),
          loaded.difficulty ?? 'torment',
          loaded.charPrestige ?? 0,
          loaded.customDifficulty
        ),
        loaded.activeCurses
      ),
      loaded.dungeonTier
    );
    const maxOffSec = getMaxOfflineSeconds(loaded);
    const cappedSec = Math.min(elapsedSec, maxOffSec);
    const reward = computeOfflineReward(
      loaded,
      cappedSec,
      loadedDiff.goldMult,
      loadedDiff.expMult,
      loadedDiff.matMult
    );
    const townPending = computeTownPendingYield(loaded, Date.now());
    const readyCaravans = (loaded.town?.expeditions ?? []).filter((e) => e.endsAt <= Date.now()).length;
    const enrichedReward = reward
      ? {
          ...reward,
          ironOre: reward.ironOre + townPending.ore,
          enchantPowder: reward.enchantPowder + townPending.powder,
          ancientFragment: reward.ancientFragment + townPending.frag,
          arcaneDust: townPending.dust,
          corDraconis: townPending.cor,
          estimatedKills: Math.max(1, Math.floor(cappedSec / 9)),
          estimatedBosses: Math.floor(cappedSec / 180),
          caravanReadyCount: readyCaravans,
          reserveExpGained: townPending.reserveExp,
          offlineCapHours: Math.round(maxOffSec / 3600),
        }
      : null;
    setPlayer(loaded);
    setFloor100Cleared(entry.floor100Cleared);
    setActiveSlotIndex(slotIndex);
    setOfflineReward(enrichedReward);
    hpRef.current = lStats.maxHp;
    mpRef.current = lStats.maxMp;
    heroShieldRef.current = 0;
    setHeroHp(lStats.maxHp);
    setHeroMp(lStats.maxMp);
    setHeroShield(0);
    shieldCdRef.current = 0;
    basicHitCountRef.current = 0;
    specialModeRef.current = null;
    specialWaveRef.current = 1;
    setSpecialMode(null);
    setSpecialWave(1);
    sessionStartRef.current = Date.now();
    sessionExpRef.current = 0;
    sessionGoldRef.current = 0;
    sessionKillsRef.current = 0;
    setSessionRates({ expPerMin: 0, goldPerMin: 0, killsPerMin: 0, elapsedMin: 0 });
    const fullPartyHp: Record<string, number> = {};
    for (const m of loaded.party ?? []) {
      fullPartyHp[m.id] = computePartyMemberStats(m, loaded.prestige, loaded.charPrestige ?? 0).maxHp;
    }
    partyHpRef.current = fullPartyHp;
    setPartyHpMap(fullPartyHp);
    partyMpRef.current = {};
    partyAtkTimerRef.current = {};
    partySkillCdRef.current = {};
    enemyRef.current = nextEnemy;
    setEnemy(nextEnemy);
    cdRef.current = {};
    setSkillCooldowns({});
    furyTimerRef.current = 0;
    attackTimerRef.current = 0;
    petAttackTimerRef.current = 0;
    comboBuffRef.current = {};
    bondChargeRef.current = 0;
    setBondCharge(0);
    potionCdRef.current = 0;
    setPotionCooldown(0);
    pausedRef.current = false;
    setCombatPaused(false);
    setPauseReason(null);
    setLastClearedBossFloor(null);
    setSaveModalOpen(false);
    setScreen('PLAYING');
  };

  const handleStartNew = (
    heroClass: HeroClass,
    playerName: string,
    difficulty: DifficultyMode,
    targetSlotIndex: number,
    customDifficulty?: CustomDifficultyConfig
  ) => {
    const fresh = createInitialPlayerState(heroClass, {
      prestige: 0,
      badges: [],
      soundEnabled: true,
      playerName,
      difficulty,
      customDifficulty,
      applyCustomStart: difficulty === 'custom',
    });
    const freshStats = computePlayerStats(fresh);
    const firstMob = createEnemyForFloor(
      fresh.currentFloor,
      0,
      1,
      difficulty,
      0,
      customDifficulty
    );
    const slotIdx = targetSlotIndex >= 0 && targetSlotIndex < 5 ? targetSlotIndex : Math.max(0, findFirstEmptySlot(loadAllSaveSlots()));
    const updatedSlots = saveToSlot(slotIdx, fresh, false);
    setSaveSlots(updatedSlots);
    setActiveSlotIndex(slotIdx);
    setPlayer(fresh);
    setFloor100Cleared(false);
    hpRef.current = freshStats.maxHp;
    mpRef.current = freshStats.maxMp;
    setHeroHp(freshStats.maxHp);
    setHeroMp(freshStats.maxMp);
    heroShieldRef.current = 0;
    setHeroShield(0);
    shieldCdRef.current = 0;
    basicHitCountRef.current = 0;
    specialModeRef.current = null;
    specialWaveRef.current = 1;
    setSpecialMode(null);
    setSpecialWave(1);
    setOfflineReward(null);
    sessionStartRef.current = Date.now();
    sessionExpRef.current = 0;
    sessionGoldRef.current = 0;
    sessionKillsRef.current = 0;
    setSessionRates({ expPerMin: 0, goldPerMin: 0, killsPerMin: 0, elapsedMin: 0 });
    enemyRef.current = firstMob;
    setEnemy(firstMob);
    setPartyHpMap({});
    partyHpRef.current = {};
    partyMpRef.current = {};
    partyAtkTimerRef.current = {};
    partySkillCdRef.current = {};
    cdRef.current = {};
    setSkillCooldowns({});
    furyTimerRef.current = 0;
    attackTimerRef.current = 0;
    petAttackTimerRef.current = 0;
    comboBuffRef.current = {};
    bondChargeRef.current = 0;
    setBondCharge(0);
    potionCdRef.current = 0;
    setPotionCooldown(0);
    pausedRef.current = false;
    setCombatPaused(false);
    setPauseReason(null);
    setLastClearedBossFloor(null);
    setBattleLog([`${playerName} (${HERO_CLASSES[heroClass].name}) olarak ${DIFFICULTY_META[difficulty].label} zorlukta zindana adım attın!`]);
    setActiveTab('character');
    setScreen('PLAYING');
  };

  const handleSaveToSlot = (slotIndex: number) => {
    const updated = saveToSlot(slotIndex, player, floor100Cleared);
    setSaveSlots(updated);
    setActiveSlotIndex(slotIndex);
    pushLog(`Oyun Slot ${slotIndex + 1}'e (${player.playerName ?? 'Maceracı'}) kaydedildi.`);
    sound.playLoot();
  };

  const handleDeleteSlot = (slotIndex: number) => {
    const updated = deleteSaveSlot(slotIndex);
    setSaveSlots(updated);
    if (activeSlotIndex === slotIndex) {
      setActiveSlotIndex(null);
    }
  };

  const handleChangeFloor = (floor: number, stayInFarm = false) => {
    if (specialModeRef.current) {
      specialModeRef.current = null;
      specialWaveRef.current = 1;
      setSpecialMode(null);
      setSpecialWave(1);
    }
    const clamped = Math.max(1, Math.min(player.highestFloor, floor));
    const diffMeta = resolveDifficultyMeta(player.difficulty, player.customDifficulty);
    const targetKills = isBossFloor(clamped) ? 1 : diffMeta.killsPerFloor;
    setPlayer((prev) => ({
      ...prev,
      currentFloor: clamped,
      floorKillCount: 0,
      floorTargetKills: targetKills,
      autoAdvance: stayInFarm ? false : prev.autoAdvance,
    }));
    hpRef.current = stats.maxHp;
    mpRef.current = stats.maxMp;
    setHeroHp(stats.maxHp);
    setHeroMp(stats.maxMp);
    const fullPartyHp: Record<string, number> = {};
    for (const m of player.party ?? []) {
      fullPartyHp[m.id] = computePartyMemberStats(m, player.prestige, player.charPrestige ?? 0).maxHp;
    }
    partyHpRef.current = fullPartyHp;
    setPartyHpMap(fullPartyHp);
    const nextMob = applyDungeonTierToEnemy(
      applyCurseToEnemy(
        createEnemyForFloor(
          clamped,
          player.prestige,
          1 + (player.party?.length ?? 0),
          player.difficulty ?? 'torment',
          player.charPrestige ?? 0,
          player.customDifficulty
        ),
        player.activeCurses
      ),
      player.dungeonTier
    );
    if (nextMob.isBoss) sound.playBossHorn();
    enemyRef.current = nextMob;
    setEnemy(nextMob);
    cdRef.current = {};
    setSkillCooldowns({});
    furyTimerRef.current = 0;
    attackTimerRef.current = 0;
    partyMpRef.current = {};
    partyAtkTimerRef.current = {};
    partySkillCdRef.current = {};
    pausedRef.current = false;
    potionCdRef.current = 0;
    setPotionCooldown(0);
    setCombatPaused(false);
    setPauseReason(null);
  };

  const handleChangeDungeonTier = (nextTier: number) => {
    const clamped = Math.max(0, Math.min(MAX_DUNGEON_TIER, Math.floor(nextTier)));
    const mults = getDungeonTierMults(clamped);
    setPlayer((prev) => ({
      ...prev,
      dungeonTier: clamped,
    }));
    playerRef.current = { ...playerRef.current, dungeonTier: clamped };
    if (!specialModeRef.current) {
      const nextMob = applyDungeonTierToEnemy(
        applyCurseToEnemy(
          createEnemyForFloor(
            player.currentFloor,
            player.prestige,
            1 + (player.party?.length ?? 0),
            player.difficulty ?? 'torment',
            player.charPrestige ?? 0,
            player.customDifficulty
          ),
          player.activeCurses
        ),
        clamped
      );
      if (nextMob.isBoss) sound.playBossHorn();
      enemyRef.current = nextMob;
      setEnemy(nextMob);
    }
    hpRef.current = stats.maxHp;
    mpRef.current = stats.maxMp;
    setHeroHp(stats.maxHp);
    setHeroMp(stats.maxMp);
    pushLog(
      clamped === 0
        ? '⚔️ Zindan Kademesi sıfırlandı (Standart Kademe 0).'
        : `🔥 Zindan Kademesi K${clamped} (∞)! Düşman HP ×${formatCompactMult(mults.hpMult)} · Altın ×${formatCompactMult(mults.goldMult)} · Eşya +%${mults.dropBonusPct}${mults.extraEssence > 0 ? ` · Boss +${mults.extraEssence} Öz` : ''}`
    );
  };

  const handleToggleManualPause = () => {
    if (combatPaused) {
      if (pauseReason === 'DEATH' || pauseReason === 'POST_BOSS') {
        handleChangeFloor(player.currentFloor, false);
        return;
      }
      pausedRef.current = false;
      setCombatPaused(false);
      setPauseReason(null);
    } else {
      pausedRef.current = true;
      setCombatPaused(true);
      setPauseReason('MANUAL');
    }
  };

  const handleAdvanceAfterBoss = () => {
    const baseFloor = lastClearedBossFloor ?? player.currentFloor;
    const nextFloor = Math.min(100, baseFloor + 1);
    handleChangeFloor(nextFloor, false);
  };

  const handleFarmAfterPause = (floor: number) => {
    handleChangeFloor(floor, true);
  };

  const handleAllocateStat = (stat: PrimaryStatKey, amount: number) => {
    setPlayer((prev) => {
      if (prev.statPoints < amount) return prev;
      return {
        ...prev,
        statPoints: prev.statPoints - amount,
        allocatedStats: {
          ...prev.allocatedStats,
          [stat]: prev.allocatedStats[stat] + amount,
        },
      };
    });
  };

  const handleTrainCombatStat = (key: keyof PlayerProgress['training'], max = false) => {
    setPlayer((prev) => {
      let lv = prev.training[key];
      let gold = prev.gold;
      let steps = 0;
      const limit = max ? 500 : 1;
      while (steps < limit) {
        const cost = getTrainingCost(key, lv);
        if (gold < cost) break;
        gold -= cost;
        lv += 1;
        steps += 1;
      }
      if (steps === 0) return prev;
      if (steps > 1) {
        sound.playFuse();
        pushLog(`${GOLD_TRAINING_COSTS[key].label} tek tıkla +${steps} seviye artırıldı (Sv.${lv})!`);
      }
      return {
        ...prev,
        gold,
        training: {
          ...prev.training,
          [key]: lv,
        },
      };
    });
  };

  const handleUpgradeSkill = (skillId: string, max = false) => {
    setPlayer((prev) => {
      const cls = HERO_CLASSES[prev.heroClass];
      const sk = cls.skills.find((s) => s.id === skillId);
      if (!sk) return prev;
      let skillPoints = prev.skillPoints;
      let curRank = prev.skillRanks[skillId] || 0;
      const curMasteryMap = { ...(prev.skillMastery ?? {}) };
      let curMastery = Math.min(3, Math.max(0, curMasteryMap[skillId] || 0)) as 0 | 1 | 2 | 3;
      let upgraded = 0;
      let reachedMastery = false;
      const limit = max ? 50 : 1;

      while (upgraded < limit) {
        // Phase 1: Base ranks
        if (curRank < sk.maxRank) {
          if (skillPoints < 1) break;
          if (prev.level < sk.requiredLevel) break;
          if (sk.requiredSkillId && (prev.skillRanks[sk.requiredSkillId] || 0) < 1) break;
          skillPoints -= 1;
          curRank += 1;
          upgraded += 1;
          continue;
        }
        // Phase 2: Mastery upgrades (M=3, G=4, P=5)
        if (curMastery >= 3) break;
        const cost = SKILL_MASTERY_META[curMastery].costToNext;
        if (skillPoints < cost) break;
        skillPoints -= cost;
        curMastery = (curMastery + 1) as 1 | 2 | 3;
        curMasteryMap[skillId] = curMastery;
        reachedMastery = true;
        upgraded += 1;
      }

      if (upgraded === 0) return prev;
      if (reachedMastery) {
        sound.playFuse();
        pushLog(`${sk.name} yeteneği ${SKILL_MASTERY_META[curMastery].label} seviyesine ulaştı!`);
      } else if (upgraded > 1) {
        sound.playFuse();
        pushLog(`${sk.name} tek tıkla +${upgraded} seviye yükseltildi (${curRank}/${sk.maxRank})!`);
      }
      return {
        ...prev,
        skillPoints,
        skillRanks: { ...prev.skillRanks, [skillId]: curRank },
        skillMastery: curMasteryMap,
      };
    });
  };

  const handleAutoAllocateAllSkills = () => {
    setPlayer((prev) => {
      const cls = HERO_CLASSES[prev.heroClass];
      let pts = prev.skillPoints;
      if (pts <= 0) return prev;
      const ranks = { ...prev.skillRanks };
      const mastery: Record<string, number> = { ...(prev.skillMastery ?? {}) };
      let spent = 0;

      // Pass 1: Max base ranks (tier 1 -> 4, respecting level & prerequisite)
      let progressed = true;
      while (progressed && pts > 0) {
        progressed = false;
        const ordered = [...cls.skills].sort((a, b) => {
          if (a.tier !== b.tier) return a.tier - b.tier;
          return (a.type === 'active' ? 0 : 1) - (b.type === 'active' ? 0 : 1);
        });
        for (const sk of ordered) {
          if (pts <= 0) break;
          const r = ranks[sk.id] || 0;
          if (r >= sk.maxRank) continue;
          if (prev.level < sk.requiredLevel) continue;
          if (sk.requiredSkillId && (ranks[sk.requiredSkillId] || 0) < 1) continue;
          ranks[sk.id] = r + 1;
          pts -= 1;
          spent += 1;
          progressed = true;
        }
      }

      // Pass 2: Upgrade masteries M -> G -> P on maxed skills
      progressed = true;
      while (progressed && pts > 0) {
        progressed = false;
        const ordered = [...cls.skills].sort((a, b) => {
          if (a.type !== b.type) return a.type === 'active' ? -1 : 1;
          return b.tier - a.tier;
        });
        for (const sk of ordered) {
          if ((ranks[sk.id] || 0) < sk.maxRank) continue;
          const m = Math.min(3, Math.max(0, mastery[sk.id] || 0)) as 0 | 1 | 2 | 3;
          if (m >= 3) continue;
          const cost = SKILL_MASTERY_META[m].costToNext;
          if (pts < cost) continue;
          mastery[sk.id] = m + 1;
          pts -= cost;
          spent += cost;
          progressed = true;
        }
      }

      if (spent === 0) return prev;
      sound.playLevelUp();
      pushLog(`✨ Tek Tık Yetenek Dağıtımı tamamlandı (${spent} puan harcandı)!`);
      return {
        ...prev,
        skillPoints: pts,
        skillRanks: ranks,
        skillMastery: mastery,
      };
    });
  };

  const handleResetSkills = () => {
    cdRef.current = {};
    setSkillCooldowns({});
    setPlayer((prev) => {
      const totalRankSpent = Object.values(prev.skillRanks).reduce((a, b) => a + b, 0);
      const totalMasterySpent = Object.values(prev.skillMastery ?? {}).reduce(
        (sum, m) => sum + getSkillMasterySpent(m),
        0
      );
      const firstId = HERO_CLASSES[prev.heroClass].skills[0].id;
      return {
        ...prev,
        skillPoints: prev.skillPoints + Math.max(0, totalRankSpent - 1) + totalMasterySpent,
        skillRanks: { [firstId]: 1 },
        skillMastery: {},
      };
    });
  };

  const handleEquipItem = (item: Item) => {
    if (item.itemLevel > playerRef.current.level) {
      pushLog(`Bu eşyayı kuşanmak için Seviye ${item.itemLevel} gerekir.`);
      return;
    }
    setPlayer((prev) => {
      if (item.itemLevel > prev.level) return prev;
      const fromVault = (prev.vault ?? []).some((i) => i.id === item.id);
      const currentEquipped = prev.equipment[item.slot];
      const newInv = fromVault ? [...prev.inventory] : prev.inventory.filter((i) => i.id !== item.id);
      const newVault = fromVault
        ? (prev.vault ?? []).filter((i) => i.id !== item.id)
        : prev.vault;
      if (currentEquipped) {
        if (fromVault && newVault) newVault.unshift(currentEquipped);
        else newInv.unshift(currentEquipped);
      }
      return {
        ...prev,
        equipment: {
          ...prev.equipment,
          [item.slot]: item,
        },
        inventory: newInv,
        vault: newVault,
      };
    });
    sound.playLoot();
  };

  const handleEquipBestAll = () => {
    const snap = playerRef.current;
    const picks: Array<{ slot: EquipSlot; itemId: string }> = [];

    for (const slot of ALL_EQUIP_SLOTS) {
      let bestId: string | null = null;
      let bestDiff = 0;
      for (const candidate of snap.inventory) {
        if (candidate.slot !== slot || candidate.itemLevel > snap.level) continue;
        const cmp = compareItems(candidate, snap.equipment[slot]);
        if (cmp.netScoreDiff > bestDiff) {
          bestDiff = cmp.netScoreDiff;
          bestId = candidate.id;
        }
      }
      if (bestId) picks.push({ slot, itemId: bestId });
    }

    if (picks.length === 0) {
      pushLog('Çantada kuşanılı eşyalarından daha güçlü bir yükseltme bulunamadı.');
      return;
    }

    setPlayer((p) => {
      const nextEq = { ...p.equipment };
      const nextInv = [...p.inventory];
      let didAny = false;
      for (const { slot, itemId } of picks) {
        const idx = nextInv.findIndex((it) => it.id === itemId && it.slot === slot && it.itemLevel <= p.level);
        if (idx < 0) continue;
        const chosen = nextInv[idx];
        const prevEq = nextEq[slot];
        if (compareItems(chosen, prevEq).netScoreDiff <= 0) continue;
        nextEq[slot] = chosen;
        nextInv.splice(idx, 1);
        if (prevEq) nextInv.unshift(prevEq);
        didAny = true;
      }
      if (!didAny) return p;
      return { ...p, equipment: nextEq, inventory: nextInv };
    });
    sound.playLoot();
    pushLog(`✨ En İyilerini Kuşan: ${picks.length} yuvada daha güçlü eşya otomatik kuşanıldı!`);
  };

  const handleSellItem = (itemId: string) => {
    setPlayer((prev) => {
      const target = prev.inventory.find((i) => i.id === itemId);
      if (!target || target.locked) return prev;
      const rescued = rescueItemStones(target);
      if (rescued.length > 0) {
        pushLog(`Satılan eşyadan ${rescued.length} taş güvenle çantana geri alındı.`);
      }
      return {
        ...prev,
        gold: prev.gold + target.sellPrice,
        stones: [...rescued, ...prev.stones].slice(0, getPlayerMaxStones(prev)),
        inventory: prev.inventory.filter((i) => i.id !== itemId),
      };
    });
  };

  const handleSalvageItem = (itemId: string) => {
    setPlayer((prev) => {
      const target = prev.inventory.find((i) => i.id === itemId);
      if (!target || target.locked) return prev;
      const rescued = rescueItemStones(target);
      if (rescued.length > 0) {
        pushLog(`Parçalanan eşyadan ${rescued.length} taş güvenle çantana geri alındı.`);
      }
      const yielded = getSalvageYield(target);
      let nextAspects = prev.unlockedAspects;
      if (target.rarity === 'legendary' || target.rarity === 'mythic') {
        const aspId = rollRandomAspect();
        const curTier = prev.unlockedAspects?.[aspId] ?? 0;
        if (curTier < 15) {
          nextAspects = { ...(prev.unlockedAspects ?? {}), [aspId]: curTier + 1 };
          pushLog(
            curTier === 0
              ? `📖 Parçalama → Güç Kodeksi Açıldı: ${ASPECT_DEFS[aspId].name}!`
              : `📖 Parçalama → ${ASPECT_DEFS[aspId].name} K${curTier + 1}!`
          );
        }
      }
      const nextCodexOm = (() => {
        const w = getRarityCodexWeight(target.rarity);
        const om = ensureOmegaState(prev.omega);
        if (w <= 0) return om;
        return { ...om, codexCounts: { ...om.codexCounts, [target.slot]: (om.codexCounts[target.slot] ?? 0) + w } };
      })();
      return {
        ...prev,
        inventory: prev.inventory.filter((i) => i.id !== itemId),
        stones: [...rescued, ...prev.stones].slice(0, getPlayerMaxStones(prev)),
        unlockedAspects: nextAspects,
        omega: nextCodexOm,
        materials: {
          ironOre: prev.materials.ironOre + yielded.ironOre,
          arcaneDust: prev.materials.arcaneDust + yielded.arcaneDust,
          shadowLeather: prev.materials.shadowLeather + yielded.shadowLeather,
          enchantPowder: prev.materials.enchantPowder + yielded.enchantPowder,
          ancientFragment: prev.materials.ancientFragment + yielded.ancientFragment,
        },
      };
    });
  };

  const handleToggleLockItem = (itemId: string) => {
    setPlayer((prev) => {
      const target =
        prev.inventory.find((it) => it.id === itemId) ??
        (prev.vault ?? []).find((it) => it.id === itemId);
      if (target) sound.playItemLock(!target.locked);
      return {
        ...prev,
        inventory: prev.inventory.map((it) =>
          it.id === itemId ? { ...it, locked: !it.locked } : it
        ),
        vault: (prev.vault ?? []).map((it) =>
          it.id === itemId ? { ...it, locked: !it.locked } : it
        ),
      };
    });
  };

  const handleChangeAutoLoot = (
    mode: 'off' | 'sell' | 'salvage',
    maxRarity: Rarity
  ) => {
    setPlayer((prev) => ({
      ...prev,
      autoLootMode: mode,
      autoLootMaxRarity: maxRarity,
    }));
  };

  const handleClaimAchievement = (achId: string) => {
    const ach = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!ach) return;
    setPlayer((prev) => {
      const claimed = prev.claimedAchievements ?? [];
      if (claimed.includes(achId)) return prev;
      const st = computePlayerStats(prev);
      if (ach.getProgress(prev, st) < ach.target) return prev;
      const mats = { ...prev.materials };
      if (ach.reward.materials) {
        for (const [mId, qty] of Object.entries(ach.reward.materials)) {
          if (qty && qty > 0) mats[mId as MaterialId] += qty;
        }
      }
      sound.playFuse();
      pushLog(`Başarım ödülü alındı: ${ach.title} (+${ach.reward.gold} Altın)!`);
      return {
        ...prev,
        gold: prev.gold + ach.reward.gold,
        materials: mats,
        claimedAchievements: [...claimed, achId],
      };
    });
  };

  const handleClaimAllAchievements = () => {
    setPlayer((prev) => {
      const claimed = new Set(prev.claimedAchievements ?? []);
      const st = computePlayerStats(prev);
      let goldGain = 0;
      const mats = { ...prev.materials };
      let count = 0;

      for (const ach of ACHIEVEMENTS) {
        if (claimed.has(ach.id)) continue;
        if (ach.getProgress(prev, st) < ach.target) continue;
        claimed.add(ach.id);
        goldGain += ach.reward.gold;
        if (ach.reward.materials) {
          for (const [mId, qty] of Object.entries(ach.reward.materials)) {
            if (qty && qty > 0) mats[mId as MaterialId] += qty;
          }
        }
        count += 1;
      }

      if (count === 0) return prev;
      sound.playLevelUp();
      pushLog(`🏆 ${count} başarım ödülü tek tıkla alındı (+${goldGain.toLocaleString('tr-TR')} Altın)!`);
      return {
        ...prev,
        gold: prev.gold + goldGain,
        materials: mats,
        claimedAchievements: Array.from(claimed),
      };
    });
  };

  const handleUpgradePotion = () => {
    setPlayer((prev) => {
      const lv = prev.potionLevel ?? 1;
      if (lv >= POTION_MAX_LEVEL) return prev;
      const cost = getPotionUpgradeCost(lv);
      if (prev.gold < cost) return prev;
      sound.playFuse();
      pushLog(`Şifa İksiri Seviye ${lv + 1} oldu!`);
      return {
        ...prev,
        gold: prev.gold - cost,
        potionLevel: lv + 1,
      };
    });
  };

  const handleToggleAutoPotion = () => {
    setPlayer((prev) => ({
      ...prev,
      autoPotion: !(prev.autoPotion ?? true),
    }));
  };

  const rarityOrder: Rarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];

  const handleBulkSell = (maxRarity: Rarity, includeLocked = false) => {
    const maxIdx = rarityOrder.indexOf(maxRarity);
    setPlayer((prev) => {
      let goldGain = 0;
      let soldCount = 0;
      let rescuedCount = 0;
      const rescuedStones: Stone[] = [];
      const kept = prev.inventory.filter((it) => {
        const matchesRarity = rarityOrder.indexOf(it.rarity) <= maxIdx;
        if (matchesRarity && (includeLocked || !isProtectedItem(it))) {
          if (includeLocked) {
            const stones = rescueItemStones(it);
            if (stones.length > 0) {
              rescuedCount += stones.length;
              rescuedStones.push(...stones);
            }
          }
          goldGain += it.sellPrice;
          soldCount += 1;
          return false;
        }
        return true;
      });
      if (soldCount > 0) {
        pushLog(
          `${includeLocked ? 'Kilitli dahil toplu' : 'Toplu'} satış: ${soldCount} eşya satıldı (+${goldGain.toLocaleString('tr-TR')} Altın)${rescuedCount > 0 ? ` · ${rescuedCount} taş kurtarıldı` : ''}.`
        );
      }
      return {
        ...prev,
        gold: prev.gold + goldGain,
        inventory: kept,
        stones: rescuedStones.length > 0 ? [...rescuedStones, ...prev.stones].slice(0, getPlayerMaxStones(prev)) : prev.stones,
      };
    });
  };

  const handleBulkSalvage = (maxRarity: Rarity, includeLocked = false) => {
    const maxIdx = rarityOrder.indexOf(maxRarity);
    setPlayer((prev) => {
      let salvagedCount = 0;
      let rescuedCount = 0;
      const rescuedStones: Stone[] = [];
      const mats = { ...prev.materials };
      const kept = prev.inventory.filter((it) => {
        const matchesRarity = rarityOrder.indexOf(it.rarity) <= maxIdx;
        if (matchesRarity && (includeLocked || !isProtectedItem(it))) {
          if (includeLocked) {
            const stones = rescueItemStones(it);
            if (stones.length > 0) {
              rescuedCount += stones.length;
              rescuedStones.push(...stones);
            }
          }
          const y = getSalvageYield(it);
          mats.ironOre += y.ironOre;
          mats.arcaneDust += y.arcaneDust;
          mats.shadowLeather += y.shadowLeather;
          mats.enchantPowder += y.enchantPowder;
          mats.ancientFragment += y.ancientFragment;
          salvagedCount += 1;
          return false;
        }
        return true;
      });
      if (salvagedCount > 0) {
        sound.playSalvageCrisp();
        pushLog(
          `${includeLocked ? 'Kilitli dahil toplu' : 'Toplu'} parçalama: ${salvagedCount} eşya malzemeye dönüştürüldü${rescuedCount > 0 ? ` · ${rescuedCount} taş kurtarıldı` : ''}.`
        );
      }
      return {
        ...prev,
        materials: mats,
        inventory: kept,
        stones: rescuedStones.length > 0 ? [...rescuedStones, ...prev.stones].slice(0, getPlayerMaxStones(prev)) : prev.stones,
      };
    });
  };

  const handleSalvageWeakerItems = () => {
    let salvagedCount = 0;
    const matAdd = { ironOre: 0, arcaneDust: 0, shadowLeather: 0, enchantPowder: 0, ancientFragment: 0 };
    setPlayer((prev) => {
      const kept = prev.inventory.filter((it) => {
        if (isSafeWeakerSalvageCandidate(it, prev.equipment[it.slot])) {
          const y = getSalvageYield(it);
          matAdd.ironOre += y.ironOre;
          matAdd.arcaneDust += y.arcaneDust;
          matAdd.shadowLeather += y.shadowLeather;
          matAdd.enchantPowder += y.enchantPowder;
          matAdd.ancientFragment += y.ancientFragment;
          salvagedCount += 1;
          return false;
        }
        return true;
      });
      if (salvagedCount === 0) return prev;
      return {
        ...prev,
        inventory: kept,
        materials: {
          ironOre: prev.materials.ironOre + matAdd.ironOre,
          arcaneDust: prev.materials.arcaneDust + matAdd.arcaneDust,
          shadowLeather: prev.materials.shadowLeather + matAdd.shadowLeather,
          enchantPowder: prev.materials.enchantPowder + matAdd.enchantPowder,
          ancientFragment: prev.materials.ancientFragment + matAdd.ancientFragment,
        },
      };
    });
    if (salvagedCount > 0) {
      sound.playSalvageCrisp();
      pushLog(`Akıllı Temizlik: ${salvagedCount} zayıf eşya eritildi (kilitli ve potansiyel yükseltmeler korundu).`);
    }
  };

  const handleOpenChest = (chest: Chest) => {
    const prev = playerRef.current;
    if (!prev.chests.some((c) => c.id === chest.id)) return;
    const chestTier = prev.dungeonTier ?? 0;
    const item1 = generateItem(prev.heroClass, chest.floorDropped, {
      forcedRarity: chest.rarity === 'legendary' ? 'legendary' : chest.rarity === 'epic' ? 'epic' : 'rare',
      prestige: prev.prestige,
      playerLevel: prev.level,
      dungeonTier: chestTier,
      isBoss: chest.rarity === 'legendary',
    });
    const stoneTier: 2 | 3 | 4 = chest.rarity === 'legendary' ? 4 : chest.rarity === 'epic' ? 3 : 2;
    const stone = generateStone(chest.floorDropped, stoneTier, undefined, chestTier);
    const diffMeta = resolveDifficultyMeta(prev.difficulty, prev.customDifficulty);
    const pTier = getPrestigeDifficultyTier(prev.prestige, prev.charPrestige ?? 0);
    const dtMults = getDungeonTierMults(prev.dungeonTier);
    const bonusGold = Math.round(
      chest.floorDropped *
        26 *
        (chest.rarity === 'legendary' ? 2.4 : chest.rarity === 'epic' ? 1.7 : 1.25) *
        Math.pow(1.6, prev.prestige) *
        diffMeta.goldMult *
        pTier.rewardMult *
        dtMults.goldMult
    );
    const basePowder = chest.rarity === 'legendary' ? 8 : chest.rarity === 'epic' ? 5 : 3;
    const powderGain = Math.max(1, Math.round(basePowder * diffMeta.matMult * dtMults.matMult));
    const baseFrag = chest.rarity === 'legendary' ? 3 : chest.rarity === 'epic' ? 1 : 0;
    const fragGain = baseFrag > 0 ? Math.max(1, Math.round(baseFrag * diffMeta.matMult * dtMults.matMult)) : 0;

    const routed = routeDroppedItemsThroughFilter([item1], prev);
    const filterNote =
      routed.salvagedCount > 0
        ? ' (oto parçalandı)'
        : routed.soldCount > 0
        ? ` (oto satıldı: +${routed.goldGain.toLocaleString('tr-TR')})`
        : routed.lockedCount > 0
        ? ' (oto kilitlendi)'
        : '';

    pushLog(
      `${chest.name} açıldı! Ganimet: ${item1.name}${filterNote}, ${stone.name}, +${bonusGold.toLocaleString('tr-TR')} Altın ve +${powderGain} Efsun Tozu!`
    );
    sound.playFuse();

    if (routed.salvagedCount > 0 || routed.soldCount > 0 || routed.lockedCount > 0) {
      setLootStats((ls) => ({
        salvaged: ls.salvaged + routed.salvagedCount,
        sold: ls.sold + routed.soldCount,
        goldEarned: ls.goldEarned + routed.goldGain,
        autoLocked: ls.autoLocked + routed.lockedCount,
      }));
    }

    setPlayer((cur) => ({
      ...cur,
      gold: cur.gold + bonusGold + routed.goldGain,
      chests: cur.chests.filter((c) => c.id !== chest.id),
      inventory: trimInventorySafely([...routed.kept, ...cur.inventory], getPlayerMaxInventory(cur)),
      vault: routed.vaulted.length > 0 ? [...routed.vaulted, ...(cur.vault ?? [])] : cur.vault,
      stones: [stone, ...cur.stones].slice(0, getPlayerMaxStones(cur)),
      materials: {
        ...cur.materials,
        ironOre: cur.materials.ironOre + routed.matAdd.ironOre,
        arcaneDust: cur.materials.arcaneDust + routed.matAdd.arcaneDust,
        shadowLeather: cur.materials.shadowLeather + routed.matAdd.shadowLeather,
        enchantPowder: cur.materials.enchantPowder + powderGain + routed.matAdd.enchantPowder,
        ancientFragment: cur.materials.ancientFragment + fragGain + routed.matAdd.ancientFragment,
      },
    }));
  };

  const handleOpenAllChests = () => {
    const prev = playerRef.current;
    if (prev.chests.length === 0) return;
    const diffMeta = resolveDifficultyMeta(prev.difficulty, prev.customDifficulty);
    const pTier = getPrestigeDifficultyTier(prev.prestige, prev.charPrestige ?? 0);
    const dtMults = getDungeonTierMults(prev.dungeonTier);
    const newItems: Item[] = [];
    const newStones: Stone[] = [];
    let totalGold = 0;
    let totalPowder = 0;
    let totalFrag = 0;

    const chestTier = prev.dungeonTier ?? 0;
    for (const chest of prev.chests) {
      newItems.push(
        generateItem(prev.heroClass, chest.floorDropped, {
          forcedRarity:
            chest.rarity === 'legendary'
              ? 'legendary'
              : chest.rarity === 'epic'
              ? 'epic'
              : 'rare',
          prestige: prev.prestige,
          playerLevel: prev.level,
          dungeonTier: chestTier,
          isBoss: chest.rarity === 'legendary',
        })
      );
      const stoneTier: 2 | 3 | 4 =
        chest.rarity === 'legendary' ? 4 : chest.rarity === 'epic' ? 3 : 2;
      newStones.push(generateStone(chest.floorDropped, stoneTier, undefined, chestTier));
      totalGold += Math.round(
        chest.floorDropped *
          26 *
          (chest.rarity === 'legendary' ? 2.4 : chest.rarity === 'epic' ? 1.7 : 1.25) *
          Math.pow(1.6, prev.prestige) *
          diffMeta.goldMult *
          pTier.rewardMult *
          dtMults.goldMult
      );
      const basePowder = chest.rarity === 'legendary' ? 8 : chest.rarity === 'epic' ? 5 : 3;
      totalPowder += Math.max(1, Math.round(basePowder * diffMeta.matMult * dtMults.matMult));
      const baseFrag = chest.rarity === 'legendary' ? 3 : chest.rarity === 'epic' ? 1 : 0;
      totalFrag +=
        baseFrag > 0 ? Math.max(1, Math.round(baseFrag * diffMeta.matMult * dtMults.matMult)) : 0;
    }

    const routed = routeDroppedItemsThroughFilter(newItems, prev);
    if (routed.kept.some((i) => i.rarity === 'mythic')) triggerLootFlash('mythic');
    else if (routed.kept.some((i) => i.rarity === 'legendary')) triggerLootFlash('legendary');
    else sound.playFuse();

    const filterBits: string[] = [];
    if (routed.salvagedCount > 0) filterBits.push(`${routed.salvagedCount} oto parçalandı`);
    if (routed.soldCount > 0) filterBits.push(`${routed.soldCount} oto satıldı`);
    if (routed.lockedCount > 0) filterBits.push(`${routed.lockedCount} oto kilitlendi`);

    pushLog(
      `${prev.chests.length} sandık topluca açıldı! +${(totalGold + routed.goldGain).toLocaleString('tr-TR')} Altın, +${totalPowder} Efsun Tozu, ${routed.kept.length}/${newItems.length} eşya çantaya ve ${newStones.length} taş${filterBits.length ? ` (${filterBits.join(', ')})` : ''}!`
    );

    if (routed.salvagedCount > 0 || routed.soldCount > 0 || routed.lockedCount > 0) {
      setLootStats((ls) => ({
        salvaged: ls.salvaged + routed.salvagedCount,
        sold: ls.sold + routed.soldCount,
        goldEarned: ls.goldEarned + routed.goldGain,
        autoLocked: ls.autoLocked + routed.lockedCount,
      }));
    }

    setPlayer((cur) => ({
      ...cur,
      gold: cur.gold + totalGold + routed.goldGain,
      chests: [],
      inventory: trimInventorySafely([...routed.kept, ...cur.inventory], getPlayerMaxInventory(cur)),
      vault: routed.vaulted.length > 0 ? [...routed.vaulted, ...(cur.vault ?? [])] : cur.vault,
      stones: [...newStones, ...cur.stones].slice(0, getPlayerMaxStones(cur)),
      materials: {
        ...cur.materials,
        ironOre: cur.materials.ironOre + routed.matAdd.ironOre,
        arcaneDust: cur.materials.arcaneDust + routed.matAdd.arcaneDust,
        shadowLeather: cur.materials.shadowLeather + routed.matAdd.shadowLeather,
        enchantPowder: cur.materials.enchantPowder + totalPowder + routed.matAdd.enchantPowder,
        ancientFragment: cur.materials.ancientFragment + totalFrag + routed.matAdd.ancientFragment,
      },
    }));
  };

  const handleSaveLoadout = (slot: 'farm' | 'boss') => {
    setPlayer((prev) => {
      const ids: Partial<Record<EquipSlot, string>> = {};
      ALL_EQUIP_SLOTS.forEach((s) => {
        if (prev.equipment[s]) ids[s] = prev.equipment[s]!.id;
      });
      sound.playSkill();
      pushLog(`${slot === 'farm' ? 'Farm' : 'Boss'} ekipman seti kaydedildi!`);
      return {
        ...prev,
        loadouts: { ...(prev.loadouts ?? {}), [slot]: ids },
      };
    });
  };

  const handleApplyLoadout = (slot: 'farm' | 'boss') => {
    setPlayer((prev) => {
      const saved = prev.loadouts?.[slot];
      if (!saved) return prev;
      const nextEq = { ...prev.equipment };
      let nextInv = [...prev.inventory];
      let swapped = 0;
      for (const s of ALL_EQUIP_SLOTS) {
        const targetId = saved[s];
        if (!targetId || nextEq[s]?.id === targetId) continue;
        const idx = nextInv.findIndex((it) => it.id === targetId);
        if (idx === -1) continue;
        const found = nextInv[idx];
        if (found.slot !== s || found.itemLevel > prev.level) continue;
        nextInv.splice(idx, 1);
        if (nextEq[s]) nextInv.unshift(nextEq[s]!);
        nextEq[s] = found;
        swapped += 1;
      }
      if (swapped === 0) {
        pushLog(`${slot === 'farm' ? 'Farm' : 'Boss'} seti zaten takılı veya uygun eşya bulunamadı.`);
        return prev;
      }
      sound.playLoot();
      pushLog(`${slot === 'farm' ? 'Farm' : 'Boss'} seti takıldı (${swapped} parça değişti)!`);
      return { ...prev, equipment: nextEq, inventory: nextInv };
    });
  };

  const updateItemAnywhere = (prev: PlayerProgress, itemId: string, updater: (it: Item) => Item): PlayerProgress => {
    const slots: EquipSlot[] = ALL_EQUIP_SLOTS;
    const newEq = { ...prev.equipment };
    let foundInEq = false;
    for (const s of slots) {
      if (newEq[s]?.id === itemId) {
        newEq[s] = updater(newEq[s]!);
        foundInEq = true;
      }
    }
    if (foundInEq) {
      return { ...prev, equipment: newEq };
    }
    return {
      ...prev,
      inventory: prev.inventory.map((it) => (it.id === itemId ? updater(it) : it)),
    };
  };

  const handleUpgradeItem = (itemId: string, max = false) => {
    setPlayer((prev) => {
      const initial =
        Object.values(prev.equipment).find((x) => x?.id === itemId) ||
        prev.inventory.find((x) => x.id === itemId);
      if (!initial || initial.upgradeLevel >= MAX_ITEM_UPGRADE) return prev;

      let tempItem = initial;
      let gold = prev.gold;
      let powder = prev.materials.enchantPowder;
      let steps = 0;
      const limit = max ? MAX_ITEM_UPGRADE : 1;

      while (steps < limit && tempItem.upgradeLevel < MAX_ITEM_UPGRADE) {
        const cost = getItemUpgradeCost(tempItem, prev.difficulty, prev.customDifficulty);
        if (gold < cost.gold || powder < cost.powder) break;
        gold -= cost.gold;
        powder -= cost.powder;
        tempItem = { ...tempItem, upgradeLevel: tempItem.upgradeLevel + 1 };
        steps += 1;
      }

      if (steps === 0) return prev;
      sound.playFuse();
      if (steps > 1) {
        pushLog(`⚒️ ${initial.name} tek tıkla +${initial.upgradeLevel} → +${tempItem.upgradeLevel} yükseltildi!`);
      }
      return {
        ...updateItemAnywhere(prev, itemId, () => tempItem),
        gold,
        bountyQuests: advanceBounties(prev.bountyQuests, 'upgrade', steps),
        dailyGoals: (() => {
          const dg = ensureDailyGoalsFresh(prev.dailyGoals);
          return { ...dg, upgrades: dg.upgrades + steps };
        })(),
        seasonPass: (() => {
          const sp = ensureSeasonPassState(prev.seasonPass);
          return { ...sp, xp: sp.xp + 40 * steps };
        })(),
        materials: {
          ...prev.materials,
          enchantPowder: powder,
        },
      };
    });
  };

  const handleHoneItem = (itemId: string, untilSuccess = false) => {
    setPlayer((prev) => {
      const target =
        Object.values(prev.equipment).find((x) => x?.id === itemId) ||
        prev.inventory.find((x) => x.id === itemId);
      if (
        !target ||
        (target.evolutionTier ?? 0) < CLASSIC_EVOLUTION_CAP ||
        target.upgradeLevel < MAX_ITEM_UPGRADE ||
        target.upgradeLevel >= MAX_ITEM_TRANSCEND_UPGRADE
      ) {
        return prev;
      }

      let tempItem: Item = { ...target };
      let gold = prev.gold;
      let powder = prev.materials.enchantPowder;
      let arcaneDust = prev.materials.arcaneDust;
      let ancientFragment = prev.materials.ancientFragment;
      let astralEssence = prev.astralEssence ?? 0;
      let attempts = 0;
      let succeeded = false;
      const maxAttempts = untilSuccess ? 40 : 1;

      while (attempts < maxAttempts && !succeeded && tempItem.upgradeLevel < MAX_ITEM_TRANSCEND_UPGRADE) {
        const cfg = getItemHoneConfig(tempItem, prev.difficulty, prev.customDifficulty);
        if (
          gold < cfg.gold ||
          powder < cfg.powder ||
          arcaneDust < cfg.arcaneDust ||
          ancientFragment < cfg.ancientFragment ||
          astralEssence < cfg.astralEssence
        ) {
          break;
        }
        gold -= cfg.gold;
        powder -= cfg.powder;
        arcaneDust -= cfg.arcaneDust;
        ancientFragment -= cfg.ancientFragment;
        astralEssence -= cfg.astralEssence;
        attempts += 1;

        const curPity = Math.min(100, tempItem.honePity ?? 0);
        const guaranteed = curPity >= 100;
        const rollSuccess = guaranteed || Math.random() < cfg.chance;

        if (rollSuccess) {
          tempItem = {
            ...tempItem,
            upgradeLevel: tempItem.upgradeLevel + 1,
            honePity: 0,
            sellPrice: Math.round(tempItem.sellPrice * 1.18),
          };
          succeeded = true;
        } else {
          tempItem = {
            ...tempItem,
            honePity: Math.min(100, Math.round(curPity + cfg.pityGain)),
          };
        }
      }

      if (attempts === 0) return prev;

      if (succeeded) {
        sound.playLevelUp();
        const msHit = [18, 20, 22, 25, 28, 30].includes(tempItem.upgradeLevel);
        pushLog(
          `🔥 AŞKIN DÖVME TUTTU! ${target.name} +${target.upgradeLevel} → +${tempItem.upgradeLevel}!${
            attempts > 1 ? ` (${attempts} denemede)` : ''
          }${msHit ? ' ★ Yeni Eşik Bonusu Açıldı!' : ''}`
        );
      } else {
        sound.playFuse();
        pushLog(
          `⚡ Aşkın Dövme başarısız (${attempts} deneme). Eşya güvende! Dövme Enerjisi: %${Math.round(
            tempItem.honePity ?? 0
          )}`
        );
      }

      return {
        ...updateItemAnywhere(prev, itemId, () => tempItem),
        gold,
        astralEssence,
        bountyQuests: advanceBounties(prev.bountyQuests, 'upgrade', succeeded ? 2 : 1),
        dailyGoals: (() => {
          const dg = ensureDailyGoalsFresh(prev.dailyGoals);
          return { ...dg, upgrades: dg.upgrades + attempts };
        })(),
        seasonPass: (() => {
          const sp = ensureSeasonPassState(prev.seasonPass);
          return { ...sp, xp: sp.xp + (succeeded ? 140 : 35 * attempts) };
        })(),
        materials: {
          ...prev.materials,
          enchantPowder: powder,
          arcaneDust,
          ancientFragment,
        },
      };
    });
  };

  const handleEvolveItem = (itemId: string) => {
    setPlayer((prev) => {
      const target =
        Object.values(prev.equipment).find((x) => x?.id === itemId) ||
        prev.inventory.find((x) => x.id === itemId);
      const curEvo = target?.evolutionTier ?? 0;
      if (!target || target.upgradeLevel < MAX_ITEM_UPGRADE || curEvo >= MAX_ITEM_EVOLUTION) {
        return prev;
      }
      const cost = getItemEvolutionCost(target, prev.difficulty, prev.customDifficulty);
      if (
        prev.gold < cost.gold ||
        prev.materials.enchantPowder < cost.powder ||
        prev.materials.ironOre < cost.ironOre ||
        prev.materials.ancientFragment < cost.ancientFragment ||
        prev.materials.arcaneDust < cost.arcaneDust ||
        (prev.astralEssence ?? 0) < cost.astralEssence
      ) {
        return prev;
      }

      const preservesLevel = curEvo >= CLASSIC_EVOLUTION_CAP;
      const nextEvo = curEvo + 1;
      const nextRank = getEvolutionRankInfo(nextEvo);
      sound.playLevelUp();
      pushLog(
        preservesLevel
          ? `✨ ${nextRank.label} Evrim! ${target.name} → ★${nextEvo} (+${target.upgradeLevel} KORUNDU!)`
          : `Kademe Yükseltildi: ${target.name} → ★${nextEvo} Kademe ${nextEvo + 1}! (+0'dan tekrar yükseltebilirsin)`
      );
      return {
        ...updateItemAnywhere(prev, itemId, (it) => ({
          ...it,
          upgradeLevel: preservesLevel ? it.upgradeLevel : 0,
          evolutionTier: nextEvo,
          sellPrice: Math.round(it.sellPrice * 1.45),
        })),
        gold: prev.gold - cost.gold,
        astralEssence: (prev.astralEssence ?? 0) - cost.astralEssence,
        materials: {
          ...prev.materials,
          enchantPowder: prev.materials.enchantPowder - cost.powder,
          ironOre: prev.materials.ironOre - cost.ironOre,
          ancientFragment: prev.materials.ancientFragment - cost.ancientFragment,
          arcaneDust: prev.materials.arcaneDust - cost.arcaneDust,
        },
      };
    });
  };

  const handleUpgradeTalisman = (id: TalismanId, steps: number) => {
    setPlayer((prev) => {
      const def = TALISMAN_DEFS[id];
      const current = prev.talismans ?? {};
      const curLv = current[id] ?? 0;
      const pCnt = prev.talismanPrestige?.[id] ?? 0;
      const { cost, actualSteps } = getBulkRelicUpgradeCost(def, curLv, steps, TALISMAN_MAX_LEVEL, pCnt);
      if (actualSteps <= 0 || prev.gold < cost) return prev;
      const nextLv = curLv + actualSteps;
      sound.playFuse();
      if (curLv === 0 && pCnt === 0) {
        pushLog(`Yeni Tılsım kazanıldı: ${def.name} (+1)!`);
      } else {
        pushLog(`${def.name} yükseltildi: +${curLv} → +${nextLv}!`);
      }
      return {
        ...prev,
        gold: prev.gold - cost,
        talismans: { ...current, [id]: nextLv },
      };
    });
  };

  const handlePrestigeTalisman = (id: TalismanId) => {
    setPlayer((prev) => {
      const def = TALISMAN_DEFS[id];
      const curLv = prev.talismans?.[id] ?? 0;
      const pCnt = prev.talismanPrestige?.[id] ?? 0;
      if (curLv < TALISMAN_MAX_LEVEL) return prev;
      const cost = getRelicPrestigeCost(def, pCnt);
      if (prev.gold < cost) return prev;
      const nextP = pCnt + 1;
      sound.playLevelUp();
      pushLog(`✨ ${def.name} PRESTİJ ATLA! ★${pCnt} → ★${nextP} (Kalıcı ×${Math.pow(1.45, nextP).toFixed(2)} güç!)`);
      return {
        ...prev,
        gold: prev.gold - cost,
        talismans: { ...(prev.talismans ?? {}), [id]: 1 },
        talismanPrestige: { ...(prev.talismanPrestige ?? {}), [id]: nextP },
      };
    });
  };

  const handleUpgradeSebnem = (id: SebnemId, steps: number) => {
    setPlayer((prev) => {
      const def = SEBNEM_DEFS[id];
      const current = prev.sebnemler ?? {};
      const curLv = current[id] ?? 0;
      const pCnt = prev.sebnemPrestige?.[id] ?? 0;
      const { cost, actualSteps } = getBulkRelicUpgradeCost(def, curLv, steps, SEBNEM_MAX_LEVEL, pCnt);
      if (actualSteps <= 0 || prev.gold < cost) return prev;
      const nextLv = curLv + actualSteps;
      sound.playFuse();
      if (curLv === 0 && pCnt === 0) {
        pushLog(`Yeni Şebnem aktif edildi: ${def.name} (+1)!`);
      } else {
        pushLog(`${def.name} yükseltildi: +${curLv} → +${nextLv}!`);
      }
      return {
        ...prev,
        gold: prev.gold - cost,
        sebnemler: { ...current, [id]: nextLv },
      };
    });
  };

  const handlePrestigeSebnem = (id: SebnemId) => {
    setPlayer((prev) => {
      const def = SEBNEM_DEFS[id];
      const curLv = prev.sebnemler?.[id] ?? 0;
      const pCnt = prev.sebnemPrestige?.[id] ?? 0;
      if (curLv < SEBNEM_MAX_LEVEL) return prev;
      const cost = getRelicPrestigeCost(def, pCnt);
      if (prev.gold < cost) return prev;
      const nextP = pCnt + 1;
      sound.playLevelUp();
      pushLog(`✨ ${def.name} PRESTİJ ATLA! ★${pCnt} → ★${nextP} (Kalıcı ×${Math.pow(1.45, nextP).toFixed(2)} güç!)`);
      return {
        ...prev,
        gold: prev.gold - cost,
        sebnemler: { ...(prev.sebnemler ?? {}), [id]: 1 },
        sebnemPrestige: { ...(prev.sebnemPrestige ?? {}), [id]: nextP },
      };
    });
  };

  const handleUpgradeAllTalismans = () => {
    const snap = playerRef.current;
    let simGold = snap.gold;
    const simMap = { ...(snap.talismans ?? {}) };
    const pMap = snap.talismanPrestige ?? {};
    let totalLevels = 0;
    let safety = 0;

    while (safety < 600) {
      safety += 1;
      let bestId: TalismanId | null = null;
      let bestCost = Infinity;
      let bestLv = Infinity;
      for (const id of TALISMAN_ORDER) {
        const lv = simMap[id] ?? 0;
        if (lv >= TALISMAN_MAX_LEVEL) continue;
        const { cost, actualSteps } = getBulkRelicUpgradeCost(
          TALISMAN_DEFS[id],
          lv,
          1,
          TALISMAN_MAX_LEVEL,
          pMap[id] ?? 0
        );
        if (actualSteps > 0 && cost <= simGold && (cost < bestCost || (cost === bestCost && lv < bestLv))) {
          bestId = id;
          bestCost = cost;
          bestLv = lv;
        }
      }
      if (!bestId) break;
      simGold -= bestCost;
      simMap[bestId] = (simMap[bestId] ?? 0) + 1;
      totalLevels += 1;
    }

    if (totalLevels === 0) {
      pushLog('Altının herhangi bir tılsımı yükseltmeye yetmiyor veya hepsi +99.');
      return;
    }

    setPlayer((p) => {
      let gold = p.gold;
      const nextMap = { ...(p.talismans ?? {}) };
      const curP = p.talismanPrestige ?? {};
      let applied = 0;
      let guard = 0;
      while (guard < 600) {
        guard += 1;
        let bestId: TalismanId | null = null;
        let bestCost = Infinity;
        let bestLv = Infinity;
        for (const id of TALISMAN_ORDER) {
          const lv = nextMap[id] ?? 0;
          if (lv >= TALISMAN_MAX_LEVEL) continue;
          const { cost, actualSteps } = getBulkRelicUpgradeCost(
            TALISMAN_DEFS[id],
            lv,
            1,
            TALISMAN_MAX_LEVEL,
            curP[id] ?? 0
          );
          if (actualSteps > 0 && cost <= gold && (cost < bestCost || (cost === bestCost && lv < bestLv))) {
            bestId = id;
            bestCost = cost;
            bestLv = lv;
          }
        }
        if (!bestId) break;
        gold -= bestCost;
        nextMap[bestId] = (nextMap[bestId] ?? 0) + 1;
        applied += 1;
      }
      if (applied === 0) return p;
      return { ...p, gold, talismans: nextMap };
    });
    sound.playFuse();
    pushLog(`✨ Tüm Tılsımlar yükseltildi: toplam +${totalLevels} seviye eklendi!`);
  };

  const handleUpgradeAllSebnemler = () => {
    const snap = playerRef.current;
    let simGold = snap.gold;
    const simMap = { ...(snap.sebnemler ?? {}) };
    const pMap = snap.sebnemPrestige ?? {};
    let totalLevels = 0;
    let safety = 0;

    while (safety < 600) {
      safety += 1;
      let bestId: SebnemId | null = null;
      let bestCost = Infinity;
      let bestLv = Infinity;
      for (const id of SEBNEM_ORDER) {
        const lv = simMap[id] ?? 0;
        if (lv >= SEBNEM_MAX_LEVEL) continue;
        const { cost, actualSteps } = getBulkRelicUpgradeCost(
          SEBNEM_DEFS[id],
          lv,
          1,
          SEBNEM_MAX_LEVEL,
          pMap[id] ?? 0
        );
        if (actualSteps > 0 && cost <= simGold && (cost < bestCost || (cost === bestCost && lv < bestLv))) {
          bestId = id;
          bestCost = cost;
          bestLv = lv;
        }
      }
      if (!bestId) break;
      simGold -= bestCost;
      simMap[bestId] = (simMap[bestId] ?? 0) + 1;
      totalLevels += 1;
    }

    if (totalLevels === 0) {
      pushLog('Altının herhangi bir şebnemi yükseltmeye yetmiyor veya hepsi +99.');
      return;
    }

    setPlayer((p) => {
      let gold = p.gold;
      const nextMap = { ...(p.sebnemler ?? {}) };
      const curP = p.sebnemPrestige ?? {};
      let applied = 0;
      let guard = 0;
      while (guard < 600) {
        guard += 1;
        let bestId: SebnemId | null = null;
        let bestCost = Infinity;
        let bestLv = Infinity;
        for (const id of SEBNEM_ORDER) {
          const lv = nextMap[id] ?? 0;
          if (lv >= SEBNEM_MAX_LEVEL) continue;
          const { cost, actualSteps } = getBulkRelicUpgradeCost(
            SEBNEM_DEFS[id],
            lv,
            1,
            SEBNEM_MAX_LEVEL,
            curP[id] ?? 0
          );
          if (actualSteps > 0 && cost <= gold && (cost < bestCost || (cost === bestCost && lv < bestLv))) {
            bestId = id;
            bestCost = cost;
            bestLv = lv;
          }
        }
        if (!bestId) break;
        gold -= bestCost;
        nextMap[bestId] = (nextMap[bestId] ?? 0) + 1;
        applied += 1;
      }
      if (applied === 0) return p;
      return { ...p, gold, sebnemler: nextMap };
    });
    sound.playFuse();
    pushLog(`🧪 Tüm Şebnemler yükseltildi: toplam +${totalLevels} seviye eklendi!`);
  };

  const handlePrestigeAllTalismans = () => {
    const snap = playerRef.current;
    let simGold = snap.gold;
    const simLv = { ...(snap.talismans ?? {}) };
    const simP = { ...(snap.talismanPrestige ?? {}) };
    let count = 0;

    for (const id of TALISMAN_ORDER) {
      if ((simLv[id] ?? 0) < TALISMAN_MAX_LEVEL) continue;
      const cost = getRelicPrestigeCost(TALISMAN_DEFS[id], simP[id] ?? 0);
      if (simGold < cost) continue;
      simGold -= cost;
      simLv[id] = 1;
      simP[id] = (simP[id] ?? 0) + 1;
      count += 1;
    }

    if (count === 0) {
      pushLog('Prestijlenebilir (+99 ve yeterli altınlı) tılsım bulunamadı.');
      return;
    }

    setPlayer((p) => {
      let gold = p.gold;
      const nextLv = { ...(p.talismans ?? {}) };
      const nextP = { ...(p.talismanPrestige ?? {}) };
      let applied = 0;
      for (const id of TALISMAN_ORDER) {
        if ((nextLv[id] ?? 0) < TALISMAN_MAX_LEVEL) continue;
        const cost = getRelicPrestigeCost(TALISMAN_DEFS[id], nextP[id] ?? 0);
        if (gold < cost) continue;
        gold -= cost;
        nextLv[id] = 1;
        nextP[id] = (nextP[id] ?? 0) + 1;
        applied += 1;
      }
      if (applied === 0) return p;
      return { ...p, gold, talismans: nextLv, talismanPrestige: nextP };
    });
    sound.playLevelUp();
    pushLog(`✨ Toplu Tılsım Prestiji: ${count} tılsım ★ yükseltildi!`);
  };

  const handlePrestigeAllSebnemler = () => {
    const snap = playerRef.current;
    let simGold = snap.gold;
    const simLv = { ...(snap.sebnemler ?? {}) };
    const simP = { ...(snap.sebnemPrestige ?? {}) };
    let count = 0;

    for (const id of SEBNEM_ORDER) {
      if ((simLv[id] ?? 0) < SEBNEM_MAX_LEVEL) continue;
      const cost = getRelicPrestigeCost(SEBNEM_DEFS[id], simP[id] ?? 0);
      if (simGold < cost) continue;
      simGold -= cost;
      simLv[id] = 1;
      simP[id] = (simP[id] ?? 0) + 1;
      count += 1;
    }

    if (count === 0) {
      pushLog('Prestijlenebilir (+99 ve yeterli altınlı) şebnem bulunamadı.');
      return;
    }

    setPlayer((p) => {
      let gold = p.gold;
      const nextLv = { ...(p.sebnemler ?? {}) };
      const nextP = { ...(p.sebnemPrestige ?? {}) };
      let applied = 0;
      for (const id of SEBNEM_ORDER) {
        if ((nextLv[id] ?? 0) < SEBNEM_MAX_LEVEL) continue;
        const cost = getRelicPrestigeCost(SEBNEM_DEFS[id], nextP[id] ?? 0);
        if (gold < cost) continue;
        gold -= cost;
        nextLv[id] = 1;
        nextP[id] = (nextP[id] ?? 0) + 1;
        applied += 1;
      }
      if (applied === 0) return p;
      return { ...p, gold, sebnemler: nextLv, sebnemPrestige: nextP };
    });
    sound.playLevelUp();
    pushLog(`🧪 Toplu Şebnem Prestiji: ${count} şebnem ★ yükseltildi!`);
  };

  const handleAutoSocketBestEquipped = () => {
    const snap = playerRef.current;
    const scoreStone = (st: Stone) =>
      (st.tier ?? 1) * 1000 +
      (st.blessLevel ?? 0) * 120 +
      (st.kind === 'hybrid' ? 400 : st.kind === 'rune' ? 300 : 0) +
      (st.statValue ?? 0);

    const available = [...snap.stones].sort((a, b) => scoreStone(b) - scoreStone(a));
    if (available.length === 0) {
      pushLog('Çantanda takılabilecek hiç taş yok.');
      return;
    }

    let emptyCount = 0;
    for (const slot of ALL_EQUIP_SLOTS) {
      const it = snap.equipment[slot];
      if (!it) continue;
      emptyCount += it.sockets.filter((s) => s === null).length;
    }
    if (emptyCount === 0) {
      pushLog('Kuşanılı tüm eşyaların taş yuvaları zaten dolu.');
      return;
    }

    const toPlace = Math.min(emptyCount, available.length);
    setPlayer((p) => {
      const pool = [...p.stones].sort((a, b) => scoreStone(b) - scoreStone(a));
      const nextEq = { ...p.equipment };
      let filled = 0;
      for (const slot of ALL_EQUIP_SLOTS) {
        const it = nextEq[slot];
        if (!it || pool.length === 0) continue;
        if (!it.sockets.some((s) => s === null)) continue;
        const nextSockets = [...it.sockets];
        for (let idx = 0; idx < nextSockets.length && pool.length > 0; idx++) {
          if (nextSockets[idx] !== null) continue;
          const best = pool.shift();
          if (best) {
            nextSockets[idx] = best;
            filled += 1;
          }
        }
        nextEq[slot] = { ...it, sockets: nextSockets };
      }
      if (filled === 0) return p;
      return { ...p, equipment: nextEq, stones: pool };
    });
    sound.playFuse();
    pushLog(`💎 En İyi Taşlar Takıldı: Kuşanılı ekipmanlardaki ${toPlace} boş yuva dolduruldu!`);
  };

  const handleToggleAutoEquipBest = () => {
    setPlayer((prev) => {
      const next = !prev.autoEquipBest;
      pushLog(`Oto En İyilerini Kuşan: ${next ? 'AÇIK' : 'KAPALI'}`);
      return { ...prev, autoEquipBest: next };
    });
  };

  const handleToggleAutoRule = (key: 'autoFuseStones' | 'autoPolishGear') => {
    setPlayer((prev) => {
      const cur = prev.autoRules ?? {
        autoPotionOnBossHpPct: 0,
        autoFilterBagPct: 0,
        autoRetreatOnDeath: false,
      };
      const nextVal = !cur[key];
      pushLog(`${key === 'autoFuseStones' ? 'Oto Taş Birleştir' : 'Oto Eşya Parlat'}: ${nextVal ? 'AÇIK' : 'KAPALI'}`);
      return { ...prev, autoRules: { ...cur, [key]: nextVal } };
    });
  };

  const handleToggleAffixLock = (itemId: string, affixId: string) => {
    setPlayer((prev) =>
      updateItemAnywhere(prev, itemId, (it) => ({
        ...it,
        affixes: it.affixes.map((a) =>
          a.id === affixId ? { ...a, locked: !a.locked } : a
        ),
      }))
    );
  };

  const handleEnchantAddOrReroll = (itemId: string, mode: 'add' | 'reroll') => {
    setPlayer((prev) => {
      const target =
        Object.values(prev.equipment).find((x) => x?.id === itemId) ||
        prev.inventory.find((x) => x.id === itemId);
      if (!target) return prev;
      const baseGoldCost = 110 + target.itemLevel * 8;
      const basePowderCost = 2;
      const lockedCount = mode === 'reroll' ? target.affixes.filter((a) => a.locked).length : 0;
      const goldCost = Math.round(baseGoldCost * (1 + lockedCount * 0.85));
      const powderCost = basePowderCost + lockedCount * 2;
      const maxAffixes = getMaxAffixesForRarity(target.rarity);
      if (prev.gold < goldCost || prev.materials.enchantPowder < powderCost) return prev;
      if (mode === 'add' && target.affixes.length >= maxAffixes) return prev;
      if (mode === 'reroll' && lockedCount >= target.affixes.length) return prev;

      sound.playSkill();
      return {
        ...updateItemAnywhere(prev, itemId, (it) => {
          if (mode === 'add') {
            return {
              ...it,
              affixes: [
                ...it.affixes,
                rollSingleAffix(prev.heroClass, it.itemLevel, it.rarity, undefined, true),
              ],
            };
          }
          return {
            ...it,
            affixes: it.affixes.map((a) =>
              a.locked
                ? a
                : rollSingleAffix(prev.heroClass, it.itemLevel, it.rarity, undefined, true)
            ),
          };
        }),
        gold: prev.gold - goldCost,
        materials: {
          ...prev.materials,
          enchantPowder: prev.materials.enchantPowder - powderCost,
        },
      };
    });
  };

  const handleCraftItem = (slot: EquipSlot, rarity: Exclude<Rarity, 'common'>) => {
    setPlayer((prev) => {
      const recipe = CRAFT_RECIPES[rarity];
      if (prev.gold < recipe.gold) return prev;
      for (const [mat, qty] of Object.entries(recipe.materials)) {
        if (prev.materials[mat as MaterialId] < (qty || 0)) return prev;
      }

      const nextMats = { ...prev.materials };
      for (const [mat, qty] of Object.entries(recipe.materials)) {
        nextMats[mat as MaterialId] -= qty || 0;
      }

      const crafted = generateItem(prev.heroClass, Math.max(prev.highestFloor, prev.level), {
        forcedSlot: slot,
        forcedRarity: rarity,
        prestige: prev.prestige,
        playerLevel: prev.level,
        dungeonTier: prev.dungeonTier ?? 0,
      });

      sound.playFuse();
      pushLog(
        `Üretim tamamlandı: ${crafted.name} (${RARITY_META[rarity].label} ${SLOT_LABELS[slot]})!`
      );

      return {
        ...prev,
        gold: prev.gold - recipe.gold,
        materials: nextMats,
        inventory: trimInventorySafely([crafted, ...prev.inventory], getPlayerMaxInventory(prev)),
      };
    });
  };

  const handleFuseStones = (sample: Stone, max = false) => {
    if (sample.tier >= 6) return;
    setPlayer((prev) => {
      const matching = prev.stones.filter(
        (s) =>
          s.kind === sample.kind &&
          s.tier === sample.tier &&
          (s.specialAbility || '') === (sample.specialAbility || '') &&
          (s.runeLevel ?? 1) === (sample.runeLevel ?? 1) &&
          (s.blessLevel ?? 0) === (sample.blessLevel ?? 0)
      );
      const pairs = max ? Math.floor(matching.length / 2) : matching.length >= 2 ? 1 : 0;
      if (pairs <= 0) return prev;

      const removeIds = new Set<string>();
      const added: Stone[] = [];
      for (let i = 0; i < pairs; i++) {
        removeIds.add(matching[i * 2].id);
        removeIds.add(matching[i * 2 + 1].id);
        added.push(
          buildStoneByKindAndTier(
            sample.kind,
            (sample.tier + 1) as 1 | 2 | 3 | 4 | 5 | 6,
            sample.specialAbility
          )
        );
      }

      sound.playFuse();
      pushLog(
        pairs === 1
          ? `Taş birleştirildi: 2x ${sample.name} → ${added[0].name}!`
          : `Toplu birleştirme: ${pairs * 2}x ${sample.name} → ${pairs}x ${added[0].name}!`
      );
      return {
        ...prev,
        stones: [...added, ...prev.stones.filter((s) => !removeIds.has(s.id))],
        bountyQuests: advanceBounties(prev.bountyQuests, 'fuse', pairs),
      };
    });
  };

  const handleFuseAllStones = () => {
    setPlayer((prev) => {
      let currentStones = [...prev.stones];
      let fusedCount = 0;

      for (let tier = 1; tier <= 5; tier++) {
        const groups = new Map<string, Stone[]>();
        for (const s of currentStones) {
          if (s.tier !== tier) continue;
          const key = `${s.kind}-${s.specialAbility || 'none'}`;
          const arr = groups.get(key) || [];
          arr.push(s);
          groups.set(key, arr);
        }

        const toRemove = new Set<string>();
        const toAdd: Stone[] = [];
        for (const arr of groups.values()) {
          while (arr.length >= 2) {
            const s1 = arr.pop()!;
            const s2 = arr.pop()!;
            toRemove.add(s1.id);
            toRemove.add(s2.id);
            toAdd.push(
              buildStoneByKindAndTier(
                s1.kind,
                (tier + 1) as 1 | 2 | 3 | 4 | 5 | 6,
                s1.specialAbility
              )
            );
            fusedCount += 1;
          }
        }
        if (toRemove.size > 0) {
          currentStones = [...toAdd, ...currentStones.filter((s) => !toRemove.has(s.id))];
        }
      }

      if (fusedCount === 0) return prev;
      sound.playFuse();
      pushLog(`Toplu birleştirme tamamlandı (${fusedCount} birleşme)!`);
      return {
        ...prev,
        stones: currentStones,
        bountyQuests: advanceBounties(prev.bountyQuests, 'fuse', fusedCount),
      };
    });
  };

  const handleSocketStone = (itemId: string, socketIdx: number, stoneId: string) => {
    setPlayer((prev) => {
      const stone = prev.stones.find((s) => s.id === stoneId);
      if (!stone) return prev;
      const target =
        Object.values(prev.equipment).find((x) => x?.id === itemId) ||
        prev.inventory.find((x) => x.id === itemId);
      if (!target || target.sockets[socketIdx] !== null) return prev;

      sound.playLoot();
      return {
        ...updateItemAnywhere(prev, itemId, (it) => {
          const nextSockets = [...it.sockets];
          nextSockets[socketIdx] = stone;
          return { ...it, sockets: nextSockets };
        }),
        stones: prev.stones.filter((s) => s.id !== stoneId),
      };
    });
  };

  const handleUnsocketStone = (itemId: string, socketIdx: number) => {
    setPlayer((prev) => {
      const target =
        Object.values(prev.equipment).find((x) => x?.id === itemId) ||
        prev.inventory.find((x) => x.id === itemId);
      const removed = target?.sockets[socketIdx];
      if (!removed) return prev;

      return {
        ...updateItemAnywhere(prev, itemId, (it) => {
          const nextSockets = [...it.sockets];
          nextSockets[socketIdx] = null;
          return { ...it, sockets: nextSockets };
        }),
        stones: [removed, ...prev.stones],
      };
    });
  };

  const handleModifyAffixWithStone = (itemId: string, affixId: string, stoneId: string) => {
    setPlayer((prev) => {
      const stone = prev.stones.find((s) => s.id === stoneId);
      if (!stone || !stone.stat) return prev;

      sound.playFuse();
      const updated = updateItemAnywhere(prev, itemId, (it) => ({
        ...it,
        affixes: it.affixes.map((afx) => {
          if (afx.id !== affixId) return afx;
          const rolled = rollSingleAffix(prev.heroClass, it.itemLevel, stone.rarity, stone.stat, true);
          return {
            ...rolled,
            value: Number(Math.max(rolled.value, stone.statValue || 2).toFixed(1)),
          };
        }),
      }));

      pushLog(
        `${stone.name} kullanılarak ekipman niteliği ${STAT_LABELS[stone.stat].label} özelliğine dönüştürüldü.`
      );

      return {
        ...updated,
        stones: prev.stones.filter((s) => s.id !== stoneId),
      };
    });
  };

  // === Deep Progression Handlers ===
  const handleBlessStone = (stoneId: string, max = false) => {
    setPlayer((prev) => {
      const st = prev.stones.find((s) => s.id === stoneId);
      if (!st || st.kind === 'rune' || (st.blessLevel ?? 0) >= MAX_STONE_BLESS) return prev;
      let tempSt = st;
      let gold = prev.gold;
      let powder = prev.materials.enchantPowder;
      let frag = prev.materials.ancientFragment;
      let steps = 0;
      const limit = max ? MAX_STONE_BLESS : 1;

      while (steps < limit && (tempSt.blessLevel ?? 0) < MAX_STONE_BLESS) {
        const cost = getStoneBlessCost(tempSt);
        if (gold < cost.gold || powder < cost.powder || frag < cost.fragment) break;
        gold -= cost.gold;
        powder -= cost.powder;
        frag -= cost.fragment;
        tempSt = { ...tempSt, blessLevel: (tempSt.blessLevel ?? 0) + 1 };
        steps += 1;
      }

      if (steps === 0) return prev;
      const nextBless = tempSt.blessLevel ?? 0;
      sound.playFuse();
      pushLog(`${st.name} kutsandı! (${STONE_BLESS_LABELS[nextBless]} · +%${nextBless * 12} güç)`);
      return {
        ...prev,
        gold,
        materials: {
          ...prev.materials,
          enchantPowder: powder,
          ancientFragment: frag,
        },
        stones: prev.stones.map((s) => (s.id === stoneId ? tempSt : s)),
      };
    });
  };

  const handleSynthesizeHybrid = (stoneIdA: string, stoneIdB: string) => {
    setPlayer((prev) => {
      const sA = prev.stones.find((s) => s.id === stoneIdA);
      const sB = prev.stones.find((s) => s.id === stoneIdB);
      if (!sA || !sB || !canSynthesizeHybrid(sA, sB)) return prev;
      const isHybridMerge = sA.kind === 'hybrid' && sB.kind === 'hybrid';
      const mergeTier = isHybridMerge ? Math.max(sA.tier, sB.tier) : 6;
      const goldCost = isHybridMerge ? Math.round(65_000 * Math.pow(1.35, Math.min(mergeTier - 7, 25))) : 45_000;
      const fragCost = isHybridMerge ? Math.max(6, 6 + (mergeTier - 7) * 2) : 5;
      if (prev.gold < goldCost || prev.materials.ancientFragment < fragCost) return prev;
      const hybrid = buildHybridStone(sA, sB);
      sound.playLevelUp();
      triggerLootFlash('mythic');
      pushLog(`✨ ${isHybridMerge ? `Melez + Melez Birleşti → K${hybrid.tier}` : 'Melez K7 Taşı Sentezlendi'}: ${hybrid.name}!`);
      return {
        ...prev,
        gold: prev.gold - goldCost,
        materials: {
          ...prev.materials,
          ancientFragment: prev.materials.ancientFragment - fragCost,
        },
        stones: [
          hybrid,
          ...prev.stones.filter((s) => s.id !== stoneIdA && s.id !== stoneIdB),
        ].slice(0, getPlayerMaxStones(prev)),
      };
    });
  };

  const handleEvolveRune = (sampleStone: Stone) => {
    setPlayer((prev) => {
      const curLv = sampleStone.runeLevel ?? 1;
      if (sampleStone.kind !== 'rune' || !sampleStone.specialAbility || curLv >= MAX_RUNE_LEVEL) {
        return prev;
      }
      const matches = prev.stones.filter(
        (s) =>
          s.kind === 'rune' &&
          s.specialAbility === sampleStone.specialAbility &&
          (s.runeLevel ?? 1) === curLv
      );
      if (matches.length < 2) return prev;
      const goldCost = curLv === 1 ? 25_000 : 75_000;
      const fragCost = curLv === 1 ? 3 : 6;
      if (prev.gold < goldCost || prev.materials.ancientFragment < fragCost) return prev;
      const removeIds = new Set([matches[0].id, matches[1].id]);
      const evolved: Stone = {
        ...matches[0],
        id: `rune-ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        runeLevel: curLv + 1,
        rarity: curLv + 1 >= 3 ? 'mythic' : 'legendary',
      };
      sound.playFuse();
      pushLog(`Rün evrimleşti! ${evolved.name} (Rün ${curLv + 1 === 3 ? 'III' : 'II'})`);
      return {
        ...prev,
        gold: prev.gold - goldCost,
        materials: {
          ...prev.materials,
          ancientFragment: prev.materials.ancientFragment - fragCost,
        },
        stones: [evolved, ...prev.stones.filter((s) => !removeIds.has(s.id))].slice(0, getPlayerMaxStones(prev)),
      };
    });
  };

  const handleEvolveAllRunes = () => {
    setPlayer((prev) => {
      let current = [...prev.stones];
      let gold = prev.gold;
      let frag = prev.materials.ancientFragment;
      let count = 0;

      for (let lv = 1; lv < MAX_RUNE_LEVEL; lv++) {
        const goldCost = lv === 1 ? 25_000 : 75_000;
        const fragCost = lv === 1 ? 3 : 6;
        const groups = new Map<string, Stone[]>();
        for (const s of current) {
          if (s.kind !== 'rune' || !s.specialAbility || (s.runeLevel ?? 1) !== lv) continue;
          const arr = groups.get(s.specialAbility) ?? [];
          arr.push(s);
          groups.set(s.specialAbility, arr);
        }
        const toRemove = new Set<string>();
        const toAdd: Stone[] = [];
        for (const arr of groups.values()) {
          while (arr.length >= 2 && gold >= goldCost && frag >= fragCost) {
            const s1 = arr.pop()!;
            const s2 = arr.pop()!;
            toRemove.add(s1.id);
            toRemove.add(s2.id);
            gold -= goldCost;
            frag -= fragCost;
            toAdd.push({
              ...s1,
              id: `rune-ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${count}`,
              runeLevel: lv + 1,
              rarity: lv + 1 >= 3 ? 'mythic' : 'legendary',
            });
            count += 1;
          }
        }
        if (toRemove.size > 0) {
          current = [...toAdd, ...current.filter((s) => !toRemove.has(s.id))];
        }
      }

      if (count === 0) return prev;
      sound.playLevelUp();
      pushLog(`🔥 Tüm Rünler tek tıkla evrimleşti (${count} evrim)!`);
      return {
        ...prev,
        gold,
        materials: { ...prev.materials, ancientFragment: frag },
        stones: current.slice(0, getPlayerMaxStones(prev)),
      };
    });
  };

  const handlePolishItem = (itemId: string, max = false) => {
    setPlayer((prev) => {
      const target =
        Object.values(prev.equipment).find((x) => x?.id === itemId) ||
        prev.inventory.find((x) => x.id === itemId);
      if (!target || (target.qualityPct ?? 100) >= 120) return prev;
      const mult = getDifficultyCostMult(prev.difficulty, prev.customDifficulty?.upgradeCostMult);
      let tempIt = target;
      let gold = prev.gold;
      let ore = prev.materials.ironOre;
      let steps = 0;
      const limit = max ? 20 : 1;

      while (steps < limit && (tempIt.qualityPct ?? 100) < 120) {
        const cost = getPolishCost(tempIt, mult);
        if (gold < cost.gold || ore < cost.ironOre) break;
        gold -= cost.gold;
        ore -= cost.ironOre;
        tempIt = { ...tempIt, qualityPct: Math.min(120, (tempIt.qualityPct ?? 100) + 5) };
        steps += 1;
      }

      if (steps === 0) return prev;
      const nextQ = tempIt.qualityPct ?? 100;
      sound.playFuse();
      pushLog(`${target.name} parlatıldı! Kalite: %${nextQ}`);
      return {
        ...updateItemAnywhere(prev, itemId, () => tempIt),
        gold,
        materials: { ...prev.materials, ironOre: ore },
      };
    });
  };

  const handleDrillSocket = (itemId: string) => {
    setPlayer((prev) => {
      const target =
        Object.values(prev.equipment).find((x) => x?.id === itemId) ||
        prev.inventory.find((x) => x.id === itemId);
      if (!target || target.maxSockets >= MAX_SOCKETS_LIMIT) return prev;
      const cost = getDrillSocketCost(target, getDifficultyCostMult(prev.difficulty, prev.customDifficulty?.upgradeCostMult));
      if (
        prev.gold < cost.gold ||
        prev.materials.ancientFragment < cost.ancientFragment ||
        prev.materials.arcaneDust < cost.arcaneDust
      ) {
        return prev;
      }
      sound.playFuse();
      pushLog(`${target.name} üzerine yeni taş yuvası açıldı! (${target.maxSockets + 1}/${MAX_SOCKETS_LIMIT})`);
      return {
        ...updateItemAnywhere(prev, itemId, (it) => ({
          ...it,
          maxSockets: it.maxSockets + 1,
          sockets: [...it.sockets, null],
        })),
        gold: prev.gold - cost.gold,
        materials: {
          ...prev.materials,
          ancientFragment: prev.materials.ancientFragment - cost.ancientFragment,
          arcaneDust: prev.materials.arcaneDust - cost.arcaneDust,
        },
      };
    });
  };

  const handleRerollSetSeal = (itemId: string) => {
    setPlayer((prev) => {
      const target =
        Object.values(prev.equipment).find((x) => x?.id === itemId) ||
        prev.inventory.find((x) => x.id === itemId);
      if (!target || target.rarity === 'common') return prev;
      const cost = getSetSealCost(target, getDifficultyCostMult(prev.difficulty, prev.customDifficulty?.upgradeCostMult));
      if (
        prev.gold < cost.gold ||
        prev.materials.enchantPowder < cost.enchantPowder ||
        prev.materials.ancientFragment < cost.ancientFragment
      ) {
        return prev;
      }
      const candidates = ITEM_SET_ORDER.filter((s) => s !== target.setId);
      const nextSet: ItemSetId = candidates[Math.floor(Math.random() * candidates.length)];
      sound.playFuse();
      pushLog(`${target.name} set mührü değişti: ${ITEM_SET_META[nextSet].name}!`);
      return {
        ...updateItemAnywhere(prev, itemId, (it) => ({ ...it, setId: nextSet })),
        gold: prev.gold - cost.gold,
        materials: {
          ...prev.materials,
          enchantPowder: prev.materials.enchantPowder - cost.enchantPowder,
          ancientFragment: prev.materials.ancientFragment - cost.ancientFragment,
        },
      };
    });
  };

  const handleTransferItem = (sourceId: string, targetId: string) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    setPlayer((prev) => {
      const findItem = (id: string) =>
        Object.values(prev.equipment).find((x) => x?.id === id) ||
        prev.inventory.find((x) => x.id === id) ||
        null;
      const src = findItem(sourceId);
      const tgt = findItem(targetId);
      if (!src || !tgt || src.slot !== tgt.slot) return prev;
      const cost = getTransferCost(src, getDifficultyCostMult(prev.difficulty, prev.customDifficulty?.upgradeCostMult));
      if (
        prev.gold < cost.gold ||
        prev.materials.enchantPowder < cost.enchantPowder ||
        prev.materials.arcaneDust < cost.arcaneDust
      ) {
        return prev;
      }

      const srcStones = src.sockets.filter((s): s is Stone => s !== null);
      const tgtExisting = tgt.sockets.filter((s): s is Stone => s !== null);
      const nextMaxSockets = Math.min(10, Math.max(tgt.maxSockets, src.maxSockets));
      const nextSockets: Array<Stone | null> = Array(nextMaxSockets).fill(null);
      const returnedStones: Stone[] = [];
      let writeIdx = 0;
      for (const st of [...srcStones, ...tgtExisting]) {
        if (writeIdx < nextMaxSockets) {
          nextSockets[writeIdx++] = st;
        } else {
          returnedStones.push(st);
        }
      }

      let updated = updateItemAnywhere(prev, targetId, (it) => ({
        ...it,
        upgradeLevel: Math.max(it.upgradeLevel, src.upgradeLevel),
        evolutionTier: Math.max(it.evolutionTier ?? 0, src.evolutionTier ?? 0),
        honePity: Math.max(it.honePity ?? 0, src.honePity ?? 0),
        maxSockets: nextMaxSockets,
        sockets: nextSockets,
      }));
      updated = updateItemAnywhere(updated, sourceId, (it) => ({
        ...it,
        upgradeLevel: 0,
        evolutionTier: 0,
        honePity: 0,
        sockets: Array(it.maxSockets).fill(null),
      }));
      sound.playLevelUp();
      pushLog(
        `Aktarım tamamlandı: ${src.name} gelişimi → ${tgt.name} eşyasına taşındı!${
          returnedStones.length > 0 ? ` (${returnedStones.length} taş çantaya döndü)` : ''
        }`
      );
      return {
        ...updated,
        gold: prev.gold - cost.gold,
        stones: [...returnedStones, ...prev.stones].slice(0, getPlayerMaxStones(prev)),
        materials: {
          ...prev.materials,
          enchantPowder: prev.materials.enchantPowder - cost.enchantPowder,
          arcaneDust: prev.materials.arcaneDust - cost.arcaneDust,
        },
      };
    });
  };

  const handleUpgradeMemberRank = (memberId: string, max = false) => {
    setPlayer((prev) => {
      const m = (prev.party ?? []).find((x) => x.id === memberId);
      if (!m) return prev;
      let curRank = Math.min(MAX_COMPANION_RANK, Math.max(0, m.rank ?? 0));
      let gold = prev.gold;
      let powder = prev.materials.enchantPowder;
      let steps = 0;
      const limit = max ? MAX_COMPANION_RANK : 1;

      while (steps < limit && curRank < MAX_COMPANION_RANK) {
        const nextMeta = COMPANION_RANK_META[curRank + 1];
        if (gold < nextMeta.costGold || powder < nextMeta.costPowder) break;
        gold -= nextMeta.costGold;
        powder -= nextMeta.costPowder;
        curRank += 1;
        steps += 1;
      }

      if (steps === 0) return prev;
      sound.playLevelUp();
      pushLog(`${m.name} rütbe atladı: ${COMPANION_RANK_META[curRank].label}!`);
      return {
        ...prev,
        gold,
        materials: { ...prev.materials, enchantPowder: powder },
        party: (prev.party ?? []).map((x) => (x.id === memberId ? { ...x, rank: curRank } : x)),
      };
    });
  };

  const handleSelectSubclass = (id: SubclassId) => {
    setPlayer((prev) => {
      const unlocked = prev.level >= SUBCLASS_UNLOCK_LEVEL || (prev.charPrestige ?? 0) >= 1;
      if (!unlocked || prev.subclass === id) return prev;
      const cost = prev.subclass ? SUBCLASS_SWITCH_GOLD : 0;
      if (prev.gold < cost) return prev;
      sound.playLevelUp();
      pushLog(`Sınıf Uzmanlığı seçildi!`);
      return {
        ...prev,
        gold: prev.gold - cost,
        subclass: id,
      };
    });
  };

  const handleUpgradeConstellation = (id: ConstellationNodeId, max = false) => {
    setPlayer((prev) => {
      const pts = prev.starPoints ?? 0;
      const def = CONSTELLATION_NODES.find((n) => n.id === id);
      const curLv = prev.constellation?.[id] ?? 0;
      if (!def || pts <= 0 || curLv >= def.maxLevel) return prev;
      const take = max ? Math.min(pts, def.maxLevel - curLv) : 1;
      sound.playFuse();
      pushLog(`${def.name} yükseltildi! (Sv.${curLv + take}/${def.maxLevel})`);
      return {
        ...prev,
        starPoints: pts - take,
        constellation: { ...(prev.constellation ?? {}), [id]: curLv + take },
      };
    });
  };

  const handleToggleCurse = (id: CurseId) => {
    setPlayer((prev) => {
      const cur = new Set(prev.activeCurses ?? []);
      const enabling = !cur.has(id);
      if (enabling) cur.add(id);
      else cur.delete(id);
      const nextList = Array.from(cur);
      sound.playSkill();
      pushLog(
        `${CURSE_DEFS[id].name} ${enabling ? 'AKTİF edildi' : 'kapatıldı'}!`
      );
      return {
        ...prev,
        activeCurses: nextList,
      };
    });
  };

  const handleTriggerPrestige = () => {
    if (!floor100Cleared) return;
    const nextPrestige = player.prestige + 1;
    const newBadge = getPrestigeBadge(nextPrestige);
    const allBadges = [...player.badges, newBadge];

    // Rescue stones from player items AND all companion items
    const rescuedStones: Stone[] = [...player.stones];
    const eqItems = Object.values(player.equipment).filter((x): x is Item => x !== null);
    for (const it of [...eqItems, ...player.inventory]) {
      for (const s of it.sockets) {
        if (s) rescuedStones.push(s);
      }
    }
    const resetCompanions = (player.party ?? []).map((m) => {
      const mEq = Object.values(m.equipment).filter((x): x is Item => x !== null);
      for (const it of [...mEq, ...m.inventory]) {
        for (const s of it.sockets) {
          if (s) rescuedStones.push(s);
        }
      }
      return createEmptyPartyMember(m.heroClass, m.name);
    });

    const prevRec = player.records ?? {
      maxCritHit: 0,
      totalElitesKilled: 0,
      totalGoblinsKilled: 0,
      fastestPrestige1Sec: null,
      highestDps: 0,
    };
    const runSec = Math.max(1, Math.floor((Date.now() - (player.runStartedAt ?? Date.now())) / 1000));
    const nextFastest =
      nextPrestige === 1
        ? prevRec.fastestPrestige1Sec === null
          ? runSec
          : Math.min(prevRec.fastestPrestige1Sec, runSec)
        : prevRec.fastestPrestige1Sec;

    const resetPlayer = createInitialPlayerState(player.heroClass, {
      prestige: nextPrestige,
      badges: allBadges,
      soundEnabled: player.soundEnabled,
      materials: { ...player.materials },
      stones: rescuedStones.slice(0, getPlayerMaxStones(player)),
      charPrestige: player.charPrestige ?? 0,
      charBadges: player.charBadges ?? [],
      claimedAchievements: player.claimedAchievements ?? [],
      potionLevel: player.potionLevel ?? 1,
      autoPotion: player.autoPotion ?? true,
      autoLootMode: player.autoLootMode ?? 'off',
      autoLootMaxRarity: player.autoLootMaxRarity ?? 'common',
      party: resetCompanions,
      playerName: player.playerName ?? 'Maceracı',
      difficulty: player.difficulty ?? 'torment',
      customDifficulty: player.customDifficulty,
      astralEssence: (player.astralEssence ?? 0) + 5,
      astralLevels: player.astralLevels ?? { damage: 0, hp: 0, critDmg: 0, fortune: 0 },
      talismans: { ...(player.talismans ?? {}) },
      sebnemler: { ...(player.sebnemler ?? {}) },
      combatSpeed: player.combatSpeed ?? 1,
      activePetId: player.activePetId ?? null,
      pets: { ...(player.pets ?? {}) },
      dungeonTickets: player.dungeonTickets ?? 3,
      bountyQuests: player.bountyQuests ?? createInitialBounties(1, nextPrestige),
      bestiary: { ...(player.bestiary ?? {}) },
      relics: [...(player.relics ?? [])],
      starPoints: (player.starPoints ?? 0) + 2,
      constellation: { ...(player.constellation ?? {}) },
      subclass: player.subclass ?? null,
      activeCurses: [...(player.activeCurses ?? [])],
      grantedStarMilestones: [...(player.grantedStarMilestones ?? [])],
      records: { ...prevRec, fastestPrestige1Sec: nextFastest },
      towerFloor: 1,
      highestTowerFloor: player.highestTowerFloor ?? 0,
      slotMastery: { ...(player.slotMastery ?? {}) },
      activeTactics: [...(player.activeTactics ?? [])],
      petGearLevels: { ...(player.petGearLevels ?? {}) },
      partyBondXp: player.partyBondXp ?? 0,
      partyBondLevel: player.partyBondLevel ?? 1,
      unlockedTitles: [...(player.unlockedTitles ?? [])],
      activeTitle: player.activeTitle ?? null,
      biologist: player.biologist ? { ...player.biologist } : createDefaultBiologistState(),
      biologistExtracts: player.biologistExtracts ?? 0,
      corDraconis: player.corDraconis ?? 0,
      dragonStones: [...(player.dragonStones ?? [])],
      equippedDragonStones: { ...(player.equippedDragonStones ?? {}) },
      dragonWheelActive: player.dragonWheelActive ?? false,
      dragonWheelEnergySec: player.dragonWheelEnergySec ?? DRAGON_WHEEL_MAX_ENERGY_SEC,
      sash: player.sash ? { ...player.sash } : createDefaultSash(),
      uniqueAccessories: [...(player.uniqueAccessories ?? [])],
      equippedUniqueIds: [...(player.equippedUniqueIds ?? [])],
      unlockedAspects: { ...(player.unlockedAspects ?? {}) },
      chaosKillCounter: player.chaosKillCounter ?? 0,
      chaosStoneReady: player.chaosStoneReady ?? false,
      monsterStones: player.monsterStones ?? 0,
    });
    Object.assign(resetPlayer, {
      // Preserve ALL permanent systems & player settings across Dungeon Prestige!
      autoAdvance: player.autoAdvance,
      autoSkill: player.autoSkill,
      pauseAfterBoss: player.pauseAfterBoss ?? true,
      autoUltimate: player.autoUltimate,
      activeStance: player.activeStance ?? 'balanced',
      vault: [...(player.vault ?? [])],
      runes: [...(player.runes ?? [])],
      equippedRuneIds: [...(player.equippedRuneIds ?? [])],
      runeShards: (player.runeShards ?? 0) + 15 + nextPrestige * 5,
      inventoryBonusSlots: player.inventoryBonusSlots ?? 0,
      stoneBagBonusSlots: player.stoneBagBonusSlots ?? 0,
      dungeonTier: player.dungeonTier ?? 0,
      autoVaultEnabled: player.autoVaultEnabled ?? false,
      autoVaultMinTier: player.autoVaultMinTier ?? 0,
      bulkAutoEnabled: player.bulkAutoEnabled ?? true,
      autoTierPush: player.autoTierPush ?? false,
      // Uzmanlık 2.0 & Yükseliş 3.0 & Omega & Efsanevi 5'li Paket
      spec2: player.spec2,
      ascension: player.ascension,
      omega: player.omega,
      legendary: player.legendary,
      metinArena: player.metinArena,
      dragonWheelPlus: player.dragonWheelPlus,
      talismanPrestige: player.talismanPrestige,
      sebnemPrestige: player.sebnemPrestige,
      reawakening: player.reawakening,
      bossSlayerLevel: player.bossSlayerLevel,
      k150BossDefeated: player.k150BossDefeated,
      bossSlayerPoints: player.bossSlayerPoints,
      bossSlayerNodes: player.bossSlayerNodes,
      autoEquipBest: player.autoEquipBest,
      // V2 / V2.5
      lootFilter: player.lootFilter,
      buildPresets: player.buildPresets,
      worldBossBestDmg: player.worldBossBestDmg,
      worldBossBestTier: player.worldBossBestTier,
      worldBossHistory: player.worldBossHistory,
      weeklyBestWave: player.weeklyBestWave,
      weeklyWeekKey: player.weeklyWeekKey,
      dailyGoals: player.dailyGoals,
      seenSetIds: player.seenSetIds,
      // V3
      equippedWingId: player.equippedWingId,
      equippedAuraId: player.equippedAuraId,
      unlockedCosmetics: player.unlockedCosmetics,
      seasonPass: player.seasonPass,
      pvp: player.pvp,
      guildId: player.guildId,
      guildName: player.guildName,
      guildClaimedWeekKey: player.guildClaimedWeekKey,
      guildRaidLastHitAt: player.guildRaidLastHitAt,
      // V4
      town: player.town,
      actReputation: player.actReputation,
      forgeEssence: player.forgeEssence,
      abyssShards: player.abyssShards,
      abyssBestRoom: player.abyssBestRoom,
      abyssRelics: player.abyssRelics,
      offlineArenaDefeated: player.offlineArenaDefeated,
      waveSurvivalBest: player.waveSurvivalBest,
      petGear: player.petGear,
      petFusions: player.petFusions,
      autoRules: player.autoRules,
      // V5
      legacyClassId: player.legacyClassId,
      transmogCollection: player.transmogCollection,
      activeShadowMerc: player.activeShadowMerc,
      blackMarketV5: player.blackMarketV5,
      weeklyRankClaimedKey: player.weeklyRankClaimedKey,
      activeGateBuff: null,
    });
    const nextStats = computePlayerStats(resetPlayer);

    setPlayer(resetPlayer);
    setFloor100Cleared(false);
    hpRef.current = nextStats.maxHp;
    mpRef.current = nextStats.maxMp;
    heroShieldRef.current = 0;
    setHeroHp(nextStats.maxHp);
    setHeroMp(nextStats.maxMp);
    setHeroShield(0);
    specialModeRef.current = null;
    specialWaveRef.current = 1;
    setSpecialMode(null);
    setSpecialWave(1);
    const fullPartyHp: Record<string, number> = {};
    for (const m of resetCompanions) {
      fullPartyHp[m.id] = computePartyMemberStats(m, nextPrestige, player.charPrestige ?? 0).maxHp;
    }
    partyHpRef.current = fullPartyHp;
    setPartyHpMap(fullPartyHp);
    partyMpRef.current = {};
    partyAtkTimerRef.current = {};
    partySkillCdRef.current = {};
    const bossOrMob = applyDungeonTierToEnemy(
      createEnemyForFloor(
        1,
        nextPrestige,
        1 + resetCompanions.length,
        player.difficulty ?? 'torment',
        player.charPrestige ?? 0,
        player.customDifficulty
      ),
      player.dungeonTier
    );
    enemyRef.current = bossOrMob;
    setEnemy(bossOrMob);
    cdRef.current = {};
    setSkillCooldowns({});
    furyTimerRef.current = 0;
    attackTimerRef.current = 0;
    potionCdRef.current = 0;
    setPotionCooldown(0);
    pausedRef.current = false;
    setCombatPaused(false);
    setPauseReason(null);
    setLastClearedBossFloor(null);
    sound.playLevelUp();
    pushLog(
      `Zindan Prestiji ${nextPrestige} kazanıldı (+5 Kader Özü)! Yeni rozet: ${newBadge.name}.`
    );
  };

  const handleCycleSpeed = () => {
    setPlayer((prev) => {
      const cur = prev.combatSpeed ?? 1;
      const next: 1 | 1.5 | 2 = cur === 1 ? 1.5 : cur === 1.5 ? 2 : 1;
      return { ...prev, combatSpeed: next };
    });
  };

  const handleClaimBounty = (bountyId: string) => {
    setPlayer((prev) => {
      const list = prev.bountyQuests ?? [];
      const target = list.find((q) => q.id === bountyId);
      if (!target || target.progress < target.target) return prev;
      sound.playLevelUp();
      pushLog(
        `Görev tamamlandı (${target.title}): +${target.rewardGold.toLocaleString('tr-TR')} Altın, +${target.rewardPowder} Toz${
          target.rewardTickets > 0 ? `, +${target.rewardTickets} Bilet` : ''
        }!`
      );
      const replaced = list.map((q) =>
        q.id === bountyId ? generateBountyQuest(prev.currentFloor, prev.prestige) : q
      );
      return {
        ...prev,
        gold: prev.gold + target.rewardGold,
        astralEssence: (prev.astralEssence ?? 0) + target.rewardEssence,
        dungeonTickets: Math.min(
          MAX_DUNGEON_TICKETS,
          (prev.dungeonTickets ?? 3) + target.rewardTickets
        ),
        materials: {
          ...prev.materials,
          enchantPowder: prev.materials.enchantPowder + target.rewardPowder,
          ancientFragment: prev.materials.ancientFragment + target.rewardFragment,
        },
        bountyQuests: replaced,
      };
    });
  };

  const handleClaimAllBounties = () => {
    setPlayer((prev) => {
      const list = prev.bountyQuests ?? [];
      let goldGain = 0;
      let essGain = 0;
      let ticketGain = 0;
      let powderGain = 0;
      let fragGain = 0;
      let count = 0;
      const replaced = list.map((q) => {
        if (q.progress < q.target) return q;
        goldGain += q.rewardGold;
        essGain += q.rewardEssence;
        ticketGain += q.rewardTickets;
        powderGain += q.rewardPowder;
        fragGain += q.rewardFragment;
        count += 1;
        return generateBountyQuest(prev.currentFloor, prev.prestige);
      });
      if (count === 0) return prev;
      sound.playLevelUp();
      pushLog(`✨ ${count} zindan görevi tek tıkla alındı (+${goldGain.toLocaleString('tr-TR')} Altın)!`);
      return {
        ...prev,
        gold: prev.gold + goldGain,
        astralEssence: (prev.astralEssence ?? 0) + essGain,
        dungeonTickets: Math.min(MAX_DUNGEON_TICKETS, (prev.dungeonTickets ?? 3) + ticketGain),
        materials: {
          ...prev.materials,
          enchantPowder: prev.materials.enchantPowder + powderGain,
          ancientFragment: prev.materials.ancientFragment + fragGain,
        },
        bountyQuests: replaced,
      };
    });
  };

  const handleFeedPet = (petId: PetId, max = false) => {
    setPlayer((prev) => {
      const def = PET_DEFS[petId];
      const startLv = prev.pets?.[petId] ?? 0;
      let curLv = startLv;
      let gold = prev.gold;
      let steps = 0;
      const limit = max ? PET_MAX_LEVEL : 1;

      while (steps < limit && curLv < PET_MAX_LEVEL) {
        const cost = getPetFeedCost(def, curLv);
        if (gold < cost) break;
        gold -= cost;
        curLv += 1;
        steps += 1;
      }

      if (steps === 0) return prev;
      sound.playFuse();
      pushLog(
        startLv === 0
          ? `${def.name} açıldı ve Sv.${curLv} oldu!`
          : `${def.name} ${steps > 1 ? `tek tıkla +${steps} seviye atlayarak ` : ''}Sv.${curLv} oldu!`
      );
      return {
        ...prev,
        gold,
        activePetId: startLv === 0 ? petId : prev.activePetId ?? petId,
        pets: { ...(prev.pets ?? {}), [petId]: curLv },
      };
    });
  };

  const handleSelectPet = (petId: PetId) => {
    setPlayer((prev) => {
      if ((prev.pets?.[petId] ?? 0) <= 0) return prev;
      return { ...prev, activePetId: prev.activePetId === petId ? null : petId };
    });
  };

  const handleStartSpecialDungeon = (mode: SpecialDungeonMode) => {
    if (specialModeRef.current) return;
    if (mode === 'endless_tower') {
      const startFloor = Math.max(1, player.towerFloor ?? 1);
      const mob = applyCurseToEnemy(
        createTowerEnemy(startFloor, player.prestige, player.charPrestige ?? 0),
        player.activeCurses
      );
      specialModeRef.current = 'endless_tower';
      specialWaveRef.current = startFloor;
      setSpecialMode('endless_tower');
      setSpecialWave(startFloor);
      setSpecialModalOpen(false);
      enemyRef.current = mob;
      setEnemy(mob);
      hpRef.current = stats.maxHp;
      mpRef.current = stats.maxMp;
      setHeroHp(stats.maxHp);
      setHeroMp(stats.maxMp);
      pausedRef.current = false;
      setCombatPaused(false);
      setPauseReason(null);
      if (mob.isBoss) sound.playBossHorn();
      else sound.playSkill();
      pushLog(`Kadim Kule Kat ${startFloor} başladı! (Ücretsiz Sonsuz Tırmanış)`);
      return;
    }

    if (mode === 'endless_boss_rush') {
      const partySize = 1 + (player.party?.length ?? 0);
      const mob = applyCurseToEnemy(
        createSpecialDungeonEnemy(
          'endless_boss_rush',
          1,
          player.currentFloor,
          player.prestige,
          partySize,
          player.difficulty ?? 'torment',
          player.charPrestige ?? 0,
          player.customDifficulty
        ),
        player.activeCurses
      );
      specialModeRef.current = 'endless_boss_rush';
      specialWaveRef.current = 1;
      setSpecialMode('endless_boss_rush');
      setSpecialWave(1);
      setSpecialModalOpen(false);
      enemyRef.current = mob;
      setEnemy(mob);
      hpRef.current = stats.maxHp;
      mpRef.current = stats.maxMp;
      setHeroHp(stats.maxHp);
      setHeroMp(stats.maxMp);
      pausedRef.current = false;
      setCombatPaused(false);
      setPauseReason(null);
      sound.playBossHorn();
      pushLog('Sonsuz Boss Rush başladı! (Ücretsiz · Rekorunu kır ve her 5 dalgada dev ödül kap!)');
      return;
    }

    if (mode === 'weekly_rift') {
      const wk = getCurrentWeeklyChallenge();
      const mob = createWeeklyRiftEnemy(1, player.currentFloor, player.prestige, player.charPrestige ?? 0, wk);
      specialModeRef.current = 'weekly_rift';
      specialWaveRef.current = 1;
      setSpecialMode('weekly_rift');
      setSpecialWave(1);
      setSpecialModalOpen(false);
      enemyRef.current = mob;
      setEnemy(mob);
      hpRef.current = stats.maxHp;
      mpRef.current = stats.maxMp;
      setHeroHp(stats.maxHp);
      setHeroMp(stats.maxMp);
      pausedRef.current = false;
      setCombatPaused(false);
      setPauseReason(null);
      sound.playBossHorn();
      pushLog(`🏆 Haftalık Yarık başladı (${wk.title})! ${wk.desc}`);
      return;
    }

    if (mode === 'world_boss') {
      const mob = createWorldBossEnemy(player.currentFloor, player.prestige, player.charPrestige ?? 0);
      specialModeRef.current = 'world_boss';
      specialWaveRef.current = 1;
      worldBossTimeRef.current = WORLD_BOSS_DURATION_SEC;
      worldBossDmgRef.current = 0;
      setWorldBossTimeLeft(WORLD_BOSS_DURATION_SEC);
      setWorldBossDamage(0);
      setSpecialMode('world_boss');
      setSpecialWave(1);
      setSpecialModalOpen(false);
      enemyRef.current = mob;
      setEnemy(mob);
      hpRef.current = stats.maxHp;
      mpRef.current = stats.maxMp;
      setHeroHp(stats.maxHp);
      setHeroMp(stats.maxMp);
      pausedRef.current = false;
      setCombatPaused(false);
      setPauseReason(null);
      sound.playBossHorn();
      pushLog(`🔥 Dünya Bossu başladı! ${WORLD_BOSS_DURATION_SEC} saniyede maksimum hasarı vur!`);
      return;
    }

    if (mode === 'chaos_stone') {
      if (!(player.chaosStoneReady ?? false)) return;
      setPlayer((prev) => ({ ...prev, chaosStoneReady: false, chaosKillCounter: 0 }));
      const mob = applyCurseToEnemy(
        createChaosStoneEnemy(1, player.currentFloor, player.prestige, player.charPrestige ?? 0),
        player.activeCurses
      );
      specialModeRef.current = 'chaos_stone';
      specialWaveRef.current = 1;
      setSpecialMode('chaos_stone');
      setSpecialWave(1);
      setSpecialModalOpen(false);
      enemyRef.current = mob;
      setEnemy(mob);
      hpRef.current = stats.maxHp;
      mpRef.current = stats.maxMp;
      setHeroHp(stats.maxHp);
      setHeroMp(stats.maxMp);
      pausedRef.current = false;
      setCombatPaused(false);
      setPauseReason(null);
      sound.playBossHorn();
      pushLog('🔥 Kaos Taşı belirdi! Kır ve mini-boss istilasını başlat!');
      return;
    }

    if (mode === 'monster_stone') {
      if ((player.monsterStones ?? 0) < 1) return;
      setPlayer((prev) => ({ ...prev, monsterStones: Math.max(0, (prev.monsterStones ?? 0) - 1) }));
      const mob = applyCurseToEnemy(
        createMonsterStoneEnemy(1, player.currentFloor, player.prestige, player.charPrestige ?? 0),
        player.activeCurses
      );
      specialModeRef.current = 'monster_stone';
      specialWaveRef.current = 1;
      setSpecialMode('monster_stone');
      setSpecialWave(1);
      setSpecialModalOpen(false);
      enemyRef.current = mob;
      setEnemy(mob);
      hpRef.current = stats.maxHp;
      mpRef.current = stats.maxMp;
      setHeroHp(stats.maxHp);
      setHeroMp(stats.maxMp);
      pausedRef.current = false;
      setCombatPaused(false);
      setPauseReason(null);
      sound.playSkill();
      pushLog('💎 Monster Stone zindanı başladı! (4 Dalga · Garanti Old Unique Takı)');
      return;
    }

    const def = SPECIAL_DUNGEON_DEFS[mode];
    const curTickets = player.dungeonTickets ?? 3;
    if (curTickets < def.ticketCost) return;

    setPlayer((prev) => ({
      ...prev,
      dungeonTickets: Math.max(0, (prev.dungeonTickets ?? 3) - def.ticketCost),
    }));
    const mob = createSpecialDungeonEnemy(
      mode,
      1,
      player.currentFloor,
      player.prestige,
      1 + (player.party?.length ?? 0),
      player.difficulty ?? 'torment',
      player.charPrestige ?? 0,
      player.customDifficulty
    );
    specialModeRef.current = mode;
    specialWaveRef.current = 1;
    setSpecialMode(mode);
    setSpecialWave(1);
    setSpecialModalOpen(false);
    enemyRef.current = mob;
    setEnemy(mob);
    hpRef.current = stats.maxHp;
    mpRef.current = stats.maxMp;
    setHeroHp(stats.maxHp);
    setHeroMp(stats.maxMp);
    pausedRef.current = false;
    setCombatPaused(false);
    setPauseReason(null);
    if (mob.isBoss) sound.playBossHorn();
    else sound.playGoblin();
    pushLog(`${def.name} başladı! (${def.waves} Dalga)`);
  };

  const handleExitSpecialDungeon = () => {
    specialModeRef.current = null;
    specialWaveRef.current = 1;
    setSpecialMode(null);
    setSpecialWave(1);
    setSpecialModalOpen(false);
    const backMob = applyDungeonTierToEnemy(
      applyCurseToEnemy(
        createEnemyForFloor(
          player.currentFloor,
          player.prestige,
          1 + (player.party?.length ?? 0),
          player.difficulty ?? 'torment',
          player.charPrestige ?? 0,
          player.customDifficulty
        ),
        player.activeCurses
      ),
      player.dungeonTier
    );
    enemyRef.current = backMob;
    setEnemy(backMob);
    pushLog('Özel zindandan çıkıldı, normal kata dönüldü.');
  };

  const handleClaimOfflineReward = () => {
    if (!offlineReward) return;
    const reward = offlineReward;
    setOfflineReward(null);
    setPlayer((prev) => {
      let newLevel = prev.level;
      let newExp = prev.exp + reward.exp;
      let newExpNext = prev.expToNext;
      let gainedStatPts = 0;
      let gainedSkillPts = 0;
      if (newLevel >= MAX_LEVEL) {
        newExp = newExpNext;
      } else {
        let lvGuard = 0;
        while (lvGuard++ < MAX_LEVEL && Number.isFinite(newExp) && newExpNext > 0 && newExp >= newExpNext && newLevel < MAX_LEVEL) {
          newExp -= newExpNext;
          newLevel += 1;
          newExpNext = expNeededForLevel(newLevel, prev.charPrestige ?? 0);
          gainedStatPts += 5;
          gainedSkillPts += 1;
        }
        if (newLevel >= MAX_LEVEL || !Number.isFinite(newExp)) newExp = newExpNext;
      }
      const gainedShards = reward.runeShards ?? 0;
      sound.playLevelUp();
      pushLog(
        `Çevrimdışı ganimet toplandı: +${reward.gold.toLocaleString('tr-TR')} Altın, +${reward.exp.toLocaleString('tr-TR')} EXP${
          gainedShards > 0 ? `, +${gainedShards} Rün Özü` : ''
        }!`
      );
      return {
        ...prev,
        level: newLevel,
        exp: newExp,
        expToNext: newExpNext,
        statPoints: prev.statPoints + gainedStatPts,
        skillPoints: prev.skillPoints + gainedSkillPts,
        gold: prev.gold + reward.gold,
        runeShards: (prev.runeShards ?? 0) + gainedShards,
        materials: {
          ...prev.materials,
          ironOre: prev.materials.ironOre + reward.ironOre,
          enchantPowder: prev.materials.enchantPowder + reward.enchantPowder,
          ancientFragment: prev.materials.ancientFragment + reward.ancientFragment,
          arcaneDust: prev.materials.arcaneDust + (reward.arcaneDust ?? 0),
        },
        corDraconis: (prev.corDraconis ?? 0) + (reward.corDraconis ?? 0),
        town: {
          ...ensureTownState(prev.town),
          lastCollectedAt: Date.now(),
        },
        party:
          (reward.reserveExpGained ?? 0) > 0
            ? (prev.party ?? []).map((m) => {
                if (m.level >= MAX_LEVEL) return m;
                let lv = m.level;
                let ex = m.exp + (reward.reserveExpGained ?? 0);
                let next = m.expToNext;
                let pts = m.statPoints;
                let spts = m.skillPoints;
                let mGuard = 0;
                while (mGuard++ < MAX_LEVEL && Number.isFinite(ex) && next > 0 && ex >= next && lv < MAX_LEVEL) {
                  ex -= next;
                  lv += 1;
                  next = expNeededForLevel(lv, prev.charPrestige ?? 0);
                  pts += 5;
                  spts += 1;
                }
                if (lv >= MAX_LEVEL || !Number.isFinite(ex)) ex = next;
                return { ...m, level: lv, exp: ex, expToNext: next, statPoints: pts, skillPoints: spts };
              })
            : prev.party,
      };
    });
  };

  const handleUpgradeAstral = (key: keyof AstralLevels, max = false) => {
    setPlayer((prev) => {
      const levels = prev.astralLevels ?? { damage: 0, hp: 0, critDmg: 0, fortune: 0 };
      let essence = prev.astralEssence ?? 0;
      let lv = levels[key] ?? 0;
      let steps = 0;
      const limit = max ? 500 : 1;
      while (steps < limit) {
        const cost = getAstralUpgradeCost(key, lv);
        if (essence < cost) break;
        essence -= cost;
        lv += 1;
        steps += 1;
      }
      if (steps === 0) return prev;
      sound.playFuse();
      pushLog(`${ASTRAL_UPGRADES_META[key].label} Sv.${lv} seviyesine yükseltildi${steps > 1 ? ` (+${steps})` : ''}!`);
      return {
        ...prev,
        astralEssence: essence,
        astralLevels: { ...levels, [key]: lv },
      };
    });
  };

  // Party Handlers
  const handleRecruitMember = (heroClass: HeroClass, customName: string) => {
    setPlayer((prev) => {
      const party = prev.party ?? [];
      if (party.length >= MAX_PARTY_COMPANIONS) return prev;
      const cost = getPartyRecruitCost(party.length);
      if (prev.gold < cost) return prev;

      const freshMember = createEmptyPartyMember(heroClass, customName);
      const mStats = computePartyMemberStats(freshMember, prev.prestige, prev.charPrestige ?? 0);
      const nextParty = [...party, freshMember];

      const nextHpMap = { ...partyHpRef.current, [freshMember.id]: mStats.maxHp };
      partyHpRef.current = nextHpMap;
      setPartyHpMap(nextHpMap);

      sound.playLevelUp();
      pushLog(
        `${freshMember.name} (${HERO_CLASSES[heroClass].name}) gruba katıldı! Grup: ${1 + nextParty.length}/10.`
      );
      return {
        ...prev,
        gold: prev.gold - cost,
        party: nextParty,
      };
    });
  };

  const handleDismissMember = (memberId: string) => {
    setPlayer((prev) => {
      const nextParty = (prev.party ?? []).filter((m) => m.id !== memberId);
      const nextHpMap = { ...partyHpRef.current };
      delete nextHpMap[memberId];
      partyHpRef.current = nextHpMap;
      setPartyHpMap(nextHpMap);
      return { ...prev, party: nextParty };
    });
  };

  const handleToggleMemberAuto = (memberId: string) => {
    setPlayer((prev) => ({
      ...prev,
      party: (prev.party ?? []).map((m) =>
        m.id === memberId ? { ...m, autoManage: !m.autoManage } : m
      ),
    }));
  };

  const handleAllocateMemberStat = (memberId: string, stat: PrimaryStatKey, amount: number) => {
    setPlayer((prev) => ({
      ...prev,
      party: (prev.party ?? []).map((m) => {
        if (m.id !== memberId || m.statPoints < amount) return m;
        return {
          ...m,
          statPoints: m.statPoints - amount,
          allocatedStats: { ...m.allocatedStats, [stat]: m.allocatedStats[stat] + amount },
        };
      }),
    }));
  };

  const handleUpgradeMemberSkill = (memberId: string, skillId: string) => {
    setPlayer((prev) => ({
      ...prev,
      party: (prev.party ?? []).map((m) => {
        if (m.id !== memberId) return m;
        const sk = HERO_CLASSES[m.heroClass].skills.find((s) => s.id === skillId);
        if (!sk) return m;
        const curRank = m.skillRanks[skillId] || 0;
        if (curRank < sk.maxRank) {
          if (m.skillPoints < 1 || m.level < sk.requiredLevel) return m;
          if (sk.requiredSkillId && (m.skillRanks[sk.requiredSkillId] || 0) < 1) return m;
          return {
            ...m,
            skillPoints: m.skillPoints - 1,
            skillRanks: { ...m.skillRanks, [skillId]: curRank + 1 },
          };
        }
        const curM = Math.min(3, Math.max(0, (m.skillMastery ?? {})[skillId] || 0)) as 0 | 1 | 2 | 3;
        if (curM >= 3) return m;
        const cost = SKILL_MASTERY_META[curM].costToNext;
        if (m.skillPoints < cost) return m;
        sound.playFuse();
        return {
          ...m,
          skillPoints: m.skillPoints - cost,
          skillMastery: { ...(m.skillMastery ?? {}), [skillId]: curM + 1 },
        };
      }),
    }));
  };

  const handleAutoUpgradeMemberSkills = (memberId: string) => {
    setPlayer((prev) => ({
      ...prev,
      party: (prev.party ?? []).map((m) => {
        if (m.id !== memberId || m.skillPoints <= 0) return m;
        const cls = HERO_CLASSES[m.heroClass];
        let pts = m.skillPoints;
        const ranks = { ...m.skillRanks };
        const mastery: Record<string, number> = { ...(m.skillMastery ?? {}) };
        let spent = 0;

        let progressed = true;
        while (progressed && pts > 0) {
          progressed = false;
          for (const sk of [...cls.skills].sort((a, b) => a.tier - b.tier)) {
            if (pts <= 0) break;
            const r = ranks[sk.id] || 0;
            if (r >= sk.maxRank || m.level < sk.requiredLevel) continue;
            if (sk.requiredSkillId && (ranks[sk.requiredSkillId] || 0) < 1) continue;
            ranks[sk.id] = r + 1;
            pts -= 1;
            spent += 1;
            progressed = true;
          }
        }

        progressed = true;
        while (progressed && pts > 0) {
          progressed = false;
          for (const sk of cls.skills) {
            if ((ranks[sk.id] || 0) < sk.maxRank) continue;
            const curM = Math.min(3, Math.max(0, mastery[sk.id] || 0)) as 0 | 1 | 2 | 3;
            if (curM >= 3) continue;
            const cost = SKILL_MASTERY_META[curM].costToNext;
            if (pts < cost) continue;
            mastery[sk.id] = curM + 1;
            pts -= cost;
            spent += cost;
            progressed = true;
          }
        }

        if (spent === 0) return m;
        sound.playLevelUp();
        pushLog(`${m.name} için ${spent} yetenek puanı tek tıkla dağıtıldı!`);
        return { ...m, skillPoints: pts, skillRanks: ranks, skillMastery: mastery };
      }),
    }));
  };

  const handleEquipMemberItem = (memberId: string, item: Item) => {
    setPlayer((prev) => ({
      ...prev,
      party: (prev.party ?? []).map((m) => {
        if (m.id !== memberId || item.itemLevel > m.level) return m;
        const oldEq = m.equipment[item.slot];
        const nextInv = m.inventory.filter((x) => x.id !== item.id);
        if (oldEq) nextInv.unshift(oldEq);
        sound.playLoot();
        return {
          ...m,
          equipment: { ...m.equipment, [item.slot]: item },
          inventory: nextInv,
        };
      }),
    }));
  };

  const handleSellMemberItem = (memberId: string, itemId: string) => {
    setPlayer((prev) => {
      const m = (prev.party ?? []).find((x) => x.id === memberId);
      const target = m?.inventory.find((x) => x.id === itemId);
      if (!m || !target || target.locked) return prev;
      return {
        ...prev,
        gold: prev.gold + target.sellPrice,
        party: (prev.party ?? []).map((pm) =>
          pm.id === memberId
            ? { ...pm, inventory: pm.inventory.filter((x) => x.id !== itemId) }
            : pm
        ),
      };
    });
  };

  const handleSalvageMemberItem = (memberId: string, itemId: string) => {
    setPlayer((prev) => {
      const m = (prev.party ?? []).find((x) => x.id === memberId);
      const target = m?.inventory.find((x) => x.id === itemId);
      if (!m || !target || target.locked) return prev;
      const y = getSalvageYield(target);
      return {
        ...prev,
        materials: {
          ironOre: prev.materials.ironOre + y.ironOre,
          arcaneDust: prev.materials.arcaneDust + y.arcaneDust,
          shadowLeather: prev.materials.shadowLeather + y.shadowLeather,
          enchantPowder: prev.materials.enchantPowder + y.enchantPowder,
          ancientFragment: prev.materials.ancientFragment + y.ancientFragment,
        },
        party: (prev.party ?? []).map((pm) =>
          pm.id === memberId
            ? { ...pm, inventory: pm.inventory.filter((x) => x.id !== itemId) }
            : pm
        ),
      };
    });
  };

  const handleTriggerCharPrestige = () => {
    if (player.level < MAX_LEVEL) return;
    const nextCharPrestige = (player.charPrestige ?? 0) + 1;
    const newBadge = getCharacterPrestigeBadge(nextCharPrestige);
    const allCharBadges = [...(player.charBadges ?? []), newBadge];
    const firstSkillId = HERO_CLASSES[player.heroClass].skills[0].id;

    // Move equipped items with level requirement > 1 safely into inventory
    const nextEquipment: Record<EquipSlot, Item | null> = { ...player.equipment };
    const movedToBag: Item[] = [];
    for (const slot of ALL_EQUIP_SLOTS) {
      const it = nextEquipment[slot];
      if (it && it.itemLevel > 1) {
        movedToBag.push(it);
        nextEquipment[slot] = null;
      }
    }
    if (!nextEquipment.weapon) {
      nextEquipment.weapon = generateItem(player.heroClass, 1, {
        forcedRarity: 'common',
        forcedSlot: 'weapon',
        prestige: player.prestige,
        exactLevel: 1,
      });
    }
    if (!nextEquipment.armor) {
      nextEquipment.armor = generateItem(player.heroClass, 1, {
        forcedRarity: 'common',
        forcedSlot: 'armor',
        prestige: player.prestige,
        exactLevel: 1,
      });
    }

    const updatedPlayer: PlayerProgress = {
      ...player,
      level: 1,
      exp: 0,
      expToNext: expNeededForLevel(1, nextCharPrestige),
      statPoints: player.prestige * 5,
      skillPoints: 1,
      allocatedStats: { str: 0, int: 0, agi: 0, vit: 0 },
      skillRanks: { [firstSkillId]: 1 },
      skillMastery: {},
      equipment: nextEquipment,
      inventory: trimInventorySafely([...movedToBag, ...player.inventory], getPlayerMaxInventory(player)),
      charPrestige: nextCharPrestige,
      charBadges: allCharBadges,
      astralEssence: (player.astralEssence ?? 0) + 3,
      starPoints: (player.starPoints ?? 0) + 2,
    };

    const nextStats = computePlayerStats(updatedPlayer);
    setPlayer(updatedPlayer);
    hpRef.current = nextStats.maxHp;
    mpRef.current = nextStats.maxMp;
    setHeroHp(nextStats.maxHp);
    setHeroMp(nextStats.maxMp);
    cdRef.current = {};
    setSkillCooldowns({});
    furyTimerRef.current = 0;
    attackTimerRef.current = 0;
    sound.playLevelUp();
    pushLog(
      `Karakter Prestiji ${nextCharPrestige} kazanıldı (+3 Kader Özü)! Yeni rozet: ${newBadge.name}.`
    );
  };

  // === Grand Systems (10 New Deep Systems) Handlers ===
  const handleAbsorbItem = (itemId: string) => {
    setPlayer((prev) => {
      const target = prev.inventory.find((i) => i.id === itemId);
      if (!target || target.locked) return prev;
      const rescued = rescueItemStones(target);
      const gainedXp = getItemAbsorbXp(target);
      const curMap = { ...(prev.slotMastery ?? {}) };
      const curSlot = curMap[target.slot] ?? { level: 0, xp: 0 };
      if (curSlot.level >= MAX_SLOT_MASTERY_LEVEL) return prev;

      let nextLv = curSlot.level;
      let nextXp = curSlot.xp + gainedXp;
      let smGuard = 0;
      while (smGuard++ < MAX_SLOT_MASTERY_LEVEL && nextLv < MAX_SLOT_MASTERY_LEVEL && Number.isFinite(nextXp)) {
        const need = getSlotMasteryXpNeeded(nextLv);
        if (!Number.isFinite(need) || need <= 0 || nextXp < need) break;
        nextXp -= need;
        nextLv += 1;
      }
      if (nextLv >= MAX_SLOT_MASTERY_LEVEL || !Number.isFinite(nextXp)) nextXp = 0;

      curMap[target.slot] = { level: nextLv, xp: nextXp };
      sound.playFuse();
      pushLog(
        `Ruh Aynası: ${target.name} özümsendi (+${gainedXp} Ustalık XP · ${SLOT_LABELS[target.slot]} Sv.${nextLv})${
          rescued.length > 0 ? ` · ${rescued.length} taş kurtarıldı.` : ''
        }`
      );
      return {
        ...prev,
        inventory: prev.inventory.filter((i) => i.id !== itemId),
        stones: [...rescued, ...prev.stones].slice(0, getPlayerMaxStones(prev)),
        slotMastery: curMap,
      };
    });
  };

  const handleAbsorbAllItems = () => {
    setPlayer((prev) => {
      const curMap = { ...(prev.slotMastery ?? {}) };
      const rescuedAll: Stone[] = [];
      const kept: Item[] = [];
      let absorbedCount = 0;
      let totalXp = 0;

      for (const it of prev.inventory) {
        const curSlot = curMap[it.slot] ?? { level: 0, xp: 0 };
        if (it.locked || curSlot.level >= MAX_SLOT_MASTERY_LEVEL) {
          kept.push(it);
          continue;
        }
        const rescued = rescueItemStones(it);
        if (rescued.length > 0) rescuedAll.push(...rescued);
        const gainedXp = getItemAbsorbXp(it);
        totalXp += gainedXp;
        let nextLv = curSlot.level;
        let nextXp = curSlot.xp + gainedXp;
        let smGuard = 0;
        while (smGuard++ < MAX_SLOT_MASTERY_LEVEL && nextLv < MAX_SLOT_MASTERY_LEVEL && Number.isFinite(nextXp)) {
          const need = getSlotMasteryXpNeeded(nextLv);
          if (!Number.isFinite(need) || need <= 0 || nextXp < need) break;
          nextXp -= need;
          nextLv += 1;
        }
        if (nextLv >= MAX_SLOT_MASTERY_LEVEL || !Number.isFinite(nextXp)) nextXp = 0;
        curMap[it.slot] = { level: nextLv, xp: nextXp };
        absorbedCount += 1;
      }

      if (absorbedCount === 0) return prev;
      sound.playLevelUp();
      pushLog(
        `✨ Ruh Aynası: ${absorbedCount} eşya tek tıkla özümsendi (+${totalXp} Ustalık XP)${
          rescuedAll.length > 0 ? ` · ${rescuedAll.length} taş kurtarıldı.` : ''
        }`
      );
      return {
        ...prev,
        inventory: kept,
        stones: [...rescuedAll, ...prev.stones].slice(0, getPlayerMaxStones(prev)),
        slotMastery: curMap,
      };
    });
  };

  const handleTransmuteMaterial = (recipeId: string, times: number) => {
    const rec = MATERIAL_ALCHEMY_RECIPES.find((r) => r.id === recipeId);
    if (!rec || times <= 0) return;
    setPlayer((prev) => {
      const totalFrom = rec.fromQty * times;
      const totalGold = rec.costGold * times;
      if ((prev.materials[rec.from] ?? 0) < totalFrom || prev.gold < totalGold) return prev;
      const totalTo = rec.toQty * times;
      const nextMats = { ...prev.materials, [rec.from]: prev.materials[rec.from] - totalFrom };
      let nextEssence = prev.astralEssence ?? 0;
      if (rec.to === 'astralEssence') nextEssence += totalTo;
      else nextMats[rec.to] = (nextMats[rec.to] ?? 0) + totalTo;
      sound.playFuse();
      pushLog(`Malzeme Simyası tamamlandı: ${rec.label} (x${times})`);
      return {
        ...prev,
        gold: prev.gold - totalGold,
        materials: nextMats,
        astralEssence: nextEssence,
      };
    });
  };

  const handleBuyMarketOffer = (offerId: string) => {
    setPlayer((prev) => {
      const market = prev.blackMarket;
      if (!market) return prev;
      const offer = market.offers.find((o) => o.id === offerId);
      if (!offer || offer.sold) return prev;
      if (prev.gold < offer.costGold) return prev;
      if (offer.costMaterial && (prev.materials[offer.costMaterial] ?? 0) < (offer.costMaterialQty ?? 0)) {
        return prev;
      }

      const nextMats = { ...prev.materials };
      if (offer.costMaterial && offer.costMaterialQty) {
        nextMats[offer.costMaterial] -= offer.costMaterialQty;
      }

      let nextStones = prev.stones;
      let nextInv = prev.inventory;
      let nextTickets = prev.dungeonTickets ?? 3;
      let nextEssence = prev.astralEssence ?? 0;

      if (offer.kind === 'stone' && offer.stone) {
        nextStones = [offer.stone, ...prev.stones].slice(0, getPlayerMaxStones(prev));
      } else if (offer.kind === 'item' && offer.item) {
        nextInv = trimInventorySafely([offer.item, ...prev.inventory], getPlayerMaxInventory(prev));
      } else if (offer.kind === 'ticket') {
        nextTickets = Math.min(MAX_DUNGEON_TICKETS, nextTickets + (offer.qty ?? 1));
      } else if (offer.kind === 'fragment') {
        nextMats.ancientFragment += offer.qty ?? 4;
      } else if (offer.kind === 'essence') {
        nextEssence += offer.qty ?? 1;
      }

      sound.playLoot();
      pushLog(`Kara Borsa'dan satın alındı: ${offer.label}!`);
      return {
        ...prev,
        gold: prev.gold - offer.costGold,
        materials: nextMats,
        stones: nextStones,
        inventory: nextInv,
        dungeonTickets: nextTickets,
        astralEssence: nextEssence,
        blackMarket: {
          ...market,
          offers: market.offers.map((o) => (o.id === offerId ? { ...o, sold: true } : o)),
        },
      };
    });
  };

  const handleRefreshMarket = () => {
    setPlayer((prev) => {
      if (prev.gold < MARKET_REFRESH_GOLD) return prev;
      sound.playSkill();
      pushLog('Kara Borsa stoğu yenilendi!');
      return {
        ...prev,
        gold: prev.gold - MARKET_REFRESH_GOLD,
        blackMarket: {
          refreshesAt: Date.now() + MARKET_REFRESH_MS,
          offers: generateBlackMarketStock(prev.highestFloor, prev.prestige, prev.heroClass),
        },
      };
    });
  };

  const handleChooseDoor = (door: DungeonDoorOption) => {
    setPlayer((prev) => {
      const doors = prev.pendingDoors ?? [];
      if (!doors.some((d) => d.id === door.id)) return prev;
      const pMult = 1 + prev.prestige * 0.4;

      if (door.kind === 'blacksmith') {
        const equipped = ALL_EQUIP_SLOTS.map((s) => prev.equipment[s]).filter(
          (x): x is Item => x !== null
        );
        if (equipped.length === 0) {
          pushLog('Demirci Odası: Yükseltilecek kuşanılı eşya bulunamadı.');
          return { ...prev, pendingDoors: [] };
        }
        equipped.sort((a, b) => a.upgradeLevel - b.upgradeLevel);
        const chosen = equipped[0];
        const canPlus = chosen.upgradeLevel < MAX_ITEM_UPGRADE;
        sound.playLevelUp();
        pushLog(
          canPlus
            ? `Demirci Odası: ${chosen.name} ücretsiz +${chosen.upgradeLevel + 1} oldu!`
            : `Demirci Odası: ${chosen.name} +%5 Kalite kazandı!`
        );
        return {
          ...updateItemAnywhere(prev, chosen.id, (it) =>
            canPlus
              ? { ...it, upgradeLevel: it.upgradeLevel + 1 }
              : { ...it, qualityPct: Math.min(120, (it.qualityPct ?? 100) + 5) }
          ),
          pendingDoors: [],
        };
      }

      if (door.kind === 'altar') {
        hpRef.current = Math.max(1, Math.round(hpRef.current * 0.8));
        setHeroHp(hpRef.current);
        const tier = Math.min(6, Math.max(3, Math.floor(prev.currentFloor / 20) + 3)) as 1 | 2 | 3 | 4 | 5 | 6;
        const st = generateStone(prev.currentFloor, tier);
        sound.playFuse();
        pushLog(`Lanetli Sunak: -%20 Can feda edildi → ${st.name} ve +2 Kadim Parça kazanıldı!`);
        return {
          ...prev,
          stones: [st, ...prev.stones].slice(0, getPlayerMaxStones(prev)),
          materials: { ...prev.materials, ancientFragment: prev.materials.ancientFragment + 2 },
          pendingDoors: [],
        };
      }

      if (door.kind === 'merchant') {
        const cost = Math.round((8000 + prev.currentFloor * 350) * pMult);
        if (prev.gold < cost) {
          pushLog(`Gezgin Tüccar Kapısı için ${cost.toLocaleString('tr-TR')} Altın gerekiyor.`);
          return prev;
        }
        sound.playLoot();
        pushLog('Gezgin Tüccar Kapısı: +1 Özel Zindan Bileti ve +6 Efsun Tozu alındı!');
        return {
          ...prev,
          gold: prev.gold - cost,
          dungeonTickets: Math.min(MAX_DUNGEON_TICKETS, (prev.dungeonTickets ?? 3) + 1),
          materials: { ...prev.materials, enchantPowder: prev.materials.enchantPowder + 6 },
          pendingDoors: [],
        };
      }

      if (door.kind === 'cursed_loot') {
        sound.playBossHorn();
        pushLog('🔥 Lanetli Ganimet Odası seçildi! Sonraki boss güçlenecek, yenince Kademe+1 garantili eşya + 2 Sandık!');
        return {
          ...prev,
          activeGateBuff: {
            kind: 'cursed_loot',
            label: 'Lanetli Boss (+1 Kademe Ödül)',
            charges: 1,
          },
          pendingDoors: [],
        };
      }

      if (door.kind === 'blessing_shrine') {
        hpRef.current = statsRef.current.maxHp;
        mpRef.current = statsRef.current.maxMp;
        setHeroHp(hpRef.current);
        setHeroMp(mpRef.current);
        const updatedEq = { ...prev.equipment };
        let awakenedNames: string[] = [];
        for (const sl of ALL_EQUIP_SLOTS) {
          const it = updatedEq[sl];
          if (!it || it.awakenedPerk || !it.awakenGoal) continue;
          const k = (it.awakenKills ?? 0) + 1;
          if (k >= it.awakenGoal) {
            const perk = rollAwakenPerk();
            updatedEq[sl] = { ...it, awakenKills: k, awakenedPerk: perk };
            awakenedNames.push(`${it.name} [${perk.label}]`);
          } else {
            updatedEq[sl] = { ...it, awakenKills: k };
          }
        }
        sound.playLevelUp();
        pushLog(
          `✨ Kutsama Sunağı: Full Can/MP, 90sn +%40 Hasar & +%50 Altın/EXP ve +1 Uyanış ilerlemesi!` +
            (awakenedNames.length > 0 ? ` Uyananlar: ${awakenedNames.join(', ')}` : '')
        );
        return {
          ...prev,
          equipment: updatedEq,
          activeGateBuff: {
            kind: 'blessing_shrine',
            label: 'Kutsama Sunağı (+%40 Hsr / +%50 Ganimet)',
            expiresAt: Date.now() + 90_000,
          },
          pendingDoors: [],
        };
      }

      if (door.kind === 'elite_hunt') {
        const dt = prev.dungeonTier ?? 0;
        const stTier = Math.min(6, Math.max(4, Math.floor(prev.currentFloor / 20) + 3 + Math.floor(dt / 2))) as
          | 1
          | 2
          | 3
          | 4
          | 5
          | 6;
        const st = generateStone(prev.currentFloor, stTier);
        const asc = ensureAscensionState(prev);
        sound.playLoot();
        pushLog(`⚔️ Elit Avı Kapısı: +20 Rün Özü, +15 Ruh Özü ve ${st.name}!`);
        return {
          ...prev,
          runeShards: (prev.runeShards ?? 0) + 20,
          ascension: { ...asc, soulEssence: asc.soulEssence + 15 },
          stones: [st, ...prev.stones].slice(0, getPlayerMaxStones(prev)),
          pendingDoors: [],
        };
      }

      // treasure
      const bonusGold = Math.round((4500 + prev.currentFloor * 650) * pMult);
      const chest = generateChest(Math.max(1, prev.currentFloor));
      sound.playLevelUp();
      pushLog(`Hazine Odası: +${bonusGold.toLocaleString('tr-TR')} Altın ve ${chest.name}!`);
      return {
        ...prev,
        gold: prev.gold + bonusGold,
        chests: [chest, ...prev.chests],
        pendingDoors: [],
      };
    });
  };

  const handleDismissDoors = () => {
    setPlayer((prev) => ({ ...prev, pendingDoors: [] }));
  };

  const handleUpgradePetCollar = (petId: PetId, max = false) => {
    setPlayer((prev) => {
      if ((prev.pets?.[petId] ?? 0) <= 0) return prev;
      let curLv = prev.petGearLevels?.[petId] ?? 0;
      let gold = prev.gold;
      let dust = prev.materials.arcaneDust;
      let steps = 0;
      const limit = max ? MAX_PET_COLLAR_LEVEL : 1;

      while (steps < limit && curLv < MAX_PET_COLLAR_LEVEL) {
        const cost = getPetCollarCost(curLv);
        if (gold < cost.gold || dust < cost.arcaneDust) break;
        gold -= cost.gold;
        dust -= cost.arcaneDust;
        curLv += 1;
        steps += 1;
      }

      if (steps === 0) return prev;
      sound.playFuse();
      pushLog(`${PET_DEFS[petId].name} tasması güçlendirildi: +${curLv}!`);
      return {
        ...prev,
        gold,
        materials: { ...prev.materials, arcaneDust: dust },
        petGearLevels: { ...(prev.petGearLevels ?? {}), [petId]: curLv },
      };
    });
  };

  const handleToggleTactic = (id: TacticId) => {
    setPlayer((prev) => {
      const cur = prev.activeTactics ?? [];
      if (cur.includes(id)) {
        return { ...prev, activeTactics: cur.filter((x) => x !== id) };
      }
      const maxSlots = getMaxActiveTactics(prev.prestige, prev.charPrestige ?? 0);
      if (cur.length >= maxSlots) {
        pushLog(`Aynı anda en fazla ${maxSlots} taktik aktif edebilirsin!`);
        return prev;
      }
      sound.playSkill();
      return { ...prev, activeTactics: [...cur, id] };
    });
  };

  const handleSelectTitle = (id: TitleId | null) => {
    setPlayer((prev) => {
      if (id !== null && !(prev.unlockedTitles ?? []).includes(id)) return prev;
      sound.playSkill();
      pushLog(id ? `Aktif ünvan kuşanıldı: ${TITLE_DEFS[id].name} (2x bonus)!` : 'Aktif ünvan çıkarıldı.');
      return { ...prev, activeTitle: id };
    });
  };

  const handleToggleMemberFormation = (memberId: string) => {
    setPlayer((prev) => ({
      ...prev,
      party: (prev.party ?? []).map((m) =>
        m.id === memberId
          ? { ...m, formation: (m.formation ?? 'front') === 'front' ? 'back' : 'front' }
          : m
      ),
    }));
    sound.playSkill();
  };

  const handleCastBondUltimate = () => {
    const p = playerRef.current;
    const st = statsRef.current;
    const target = enemyRef.current;
    if (!target || target.hp <= 0 || bondChargeRef.current < 100 || (p.party?.length ?? 0) === 0) {
      return;
    }
    bondChargeRef.current = 0;
    setBondCharge(0);

    const bondLv = p.partyBondLevel ?? 1;
    const partyPower = (p.party ?? []).reduce((sum, m) => {
      const mst = partyStatsRef.current[m.id];
      return sum + (mst ? Math.max(mst.attackPower, mst.skillPower) : 0);
    }, 0);
    const totalBase = Math.max(st.attackPower, st.skillPower) * 2.2 + partyPower * 1.4;
    const bondMult = 1 + (bondLv - 1) * 0.12;
    const mit = 100 / (100 + Math.max(0, target.armor * 0.5));
    const dmg = Math.max(1, Math.round(totalBase * bondMult * mit));

    sound.playBossHorn();
    spawnVfx('meteor', '#fbbf24');
    spawnCombatText(`BİRLEŞME SALDIRISI -${dmg}!`, target.x, 28, '#fbbf24', true, 'xl');
    pushLog(`🤝 Grup Bağı Ultimatesi ateşlendi: -${dmg.toLocaleString('tr-TR')} hasar!`);

    const updated: EnemyEntity = { ...target, hitFlash: 0.25 };
    applyShieldToEnemy(updated, dmg);
    recordDpsDamage('bond_ult', dmg, 'Birleşme Saldırısı', '#fbbf24');
    if (updated.hp <= 0) {
      handleEnemyDefeated(updated);
    } else {
      enemyRef.current = updated;
      setEnemy(updated);
    }
  };

  // V2 + Aktif Oyun Paketi: Interactive Boss Heavy Attack Interrupt / Counter-Crit + Büyük Kırılma Ödülü!
  const handleInterruptBoss = () => {
    const target = enemyRef.current;
    const st = statsRef.current;
    if (!target || !target.isBoss || !target.chargingSpecial) return;
    const counterDmg = Math.max(1, Math.round(Math.max(st.attackPower, st.skillPower) * 2.6));
    const canReward = !target.interruptRewarded;
    const updated: EnemyEntity = {
      ...target,
      chargingSpecial: false,
      frozenTimer: Math.max(target.frozenTimer, 2.8),
      mechanicDisabledUntil: Date.now() + 8000,
      interruptRewarded: true,
      hitFlash: 0.3,
    };
    applyShieldToEnemy(updated, counterDmg, 2.5);
    recordDpsDamage('hero_combo', counterDmg, 'Karşı Saldırı', '#facc15');
    bondChargeRef.current = Math.min(100, bondChargeRef.current + 25);
    sound.playHit(true);
    spawnVfx('lightning', '#facc15');
    spawnCombatText(`KIRILMA! -${counterDmg}`, updated.x, 30, '#facc15', true, 'xl');
    let extraNote = '8sn mekanik kapalı · +25% Birleşme';
    if (canReward) {
      const bonusGold = Math.round((2500 + target.floor * 450) * (1 + (playerRef.current.dungeonTier ?? 0) * 0.5));
      const gotLoot = Math.random() < 0.35;
      setPlayer((prev) => {
        if (gotLoot) {
          const chest = generateChest(Math.max(1, target.floor));
          return {
            ...prev,
            gold: prev.gold + bonusGold,
            chests: [chest, ...prev.chests],
          };
        }
        return { ...prev, gold: prev.gold + bonusGold };
      });
      extraNote += ` · +${bonusGold.toLocaleString('tr-TR')} Altın${gotLoot ? ' + 🎁 Bonus Sandık!' : ''}`;
    }
    pushLog(`⚡ ${updated.name} ağır saldırısı BOZULDU! (${extraNote})`);
    if (updated.hp <= 0) {
      handleEnemyDefeated(updated);
    } else {
      enemyRef.current = updated;
      setEnemy(updated);
    }
  };

  // Aktif Oyun Paketi: Eşya Aktarımı (Infusion) & Uyanış Yenileme
  const handleInfuseAndEquipItem = (candidateId: string) => {
    const prev = playerRef.current;
    const fromBag = prev.inventory.find((i) => i.id === candidateId);
    const fromVault = fromBag ? undefined : (prev.vault ?? []).find((i) => i.id === candidateId);
    const candidate = fromBag ?? fromVault;
    if (!candidate) return;
    const equipped = prev.equipment[candidate.slot];
    if (!equipped || !canInfuseInto(equipped, candidate)) return;
    const cost = getInfusionCost(equipped, candidate);
    if (
      prev.gold < cost.gold ||
      prev.materials.enchantPowder < cost.enchantPowder ||
      prev.materials.ancientFragment < cost.ancientFragment
    ) {
      pushLog(
        `Aktarım için ${cost.gold.toLocaleString('tr-TR')} Altın, ${cost.enchantPowder} Efsun Tozu ve ${cost.ancientFragment} Kadim Parça gerekli.`
      );
      return;
    }
    const { nextEquipped, strippedOld, returnedStones } = performItemInfusion(equipped, candidate);
    sound.playUpgradeSuccess();
    if (nextEquipped.rarity === 'mythic' || nextEquipped.rarity === 'legendary') {
      triggerLootFlash(nextEquipped.rarity);
    }
    pushLog(
      `♻️ Aktarım Tamamlandı! ${equipped.name} emeği (Taş/Aspect/Masterwork/Evrim/+) → ${nextEquipped.name} üzerine taşındı ve kuşanıldı!` +
        (returnedStones.length > 0 ? ` (+${returnedStones.length} taş güvenle çantaya döndü)` : '')
    );
    setPlayer((cur) => {
      const cFromBag = cur.inventory.find((i) => i.id === candidateId);
      const cFromVault = cFromBag ? undefined : (cur.vault ?? []).find((i) => i.id === candidateId);
      const cCandidate = cFromBag ?? cFromVault;
      if (!cCandidate) return cur;
      const cEq = cur.equipment[cCandidate.slot];
      if (!cEq || !canInfuseInto(cEq, cCandidate)) return cur;
      if (
        cur.gold < cost.gold ||
        cur.materials.enchantPowder < cost.enchantPowder ||
        cur.materials.ancientFragment < cost.ancientFragment
      ) {
        return cur;
      }
      const res = performItemInfusion(cEq, cCandidate);
      const nextInv = cFromBag
        ? [res.strippedOld, ...cur.inventory.filter((i) => i.id !== cCandidate.id)]
        : [res.strippedOld, ...cur.inventory];
      const nextVault = cFromVault
        ? (cur.vault ?? []).filter((i) => i.id !== cCandidate.id)
        : cur.vault;
      // Preserve returned stones safely without silently deleting existing stones
      const nextStones =
        res.returnedStones.length > 0 ? [...res.returnedStones, ...cur.stones] : cur.stones;
      return {
        ...cur,
        gold: cur.gold - cost.gold,
        materials: {
          ...cur.materials,
          enchantPowder: cur.materials.enchantPowder - cost.enchantPowder,
          ancientFragment: cur.materials.ancientFragment - cost.ancientFragment,
        },
        equipment: { ...cur.equipment, [cCandidate.slot]: res.nextEquipped },
        inventory: nextInv,
        vault: nextVault,
        stones: nextStones,
      };
    });
  };

  const handleInfuseBestFromVault = () => {
    const snap = playerRef.current;
    const plan: string[] = [];
    let simGold = snap.gold;
    let simPowder = snap.materials.enchantPowder;
    let simFragment = snap.materials.ancientFragment;
    let simReturnedStones = 0;
    let hadMythicOrLeg = false;
    const snapVault = snap.vault ?? [];

    for (const sl of ALL_EQUIP_SLOTS) {
      const eq = snap.equipment[sl];
      if (!eq) continue;
      const eqTier = eq.itemTier ?? 0;
      const best = snapVault
        .filter(
          (it) =>
            it.slot === sl &&
            it.itemLevel <= snap.level &&
            canInfuseInto(eq, it) &&
            (compareItemPotentialPct(it, eq) > 0 || (it.itemTier ?? 0) > eqTier)
        )
        .sort(
          (a, b) =>
            compareItemPotentialPct(b, eq) - compareItemPotentialPct(a, eq) ||
            (b.itemTier ?? 0) - (a.itemTier ?? 0) ||
            compareItemPowerPct(b, eq) - compareItemPowerPct(a, eq)
        )[0];
      if (!best) continue;
      const cost = getInfusionCost(eq, best);
      if (simGold < cost.gold || simPowder < cost.enchantPowder || simFragment < cost.ancientFragment) {
        continue;
      }
      simGold -= cost.gold;
      simPowder -= cost.enchantPowder;
      simFragment -= cost.ancientFragment;
      const preview = performItemInfusion(eq, best);
      simReturnedStones += preview.returnedStones.length;
      if (preview.nextEquipped.rarity === 'mythic' || preview.nextEquipped.rarity === 'legendary') {
        hadMythicOrLeg = true;
      }
      plan.push(best.id);
    }

    if (plan.length === 0) {
      pushLog('Kasadan aktarılabilecek uygun veya kaynağı yeten güçlenebilir eşya bulunamadı.');
      return;
    }

    sound.playUpgradeSuccess();
    if (hadMythicOrLeg) triggerLootFlash('legendary');
    pushLog(
      `⚡ Kasadan ${plan.length} yuva için en iyi eşyalar aktarıldı ve kuşanıldı!` +
        (simReturnedStones > 0 ? ` (+${simReturnedStones} taş güvenle çantaya döndü)` : '')
    );

    setPlayer((cur) => {
      let gold = cur.gold;
      let enchantPowder = cur.materials.enchantPowder;
      let ancientFragment = cur.materials.ancientFragment;
      const nextEq = { ...cur.equipment };
      const removedIds = new Set<string>();
      const strippedOlds: Item[] = [];
      const returnedStones: typeof cur.stones = [];
      const vaultItems = cur.vault ?? [];
      let applied = 0;

      for (const candidateId of plan) {
        const candidate = vaultItems.find((it) => it.id === candidateId);
        if (!candidate || removedIds.has(candidate.id) || candidate.itemLevel > cur.level) continue;
        const eq = nextEq[candidate.slot];
        if (!eq || !canInfuseInto(eq, candidate)) continue;
        const cost = getInfusionCost(eq, candidate);
        if (gold < cost.gold || enchantPowder < cost.enchantPowder || ancientFragment < cost.ancientFragment) {
          continue;
        }
        gold -= cost.gold;
        enchantPowder -= cost.enchantPowder;
        ancientFragment -= cost.ancientFragment;
        const res = performItemInfusion(eq, candidate);
        nextEq[candidate.slot] = res.nextEquipped;
        removedIds.add(candidate.id);
        strippedOlds.push(res.strippedOld);
        if (res.returnedStones.length > 0) returnedStones.push(...res.returnedStones);
        applied += 1;
      }

      if (applied === 0) return cur;
      return {
        ...cur,
        gold,
        materials: {
          ...cur.materials,
          enchantPowder,
          ancientFragment,
        },
        equipment: nextEq,
        inventory: [...strippedOlds, ...cur.inventory],
        vault: vaultItems.filter((it) => !removedIds.has(it.id)),
        stones: returnedStones.length > 0 ? [...returnedStones, ...cur.stones] : cur.stones,
      };
    });
  };

  const handleRerollItemAwakening = (itemId: string) => {
    const prev = playerRef.current;
    let target: Item | null = null;
    for (const sl of ALL_EQUIP_SLOTS) {
      if (prev.equipment[sl]?.id === itemId) target = prev.equipment[sl];
    }
    if (!target) target = prev.inventory.find((i) => i.id === itemId) ?? null;
    if (!target) target = (prev.vault ?? []).find((i) => i.id === itemId) ?? null;
    if (!target || !target.awakenedPerk) return;
    const cost = getAwakenRerollCost(target);
    if (
      prev.gold < cost.gold ||
      prev.materials.ancientFragment < cost.ancientFragment ||
      prev.materials.arcaneDust < cost.arcaneDust
    ) {
      pushLog(
        `Uyanış yenilemek için ${cost.gold.toLocaleString('tr-TR')} Altın, ${cost.ancientFragment} Kadim Parça ve ${cost.arcaneDust} Büyü Özü gerekli.`
      );
      return;
    }
    const nextPerk = rollAwakenPerk(target.awakenedPerk.id);
    sound.playFuse();
    pushLog(`🌟 ${target.name} Uyanışı yenilendi → [${nextPerk.label}] (${nextPerk.desc})`);
    setPlayer((cur) => {
      if (
        cur.gold < cost.gold ||
        cur.materials.ancientFragment < cost.ancientFragment ||
        cur.materials.arcaneDust < cost.arcaneDust
      ) {
        return cur;
      }
      const inVault = (cur.vault ?? []).some((i) => i.id === itemId);
      const patched = inVault
        ? {
            ...cur,
            vault: (cur.vault ?? []).map((i) => (i.id === itemId ? { ...i, awakenedPerk: nextPerk } : i)),
          }
        : updateItemAnywhere(cur, itemId, (it) => ({ ...it, awakenedPerk: nextPerk }));
      return {
        ...patched,
        gold: cur.gold - cost.gold,
        materials: {
          ...cur.materials,
          ancientFragment: cur.materials.ancientFragment - cost.ancientFragment,
          arcaneDust: cur.materials.arcaneDust - cost.arcaneDust,
        },
      };
    });
  };

  // V2: Smart Loot Filter & Build Preset Handlers
  const handleUpdateLootFilter = (next: LootFilterConfig) => {
    setPlayer((prev) => ({ ...prev, lootFilter: next }));
  };

  const handleSaveBuildPreset = (slotId: string, name: string) => {
    const equipmentIds: Partial<Record<EquipSlot, string>> = {};
    for (const sl of ALL_EQUIP_SLOTS) {
      const it = player.equipment[sl];
      if (it) equipmentIds[sl] = it.id;
    }
    const preset: BuildPreset = {
      id: slotId,
      name: name.slice(0, 24),
      equipmentIds,
      skillRanks: { ...player.skillRanks },
      skillMastery: { ...(player.skillMastery ?? {}) },
      activeTactics: [...(player.activeTactics ?? [])],
      activeCurses: [...(player.activeCurses ?? [])],
      activePetId: player.activePetId ?? null,
      activeTitle: player.activeTitle ?? null,
      savedAt: Date.now(),
    };
    setPlayer((prev) => {
      const others = (prev.buildPresets ?? []).filter((x) => x.id !== slotId);
      return { ...prev, buildPresets: [...others, preset] };
    });
    sound.playSkill();
    pushLog(`📋 Build şablonu kaydedildi: ${preset.name}`);
  };

  const applySkillLayoutSafely = (
    prev: PlayerProgress,
    wantRanks: Record<string, number>,
    wantMastery?: Record<string, number>
  ) => {
    const classSkills = HERO_CLASSES[prev.heroClass].skills;
    const validIds = new Set(classSkills.map((s) => s.id));
    const firstId = classSkills[0].id;
    const curRankSpent = Object.values(prev.skillRanks).reduce((a, b) => a + b, 0);
    const curMastSpent = Object.values(prev.skillMastery ?? {}).reduce(
      (sum, m) => sum + getSkillMasterySpent(m),
      0
    );
    let budget = prev.skillPoints + Math.max(0, curRankSpent - 1) + curMastSpent;
    const nextRanks: Record<string, number> = { [firstId]: 1 };
    const nextMastery: Record<string, number> = {};

    for (const sk of classSkills) {
      if (!validIds.has(sk.id)) continue;
      const desired = Math.max(0, Math.min(sk.maxRank, Math.floor(wantRanks[sk.id] ?? 0)));
      const start = sk.id === firstId ? 1 : 0;
      const need = Math.max(0, desired - start);
      const take = Math.min(need, budget);
      if (start + take > 0) {
        nextRanks[sk.id] = start + take;
        budget -= take;
      }
    }
    if (wantMastery) {
      for (const sk of classSkills) {
        const wantM = Math.max(0, Math.min(3, Math.floor(wantMastery[sk.id] ?? 0)));
        if ((nextRanks[sk.id] ?? 0) >= sk.maxRank && wantM > 0) {
          let curM = 0;
          for (let step = 1; step <= wantM; step++) {
            const c = step * 2;
            if (budget >= c) {
              budget -= c;
              curM = step;
            }
          }
          if (curM > 0) nextMastery[sk.id] = curM;
        }
      }
    }
    return { skillRanks: nextRanks, skillMastery: nextMastery, skillPoints: budget };
  };

  const handleApplyBuildPreset = (preset: BuildPreset) => {
    setPlayer((prev) => {
      const pool: Item[] = [...prev.inventory];
      for (const sl of ALL_EQUIP_SLOTS) {
        if (prev.equipment[sl]) pool.push(prev.equipment[sl]!);
      }
      const nextEq: Record<EquipSlot, Item | null> = { ...prev.equipment };
      const usedIds = new Set<string>();
      for (const sl of ALL_EQUIP_SLOTS) {
        const wantId = preset.equipmentIds[sl];
        if (!wantId) continue;
        const found = pool.find((x) => x.id === wantId && x.slot === sl);
        if (found) {
          nextEq[sl] = found;
          usedIds.add(found.id);
        }
      }
      const nextInv = pool.filter(
        (x) => !usedIds.has(x.id) && !Object.values(nextEq).some((eq) => eq?.id === x.id)
      );
      const sk = applySkillLayoutSafely(prev, preset.skillRanks, preset.skillMastery);
      return {
        ...prev,
        equipment: nextEq,
        inventory: nextInv,
        skillRanks: sk.skillRanks,
        skillMastery: sk.skillMastery,
        skillPoints: sk.skillPoints,
        activeTactics: preset.activeTactics ? [...preset.activeTactics] : prev.activeTactics,
        activeCurses: preset.activeCurses ? [...preset.activeCurses] : prev.activeCurses,
        activePetId: preset.activePetId !== undefined ? preset.activePetId : prev.activePetId,
        activeTitle: preset.activeTitle !== undefined ? preset.activeTitle : prev.activeTitle,
      };
    });
    sound.playLevelUp();
    pushLog(`✅ Build şablonu yüklendi (ekipman + yetenekler): ${preset.name}`);
  };

  const handleApplySharedSkillBuild = (shared: DecodedBuildShare) => {
    setPlayer((prev) => {
      const sk = applySkillLayoutSafely(prev, shared.skillRanks, shared.skillMastery);
      return {
        ...prev,
        skillRanks: sk.skillRanks,
        skillMastery: sk.skillMastery,
        skillPoints: sk.skillPoints,
      };
    });
    sound.playLevelUp();
    pushLog(`📋 Paylaşılan yetenek dizilimi uygulandı: ${shared.name}`);
  };

  const handleApplyFilterToBag = () => {
    const f = player.lootFilter;
    if (!f?.enabled) {
      pushLog('Önce Akıllı Ganimet Filtresini açmalısın.');
      return;
    }
    let soldCount = 0;
    let salvagedCount = 0;
    let goldGain = 0;
    let lockedCount = 0;
    const matAdd = { ironOre: 0, arcaneDust: 0, shadowLeather: 0, enchantPowder: 0, ancientFragment: 0 };

    setPlayer((prev) => {
      const nextInv: Item[] = [];
      for (const it of prev.inventory) {
        const ev = evaluateLootFilter(it, f, prev.equipment[it.slot]);
        if (!ev.keep) {
          if (f.action === 'sell') {
            soldCount += 1;
            goldGain += it.sellPrice;
          } else {
            const y = getSalvageYield(it);
            matAdd.ironOre += y.ironOre;
            matAdd.arcaneDust += y.arcaneDust;
            matAdd.shadowLeather += y.shadowLeather;
            matAdd.enchantPowder += y.enchantPowder;
            matAdd.ancientFragment += y.ancientFragment;
            salvagedCount += 1;
          }
        } else if (ev.autoLock && !it.locked) {
          lockedCount += 1;
          nextInv.push({ ...it, locked: true });
        } else {
          nextInv.push(it);
        }
      }
      return {
        ...prev,
        inventory: nextInv,
        gold: prev.gold + goldGain,
        materials: {
          ironOre: prev.materials.ironOre + matAdd.ironOre,
          arcaneDust: prev.materials.arcaneDust + matAdd.arcaneDust,
          shadowLeather: prev.materials.shadowLeather + matAdd.shadowLeather,
          enchantPowder: prev.materials.enchantPowder + matAdd.enchantPowder,
          ancientFragment: prev.materials.ancientFragment + matAdd.ancientFragment,
        },
      };
    });
    if (soldCount + salvagedCount + lockedCount > 0) {
      setLootStats((prev) => ({
        salvaged: prev.salvaged + salvagedCount,
        sold: prev.sold + soldCount,
        goldEarned: prev.goldEarned + goldGain,
        autoLocked: prev.autoLocked + lockedCount,
      }));
      sound.playSkill();
      pushLog(
        `🧹 Filtre çantaya uygulandı: ${salvagedCount} parçalandı, ${soldCount} satıldı (+${goldGain.toLocaleString('tr-TR')} Altın), ${lockedCount} kilitlendi.`
      );
    } else {
      pushLog('Çantada filtreye uyan temizlenecek eşya bulunamadı.');
    }
  };

  const handleUnlockAllBagItems = () => {
    const lockedCount = playerRef.current.inventory.filter((it) => it.locked).length;
    if (lockedCount === 0) return;
    setPlayer((prev) => ({
      ...prev,
      inventory: prev.inventory.map((it) => (it.locked ? { ...it, locked: false } : it)),
    }));
    pushLog(`🔓 Çantadaki ${lockedCount} eşyanın kilidi açıldı.`);
  };

  const handleDisableSmartFilter = () => {
    setPlayer((prev) => ({
      ...prev,
      lootFilter: { ...(prev.lootFilter ?? createDefaultLootFilter()), enabled: false },
    }));
    pushLog('Akıllı Filtre (V2) kapatıldı — artık Envanterdeki Oto İşlem ayarı geçerli.');
  };

  const handleToggleBulkAuto = () => {
    const nextVal = !(playerRef.current.bulkAutoEnabled ?? true);
    setPlayer((prev) => ({ ...prev, bulkAutoEnabled: nextVal }));
    pushLog(nextVal ? '✅ Oto Sat/Parçala sistemi AÇILDI.' : '⏸ Oto Sat/Parçala sistemi KAPATILDI (tüm düşenler çantaya gelir).');
  };

  const handleToggleAutoVault = () => {
    const nextVal = !(playerRef.current.autoVaultEnabled ?? false);
    setPlayer((prev) => ({ ...prev, autoVaultEnabled: nextVal }));
    pushLog(
      nextVal
        ? '🟣 Oto Kasa AÇILDI (Evrimli, +12 veya K%112+/2+GA Mitik eşyalar direkt Kasaya gider).'
        : 'Oto Kasa kapatıldı.'
    );
  };

  const handleMoveItemToVault = (itemId: string) => {
    setPlayer((prev) => {
      const target = prev.inventory.find((i) => i.id === itemId);
      if (!target) return prev;
      pushLog(`🟣 ${target.name} Değerli Envantere (Kasaya) taşındı.`);
      return {
        ...prev,
        inventory: prev.inventory.filter((i) => i.id !== itemId),
        vault: [{ ...target, locked: true }, ...(prev.vault ?? [])],
      };
    });
  };

  const handleMoveItemFromVault = (itemId: string) => {
    setPlayer((prev) => {
      const target = (prev.vault ?? []).find((i) => i.id === itemId);
      if (!target) return prev;
      return {
        ...prev,
        vault: (prev.vault ?? []).filter((i) => i.id !== itemId),
        inventory: trimInventorySafely([target, ...prev.inventory], getPlayerMaxInventory(prev)),
      };
    });
  };

  const handleMoveStrongItemsToVault = () => {
    const cur = playerRef.current;
    const toVault = cur.inventory.filter((it) => isVaultWorthyItem(it));
    if (toVault.length === 0) {
      pushLog('Çantada kasaya taşınacak güçlü eşya bulunamadı (Evrimli, +12 veya K%112+/2+GA Mitik).');
      return;
    }
    const moveIds = new Set(toVault.map((i) => i.id));
    setPlayer((prev) => ({
      ...prev,
      inventory: prev.inventory.filter((i) => !moveIds.has(i.id)),
      vault: [...toVault.map((i) => ({ ...i, locked: true })), ...(prev.vault ?? [])],
    }));
    pushLog(`🟣 ${toVault.length} güçlü eşya Kasaya taşındı!`);
  };

  const handleExpandInventory = () => {
    setPlayer((prev) => {
      const curBonus = prev.inventoryBonusSlots ?? 0;
      const cost = getBagExpansionCost(curBonus, false);
      if (prev.gold < cost.gold || prev.materials.ancientFragment < cost.ancientFragment) return prev;
      const nextBonus = curBonus + INVENTORY_EXPAND_STEP;
      sound.playFuse();
      pushLog(`🎒 Çanta kapasitesi +${INVENTORY_EXPAND_STEP} genişletildi! Yeni limit: ${MAX_INVENTORY + nextBonus}`);
      return {
        ...prev,
        gold: prev.gold - cost.gold,
        materials: {
          ...prev.materials,
          ancientFragment: prev.materials.ancientFragment - cost.ancientFragment,
        },
        inventoryBonusSlots: nextBonus,
      };
    });
  };

  const handleExpandStoneBag = () => {
    setPlayer((prev) => {
      const curBonus = prev.stoneBagBonusSlots ?? 0;
      const cost = getBagExpansionCost(curBonus, true);
      if (prev.gold < cost.gold || prev.materials.ancientFragment < cost.ancientFragment) return prev;
      const nextBonus = curBonus + STONE_BAG_EXPAND_STEP;
      sound.playFuse();
      pushLog(`💎 Taş çantası +${STONE_BAG_EXPAND_STEP} genişletildi! Yeni limit: ${MAX_STONES + nextBonus}`);
      return {
        ...prev,
        gold: prev.gold - cost.gold,
        materials: {
          ...prev.materials,
          ancientFragment: prev.materials.ancientFragment - cost.ancientFragment,
        },
        stoneBagBonusSlots: nextBonus,
      };
    });
  };

  // === V6 Handlers: Auto-Push, Bulk Slot Expand, Loot Profiles, Vault 2.0, Auto-Hybrid, Stone Salvage ===
  changeDungeonTierRef.current = handleChangeDungeonTier;

  const handleToggleAutoTierPush = () => {
    const nextVal = !(playerRef.current.autoTierPush ?? false);
    fastKillStreakRef.current = 0;
    setPlayer((prev) => ({ ...prev, autoTierPush: nextVal }));
    pushLog(
      nextVal
        ? '🚀 Akıllı Kademe Tırmanış AÇIK (5 hızlı öldürmede +1, can %25 altına inerse -1).'
        : 'Akıllı Kademe Tırmanış kapatıldı.'
    );
  };

  const handleExpandInventoryBulk = (steps: number) => {
    setPlayer((prev) => {
      let gold = prev.gold;
      let frag = prev.materials.ancientFragment;
      let curBonus = prev.inventoryBonusSlots ?? 0;
      let bought = 0;
      for (let i = 0; i < steps; i++) {
        const cost = getBagExpansionCost(curBonus, false);
        if (gold < cost.gold || frag < cost.ancientFragment) break;
        gold -= cost.gold;
        frag -= cost.ancientFragment;
        curBonus += INVENTORY_EXPAND_STEP;
        bought += 1;
      }
      if (bought === 0) return prev;
      sound.playFuse();
      pushLog(`🎒 Çanta kapasitesi +${bought * INVENTORY_EXPAND_STEP} genişletildi! Yeni limit: ${MAX_INVENTORY + curBonus}`);
      return {
        ...prev,
        gold,
        materials: { ...prev.materials, ancientFragment: frag },
        inventoryBonusSlots: curBonus,
      };
    });
  };

  const handleExpandStoneBagBulk = (steps: number) => {
    setPlayer((prev) => {
      let gold = prev.gold;
      let frag = prev.materials.ancientFragment;
      let curBonus = prev.stoneBagBonusSlots ?? 0;
      let bought = 0;
      for (let i = 0; i < steps; i++) {
        const cost = getBagExpansionCost(curBonus, true);
        if (gold < cost.gold || frag < cost.ancientFragment) break;
        gold -= cost.gold;
        frag -= cost.ancientFragment;
        curBonus += STONE_BAG_EXPAND_STEP;
        bought += 1;
      }
      if (bought === 0) return prev;
      sound.playFuse();
      pushLog(`💎 Taş çantası +${bought * STONE_BAG_EXPAND_STEP} genişletildi! Yeni limit: ${MAX_STONES + curBonus}`);
      return {
        ...prev,
        gold,
        materials: { ...prev.materials, ancientFragment: frag },
        stoneBagBonusSlots: curBonus,
      };
    });
  };

  const handleApplyLootProfile = (profile: 'fast_farm' | 'mythic_vault' | 'gold_farm' | 'collect_all') => {
    setPlayer((prev) => {
      if (profile === 'fast_farm') {
        pushLog('⚙️ Profil: Hızlı Farm (Efsanevi altına oto parçala + Oto Kasa açık).');
        return { ...prev, bulkAutoEnabled: true, autoLootMode: 'salvage', autoLootMaxRarity: 'epic', autoVaultEnabled: true };
      }
      if (profile === 'mythic_vault') {
        pushLog('⚙️ Profil: Sadece Mitik & Kasa (Mitik dahil oto parçala + Oto Kasa açık).');
        return { ...prev, bulkAutoEnabled: true, autoLootMode: 'salvage', autoLootMaxRarity: 'mythic', autoVaultEnabled: true };
      }
      if (profile === 'gold_farm') {
        pushLog('⚙️ Profil: Altın Farmı (Efsanevi dahil oto sat).');
        return { ...prev, bulkAutoEnabled: true, autoLootMode: 'sell', autoLootMaxRarity: 'legendary', autoVaultEnabled: true };
      }
      pushLog('⚙️ Profil: Hepsini Topla (Oto sat/parçala kapalı).');
      return { ...prev, bulkAutoEnabled: false, autoLootMode: 'off' };
    });
  };

  const handleVaultSellItem = (itemId: string) => {
    setPlayer((prev) => {
      const target = (prev.vault ?? []).find((i) => i.id === itemId);
      if (!target || target.locked) return prev;
      const rescued = rescueItemStones(target);
      pushLog(`Kasadan satıldı: ${target.name} (+${target.sellPrice.toLocaleString('tr-TR')} Altın)${rescued.length > 0 ? ` · ${rescued.length} taş kurtarıldı` : ''}.`);
      return {
        ...prev,
        gold: prev.gold + target.sellPrice,
        stones: [...rescued, ...prev.stones].slice(0, getPlayerMaxStones(prev)),
        vault: (prev.vault ?? []).filter((i) => i.id !== itemId),
      };
    });
  };

  const handleVaultSalvageItem = (itemId: string) => {
    setPlayer((prev) => {
      const target = (prev.vault ?? []).find((i) => i.id === itemId);
      if (!target || target.locked) return prev;
      const rescued = rescueItemStones(target);
      const y = getSalvageYield(target);
      pushLog(`Kasadan parçalandı: ${target.name}${rescued.length > 0 ? ` · ${rescued.length} taş kurtarıldı` : ''}.`);
      return {
        ...prev,
        stones: [...rescued, ...prev.stones].slice(0, getPlayerMaxStones(prev)),
        vault: (prev.vault ?? []).filter((i) => i.id !== itemId),
        materials: {
          ironOre: prev.materials.ironOre + y.ironOre,
          arcaneDust: prev.materials.arcaneDust + y.arcaneDust,
          shadowLeather: prev.materials.shadowLeather + y.shadowLeather,
          enchantPowder: prev.materials.enchantPowder + y.enchantPowder,
          ancientFragment: prev.materials.ancientFragment + y.ancientFragment,
        },
      };
    });
  };

  const handleCleanVaultBulk = (
    mode: 'weaker_salvage' | 'weaker_sell' | 'all_unlocked_salvage' | 'all_unlocked_sell'
  ) => {
    const isSell = mode === 'weaker_sell' || mode === 'all_unlocked_sell';
    const onlyWeaker = mode === 'weaker_salvage' || mode === 'weaker_sell';
    let removedCount = 0;
    let rescuedCount = 0;
    let totalGold = 0;
    let totalPowder = 0;
    let totalFrag = 0;

    setPlayer((prev) => {
      const vault = prev.vault ?? [];
      if (vault.length === 0) return prev;
      const keep: Item[] = [];
      const rescuedStones: Stone[] = [];
      let iron = 0;
      let dust = 0;
      let leather = 0;
      let powder = 0;
      let frag = 0;
      let goldGain = 0;
      let removed = 0;

      for (const it of vault) {
        if (it.locked) {
          keep.push(it);
          continue;
        }
        if (onlyWeaker) {
          const eq = prev.equipment[it.slot];
          const curPct = compareItemPowerPct(it, eq);
          const potPct = compareItemPotentialPct(it, eq);
          const invested =
            (it.evolutionTier ?? 0) > 0 ||
            (it.masterworkLevel ?? 0) > 0 ||
            Boolean(it.imprintedAspect);
          if (invested || curPct > 0 || potPct > 0) {
            keep.push(it);
            continue;
          }
        }
        const rescued = rescueItemStones(it);
        if (rescued.length > 0) rescuedStones.push(...rescued);
        if (isSell) {
          goldGain += it.sellPrice;
        } else {
          const y = getSalvageYield(it);
          iron += y.ironOre;
          dust += y.arcaneDust;
          leather += y.shadowLeather;
          powder += y.enchantPowder;
          frag += y.ancientFragment;
        }
        removed += 1;
      }

      if (removed === 0) return prev;
      removedCount = removed;
      rescuedCount = rescuedStones.length;
      totalGold = goldGain;
      totalPowder = powder;
      totalFrag = frag;

      return {
        ...prev,
        gold: prev.gold + goldGain,
        vault: keep,
        stones: [...rescuedStones, ...prev.stones].slice(0, getPlayerMaxStones(prev)),
        materials: isSell
          ? prev.materials
          : {
              ...prev.materials,
              ironOre: prev.materials.ironOre + iron,
              arcaneDust: prev.materials.arcaneDust + dust,
              shadowLeather: prev.materials.shadowLeather + leather,
              enchantPowder: prev.materials.enchantPowder + powder,
              ancientFragment: prev.materials.ancientFragment + frag,
            },
      };
    });

    if (removedCount === 0) {
      pushLog('Kasada temizlenecek uygun eşya bulunamadı.');
      return;
    }
    sound.playFuse();
    const stoneNote = rescuedCount > 0 ? ` · ${rescuedCount} taş kurtarıldı` : '';
    if (isSell) {
      pushLog(
        `🧹 Kasa Temizlendi: ${removedCount} eşya satıldı (+${formatBigNum(totalGold)} Altın${stoneNote}).`
      );
    } else {
      pushLog(
        `🧹 Kasa Temizlendi: ${removedCount} eşya parçalandı (+${formatBigNum(totalPowder)} Toz, +${formatBigNum(totalFrag)} Parça${stoneNote}).`
      );
    }
  };

  const handleAutoSynthesizeHybrids = () => {
    setPlayer((prev) => {
      let current = [...prev.stones];
      let gold = prev.gold;
      let frag = prev.materials.ancientFragment;
      let createdK7 = 0;
      let mergedHybrids = 0;

      // Pass 1: pair different K6 stat stones -> K7 hybrid
      let keepTrying = true;
      while (keepTrying) {
        keepTrying = false;
        const k6s = current.filter((s) => s.tier === 6 && s.kind !== 'rune' && s.kind !== 'hybrid');
        if (k6s.length < 2) break;
        const first = k6s[0];
        const second = k6s.find((s) => s.id !== first.id && canSynthesizeHybrid(first, s));
        if (!second) break;
        if (gold < 45_000 || frag < 5) break;
        gold -= 45_000;
        frag -= 5;
        const hybrid = buildHybridStone(first, second);
        current = [hybrid, ...current.filter((s) => s.id !== first.id && s.id !== second.id)];
        createdK7 += 1;
        keepTrying = true;
      }

      // Pass 2: merge hybrid + hybrid -> higher tier (unlimited)
      keepTrying = true;
      while (keepTrying) {
        keepTrying = false;
        const hybrids = current.filter((s) => s.kind === 'hybrid' && s.tier >= 7).sort((a, b) => a.tier - b.tier);
        if (hybrids.length < 2) break;
        const sA = hybrids[0];
        const sB = hybrids.find((s) => s.id !== sA.id && canSynthesizeHybrid(sA, s));
        if (!sB) break;
        const mergeTier = Math.max(sA.tier, sB.tier);
        const goldCost = Math.round(65_000 * Math.pow(1.35, Math.min(mergeTier - 7, 25)));
        const fragCost = Math.max(6, 6 + (mergeTier - 7) * 2);
        if (gold < goldCost || frag < fragCost) break;
        gold -= goldCost;
        frag -= fragCost;
        const hybrid = buildHybridStone(sA, sB);
        current = [hybrid, ...current.filter((s) => s.id !== sA.id && s.id !== sB.id)];
        mergedHybrids += 1;
        keepTrying = true;
      }

      if (createdK7 === 0 && mergedHybrids === 0) {
        pushLog('Oto Melez: Uygun taş çifti veya yeterli Altın/Kadim Parça yok.');
        return prev;
      }
      sound.playLevelUp();
      triggerLootFlash('mythic');
      pushLog(`✨ Oto Melez tamamlandı: ${createdK7} yeni K7 Melez · ${mergedHybrids} Melez yükseltme!`);
      return {
        ...prev,
        gold,
        materials: { ...prev.materials, ancientFragment: frag },
        stones: current.slice(0, getPlayerMaxStones(prev)),
      };
    });
  };

  const handleSalvageStonesByMaxTier = (maxTier: number) => {
    setPlayer((prev) => {
      let salvaged = 0;
      let shards = 0;
      let powder = 0;
      let frag = 0;
      const kept: Stone[] = [];
      for (const s of prev.stones) {
        if (s.tier <= maxTier && s.kind !== 'hybrid') {
          const y = getStoneSalvageYield(s);
          shards += y.runeShards;
          powder += y.enchantPowder;
          frag += y.ancientFragment;
          salvaged += 1;
        } else {
          kept.push(s);
        }
      }
      if (salvaged === 0) return prev;
      sound.playFuse();
      pushLog(`🔮 ${salvaged} taş parçalandı → +${shards} Rün Özü, +${powder} Toz${frag > 0 ? `, +${frag} Kadim` : ''}!`);
      return {
        ...prev,
        stones: kept,
        runeShards: (prev.runeShards ?? 0) + shards,
        materials: {
          ...prev.materials,
          enchantPowder: prev.materials.enchantPowder + powder,
          ancientFragment: prev.materials.ancientFragment + frag,
        },
      };
    });
  };

  const handleCraftStone = (kind: StoneKind, tier: 1 | 2 | 3 | 4 | 5 | 6, qty: number) => {
    setPlayer((prev) => {
      const unit = getStoneCraftCost(kind, tier);
      const count = Math.max(1, Math.min(20, Math.floor(qty)));
      const totalGold = unit.gold * count;
      const totalPow = unit.enchantPowder * count;
      const totalDust = unit.arcaneDust * count;
      const totalFrag = unit.ancientFragment * count;
      if (
        prev.gold < totalGold ||
        prev.materials.enchantPowder < totalPow ||
        prev.materials.arcaneDust < totalDust ||
        prev.materials.ancientFragment < totalFrag
      ) {
        return prev;
      }
      const crafted = Array.from({ length: count }, () => buildStoneByKindAndTier(kind, tier));
      sound.playFuse();
      pushLog(`💎 ${count} adet ${crafted[0].name} (K${tier}) üretildi!`);
      return {
        ...prev,
        gold: prev.gold - totalGold,
        materials: {
          ...prev.materials,
          enchantPowder: prev.materials.enchantPowder - totalPow,
          arcaneDust: prev.materials.arcaneDust - totalDust,
          ancientFragment: prev.materials.ancientFragment - totalFrag,
        },
        stones: [...crafted, ...prev.stones].slice(0, getPlayerMaxStones(prev)),
      };
    });
  };

  const handleCraftRune = (type?: RuneTypeId) => {
    setPlayer((prev) => {
      const cost = getRuneCraftCost(Boolean(type));
      const curShards = prev.runeShards ?? 0;
      if (
        prev.gold < cost.gold ||
        curShards < cost.runeShards ||
        prev.materials.arcaneDust < cost.arcaneDust
      ) {
        return prev;
      }
      const chosenType = type ?? ALL_RUNE_TYPES[Math.floor(Math.random() * ALL_RUNE_TYPES.length)];
      const rune = createRune(chosenType, 1, 0);
      sound.playLoot();
      pushLog(`🔮 Yeni Kadim Rün üretildi: ${rune.name} (K1)!`);
      return {
        ...prev,
        gold: prev.gold - cost.gold,
        runeShards: curShards - cost.runeShards,
        materials: {
          ...prev.materials,
          arcaneDust: prev.materials.arcaneDust - cost.arcaneDust,
        },
        runes: [rune, ...(prev.runes ?? [])],
      };
    });
  };

  const handleToggleEquipRune = (runeId: string) => {
    setPlayer((prev) => {
      const eq = [...(prev.equippedRuneIds ?? [])];
      if (eq.includes(runeId)) {
        return { ...prev, equippedRuneIds: eq.filter((id) => id !== runeId) };
      }
      if (eq.length >= MAX_EQUIPPED_RUNES) return prev;
      sound.playLoot();
      return { ...prev, equippedRuneIds: [...eq, runeId] };
    });
  };

  const handleUpgradeRuneTier = (runeId: string, max = false) => {
    setPlayer((prev) => {
      const list = [...(prev.runes ?? [])];
      const idx = list.findIndex((r) => r.id === runeId);
      if (idx === -1) return prev;
      let gold = prev.gold;
      let shards = prev.runeShards ?? 0;
      let frag = prev.materials.ancientFragment;
      let curRune: RuneItem = { ...list[idx] };
      let steps = 0;
      const limit = max ? 50 : 1;
      while (steps < limit) {
        const cost = getRuneUpgradeTierCost(curRune.tier);
        if (gold < cost.gold || shards < cost.runeShards || frag < cost.ancientFragment) break;
        gold -= cost.gold;
        shards -= cost.runeShards;
        frag -= cost.ancientFragment;
        curRune = {
          ...curRune,
          tier: curRune.tier + 1,
          rarity: getRuneRarityForTier(curRune.tier + 1),
        };
        steps += 1;
      }
      if (steps === 0) return prev;
      list[idx] = curRune;
      sound.playLevelUp();
      pushLog(`🔮 ${curRune.name} kademesi yükseldi → K${curRune.tier}! (+${steps})`);
      return {
        ...prev,
        gold,
        runeShards: shards,
        materials: { ...prev.materials, ancientFragment: frag },
        runes: list,
      };
    });
  };

  const handlePolishRune = (runeId: string, max = false) => {
    setPlayer((prev) => {
      const list = [...(prev.runes ?? [])];
      const idx = list.findIndex((r) => r.id === runeId);
      if (idx === -1) return prev;
      let gold = prev.gold;
      let powder = prev.materials.enchantPowder;
      let shards = prev.runeShards ?? 0;
      let curRune: RuneItem = { ...list[idx] };
      let steps = 0;
      const limit = max ? 50 : 1;
      while (steps < limit) {
        const cost = getRunePolishCost(curRune.polish, curRune.tier);
        if (gold < cost.gold || powder < cost.enchantPowder || shards < cost.runeShards) break;
        gold -= cost.gold;
        powder -= cost.enchantPowder;
        shards -= cost.runeShards;
        curRune = { ...curRune, polish: curRune.polish + 1 };
        steps += 1;
      }
      if (steps === 0) return prev;
      list[idx] = curRune;
      sound.playFuse();
      pushLog(`✨ ${curRune.name} parlatıldı → +${curRune.polish}! (+${steps})`);
      return {
        ...prev,
        gold,
        runeShards: shards,
        materials: { ...prev.materials, enchantPowder: powder },
        runes: list,
      };
    });
  };

  const handleFuseAllRunes = () => {
    setPlayer((prev) => {
      let current = [...(prev.runes ?? [])];
      const eqSet = new Set(prev.equippedRuneIds ?? []);
      let merges = 0;
      let changed = true;
      while (changed) {
        changed = false;
        const groups = new Map<string, RuneItem[]>();
        for (const r of current) {
          if (eqSet.has(r.id)) continue;
          const key = `${r.type}-${r.tier}`;
          const arr = groups.get(key) ?? [];
          arr.push(r);
          groups.set(key, arr);
        }
        const toRemove = new Set<string>();
        const toAdd: RuneItem[] = [];
        for (const arr of groups.values()) {
          while (arr.length >= 2) {
            const a = arr.pop()!;
            const b = arr.pop()!;
            toRemove.add(a.id);
            toRemove.add(b.id);
            toAdd.push(createRune(a.type, Math.max(a.tier, b.tier) + 1, Math.max(a.polish, b.polish)));
            merges += 1;
            changed = true;
          }
        }
        if (toRemove.size > 0) {
          current = [...toAdd, ...current.filter((r) => !toRemove.has(r.id))];
        }
      }
      if (merges === 0) {
        pushLog('Birleştirilecek aynı tür ve kademede boşta rün yok.');
        return prev;
      }
      sound.playLevelUp();
      pushLog(`🔮 ${merges} çift rün birleştirilip üst kademeye yükseltildi!`);
      return { ...prev, runes: current };
    });
  };

  const handleUpgradeAllRunes = () => {
    setPlayer((prev) => {
      const eqSet = new Set(prev.equippedRuneIds ?? []);
      if (eqSet.size === 0) return prev;
      const list = [...(prev.runes ?? [])];
      let gold = prev.gold;
      let shards = prev.runeShards ?? 0;
      let frag = prev.materials.ancientFragment;
      let totalSteps = 0;
      for (let i = 0; i < list.length; i++) {
        if (!eqSet.has(list[i].id)) continue;
        let cur = { ...list[i] };
        const cost = getRuneUpgradeTierCost(cur.tier);
        if (gold >= cost.gold && shards >= cost.runeShards && frag >= cost.ancientFragment) {
          gold -= cost.gold;
          shards -= cost.runeShards;
          frag -= cost.ancientFragment;
          cur = { ...cur, tier: cur.tier + 1, rarity: getRuneRarityForTier(cur.tier + 1) };
          list[i] = cur;
          totalSteps += 1;
        }
      }
      if (totalSteps === 0) {
        pushLog('Takılı rünleri yükseltmek için yeterli Altın/Rün Özü/Kadim Parça yok.');
        return prev;
      }
      sound.playFuse();
      pushLog(`✨ ${totalSteps} takılı rünün kademesi +1 yükseltildi!`);
      return {
        ...prev,
        gold,
        runeShards: shards,
        materials: { ...prev.materials, ancientFragment: frag },
        runes: list,
      };
    });
  };

  const handlePolishAllRunes = () => {
    setPlayer((prev) => {
      const eqSet = new Set(prev.equippedRuneIds ?? []);
      if (eqSet.size === 0) return prev;
      const list = [...(prev.runes ?? [])];
      let gold = prev.gold;
      let powder = prev.materials.enchantPowder;
      let shards = prev.runeShards ?? 0;
      let totalSteps = 0;
      for (let i = 0; i < list.length; i++) {
        if (!eqSet.has(list[i].id)) continue;
        let cur = { ...list[i] };
        const cost = getRunePolishCost(cur.polish, cur.tier);
        if (gold >= cost.gold && powder >= cost.enchantPowder && shards >= cost.runeShards) {
          gold -= cost.gold;
          powder -= cost.enchantPowder;
          shards -= cost.runeShards;
          cur = { ...cur, polish: cur.polish + 1 };
          list[i] = cur;
          totalSteps += 1;
        }
      }
      if (totalSteps === 0) {
        pushLog('Takılı rünleri parlatmak için yeterli kaynak yok.');
        return prev;
      }
      sound.playFuse();
      pushLog(`✨ ${totalSteps} takılı rün parlatıldı!`);
      return {
        ...prev,
        gold,
        runeShards: shards,
        materials: { ...prev.materials, enchantPowder: powder },
        runes: list,
      };
    });
  };

  const handleClaimDailyGoal = (goalId: 'kills' | 'bosses' | 'upgrades') => {
    const def = DAILY_GOAL_DEFS.find((g) => g.id === goalId);
    if (!def) return;
    setPlayer((prev) => {
      const dg = ensureDailyGoalsFresh(prev.dailyGoals);
      if (dg.claimed.includes(goalId) || dg[goalId] < def.target) return prev;
      const nextClaimed = [...dg.claimed, goalId];
      const nextStreak = nextClaimed.length >= 3 ? dg.streak + 1 : dg.streak;
      const extraChests = Array.from({ length: def.chests }, () =>
        generateChest(Math.max(10, prev.currentFloor))
      );
      return {
        ...prev,
        gold: prev.gold + def.gold,
        astralEssence: (prev.astralEssence ?? 0) + def.essence,
        chests: [...extraChests, ...prev.chests],
        materials: {
          ...prev.materials,
          enchantPowder: prev.materials.enchantPowder + def.powder,
          ancientFragment: prev.materials.ancientFragment + def.frag,
        },
        dailyGoals: { ...dg, claimed: nextClaimed, streak: nextStreak },
        seasonPass: (() => {
          const sp = ensureSeasonPassState(prev.seasonPass);
          return { ...sp, xp: sp.xp + 180 };
        })(),
      };
    });
    sound.playLevelUp();
    pushLog(`🎯 Günlük Hedef Ödülü Alındı: ${def.label} (${def.rewardText})`);
  };

  // V3.0 Handlers
  const handleEquipCosmetic = (slot: 'wing' | 'aura', id: string | null) => {
    setPlayer((prev) =>
      slot === 'wing' ? { ...prev, equippedWingId: id } : { ...prev, equippedAuraId: id }
    );
  };

  const handleClaimSeasonTier = (tierNum: number) => {
    const def = getSeasonTierDef(tierNum);
    if (!def) return;
    setPlayer((prev) => {
      const sp = ensureSeasonPassState(prev.seasonPass);
      if (sp.xp < def.xpReq || sp.claimedTiers.includes(tierNum)) return prev;
      const extraChests = def.chests
        ? Array.from({ length: def.chests }, () => generateChest(Math.max(10, prev.currentFloor)))
        : [];
      const unlocked = new Set(prev.unlockedCosmetics ?? []);
      if (def.cosmeticId) unlocked.add(def.cosmeticId);
      return {
        ...prev,
        gold: prev.gold + (def.gold ?? 0),
        astralEssence: (prev.astralEssence ?? 0) + (def.essence ?? 0),
        corDraconis: (prev.corDraconis ?? 0) + (def.corDraconis ?? 0),
        biologistExtracts: (prev.biologistExtracts ?? 0) + (def.bioExtract ?? 0),
        monsterStones: (prev.monsterStones ?? 0) + (def.monsterStone ?? 0),
        chests: extraChests.length > 0 ? [...extraChests, ...prev.chests] : prev.chests,
        materials: {
          ...prev.materials,
          enchantPowder: prev.materials.enchantPowder + (def.powder ?? 0),
          ancientFragment: prev.materials.ancientFragment + (def.frag ?? 0),
        },
        unlockedCosmetics: Array.from(unlocked),
        seasonPass: {
          ...sp,
          claimedTiers: [...sp.claimedTiers, tierNum],
        },
      };
    });
    sound.playLevelUp();
    pushLog(`🏆 Sezon Pass #${tierNum} ödülü alındı: ${def.label}`);
  };

  const handleClaimAllSeasonTiers = () => {
    setPlayer((prev) => {
      const sp = ensureSeasonPassState(prev.seasonPass);
      const claimed = new Set(sp.claimedTiers);
      let gold = prev.gold;
      let essence = prev.astralEssence ?? 0;
      let cor = prev.corDraconis ?? 0;
      let bio = prev.biologistExtracts ?? 0;
      let ms = prev.monsterStones ?? 0;
      let powder = prev.materials.enchantPowder;
      let frag = prev.materials.ancientFragment;
      const extraChests: Chest[] = [];
      const unlocked = new Set(prev.unlockedCosmetics ?? []);
      let count = 0;

      const maxUnlockedTier = Math.min(2000, Math.floor(sp.xp / SEASON_XP_PER_TIER));
      for (let t = 1; t <= maxUnlockedTier; t++) {
        if (claimed.has(t)) continue;
        const def = getSeasonTierDef(t);
        if (sp.xp < def.xpReq) continue;
        claimed.add(def.tier);
        gold += def.gold ?? 0;
        essence += def.essence ?? 0;
        cor += def.corDraconis ?? 0;
        bio += def.bioExtract ?? 0;
        ms += def.monsterStone ?? 0;
        powder += def.powder ?? 0;
        frag += def.frag ?? 0;
        if (def.cosmeticId) unlocked.add(def.cosmeticId);
        if (def.chests && extraChests.length < 30) {
          for (let i = 0; i < def.chests && extraChests.length < 30; i++) {
            extraChests.push(generateChest(Math.max(10, prev.currentFloor)));
          }
        }
        count += 1;
      }

      if (count === 0) return prev;
      sound.playLevelUp();
      pushLog(`🏆 ${count} Sezon Pass ödülü tek tıkla alındı!`);
      return {
        ...prev,
        gold,
        astralEssence: essence,
        corDraconis: cor,
        biologistExtracts: bio,
        monsterStones: ms,
        chests: extraChests.length > 0 ? [...extraChests, ...prev.chests] : prev.chests,
        materials: { ...prev.materials, enchantPowder: powder, ancientFragment: frag },
        unlockedCosmetics: Array.from(unlocked),
        seasonPass: { ...sp, claimedTiers: Array.from(claimed) },
      };
    });
  };

  const handleUpdatePvpResult = (won: boolean, ratingDelta: number, goldReward: number) => {
    setPlayer((prev) => {
      const cur = prev.pvp ?? { rating: 1000, wins: 0, losses: 0, totalDuels: 0 };
      const sp = ensureSeasonPassState(prev.seasonPass);
      return {
        ...prev,
        gold: prev.gold + goldReward,
        pvp: {
          ...cur,
          rating: Math.max(0, cur.rating + ratingDelta),
          wins: cur.wins + (won ? 1 : 0),
          losses: cur.losses + (won ? 0 : 1),
          totalDuels: cur.totalDuels + 1,
        },
        seasonPass: { ...sp, xp: sp.xp + (won ? 90 : 35) },
      };
    });
    if (won) sound.playLevelUp();
  };

  const handleSetGuild = useCallback((guildId: string | null, guildName: string | null) => {
    setPlayer((prev) => {
      if (prev.guildId === guildId && prev.guildName === guildName) return prev;
      return { ...prev, guildId, guildName };
    });
  }, []);

  const handleGuildRaidHitReward = (dmg: number, bossDefeated: boolean, weekKey: string) => {
    const bonusGold = Math.min(50_000, Math.round(dmg / 20));
    setPlayer((prev) => {
      const sp = ensureSeasonPassState(prev.seasonPass);
      return {
        ...prev,
        gold: prev.gold + bonusGold,
        guildRaidLastHitAt: Date.now(),
        seasonPass: { ...sp, xp: sp.xp + 100 },
      };
    });
    pushLog(
      `🐉 Lonca Ejderhasına ${dmg.toLocaleString('tr-TR')} hasar! (+${bonusGold.toLocaleString('tr-TR')} Altın, +100 Sezon XP)${
        bossDefeated ? ` [${weekKey} BOSS YENİLDİ!]` : ''
      }`
    );
  };

  const handleClaimGuildWeeklyReward = (weekKey: string) => {
    setPlayer((prev) => {
      if (prev.guildClaimedWeekKey === weekKey) return prev;
      const extraChests = Array.from({ length: 3 }, () =>
        generateChest(Math.max(15, prev.currentFloor))
      );
      return {
        ...prev,
        astralEssence: (prev.astralEssence ?? 0) + 3,
        chests: [...extraChests, ...prev.chests],
        materials: {
          ...prev.materials,
          ancientFragment: prev.materials.ancientFragment + 10,
        },
        guildClaimedWeekKey: weekKey,
      };
    });
    sound.playLevelUp();
    pushLog(`🏰 Lonca Haftalık Zafer Ödülü alındı! (+3 Sandık, +3 Kader Özü, +10 Kadim Parça)`);
  };

  // V4.0 Offline Empire Handlers
  const handleUpgradeTownBuilding = (id: keyof typeof TOWN_BUILDINGS, max = false) => {
    setPlayer((prev) => {
      const town = ensureTownState(prev.town);
      const def = TOWN_BUILDINGS[id];
      let curLv = town.buildings[id] ?? 0;
      let gold = prev.gold;
      let ore = prev.materials.ironOre;
      let steps = 0;
      const limit = max ? def.maxLevel : 1;

      while (steps < limit && curLv < def.maxLevel) {
        const cost = getTownUpgradeCost(id, curLv);
        if (gold < cost.gold || ore < cost.ore) break;
        gold -= cost.gold;
        ore -= cost.ore;
        curLv += 1;
        steps += 1;
      }

      if (steps === 0) return prev;
      return {
        ...prev,
        gold,
        materials: { ...prev.materials, ironOre: ore },
        town: { ...town, buildings: { ...town.buildings, [id]: curLv } },
      };
    });
    sound.playFuse();
  };

  const handleCollectTown = () => {
    setPlayer((prev) => {
      const pending = computeTownPendingYield(prev, Date.now());
      const town = ensureTownState(prev.town);
      return {
        ...prev,
        materials: {
          ...prev.materials,
          ironOre: prev.materials.ironOre + pending.ore,
          enchantPowder: prev.materials.enchantPowder + pending.powder,
          arcaneDust: prev.materials.arcaneDust + pending.dust,
          ancientFragment: prev.materials.ancientFragment + pending.frag,
        },
        corDraconis: (prev.corDraconis ?? 0) + pending.cor,
        town: { ...town, lastCollectedAt: Date.now() },
        party:
          pending.reserveExp > 0
            ? (prev.party ?? []).map((m) => {
                if (m.level >= MAX_LEVEL) return m;
                let lv = m.level;
                let ex = m.exp + pending.reserveExp;
                let next = m.expToNext;
                let pts = m.statPoints;
                let spts = m.skillPoints;
                let mGuard = 0;
                while (mGuard++ < MAX_LEVEL && Number.isFinite(ex) && next > 0 && ex >= next && lv < MAX_LEVEL) {
                  ex -= next;
                  lv += 1;
                  next = expNeededForLevel(lv, prev.charPrestige ?? 0);
                  pts += 5;
                  spts += 1;
                }
                if (lv >= MAX_LEVEL || !Number.isFinite(ex)) ex = next;
                return { ...m, level: lv, exp: ex, expToNext: next, statPoints: pts, skillPoints: spts };
              })
            : prev.party,
      };
    });
    sound.playFuse();
  };

  const handleStartCaravan = (tierId: CaravanTierDef['id']) => {
    const def = CARAVAN_TIERS.find((t) => t.id === tierId);
    if (!def) return;
    setPlayer((prev) => {
      const town = ensureTownState(prev.town);
      const maxSlots = 1 + Math.min(3, Math.floor((town.buildings.caravan + 1) / 2));
      const scaled = computeScaledCaravanReward(def, prev);
      if (town.expeditions.length >= maxSlots || prev.gold < scaled.costGold) return prev;
      const now = Date.now();
      return {
        ...prev,
        gold: prev.gold - scaled.costGold,
        town: {
          ...town,
          expeditions: [
            ...town.expeditions,
            {
              id: `car_${now}_${Math.random().toString(36).slice(2, 6)}`,
              tierId,
              startedAt: now,
              endsAt: now + def.durationSec * 1000,
              label: def.name,
            },
          ],
        },
      };
    });
  };

  const handleClaimCaravan = (expeditionId: string) => {
    setPlayer((prev) => {
      const town = ensureTownState(prev.town);
      const ex = town.expeditions.find((e) => e.id === expeditionId);
      if (!ex || ex.endsAt > Date.now()) return prev;
      const def = CARAVAN_TIERS.find((t) => t.id === ex.tierId);
      if (!def) return prev;
      const scaled = computeScaledCaravanReward(def, prev);
      const asc = ensureAscensionState(prev);
      const extraChests = scaled.chests
        ? Array.from({ length: scaled.chests }, () => generateChest(Math.max(12, prev.currentFloor)))
        : [];
      const gotUnique = Math.random() < def.uniqueChance ? rollOldUniqueAccessory() : null;
      return {
        ...prev,
        gold: prev.gold + scaled.gold,
        corDraconis: (prev.corDraconis ?? 0) + scaled.cor,
        biologistExtracts: (prev.biologistExtracts ?? 0) + scaled.extract,
        monsterStones: (prev.monsterStones ?? 0) + scaled.monsterStone,
        astralEssence: (prev.astralEssence ?? 0) + scaled.astralEssence,
        ascension: scaled.soulEssence > 0
          ? { ...asc, soulEssence: (asc.soulEssence ?? 0) + scaled.soulEssence }
          : prev.ascension,
        chests: extraChests.length > 0 ? [...extraChests, ...prev.chests] : prev.chests,
        uniqueAccessories: gotUnique
          ? [gotUnique, ...(prev.uniqueAccessories ?? [])].slice(0, 60)
          : prev.uniqueAccessories,
        materials: {
          ...prev.materials,
          enchantPowder: prev.materials.enchantPowder + scaled.powder,
          ancientFragment: prev.materials.ancientFragment + scaled.ancientFragment,
        },
        town: {
          ...town,
          expeditions: town.expeditions.filter((e) => e.id !== expeditionId),
        },
      };
    });
    sound.playLevelUp();
  };

  const handleMeltItemForForge = (itemId: string) => {
    setPlayer((prev) => {
      const target = prev.inventory.find((x) => x.id === itemId && !x.locked);
      if (!target) return prev;
      const om = ensureOmegaState(prev.omega);
      const cw = getRarityCodexWeight(target.rarity);
      return {
        ...prev,
        forgeEssence: (prev.forgeEssence ?? 0) + getMeltEssenceYield(target),
        inventory: prev.inventory.filter((x) => x.id !== itemId),
        omega: cw > 0 ? { ...om, codexCounts: { ...om.codexCounts, [target.slot]: (om.codexCounts[target.slot] ?? 0) + cw } } : om,
      };
    });
    sound.playFuse();
  };

  const handleMeltEpicsForForge = () => {
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      const nextCodex = { ...om.codexCounts };
      let gained = 0;
      let count = 0;
      const kept = prev.inventory.filter((it) => {
        if (!it.locked && it.rarity === 'epic') {
          gained += getMeltEssenceYield(it);
          const cw = getRarityCodexWeight(it.rarity);
          if (cw > 0) nextCodex[it.slot] = (nextCodex[it.slot] ?? 0) + cw;
          count += 1;
          return false;
        }
        return true;
      });
      if (count === 0) return prev;
      sound.playFuse();
      pushLog(`🔥 ${count} Epik eşya eritildi (+${gained} Dövme Özütü)!`);
      return {
        ...prev,
        forgeEssence: (prev.forgeEssence ?? 0) + gained,
        inventory: kept,
        omega: { ...om, codexCounts: nextCodex },
      };
    });
  };

  const handleCraftArtifact = (name: string, slot: EquipSlot, selectedStats: CombatStatKey[]) => {
    setPlayer((prev) => {
      if (
        (prev.forgeEssence ?? 0) < FORGE_COST_ESSENCE ||
        prev.gold < FORGE_COST_GOLD ||
        prev.materials.ancientFragment < FORGE_COST_FRAG
      ) {
        return prev;
      }
      const crafted = craftCustomArtifactItem({
        name,
        slot,
        heroClass: prev.heroClass,
        level: Math.max(prev.level, prev.highestFloor),
        selectedStats,
      });
      return {
        ...prev,
        gold: prev.gold - FORGE_COST_GOLD,
        forgeEssence: (prev.forgeEssence ?? 0) - FORGE_COST_ESSENCE,
        materials: {
          ...prev.materials,
          ancientFragment: prev.materials.ancientFragment - FORGE_COST_FRAG,
        },
        inventory: trimInventorySafely([crafted, ...prev.inventory], getPlayerMaxInventory(prev)),
      };
    });
    sound.playLevelUp();
  };

  const handleAbyssRunFinish = (shardsEarned: number, bestRoom: number) => {
    setPlayer((prev) => ({
      ...prev,
      abyssShards: (prev.abyssShards ?? 0) + shardsEarned,
      abyssBestRoom: Math.max(prev.abyssBestRoom ?? 0, bestRoom),
    }));
  };

  const handleBuyAbyssRelic = (relicId: string, max = false) => {
    const def = ABYSS_RELICS.find((r) => r.id === relicId);
    if (!def) return;
    let upgraded = false;
    setPlayer((prev) => {
      let curLv = prev.abyssRelics?.[relicId] ?? 0;
      let shards = prev.abyssShards ?? 0;
      let steps = 0;
      while (curLv < def.maxLv) {
        const cost = Math.round(def.baseCost * Math.pow(1.42, curLv));
        if (shards < cost) break;
        shards -= cost;
        curLv += 1;
        steps += 1;
        if (!max) break;
      }
      if (steps === 0) return prev;
      upgraded = true;
      return {
        ...prev,
        abyssShards: shards,
        abyssRelics: { ...(prev.abyssRelics ?? {}), [relicId]: curLv },
      };
    });
    if (upgraded) sound.playFuse();
  };

  const handleNpcChampionDefeated = (npc: NpcChampionDef) => {
    setPlayer((prev) => {
      const already = prev.offlineArenaDefeated?.includes(npc.id) ?? false;
      const mult = already ? 0.25 : 1;
      const extraChests =
        !already && npc.rewardChests > 0
          ? Array.from({ length: npc.rewardChests }, () => generateChest(Math.max(15, prev.currentFloor)))
          : [];
      return {
        ...prev,
        gold: prev.gold + Math.round(npc.rewardGold * mult),
        abyssShards: (prev.abyssShards ?? 0) + Math.max(1, Math.round(npc.rewardShards * mult)),
        chests: extraChests.length > 0 ? [...extraChests, ...prev.chests] : prev.chests,
        offlineArenaDefeated: already
          ? prev.offlineArenaDefeated
          : [...(prev.offlineArenaDefeated ?? []), npc.id],
      };
    });
    sound.playLevelUp();
  };

  const handleWaveSurvivalComplete = (waves: number, gold: number, shards: number) => {
    setPlayer((prev) => ({
      ...prev,
      gold: prev.gold + gold,
      abyssShards: (prev.abyssShards ?? 0) + shards,
      waveSurvivalBest: Math.max(prev.waveSurvivalBest ?? 0, waves),
    }));
    sound.playLevelUp();
  };

  const handleUpgradePetGear = (slot: 'collar' | 'claw', max = false) => {
    let upgraded = false;
    setPlayer((prev) => {
      const pg = ensurePetGear(prev.petGear);
      let curLv = slot === 'collar' ? pg.collarLevel : pg.clawLevel;
      let gold = prev.gold;
      let dust = prev.materials.arcaneDust;
      let steps = 0;
      while (curLv < PET_GEAR_MAX_LEVEL) {
        const cost = getPetGearCost(curLv);
        if (gold < cost.gold || dust < cost.dust) break;
        gold -= cost.gold;
        dust -= cost.dust;
        curLv += 1;
        steps += 1;
        if (!max) break;
      }
      if (steps === 0) return prev;
      upgraded = true;
      return {
        ...prev,
        gold,
        materials: { ...prev.materials, arcaneDust: dust },
        petGear:
          slot === 'collar'
            ? { ...pg, collarLevel: curLv }
            : { ...pg, clawLevel: curLv },
      };
    });
    if (upgraded) sound.playFuse();
  };

  const handleUnlockPetFusion = (fusion: PetFusionDef) => {
    setPlayer((prev) => {
      if (prev.petFusions?.includes(fusion.id)) return prev;
      if (prev.gold < fusion.costGold) return prev;
      return {
        ...prev,
        gold: prev.gold - fusion.costGold,
        petFusions: [...(prev.petFusions ?? []), fusion.id],
      };
    });
    sound.playLevelUp();
  };

  const handleUpdateAutoRules = (patch: Partial<AutoRulesState>) => {
    setPlayer((prev) => ({
      ...prev,
      autoRules: { ...ensureAutoRules(prev.autoRules), ...patch },
    }));
  };

  // === V5 EFSANEVİ PAKET HANDLERS ===
  const handleCastUltimate = useCallback(() => {
    const target = enemyRef.current;
    const p = playerRef.current;
    const st = statsRef.current;
    if (!target || target.hp <= 0 || ultimateChargeRef.current < 100) return;
    const ult = ULTIMATE_DEFS[p.heroClass];
    ultimateChargeRef.current = 0;
    setUltimateCharge(0);

    const updated = { ...target };
    const sp2 = st.spec2Totals;
    const baseDmg = Math.max(st.attackPower, st.skillPower);
    const ultDmgBonusMult = 1 + Math.min(2.5, (sp2?.ultDmgPct ?? 0) / 100);
    const rawDmg = Math.max(1, Math.round(baseDmg * ult.dmgMult * ultDmgBonusMult));
    if (updated.isBoss && (updated.maxStagger ?? 0) > 0) {
      updated.stagger = Math.max(0, (updated.stagger ?? 0) - (updated.maxStagger ?? 0) * ult.staggerPct);
    }
    const dealt = applyShieldToEnemy(updated, rawDmg, 1.5);
    if (ult.freezeSec) updated.frozenTimer = Math.max(updated.frozenTimer, ult.freezeSec);
    if (ult.bleedStacks) updated.bleedStacks += ult.bleedStacks;
    if (ult.healPct > 0) {
      const h = Math.round(st.maxHp * ult.healPct);
      hpRef.current = Math.min(st.maxHp, hpRef.current + h);
      setHeroHp(hpRef.current);
      spawnCombatText(`+${h} Can`, 24, 34, '#34d399', false, 'sm');
    }
    // Uzmanlık 2.0 Ultimate Synergy burst
    if (sp2?.ultimateUnlocked && updated.hp > 0) {
      const synDmg = Math.max(1, Math.round(baseDmg * 1.45));
      applyShieldToEnemy(updated, synDmg, 1.25);
      if (sp2.ultimateMechanicTag.includes('shield') || sp2.ultimateMechanicTag.includes('aegis') || sp2.ultimateMechanicTag.includes('legion')) {
        const sh = Math.round(st.maxHp * 0.25);
        heroShieldRef.current = Math.max(heroShieldRef.current, sh);
        setHeroShield(heroShieldRef.current);
        spawnCombatText(`Kalkan +${sh}`, 25, 36, '#38bdf8', true, 'md');
      }
      if (sp2.ultimateMechanicTag.includes('frost') || sp2.ultimateMechanicTag.includes('trap')) {
        updated.frozenTimer = Math.max(updated.frozenTimer, 2.2);
      }
      if (sp2.ultimateMechanicTag.includes('venom') || sp2.ultimateMechanicTag.includes('soul')) {
        const uh = Math.round(st.maxHp * 0.16);
        hpRef.current = Math.min(st.maxHp, hpRef.current + uh);
        setHeroHp(hpRef.current);
      }
      spawnCombatText(`👑 ${sp2.ultimateName}! -${synDmg.toLocaleString('tr-TR')}`, updated.x, 26, '#c084fc', true, 'lg');
    }
    updated.hitFlash = 0.25;
    sound.playUltimate();
    spawnVfx('meteor', ult.color);
    spawnCombatText(`${ult.name}! -${dealt.toLocaleString('tr-TR')}`, updated.x, 16, ult.color, true, 'xl');
    pushLog(`⚡ Ultimate: ${ult.name} ile ${dealt.toLocaleString('tr-TR')} hasar vuruldu!`);

    if (updated.hp <= 0) {
      handleEnemyDefeated(updated);
    } else {
      enemyRef.current = updated;
      setEnemy(updated);
    }
  }, [handleEnemyDefeated, pushLog, spawnCombatText, spawnVfx]);

  useEffect(() => {
    handleCastUltimateRef.current = handleCastUltimate;
  }, [handleCastUltimate]);

  const handleSwitchStance = useCallback((stance: CombatStanceId) => {
    const cur = playerRef.current;
    if ((cur.activeStance ?? 'balanced') === stance) return;
    const def = getActiveStanceDef(cur.heroClass, stance);
    setPlayer((prev) => {
      const leg = ensureLegendaryState(prev);
      const nextTried = leg.stancesTried.includes(stance) ? leg.stancesTried : [...leg.stancesTried, stance];
      return {
        ...prev,
        activeStance: stance,
        legendary: { ...leg, stancesTried: nextTried },
      };
    });
    sound.playFuse();
    spawnCombatText(`⚔ ${def.name}`, 25, 34, def.color, false, 'md');
    pushLog(`⚔️ Savaş Duruşu: ${def.name} (${def.desc})`);
  }, [pushLog, spawnCombatText]);

  const handleTriggerCombo = useCallback(() => {
    const target = enemyRef.current;
    const p = playerRef.current;
    const st = statsRef.current;
    if (!target || target.hp <= 0 || comboChargeRef.current < 100) return;
    const stance = getActiveStanceDef(p.heroClass, p.activeStance);
    comboChargeRef.current = 0;
    setComboCharge(0);

    const updated = { ...target };
    const baseDmg = Math.max(st.attackPower, st.skillPower);
    const critMult = stance.id === 'aggressive' ? Math.max(1.25, st.critDamage / 100 * 0.45) : 1.0;
    const rawDmg = Math.max(1, Math.round(baseDmg * stance.comboDmgMult * critMult));
    if (updated.isBoss && (updated.maxStagger ?? 0) > 0) {
      updated.stagger = Math.max(0, (updated.stagger ?? 0) - (updated.maxStagger ?? 0) * stance.comboStaggerPct);
    }
    const dealt = applyShieldToEnemy(updated, rawDmg, 1.35);
    if (stance.comboFreezeSec > 0) {
      updated.frozenTimer = Math.max(updated.frozenTimer, stance.comboFreezeSec);
    }
    if (stance.comboBleedStacks > 0) {
      updated.bleedStacks += stance.comboBleedStacks;
    }
    if (stance.comboHealPct > 0) {
      const h = Math.max(1, Math.round(st.maxHp * stance.comboHealPct));
      hpRef.current = Math.min(st.maxHp, hpRef.current + h);
      setHeroHp(hpRef.current);
      spawnCombatText(`+${formatBigNum(h)} Can`, 24, 38, '#34d399', false, 'sm');
    }
    if (stance.comboShieldPct > 0) {
      const sh = Math.max(1, Math.round(st.maxHp * stance.comboShieldPct));
      heroShieldRef.current = Math.max(heroShieldRef.current, sh);
      setHeroShield(heroShieldRef.current);
      spawnCombatText(`Kalkan +${formatBigNum(sh)}`, 26, 42, '#38bdf8', true, 'md');
    }
    if (stance.comboUltGain > 0) {
      const nextUlt = Math.min(100, ultimateChargeRef.current + stance.comboUltGain);
      ultimateChargeRef.current = nextUlt;
      setUltimateCharge(Math.round(nextUlt));
    }
    updated.hitFlash = 0.22;
    sound.playUltimate();
    spawnVfx(stance.id === 'defensive' ? 'frost' : stance.id === 'balanced' ? 'lightning' : 'slash', stance.color);
    spawnCombatText(`✦ ${stance.comboName}! -${formatBigNum(dealt)}`, updated.x, 18, stance.color, true, 'xl');
    pushLog(`✦ Kombo Patlaması: ${stance.comboName} (${stance.name}) ile ${formatBigNum(dealt)} hasar!`);

    if (updated.hp <= 0) {
      handleEnemyDefeated(updated);
    } else {
      enemyRef.current = updated;
      setEnemy(updated);
    }
  }, [handleEnemyDefeated, pushLog, spawnCombatText, spawnVfx]);

  // === UZMANLIK 2.0 HANDLERS ===
  const handleSpec2CastActiveRef = useRef<(skillId: string) => void>(() => {});
  const handleSpec2CastActive = useCallback(
    (skillId: string) => {
      const target = enemyRef.current;
      const p = playerRef.current;
      const st = statsRef.current;
      const sk = getSpec2ActiveSkillById(skillId);
      if (!sk || !target || target.hp <= 0) return;
      if ((spec2CdRef.current[skillId] ?? 0) > 0) return;

      const spec = ensureSpec2State(p);
      if (!spec.equippedActiveIds.includes(skillId)) return;

      const cdrMult = Math.max(0.55, 1 - (st.spec2Totals?.cdrPct ?? 0) / 100);
      const effCd = Math.max(1.5, Number((sk.cooldownSec * cdrMult).toFixed(2)));
      const nextCds = { ...spec2CdRef.current, [skillId]: effCd };
      spec2CdRef.current = nextCds;
      setSpec2Cooldowns(nextCds);

      const updated = { ...target };
      const base = sk.usesSkillPower ? st.skillPower : st.attackPower;
      const raw = Math.max(1, Math.round(base * sk.dmgMult));
      const dealt = applyShieldToEnemy(updated, raw);
      if (sk.bleedStacks) updated.bleedStacks = Math.min(30, updated.bleedStacks + sk.bleedStacks);
      if (sk.freezeSec) updated.frozenTimer = Math.max(updated.frozenTimer, sk.freezeSec);
      if (sk.staggerPct && updated.isBoss && (updated.maxStagger ?? 0) > 0) {
        updated.stagger = Math.max(0, (updated.stagger ?? 0) - (updated.maxStagger ?? 0) * sk.staggerPct);
      }
      if (sk.healPct) {
        const h = Math.round(st.maxHp * sk.healPct);
        hpRef.current = Math.min(st.maxHp, hpRef.current + h);
        setHeroHp(hpRef.current);
      }
      if (sk.shieldPct) {
        const sh = Math.round(st.maxHp * sk.shieldPct);
        heroShieldRef.current = Math.max(heroShieldRef.current, sh);
        setHeroShield(heroShieldRef.current);
      }
      if (sk.buffDurationSec) {
        spec2BuffTimerRef.current = sk.buffDurationSec;
        spec2BuffDmgPctRef.current = sk.buffDmgPct ?? 0;
        spec2BuffAtkSpdPctRef.current = sk.buffAtkSpdPct ?? 0;
      }
      if (sk.ultChargeGain) {
        const nextUlt = Math.min(100, ultimateChargeRef.current + sk.ultChargeGain);
        ultimateChargeRef.current = nextUlt;
        setUltimateCharge(Math.round(nextUlt));
      }
      updated.hitFlash = 0.16;
      sound.playSkill();
      spawnVfx(sk.kind === 'defense' ? 'lifesteal' : sk.kind === 'ultimate_synergy' ? 'meteor' : 'slash', sk.color);
      spawnCombatText(`${sk.name} -${dealt.toLocaleString('tr-TR')}`, updated.x, 22, sk.color, true, 'lg');
      recordDpsDamage('hero_skill', dealt, sk.name, sk.color);

      if (updated.hp <= 0) {
        handleEnemyDefeated(updated);
      } else {
        enemyRef.current = updated;
        setEnemy(updated);
      }
    },
    [handleEnemyDefeated, recordDpsDamage, spawnCombatText, spawnVfx]
  );

  useEffect(() => {
    handleSpec2CastActiveRef.current = handleSpec2CastActive;
  }, [handleSpec2CastActive]);

  const handleSpec2SelectBranch = (branchId: Spec2BranchId) => {
    setPlayer((prev) => {
      const br = SPEC2_BRANCHES[branchId];
      if (!br || br.heroClass !== prev.heroClass) return prev;
      const spec = ensureSpec2State(prev);
      const valid = new Set(br.activeSkills.map((a) => a.id));
      const baseNext = {
        ...spec,
        activeBranchId: branchId,
        equippedActiveIds: spec.equippedActiveIds.filter((id) => valid.has(id)),
      };
      const nextSpec = baseNext.autoEquipActives ? autoEquipSpec2ActivesForState(baseNext) : baseNext;
      return { ...prev, spec2: nextSpec };
    });
  };

  const handleSpec2UpgradeNode = (nodeId: string, toMax = false) => {
    setPlayer((prev) => upgradeSpec2Node(prev, nodeId, toMax));
    sound.playUpgradeSuccess();
  };

  const handleSpec2ResetBranch = (branchId: Spec2BranchId) => {
    setPlayer((prev) => resetSpec2Branch(prev, branchId));
    pushLog('🔄 Uzmanlık 2.0 dalı sıfırlandı ve puanlar iade edildi.');
  };

  const handleSpec2ToggleEquipActive = (skillId: string) => {
    setPlayer((prev) => {
      const spec = ensureSpec2State(prev);
      const exists = spec.equippedActiveIds.includes(skillId);
      const nextEq = exists
        ? spec.equippedActiveIds.filter((id) => id !== skillId)
        : [...spec.equippedActiveIds, skillId].slice(-SPEC2_MAX_EQUIPPED_ACTIVES);
      return { ...prev, spec2: { ...spec, equippedActiveIds: nextEq } };
    });
  };

  const handleSpec2AutoEquipActives = () => {
    setPlayer((prev) => ({
      ...prev,
      spec2: autoEquipSpec2ActivesForState(ensureSpec2State(prev)),
    }));
    pushLog('⚡ En güçlü açık Uzmanlık 2.0 aktif yetenekleri kuşanıldı.');
  };

  const handleSpec2SetAutoMode = (mode: Spec2AutoMode, autoEquipActives?: boolean) => {
    setPlayer((prev) => {
      const spec = ensureSpec2State(prev);
      return {
        ...prev,
        spec2: {
          ...spec,
          autoAllocateMode: mode,
          autoEquipActives: autoEquipActives !== undefined ? autoEquipActives : spec.autoEquipActives,
        },
      };
    });
  };

  const handleSpec2AutoAllocate = (mode: Exclude<Spec2AutoMode, 'off'>) => {
    setPlayer((prev) => {
      const res = autoAllocateSpec2(prev, mode);
      if (res.spent > 0) {
        pushLog(`👑 Oto Dağıtım (${mode}): ${res.spent} Uzmanlık 2.0 Puanı harcandı!`);
      }
      return res.player;
    });
  };

  const handleSpec2ClaimQuest = (questId: string) => {
    setPlayer((prev) => claimSpec2Quest(prev, questId));
    sound.playChestOpen();
    pushLog('🏆 Uzmanlık 2.0 görevi ödülü alındı!');
  };

  const handleSpec2PrestigeBranch = (branchId: Spec2BranchId) => {
    setPlayer((prev) => {
      const next = performSpec2Prestige(prev, branchId);
      if (next !== prev) {
        const br = SPEC2_BRANCHES[branchId];
        pushLog(`🔥 ${br.name} Uzmanlık Prestiji tamamlandı! Kalıcı ustalık ve kozmetik rozet açıldı!`);
        sound.playLevelUp();
      }
      return next;
    });
  };

  const handleSpec2SaveTemplate = (name: string) => {
    setPlayer((prev) => saveSpec2Template(prev, name));
    pushLog('💾 Uzmanlık 2.0 şablonu kaydedildi.');
  };

  const handleSpec2LoadTemplate = (templateId: string) => {
    setPlayer((prev) => loadSpec2Template(prev, templateId));
    pushLog('📂 Uzmanlık 2.0 şablonu yüklendi.');
  };

  const handleSpec2DeleteTemplate = (templateId: string) => {
    setPlayer((prev) => deleteSpec2Template(prev, templateId));
  };

  const handleSpec2SpendInfiniteMastery = (key: Spec2InfiniteKey, wantedLevels: number) => {
    setPlayer((prev) => {
      const res = spendSpec2InfiniteMastery(prev, key, wantedLevels);
      if (res.gained <= 0) return prev;
      pushLog(`👑 Sonsuz Uzmanlık Ustalığı +${res.gained} seviye yükseldi! (-${res.cost} Uzm. Puanı)`);
      return res.player;
    });
    sound.playFuse();
  };

  const handleSpec2ExchangePoints = (
    target: 'paragon' | 'soul_essence' | 'rune_shards',
    times: number
  ) => {
    setPlayer((prev) => {
      const spec = ensureSpec2State(prev);
      const take = Math.min(Math.max(0, Math.floor(times)), spec.specPoints);
      if (take <= 0) return prev;
      const nextSpec = { ...spec, specPoints: spec.specPoints - take };
      if (target === 'paragon') {
        const om = ensureOmegaState(prev.omega);
        pushLog(`👑 ${take} Uzm. Puanı → +${take} Paragon Puanı`);
        return { ...prev, spec2: nextSpec, omega: { ...om, paragonPoints: om.paragonPoints + take } };
      }
      if (target === 'soul_essence') {
        const asc = ensureAscensionState(prev);
        const gain = take * 8;
        pushLog(`👑 ${take} Uzm. Puanı → +${gain} Ruh Özü`);
        return { ...prev, spec2: nextSpec, ascension: { ...asc, soulEssence: asc.soulEssence + gain } };
      }
      const gain = take * 10;
      pushLog(`👑 ${take} Uzm. Puanı → +${gain} Rün Özü`);
      return { ...prev, spec2: nextSpec, runeShards: (prev.runeShards ?? 0) + gain };
    });
    sound.playMarketChime();
  };

  const handleStartExtraction = () => {
    setPlayer((prev) => ({
      ...prev,
      extractionState: createExtractionState(prev.extractionState?.bestDepth ?? 0),
    }));
    sound.playBossHorn();
    pushLog('🏴 Baskın / Çıkış modu başladı! İstediğin an çıkıp ganimetleri kasaya atabilirsin.');
  };

  const handlePushExtraction = () => {
    const ext = playerRef.current.extractionState;
    if (!ext?.active) return;
    const power = computeHeroPowerScore(statsRef.current);
    const chance = getExtractionRiskWinChance(power, ext.depth);
    const won = Math.random() * 100 <= chance;
    if (won) {
      const loot = getExtractionStepLoot(ext.depth, playerRef.current.highestFloor);
      sound.playUpgradeSuccess();
      setPlayer((prev) => {
        const cur = prev.extractionState;
        if (!cur?.active) return prev;
        const nextDepth = cur.depth + 1;
        return {
          ...prev,
          extractionState: {
            ...cur,
            depth: nextDepth,
            bestDepth: Math.max(cur.bestDepth, cur.depth),
            bankedGold: cur.bankedGold + loot.gold,
            bankedPowder: cur.bankedPowder + loot.powder,
            bankedFragments: cur.bankedFragments + loot.fragments,
            bankedCor: cur.bankedCor + loot.cor,
            bankedChests: cur.bankedChests + loot.chests,
          },
        };
      });
      pushLog(`🏴 Baskın Kat ${ext.depth} temizlendi! +${loot.gold.toLocaleString('tr-TR')} Altın sandıkta.`);
    } else {
      sound.playStoneCrack();
      const keptGold = Math.round(ext.bankedGold * 0.5);
      const keptPowder = Math.round(ext.bankedPowder * 0.5);
      const keptFrag = Math.round(ext.bankedFragments * 0.5);
      const keptCor = Math.floor(ext.bankedCor * 0.5);
      setPlayer((prev) => ({
        ...prev,
        gold: prev.gold + keptGold,
        corDraconis: (prev.corDraconis ?? 0) + keptCor,
        materials: {
          ...prev.materials,
          enchantPowder: (prev.materials.enchantPowder ?? 0) + keptPowder,
          ancientFragment: (prev.materials.ancientFragment ?? 0) + keptFrag,
        },
        extractionState: {
          active: false,
          depth: 1,
          bankedGold: 0,
          bankedPowder: 0,
          bankedFragments: 0,
          bankedCor: 0,
          bankedChests: 0,
          bestDepth: Math.max(prev.extractionState?.bestDepth ?? 0, ext.depth - 1),
          startedAt: 0,
        },
      }));
      pushLog(`💀 Baskında düştün! Ganimetin yarısı kurtarıldı (+${keptGold.toLocaleString('tr-TR')} Altın).`);
    }
  };

  const handleCashoutExtraction = () => {
    const ext = playerRef.current.extractionState;
    if (!ext?.active) return;
    sound.playExtract();
    setPlayer((prev) => {
      const cur = prev.extractionState;
      if (!cur?.active) return prev;
      const newChests: Chest[] = Array.from({ length: cur.bankedChests }, (_, i) => ({
        id: `ext_chest_${Date.now()}_${i}`,
        name: 'Baskın Ganimet Sandığı',
        rarity: i % 2 === 0 ? 'epic' : 'legendary',
        floorDropped: prev.highestFloor,
      }));
      return {
        ...prev,
        gold: prev.gold + cur.bankedGold,
        corDraconis: (prev.corDraconis ?? 0) + cur.bankedCor,
        chests: [...newChests, ...prev.chests],
        materials: {
          ...prev.materials,
          enchantPowder: (prev.materials.enchantPowder ?? 0) + cur.bankedPowder,
          ancientFragment: (prev.materials.ancientFragment ?? 0) + cur.bankedFragments,
        },
        extractionState: {
          active: false,
          depth: 1,
          bankedGold: 0,
          bankedPowder: 0,
          bankedFragments: 0,
          bankedCor: 0,
          bankedChests: 0,
          bestDepth: Math.max(cur.bestDepth, cur.depth - 1),
          startedAt: 0,
        },
      };
    });
    pushLog(`✅ Baskından güvenle çıkıldı! +${ext.bankedGold.toLocaleString('tr-TR')} Altın ve tüm ganimetler kasaya aktarıldı.`);
  };

  const handleBuyBlackMarketV5 = (offer: NonNullable<PlayerProgress['blackMarketV5']>['offers'][number]) => {
    setPlayer((prev) => {
      const market =
        prev.blackMarketV5 && prev.blackMarketV5.expiresAt > Date.now()
          ? prev.blackMarketV5
          : generateBlackMarketV5(prev);
      const target = market.offers.find((o) => o.id === offer.id);
      if (!target || target.sold || prev.gold < target.costGold) return prev;
      const next: PlayerProgress = {
        ...prev,
        gold: prev.gold - target.costGold,
        blackMarketV5: {
          ...market,
          offers: market.offers.map((o) => (o.id === offer.id ? { ...o, sold: true } : o)),
        },
      };
      if (target.kind === 'cor') next.corDraconis = (prev.corDraconis ?? 0) + target.qty;
      else if (target.kind === 'fragment')
        next.materials = { ...prev.materials, ancientFragment: (prev.materials.ancientFragment ?? 0) + target.qty };
      else if (target.kind === 'extract') next.biologistExtracts = (prev.biologistExtracts ?? 0) + target.qty;
      else if (target.kind === 'monster_stone') next.monsterStones = (prev.monsterStones ?? 0) + target.qty;
      else if (target.kind === 'mythic_essence') {
        next.forgeEssence = (prev.forgeEssence ?? 0) + target.qty;
        next.materials = { ...prev.materials, enchantPowder: (prev.materials.enchantPowder ?? 0) + 40 };
      } else if (target.kind === 'mystery_box') {
        const chest: Chest = {
          id: `bm5_box_${Date.now()}`,
          name: 'Karanlık Sürpriz Kutusu',
          rarity: 'legendary',
          floorDropped: prev.highestFloor,
        };
        next.chests = [chest, ...prev.chests];
        next.materials = { ...prev.materials, enchantPowder: (prev.materials.enchantPowder ?? 0) + 25 };
      }
      return next;
    });
    sound.playMarketChime();
    pushLog(`🛍️ Kara Borsa: ${offer.label} satın alındı!`);
  };

  const handleRefreshBlackMarketV5 = () => {
    setPlayer((prev) => ({
      ...prev,
      blackMarketV5: generateBlackMarketV5(prev, Date.now() + Math.floor(Math.random() * 1000)),
    }));
    sound.playMarketChime();
  };

  const handleSelectLegacyClass = (cls: HeroClass | null) => {
    setPlayer((prev) => ({ ...prev, legacyClassId: cls }));
    sound.playUpgradeSuccess();
    pushLog(cls ? `🧬 Alt-Sınıf miras yeteneği aktif edildi!` : 'Alt-Sınıf miras yeteneği kaldırıldı.');
  };

  const handleApplyTransmog = (slot: EquipSlot, entry: NonNullable<PlayerProgress['transmogCollection']>[number] | null) => {
    setPlayer((prev) => {
      const it = prev.equipment[slot];
      if (!it) return prev;
      return {
        ...prev,
        equipment: {
          ...prev.equipment,
          [slot]: {
            ...it,
            transmogId: entry?.id ?? null,
            transmogName: entry?.name ?? null,
            transmogColor: entry?.color ?? null,
          },
        },
      };
    });
    sound.playMarketChime();
  };

  const handleApplyStatPreset = (presetId: StatPresetId) => {
    setPlayer((prev) => {
      if (prev.statPoints <= 0) return prev;
      const alloc = computePresetAllocation(prev.heroClass, prev.statPoints, presetId);
      return {
        ...prev,
        statPoints: 0,
        allocatedStats: {
          str: prev.allocatedStats.str + alloc.str,
          int: prev.allocatedStats.int + alloc.int,
          agi: prev.allocatedStats.agi + alloc.agi,
          vit: prev.allocatedStats.vit + alloc.vit,
        },
      };
    });
    sound.playUpgradeSuccess();
    pushLog('⚡ Hazır statü şablonu tek tıkla dağıtıldı!');
  };

  const handleRentShadowMerc = (merc: ShadowMercDoc) => {
    setPlayer((prev) => {
      if (prev.gold < merc.rentCostGold) return prev;
      return {
        ...prev,
        gold: prev.gold - merc.rentCostGold,
        activeShadowMerc: {
          userId: merc.userId,
          displayName: merc.displayName,
          heroClass: merc.heroClass,
          level: merc.level,
          powerScore: merc.powerScore,
          atkBonusPct: merc.atkBonusPct,
          hpBonusPct: merc.hpBonusPct,
          expiresAt: Date.now() + 30 * 60 * 1000,
        },
      };
    });
    sound.playLevelUp();
    pushLog(`👤 Kiralık Gölge: ${merc.displayName} (+%${merc.atkBonusPct} Hasar, 30 dk) eklendi!`);
  };

  const adjustTradeMat = (p: PlayerProgress, key: TradeMaterialKey, delta: number): PlayerProgress => {
    if (key === 'corDraconis') return { ...p, corDraconis: Math.max(0, (p.corDraconis ?? 0) + delta) };
    if (key === 'biologistExtract') return { ...p, biologistExtracts: Math.max(0, (p.biologistExtracts ?? 0) + delta) };
    return {
      ...p,
      materials: { ...p.materials, [key]: Math.max(0, (p.materials[key] ?? 0) + delta) },
    };
  };

  const handleTradeReserve = (giveMat: TradeMaterialKey, giveQty: number): boolean => {
    const p = playerRef.current;
    const have = giveMat === 'corDraconis' ? (p.corDraconis ?? 0) : giveMat === 'biologistExtract' ? (p.biologistExtracts ?? 0) : (p.materials[giveMat] ?? 0);
    if (have < giveQty) return false;
    setPlayer((prev) => adjustTradeMat(prev, giveMat, -giveQty));
    return true;
  };

  const handleTradeRefund = (giveMat: TradeMaterialKey, giveQty: number) => {
    setPlayer((prev) => adjustTradeMat(prev, giveMat, giveQty));
  };

  const handleTradeComplete = (giveMat: TradeMaterialKey, giveQty: number, getMat: TradeMaterialKey, getQty: number) => {
    setPlayer((prev) => adjustTradeMat(adjustTradeMat(prev, giveMat, -giveQty), getMat, getQty));
    sound.playUpgradeSuccess();
    pushLog(`🤝 Takas tamamlandı: +${getQty} ${TRADE_MATERIAL_LABELS[getMat]}`);
  };

  const handleClaimWeeklyReward = (rank: number) => {
    const wk = getCurrentIsoWeekKey();
    setPlayer((prev) => {
      if (prev.weeklyRankClaimedKey === wk) return prev;
      const gold = Math.round(150_000 / Math.max(1, rank * 0.4));
      const frag = Math.max(5, 35 - rank * 2);
      const cor = rank <= 3 ? 6 : 3;
      return {
        ...prev,
        weeklyRankClaimedKey: wk,
        gold: prev.gold + gold,
        corDraconis: (prev.corDraconis ?? 0) + cor,
        materials: { ...prev.materials, ancientFragment: (prev.materials.ancientFragment ?? 0) + frag },
      };
    });
    sound.playChestOpen();
    pushLog(`🏆 Haftalık Kule İlk 10 (#${rank}) ödülü alındı!`);
  };

  const handleUpdateAutoRulesV5 = (patch: Partial<AutoRulesState> & { autoUltimate?: boolean; soundEnabled?: boolean }) => {
    const { autoUltimate, soundEnabled, ...rulePatch } = patch;
    if (soundEnabled !== undefined) sound.enabled = soundEnabled;
    setPlayer((prev) => ({
      ...prev,
      ...(autoUltimate !== undefined ? { autoUltimate } : {}),
      ...(soundEnabled !== undefined ? { soundEnabled } : {}),
      autoRules: { ...ensureAutoRules(prev.autoRules), ...rulePatch },
    }));
  };

  const handleClaimAllUniversalRewards = () => {
    handleClaimAllBounties();
    handleClaimAllAchievements();
    handleClaimAllSeasonTiers();
    handleOmegaClaimAllContracts();
    handleCollectTown();
    const readyExps = (playerRef.current.town?.expeditions ?? []).filter((e) => e.endsAt <= Date.now());
    readyExps.forEach((e) => handleClaimCaravan(e.id));
    sound.playChestOpen();
    pushLog('🎁 Tüm hazır ödüller (Görev, Başarım, Sezon, Kontrat, Kasaba & Sefer) tek tıkla toplandı!');
  };

  // === OMEGA GELİŞİM PAKETİ HANDLERS ===
  const handleOmegaSpendParagon = (nodeId: string, bulk = 1) => {
    const def = PARAGON_NODES.find((n) => n.id === nodeId);
    if (!def) return;
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      const cur = om.paragonNodes[nodeId] ?? 0;
      const take = Math.min(bulk, om.paragonPoints, def.maxLevel - cur);
      if (take <= 0) return prev;
      return {
        ...prev,
        omega: {
          ...om,
          paragonPoints: om.paragonPoints - take,
          paragonNodes: { ...om.paragonNodes, [nodeId]: cur + take },
        },
      };
    });
    sound.playFuse();
  };

  const handleOmegaSpendInfiniteParagon = (nodeId: string, wantedLevels: number) => {
    const def = INFINITE_PARAGON_NODES.find((n) => n.id === nodeId);
    if (!def) return;
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      const cur = om.paragonNodes[nodeId] ?? 0;
      const { levelsGained, totalCost } = computeInfiniteParagonSpend(
        cur,
        om.paragonPoints,
        wantedLevels
      );
      if (levelsGained <= 0 || totalCost <= 0) return prev;
      pushLog(`Ω ${def.name} +${levelsGained} seviye yükseldi! (Sv.${cur + levelsGained}/∞)`);
      return {
        ...prev,
        omega: {
          ...om,
          paragonPoints: om.paragonPoints - totalCost,
          paragonNodes: { ...om.paragonNodes, [nodeId]: cur + levelsGained },
        },
      };
    });
    sound.playFuse();
  };

  const handleOmegaBalancedInfiniteParagon = () => {
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      if (om.paragonPoints <= 0 || INFINITE_PARAGON_NODES.length === 0) return prev;
      let remaining = om.paragonPoints;
      const nextNodes = { ...om.paragonNodes };
      const count = INFINITE_PARAGON_NODES.length;
      const share = Math.max(1, Math.floor(remaining / count));
      let totalGained = 0;

      for (const inf of INFINITE_PARAGON_NODES) {
        if (remaining <= 0) break;
        const budget = Math.min(remaining, share);
        const cur = nextNodes[inf.id] ?? 0;
        const { levelsGained, totalCost } = computeInfiniteParagonSpend(cur, budget, 1_000_000);
        if (levelsGained > 0 && totalCost > 0) {
          nextNodes[inf.id] = cur + levelsGained;
          remaining -= totalCost;
          totalGained += levelsGained;
        }
      }
      // Spend any leftover points on the lowest-level infinite node
      if (remaining > 0) {
        const lowest = [...INFINITE_PARAGON_NODES].sort(
          (a, b) => (nextNodes[a.id] ?? 0) - (nextNodes[b.id] ?? 0)
        )[0];
        if (lowest) {
          const cur = nextNodes[lowest.id] ?? 0;
          const { levelsGained, totalCost } = computeInfiniteParagonSpend(cur, remaining, 1_000_000);
          if (levelsGained > 0 && totalCost > 0) {
            nextNodes[lowest.id] = cur + levelsGained;
            remaining -= totalCost;
            totalGained += levelsGained;
          }
        }
      }
      if (totalGained <= 0) return prev;
      pushLog(`Ω Dengeli Dağıtım: Sonsuz Paragon çekirdeklerine toplam +${totalGained.toLocaleString('tr-TR')} seviye!`);
      return {
        ...prev,
        omega: {
          ...om,
          paragonPoints: remaining,
          paragonNodes: nextNodes,
        },
      };
    });
    sound.playFuse();
  };

  const handleToggleUltraPerf = () => {
    setPlayer((prev) => {
      const ar = ensureAutoRules(prev.autoRules);
      const nextVal = !ar.ultraPerfMode;
      pushLog(`⚡ Ultra Performans Modu: ${nextVal ? 'AÇIK (60 FPS optimize)' : 'KAPALI'}`);
      return { ...prev, autoRules: { ...ar, ultraPerfMode: nextVal } };
    });
  };

  const handleOmegaExchangeParagon = (exchangeId: ParagonExchangeId, times: number) => {
    const def = PARAGON_EXCHANGE_DEFS.find((d) => d.id === exchangeId);
    if (!def) return;
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      const maxTimes = Math.floor(om.paragonPoints / def.costParagon);
      const take = Math.min(Math.max(0, Math.floor(times)), maxTimes);
      if (take <= 0) return prev;
      const totalCost = take * def.costParagon;
      const totalQty = take * def.rewardQty;
      const nextOm = { ...om, paragonPoints: om.paragonPoints - totalCost };
      let nextPlayer: PlayerProgress = { ...prev, omega: nextOm };

      if (exchangeId === 'lock_stone') {
        nextOm.affixLockStones += totalQty;
      } else if (exchangeId === 'corrupt_seal') {
        nextOm.corruptSeals += totalQty;
      } else if (exchangeId === 'rune_shards') {
        nextPlayer = { ...nextPlayer, runeShards: (prev.runeShards ?? 0) + totalQty };
      } else if (exchangeId === 'soul_essence') {
        const asc = ensureAscensionState(prev);
        nextPlayer = {
          ...nextPlayer,
          ascension: { ...asc, soulEssence: asc.soulEssence + totalQty },
        };
      } else if (exchangeId === 'cor_draconis') {
        nextPlayer = { ...nextPlayer, corDraconis: (prev.corDraconis ?? 0) + totalQty };
      } else if (exchangeId === 'astral_essence') {
        nextPlayer = { ...nextPlayer, astralEssence: (prev.astralEssence ?? 0) + totalQty };
      }

      pushLog(`Ω ${totalCost} Paragon → +${totalQty} ${def.name}`);
      return nextPlayer;
    });
    sound.playMarketChime();
  };

  const handleOmegaConvertSkillPts = () => {
    setPlayer((prev) => {
      if (prev.skillPoints <= 0 || canSpendAnySkillPoint(prev)) return prev;
      const om = ensureOmegaState(prev.omega);
      const gained = prev.skillPoints;
      pushLog(`Ω ${gained} fazla Yetenek Puanı → +${gained} Paragon Puanına dönüştürüldü!`);
      return {
        ...prev,
        skillPoints: 0,
        omega: { ...om, paragonPoints: om.paragonPoints + gained },
      };
    });
    sound.playLevelUp();
  };

  const handleOmegaToggleAffixLock = (slot: EquipSlot, affixId: string) => {
    setPlayer((prev) => {
      const it = prev.equipment[slot];
      if (!it || it.corrupted) return prev;
      const cur = new Set(it.lockedAffixIds ?? []);
      if (cur.has(affixId)) cur.delete(affixId);
      else cur.add(affixId);
      return {
        ...prev,
        equipment: { ...prev.equipment, [slot]: { ...it, lockedAffixIds: Array.from(cur) } },
      };
    });
  };

  const handleOmegaRerollAffixes = (slot: EquipSlot) => {
    setPlayer((prev) => {
      const it = prev.equipment[slot];
      if (!it || it.corrupted || prev.gold < 10_000) return prev;
      const om = ensureOmegaState(prev.omega);
      const lockCount = (it.lockedAffixIds ?? []).length;
      if (om.affixLockStones < lockCount) {
        pushLog(`Yeterli Affix Kilit Taşın yok (${lockCount} gerekli).`);
        return prev;
      }
      const nextIt = rerollUnlockedAffixes(it);
      pushLog(`🔧 ${it.name} eşyasının kilitsiz efsunları yeniden çevrildi!`);
      return {
        ...prev,
        gold: prev.gold - 10_000,
        equipment: { ...prev.equipment, [slot]: nextIt },
        omega: {
          ...om,
          affixLockStones: om.affixLockStones - lockCount,
          rerollCount: om.rerollCount + 1,
        },
      };
    });
    sound.playFuse();
  };

  const handleOmegaCorruptItem = (slot: EquipSlot) => {
    setPlayer((prev) => {
      const it = prev.equipment[slot];
      const om = ensureOmegaState(prev.omega);
      if (!it || it.corrupted || om.corruptSeals < 1) return prev;
      const res = corruptItem(it);
      pushLog(`☠️ Karanlık Mühür (${res.label}): ${it.name} → ${res.desc}`);
      return {
        ...prev,
        equipment: { ...prev.equipment, [slot]: res.item },
        omega: { ...om, corruptSeals: om.corruptSeals - 1, corruptCount: om.corruptCount + 1 },
      };
    });
    sound.playBossHorn();
  };

  const handleOmegaMeltStones = (maxTier: number) => {
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      let gained = 0;
      let melted = 0;
      const kept = prev.stones.filter((s) => {
        if (s.tier <= maxTier && s.kind !== 'hybrid') {
          gained += getStoneEssenceYield(s);
          melted += 1;
          return false;
        }
        return true;
      });
      if (melted === 0) return prev;
      pushLog(`💎 ${melted} taş eritildi → +${gained} Taş Özü!`);
      return {
        ...prev,
        stones: kept,
        omega: { ...om, gemEssence: om.gemEssence + gained, gemMeltCount: om.gemMeltCount + melted },
      };
    });
    sound.playFuse();
  };

  const handleOmegaUpgradeGemMastery = (max = false) => {
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      let lv = om.gemMasteryLevel;
      let ess = om.gemEssence;
      let steps = 0;
      const limit = max ? GEM_MASTERY_MAX : 1;
      while (steps < limit && lv < GEM_MASTERY_MAX) {
        const cost = getGemMasteryCost(lv);
        if (ess < cost) break;
        ess -= cost;
        lv += 1;
        steps += 1;
      }
      if (steps === 0) return prev;
      pushLog(`💎 Küresel Taş Ustalığı Sv.${lv} oldu${steps > 1 ? ` (+${steps})` : ''}!`);
      return {
        ...prev,
        omega: { ...om, gemEssence: ess, gemMasteryLevel: lv },
      };
    });
    sound.playLevelUp();
  };

  const handleConvertStarPoints = (
    target: 'paragon' | 'soul_essence' | 'astral_essence',
    count: number
  ) => {
    setPlayer((prev) => {
      const avail = prev.starPoints ?? 0;
      const take = Math.min(Math.max(0, Math.floor(count)), avail);
      if (take <= 0) return prev;
      if (target === 'paragon') {
        const om = ensureOmegaState(prev.omega);
        const gained = take * 3;
        pushLog(`⭐ ${take} Yıldız Puanı → +${gained} Paragon Puanı!`);
        return {
          ...prev,
          starPoints: avail - take,
          omega: { ...om, paragonPoints: om.paragonPoints + gained },
        };
      }
      if (target === 'soul_essence') {
        const asc = ensureAscensionState(prev);
        const gained = take * 20;
        pushLog(`⭐ ${take} Yıldız Puanı → +${gained} Ruh Özü!`);
        return {
          ...prev,
          starPoints: avail - take,
          ascension: { ...asc, soulEssence: asc.soulEssence + gained },
        };
      }
      const gained = take * 2;
      pushLog(`⭐ ${take} Yıldız Puanı → +${gained} Kader Özü!`);
      return {
        ...prev,
        starPoints: avail - take,
        astralEssence: (prev.astralEssence ?? 0) + gained,
      };
    });
    sound.playMarketChime();
  };

  const handleConvertBiologistExtract = (
    target: 'rune_shards' | 'soul_essence' | 'cor_draconis',
    count: number
  ) => {
    const costPer = target === 'cor_draconis' ? 2 : 1;
    setPlayer((prev) => {
      const avail = prev.biologistExtracts ?? 0;
      const maxTimes = Math.floor(avail / costPer);
      const take = Math.min(Math.max(0, Math.floor(count)), maxTimes);
      if (take <= 0) return prev;
      const spent = take * costPer;
      if (target === 'rune_shards') {
        const gained = take * 12;
        pushLog(`🧬 ${spent} Özüt → +${gained} Rün Özü!`);
        return {
          ...prev,
          biologistExtracts: avail - spent,
          runeShards: (prev.runeShards ?? 0) + gained,
        };
      }
      if (target === 'soul_essence') {
        const asc = ensureAscensionState(prev);
        const gained = take * 10;
        pushLog(`🧬 ${spent} Özüt → +${gained} Ruh Özü!`);
        return {
          ...prev,
          biologistExtracts: avail - spent,
          ascension: { ...asc, soulEssence: asc.soulEssence + gained },
        };
      }
      const gained = take;
      pushLog(`🧬 ${spent} Özüt → +${gained} Cor Draconis!`);
      return {
        ...prev,
        biologistExtracts: avail - spent,
        corDraconis: (prev.corDraconis ?? 0) + gained,
      };
    });
    sound.playMarketChime();
  };

  const handleOmegaExchangeGemEssence = (
    target: 'rune_shards' | 'lock_stone' | 'paragon',
    times: number
  ) => {
    const costPer = target === 'rune_shards' ? 50 : target === 'lock_stone' ? 60 : 100;
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      const maxTimes = Math.floor(om.gemEssence / costPer);
      const take = Math.min(Math.max(0, Math.floor(times)), maxTimes);
      if (take <= 0) return prev;
      const spent = take * costPer;
      if (target === 'rune_shards') {
        const gained = take * 15;
        pushLog(`💎 ${spent} Taş Özü → +${gained} Rün Özü!`);
        return {
          ...prev,
          runeShards: (prev.runeShards ?? 0) + gained,
          omega: { ...om, gemEssence: om.gemEssence - spent },
        };
      }
      if (target === 'lock_stone') {
        const gained = take;
        pushLog(`💎 ${spent} Taş Özü → +${gained} Kilit Taşı!`);
        return {
          ...prev,
          omega: {
            ...om,
            gemEssence: om.gemEssence - spent,
            affixLockStones: om.affixLockStones + gained,
          },
        };
      }
      const gained = take;
      pushLog(`💎 ${spent} Taş Özü → +${gained} Paragon Puanı!`);
      return {
        ...prev,
        omega: {
          ...om,
          gemEssence: om.gemEssence - spent,
          paragonPoints: om.paragonPoints + gained,
        },
      };
    });
    sound.playMarketChime();
  };

  const handleConvertSoulEssence = (
    target: 'rune_shards' | 'paragon' | 'arcane_dust',
    times: number
  ) => {
    const costPer = target === 'rune_shards' ? 20 : target === 'paragon' ? 25 : 15;
    setPlayer((prev) => {
      const asc = ensureAscensionState(prev);
      const maxTimes = Math.floor(asc.soulEssence / costPer);
      const take = Math.min(Math.max(0, Math.floor(times)), maxTimes);
      if (take <= 0) return prev;
      const spent = take * costPer;
      if (target === 'rune_shards') {
        const gained = take * 10;
        pushLog(`🔮 ${spent} Ruh Özü → +${gained} Rün Özü!`);
        return {
          ...prev,
          runeShards: (prev.runeShards ?? 0) + gained,
          ascension: { ...asc, soulEssence: asc.soulEssence - spent },
        };
      }
      if (target === 'paragon') {
        const om = ensureOmegaState(prev.omega);
        const gained = take;
        pushLog(`🔮 ${spent} Ruh Özü → +${gained} Paragon Puanı!`);
        return {
          ...prev,
          ascension: { ...asc, soulEssence: asc.soulEssence - spent },
          omega: { ...om, paragonPoints: om.paragonPoints + gained },
        };
      }
      const gained = take * 12;
      pushLog(`🔮 ${spent} Ruh Özü → +${gained} Büyü Özü!`);
      return {
        ...prev,
        materials: { ...prev.materials, arcaneDust: prev.materials.arcaneDust + gained },
        ascension: { ...asc, soulEssence: asc.soulEssence - spent },
      };
    });
    sound.playMarketChime();
  };

  const handleOmegaToggleTriggerRune = (runeId: TriggerRuneId) => {
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      const exists = om.activeTriggerRunes.includes(runeId);
      let next: TriggerRuneId[];
      if (exists) next = om.activeTriggerRunes.filter((x) => x !== runeId);
      else if (om.activeTriggerRunes.length < 2) next = [...om.activeTriggerRunes, runeId];
      else next = [om.activeTriggerRunes[1], runeId];
      return { ...prev, omega: { ...om, activeTriggerRunes: next } };
    });
    sound.playFuse();
  };

  const handleOmegaSetSkillRune = (skillId: string, runeIdx: 0 | 1 | 2) => {
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      return { ...prev, omega: { ...om, skillRunes: { ...om.skillRunes, [skillId]: runeIdx } } };
    });
    sound.playFuse();
  };

  const handleOmegaInvestLegacy = (heroClass: HeroClass, max = false) => {
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      const cur = om.classLegacyPoints[heroClass] ?? 0;
      const take = max ? Math.min(om.paragonPoints, 15 - cur) : om.paragonPoints >= 1 && cur < 15 ? 1 : 0;
      if (take <= 0) return prev;
      return {
        ...prev,
        omega: {
          ...om,
          paragonPoints: om.paragonPoints - take,
          classLegacyPoints: { ...om.classLegacyPoints, [heroClass]: cur + take },
        },
      };
    });
    sound.playFuse();
  };

  const handleOmegaClaimJournal = (journalId: string) => {
    setPlayer((prev) => {
      const def = JOURNAL_MILESTONES.find((m) => m.id === journalId);
      const om = ensureOmegaState(prev.omega);
      if (!def || om.claimedJournalIds.includes(journalId) || def.progress(prev) < def.target) return prev;
      pushLog(`📖 Günlük ödülü alındı: ${def.title}!`);
      return {
        ...prev,
        gold: prev.gold + (def.reward.gold ?? 0),
        omega: {
          ...om,
          claimedJournalIds: [...om.claimedJournalIds, journalId],
          gemEssence: om.gemEssence + (def.reward.gemEssence ?? 0),
          paragonPoints: om.paragonPoints + (def.reward.paragonPoints ?? 0),
          affixLockStones: om.affixLockStones + (def.reward.affixLockStones ?? 0),
          corruptSeals: om.corruptSeals + (def.reward.corruptSeals ?? 0),
        },
      };
    });
    sound.playLevelUp();
  };

  const handleOmegaClaimAllJournals = () => {
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      let g = 0, ge = 0, pp = 0, ls = 0, cs = 0;
      const newly: string[] = [];
      for (const m of JOURNAL_MILESTONES) {
        if (om.claimedJournalIds.includes(m.id) || m.progress(prev) < m.target) continue;
        newly.push(m.id);
        g += m.reward.gold ?? 0;
        ge += m.reward.gemEssence ?? 0;
        pp += m.reward.paragonPoints ?? 0;
        ls += m.reward.affixLockStones ?? 0;
        cs += m.reward.corruptSeals ?? 0;
      }
      if (newly.length === 0) return prev;
      pushLog(`📖 ${newly.length} Günlük ödülü topluca alındı!`);
      return {
        ...prev,
        gold: prev.gold + g,
        omega: {
          ...om,
          claimedJournalIds: [...om.claimedJournalIds, ...newly],
          gemEssence: om.gemEssence + ge,
          paragonPoints: om.paragonPoints + pp,
          affixLockStones: om.affixLockStones + ls,
          corruptSeals: om.corruptSeals + cs,
        },
      };
    });
    sound.playLevelUp();
  };

  const handleOmegaClaimContract = (contractId: string) => {
    setPlayer((prev) => {
      const c = HUNTING_CONTRACTS.find((x) => x.id === contractId);
      const om = ensureOmegaState(prev.omega);
      if (!c || (om.contractProgress[c.id] ?? 0) < c.target) return prev;
      pushLog(`🎯 Kontrat tamamlandı: ${c.title}!`);
      return {
        ...prev,
        gold: prev.gold + c.reward.gold,
        omega: {
          ...om,
          contractProgress: { ...om.contractProgress, [c.id]: 0 },
          contractCompletions: { ...om.contractCompletions, [c.id]: (om.contractCompletions[c.id] ?? 0) + 1 },
          gemEssence: om.gemEssence + c.reward.gemEssence,
          affixLockStones: om.affixLockStones + (c.reward.affixLockStones ?? 0),
          corruptSeals: om.corruptSeals + (c.reward.corruptSeals ?? 0),
          paragonPoints: om.paragonPoints + (c.reward.paragonPoints ?? 0),
        },
      };
    });
    sound.playLevelUp();
  };

  const handleOmegaClaimAllContracts = () => {
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      const nextProg = { ...om.contractProgress };
      const nextDone = { ...om.contractCompletions };
      let gold = prev.gold;
      let ess = om.gemEssence;
      let locks = om.affixLockStones;
      let seals = om.corruptSeals;
      let paragon = om.paragonPoints;
      let count = 0;

      for (const c of HUNTING_CONTRACTS) {
        if ((nextProg[c.id] ?? 0) < c.target) continue;
        nextProg[c.id] = 0;
        nextDone[c.id] = (nextDone[c.id] ?? 0) + 1;
        gold += c.reward.gold;
        ess += c.reward.gemEssence;
        locks += c.reward.affixLockStones ?? 0;
        seals += c.reward.corruptSeals ?? 0;
        paragon += c.reward.paragonPoints ?? 0;
        count += 1;
      }

      if (count === 0) return prev;
      sound.playLevelUp();
      pushLog(`🎯 ${count} Avcılık Kontratı tek tıkla teslim alındı!`);
      return {
        ...prev,
        gold,
        omega: {
          ...om,
          contractProgress: nextProg,
          contractCompletions: nextDone,
          gemEssence: ess,
          affixLockStones: locks,
          corruptSeals: seals,
          paragonPoints: paragon,
        },
      };
    });
  };

  const handleOmegaToggleMutator = (mutatorId: MutatorId) => {
    setPlayer((prev) => {
      const om = ensureOmegaState(prev.omega);
      const on = om.activeMutators.includes(mutatorId);
      const next = on
        ? om.activeMutators.filter((x) => x !== mutatorId)
        : [...om.activeMutators, mutatorId];
      return { ...prev, omega: { ...om, activeMutators: next } };
    });
  };

  const handleRestoreCloudSave = (data: PlayerProgress) => {
    const targetSlot = activeSlotIndex ?? 0;
    const updated = saveToSlot(targetSlot, data, (data.highestFloor ?? 1) >= 100);
    setSaveSlots(updated);
    loadSlotEntry(targetSlot);
    sound.playLevelUp();
    pushLog(
      `☁️ Bulut kaydı yüklendi: ${data.playerName ?? 'Kahraman'} (Lv.${data.level}, Kat ${data.currentFloor})`
    );
  };

  const handleDeleteBuildPreset = (slotId: string) => {
    setPlayer((prev) => ({
      ...prev,
      buildPresets: (prev.buildPresets ?? []).filter((x) => x.id !== slotId),
    }));
  };

  // V2 / V2.5: Random Event Room Choice Handler (8 rooms!)
  const handleChooseEventRoom = (choice: EventRoomChoice) => {
    if (!pendingEventRoom) return;
    const roomId = pendingEventRoom.id;
    setEventRoomOpen(false);
    setPendingEventRoom(null);

    if (roomId === 'blood_altar') {
      if (choice.id === 'sacrifice') {
        hpRef.current = Math.max(1, Math.round(hpRef.current * 0.6));
        setHeroHp(hpRef.current);
        setPlayer((prev) => ({
          ...prev,
          chests: [generateChest(Math.max(15, prev.currentFloor)), ...prev.chests],
          materials: {
            ...prev.materials,
            ancientFragment: prev.materials.ancientFragment + 3,
            enchantPowder: prev.materials.enchantPowder + 15,
          },
        }));
        pushLog('🩸 Kan Sunağı ödülü: +3 Kadim Parça, +15 Efsun Tozu ve +1 Sandık!');
      } else {
        hpRef.current = stats.maxHp;
        setHeroHp(stats.maxHp);
        const bonus = 3000 + player.currentFloor * 500;
        setPlayer((prev) => ({ ...prev, gold: prev.gold + bonus }));
        pushLog(`✨ Canın yenilendi ve +${bonus.toLocaleString('tr-TR')} Altın kazandın.`);
      }
    } else if (roomId === 'twin_treasure') {
      if (choice.id === 'safe_chest') {
        setPlayer((prev) => ({
          ...prev,
          chests: [generateChest(Math.max(15, prev.currentFloor)), ...prev.chests],
          stones: [generateStone(Math.max(10, prev.currentFloor), 3, undefined, prev.dungeonTier ?? 0), ...prev.stones].slice(0, getPlayerMaxStones(prev)),
        }));
        pushLog('📦 Güvenli Sandık: +1 Hazine Sandığı ve +1 K3 Taş!');
      } else {
        const boom = Math.random() < 0.35;
        if (boom) {
          hpRef.current = Math.max(1, Math.round(hpRef.current * 0.65));
          setHeroHp(hpRef.current);
        }
        const lootTier = player.dungeonTier ?? 0;
        const loot = generateItem(player.heroClass, player.currentFloor, {
          forcedRarity: Math.random() < 0.3 ? 'mythic' : 'legendary',
          prestige: player.prestige,
          playerLevel: player.level,
          dungeonTier: lootTier,
        });
        const bonusGold = 8000 + player.currentFloor * 900;
        setPlayer((prev) => ({
          ...prev,
          gold: prev.gold + bonusGold,
          inventory: trimInventorySafely([loot, ...prev.inventory], getPlayerMaxInventory(prev)),
          stones: [
            generateStone(Math.max(10, prev.currentFloor), 3, undefined, prev.dungeonTier ?? 0),
            generateStone(Math.max(10, prev.currentFloor), 3, undefined, prev.dungeonTier ?? 0),
            ...prev.stones,
          ].slice(0, getPlayerMaxStones(prev)),
        }));
        pushLog(
          `${boom ? '💥 Tuzak patladı ama ' : '🎁 Büyük Vurgun! '}${loot.name}, +${bonusGold.toLocaleString('tr-TR')} Altın ve +2 Taş!`
        );
      }
    } else if (roomId === 'wandering_alchemist') {
      if (choice.id === 'buy_bundle' && player.gold >= 15000) {
        setPlayer((prev) => ({
          ...prev,
          gold: prev.gold - 15000,
          biologistExtracts: (prev.biologistExtracts ?? 0) + 2,
          corDraconis: (prev.corDraconis ?? 0) + 2,
          monsterStones: (prev.monsterStones ?? 0) + 1,
        }));
        pushLog('⚗️ Simya Kesesi alındı: +2 Özüt, +2 Cor Draconis, +1 Monster Stone!');
      } else {
        setPlayer((prev) => ({
          ...prev,
          materials: {
            ...prev.materials,
            arcaneDust: prev.materials.arcaneDust + 10,
            enchantPowder: prev.materials.enchantPowder + 15,
          },
        }));
        pushLog('⚗️ Takas tamamlandı: +10 Büyü Özü ve +15 Efsun Tozu!');
      }
    } else if (roomId === 'gambler_shrine') {
      if (choice.id === 'high_stakes') {
        if (Math.random() < 0.55) {
          const gain = Math.round(Math.max(10000, player.gold * 0.25));
          setPlayer((prev) => ({
            ...prev,
            gold: prev.gold + gain,
            astralEssence: (prev.astralEssence ?? 0) + 1,
            materials: {
              ...prev.materials,
              ancientFragment: prev.materials.ancientFragment + 4,
            },
          }));
          pushLog(`🎲 KAZANDIN! +1 Kader Özü, +${gain.toLocaleString('tr-TR')} Altın ve +4 Kadim Parça!`);
        } else {
          const loss = Math.round(player.gold * 0.12);
          setPlayer((prev) => ({ ...prev, gold: Math.max(0, prev.gold - loss) }));
          pushLog(`🎲 Kaybettin! -${loss.toLocaleString('tr-TR')} Altın gitti.`);
        }
      } else {
        setPlayer((prev) => ({
          ...prev,
          dungeonTickets: Math.min(MAX_DUNGEON_TICKETS, (prev.dungeonTickets ?? 0) + 1),
          materials: { ...prev.materials, ironOre: prev.materials.ironOre + 15 },
        }));
        pushLog('Masadan kalktın: +1 Zindan Bileti & +15 Demir Külçesi.');
      }
    } else if (roomId === 'ancient_blacksmith') {
      if (choice.id === 'free_upgrade') {
        const eqSlots = ALL_EQUIP_SLOTS.filter(
          (sl) => player.equipment[sl] && player.equipment[sl]!.upgradeLevel < MAX_ITEM_UPGRADE
        );
        if (eqSlots.length > 0 && Math.random() < 0.75) {
          const pickSlot = eqSlots[Math.floor(Math.random() * eqSlots.length)];
          const target = player.equipment[pickSlot]!;
          const jump = Math.random() < 0.35 ? 2 : 1;
          const nextLv = Math.min(MAX_ITEM_UPGRADE, target.upgradeLevel + jump);
          setPlayer((prev) => ({
            ...prev,
            equipment: {
              ...prev.equipment,
              [pickSlot]: { ...target, upgradeLevel: nextLv },
            },
          }));
          pushLog(`🔨 Kadim Demirci harikası! ${target.name} → +${nextLv} oldu!`);
        } else {
          pushLog('🔨 Çekiç boşa gitti, ama eşyan hasar almadı!');
        }
      } else {
        setPlayer((prev) => ({
          ...prev,
          materials: {
            ...prev.materials,
            ironOre: prev.materials.ironOre + 25,
            shadowLeather: prev.materials.shadowLeather + 18,
            enchantPowder: prev.materials.enchantPowder + 15,
          },
        }));
        pushLog('🔨 Demirci malzemeleri: +25 Demir, +18 Deri ve +15 Efsun Tozu!');
      }
    } else if (roomId === 'soul_well') {
      if (choice.id === 'harvest_bio') {
        setPlayer((prev) => {
          const bio = prev.biologist ?? createDefaultBiologistState();
          return {
            ...prev,
            biologistExtracts: (prev.biologistExtracts ?? 0) + 3,
            biologist: { ...bio, collected: bio.collected + 2 },
          };
        });
        pushLog('💧 Ruh Kuyusu: +3 Araştırmacı Özütü ve +2 Biyolog malzemesi!');
      } else {
        setPlayer((prev) => ({
          ...prev,
          corDraconis: (prev.corDraconis ?? 0) + 4,
          materials: { ...prev.materials, arcaneDust: prev.materials.arcaneDust + 10 },
        }));
        pushLog('🐉 Ejderha Ruhu: +4 Cor Draconis ve +10 Büyü Özü!');
      }
    } else if (roomId === 'cursed_library') {
      if (choice.id === 'read_aspect') {
        hpRef.current = Math.max(1, Math.round(hpRef.current * 0.8));
        setHeroHp(hpRef.current);
        const ids = Object.keys(ASPECT_DEFS) as Array<keyof typeof ASPECT_DEFS>;
        const chosenAsp = ids[Math.floor(Math.random() * ids.length)];
        setPlayer((prev) => {
          const curTier = prev.unlockedAspects?.[chosenAsp] ?? 0;
          return {
            ...prev,
            unlockedAspects: { ...(prev.unlockedAspects ?? {}), [chosenAsp]: Math.min(10, curTier + 1) },
          };
        });
        pushLog(`📚 Yasaklı Kitap: ${ASPECT_DEFS[chosenAsp].name} kademesi +1 yükseldi!`);
      } else {
        setPlayer((prev) => ({
          ...prev,
          materials: {
            ...prev.materials,
            enchantPowder: prev.materials.enchantPowder + 20,
            ancientFragment: prev.materials.ancientFragment + 4,
          },
        }));
        pushLog('📚 Güvenli Notlar: +20 Efsun Tozu ve +4 Kadim Parça!');
      }
    } else if (roomId === 'minion_ambush') {
      if (choice.id === 'rush_all') {
        hpRef.current = Math.max(1, Math.round(hpRef.current * 0.75));
        setHeroHp(hpRef.current);
        const bonusGold = 12000 + player.currentFloor * 800;
        setPlayer((prev) => ({
          ...prev,
          gold: prev.gold + bonusGold,
          materials: {
            ...prev.materials,
            ironOre: prev.materials.ironOre + 35,
            enchantPowder: prev.materials.enchantPowder + 25,
            ancientFragment: prev.materials.ancientFragment + 6,
          },
        }));
        pushLog(`⚡ Pusu yağmuru! +${bonusGold.toLocaleString('tr-TR')} Altın, +35 Demir, +25 Toz ve +6 Kadim Parça!`);
      } else {
        setPlayer((prev) => ({
          ...prev,
          chests: [generateChest(Math.max(12, prev.currentFloor)), ...prev.chests],
          monsterStones: (prev.monsterStones ?? 0) + 1,
        }));
        pushLog('Kenardan yağmaladın: +1 Sandık ve +1 Monster Stone!');
      }
    }
    sound.playLevelUp();
  };

  // ============================================================
  // METİN2 / KNIGHT ONLINE / DIABLO 4 CROSSOVER HANDLERS
  // ============================================================
  const handleDeliverBiologist = (all: boolean) => {
    const bio = player.biologist ?? createDefaultBiologistState();
    const quest = BIOLOGIST_QUESTS[bio.stageIndex];
    if (!quest || bio.collected <= 0) return;

    let remainingCollected = bio.collected;
    let remainingExtracts = player.biologistExtracts ?? 0;
    let delivered = bio.delivered;
    let stageIndex = bio.stageIndex;
    let attempts = 0;
    let successes = 0;
    let completedQuestTitle: string | null = null;
    const maxAttempts = all ? remainingCollected : 1;

    while (attempts < maxAttempts && remainingCollected > 0 && delivered < quest.target) {
      attempts += 1;
      remainingCollected -= 1;
      const usingExt = bio.useExtract && remainingExtracts > 0;
      if (usingExt) remainingExtracts -= 1;
      const chance = Math.min(0.95, quest.baseSuccessChance + (usingExt ? 0.25 : 0));
      if (Math.random() < chance) {
        delivered += 1;
        successes += 1;
      }
    }

    if (delivered >= quest.target) {
      completedQuestTitle = `${quest.title} (${quest.bonusText})`;
      stageIndex += 1;
      delivered = 0;
      sound.playLevelUp();
    } else if (successes > 0) {
      sound.playFuse();
    } else {
      sound.playHit(false);
    }

    setPlayer((prev) => ({
      ...prev,
      biologist: {
        stageIndex,
        delivered,
        collected: remainingCollected,
        useExtract: bio.useExtract,
      },
      biologistExtracts: remainingExtracts,
    }));

    if (completedQuestTitle) {
      pushLog(`🧪 Biyolog Görevi tamamlandı! Kalıcı ödül: ${completedQuestTitle}`);
    } else if (all) {
      pushLog(
        `🧪 Biyolog teslimi: ${attempts} denemede ${successes} ${quest.itemName} kabul edildi.`
      );
    } else {
      pushLog(
        successes > 0
          ? `🧪 ${quest.itemName} başarıyla incelendi (${delivered}/${quest.target}).`
          : `🧪 ${quest.itemName} hasarlı çıktı, Biyolog reddetti.`
      );
    }
  };

  const handleToggleBiologistExtract = () => {
    setPlayer((prev) => {
      const bio = prev.biologist ?? createDefaultBiologistState();
      return {
        ...prev,
        biologist: { ...bio, useExtract: !bio.useExtract },
      };
    });
  };

  const handleBuyBiologistExtract = () => {
    if (player.gold < BIOLOGIST_EXTRACT_GOLD_COST) return;
    setPlayer((prev) => {
      if (prev.gold < BIOLOGIST_EXTRACT_GOLD_COST) return prev;
      return {
        ...prev,
        gold: prev.gold - BIOLOGIST_EXTRACT_GOLD_COST,
        biologistExtracts: (prev.biologistExtracts ?? 0) + 1,
      };
    });
    sound.playLoot();
    pushLog('🧪 Araştırmacı Özütü satın alındı (+1).');
  };

  const handleOpenCorDraconis = (count: number, autoFuse = false, autoEquip = false) => {
    const prev = playerRef.current;
    const curCor = prev.corDraconis ?? 0;
    const toOpen = Math.max(0, Math.min(Math.floor(count), curCor));

    // Quick equip-only path when count === 0 and autoEquip === true
    if (toOpen === 0 && autoEquip) {
      const res = batchProcessDragonStones({
        openCorCount: 0,
        fuseAll: false,
        autoEquip: true,
        existingBag: prev.dragonStones ?? [],
        equipped: prev.equippedDragonStones ?? {},
      });
      if (res.swappedCount === 0) return;
      setPlayer((cur) => ({
        ...cur,
        dragonStones: res.bag,
        equippedDragonStones: res.equipped,
      }));
      sound.playUpgradeSuccess();
      pushLog(`🐉 ${res.swappedCount} yuvaya daha yüksek kademeli Ejderha Taşı takıldı!`);
      return;
    }

    if (toOpen <= 0) return;

    // Fast O(1) path for auto-fuse or large batches (zero freeze even for 4,000,000+ Cor!)
    if (autoFuse || toOpen > 25) {
      const res = batchProcessDragonStones({
        openCorCount: toOpen,
        fuseAll: true,
        autoEquip,
        existingBag: prev.dragonStones ?? [],
        equipped: prev.equippedDragonStones ?? {},
      });
      setPlayer((cur) => ({
        ...cur,
        corDraconis: Math.max(0, (cur.corDraconis ?? 0) - toOpen),
        dragonStones: res.bag,
        equippedDragonStones: res.equipped,
      }));
      sound.playLevelUp();
      const parts = [`${toOpen.toLocaleString('tr-TR')} Cor açıldı`];
      if (res.totalAttempts > 0) {
        parts.push(`${res.totalAttempts.toLocaleString('tr-TR')} arındırma (${res.totalSuccess.toLocaleString('tr-TR')} başarı)`);
      }
      if (res.mitsiCreated > 0) {
        parts.push(`${res.mitsiCreated.toLocaleString('tr-TR')} Mitsi üretildi`);
      }
      if (res.swappedCount > 0) {
        parts.push(`${res.swappedCount} yuva yükseltildi`);
      }
      if (res.overflowTrimmed > 0) {
        parts.push(`çanta şişmemesi için ${res.overflowTrimmed.toLocaleString('tr-TR')} fazla taş temizlendi`);
      }
      pushLog(`🐉 ${parts.join(' · ')}!`);
      return;
    }

    const gained: DragonStone[] = [];
    for (let i = 0; i < toOpen; i++) {
      gained.push(rollDragonStone());
    }
    setPlayer((cur) => {
      const available = Math.min(toOpen, cur.corDraconis ?? 0);
      if (available <= 0) return cur;
      return {
        ...cur,
        corDraconis: Math.max(0, (cur.corDraconis ?? 0) - available),
        dragonStones: [...(cur.dragonStones ?? []), ...gained.slice(0, available)],
      };
    });
    sound.playLoot();
    if (toOpen === 1) {
      pushLog(`🐉 Cor Draconis açıldı: ${getDragonStoneName(gained[0])}!`);
    } else {
      pushLog(`🐉 ${toOpen} adet Cor Draconis açıldı!`);
    }
  };

  const handleBuyCorDraconis = () => {
    if (player.gold < COR_DRACONIS_GOLD_COST) return;
    setPlayer((prev) => {
      if (prev.gold < COR_DRACONIS_GOLD_COST) return prev;
      return {
        ...prev,
        gold: prev.gold - COR_DRACONIS_GOLD_COST,
        corDraconis: (prev.corDraconis ?? 0) + 1,
      };
    });
    sound.playLoot();
    pushLog('🐉 Cor Draconis satın alındı (+1).');
  };

  const handleFuseDragonStone = (ds: DragonStone) => {
    if (ds.tier >= DRAGON_MAX_TIER) return;
    const curList = player.dragonStones ?? [];
    const matches = curList.filter((x) => x.element === ds.element && x.tier === ds.tier);
    if (matches.length < 2) return;

    const removeIds = new Set([matches[0].id, matches[1].id]);
    const fuseChance = (DRAGON_FUSE_CHANCES as readonly number[])[ds.tier] ?? 0.2;
    const success = Math.random() < fuseChance;
    const resultStone: DragonStone = success
      ? {
          id: `ds-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          element: ds.element,
          tier: (ds.tier + 1) as DragonStone['tier'],
        }
      : {
          id: `ds-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          element: ds.element,
          tier: ds.tier,
        };

    setPlayer((prev) => {
      const filtered = (prev.dragonStones ?? []).filter((x) => !removeIds.has(x.id));
      return {
        ...prev,
        dragonStones: [...filtered, resultStone],
      };
    });

    if (success) {
      sound.playLevelUp();
      pushLog(`✨ Ejderha Taşı arındırma başarılı: ${getDragonStoneName(resultStone)}!`);
    } else {
      sound.playFuse();
      pushLog(`💨 Arındırma başarısız oldu; bir adet ${getDragonStoneName(resultStone)} korundu.`);
    }
  };

  const handleFuseAllDragonStones = () => {
    const prev = playerRef.current;
    const existing = prev.dragonStones ?? [];
    if (existing.length < 2) return;
    const res = batchProcessDragonStones({
      openCorCount: 0,
      fuseAll: true,
      autoEquip: false,
      existingBag: existing,
      equipped: prev.equippedDragonStones ?? {},
    });
    if (res.totalAttempts === 0 && res.overflowTrimmed === 0) return;
    setPlayer((cur) => ({ ...cur, dragonStones: res.bag }));
    sound.playLevelUp();
    const extra =
      res.overflowTrimmed > 0
        ? ` · ${res.overflowTrimmed.toLocaleString('tr-TR')} fazla Mitsi temizlendi`
        : '';
    pushLog(
      `🐉 Toplu Ejderha Taşı Arındırması: ${res.totalAttempts.toLocaleString('tr-TR')} deneme, ${res.totalSuccess.toLocaleString('tr-TR')} başarı${extra}!`
    );
  };

  const handleEquipDragonStone = (dsId: string) => {
    const curList = player.dragonStones ?? [];
    const target = curList.find((x) => x.id === dsId);
    if (!target) return;

    setPlayer((prev) => {
      const list = prev.dragonStones ?? [];
      const found = list.find((x) => x.id === dsId);
      if (!found) return prev;
      const eqMap = { ...(prev.equippedDragonStones ?? {}) };
      const oldEquipped = eqMap[found.element] ?? null;
      const remaining = list.filter((x) => x.id !== dsId);
      if (oldEquipped) remaining.push(oldEquipped);
      eqMap[found.element] = found;
      return {
        ...prev,
        dragonStones: remaining,
        equippedDragonStones: eqMap,
      };
    });
    sound.playFuse();
    pushLog(`🐉 ${getDragonStoneName(target)} çarka yerleştirildi.`);
  };

  const handleUnequipDragonStone = (el: DragonStoneElement) => {
    const cur = player.equippedDragonStones?.[el];
    if (!cur) return;
    setPlayer((prev) => {
      const eqMap = { ...(prev.equippedDragonStones ?? {}) };
      const existing = eqMap[el];
      if (!existing) return prev;
      eqMap[el] = null;
      return {
        ...prev,
        equippedDragonStones: eqMap,
        dragonStones: [...(prev.dragonStones ?? []), existing],
      };
    });
    sound.playFuse();
  };

  const handleToggleDragonWheel = () => {
    if (!player.dragonWheelActive && (player.dragonWheelEnergySec ?? 0) <= 0) {
      pushLog('⚠️ Ejderha Çarkı enerjisi tükendi! Zaman Özütü doldurmalısın.');
      return;
    }
    const nextActive = !player.dragonWheelActive;
    setPlayer((prev) => ({
      ...prev,
      dragonWheelActive: nextActive,
    }));
    sound.playSkill();
    pushLog(nextActive ? '🐉 Ejderha Taşı Çarkı aktifleştirildi!' : '🐉 Ejderha Taşı Çarkı duraklatıldı.');
  };

  const handleRefillDragonEnergy = () => {
    if (player.gold < TIME_ELIXIR_GOLD_COST) return;
    setPlayer((prev) => {
      if (prev.gold < TIME_ELIXIR_GOLD_COST) return prev;
      return {
        ...prev,
        gold: prev.gold - TIME_ELIXIR_GOLD_COST,
        dragonWheelEnergySec: DRAGON_WHEEL_MAX_ENERGY_SEC,
      };
    });
    sound.playLoot();
    pushLog('⏳ Zaman Özütü kullanıldı: Ejderha Çarkı enerjisi %100 dolduruldu.');
  };

  const handleUpgradeDragonWheelSlot = (el: DragonStoneElement) => {
    setPlayer((prev) => {
      const curPlus = prev.dragonWheelPlus?.[el] ?? 0;
      if (curPlus >= DRAGON_WHEEL_MAX_PLUS) return prev;
      const cost = getDragonWheelPlusCost(curPlus);
      if (
        prev.gold < cost.gold ||
        prev.materials.enchantPowder < cost.enchantPowder ||
        prev.materials.arcaneDust < cost.arcaneDust ||
        prev.materials.ancientFragment < cost.ancientFragment
      ) {
        return prev;
      }
      sound.playFuse();
      pushLog(`🐉 Ejderha Çarkı Yuvası güçlendirildi: ${el.toUpperCase()} +${curPlus + 1}/${DRAGON_WHEEL_MAX_PLUS}!`);
      return {
        ...prev,
        gold: prev.gold - cost.gold,
        materials: {
          ...prev.materials,
          enchantPowder: prev.materials.enchantPowder - cost.enchantPowder,
          arcaneDust: prev.materials.arcaneDust - cost.arcaneDust,
          ancientFragment: prev.materials.ancientFragment - cost.ancientFragment,
        },
        dragonWheelPlus: { ...(prev.dragonWheelPlus ?? {}), [el]: curPlus + 1 },
      };
    });
  };

  const handleUpgradeAllDragonWheelSlots = (max: boolean) => {
    const snap = playerRef.current;
    let simGold = snap.gold;
    let simPowder = snap.materials.enchantPowder;
    let simDust = snap.materials.arcaneDust;
    let simFrag = snap.materials.ancientFragment;
    const simPlus = { ...(snap.dragonWheelPlus ?? {}) };
    let totalSteps = 0;

    const maxPasses = max ? DRAGON_WHEEL_MAX_PLUS : 1;
    for (let pass = 0; pass < maxPasses; pass++) {
      let upgradedInPass = 0;
      for (const el of DRAGON_ELEMENTS) {
        const curPlus = simPlus[el] ?? 0;
        if (curPlus >= DRAGON_WHEEL_MAX_PLUS) continue;
        const cost = getDragonWheelPlusCost(curPlus);
        if (
          simGold < cost.gold ||
          simPowder < cost.enchantPowder ||
          simDust < cost.arcaneDust ||
          simFrag < cost.ancientFragment
        ) {
          continue;
        }
        simGold -= cost.gold;
        simPowder -= cost.enchantPowder;
        simDust -= cost.arcaneDust;
        simFrag -= cost.ancientFragment;
        simPlus[el] = curPlus + 1;
        totalSteps += 1;
        upgradedInPass += 1;
      }
      if (upgradedInPass === 0) break;
    }

    if (totalSteps === 0) {
      pushLog('Ejderha Çarkı yuvalarını yükseltmek için yeterli malzeme yok veya hepsi MAKS.');
      return;
    }

    setPlayer((p) => {
      let gold = p.gold;
      let powder = p.materials.enchantPowder;
      let dust = p.materials.arcaneDust;
      let frag = p.materials.ancientFragment;
      const nextPlus = { ...(p.dragonWheelPlus ?? {}) };
      let applied = 0;
      for (let pass = 0; pass < maxPasses; pass++) {
        let upgradedInPass = 0;
        for (const el of DRAGON_ELEMENTS) {
          const curPlus = nextPlus[el] ?? 0;
          if (curPlus >= DRAGON_WHEEL_MAX_PLUS) continue;
          const cost = getDragonWheelPlusCost(curPlus);
          if (
            gold < cost.gold ||
            powder < cost.enchantPowder ||
            dust < cost.arcaneDust ||
            frag < cost.ancientFragment
          ) {
            continue;
          }
          gold -= cost.gold;
          powder -= cost.enchantPowder;
          dust -= cost.arcaneDust;
          frag -= cost.ancientFragment;
          nextPlus[el] = curPlus + 1;
          applied += 1;
          upgradedInPass += 1;
        }
        if (upgradedInPass === 0) break;
      }
      if (applied === 0) return p;
      return {
        ...p,
        gold,
        materials: {
          ...p.materials,
          enchantPowder: powder,
          arcaneDust: dust,
          ancientFragment: frag,
        },
        dragonWheelPlus: nextPlus,
      };
    });
    sound.playFuse();
    pushLog(`🐉 Ejderha Çarkı yuvaları toplu güçlendirildi: toplam +${totalSteps} kademe!`);
  };

  const handleUpgradeSash = (max = false) => {
    const prev = playerRef.current;
    const cur = prev.sash ?? createDefaultSash();
    let grade = cur.grade;
    let gold = prev.gold;
    let powder = prev.materials.enchantPowder;
    let dust = prev.materials.arcaneDust;
    let steps = 0;
    let finalGrade: (typeof SASH_GRADES)[number] | null = null;
    const limit = max ? SASH_GRADES.length : 1;

    while (steps < limit) {
      const target = SASH_GRADES[grade + 1];
      if (!target || gold < target.costGold || powder < target.costPowder || dust < target.costDust) break;
      gold -= target.costGold;
      powder -= target.costPowder;
      dust -= target.costDust;
      grade = target.grade;
      finalGrade = target;
      steps += 1;
    }

    if (steps === 0 || !finalGrade) return;
    setPlayer((p) => ({
      ...p,
      gold,
      materials: { ...p.materials, enchantPowder: powder, arcaneDust: dust },
      sash: { ...(p.sash ?? createDefaultSash()), grade },
    }));
    sound.playLevelUp();
    pushLog(`🧣 Omuz Kuşağı yükseltildi: ${finalGrade.name} (%${finalGrade.pct} taban emiş)!`);
  };

  const handleUpgradeSashPlus = (max = false) => {
    setPlayer((prev) => {
      const cur = prev.sash ?? createDefaultSash();
      let plus = cur.plus ?? 0;
      let gold = prev.gold;
      let powder = prev.materials.enchantPowder;
      let dust = prev.materials.arcaneDust;
      let steps = 0;
      const limit = max ? SASH_MAX_PLUS : 1;
      while (steps < limit && plus < SASH_MAX_PLUS) {
        const cost = getSashPlusCost(plus, cur.grade);
        if (gold < cost.gold || powder < cost.enchantPowder || dust < cost.arcaneDust) break;
        gold -= cost.gold;
        powder -= cost.enchantPowder;
        dust -= cost.arcaneDust;
        plus += 1;
        steps += 1;
      }
      if (steps === 0) return prev;
      sound.playFuse();
      pushLog(`🧣 Omuz Kuşağı geliştirildi: +${plus}/${SASH_MAX_PLUS} (+%${plus * 2} ekstra emiş)!`);
      return {
        ...prev,
        gold,
        materials: { ...prev.materials, enchantPowder: powder, arcaneDust: dust },
        sash: { ...cur, plus },
      };
    });
  };

  const handleReawakenWorld = () => {
    const cur = playerRef.current;
    if (!canReawakenWorld(cur)) return;
    const prevRw = ensureReawakeningState(cur);
    const gainShards = getReawakeningShardGain(cur);
    const nextRw = {
      ...prevRw,
      level: prevRw.level + 1,
      shards: prevRw.shards + gainShards,
    };
    const fresh = createInitialPlayerState(cur.heroClass);
    Object.assign(fresh, {
      playerName: cur.playerName,
      soundEnabled: cur.soundEnabled,
      difficulty: cur.difficulty,
      customDifficulty: cur.customDifficulty,
      combatSpeed: cur.combatSpeed,
      reawakening: nextRw,
      bossSlayerLevel: cur.bossSlayerLevel ?? 0,
      k150BossDefeated: cur.k150BossDefeated ?? false,
      bossSlayerPoints: cur.bossSlayerPoints ?? 0,
      bossSlayerNodes: cur.bossSlayerNodes ?? {},
      autoEquipBest: cur.autoEquipBest ?? false,
      autoAdvance: cur.autoAdvance,
      autoSkill: cur.autoSkill,
      autoUltimate: cur.autoUltimate,
      pauseAfterBoss: cur.pauseAfterBoss ?? true,
      activeStance: cur.activeStance ?? 'balanced',
      equippedWingId: cur.equippedWingId,
      equippedAuraId: cur.equippedAuraId,
      unlockedCosmetics: cur.unlockedCosmetics,
      metinArena: cur.metinArena,
      lootFilter: cur.lootFilter,
      bulkAutoEnabled: cur.bulkAutoEnabled ?? true,
    });
    const resetLiveCombatAfterWorldReset = (freshPlayer: PlayerProgress) => {
      const nextStats = computePlayerStats(freshPlayer);
      hpRef.current = nextStats.maxHp;
      mpRef.current = nextStats.maxMp;
      heroShieldRef.current = 0;
      setHeroHp(nextStats.maxHp);
      setHeroMp(nextStats.maxMp);
      setHeroShield(0);
      specialModeRef.current = null;
      specialWaveRef.current = 1;
      setSpecialMode(null);
      setSpecialWave(1);
      partyHpRef.current = {};
      setPartyHpMap({});
      partyMpRef.current = {};
      partyAtkTimerRef.current = {};
      partySkillCdRef.current = {};
      const freshMob = applyDungeonTierToEnemy(
        createEnemyForFloor(
          1,
          freshPlayer.prestige ?? 0,
          1,
          freshPlayer.difficulty ?? 'torment',
          freshPlayer.charPrestige ?? 0,
          freshPlayer.customDifficulty
        ),
        freshPlayer.dungeonTier ?? 0
      );
      enemyRef.current = freshMob;
      setEnemy(freshMob);
      cdRef.current = {};
      setSkillCooldowns({});
      furyTimerRef.current = 0;
      attackTimerRef.current = 0;
      potionCdRef.current = 0;
      setPotionCooldown(0);
      pausedRef.current = false;
      setCombatPaused(false);
    };

    setPlayer(fresh);
    setFloor100Cleared(false);
    resetLiveCombatAfterWorldReset(fresh);
    sound.playLevelUp();
    pushLog(
      `🌌 YENİDEN UYANIŞ ★${nextRw.level}! Tüm dünya sıfırlandı — +${gainShards} Uyanış Parçası kazandın! Artık tüm materyaller ve pasif akış kalıcı olarak güçlendi!`
    );
  };

  const handleTriggerBossSlayerReset = () => {
    const cur = playerRef.current;
    if (!cur.k150BossDefeated) return;
    const nextRank = (cur.bossSlayerLevel ?? 0) + 1;
    const earnedPoints = getBossSlayerPointsForRank(nextRank);
    const nextPoints = (cur.bossSlayerPoints ?? 0) + earnedPoints;
    const fresh = createInitialPlayerState(cur.heroClass);
    Object.assign(fresh, {
      playerName: cur.playerName,
      soundEnabled: cur.soundEnabled,
      difficulty: cur.difficulty,
      customDifficulty: cur.customDifficulty,
      combatSpeed: cur.combatSpeed,
      bossSlayerLevel: nextRank,
      k150BossDefeated: false,
      bossSlayerPoints: nextPoints,
      bossSlayerNodes: cur.bossSlayerNodes ?? {},
      autoEquipBest: cur.autoEquipBest ?? false,
      reawakening: { level: 0, shards: 0, nodes: {} },
      autoAdvance: cur.autoAdvance,
      autoSkill: cur.autoSkill,
      autoUltimate: cur.autoUltimate,
      pauseAfterBoss: cur.pauseAfterBoss ?? true,
      activeStance: cur.activeStance ?? 'balanced',
      equippedWingId: cur.equippedWingId,
      equippedAuraId: cur.equippedAuraId,
      unlockedCosmetics: cur.unlockedCosmetics,
      metinArena: cur.metinArena,
      lootFilter: cur.lootFilter,
      bulkAutoEnabled: cur.bulkAutoEnabled ?? true,
    });
    const nextStats = computePlayerStats(fresh);
    setPlayer(fresh);
    setFloor100Cleared(false);
    setK150BossModalOpen(false);
    hpRef.current = nextStats.maxHp;
    mpRef.current = nextStats.maxMp;
    heroShieldRef.current = 0;
    setHeroHp(nextStats.maxHp);
    setHeroMp(nextStats.maxMp);
    setHeroShield(0);
    specialModeRef.current = null;
    specialWaveRef.current = 1;
    setSpecialMode(null);
    setSpecialWave(1);
    partyHpRef.current = {};
    setPartyHpMap({});
    partyMpRef.current = {};
    partyAtkTimerRef.current = {};
    partySkillCdRef.current = {};
    const freshMob = applyDungeonTierToEnemy(
      createEnemyForFloor(
        1,
        fresh.prestige ?? 0,
        1,
        fresh.difficulty ?? 'torment',
        fresh.charPrestige ?? 0,
        fresh.customDifficulty
      ),
      fresh.dungeonTier ?? 0
    );
    enemyRef.current = freshMob;
    setEnemy(freshMob);
    cdRef.current = {};
    setSkillCooldowns({});
    furyTimerRef.current = 0;
    attackTimerRef.current = 0;
    potionCdRef.current = 0;
    setPotionCooldown(0);
    pausedRef.current = false;
    setCombatPaused(false);
    sound.playLevelUp();
    pushLog(
      `👑 BOSS KATİLİ ${nextRank}! +${earnedPoints} Kalıcı Katili Puanı kazandın — yeni dünya 10× uyanış bonusu ve dev savaş gücü çarpanıyla yeniden doğdu!`
    );
  };

  const handleUpgradeBossSlayerNode = (nodeId: BossSlayerNodeId) => {
    const def = BOSS_SLAYER_NODES.find((n) => n.id === nodeId);
    if (!def) return;
    setPlayer((prev) => {
      const curLv = prev.bossSlayerNodes?.[nodeId] ?? 0;
      if (curLv >= def.maxLevel) return prev;
      const cost = getBossSlayerNodeCost(def, curLv);
      const pts = prev.bossSlayerPoints ?? 0;
      if (pts < cost) return prev;
      sound.playLevelUp();
      pushLog(`👑 Katili Yıldız Ağacı: ${def.name} → Sv.${curLv + 1}/${def.maxLevel}!`);
      return {
        ...prev,
        bossSlayerPoints: pts - cost,
        bossSlayerNodes: { ...(prev.bossSlayerNodes ?? {}), [nodeId]: curLv + 1 },
      };
    });
  };

  const handleBuyBossSlayerShopItem = (itemId: BossSlayerShopItemId) => {
    const pack = BOSS_SLAYER_SHOP_ITEMS.find((x) => x.id === itemId);
    if (!pack) return;
    const snap = playerRef.current;
    if ((snap.bossSlayerLevel ?? 0) < pack.minRank) {
      pushLog(`Bu paket için en az Boss Katili ${pack.minRank} gerekir.`);
      return;
    }
    if ((snap.bossSlayerPoints ?? 0) < pack.costPoints) {
      pushLog(`Yetersiz Katili Puanı (${pack.costPoints}P gerekir).`);
      return;
    }

    setPlayer((prev) => {
      const pts = prev.bossSlayerPoints ?? 0;
      if ((prev.bossSlayerLevel ?? 0) < pack.minRank || pts < pack.costPoints) return prev;
      const nextPts = pts - pack.costPoints;
      if (itemId === 'k60_white_gear' || itemId === 'k120_crimson_gear') {
        const tier = itemId === 'k120_crimson_gear' ? 120 : 60;
        const item = generateItem(prev.heroClass, prev.level, {
          forcedRarity: 'mythic',
          prestige: prev.prestige,
          forcedItemTier: tier,
        });
        return {
          ...prev,
          bossSlayerPoints: nextPts,
          inventory: [item, ...prev.inventory],
        };
      }
      if (itemId === 'cor_pack_150') {
        return {
          ...prev,
          bossSlayerPoints: nextPts,
          corDraconis: (prev.corDraconis ?? 0) + 150,
        };
      }
      if (itemId === 'essence_vault') {
        const asc = ensureAscensionState(prev);
        return {
          ...prev,
          bossSlayerPoints: nextPts,
          astralEssence: (prev.astralEssence ?? 0) + 500,
          biologistExtracts: (prev.biologistExtracts ?? 0) + 150,
          ascension: { ...asc, soulEssence: (asc.soulEssence ?? 0) + 500 },
        };
      }
      return {
        ...prev,
        bossSlayerPoints: nextPts,
        materials: {
          ...prev.materials,
          ironOre: (prev.materials.ironOre ?? 0) + 2500,
          shadowLeather: (prev.materials.shadowLeather ?? 0) + 2500,
          arcaneDust: (prev.materials.arcaneDust ?? 0) + 2500,
          enchantPowder: (prev.materials.enchantPowder ?? 0) + 2500,
          ancientFragment: (prev.materials.ancientFragment ?? 0) + 500,
        },
      };
    });
    sound.playLoot();
    pushLog(`🛍️ Boss Katili Mağazası: ${pack.name} satın alındı!`);
  };

  const handleUpgradeReawakeningNode = (nodeId: ReawakeningNodeId) => {
    const def = REAWAKENING_NODES.find((n) => n.id === nodeId);
    if (!def) return;
    setPlayer((prev) => {
      const rw = ensureReawakeningState(prev);
      const curLv = rw.nodes[nodeId] ?? 0;
      if (curLv >= def.maxLevel) return prev;
      const cost = getReawakeningNodeCost(def, curLv);
      if (rw.shards < cost) return prev;
      sound.playFuse();
      pushLog(`🌌 Dünya Düğümü: ${def.name} → Sv.${curLv + 1}/${def.maxLevel}!`);
      return {
        ...prev,
        reawakening: {
          ...rw,
          shards: rw.shards - cost,
          nodes: { ...rw.nodes, [nodeId]: curLv + 1 },
        },
      };
    });
  };

  const handleAbsorbItemIntoSash = (itemId: string) => {
    const target = playerRef.current.inventory.find((x) => x.id === itemId);
    if (!target || target.locked || (target.slot !== 'weapon' && target.slot !== 'armor')) return;
    const rescued = rescueItemStones(target);
    const cleanedItem: Item = {
      ...target,
      sockets: target.sockets.map(() => null),
    };
    setPlayer((prev) => {
      const found = prev.inventory.find((x) => x.id === itemId);
      if (!found || found.locked || (found.slot !== 'weapon' && found.slot !== 'armor')) {
        return prev;
      }
      const curSash = prev.sash ?? createDefaultSash();
      return {
        ...prev,
        inventory: prev.inventory.filter((x) => x.id !== itemId),
        stones: rescued.length > 0 ? [...rescued, ...prev.stones] : prev.stones,
        sash: {
          ...curSash,
          absorbedItem: cleanedItem,
        },
      };
    });
    sound.playLevelUp();
    pushLog(
      rescued.length > 0
        ? `🧣 ${target.name} kuşağa emildi (${rescued.length} taş çantaya kurtarıldı)!`
        : `🧣 ${target.name} Omuz Kuşağına kalıcı olarak emildi!`
    );
  };

  const handleEquipUniqueAccessory = (uniqueId: string) => {
    const found = (player.uniqueAccessories ?? []).find((u) => u.id === uniqueId);
    if (!found) return;
    const curEquipped = player.equippedUniqueIds ?? [];
    const isEquipped = curEquipped.includes(uniqueId);
    if (!isEquipped && curEquipped.length >= MAX_UNIQUE_EQUIPPED) {
      pushLog(`⚠️ En fazla ${MAX_UNIQUE_EQUIPPED} Unique Takı aynı anda takılabilir.`);
      return;
    }
    setPlayer((prev) => {
      const ids = prev.equippedUniqueIds ?? [];
      if (ids.includes(uniqueId)) {
        return { ...prev, equippedUniqueIds: ids.filter((id) => id !== uniqueId) };
      }
      if (ids.length >= MAX_UNIQUE_EQUIPPED) return prev;
      return { ...prev, equippedUniqueIds: [...ids, uniqueId] };
    });
    sound.playFuse();
    pushLog(
      isEquipped
        ? `💍 ${getUniqueAccessoryName(found)} çıkarıldı.`
        : `💍 ${getUniqueAccessoryName(found)} takıldı!`
    );
  };

  const handleMergeUniqueAccessory = (sample: UniqueAccessoryItem) => {
    if (sample.tier >= 4) return;
    const cost = getUniqueMergeCostGold(sample.tier);
    if (player.gold < cost) return;
    const all = player.uniqueAccessories ?? [];
    const eqSet = new Set(player.equippedUniqueIds ?? []);
    const candidates = all.filter((u) => u.kind === sample.kind && u.tier === sample.tier);
    if (candidates.length < 3) return;

    // Prefer keeping equipped ones untouched by consuming unequipped copies first
    const ordered = [...candidates].sort((a, b) => Number(eqSet.has(a.id)) - Number(eqSet.has(b.id)));
    const consumed = ordered.slice(0, 3);
    const consumedIds = new Set(consumed.map((u) => u.id));
    const upgraded: UniqueAccessoryItem = {
      id: `uq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: sample.kind,
      tier: (sample.tier + 1) as 0 | 1 | 2 | 3 | 4,
    };
    const shouldAutoEquip = consumed.some((u) => eqSet.has(u.id));

    setPlayer((prev) => {
      if (prev.gold < cost) return prev;
      const nextAll = [...(prev.uniqueAccessories ?? []).filter((u) => !consumedIds.has(u.id)), upgraded];
      const nextEq = (prev.equippedUniqueIds ?? []).filter((id) => !consumedIds.has(id));
      if (shouldAutoEquip && nextEq.length < MAX_UNIQUE_EQUIPPED) {
        nextEq.push(upgraded.id);
      }
      return {
        ...prev,
        gold: prev.gold - cost,
        uniqueAccessories: nextAll,
        equippedUniqueIds: nextEq,
      };
    });
    sound.playLevelUp();
    pushLog(`💍 3x birleştirme başarılı: ${getUniqueAccessoryName(upgraded)}!`);
  };

  const handleMergeAllUniqueAccessories = () => {
    const prev = playerRef.current;
    let current = [...(prev.uniqueAccessories ?? [])];
    let eqList = [...(prev.equippedUniqueIds ?? [])];
    let gold = prev.gold;
    let merges = 0;

    for (let tier = 0; tier < 4; tier++) {
      const cost = getUniqueMergeCostGold(tier);
      const kinds = Array.from(new Set(current.filter((u) => u.tier === tier).map((u) => u.kind)));
      for (const kind of kinds) {
        let mergeGuard = 0;
        while (mergeGuard++ < 200 && Number.isFinite(gold) && cost > 0 && gold >= cost) {
          const eqSet = new Set(eqList);
          const cands = current
            .filter((u) => u.kind === kind && u.tier === tier)
            .sort((a, b) => Number(eqSet.has(a.id)) - Number(eqSet.has(b.id)));
          if (cands.length < 3) break;
          const consumed = cands.slice(0, 3);
          const consumedIds = new Set(consumed.map((u) => u.id));
          const upgraded: UniqueAccessoryItem = {
            id: `uq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${merges}`,
            kind,
            tier: (tier + 1) as 0 | 1 | 2 | 3 | 4,
          };
          const hadEq = consumed.some((u) => eqSet.has(u.id));
          current = [...current.filter((u) => !consumedIds.has(u.id)), upgraded];
          eqList = eqList.filter((id) => !consumedIds.has(id));
          if (hadEq && eqList.length < MAX_UNIQUE_EQUIPPED) eqList.push(upgraded.id);
          gold -= cost;
          merges += 1;
        }
      }
    }

    if (merges === 0) return;
    setPlayer((p) => ({ ...p, gold, uniqueAccessories: current, equippedUniqueIds: eqList }));
    sound.playLevelUp();
    pushLog(`💍 Toplu Unique Takı Birleştirmesi tamamlandı (${merges} birleşme)!`);
  };

  const handleMasterworkItem = (itemId: string, max = false) => {
    setPlayer((prev) => {
      const equippedSlot = ALL_EQUIP_SLOTS.find((s) => prev.equipment[s]?.id === itemId);
      const initial = equippedSlot
        ? prev.equipment[equippedSlot]
        : prev.inventory.find((i) => i.id === itemId);
      if (!initial) return prev;

      let temp = initial;
      let gold = prev.gold;
      let powder = prev.materials.enchantPowder;
      let dust = prev.materials.arcaneDust;
      let frag = prev.materials.ancientFragment;
      let steps = 0;
      const critsHit: string[] = [];
      const limit = max ? MAX_MASTERWORK_LEVEL : 1;

      while (steps < limit && (temp.masterworkLevel ?? 0) < MAX_MASTERWORK_LEVEL) {
        const curMw = temp.masterworkLevel ?? 0;
        const cost = getMasterworkCost(curMw);
        if (
          gold < cost.gold ||
          powder < cost.enchantPowder ||
          dust < cost.arcaneDust ||
          frag < cost.ancientFragment
        ) {
          break;
        }
        gold -= cost.gold;
        powder -= cost.enchantPowder;
        dust -= cost.arcaneDust;
        frag -= cost.ancientFragment;

        const nextMw = curMw + 1;
        const isCritStep = nextMw === 4 || nextMw === 8 || nextMw === 12;
        const nextCrits: Record<string, number> = { ...(temp.masterworkCrits ?? {}) };
        if (isCritStep && temp.affixes.length > 0) {
          const critIdx = Math.floor(Math.random() * temp.affixes.length);
          const critAffix = temp.affixes[critIdx];
          nextCrits[critAffix.id] = (nextCrits[critAffix.id] ?? 0) + 1;
          critsHit.push(`efsun #${critIdx + 1}`);
        }
        temp = { ...temp, masterworkLevel: nextMw, masterworkCrits: nextCrits };
        steps += 1;
      }

      if (steps === 0) return prev;
      if (critsHit.length > 0) {
        sound.playLevelUp();
        pushLog(
          `🔥 MASTERWORK CRIT! ${initial.name} (${temp.masterworkLevel}/12) ${critsHit.join(', ')} +%25 güçlendi!`
        );
      } else {
        sound.playFuse();
        pushLog(`⚒️ ${initial.name} Ustalık ${temp.masterworkLevel}/12 kademesine yükseltildi.`);
      }

      return {
        ...prev,
        gold,
        materials: {
          ...prev.materials,
          enchantPowder: powder,
          arcaneDust: dust,
          ancientFragment: frag,
        },
        equipment: equippedSlot ? { ...prev.equipment, [equippedSlot]: temp } : prev.equipment,
        inventory: equippedSlot
          ? prev.inventory
          : prev.inventory.map((i) => (i.id === itemId ? temp : i)),
      };
    });
  };

  const handleResetMasterwork = (itemId: string) => {
    if (player.gold < MASTERWORK_RESET_GOLD) return;
    const equippedSlot = ALL_EQUIP_SLOTS.find((s) => player.equipment[s]?.id === itemId);
    const target = equippedSlot
      ? player.equipment[equippedSlot]
      : player.inventory.find((i) => i.id === itemId);
    if (!target || (target.masterworkLevel ?? 0) <= 0) return;

    const resetItem: Item = {
      ...target,
      masterworkLevel: 0,
      masterworkCrits: {},
    };
    setPlayer((prev) => {
      const leg = ensureLegendaryState(prev);
      return {
        ...prev,
        gold: prev.gold - MASTERWORK_RESET_GOLD,
        legendary: { ...leg, mwFailstack: leg.mwFailstack + 1 },
        equipment: equippedSlot
          ? { ...prev.equipment, [equippedSlot]: resetItem }
          : prev.equipment,
        inventory: equippedSlot
          ? prev.inventory
          : prev.inventory.map((i) => (i.id === itemId ? resetItem : i)),
      };
    });
    sound.playFuse();
    pushLog(`🔄 ${target.name} Ustalık sıfırlandı (+1 Failstack birikti!).`);
  };

  const handleGuaranteedMwCrit = (itemId: string, affixId: string) => {
    const cur = playerRef.current;
    const leg = ensureLegendaryState(cur);
    if (leg.mwFailstack < MW_FAILSTACK_THRESHOLD) return;
    const equippedSlot = ALL_EQUIP_SLOTS.find((s) => cur.equipment[s]?.id === itemId);
    const target = equippedSlot
      ? cur.equipment[equippedSlot]
      : cur.inventory.find((i) => i.id === itemId);
    if (!target || !target.affixes.some((a) => a.id === affixId)) return;

    const nextCrits = { ...(target.masterworkCrits ?? {}), [affixId]: (target.masterworkCrits?.[affixId] ?? 0) + 1 };
    const updatedItem: Item = { ...target, masterworkCrits: nextCrits };
    setPlayer((prev) => {
      const pLeg = ensureLegendaryState(prev);
      if (pLeg.mwFailstack < MW_FAILSTACK_THRESHOLD) return prev;
      return {
        ...prev,
        legendary: { ...pLeg, mwFailstack: pLeg.mwFailstack - MW_FAILSTACK_THRESHOLD },
        equipment: equippedSlot ? { ...prev.equipment, [equippedSlot]: updatedItem } : prev.equipment,
        inventory: equippedSlot ? prev.inventory : prev.inventory.map((i) => (i.id === itemId ? updatedItem : i)),
      };
    });
    sound.playLevelUp();
    pushLog(`🎯 Failstack harcandı! ${target.name} seçili efsuna KESİN +1 MW Crit basıldı!`);
  };

  const handleImprintAspect = (itemId: string, aspectId: AspectId) => {
    const tier = player.unlockedAspects?.[aspectId] ?? 0;
    if (tier <= 0) return;
    if (player.gold < ASPECT_IMPRINT_GOLD || player.materials.enchantPowder < ASPECT_IMPRINT_POWDER) {
      return;
    }
    const equippedSlot = ALL_EQUIP_SLOTS.find((s) => player.equipment[s]?.id === itemId);
    const target = equippedSlot
      ? player.equipment[equippedSlot]
      : player.inventory.find((i) => i.id === itemId);
    if (!target) return;

    const updatedItem: Item = {
      ...target,
      imprintedAspect: aspectId,
    };
    setPlayer((prev) => ({
      ...prev,
      gold: prev.gold - ASPECT_IMPRINT_GOLD,
      materials: {
        ...prev.materials,
        enchantPowder: prev.materials.enchantPowder - ASPECT_IMPRINT_POWDER,
      },
      equipment: equippedSlot
        ? { ...prev.equipment, [equippedSlot]: updatedItem }
        : prev.equipment,
      inventory: equippedSlot
        ? prev.inventory
        : prev.inventory.map((i) => (i.id === itemId ? updatedItem : i)),
    }));
    sound.playLevelUp();
    pushLog(`📖 ${ASPECT_DEFS[aspectId].name} (K${tier}) → ${target.name} eşyasına mühürlendi!`);
  };

  const handleImportSave = (
    slotIndex: number,
    importedPlayer: PlayerProgress,
    importedCleared: boolean
  ) => {
    const updated = saveToSlot(slotIndex, importedPlayer, importedCleared);
    setSaveSlots(updated);
    loadSlotEntry(slotIndex);
    setSaveModalOpen(false);
    pushLog(`📥 Kayıt Slot ${slotIndex + 1}'e başarıyla içe aktarıldı ve yüklendi.`);
  };

  // V4 Offline Brain: auto-run loot filter when bag hits configured percentage
  useEffect(() => {
    const threshold = player.autoRules?.autoFilterBagPct ?? 0;
    if (screen !== 'PLAYING' || threshold <= 0 || !player.lootFilter?.enabled) return;
    const fillPct = (player.inventory.length / getPlayerMaxInventory(player)) * 100;
    if (fillPct >= threshold && Date.now() - lastAutoFilterRef.current > 15_000) {
      lastAutoFilterRef.current = Date.now();
      handleApplyFilterToBag();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, player.inventory.length, player.autoRules?.autoFilterBagPct, player.lootFilter?.enabled]);

  // V5 Oto-Beyin 3.0: periodic auto-fuse, auto-polish, balanced paragon, cor draconis, talisman & biologist
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const ar = player.autoRules;
    const hasAny =
      ar?.autoFuseStones ||
      ar?.autoPolishGear ||
      ar?.autoParagonBalanced ||
      ar?.autoCorProcess ||
      ar?.autoUpgradeTalisman ||
      ar?.autoDeliverBiologist ||
      player.autoEquipBest;
    if (!hasAny) return;
    const id = window.setInterval(() => {
      if (Date.now() - lastAutoV5TickRef.current < 14_000) return;
      lastAutoV5TickRef.current = Date.now();
      const snap = playerRef.current;
      const rules = snap.autoRules;
      if (snap.autoEquipBest) {
        const hasUpgrade = ALL_EQUIP_SLOTS.some((slot) =>
          snap.inventory.some(
            (cand) =>
              cand.slot === slot &&
              cand.itemLevel <= snap.level &&
              compareItems(cand, snap.equipment[slot]).netScoreDiff > 0
          )
        );
        if (hasUpgrade) handleEquipBestAll();
      }
      if (rules?.autoFuseStones) {
        handleFuseAllStones();
      }
      if (rules?.autoPolishGear) {
        const eq = snap.equipment;
        const slots: EquipSlot[] = ['weapon', 'armor', 'helmet', 'boots', 'ring1', 'ring2', 'necklace'];
        for (const s of slots) {
          const it = eq[s];
          if (it && (it.qualityPct ?? 100) < 120) {
            handlePolishItem(it.id, false);
            break;
          }
        }
      }
      if (rules?.autoParagonBalanced && (snap.omega?.paragonPoints ?? 0) >= 10) {
        handleOmegaBalancedInfiniteParagon();
      }
      if (rules?.autoCorProcess && (snap.corDraconis ?? 0) > 0) {
        handleOpenCorDraconis(Math.min(500, snap.corDraconis ?? 0), true, true);
      }
      if (rules?.autoUpgradeTalisman) {
        for (const tId of TALISMAN_ORDER) {
          const curLv = snap.talismans?.[tId] ?? 0;
          if (curLv >= TALISMAN_MAX_LEVEL) continue;
          const pCnt = snap.talismanPrestige?.[tId] ?? 0;
          const { cost, actualSteps } = getBulkRelicUpgradeCost(
            TALISMAN_DEFS[tId],
            curLv,
            1,
            TALISMAN_MAX_LEVEL,
            pCnt
          );
          if (actualSteps > 0 && snap.gold >= cost) {
            handleUpgradeTalisman(tId, 1);
            break;
          }
        }
      }
      if (rules?.autoDeliverBiologist) {
        handleDeliverBiologist(true);
      }
    }, 15_000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    screen,
    player.autoRules?.autoFuseStones,
    player.autoRules?.autoPolishGear,
    player.autoRules?.autoParagonBalanced,
    player.autoRules?.autoCorProcess,
    player.autoRules?.autoUpgradeTalisman,
    player.autoRules?.autoDeliverBiologist,
    player.autoEquipBest,
  ]);

  // Yeniden Uyanış & Boss Katili: Pasif Dünya Akışı (her 10 saniyede bir dakikalık üretimin 1/6'sını aktarır)
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    if ((player.reawakening?.level ?? 0) < 1 && (player.bossSlayerLevel ?? 0) < 1) return;
    const id = window.setInterval(() => {
      setPlayer((prev) => {
        if ((prev.reawakening?.level ?? 0) < 1 && (prev.bossSlayerLevel ?? 0) < 1) return prev;
        const perMin = getReawakeningPassivePerMin(prev.reawakening, prev.bossSlayerLevel ?? 0);
        const bsPassiveMult = computeBossSlayerTreeBonuses(prev).passiveBonusMult;
        const tick = (v: number) => (v <= 0 ? 0 : Math.max(1, Math.round((v * bsPassiveMult) / 6)));
        const asc = ensureAscensionState(prev);
        return {
          ...prev,
          gold: prev.gold + tick(perMin.gold),
          materials: {
            ...prev.materials,
            ironOre: (prev.materials.ironOre ?? 0) + tick(perMin.ironOre),
            shadowLeather: (prev.materials.shadowLeather ?? 0) + tick(perMin.shadowLeather),
            arcaneDust: (prev.materials.arcaneDust ?? 0) + tick(perMin.arcaneDust),
            enchantPowder: (prev.materials.enchantPowder ?? 0) + tick(perMin.enchantPowder),
            ancientFragment: (prev.materials.ancientFragment ?? 0) + tick(perMin.ancientFragment),
          },
          corDraconis: (prev.corDraconis ?? 0) + tick(perMin.corDraconis),
          biologistExtracts: (prev.biologistExtracts ?? 0) + tick(perMin.bioExtract),
          monsterStones: (prev.monsterStones ?? 0) + tick(perMin.monsterStones),
          astralEssence: (prev.astralEssence ?? 0) + tick(perMin.astralEssence),
          ascension: {
            ...asc,
            soulEssence: (asc.soulEssence ?? 0) + tick(perMin.soulEssence),
          },
        };
      });
    }, 10_000);
    return () => window.clearInterval(id);
  }, [screen, player.reawakening?.level, player.bossSlayerLevel]);

  if (screen === 'TITLE_MENU') {
    return (
      <TitleScreen
        slots={getSlotPreviews(saveSlots)}
        onStartNew={handleStartNew}
        onLoadSlot={loadSlotEntry}
        onDeleteSlot={handleDeleteSlot}
      />
    );
  }

  const claimableAchievements = getClaimableAchievementCount(player, stats);

  const tabs: Array<{ id: WorkspaceTab; label: string; hint?: string }> = [
    {
      id: 'character',
      label: 'Karakter',
      hint:
        player.statPoints > 0
          ? `+${player.statPoints}`
          : claimableAchievements > 0
          ? `${claimableAchievements} Görev`
          : undefined,
    },
    {
      id: 'skills',
      label: 'Yetenek',
      hint: canSpendAnySkillPoint(player) ? `+${player.skillPoints}` : undefined,
    },
    {
      id: 'party',
      label: 'Grup',
      hint: (player.party?.length ?? 0) > 0 ? `${1 + (player.party?.length ?? 0)}/10` : undefined,
    },
    {
      id: 'inventory',
      label: 'Envanter',
      hint: player.chests.length > 0 ? `${player.chests.length} Sandık` : undefined,
    },
    { id: 'blacksmith', label: 'Demirci' },
    { id: 'stones', label: 'Taş Ocağı' },
    { id: 'prestige', label: 'Prestij' },
  ];

  const handleMobileNav = (sec: 'arena' | 'character' | 'inventory' | 'workshop' | 'prestige') => {
    setMobileSection(sec);
    if (
      sec === 'character' &&
      activeTab !== 'character' &&
      activeTab !== 'skills' &&
      activeTab !== 'party'
    ) {
      setActiveTab('character');
    } else if (sec === 'inventory') {
      setActiveTab('inventory');
    } else if (sec === 'workshop' && activeTab !== 'blacksmith' && activeTab !== 'stones') {
      setActiveTab('blacksmith');
    } else if (sec === 'prestige') {
      setActiveTab('prestige');
    }
  };

  const handleGuideNavigate = (target: GuideTarget) => {
    setAnalysisModalOpen(false);
    if (target.kind === 'special_modal') {
      setSpecialModalOpen(true);
      return;
    }
    if (target.kind === 'omega_modal') {
      setOmegaModalTab(target.tab ?? 'paragon');
      setOmegaModalOpen(true);
      return;
    }
    if (target.kind === 'ascension_modal') {
      setAscensionTab(target.tab ?? 'bestiary');
      setAscensionOpen(true);
      return;
    }
    if (target.kind === 'none') {
      setMobileSection('arena');
      return;
    }
    setActiveTab(target.tab);
    if (target.tab === 'character' || target.tab === 'skills' || target.tab === 'party') {
      setMobileSection('character');
    } else if (target.tab === 'inventory') {
      setMobileSection('inventory');
    } else if (target.tab === 'blacksmith' || target.tab === 'stones') {
      setMobileSection('workshop');
    } else if (target.tab === 'prestige') {
      setMobileSection('prestige');
    }
    setNavRequest({
      nonce: Date.now(),
      tab: target.tab,
      subTab: target.subTab,
      nestedTab: target.nestedTab,
    });
  };

  const handleQuickAction = (action: DiagnosticQuickAction) => {
    const cur = playerRef.current;
    switch (action) {
      case 'open_all_cor_draconis': {
        const cor = cur.corDraconis ?? 0;
        if (cor > 0) handleOpenCorDraconis(cor, true, true);
        return;
      }
      case 'fuse_dragon_stones': {
        handleFuseAllDragonStones();
        return;
      }
      case 'equip_best_dragon_stones': {
        const bag = [...(cur.dragonStones ?? [])];
        const eqMap = { ...(cur.equippedDragonStones ?? {}) };
        let swapped = 0;
        for (const el of DRAGON_ELEMENTS) {
          const curTier = eqMap[el]?.tier ?? -1;
          let bestIdx = -1;
          let bestTier = curTier;
          for (let i = 0; i < bag.length; i++) {
            if (bag[i].element === el && bag[i].tier > bestTier) {
              bestTier = bag[i].tier;
              bestIdx = i;
            }
          }
          if (bestIdx !== -1) {
            const picked = bag.splice(bestIdx, 1)[0];
            if (eqMap[el]) bag.push(eqMap[el]!);
            eqMap[el] = picked;
            swapped += 1;
          }
        }
        if (swapped === 0) return;
        setPlayer((prev) => ({
          ...prev,
          dragonStones: bag,
          equippedDragonStones: eqMap,
        }));
        sound.playUpgradeSuccess();
        pushLog(`🐉 ${swapped} yuvaya daha yüksek kademeli Ejderha Taşı otomatik takıldı!`);
        return;
      }
      case 'merge_unique_accessories': {
        handleMergeAllUniqueAccessories();
        return;
      }
      case 'auto_equip_best_uniques': {
        const all = cur.uniqueAccessories ?? [];
        const validIds = new Set(all.map((u) => u.id));
        const eqIds = (cur.equippedUniqueIds ?? []).filter((id) => validIds.has(id));
        const eqSet = new Set(eqIds);
        const candidates = all
          .filter((u) => !eqSet.has(u.id))
          .sort((a, b) => b.tier - a.tier);
        let added = 0;
        while (eqIds.length < MAX_UNIQUE_EQUIPPED && candidates.length > 0) {
          eqIds.push(candidates.shift()!.id);
          added += 1;
        }
        if (added === 0 && eqIds.length === (cur.equippedUniqueIds ?? []).length) return;
        setPlayer((prev) => ({ ...prev, equippedUniqueIds: eqIds }));
        sound.playUpgradeSuccess();
        pushLog(`💍 ${added} adet en yüksek kademeli Unique Takı boş yuvalara takıldı!`);
        return;
      }
      case 'auto_fill_empty_sockets': {
        const scoreStone = (s: Stone) =>
          s.tier * 100 +
          (s.blessLevel ?? 0) * 12 +
          (s.runeLevel ?? 1) * 10 +
          (s.secondaryStat ? 8 : 0) +
          (s.specialAbility ? 25 : 0);
        const pool = [...cur.stones].sort((a, b) => scoreStone(b) - scoreStone(a));
        if (pool.length === 0) return;
        const nextEq = { ...cur.equipment };
        let filled = 0;
        for (const slot of ALL_EQUIP_SLOTS) {
          const it = nextEq[slot];
          if (!it) continue;
          const nextSockets = [...it.sockets];
          let changed = false;
          for (let i = 0; i < it.maxSockets && pool.length > 0; i++) {
            if (!nextSockets[i]) {
              nextSockets[i] = pool.shift()!;
              changed = true;
              filled += 1;
            }
          }
          if (changed) {
            nextEq[slot] = { ...it, sockets: nextSockets };
          }
        }
        if (filled === 0) return;
        setPlayer((prev) => ({ ...prev, equipment: nextEq, stones: pool }));
        sound.playLoot();
        pushLog(`💎 ${filled} boş taş yuvası en güçlü taşlarla dolduruldu!`);
        return;
      }
      case 'complete_equipped_upgrades': {
        handleCompleteEquippedUpgrades();
        return;
      }
      case 'burn_monster_stones': {
        const ms = cur.monsterStones ?? 0;
        if (ms > 0) handleBurnMonsterStones(ms);
        return;
      }
      case 'compact_stones_bag': {
        handleFuseAllStones();
        return;
      }
      case 'clean_vault_low_tier': {
        handleCleanVaultLowTier();
        return;
      }
      case 'optimize_save': {
        handleOptimizeSave();
        return;
      }
      case 'open_all_chests': {
        handleOpenAllChests();
        return;
      }
      case 'enable_bulk_auto': {
        if (!(cur.bulkAutoEnabled ?? true)) {
          handleToggleBulkAuto();
        }
        return;
      }
      case 'claim_ready_conquest': {
        let nextState: PlayerProgress = cur;
        let claimedCount = 0;
        let totalGold = 0;
        let totalEssence = 0;
        for (const zone of ZONE_CONQUEST_DEFS) {
          const res = claimZoneConquest(nextState, zone.index);
          if (res) {
            nextState = res;
            claimedCount += 1;
            totalGold += zone.rewardGold;
            totalEssence += zone.rewardEssence;
          }
        }
        if (claimedCount === 0) return;
        setPlayer(() => nextState);
        sound.playLevelUp();
        pushLog(
          `🚩 ${claimedCount} Bölge Bayrağı toplandı! +${formatBigNum(totalGold)} Altın, +${totalEssence} Ruh Özü!`
        );
        return;
      }
      case 'trigger_ego_burst': {
        const res = triggerEgoBurst(cur);
        if (!res) return;
        setPlayer(() => res.next);
        pushLog(`⚔️ Silah Ruhu: “${res.quote}”`);
        spawnCombatText(res.quote, 26, 36, res.color, true, 'lg');
        spawnVfx('lightning', res.color);
        return;
      }
      case 'convert_bio_extracts': {
        const bioExtracts = cur.biologistExtracts ?? 0;
        if (bioExtracts > 0) {
          handleConvertBiologistExtract('rune_shards', bioExtracts);
        }
        return;
      }
      case 'auto_imprint_boss_aspect': {
        const tier = cur.unlockedAspects?.boss_executioner ?? 0;
        if (tier <= 0) return;
        if (cur.gold < ASPECT_IMPRINT_GOLD || cur.materials.enchantPowder < ASPECT_IMPRINT_POWDER) {
          pushLog(
            `⚠️ Boss Celladı için ${ASPECT_IMPRINT_GOLD.toLocaleString('tr-TR')} Altın ve ${ASPECT_IMPRINT_POWDER} Efsun Tozu gerekli.`
          );
          return;
        }
        const preferredOrder: EquipSlot[] = ['weapon', 'ring1', 'ring2', 'necklace', 'helmet', 'boots', 'armor'];
        const equippedSlots = preferredOrder.filter((s) => Boolean(cur.equipment[s]));
        const emptySlot = equippedSlots.find((s) => !cur.equipment[s]?.imprintedAspect);
        const targetSlot =
          emptySlot ??
          equippedSlots.find(
            (s) =>
              cur.equipment[s]?.imprintedAspect !== 'immortal_aegis' &&
              cur.equipment[s]?.imprintedAspect !== 'boss_executioner'
          );
        if (!targetSlot) return;
        const targetItem = cur.equipment[targetSlot]!;
        const updatedItem: Item = { ...targetItem, imprintedAspect: 'boss_executioner' };
        setPlayer((prev) => ({
          ...prev,
          gold: prev.gold - ASPECT_IMPRINT_GOLD,
          materials: {
            ...prev.materials,
            enchantPowder: prev.materials.enchantPowder - ASPECT_IMPRINT_POWDER,
          },
          equipment: { ...prev.equipment, [targetSlot]: updatedItem },
        }));
        sound.playLevelUp();
        pushLog(`📖 Boss Celladı (K${tier}) → ${targetItem.name} (${SLOT_LABELS[targetSlot]}) eşyasına mühürlendi!`);
        return;
      }
      case 'auto_replace_wasted_vampire': {
        const st = statsRef.current;
        const isAdHero = st.attackPower > st.skillPower * 1.4;
        const priority: AspectId[] = isAdHero
          ? ['boss_executioner', 'dragon_heart', 'fury_surge', 'storm_call', 'shadow_step', 'immortal_aegis', 'rune_echo', 'frost_breaker', 'golden_shower']
          : ['boss_executioner', 'rune_echo', 'dragon_heart', 'storm_call', 'frost_breaker', 'fury_surge', 'shadow_step', 'immortal_aegis', 'golden_shower'];
        const used = new Set(
          ALL_EQUIP_SLOTS.map((s) => cur.equipment[s]?.imprintedAspect).filter((a): a is AspectId => Boolean(a))
        );
        const vampSlots = ALL_EQUIP_SLOTS.filter((s) => cur.equipment[s]?.imprintedAspect === 'vampire_night');
        if (vampSlots.length === 0) return;

        let gold = cur.gold;
        let powder = cur.materials.enchantPowder;
        const nextEq = { ...cur.equipment };
        let replaced = 0;

        for (const slot of vampSlots) {
          if (gold < ASPECT_IMPRINT_GOLD || powder < ASPECT_IMPRINT_POWDER) break;
          const it = nextEq[slot];
          if (!it) continue;
          const pick =
            priority.find((id) => (cur.unlockedAspects?.[id] ?? 0) > 0 && !used.has(id)) ??
            priority.find((id) => (cur.unlockedAspects?.[id] ?? 0) > 0);
          if (!pick) break;
          gold -= ASPECT_IMPRINT_GOLD;
          powder -= ASPECT_IMPRINT_POWDER;
          nextEq[slot] = { ...it, imprintedAspect: pick };
          used.add(pick);
          replaced += 1;
        }
        if (replaced === 0) {
          pushLog('⚠️ Değiştirme için uygun Aspect veya kaynak bulunamadı.');
          return;
        }
        setPlayer((prev) => ({
          ...prev,
          gold,
          materials: { ...prev.materials, enchantPowder: powder },
          equipment: nextEq,
        }));
        sound.playLevelUp();
        pushLog(`📖 ${replaced} yuvadaki boşa giden Vampir Gecesi daha güçlü Aspect ile değiştirildi!`);
        return;
      }
      case 'auto_imprint_missing_aspects': {
        const st = statsRef.current;
        const isAdHero = st.attackPower > st.skillPower * 1.4;
        const lifestealCapped = st.lifestealPct >= 35;
        const offPriority: AspectId[] = isAdHero
          ? ['boss_executioner', 'dragon_heart', 'fury_surge', 'storm_call', 'shadow_step', 'rune_echo', 'frost_breaker', 'golden_shower', 'immortal_aegis', 'vampire_night']
          : ['boss_executioner', 'rune_echo', 'dragon_heart', 'storm_call', 'frost_breaker', 'fury_surge', 'shadow_step', 'golden_shower', 'immortal_aegis', 'vampire_night'];
        const defPriority: AspectId[] = ['immortal_aegis', 'dragon_heart', 'shadow_step', 'boss_executioner', 'fury_surge', 'storm_call', 'rune_echo', 'frost_breaker', 'golden_shower', 'vampire_night'];
        const unlockedPool = offPriority.filter(
          (id) => (cur.unlockedAspects?.[id] ?? 0) > 0 && !(lifestealCapped && id === 'vampire_night')
        );
        if (unlockedPool.length === 0) return;

        const used = new Set(
          ALL_EQUIP_SLOTS.map((s) => cur.equipment[s]?.imprintedAspect).filter((a): a is AspectId => Boolean(a))
        );
        let gold = cur.gold;
        let powder = cur.materials.enchantPowder;
        const nextEq = { ...cur.equipment };
        let count = 0;

        for (const slot of ALL_EQUIP_SLOTS) {
          const it = nextEq[slot];
          if (!it || it.imprintedAspect) continue;
          if (gold < ASPECT_IMPRINT_GOLD || powder < ASPECT_IMPRINT_POWDER) break;
          const pref = slot === 'armor' || slot === 'boots' ? defPriority : offPriority;
          const pick =
            pref.find((id) => unlockedPool.includes(id) && !used.has(id)) ??
            pref.find((id) => unlockedPool.includes(id));
          if (!pick) break;
          gold -= ASPECT_IMPRINT_GOLD;
          powder -= ASPECT_IMPRINT_POWDER;
          nextEq[slot] = { ...it, imprintedAspect: pick };
          used.add(pick);
          count += 1;
        }
        if (count === 0) {
          pushLog('⚠️ Eksik Aspect basmak için yeterli Altın/Efsun Tozu yok.');
          return;
        }
        setPlayer((prev) => ({
          ...prev,
          gold,
          materials: { ...prev.materials, enchantPowder: powder },
          equipment: nextEq,
        }));
        sound.playLevelUp();
        pushLog(`📖 ${count} eksik ekipman yuvasına sınıfına uygun Aspect otomatik mühürlendi!`);
        return;
      }
      case 'auto_absorb_best_sash_weapon': {
        const curSash = cur.sash ?? createDefaultSash();
        const scoreWeapon = (it: Item) =>
          (it.itemTier ?? 0) * 100000 + it.upgradeLevel * 2000 + it.itemLevel * 10 + (it.qualityPct ?? 100);
        const curScore = curSash.absorbedItem ? scoreWeapon(curSash.absorbedItem) : -1;

        let bestItem: Item | null = null;
        let bestSource: 'inventory' | 'vault' | null = null;
        let bestScore = curScore;

        for (const it of cur.inventory) {
          if (it.slot !== 'weapon' || it.locked) continue;
          const sc = scoreWeapon(it);
          if (sc > bestScore) {
            bestScore = sc;
            bestItem = it;
            bestSource = 'inventory';
          }
        }
        for (const it of cur.vault ?? []) {
          if (it.slot !== 'weapon' || it.locked) continue;
          const sc = scoreWeapon(it);
          if (sc > bestScore) {
            bestScore = sc;
            bestItem = it;
            bestSource = 'vault';
          }
        }
        if (!bestItem || !bestSource) {
          pushLog('Omuz Kuşağı için daha güçlü yedek bir silah bulunamadı.');
          return;
        }
        const rescued = rescueItemStones(bestItem);
        const cleanedItem: Item = { ...bestItem, sockets: bestItem.sockets.map(() => null) };
        const pickedId = bestItem.id;
        setPlayer((prev) => ({
          ...prev,
          inventory:
            bestSource === 'inventory'
              ? prev.inventory.filter((x) => x.id !== pickedId)
              : prev.inventory,
          vault:
            bestSource === 'vault'
              ? (prev.vault ?? []).filter((x) => x.id !== pickedId)
              : prev.vault,
          stones: rescued.length > 0 ? [...rescued, ...prev.stones] : prev.stones,
          sash: {
            ...(prev.sash ?? createDefaultSash()),
            absorbedItem: cleanedItem,
          },
        }));
        sound.playLevelUp();
        pushLog(
          rescued.length > 0
            ? `🧣 ${bestItem.name} (${bestSource === 'vault' ? 'Kasa' : 'Çanta'}) kuşağa emildi (${rescued.length} taş kurtarıldı)!`
            : `🧣 ${bestItem.name} (${bestSource === 'vault' ? 'Kasa' : 'Çanta'}) Omuz Kuşağına emildi!`
        );
        return;
      }
    }
  };

  const handleChangeAutoVaultMinTier = (minTier: number) => {
    setPlayer((prev) => ({ ...prev, autoVaultMinTier: minTier }));
    const label =
      minTier === -1
        ? 'Takılı Kademe ve üzeri'
        : minTier > 0
        ? `K${minTier} ve üzeri`
        : 'Tümü';
    pushLog(`🟣 Oto Kasa eşiği güncellendi: ${label}.`);
  };

  const handleCompleteEquippedUpgrades = () => {
    const prev = playerRef.current;
    let gold = prev.gold;
    let powder = prev.materials.enchantPowder;
    let dust = prev.materials.arcaneDust;
    let frag = prev.materials.ancientFragment;
    const nextEq = { ...prev.equipment };
    let plusSteps = 0;
    let mwSteps = 0;
    let filledSockets = 0;

    const scoreStone = (s: Stone) =>
      s.tier * 100 +
      (s.blessLevel ?? 0) * 12 +
      (s.runeLevel ?? 1) * 10 +
      (s.secondaryStat ? 8 : 0) +
      (s.specialAbility ? 25 : 0);
    const pool = [...prev.stones].sort((a, b) => scoreStone(b) - scoreStone(a));

    for (const slot of ALL_EQUIP_SLOTS) {
      const startItem = nextEq[slot];
      if (!startItem) continue;
      let it: Item = startItem;

      // 1. Push upgrade level toward +15
      while (it.upgradeLevel < MAX_ITEM_UPGRADE) {
        const cost = getItemUpgradeCost(it, prev.difficulty, prev.customDifficulty);
        if (gold < cost.gold || powder < cost.powder) break;
        gold -= cost.gold;
        powder -= cost.powder;
        it = { ...it, upgradeLevel: it.upgradeLevel + 1 };
        plusSteps += 1;
      }

      // 2. Push masterwork toward 12/12
      while ((it.masterworkLevel ?? 0) < MAX_MASTERWORK_LEVEL) {
        const curMw: number = it.masterworkLevel ?? 0;
        const cost = getMasterworkCost(curMw);
        if (
          gold < cost.gold ||
          powder < cost.enchantPowder ||
          dust < cost.arcaneDust ||
          frag < cost.ancientFragment
        ) {
          break;
        }
        gold -= cost.gold;
        powder -= cost.enchantPowder;
        dust -= cost.arcaneDust;
        frag -= cost.ancientFragment;
        const nextMw: number = curMw + 1;
        const nextCrits: Record<string, number> = { ...(it.masterworkCrits ?? {}) };
        if ((nextMw === 4 || nextMw === 8 || nextMw === 12) && it.affixes.length > 0) {
          const idx = Math.floor(Math.random() * it.affixes.length);
          const af = it.affixes[idx];
          nextCrits[af.id] = (nextCrits[af.id] ?? 0) + 1;
        }
        it = { ...it, masterworkLevel: nextMw, masterworkCrits: nextCrits };
        mwSteps += 1;
      }

      // 3. Fill empty sockets with strongest stones
      if (pool.length > 0) {
        const nextSockets = [...it.sockets];
        let sockChanged = false;
        for (let i = 0; i < it.maxSockets && pool.length > 0; i++) {
          if (!nextSockets[i]) {
            nextSockets[i] = pool.shift()!;
            filledSockets += 1;
            sockChanged = true;
          }
        }
        if (sockChanged) it = { ...it, sockets: nextSockets };
      }

      nextEq[slot] = it;
    }

    if (plusSteps === 0 && mwSteps === 0 && filledSockets === 0) {
      pushLog('Takılı ekipmanlarda tamamlanabilecek uygun eksik/kaynak bulunamadı.');
      return;
    }

    setPlayer((cur) => ({
      ...cur,
      gold,
      equipment: nextEq,
      stones: pool,
      materials: {
        ...cur.materials,
        enchantPowder: powder,
        arcaneDust: dust,
        ancientFragment: frag,
      },
      bountyQuests: plusSteps > 0 ? advanceBounties(cur.bountyQuests, 'upgrade', plusSteps) : cur.bountyQuests,
    }));
    sound.playLevelUp();
    const parts: string[] = [];
    if (plusSteps > 0) parts.push(`+${plusSteps} seviye basıldı`);
    if (mwSteps > 0) parts.push(`+${mwSteps} Ustalık`);
    if (filledSockets > 0) parts.push(`${filledSockets} boş taş dolduruldu`);
    pushLog(`⚡ Eksikleri Tamamla: ${parts.join(' · ')}!`);
  };

  const handleCleanVaultLowTier = () => {
    const prev = playerRef.current;
    const vault = prev.vault ?? [];
    if (vault.length === 0) return;

    const keep: Item[] = [];
    let salvaged = 0;
    let iron = 0;
    let dust = 0;
    let leather = 0;
    let powder = 0;
    let frag = 0;

    for (const it of vault) {
      const eqTier = prev.equipment[it.slot]?.itemTier ?? 0;
      const uninvested =
        (it.evolutionTier ?? 0) === 0 &&
        (it.masterworkLevel ?? 0) === 0 &&
        !it.imprintedAspect &&
        !it.sockets.some(Boolean);
      if (uninvested && (it.itemTier ?? 0) < eqTier) {
        const y = getSalvageYield(it);
        iron += y.ironOre;
        dust += y.arcaneDust;
        leather += y.shadowLeather;
        powder += y.enchantPowder;
        frag += y.ancientFragment;
        salvaged += 1;
      } else {
        keep.push(it);
      }
    }

    if (salvaged === 0) return;
    setPlayer((cur) => ({
      ...cur,
      vault: keep,
      materials: {
        ...cur.materials,
        ironOre: cur.materials.ironOre + iron,
        arcaneDust: cur.materials.arcaneDust + dust,
        shadowLeather: cur.materials.shadowLeather + leather,
        enchantPowder: cur.materials.enchantPowder + powder,
        ancientFragment: cur.materials.ancientFragment + frag,
      },
    }));
    sound.playFuse();
    pushLog(
      `🧹 Kasadan ${salvaged} düşük kademeli/gelişimsiz eşya parçalandı (+${formatBigNum(powder)} Toz, +${formatBigNum(frag)} Kadim Parça)!`
    );
  };

  const handleBurnMonsterStones = (count: number) => {
    const prev = playerRef.current;
    const avail = prev.monsterStones ?? 0;
    const toBurn = Math.max(0, Math.min(Math.floor(count), avail));
    if (toBurn <= 0) return;

    const dtMults = getDungeonTierMults(prev.dungeonTier);
    const diffMeta = resolveDifficultyMeta(prev.difficulty, prev.customDifficulty);
    const pTier = getPrestigeDifficultyTier(prev.prestige, prev.charPrestige ?? 0);
    const floorRef = Math.max(20, prev.highestFloor);
    const goldGain = Math.round(
      toBurn *
        floorRef *
        180 *
        Math.pow(1.6, prev.prestige) *
        diffMeta.goldMult *
        pTier.rewardMult *
        dtMults.goldMult
    );
    const corGain = toBurn * 2;
    const powderGain = Math.max(1, Math.round(toBurn * 6 * diffMeta.matMult * dtMults.matMult));
    const fragGain = Math.max(1, Math.round(toBurn * 2 * diffMeta.matMult * dtMults.matMult));
    const chestGain = Math.min(25, Math.max(1, Math.floor(toBurn / 3)));

    const newChests: Chest[] = [];
    for (let i = 0; i < chestGain; i++) {
      newChests.push(generateChest(floorRef));
    }

    // Cap newly rolled Old Unique accessories at 18 per burn so save stays clean
    const uniqueRolls = Math.min(18, toBurn);
    const newUniques: UniqueAccessoryItem[] = [];
    for (let i = 0; i < uniqueRolls; i++) {
      newUniques.push(rollOldUniqueAccessory());
    }

    setPlayer((cur) => ({
      ...cur,
      monsterStones: Math.max(0, (cur.monsterStones ?? 0) - toBurn),
      gold: cur.gold + goldGain,
      corDraconis: (cur.corDraconis ?? 0) + corGain,
      chests: [...cur.chests, ...newChests],
      uniqueAccessories: [...(cur.uniqueAccessories ?? []), ...newUniques],
      materials: {
        ...cur.materials,
        enchantPowder: cur.materials.enchantPowder + powderGain,
        ancientFragment: cur.materials.ancientFragment + fragGain,
      },
    }));
    sound.playLevelUp();
    pushLog(
      `💎 ${toBurn} Monster Stone hızlı kullanıldı! +${formatBigNum(goldGain)} Altın, +${corGain} Cor, +${newUniques.length} Unique Takı, +${newChests.length} Sandık, +${formatBigNum(powderGain)} Toz!`
    );
  };

  const handleOptimizeSave = () => {
    const prev = playerRef.current;
    const beforeKb = computeSaveSizeKb(prev);

    // 1. Compact Dragon Stones safely
    const dsRes = batchProcessDragonStones({
      openCorCount: 0,
      fuseAll: true,
      autoEquip: false,
      existingBag: prev.dragonStones ?? [],
      equipped: prev.equippedDragonStones ?? {},
    });

    // 2. Clean stale Unique Accessory equipped IDs
    const validUids = new Set((prev.uniqueAccessories ?? []).map((u) => u.id));
    const cleanEqUids = (prev.equippedUniqueIds ?? []).filter((id) => validUids.has(id));

    // 3. Fuse normal stones in safe groups so bag drops cleanly
    const byGroup = new Map<string, Stone[]>();
    for (const s of prev.stones) {
      const k = `${s.kind}:${s.tier}:${s.blessLevel ?? 0}:${s.runeLevel ?? 1}`;
      const arr = byGroup.get(k) ?? [];
      arr.push(s);
      byGroup.set(k, arr);
    }
    const nextStones: Stone[] = [];
    let fusedStones = 0;
    for (const arr of byGroup.values()) {
      let pool = arr;
      // Only auto-merge matching tiers < 6 safely
      while (pool.length >= 2 && pool[0].tier < 6) {
        const a = pool.pop()!;
        pool.pop();
        fusedStones += 1;
        const upgraded: Stone = {
          ...a,
          tier: a.tier + 1,
          statValue: a.statValue ? Math.round(a.statValue * 1.45) : undefined,
          secondaryValue: a.secondaryValue ? Math.round(a.secondaryValue * 1.4) : undefined,
        };
        nextStones.push(upgraded);
      }
      nextStones.push(...pool);
    }

    const nextPlayer: PlayerProgress = {
      ...prev,
      dragonStones: dsRes.bag,
      equippedUniqueIds: cleanEqUids,
      stones: nextStones,
    };
    const afterKb = computeSaveSizeKb(nextPlayer);

    setPlayer(() => nextPlayer);
    sound.playFuse();
    pushLog(
      `🧹 Kayıt optimize edildi: ~${beforeKb} KB → ~${afterKb} KB (${fusedStones} taş birleşti, ${dsRes.totalAttempts} Ejderha arındırması${dsRes.overflowTrimmed > 0 ? `, ${dsRes.overflowTrimmed} fazla Mitsi temizlendi` : ''})!`
    );
  };

  const handleEndgameConvert = (kind: EndgameConvertKind, times: number) => {
    const prev = playerRef.current;
    const req = Math.max(1, Math.floor(times));

    if (kind === 'powder_to_astral') {
      const maxT = Math.floor((prev.materials.enchantPowder ?? 0) / 100_000);
      const take = Math.min(req, maxT);
      if (take <= 0) return;
      const gain = take * 50;
      setPlayer((cur) => ({
        ...cur,
        astralEssence: (cur.astralEssence ?? 0) + gain,
        materials: { ...cur.materials, enchantPowder: cur.materials.enchantPowder - take * 100_000 },
      }));
      sound.playMarketChime();
      pushLog(`✨ ${formatBigNum(take * 100_000)} Efsun Tozu → +${gain.toLocaleString('tr-TR')} Kader Özü!`);
      return;
    }

    if (kind === 'fragment_to_soul') {
      const maxT = Math.floor((prev.materials.ancientFragment ?? 0) / 50_000);
      const take = Math.min(req, maxT);
      if (take <= 0) return;
      const gain = take * 100;
      setPlayer((cur) => {
        const asc = ensureAscensionState(cur);
        return {
          ...cur,
          ascension: { ...asc, soulEssence: asc.soulEssence + gain },
          materials: { ...cur.materials, ancientFragment: cur.materials.ancientFragment - take * 50_000 },
        };
      });
      sound.playMarketChime();
      pushLog(`💠 ${formatBigNum(take * 50_000)} Kadim Parça → +${gain.toLocaleString('tr-TR')} Ruh Özü!`);
      return;
    }

    if (kind === 'ore_dust_to_rune') {
      const maxT = Math.min(
        Math.floor((prev.materials.ironOre ?? 0) / 100_000),
        Math.floor((prev.materials.arcaneDust ?? 0) / 100_000)
      );
      const take = Math.min(req, maxT);
      if (take <= 0) return;
      const gain = take * 50;
      setPlayer((cur) => ({
        ...cur,
        runeShards: (cur.runeShards ?? 0) + gain,
        materials: {
          ...cur.materials,
          ironOre: cur.materials.ironOre - take * 100_000,
          arcaneDust: cur.materials.arcaneDust - take * 100_000,
        },
      }));
      sound.playMarketChime();
      pushLog(`🪨 ${formatBigNum(take * 100_000)} Demir & Büyü Özü → +${gain.toLocaleString('tr-TR')} Rün Özü!`);
      return;
    }

    if (kind === 'astral_to_tier_mythic') {
      const maxT = Math.min(10, Math.floor((prev.astralEssence ?? 0) / 500));
      const take = Math.min(req, maxT);
      if (take <= 0) return;
      const created: Item[] = [];
      for (let i = 0; i < take; i++) {
        created.push(
          generateItem(prev.heroClass, Math.max(90, prev.highestFloor), {
            forcedRarity: 'mythic',
            prestige: prev.prestige,
            playerLevel: prev.level,
            dungeonTier: prev.dungeonTier ?? 0,
            isBoss: true,
            bonusItemTier: 1,
          })
        );
      }
      setPlayer((cur) => ({
        ...cur,
        astralEssence: Math.max(0, (cur.astralEssence ?? 0) - take * 500),
        vault: [...created.map((it) => ({ ...it, locked: true })), ...(cur.vault ?? [])],
      }));
      triggerLootFlash('mythic');
      pushLog(
        `🌟 ${take * 500} Kader Özü → ${take} adet garantili K+1 Mitik eşya Kasaya gönderildi!`
      );
    }
  };

  const hpPctMini = Math.max(0, Math.min(100, Math.round((heroHp / Math.max(1, stats.maxHp)) * 100)));

  const heroMeta = HERO_CLASSES[player.heroClass];
  const openCenter = (cat: CenterCategory) => {
    setSystemMenuOpen(false);
    setWorldCenterCategory(cat);
    setWorldCenterOpen(true);
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#080b12] text-stone-100 flex flex-col">
      {/* Dark Fantasy 3-Zone Top Bar */}
      <header className="w-full max-w-full df-header-bar px-2 sm:px-5 py-1.5 sm:py-2.5 h-12 sm:h-auto flex items-center justify-between gap-1.5 sm:gap-4 min-w-0">
        {/* Zone 1: Hero Mini-Portrait + Single-line Brand */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => handleMobileNav('character')}
            className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-lg overflow-hidden border border-amber-400/55 shrink-0 cursor-pointer bg-[#0a0e17]"
            title={`${heroMeta.name} · Sv.${player.level} · Karakter Ekranı`}
          >
            <img
              src={heroMeta.portrait}
              alt={heroMeta.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </button>
          <div className="min-w-0 leading-tight">
            <div className="font-display text-xs sm:text-base font-bold tracking-tight text-amber-300 whitespace-nowrap truncate">
              Zindan Yükselişi
            </div>
            <div className="text-[10px] text-stone-400 font-mono-tabular whitespace-nowrap truncate hidden sm:block">
              {heroMeta.name} · Sv.{player.level} · Kat {player.currentFloor}
            </div>
          </div>
        </div>

        {/* Zone 2: 5 Main Dark Fantasy Categories (Desktop) */}
        <nav className="hidden xl:flex items-center justify-center gap-1.5 text-xs font-semibold min-w-0">
          <button
            type="button"
            onClick={() => openCenter('battle')}
            className="px-3 py-1.5 rounded-lg text-stone-200 hover:text-amber-200 hover:bg-amber-500/10 border border-transparent hover:border-amber-500/30 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Swords className="w-3.5 h-3.5 text-amber-400" /> Savaş
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('character')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
              activeTab === 'character' || activeTab === 'skills' || activeTab === 'party' || activeTab === 'prestige'
                ? 'text-amber-200 bg-amber-500/15 border-amber-400/50'
                : 'text-stone-200 hover:text-amber-200 hover:bg-amber-500/10 border-transparent'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-amber-400" /> Karakter
            {player.statPoints + player.skillPoints > 0 && (
              <span className="font-mono-tabular text-[10px] text-amber-300">
                +{player.statPoints + player.skillPoints}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
              activeTab === 'inventory'
                ? 'text-amber-200 bg-amber-500/15 border-amber-400/50'
                : 'text-stone-200 hover:text-amber-200 hover:bg-amber-500/10 border-transparent'
            }`}
          >
            <Backpack className="w-3.5 h-3.5 text-amber-400" /> Ekipman
            {player.chests.length > 0 && (
              <span className="font-mono-tabular text-[10px] text-amber-300">
                {player.chests.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('blacksmith')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
              activeTab === 'blacksmith' || activeTab === 'stones'
                ? 'text-amber-200 bg-amber-500/15 border-amber-400/50'
                : 'text-stone-200 hover:text-amber-200 hover:bg-amber-500/10 border-transparent'
            }`}
          >
            <Hammer className="w-3.5 h-3.5 text-amber-400" /> Atölye
          </button>
          <button
            type="button"
            onClick={() => openCenter('world')}
            className="px-3 py-1.5 rounded-lg text-stone-200 hover:text-amber-200 hover:bg-amber-500/10 border border-transparent hover:border-amber-500/30 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-violet-300" /> Dünya Merkezi
          </button>
        </nav>

        {/* Zone 3: Streamlined Utility Cluster (Balanced Desktop & Mobile) */}
        <div className="flex items-center gap-1.5 shrink-0 relative">
          {(() => {
            const readyCaravans = (player.town?.expeditions ?? []).filter((e) => e.endsAt <= Date.now()).length;
            const centerAlertCount =
              (player.omega?.paragonPoints ?? 0) +
              (pendingEventRoom ? 1 : 0) +
              (player.extractionState?.active ? 1 : 0) +
              readyCaravans;
            const ascBadge = getAscensionBadgeCount(player);
            const curLeg = ensureLegendaryState(player);
            const legReadyCount =
              LEGENDARY_JOURNAL_MILESTONES.filter((m) => !curLeg.claimedJournalIds.includes(m.id) && m.check(player, curLeg)).length +
              LEGION_LINK_DEFS.filter((l) => !curLeg.claimedLinks.includes(l.id) && isLegionLinkEligible(player, l)).length;
            const hubAlertTotal = ascBadge + legReadyCount + centerAlertCount;

            return (
              <>
                <button
                  onClick={() => openCenter('all')}
                  className="inline-flex xl:hidden items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-[#1d1829] hover:bg-[#2a223d] text-[11px] font-bold text-amber-100 border border-amber-400/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Krallık Merkezi"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="hidden sm:inline">Merkez</span>
                  {centerAlertCount > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full bg-amber-400 text-stone-950 text-[10px] font-bold leading-none">
                      {centerAlertCount > 9 ? '9+' : centerAlertCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => {
                    setSystemMenuOpen(false);
                    setAnalysisModalTab('power');
                    setAnalysisModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 min-h-[36px] sm:min-h-[38px] rounded-lg bg-sky-600/20 hover:bg-sky-600/35 text-[11px] sm:text-xs font-bold text-sky-200 border border-sky-400/45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Güç Dağılımı, En Karlı Yükseltmeler ve Analiz"
                >
                  <Compass className="w-3.5 h-3.5 shrink-0" />
                  <span>Güç &amp; Analiz</span>
                  {guideUrgentCount > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold leading-none">
                      {guideUrgentCount > 9 ? '9+' : guideUrgentCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={handleClaimAllUniversalRewards}
                  className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 min-h-[36px] sm:min-h-[38px] rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 text-[11px] sm:text-xs font-bold text-emerald-200 border border-emerald-400/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Görev, Başarım, Sezon, Kontrat, Kasaba & Sefer ödüllerini tek tıkla al"
                >
                  <Gift className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Ödül Al</span>
                </button>

                <div className="relative">
                  <button
                    onClick={() => setSystemMenuOpen((o) => !o)}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] sm:min-h-[38px] rounded-lg bg-[#1c2230] hover:bg-[#273044] text-[11px] sm:text-xs font-bold text-stone-100 border border-white/15 transition-colors shrink-0 cursor-pointer"
                    title="Tüm İçerikler, Modallar ve Sistem Menüsü"
                  >
                    <Menu className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="hidden sm:inline">İçerik</span>
                    {hubAlertTotal > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full bg-purple-400 text-stone-950 text-[10px] font-bold leading-none">
                        {hubAlertTotal > 9 ? '9+' : hubAlertTotal}
                      </span>
                    )}
                  </button>

                  {systemMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setSystemMenuOpen(false)}
                      />
                      <div className="absolute right-0 mt-2 w-72 sm:w-80 z-50 rounded-xl bg-[#111622] border border-amber-400/35 shadow-2xl p-2 space-y-2">
                        <div className="px-2 pt-1 text-[10px] font-bold uppercase tracking-wider text-amber-300/80">
                          Hızlı İçerik Erişimi
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            onClick={() => openCenter('all')}
                            className="px-2.5 py-2 rounded-lg bg-[#1a1829] hover:bg-[#25223a] border border-amber-400/30 text-left text-xs font-semibold text-amber-200 flex items-center justify-between gap-1 cursor-pointer"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <LayoutGrid className="w-3.5 h-3.5 shrink-0" /> Merkez
                            </span>
                            {centerAlertCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[9px] font-bold leading-none">
                                {centerAlertCount > 9 ? '9+' : centerAlertCount}
                              </span>
                            )}
                          </button>

                          <button
                            onClick={() => {
                              setSystemMenuOpen(false);
                              setAscensionOpen(true);
                            }}
                            className="px-2.5 py-2 rounded-lg bg-purple-950/40 hover:bg-purple-900/50 border border-purple-400/30 text-left text-xs font-semibold text-purple-200 flex items-center justify-between gap-1 cursor-pointer"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <Sparkles className="w-3.5 h-3.5 shrink-0" /> Yükseliş 3.0
                            </span>
                            {ascBadge > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-purple-400 text-stone-950 text-[9px] font-bold leading-none">
                                {ascBadge > 9 ? '9+' : ascBadge}
                              </span>
                            )}
                          </button>

                          <button
                            onClick={() => {
                              setSystemMenuOpen(false);
                              setLegendaryOpen(true);
                            }}
                            className="px-2.5 py-2 rounded-lg bg-amber-950/40 hover:bg-amber-900/50 border border-amber-400/30 text-left text-xs font-semibold text-amber-200 flex items-center justify-between gap-1 cursor-pointer"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <Crown className="w-3.5 h-3.5 shrink-0" /> Efsanevi
                            </span>
                            {legReadyCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-stone-950 text-[9px] font-bold leading-none">
                                {legReadyCount > 9 ? '9+' : legReadyCount}
                              </span>
                            )}
                          </button>

                          <button
                            onClick={() => {
                              setSystemMenuOpen(false);
                              setMetinOpen(true);
                            }}
                            className="px-2.5 py-2 rounded-lg bg-rose-950/40 hover:bg-rose-900/50 border border-rose-400/30 text-left text-xs font-semibold text-rose-200 flex items-center gap-1.5 truncate cursor-pointer"
                          >
                            <Flame className="w-3.5 h-3.5 shrink-0" /> Metin Arenası
                          </button>

                          <button
                            onClick={() => {
                              setSystemMenuOpen(false);
                              setAnalysisModalTab('guide');
                              setAnalysisModalOpen(true);
                            }}
                            className="px-2.5 py-2 rounded-lg bg-sky-950/40 hover:bg-sky-900/50 border border-sky-400/30 text-left text-xs font-semibold text-sky-200 flex items-center gap-1.5 truncate cursor-pointer"
                          >
                            <Compass className="w-3.5 h-3.5 shrink-0" /> Eksik Analizi
                          </button>

                          <button
                            onClick={() => openCenter('world')}
                            className="px-2.5 py-2 rounded-lg bg-[#171d2c] hover:bg-[#222b40] border border-white/10 text-left text-xs font-semibold text-violet-200 flex items-center gap-1.5 truncate cursor-pointer"
                          >
                            <Globe className="w-3.5 h-3.5 shrink-0" /> Dünya Merkezi
                          </button>
                        </div>

                        <div className="border-t border-white/10 pt-1.5 flex flex-col gap-0.5">
                          <button
                            onClick={() => handleUpdateAutoRulesV5({ soundEnabled: !player.soundEnabled })}
                            className="w-full px-2.5 py-2 rounded-lg hover:bg-white/5 text-left text-xs font-medium text-stone-200 flex items-center justify-between cursor-pointer"
                          >
                            <span className="flex items-center gap-2">
                              {player.soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-300" /> : <VolumeX className="w-3.5 h-3.5 text-stone-500" />}
                              Ses Efektleri
                            </span>
                            <span className={`text-[10px] font-bold ${player.soundEnabled ? 'text-emerald-300' : 'text-stone-500'}`}>
                              {player.soundEnabled ? 'AÇIK' : 'KAPALI'}
                            </span>
                          </button>
                          {player.soundEnabled && (
                            <div className="px-2.5 pb-1.5 flex items-center gap-2">
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={Math.round(sfxVolume * 100)}
                                onChange={(e) => {
                                  const nextVol = Number(e.target.value) / 100;
                                  setSfxVolume(nextVol);
                                  sound.setVolume(nextVol);
                                }}
                                aria-label="Ses Seviyesi"
                                className="flex-1 h-1.5 accent-emerald-400 cursor-pointer"
                              />
                              <span className="text-[10px] font-mono-tabular text-stone-400 w-7 text-right">
                                {Math.round(sfxVolume * 100)}%
                              </span>
                            </div>
                          )}
                          <button
                            onClick={() => {
                              setSystemMenuOpen(false);
                              const tabTopicMap: Record<WorkspaceTab, InfoTopicId> = {
                                character: 'char_stats',
                                skills: 'skills',
                                inventory: 'inv_bag',
                                blacksmith: 'bs_enchant',
                                stones: 'stone_socket',
                                party: 'party',
                                prestige: 'prestige_dungeon',
                              };
                              handleOpenEncyclopedia(tabTopicMap[activeTab] ?? 'materials_guide');
                            }}
                            className="w-full px-2.5 py-2 rounded-lg hover:bg-white/5 text-left text-xs font-medium text-emerald-300 flex items-center gap-2 cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" /> Bilgi Rehberi
                          </button>
                          <button
                            onClick={() => {
                              setSystemMenuOpen(false);
                              setSaveModalOpen(true);
                            }}
                            className="w-full px-2.5 py-2 rounded-lg hover:bg-white/5 text-left text-xs font-medium text-amber-300 flex items-center gap-2 cursor-pointer"
                          >
                            <Shield className="w-3.5 h-3.5" /> Kayıt Slotları
                          </button>
                          <div className="px-2 py-1">
                            <PWAInstallButton />
                          </div>
                          <div className="border-t border-white/10 my-0.5" />
                          <button
                            onClick={() => {
                              setSystemMenuOpen(false);
                              setScreen('TITLE_MENU');
                            }}
                            className="w-full px-2.5 py-2 rounded-lg hover:bg-white/5 text-left text-xs font-medium text-stone-300 flex items-center gap-2 cursor-pointer"
                          >
                            <Compass className="w-3.5 h-3.5" /> Ana Menüye Dön
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      </header>

      {/* Streamlined Smart Quick-Jump Bar */}
      {guideSummary.topItems.length > 0 && (
        <div className="bg-[#0b0e14] border-b border-white/5 px-2.5 sm:px-5 py-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400/90 shrink-0 flex items-center gap-1">
              <Zap className="w-3 h-3" /> Öneri
            </span>
            {guideSummary.topItems.slice(0, 5).map((tip, idx) => (
              <button
                key={tip.id}
                onClick={() => handleGuideNavigate(tip.target)}
                className={`${idx >= 3 ? 'hidden sm:inline-flex' : 'inline-flex'} items-center px-2.5 py-1 rounded-md border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  tip.priority === 'critical'
                    ? 'bg-rose-950/50 border-rose-500/40 text-rose-200 hover:bg-rose-900/50'
                    : 'bg-[#141a26] border-white/10 text-stone-200 hover:border-amber-400/40 hover:text-amber-200'
                }`}
                title={tip.reason}
              >
                {tip.title}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setAnalysisModalTab('power');
              setAnalysisModalOpen(true);
            }}
            className="text-[10px] font-bold text-sky-300 hover:text-sky-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tümü →
          </button>
        </div>
      )}

      {worldCenterOpen && (
        <WorldCenterModal
          open={worldCenterOpen}
          player={player}
          stats={stats}
          hasEventRoom={Boolean(pendingEventRoom)}
          initialCategory={worldCenterCategory}
          onClose={() => setWorldCenterOpen(false)}
          onNavigateGuide={handleGuideNavigate}
          onQuickAction={handleQuickAction}
          onSelect={(dest: CenterDestination) => {
            if (dest.hub === 'arena') {
              setMobileSection('arena');
            } else if (dest.hub === 'analysis') {
              setAnalysisModalOpen(true);
            } else if (dest.hub === 'workspace') {
              handleGuideNavigate({
                kind: 'workspace',
                tab: dest.tab,
                subTab: dest.subTab,
                nestedTab: dest.nestedTab,
              });
            } else if (dest.hub === 'special') {
              setSpecialModalOpen(true);
            } else if (dest.hub === 'v2') {
              setV2ModalTab(dest.tab);
              setV2ModalOpen(true);
            } else if (dest.hub === 'v3') {
              setV3ModalTab(dest.tab);
              setV3ModalOpen(true);
            } else if (dest.hub === 'v4') {
              setV4ModalTab(dest.tab);
              setV4ModalOpen(true);
            } else if (dest.hub === 'v5') {
              setV5ModalTab(dest.tab);
              setV5ModalOpen(true);
            } else if (dest.hub === 'omega') {
              setOmegaModalTab(dest.tab);
              setOmegaModalOpen(true);
            } else if (dest.hub === 'ascension') {
              setAscensionTab(dest.tab);
              setAscensionOpen(true);
            } else if (dest.hub === 'legendary') {
              setLegendaryTab(dest.tab);
              setLegendaryOpen(true);
            } else if (dest.hub === 'metin') {
              setMetinOpen(true);
            }
          }}
        />
      )}

      <Suspense fallback={null}>
      {metinOpen && (
        <MetinArenaModal
          open={metinOpen}
          player={player}
          stats={stats}
          onClose={() => setMetinOpen(false)}
          onConfigChange={(patch) => {
            setPlayer((prev) => ({
              ...prev,
              metinArena: {
                ...ensureMetinArenaState(prev),
                ...patch,
              },
            }));
          }}
          onShatter={(stone, level, multiplier, rewards, dps) => {
            setPlayer((prev) => {
              const cur = ensureMetinArenaState(prev);
              const asc = ensureAscensionState(prev);
              const rwB = computeReawakeningBonuses(prev.reawakening, prev.bossSlayerLevel ?? 0);
              const mMult = rwB.matDropMult * rwB.bossMetinMult;
              const scaleR = (v: number) => Math.round(v * mMult);
              return {
                ...prev,
                gold: prev.gold + scaleR(rewards.gold),
                astralEssence: (prev.astralEssence ?? 0) + scaleR(rewards.astralEssence),
                corDraconis: (prev.corDraconis ?? 0) + scaleR(rewards.corDraconis),
                biologistExtracts: (prev.biologistExtracts ?? 0) + scaleR(rewards.bioExtract),
                monsterStones: (prev.monsterStones ?? 0) + scaleR(rewards.monsterStones),
                materials: {
                  ...prev.materials,
                  ironOre: prev.materials.ironOre + scaleR(rewards.ironOre),
                  shadowLeather: prev.materials.shadowLeather + scaleR(rewards.shadowLeather),
                  arcaneDust: prev.materials.arcaneDust + scaleR(rewards.arcaneDust),
                  enchantPowder: prev.materials.enchantPowder + scaleR(rewards.enchantPowder),
                  ancientFragment: prev.materials.ancientFragment + scaleR(rewards.ancientFragment),
                },
                ascension: {
                  ...asc,
                  soulEssence: asc.soulEssence + scaleR(rewards.soulEssence),
                },
                metinArena: {
                  ...cur,
                  totalShattered: cur.totalShattered + multiplier,
                  bestBurstDps: Math.max(cur.bestBurstDps, dps),
                },
              };
            });
            sound.playLevelUp();
            pushLog(
              `🔥 ${stone.name} Sv.${level} (×${multiplier}) kırıldı! +${formatBigNum(rewards.gold)} Altın, +${formatBigNum(rewards.enchantPowder)} Toz${
                rewards.corDraconis > 0 ? `, +${rewards.corDraconis} Cor` : ''
              }${rewards.astralEssence > 0 ? `, +${rewards.astralEssence} Kader` : ''}!`
            );
          }}
        />
      )}

      {legendaryOpen && (
        <LegendarySystemsModal
          open={legendaryOpen}
          tab={legendaryTab}
          player={player}
          onClose={() => setLegendaryOpen(false)}
          onChangeTab={setLegendaryTab}
          onNewAbilityStone={() => {
            const cur = playerRef.current;
            if (cur.gold < ABILITY_STONE_NEW_GOLD || cur.materials.enchantPowder < ABILITY_STONE_NEW_POWDER) return;
            const freshStone = createNewAbilityStone();
            setPlayer((prev) => {
              const leg = ensureLegendaryState(prev);
              return {
                ...prev,
                gold: prev.gold - ABILITY_STONE_NEW_GOLD,
                materials: {
                  ...prev.materials,
                  enchantPowder: prev.materials.enchantPowder - ABILITY_STONE_NEW_POWDER,
                },
                legendary: { ...leg, activeStone: freshStone },
              };
            });
            sound.playLoot();
            pushLog(`💎 Yeni Yetenek Taşı tezgâha kondu: ${freshStone.name}!`);
          }}
          onFacetStone={(rowKey) => {
            const cur = playerRef.current;
            const leg = ensureLegendaryState(cur);
            if (!leg.activeStone) return;
            if (cur.gold < ABILITY_STONE_FACET_GOLD || cur.materials.enchantPowder < ABILITY_STONE_FACET_POWDER) return;
            const res = facetAbilityStone(leg.activeStone, rowKey);
            if (!res) return;
            const score = countStoneSuccess(res.next.row1) + countStoneSuccess(res.next.row2);
            setPlayer((prev) => {
              const pLeg = ensureLegendaryState(prev);
              return {
                ...prev,
                gold: prev.gold - ABILITY_STONE_FACET_GOLD,
                materials: {
                  ...prev.materials,
                  enchantPowder: prev.materials.enchantPowder - ABILITY_STONE_FACET_POWDER,
                },
                legendary: {
                  ...pLeg,
                  activeStone: res.next,
                  stonesFaceted: pLeg.stonesFaceted + 1,
                  bestStoneScore: Math.max(pLeg.bestStoneScore, score),
                },
              };
            });
            if (res.success) {
              sound.playUpgradeSuccess();
            } else {
              sound.playFuse();
            }
          }}
          onEquipFacetedStone={() => {
            const cur = playerRef.current;
            const leg = ensureLegendaryState(cur);
            if (!leg.activeStone) return;
            const score = countStoneSuccess(leg.activeStone.row1) + countStoneSuccess(leg.activeStone.row2);
            setPlayer((prev) => {
              const pLeg = ensureLegendaryState(prev);
              return {
                ...prev,
                legendary: {
                  ...pLeg,
                  equippedStone: pLeg.activeStone,
                  bestStoneScore: Math.max(pLeg.bestStoneScore, score),
                },
              };
            });
            sound.playLevelUp();
            pushLog(`💎 Yetenek Taşı kuşanıldı (${leg.activeStone.name}, toplam ${score} başarı)!`);
          }}
          onUpgradeAtlasNode={(nodeId) => {
            const node = ATLAS_NODES.find((n) => n.id === nodeId);
            if (!node) return;
            const cur = playerRef.current;
            const leg = ensureLegendaryState(cur);
            const rank = leg.atlasNodes[nodeId] ?? 0;
            if (rank >= node.maxRank) return;
            const cost = getAtlasUpgradeCost(node, rank);
            const soul = cur.ascension?.soulEssence ?? 0;
            if ((cur.astralEssence ?? 0) < cost.astral || soul < cost.soul) return;
            setPlayer((prev) => {
              const pLeg = ensureLegendaryState(prev);
              const asc = ensureAscensionState(prev);
              return {
                ...prev,
                astralEssence: Math.max(0, (prev.astralEssence ?? 0) - cost.astral),
                ascension: { ...asc, soulEssence: Math.max(0, asc.soulEssence - cost.soul) },
                legendary: {
                  ...pLeg,
                  atlasNodes: { ...pLeg.atlasNodes, [nodeId]: rank + 1 },
                },
              };
            });
            sound.playUpgradeSuccess();
            pushLog(`🗺️ Zindan Atlası: ${node.name} → Kademe ${rank + 1}/${node.maxRank}!`);
          }}
          onEvolveRelic={() => {
            const cur = playerRef.current;
            const leg = ensureLegendaryState(cur);
            const next = RELIC_STAGES[leg.relicStage + 1];
            if (!next) return;
            if (
              leg.relicKills < next.reqKills ||
              leg.relicBossKills < next.reqBossKills ||
              cur.materials.arcaneDust < next.costDust ||
              cur.materials.ancientFragment < next.costFragments
            ) {
              return;
            }
            setPlayer((prev) => {
              const pLeg = ensureLegendaryState(prev);
              return {
                ...prev,
                materials: {
                  ...prev.materials,
                  arcaneDust: prev.materials.arcaneDust - next.costDust,
                  ancientFragment: prev.materials.ancientFragment - next.costFragments,
                },
                legendary: { ...pLeg, relicStage: next.stage },
              };
            });
            sound.playLevelUp();
            pushLog(`⚔️ Relic Silah Evrimleşti: ${next.name} (Kademe ${next.stage}/5)!`);
          }}
          onToggleRelicGlow={() => {
            setPlayer((prev) => {
              const pLeg = ensureLegendaryState(prev);
              return { ...prev, legendary: { ...pLeg, relicActiveGlow: !pLeg.relicActiveGlow } };
            });
          }}
          onSelectPetRole={(role: PetRoleId) => {
            setPlayer((prev) => {
              const pLeg = ensureLegendaryState(prev);
              return { ...prev, legendary: { ...pLeg, petRole: role } };
            });
            sound.playFuse();
            pushLog(`🐾 Pet rolü değiştirildi: ${role === 'dps' ? 'Saldırgan' : role === 'tank' ? 'Koruyucu' : 'Şifacı'}!`);
          }}
          onEvolvePet={() => {
            const cur = playerRef.current;
            const leg = ensureLegendaryState(cur);
            const next = PET_EVO_DEFS[leg.petEvoTier + 1];
            if (!next) return;
            const soul = cur.ascension?.soulEssence ?? 0;
            if (soul < next.costSoul || cur.materials.ancientFragment < next.costFragments) return;
            setPlayer((prev) => {
              const pLeg = ensureLegendaryState(prev);
              const asc = ensureAscensionState(prev);
              return {
                ...prev,
                ascension: { ...asc, soulEssence: Math.max(0, asc.soulEssence - next.costSoul) },
                materials: {
                  ...prev.materials,
                  ancientFragment: prev.materials.ancientFragment - next.costFragments,
                },
                legendary: { ...pLeg, petEvoTier: next.tier },
              };
            });
            sound.playLevelUp();
            pushLog(`🐾 Pet Evrimleşti: ${next.name} (x${next.bonusMult} rol bonusu)!`);
          }}
          onClaimLegionLink={(linkId) => {
            const link = LEGION_LINK_DEFS.find((l) => l.id === linkId);
            if (!link) return;
            const cur = playerRef.current;
            const leg = ensureLegendaryState(cur);
            if (leg.claimedLinks.includes(linkId) || !isLegionLinkEligible(cur, link)) return;
            setPlayer((prev) => {
              const pLeg = ensureLegendaryState(prev);
              return {
                ...prev,
                legendary: { ...pLeg, claimedLinks: [...pLeg.claimedLinks, linkId] },
              };
            });
            sound.playLevelUp();
            pushLog(`🤝 Legion Bağı Açıldı: ${link.name} (${link.desc})!`);
          }}
          onClaimJournal={(milestoneId) => {
            const jm = LEGENDARY_JOURNAL_MILESTONES.find((m) => m.id === milestoneId);
            if (!jm) return;
            const cur = playerRef.current;
            const leg = ensureLegendaryState(cur);
            if (leg.claimedJournalIds.includes(milestoneId) || !jm.check(cur, leg)) return;
            setPlayer((prev) => {
              const pLeg = ensureLegendaryState(prev);
              return {
                ...prev,
                legendary: { ...pLeg, claimedJournalIds: [...pLeg.claimedJournalIds, milestoneId] },
              };
            });
            sound.playLevelUp();
            pushLog(`📖 Macera Günlüğü Tamamlandı: ${jm.title} (${jm.rewardLabel})!`);
          }}
        />
      )}

      {ascensionOpen && (
        <AscensionHubModal
          open={ascensionOpen}
          player={player}
          initialTab={ascensionTab}
          onClose={() => setAscensionOpen(false)}
          onToggleSeal={(kind) => {
            setPlayer((prev) => toggleBestiarySeal(prev, kind) ?? prev);
          }}
          onUpgradeElement={(core) => {
            setPlayer((prev) => {
              const next = upgradeElementCore(prev, core);
              if (next) sound.playUpgradeSuccess();
              return next ?? prev;
            });
          }}
          onToggleElementBind={(core) => {
            setPlayer((prev) => toggleElementBind(prev, core));
          }}
          onSelectEgo={(personality) => {
            setPlayer((prev) => selectEgoPersonality(prev, personality) ?? prev);
          }}
          onTriggerEgoBurst={() => {
            setPlayer((prev) => {
              const res = triggerEgoBurst(prev);
              if (!res) return prev;
              pushLog(`⚔️ Silah Ruhu: “${res.quote}”`);
              spawnCombatText(res.quote, 26, 36, res.color, true, 'lg');
              spawnVfx('lightning', res.color);
              return res.next;
            });
          }}
          onUnlockOrEquipMount={(mountId) => {
            setPlayer((prev) => {
              const next = unlockOrEquipMount(prev, mountId);
              if (next) pushLog('🐎 Binek kuşanıldı / açıldı!');
              return next ?? prev;
            });
          }}
          onUpgradeSaddle={(mountId) => {
            setPlayer((prev) => {
              const next = upgradeMountSaddle(prev, mountId);
              if (next) sound.playUpgradeSuccess();
              return next ?? prev;
            });
          }}
          onUpgradeSoulLink={(heroClass) => {
            setPlayer((prev) => {
              const next = upgradeSoulLink(prev, heroClass);
              if (next) pushLog('🔗 Ruh Bağı güçlendirildi!');
              return next ?? prev;
            });
          }}
          onClaimZone={(zoneIndex) => {
            setPlayer((prev) => {
              const next = claimZoneConquest(prev, zoneIndex);
              if (next) pushLog('🚩 Bölge bayrağı dikildi! Kalıcı bonuslar aktif.');
              return next ?? prev;
            });
          }}
          onConvertSoulEssence={handleConvertSoulEssence}
        />
      )}

      {analysisModalOpen && (
        <AnalysisGuideModal
          initialTab={analysisModalTab}
          player={player}
          stats={stats}
          onNavigate={handleGuideNavigate}
          onQuickAction={handleQuickAction}
          onEndgameConvert={handleEndgameConvert}
          onClose={() => setAnalysisModalOpen(false)}
        />
      )}

      {encyclopediaOpen && (
        <InfoEncyclopediaModal
          initialTopicId={encyclopediaTopic}
          onClose={() => setEncyclopediaOpen(false)}
        />
      )}

      {v2ModalOpen && (
        <V2HubModal
          initialTab={v2ModalTab}
          player={player}
          dps={dpsSnapshot}
          dpsHistory={dpsHistory}
          lootStats={lootStats}
          specialMode={specialMode}
          pendingEventRoom={pendingEventRoom}
          onUpdateLootFilter={handleUpdateLootFilter}
          onApplyFilterToBag={handleApplyFilterToBag}
          onResetDps={handleResetDps}
          onSavePreset={handleSaveBuildPreset}
          onApplyPreset={handleApplyBuildPreset}
          onApplySharedSkills={handleApplySharedSkillBuild}
          onDeletePreset={handleDeleteBuildPreset}
          onStartMode={handleStartSpecialDungeon}
          onOpenEventRoom={() => setEventRoomOpen(true)}
          onClaimDailyGoal={handleClaimDailyGoal}
          onRestoreCloudSave={handleRestoreCloudSave}
          onNavigate={handleGuideNavigate}
          onClose={() => setV2ModalOpen(false)}
        />
      )}

      {v3ModalOpen && (
        <V3HubModal
          initialTab={v3ModalTab}
          player={player}
          stats={stats}
          onEquipCosmetic={handleEquipCosmetic}
          onClaimSeasonTier={handleClaimSeasonTier}
          onClaimAllSeasonTiers={handleClaimAllSeasonTiers}
          onUpdatePvpResult={handleUpdatePvpResult}
          onSetGuild={handleSetGuild}
          onGuildRaidHitReward={handleGuildRaidHitReward}
          onClaimGuildWeeklyReward={handleClaimGuildWeeklyReward}
          onClose={() => setV3ModalOpen(false)}
        />
      )}

      {v4ModalOpen && (
        <V4HubModal
          initialTab={v4ModalTab}
          player={player}
          stats={stats}
          onUpgradeTownBuilding={handleUpgradeTownBuilding}
          onCollectTown={handleCollectTown}
          onStartCaravan={handleStartCaravan}
          onClaimCaravan={handleClaimCaravan}
          onTravelToFloor={(fl) => handleChangeFloor(fl, false)}
          onMeltItemForForge={handleMeltItemForForge}
          onMeltEpicsForForge={handleMeltEpicsForForge}
          onCraftArtifact={handleCraftArtifact}
          onAbyssRunFinish={handleAbyssRunFinish}
          onBuyAbyssRelic={handleBuyAbyssRelic}
          onNpcChampionDefeated={handleNpcChampionDefeated}
          onWaveSurvivalComplete={handleWaveSurvivalComplete}
          onUpgradePetGear={handleUpgradePetGear}
          onUnlockPetFusion={handleUnlockPetFusion}
          onUpdateAutoRules={handleUpdateAutoRules}
          onClose={() => setV4ModalOpen(false)}
        />
      )}

      {omegaModalOpen && (
        <OmegaHubModal
          initialTab={omegaModalTab}
          player={player}
          stats={stats}
          onSpendParagon={handleOmegaSpendParagon}
          onSpendInfiniteParagon={handleOmegaSpendInfiniteParagon}
          onBalancedInfiniteParagon={handleOmegaBalancedInfiniteParagon}
          onExchangeParagon={handleOmegaExchangeParagon}
          onConvertSkillPointsToParagon={handleOmegaConvertSkillPts}
          onToggleAffixLock={handleOmegaToggleAffixLock}
          onRerollItemAffixes={handleOmegaRerollAffixes}
          onCorruptItem={handleOmegaCorruptItem}
          onMeltStonesForEssence={handleOmegaMeltStones}
          onUpgradeGemMastery={handleOmegaUpgradeGemMastery}
          onExchangeGemEssence={handleOmegaExchangeGemEssence}
          onToggleTriggerRune={handleOmegaToggleTriggerRune}
          onSetSkillRune={handleOmegaSetSkillRune}
          onInvestLegacyPoint={handleOmegaInvestLegacy}
          onClaimJournal={handleOmegaClaimJournal}
          onClaimAllJournals={handleOmegaClaimAllJournals}
          onClaimContract={handleOmegaClaimContract}
          onClaimAllContracts={handleOmegaClaimAllContracts}
          onToggleMutator={handleOmegaToggleMutator}
          onClose={() => setOmegaModalOpen(false)}
        />
      )}

      {v5ModalOpen && (
        <V5HubModal
          open={v5ModalOpen}
          initialTab={v5ModalTab}
          player={player}
          stats={stats}
          onClose={() => setV5ModalOpen(false)}
          onStartExtraction={handleStartExtraction}
          onPushExtraction={handlePushExtraction}
          onCashoutExtraction={handleCashoutExtraction}
          onBuyBlackMarketV5={handleBuyBlackMarketV5}
          onRefreshBlackMarketV5={handleRefreshBlackMarketV5}
          onSelectLegacyClass={handleSelectLegacyClass}
          onApplyTransmog={handleApplyTransmog}
          onApplyStatPreset={handleApplyStatPreset}
          onRentShadowMerc={handleRentShadowMerc}
          onTradeComplete={handleTradeComplete}
          onTradeReserve={handleTradeReserve}
          onTradeRefund={handleTradeRefund}
          onClaimWeeklyReward={handleClaimWeeklyReward}
          onUpdateAutoRulesV5={handleUpdateAutoRulesV5}
          onNotify={(msg) => pushLog(msg)}
        />
      )}
      </Suspense>

      {eventRoomOpen && pendingEventRoom && (
        <EventRoomModal
          room={pendingEventRoom}
          onChoose={handleChooseEventRoom}
          onClose={() => setEventRoomOpen(false)}
        />
      )}

      {saveModalOpen && (
        <SaveSlotsModal
          slots={getSlotPreviews(saveSlots)}
          activeSlotIndex={activeSlotIndex}
          player={player}
          stats={stats}
          floor100Cleared={floor100Cleared}
          onSaveToSlot={handleSaveToSlot}
          onLoadSlot={loadSlotEntry}
          onDeleteSlot={handleDeleteSlot}
          onImportSave={handleImportSave}
          onClose={() => setSaveModalOpen(false)}
        />
      )}

      {offlineReward && (
        <OfflineRewardModal reward={offlineReward} onClaim={handleClaimOfflineReward} />
      )}
      <OfflineIndicator />

      {specialModalOpen && (
        <SpecialDungeonModal
          tickets={player.dungeonTickets ?? 3}
          activeMode={specialMode}
          towerFloor={player.towerFloor ?? 1}
          highestTowerFloor={player.highestTowerFloor ?? 0}
          chaosKillCounter={player.chaosKillCounter ?? 0}
          chaosStoneReady={player.chaosStoneReady ?? false}
          monsterStones={player.monsterStones ?? 0}
          bestEndlessBossRushWave={player.records?.bestEndlessBossRushWave ?? 0}
          totalEndlessBossRushKills={player.records?.totalEndlessBossRushKills ?? 0}
          onStartMode={handleStartSpecialDungeon}
          onBurnMonsterStones={handleBurnMonsterStones}
          onExitMode={handleExitSpecialDungeon}
          onClose={() => setSpecialModalOpen(false)}
        />
      )}

      {customDiffModalOpen && player.difficulty === 'custom' && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-5">
          <div className="bg-[#121620] border border-sky-500/40 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
              <h3 className="font-display text-sm sm:text-base font-bold text-sky-300">
                Özel Zorluk Ayarlarını Düzenle
              </h3>
              <button
                type="button"
                onClick={() => setCustomDiffModalOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-[#1d2330] hover:bg-[#2a3346] text-xs font-semibold text-stone-200 border border-white/10 cursor-pointer"
              >
                Kapat
              </button>
            </div>
            <div className="p-3 sm:p-4 overflow-y-auto flex-1">
              <CustomDifficultyEditor
                value={player.customDifficulty ?? DEFAULT_CUSTOM_DIFFICULTY}
                onChange={(nextCfg) => {
                  const nextMeta = resolveDifficultyMeta('custom', nextCfg);
                  setPlayer((prev) => ({
                    ...prev,
                    customDifficulty: nextCfg,
                    floorTargetKills: isBossFloor(prev.currentFloor) ? 1 : nextMeta.killsPerFloor,
                  }));
                }}
                liveMode
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Responsive Workspace (Single-screen focus on mobile, 2-column on desktop) */}
      <main className="flex-1 max-w-[1440px] w-full min-w-0 mx-auto p-1.5 sm:p-6 pb-[64px] xl:pb-6 grid grid-cols-1 xl:grid-cols-12 gap-2 sm:gap-5 items-start">
        {/* Left/Top Stage: Live 2D Side-View Dungeon Arena */}
        <div
          className={`xl:col-span-7 min-w-0 max-w-full space-y-3 sm:space-y-4 ${
            mobileSection === 'arena' ? 'block' : 'hidden xl:block'
          }`}
        >
          <DungeonArena2D
            player={player}
            stats={stats}
            heroHp={heroHp}
            heroMp={heroMp}
            enemy={enemy}
            combatTexts={combatTexts}
            vfxEvents={vfxEvents}
            skillCooldowns={skillCooldowns}
            heroAttackAnim={heroAttackAnim}
            combatPaused={combatPaused}
            pauseReason={pauseReason}
            lastClearedBossFloor={lastClearedBossFloor}
            battleLog={battleLog}
            onCastSkill={executeSkill}
            onChangeFloor={(fl) => handleChangeFloor(fl, false)}
            onChangeDungeonTier={handleChangeDungeonTier}
            onToggleAutoTierPush={handleToggleAutoTierPush}
            onTogglePause={handleToggleManualPause}
            onTogglePauseAfterBoss={() =>
              setPlayer((prev) => ({
                ...prev,
                pauseAfterBoss: !(prev.pauseAfterBoss ?? true),
              }))
            }
            onAdvanceAfterBoss={handleAdvanceAfterBoss}
            onFarmFloor={handleFarmAfterPause}
            onToggleAutoAdvance={() =>
              setPlayer((prev) => ({ ...prev, autoAdvance: !prev.autoAdvance }))
            }
            onToggleAutoSkill={() =>
              setPlayer((prev) => ({ ...prev, autoSkill: !prev.autoSkill }))
            }
            liveDps={dpsSnapshot.elapsedSec > 0.5 ? dpsSnapshot.totalDamage / dpsSnapshot.elapsedSec : 0}
            onOpenDps={() => {
              setV2ModalTab('dps');
              setV2ModalOpen(true);
            }}
            onInterruptBoss={handleInterruptBoss}
            worldBossTimeLeft={worldBossTimeLeft}
            worldBossDamage={worldBossDamage}
            hasEventRoom={Boolean(pendingEventRoom)}
            onOpenEventRoom={() => setEventRoomOpen(true)}
            lootDropLabel={lootDropLabel}
            potionCooldown={potionCooldown}
            onUsePotion={() => triggerUsePotion(false)}
            onUpgradePotion={handleUpgradePotion}
            onToggleAutoPotion={handleToggleAutoPotion}
            partyHpMap={partyHpMap}
            partyMaxHpMap={partyMaxHpMap}
            partyAttackAnims={partyAttackAnims}
            heroShield={heroShield}
            specialMode={specialMode}
            specialWave={specialWave}
            lootFlashRarity={lootFlashRarity}
            onCycleSpeed={handleCycleSpeed}
            onOpenSpecialDungeon={() => setSpecialModalOpen(true)}
            onEditCustomDifficulty={() => setCustomDiffModalOpen(true)}
            ultimateCharge={ultimateCharge}
            onCastUltimate={handleCastUltimate}
            comboCharge={comboCharge}
            onTriggerCombo={handleTriggerCombo}
            onSwitchStance={handleSwitchStance}
            ultraPerfMode={player.autoRules?.ultraPerfMode}
            onToggleUltraPerf={handleToggleUltraPerf}
          />

          {/* Non-blocking Mystery Doors Choice Banner after Boss Clears */}
          {(player.pendingDoors?.length ?? 0) > 0 && (
            <div className="bg-[#151923] border border-purple-500/50 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-display text-sm font-bold text-purple-300">
                  Boss Ganimet Kapıları (1 Oda Seç)
                </div>
                <button
                  onClick={handleDismissDoors}
                  className="px-2.5 py-1 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] text-[11px] text-stone-300 cursor-pointer"
                >
                  Geç
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(player.pendingDoors ?? []).map((door) => (
                  <button
                    key={door.id}
                    onClick={() => handleChooseDoor(door)}
                    className="text-left p-2.5 rounded-lg bg-[#11151d] hover:bg-purple-950/35 border border-white/10 hover:border-purple-400/50 transition-colors cursor-pointer space-y-1"
                  >
                    <div className="text-xs font-bold text-amber-300 flex items-center justify-between gap-1">
                      <span>{door.title}</span>
                      {door.costText && (
                        <span className="text-[10px] font-mono-tabular text-rose-300">
                          {door.costText}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-stone-300 leading-snug">{door.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Aktif Oyun Paketi: Active Gate Buff Indicator */}
          {player.activeGateBuff && isGateBuffActive(player.activeGateBuff) && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-950/35 px-3 py-1.5 text-[11px] font-semibold text-amber-200 flex items-center justify-between gap-2">
              <span>{player.activeGateBuff.label}</span>
              {player.activeGateBuff.expiresAt && (
                <span className="font-mono-tabular text-amber-300">
                  {Math.max(1, Math.ceil((player.activeGateBuff.expiresAt - Date.now()) / 1000))}sn
                </span>
              )}
            </div>
          )}

          {/* Compact Resource & Sound Strip below Arena */}
          <div className="df-panel-subtle rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 font-mono-tabular">
              <span className="text-amber-300 font-semibold">
                Altın: {player.gold.toLocaleString('tr-TR')}
              </span>
              <span className="text-stone-300">
                Çanta: {player.inventory.length}/{getPlayerMaxInventory(player)}
              </span>
              <span className="text-purple-300">
                Kasa: {(player.vault ?? []).length}
              </span>
              <span className="text-sky-300">
                Taş: {player.stones.length}/{getPlayerMaxStones(player)}
              </span>
              <span className="text-fuchsia-300">
                Rün Özü: {(player.runeShards ?? 0).toLocaleString('tr-TR')}
              </span>
              <span className="hidden sm:inline text-stone-400">
                Düşman: {player.totalKills.toLocaleString('tr-TR')}
              </span>
            </div>

            <button
              onClick={() =>
                setPlayer((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
              }
              className="flex items-center gap-1.5 text-stone-300 hover:text-stone-100 min-h-[36px] px-2 cursor-pointer"
            >
              {player.soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-amber-400" /> Ses Açık
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 text-stone-500" /> Ses Kapalı
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right/Bottom Workspace: Management Panels */}
        <div
          className={`xl:col-span-5 min-w-0 df-panel rounded-xl xl:overflow-hidden ${
            mobileSection !== 'arena' ? 'block' : 'hidden xl:block'
          }`}
        >
          {/* Mobile Compact Live Status Strip when inside a menu */}
          <div className="xl:hidden px-2.5 py-1.5 bg-[#0f131b] border-b border-white/10 flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5 font-mono-tabular min-w-0 truncate">
              <span className="text-amber-400 font-semibold">Kat {player.currentFloor}</span>
              <span className="text-stone-500">·</span>
              <span className={hpPctMini <= 25 ? 'text-rose-400' : 'text-emerald-400'}>
                %{hpPctMini}
              </span>
              <span className="text-stone-500">·</span>
              <span className="text-amber-300 truncate">
                {formatBigNum(player.gold)} A
              </span>
            </div>
            <button
              onClick={handleToggleManualPause}
              className={`px-2 py-1 min-h-[30px] rounded-md text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer ${
                combatPaused
                  ? 'bg-emerald-600 text-stone-950'
                  : 'bg-[#1d2330] text-stone-200 border border-white/10'
              }`}
            >
              {combatPaused ? (
                <>
                  <Play className="w-3 h-3" /> Devam
                </>
              ) : (
                <>
                  <Pause className="w-3 h-3" /> Durdur
                </>
              )}
            </button>
          </div>

          {/* Mobile Sub-Section Switchers for grouped bottom tabs */}
          {(mobileSection === 'character' || mobileSection === 'prestige') && (
            <div className="xl:hidden grid grid-cols-4 gap-1 p-1 bg-[#0c1019] border-b border-amber-500/15">
              <button
                onClick={() => {
                  setMobileSection('character');
                  setActiveTab('character');
                }}
                className={`min-h-[34px] px-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer truncate ${
                  activeTab === 'character'
                    ? 'df-btn-gold'
                    : 'bg-[#141b28] text-stone-300 border border-white/5'
                }`}
              >
                Statü{player.statPoints > 0 ? `+${player.statPoints}` : ''}
              </button>
              <button
                onClick={() => {
                  setMobileSection('character');
                  setActiveTab('skills');
                }}
                className={`min-h-[34px] px-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer truncate ${
                  activeTab === 'skills'
                    ? 'df-btn-gold'
                    : 'bg-[#141b28] text-stone-300 border border-white/5'
                }`}
              >
                Yetenek{player.skillPoints > 0 ? `+${player.skillPoints}` : ''}
              </button>
              <button
                onClick={() => {
                  setMobileSection('character');
                  setActiveTab('party');
                }}
                className={`min-h-[34px] px-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer truncate ${
                  activeTab === 'party'
                    ? 'df-btn-gold'
                    : 'bg-[#141b28] text-stone-300 border border-white/5'
                }`}
              >
                Grup ({1 + (player.party?.length ?? 0)})
              </button>
              <button
                onClick={() => {
                  setMobileSection('prestige');
                  setActiveTab('prestige');
                }}
                className={`min-h-[34px] px-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer truncate ${
                  activeTab === 'prestige'
                    ? 'df-btn-gold'
                    : 'bg-[#141b28] text-stone-300 border border-white/5'
                }`}
              >
                Prestij
              </button>
            </div>
          )}

          {mobileSection === 'workshop' && (
            <div className="xl:hidden grid grid-cols-2 gap-1 p-1 bg-[#0c1019] border-b border-amber-500/15">
              <button
                onClick={() => setActiveTab('blacksmith')}
                className={`min-h-[34px] rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  activeTab === 'blacksmith'
                    ? 'df-btn-gold'
                    : 'bg-[#141b28] text-stone-300 border border-white/5'
                }`}
              >
                Demirci & Üretim
              </button>
              <button
                onClick={() => setActiveTab('stones')}
                className={`min-h-[34px] rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  activeTab === 'stones'
                    ? 'df-btn-gold'
                    : 'bg-[#141b28] text-stone-300 border border-white/5'
                }`}
              >
                Taş & Rün ({player.stones.length})
              </button>
            </div>
          )}

          {/* Desktop Tab Strip */}
          <div className="hidden xl:flex flex-wrap items-center gap-1 p-2 bg-[#0c1019] border-b border-amber-500/15 min-w-0">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex-1 min-w-0 px-2 py-1.5 rounded-lg text-xs font-medium truncate text-center transition-colors cursor-pointer ${
                  activeTab === t.id
                    ? 'df-btn-gold font-semibold'
                    : 'text-stone-300 hover:bg-[#161e2e] hover:text-amber-200'
                }`}
              >
                {t.label}
                {t.hint ? ` (${t.hint})` : ''}
              </button>
            ))}
          </div>

          <div className="p-2 sm:p-5 min-w-0 max-w-full max-h-[calc(100dvh-192px)] overflow-y-auto overscroll-contain xl:max-h-[760px]">
            {activeTab === 'character' && (
              <CharacterPanel
                player={player}
                stats={stats}
                sessionRates={sessionRates}
                onAllocateStat={handleAllocateStat}
                onTrainCombatStat={handleTrainCombatStat}
                onClaimAchievement={handleClaimAchievement}
                onClaimAllAchievements={handleClaimAllAchievements}
                onClaimBounty={handleClaimBounty}
                onClaimAllBounties={handleClaimAllBounties}
                onFeedPet={handleFeedPet}
                onSelectPet={handleSelectPet}
                onSelectSubclass={handleSelectSubclass}
                onUpgradeConstellation={handleUpgradeConstellation}
                onConvertStarPoints={handleConvertStarPoints}
                onToggleCurse={handleToggleCurse}
                onUpgradePetCollar={handleUpgradePetCollar}
                onToggleTactic={handleToggleTactic}
                onSelectTitle={handleSelectTitle}
                onApplyStatPreset={handleApplyStatPreset}
                crossoverHandlers={{
                  onDeliverBiologist: handleDeliverBiologist,
                  onToggleBiologistExtract: handleToggleBiologistExtract,
                  onBuyBiologistExtract: handleBuyBiologistExtract,
                  onConvertBiologistExtract: handleConvertBiologistExtract,
                  onOpenCorDraconis: handleOpenCorDraconis,
                  onBuyCorDraconis: handleBuyCorDraconis,
                  onFuseDragonStone: handleFuseDragonStone,
                  onFuseAllDragonStones: handleFuseAllDragonStones,
                  onEquipDragonStone: handleEquipDragonStone,
                  onUnequipDragonStone: handleUnequipDragonStone,
                  onToggleDragonWheel: handleToggleDragonWheel,
                  onRefillDragonEnergy: handleRefillDragonEnergy,
                  onUpgradeDragonWheelSlot: handleUpgradeDragonWheelSlot,
                  onUpgradeAllDragonWheelSlots: handleUpgradeAllDragonWheelSlots,
                  onUpgradeSash: handleUpgradeSash,
                  onUpgradeSashPlus: handleUpgradeSashPlus,
                  onAbsorbItemIntoSash: handleAbsorbItemIntoSash,
                  onEquipUniqueAccessory: handleEquipUniqueAccessory,
                  onMergeUniqueAccessory: handleMergeUniqueAccessory,
                  onMergeAllUniqueAccessories: handleMergeAllUniqueAccessories,
                }}
                onQuickJump={(dest) => {
                  if (dest === 'spec2') {
                    handleGuideNavigate({ kind: 'workspace', tab: 'skills', subTab: 'spec2' });
                  } else if (dest === 'equipment') {
                    handleGuideNavigate({ kind: 'workspace', tab: 'inventory', subTab: 'equipped' });
                  } else if (dest === 'cosmetics') {
                    setV3ModalTab('cosmetics');
                    setV3ModalOpen(true);
                  } else if (dest === 'paragon') {
                    setOmegaModalTab('paragon');
                    setOmegaModalOpen(true);
                  }
                }}
                navRequest={navRequest?.tab === 'character' ? navRequest : undefined}
              />
            )}
            {activeTab === 'skills' && (
              <SkillTreePanel
                player={player}
                onUpgradeSkill={handleUpgradeSkill}
                onAutoAllocateSkills={handleAutoAllocateAllSkills}
                onResetSkills={handleResetSkills}
                spec2Cooldowns={spec2Cooldowns}
                navRequest={navRequest?.tab === 'skills' ? navRequest : undefined}
                onSpec2SelectBranch={handleSpec2SelectBranch}
                onSpec2UpgradeNode={handleSpec2UpgradeNode}
                onSpec2ResetBranch={handleSpec2ResetBranch}
                onSpec2ToggleEquipActive={handleSpec2ToggleEquipActive}
                onSpec2CastActive={handleSpec2CastActive}
                onSpec2AutoEquipActives={handleSpec2AutoEquipActives}
                onSpec2SetAutoMode={handleSpec2SetAutoMode}
                onSpec2AutoAllocate={handleSpec2AutoAllocate}
                onSpec2ClaimQuest={handleSpec2ClaimQuest}
                onSpec2PrestigeBranch={handleSpec2PrestigeBranch}
                onSpec2SaveTemplate={handleSpec2SaveTemplate}
                onSpec2LoadTemplate={handleSpec2LoadTemplate}
                onSpec2DeleteTemplate={handleSpec2DeleteTemplate}
                onSpec2SpendInfiniteMastery={handleSpec2SpendInfiniteMastery}
                onSpec2ExchangePoints={handleSpec2ExchangePoints}
              />
            )}
            {activeTab === 'party' && (
              <PartyPanel
                player={player}
                partyHpMap={partyHpMap}
                onRecruitMember={handleRecruitMember}
                onDismissMember={handleDismissMember}
                onToggleMemberAuto={handleToggleMemberAuto}
                onAllocateMemberStat={handleAllocateMemberStat}
                onUpgradeMemberSkill={handleUpgradeMemberSkill}
                onAutoUpgradeMemberSkills={handleAutoUpgradeMemberSkills}
                onEquipMemberItem={handleEquipMemberItem}
                onSellMemberItem={handleSellMemberItem}
                onSalvageMemberItem={handleSalvageMemberItem}
                onUpgradeMemberRank={handleUpgradeMemberRank}
                onToggleMemberFormation={handleToggleMemberFormation}
                bondCharge={bondCharge}
                onCastBondUltimate={handleCastBondUltimate}
              />
            )}
            {activeTab === 'inventory' && (
              <InventoryPanel
                player={player}
                onEquipItem={handleEquipItem}
                onEquipBestAll={handleEquipBestAll}
                onSellItem={handleSellItem}
                onSalvageItem={handleSalvageItem}
                onToggleLockItem={handleToggleLockItem}
                onChangeAutoLoot={handleChangeAutoLoot}
                onBulkSell={handleBulkSell}
                onBulkSalvage={handleBulkSalvage}
                onSalvageWeakerItems={handleSalvageWeakerItems}
                onUnlockAllBagItems={handleUnlockAllBagItems}
                onApplyFilterToBag={handleApplyFilterToBag}
                onDisableSmartFilter={handleDisableSmartFilter}
                onToggleBulkAuto={handleToggleBulkAuto}
                onToggleAutoVault={handleToggleAutoVault}
                onChangeAutoVaultMinTier={handleChangeAutoVaultMinTier}
                onMoveItemToVault={handleMoveItemToVault}
                onMoveItemFromVault={handleMoveItemFromVault}
                onMoveStrongItemsToVault={handleMoveStrongItemsToVault}
                onCleanVaultLowTier={handleCleanVaultLowTier}
                onCleanVaultBulk={handleCleanVaultBulk}
                onCompleteEquippedUpgrades={handleCompleteEquippedUpgrades}
                onExpandInventory={handleExpandInventory}
                onExpandStoneBag={handleExpandStoneBag}
                onExpandInventoryBulk={handleExpandInventoryBulk}
                onExpandStoneBagBulk={handleExpandStoneBagBulk}
                onApplyLootProfile={handleApplyLootProfile}
                onVaultSellItem={handleVaultSellItem}
                onVaultSalvageItem={handleVaultSalvageItem}
                onOpenChest={handleOpenChest}
                onOpenAllChests={handleOpenAllChests}
                onSaveLoadout={handleSaveLoadout}
                onApplyLoadout={handleApplyLoadout}
                onUpgradeTalisman={handleUpgradeTalisman}
                onUpgradeAllTalismans={handleUpgradeAllTalismans}
                onPrestigeTalisman={handlePrestigeTalisman}
                onPrestigeAllTalismans={handlePrestigeAllTalismans}
                onUpgradeSebnem={handleUpgradeSebnem}
                onUpgradeAllSebnemler={handleUpgradeAllSebnemler}
                onPrestigeSebnem={handlePrestigeSebnem}
                onPrestigeAllSebnemler={handlePrestigeAllSebnemler}
                onToggleAutoEquipBest={handleToggleAutoEquipBest}
                onToggleAutoRule={handleToggleAutoRule}
                onInfuseAndEquipItem={handleInfuseAndEquipItem}
                onInfuseBestFromVault={handleInfuseBestFromVault}
                onRerollItemAwakening={handleRerollItemAwakening}
                onApplyTransmog={handleApplyTransmog}
                navRequest={navRequest?.tab === 'inventory' ? navRequest : undefined}
              />
            )}
            {activeTab === 'blacksmith' && (
              <BlacksmithPanel
                player={player}
                stats={stats}
                onUpgradeItem={handleUpgradeItem}
                onHoneItem={handleHoneItem}
                onEvolveItem={handleEvolveItem}
                onEnchantAddOrReroll={handleEnchantAddOrReroll}
                onToggleAffixLock={handleToggleAffixLock}
                onCraftItem={handleCraftItem}
                onPolishItem={handlePolishItem}
                onDrillSocket={handleDrillSocket}
                onRerollSetSeal={handleRerollSetSeal}
                onTransferItem={handleTransferItem}
                onAbsorbItem={handleAbsorbItem}
                onAbsorbAllItems={handleAbsorbAllItems}
                onTransmuteMaterial={handleTransmuteMaterial}
                onBuyMarketOffer={handleBuyMarketOffer}
                onRefreshMarket={handleRefreshMarket}
                onMasterworkItem={handleMasterworkItem}
                onResetMasterwork={handleResetMasterwork}
                onGuaranteedMwCrit={handleGuaranteedMwCrit}
                onImprintAspect={handleImprintAspect}
                navRequest={navRequest?.tab === 'blacksmith' ? navRequest : undefined}
              />
            )}
            {activeTab === 'stones' && (
              <StoneForgePanel
                player={player}
                onFuseStones={handleFuseStones}
                onFuseAllStones={handleFuseAllStones}
                onSocketStone={handleSocketStone}
                onUnsocketStone={handleUnsocketStone}
                onModifyAffixWithStone={handleModifyAffixWithStone}
                onBlessStone={handleBlessStone}
                onSynthesizeHybrid={handleSynthesizeHybrid}
                onEvolveRune={handleEvolveRune}
                onEvolveAllRunes={handleEvolveAllRunes}
                onCraftStone={handleCraftStone}
                onCraftRune={handleCraftRune}
                onToggleEquipRune={handleToggleEquipRune}
                onUpgradeRuneTier={handleUpgradeRuneTier}
                onPolishRune={handlePolishRune}
                onFuseAllRunes={handleFuseAllRunes}
                onAutoSynthesizeHybrids={handleAutoSynthesizeHybrids}
                onSalvageStonesByMaxTier={handleSalvageStonesByMaxTier}
                onUpgradeAllRunes={handleUpgradeAllRunes}
                onPolishAllRunes={handlePolishAllRunes}
                onAutoSocketBestEquipped={handleAutoSocketBestEquipped}
                navRequest={navRequest?.tab === 'stones' ? navRequest : undefined}
              />
            )}
            {activeTab === 'prestige' && (
              <PrestigePanel
                player={player}
                stats={stats}
                floor100Cleared={floor100Cleared}
                onTriggerPrestige={handleTriggerPrestige}
                onTriggerCharPrestige={handleTriggerCharPrestige}
                onUpgradeAstral={handleUpgradeAstral}
                onReawakenWorld={handleReawakenWorld}
                onUpgradeReawakeningNode={handleUpgradeReawakeningNode}
                onOpenBossSlayerModal={() => setK150BossModalOpen(true)}
                onUpgradeBossSlayerNode={handleUpgradeBossSlayerNode}
                onBuyBossSlayerShopItem={handleBuyBossSlayerShopItem}
              />
            )}
          </div>
        </div>
      </main>

      {/* Mobile Fixed Thumb-Zone Bottom Navigation Bar (5 Core Categories) */}
      <nav className="xl:hidden fixed bottom-0 left-0 right-0 z-40 h-14 df-bottom-nav grid grid-cols-5 items-center px-0.5">
        <button
          onClick={() => handleMobileNav('arena')}
          className={`min-h-[44px] min-w-0 px-0.5 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer relative ${
            mobileSection === 'arena' ? 'text-amber-300' : 'text-stone-400'
          }`}
        >
          <Swords className="w-[18px] h-[18px] shrink-0" />
          <span className="truncate max-w-full leading-none">
            {combatPaused && mobileSection !== 'arena' ? 'Savaş •' : 'Savaş'}
          </span>
        </button>

        <button
          onClick={() => handleMobileNav('character')}
          className={`min-h-[44px] min-w-0 px-0.5 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
            mobileSection === 'character' || mobileSection === 'prestige'
              ? 'text-amber-300'
              : 'text-stone-400'
          }`}
        >
          <Shield className="w-[18px] h-[18px] shrink-0" />
          <span className="truncate max-w-full leading-none">
            Karakter{player.statPoints + player.skillPoints > 0 ? `+${player.statPoints + player.skillPoints}` : ''}
          </span>
        </button>

        <button
          onClick={() => handleMobileNav('inventory')}
          className={`min-h-[44px] min-w-0 px-0.5 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
            mobileSection === 'inventory' ? 'text-amber-300' : 'text-stone-400'
          }`}
        >
          <Backpack className="w-[18px] h-[18px] shrink-0" />
          <span className="truncate max-w-full leading-none">
            Çanta{player.chests.length > 0 ? ` (${player.chests.length})` : ''}
          </span>
        </button>

        <button
          onClick={() => handleMobileNav('workshop')}
          className={`min-h-[44px] min-w-0 px-0.5 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
            mobileSection === 'workshop' ? 'text-amber-300' : 'text-stone-400'
          }`}
        >
          <Hammer className="w-[18px] h-[18px] shrink-0" />
          <span className="truncate max-w-full leading-none">Atölye</span>
        </button>

        <button
          onClick={() => openCenter('world')}
          className="min-h-[44px] min-w-0 px-0.5 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer text-violet-300 hover:text-amber-200"
        >
          <Globe className="w-[18px] h-[18px] shrink-0" />
          <span className="truncate max-w-full leading-none">Dünya</span>
        </button>
      </nav>

      {/* K150 Efsanevi Boss Katili — Tam Sıfırlama Onay Penceresi */}
      {k150BossModalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#160f19] border-2 border-amber-400/70 p-5 space-y-4 shadow-[0_0_40px_rgba(244,63,94,0.4)]">
            <div className="text-center space-y-1.5">
              <div className="text-xs font-bold tracking-widest uppercase text-amber-300">
                👑 Efsanevi K150 Bossu Devrildi!
              </div>
              <h3 className="font-display text-2xl font-bold text-stone-100">
                Boss Katili {(player.bossSlayerLevel ?? 0) + 1}
              </h3>
              <p className="text-xs text-stone-300 leading-relaxed">
                <strong className="text-rose-300">Uyanış dahil HER ŞEY sıfırlanacak</strong> (seviye, kat, eşyalar,
                materyaller, prestijler, uyanış seviyesi ve tüm dünya düğümleri). Karşılığında dünya kalıcı olarak
                yepyeni bir boyutta doğacak!
              </p>
            </div>
            <div className="rounded-xl bg-black/45 border border-amber-400/25 p-3 space-y-1.5 text-xs font-mono-tabular">
              <div className="flex justify-between">
                <span className="text-stone-400">Kalıcı Karakter Etiketi</span>
                <span className="text-amber-300 font-bold">
                  👑 Boss Katili {(player.bossSlayerLevel ?? 0) + 1}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">Dünya & Pasif Materyal Bonusu</span>
                <span className="text-emerald-300 font-bold">Uyanışın 10× Katı (Katlanır!)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">Tüm Savaş Gücü (Sald/Can/Zırh)</span>
                <span className="text-sky-300 font-bold">×3.5 Kalıcı Çarpan</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-400">Boss Hasarı · EXP · Saldırı Hızı</span>
                <span className="text-fuchsia-300 font-bold">+%120 · +%200 · +%35</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  setK150BossModalOpen(false);
                  setCombatPaused(false);
                }}
                className="min-h-[44px] rounded-lg bg-[#222836] hover:bg-[#2d3548] text-stone-200 text-xs font-semibold cursor-pointer"
              >
                Şimdi Değil (Devam Et)
              </button>
              <button
                onClick={handleTriggerBossSlayerReset}
                className="min-h-[44px] rounded-lg bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-stone-950 text-xs font-bold cursor-pointer"
              >
                Her Şeyi Sıfırla!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

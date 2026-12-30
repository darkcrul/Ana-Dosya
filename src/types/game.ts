import type { AscensionState } from '../data/ascensionSystems';

export type HeroClass =
  | 'warrior'
  | 'mage'
  | 'ninja'
  | 'paladin'
  | 'necromancer'
  | 'archer';

export type DifficultyMode =
  | 'torment'
  | 'torment_2'
  | 'torment_3'
  | 'torment_4'
  | 'torment_5'
  | 'torment_6'
  | 'custom';

export interface CustomDifficultyConfig {
  // Enemy & Combat
  hpMult: number;
  atkMult: number;
  armorMult: number;
  enemyAtkSpeedMult: number;
  bossPowerMult: number;
  killsPerFloor: number;
  walkSpeed: number;
  // Hero
  heroDamageMult: number;
  heroHpMult: number;
  heroArmorMult: number;
  heroAttackSpeedMult: number;
  // Economy & Loot
  expMult: number;
  goldMult: number;
  dropMult: number;
  rarityMult: number;
  matMult: number;
  stoneChanceMult: number;
  upgradeCostMult: number;
  bossExtraEssence: number;
  // Starting Bonuses (new game only)
  startingLevel: number;
  startingGold: number;
  startingFloor: number;
  startingStatPoints: number;
  startingSkillPoints: number;
}

export interface AstralLevels {
  damage: number;
  hp: number;
  critDmg: number;
  fortune: number;
}

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type EquipSlot =
  | 'weapon'
  | 'helmet'
  | 'armor'
  | 'boots'
  | 'ring1'
  | 'ring2'
  | 'necklace';

export type ItemSetId = 'shadow' | 'dragon' | 'star' | 'ironwall';

export type SubclassId =
  | 'blademaster'
  | 'ironwarden'
  | 'firelord'
  | 'stormsage'
  | 'shadowassassin'
  | 'poisonmaster'
  | 'crusader'
  | 'saint'
  | 'lich'
  | 'reaper'
  | 'sniper'
  | 'beastmaster';

export type RelicId =
  | 'crown'
  | 'hourglass'
  | 'malakor_heart'
  | 'shadow_fang'
  | 'dragon_scale'
  | 'astral_lens'
  | 'goblin_dice'
  | 'titan_core';

export type CurseId = 'frenzy' | 'noPotion' | 'armored';

export type ConstellationNodeId =
  | 'c_might'
  | 'c_crit'
  | 'c_boss'
  | 's_vital'
  | 's_aegis'
  | 's_leech'
  | 'f_exp'
  | 'f_gold'
  | 'f_drop';

export type PrimaryStatKey = 'str' | 'int' | 'agi' | 'vit';

export type CombatStatKey =
  | 'bonusDamagePct'
  | 'critChance'
  | 'critDamage'
  | 'attackSpeedPct'
  | 'skillDamagePct'
  | 'lifestealPct'
  | 'expBonusPct'
  | 'goldBonusPct'
  | 'itemDropPct'
  | 'armorFlat'
  | 'maxHpFlat'
  | 'dodgePct';

export type MaterialId =
  | 'ironOre'
  | 'arcaneDust'
  | 'shadowLeather'
  | 'enchantPowder'
  | 'ancientFragment';

export type SpecialAbilityId =
  | 'chainLightning'
  | 'vampireTouch'
  | 'armorPierce'
  | 'furyBurst'
  | 'goldRain'
  | 'frostNova'
  | 'shieldGuard'
  | 'critLightning'
  | 'doubleFifth';

export type PetId = 'fox' | 'owl' | 'dragon' | 'cat';

export type SpecialDungeonMode =
  | 'gold_cave'
  | 'stone_rift'
  | 'boss_rush'
  | 'endless_tower'
  | 'chaos_stone'
  | 'monster_stone'
  | 'weekly_rift'
  | 'world_boss'
  | 'endless_boss_rush';

export type EliteAffix = 'vampire' | 'shielded' | 'poison' | 'swift';

export type TacticId =
  | 'hunter'
  | 'vampire_soul'
  | 'storm_tempo'
  | 'iron_fortress'
  | 'fortune_seeker'
  | 'arcane_surge';

export type TitleId =
  | 'iron_will'
  | 'shadow_hunter'
  | 'time_bender'
  | 'tower_conqueror'
  | 'relic_keeper'
  | 'legend_party'
  | 'boss_slayer'
  | 'torment_lord';

export type DungeonDoorKind =
  | 'blacksmith'
  | 'altar'
  | 'merchant'
  | 'treasure'
  | 'cursed_loot'
  | 'blessing_shrine'
  | 'elite_hunt';

export interface DungeonDoorOption {
  id: string;
  kind: DungeonDoorKind;
  title: string;
  desc: string;
  costText?: string;
}

export type MarketOfferKind = 'stone' | 'item' | 'ticket' | 'fragment' | 'powder' | 'essence';

export interface BlackMarketOffer {
  id: string;
  kind: MarketOfferKind;
  label: string;
  desc: string;
  color: string;
  costGold: number;
  costMaterial?: MaterialId;
  costMaterialQty?: number;
  sold: boolean;
  stone?: Stone;
  item?: Item;
  qty?: number;
}

export interface SlotMasteryState {
  level: number;
  xp: number;
}

export type StoneKind =
  | 'ruby'        // Güç & Fazladan Hasar
  | 'sapphire'    // Zeka & Yetenek Hasarı
  | 'emerald'     // Çeviklik & Saldırı Hızı
  | 'diamond'     // Kritik Şansı & Kritik Hasar
  | 'bloodstone'  // Can Çalma & Maks Can
  | 'wisdom'      // EXP Bonusu (Prestij ile katlanır)
  | 'treasure'    // Altın Bonusu (Prestij ile katlanır)
  | 'rune'        // Ekipmana Özel Yetenek ekleyen Rün Taşı
  | 'hybrid';     // K7 Melez Kadim Taş

export type AspectId =
  | 'storm_call'
  | 'frost_breaker'
  | 'immortal_aegis'
  | 'vampire_night'
  | 'fury_surge'
  | 'dragon_heart'
  | 'golden_shower'
  | 'shadow_step'
  | 'rune_echo'
  | 'boss_executioner';

export type DragonStoneElement = 'ruby' | 'jade' | 'sapphire' | 'garnet' | 'diamond' | 'onyx';

export interface DragonStone {
  id: string;
  element: DragonStoneElement;
  tier: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12; // 0=İşlenmemiş .. 9=Kozmik .. 12=Tanrısal
}

export type BiologistQuestId =
  | 'orc_tooth'
  | 'curse_book'
  | 'demon_keepsake'
  | 'ice_marble'
  | 'zelkova_branch'
  | 'red_ghost_branch';

export interface BiologistState {
  stageIndex: number; // 0..5, 6=completed all
  delivered: number;
  collected: number;
  useExtract: boolean;
}

export interface SashState {
  grade: number; // 0..9 (Basit %5 .. Aşkın Sonsuzluk %55)
  plus?: number; // 0..15 Kuşak Geliştirme (+%2 emiş/seviye)
  absorbedItem: Item | null;
}

export type UniqueAccessoryId =
  | 'iron_neck'
  | 'ring_of_life'
  | 'ring_of_courage'
  | 'diamond_ring'
  | 'elf_belt'
  | 'spirit_earring';

export interface UniqueAccessoryItem {
  id: string;
  kind: UniqueAccessoryId;
  tier: 0 | 1 | 2 | 3 | 4; // 0=Old, 1=Normal, 2=+1, 3=+2, 4=+3
}

export interface ItemAffix {
  id: string;
  stat: CombatStatKey | PrimaryStatKey;
  value: number;
  isEfsun?: boolean;
  locked?: boolean;
  isGreater?: boolean; // Diablo 4 Greater Affix (★ +50% base roll)
}

export interface Stone {
  id: string;
  kind: StoneKind;
  tier: number; // 1..6 normal, 7+ Melez Kadim (sınırsız birleştirme)
  rarity: Rarity;
  name: string;
  stat?: CombatStatKey | PrimaryStatKey;
  statValue?: number;
  secondaryStat?: CombatStatKey;
  secondaryValue?: number;
  specialAbility?: SpecialAbilityId;
  blessLevel?: number; // 0..3 (+12% per level)
  runeLevel?: number; // 1..3 (Rune Evolution)
  hybridFrom?: [StoneKind, StoneKind];
}

export type RuneTypeId = 'war' | 'arcane' | 'crit' | 'titan' | 'slayer' | 'fortune';

export interface RuneItem {
  id: string;
  type: RuneTypeId;
  name: string;
  tier: number; // Sınırsız kademe (1, 2, 3, ...)
  polish: number; // Sınırsız parlatma (0, 1, 2, ...)
  rarity: Rarity;
}

export interface Item {
  id: string;
  name: string;
  slot: EquipSlot;
  heroClass: HeroClass;
  rarity: Rarity;
  itemLevel: number;
  upgradeLevel: number; // +0 to +15 classic, +16 to +30 Aşkın Dövme
  evolutionTier?: number; // 0 to 12 (0..5 Klasik, 6..8 Kadim, 9..11 İlahi, 12 Kozmik)
  honePity?: number; // 0..100 Dövme Enerjisi (%100'de sonraki +16..+30 denemesi kesin tutar)
  qualityPct?: number; // 70..120
  setId?: ItemSetId;
  baseAttack: number;
  baseArmor: number;
  baseHp: number;
  affixes: ItemAffix[];
  maxSockets: number;
  sockets: (Stone | null)[];
  sellPrice: number;
  locked?: boolean;
  masterworkLevel?: number; // Diablo 4 Masterworking 0..12
  masterworkCrits?: Record<string, number>; // affixId -> crit count (at Mw 4/8/12)
  imprintedAspect?: AspectId; // Diablo 4 Codex Aspect Imprint
  // Omega Gelişim Paketi
  corrupted?: boolean;
  corruptLabel?: string;
  lockedAffixIds?: string[];
  // V5 Transmog (appearance override)
  transmogId?: string | null;
  transmogName?: string | null;
  transmogColor?: string | null;
  // Aktif Oyun Paketi: Kademeli Eşya & Uyanan Eşya
  itemTier?: number; // 0=Temel, 1..30+ (Zindan Kademesine göre ölçeklenir)
  awakenGoal?: number; // Kaç boss kesince gizli pasif uyanır
  awakenKills?: number; // Bu eşya kuşanılıyken kesilen boss sayısı
  awakenedPerk?: ItemAwakenPerk;
}

export type ItemAwakenPerkId =
  | 'executioner'
  | 'shield_breaker'
  | 'crit_doom'
  | 'vampire_lord'
  | 'storm_touch'
  | 'fortune_hunter'
  | 'rune_echo'
  | 'immortal_core';

export interface ItemAwakenPerk {
  id: ItemAwakenPerkId;
  label: string;
  desc: string;
  color: string;
  bonus: {
    bonusDamagePct?: number;
    skillDamagePct?: number;
    critChance?: number;
    critDamage?: number;
    lifestealPct?: number;
    goldBonusPct?: number;
    itemDropPct?: number;
    expBonusPct?: number;
    maxHpPct?: number;
    bossDamagePct?: number;
  };
}

export type BossMechanicKind =
  | 'iron_carapace'
  | 'blood_frenzy'
  | 'element_ward'
  | 'spell_reflect';

export interface ActiveGateBuff {
  kind: 'cursed_loot' | 'blessing_shrine';
  label: string;
  expiresAt?: number;
  charges?: number;
}

export interface Chest {
  id: string;
  name: string;
  rarity: 'rare' | 'epic' | 'legendary';
  floorDropped: number;
}

export interface SkillNode {
  id: string;
  name: string;
  description: string;
  type: 'active' | 'passive';
  tier: 1 | 2 | 3 | 4;
  maxRank: number;
  cooldownSec?: number;
  manaCost?: number;
  requiredSkillId?: string;
  requiredLevel: number;
  color: string;
}

export interface HeroClassDef {
  id: HeroClass;
  name: string;
  title: string;
  description: string;
  portrait: string;
  primaryStat: PrimaryStatKey;
  baseStats: {
    hp: number;
    mp: number;
    attack: number;
    armor: number;
    attackSpeed: number; // attacks per sec
    critChance: number;
    critDamage: number;
    str: number;
    int: number;
    agi: number;
    vit: number;
  };
  slotNames: Record<EquipSlot, string[]>;
  skills: SkillNode[];
}

export interface ActiveSetBonus {
  id: string;
  label: string;
  kind: 'stat' | 'stone' | 'efsun';
  count: number; // e.g., 4/4 active, or 3/4 near-active preview
  active: boolean;
  bonusText: string;
  color: string;
}

export interface ComputedStats {
  maxHp: number;
  maxMp: number;
  attackPower: number;
  skillPower: number;
  armor: number;
  attackSpeed: number; // attacks per second
  critChance: number;  // %
  critDamage: number;  // % (e.g., 160 = 1.6x)
  lifestealPct: number;
  dodgePct: number;
  bonusDamagePct: number;
  skillDamagePct: number;
  expBonusPct: number;       // includes prestige multiplier on stones
  goldBonusPct: number;      // includes prestige multiplier on stones
  itemDropPct: number;       // bonus item drop chance %
  stoneExpRawPct: number;
  stoneGoldRawPct: number;
  prestigeBonusMultiplier: number;
  str: number;
  int: number;
  agi: number;
  vit: number;
  activeAbilities: SpecialAbilityId[];
  runeLevels: Partial<Record<SpecialAbilityId, number>>;
  bossDamagePct: number;
  setBonuses: ActiveSetBonus[];
  partySynergy: {
    distinctClasses: number;
    label: string;
    damagePct: number;
    expPct: number;
    goldPct: number;
    dropPct: number;
  };
  overcapCritDmg?: number;
  overcapMultiHitPct?: number;
  overcapDmgRedPct?: number;
  overcapBonusDmgPct?: number;
  overcapHpPct?: number;
  activeRuneResonances?: string[];
  spec2Totals?: Spec2CombatTotals;
  ascensionTotals?: AscensionCombatTotals;
}

export interface EnemyEntity {
  id: string;
  name: string;
  title?: string;
  isBoss: boolean;
  floor: number;
  hp: number;
  maxHp: number;
  attack: number;
  armor: number;
  attackCooldown: number;
  maxAttackCooldown: number;
  color: string;
  kind: 'goblin' | 'skeleton' | 'orc' | 'wraith' | 'golem' | 'demon' | 'dragon' | 'boss';
  x: number; // 0..100 normalized arena horizontal position
  hitFlash: number;
  bleedStacks: number;
  frozenTimer: number;
  attackCount?: number;
  chargingSpecial?: boolean;
  variant?: 'normal' | 'goblin' | 'elite';
  eliteAffix?: EliteAffix;
  shield?: number;
  maxShield?: number;
  bossEnraged?: boolean;
  bossPhase2?: boolean;
  fleeTimer?: number;
  adaptiveMult?: number;
  // V5 Boss Stagger / Break bar
  stagger?: number;
  maxStagger?: number;
  staggeredUntil?: number;
  // Aktif Oyun Paketi: Build Kırıcı Boss Mekaniği & Kırılma Ödülü
  bossMechanic?: BossMechanicKind;
  mechanicProgress?: number; // iron_carapace break counter
  mechanicDisabledUntil?: number; // timestamp when broken/suppressed
  interruptRewarded?: boolean;
  cursedBoss?: boolean;
  // K150/K200/K300/K500/K1000 Efsanevi Boss fazlı özel saldırılar
  k150Phase?: 1 | 2 | 3 | 4;
  k150SpecialName?: string;
  k150SpecialTimer?: number;
  milestoneTier?: 150 | 200 | 300 | 500 | 1000;
  milestoneMechanicName?: string;
}

export interface CombatText {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  isCrit?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  createdAt: number;
}

export interface PrestigeBadge {
  level: number;
  name: string;
  title: string;
  bonusSummary: string;
  accentColor: string;
}

export interface GoldTrainingLevels {
  bonusDamagePct: number;
  critChance: number;
  critDamage: number;
  attackSpeedPct: number;
  skillDamagePct: number;
  lifestealPct: number;
  maxHpFlat: number;
  armorFlat: number;
}

export interface PartyMember {
  id: string;
  name: string;
  heroClass: HeroClass;
  level: number;
  exp: number;
  expToNext: number;
  statPoints: number;
  skillPoints: number;
  allocatedStats: Record<PrimaryStatKey, number>;
  skillRanks: Record<string, number>;
  skillMastery: Record<string, number>;
  equipment: Record<EquipSlot, Item | null>;
  inventory: Item[];
  autoManage: boolean;
  rank?: number; // 0=Acemi, 1=Çırak, 2=Usta, 3=Efsane
  formation?: 'front' | 'back';
}

export type BountyQuestKind = 'kills' | 'bosses' | 'fuse' | 'upgrade' | 'elites';

export interface BountyQuest {
  id: string;
  kind: BountyQuestKind;
  title: string;
  target: number;
  progress: number;
  rewardGold: number;
  rewardPowder: number;
  rewardFragment: number;
  rewardEssence: number;
  rewardTickets: number;
}

export interface PlayerRecords {
  maxCritHit: number;
  totalElitesKilled: number;
  totalGoblinsKilled: number;
  fastestPrestige1Sec: number | null;
  highestDps: number;
  bestEndlessBossRushWave?: number;
  totalEndlessBossRushKills?: number;
}

export interface OfflineRewardSummary {
  elapsedSec: number;
  gold: number;
  exp: number;
  ironOre: number;
  enchantPowder: number;
  ancientFragment: number;
  // V4 enriched report
  arcaneDust?: number;
  corDraconis?: number;
  estimatedKills?: number;
  estimatedBosses?: number;
  caravanReadyCount?: number;
  reserveExpGained?: number;
  offlineCapHours?: number;
  runeShards?: number;
}

export interface PlayerProgress {
  heroClass: HeroClass;
  level: number;
  exp: number;
  expToNext: number;
  gold: number;
  statPoints: number;
  skillPoints: number;
  allocatedStats: Record<PrimaryStatKey, number>;
  training: GoldTrainingLevels;
  skillRanks: Record<string, number>;
  skillMastery?: Record<string, number>; // 0=normal, 1=Master(M), 2=Grand Master(G), 3=Perfect Master(P)
  equipment: Record<EquipSlot, Item | null>;
  inventory: Item[];
  stones: Stone[];
  chests: Chest[];
  materials: Record<MaterialId, number>;
  currentFloor: number;
  highestFloor: number;
  floorKillCount: number;
  floorTargetKills: number;
  autoAdvance: boolean;
  autoSkill: boolean;
  pauseAfterBoss?: boolean;
  prestige: number;
  badges: PrestigeBadge[];
  charPrestige?: number;
  charBadges?: PrestigeBadge[];
  totalKills: number;
  totalBossKills: number;
  soundEnabled: boolean;
  autoLootMode?: 'off' | 'sell' | 'salvage';
  autoLootMaxRarity?: Rarity;
  claimedAchievements?: string[];
  potionLevel?: number;
  autoPotion?: boolean;
  party?: PartyMember[];
  playerName?: string;
  difficulty?: DifficultyMode;
  customDifficulty?: CustomDifficultyConfig;
  astralEssence?: number;
  astralLevels?: AstralLevels;
  talismans?: Partial<Record<TalismanId, number>>;
  talismanPrestige?: Partial<Record<TalismanId, number>>;
  sebnemler?: Partial<Record<SebnemId, number>>;
  sebnemPrestige?: Partial<Record<SebnemId, number>>;
  combatSpeed?: 1 | 1.5 | 2;
  activePetId?: PetId | null;
  pets?: Partial<Record<PetId, number>>;
  dungeonTickets?: number;
  lastTicketRegenAt?: number;
  bountyQuests?: BountyQuest[];
  loadouts?: {
    farm?: Partial<Record<EquipSlot, string>>;
    boss?: Partial<Record<EquipSlot, string>>;
  };
  records?: PlayerRecords;
  runStartedAt?: number;
  lastSavedAt?: number;
  bestiary?: Record<string, number>;
  relics?: RelicId[];
  starPoints?: number;
  constellation?: Partial<Record<ConstellationNodeId, number>>;
  subclass?: SubclassId | null;
  activeCurses?: CurseId[];
  grantedStarMilestones?: string[];
  // Grand Systems (10 new deep systems)
  towerFloor?: number;
  highestTowerFloor?: number;
  slotMastery?: Partial<Record<EquipSlot, SlotMasteryState>>;
  pendingDoors?: DungeonDoorOption[];
  blackMarket?: {
    refreshesAt: number;
    offers: BlackMarketOffer[];
  };
  activeTactics?: TacticId[];
  petGearLevels?: Partial<Record<PetId, number>>;
  partyBondXp?: number;
  partyBondLevel?: number;
  unlockedTitles?: TitleId[];
  activeTitle?: TitleId | null;
  // Metin2 / Knight Online / Diablo 4 Crossover Pack
  biologist?: BiologistState;
  biologistExtracts?: number;
  corDraconis?: number;
  dragonStones?: DragonStone[];
  equippedDragonStones?: Partial<Record<DragonStoneElement, DragonStone | null>>;
  dragonWheelActive?: boolean;
  dragonWheelEnergySec?: number;
  sash?: SashState;
  uniqueAccessories?: UniqueAccessoryItem[];
  equippedUniqueIds?: string[];
  unlockedAspects?: Partial<Record<AspectId, number>>;
  chaosKillCounter?: number;
  chaosStoneReady?: boolean;
  monsterStones?: number;
  // V2 Update fields
  lootFilter?: LootFilterConfig;
  buildPresets?: BuildPreset[];
  worldBossBestDmg?: number;
  worldBossBestTier?: string | null;
  worldBossHistory?: Array<{ dmg: number; tier: string; at: number }>;
  weeklyBestWave?: number;
  weeklyWeekKey?: string;
  // V2.5 Update fields
  dailyGoals?: DailyGoalsState;
  seenSetIds?: string[];
  // V3.0 Update fields
  equippedWingId?: string | null;
  equippedAuraId?: string | null;
  unlockedCosmetics?: string[];
  seasonPass?: SeasonPassState;
  pvp?: PvpProfileState;
  guildId?: string | null;
  guildName?: string | null;
  guildClaimedWeekKey?: string | null;
  guildRaidLastHitAt?: number;
  // V4.0 Offline Empire Update fields
  town?: TownState;
  actReputation?: Record<string, number>;
  forgeEssence?: number;
  abyssShards?: number;
  abyssBestRoom?: number;
  abyssRelics?: Record<string, number>;
  offlineArenaDefeated?: string[];
  waveSurvivalBest?: number;
  petGear?: PetGearState;
  petFusions?: string[];
  autoRules?: AutoRulesState;
  // Omega Gelişim Paketi
  omega?: OmegaState;
  // V5 Efsanevi Paket
  legacyClassId?: HeroClass | null;
  transmogCollection?: TransmogEntry[];
  activeShadowMerc?: ActiveShadowMerc | null;
  extractionState?: ExtractionRunState | null;
  blackMarketV5?: BlackMarketV5State | null;
  weeklyRankClaimedKey?: string | null;
  autoUltimate?: boolean;
  lastBossFailFloor?: number | null;
  dungeonTier?: number; // 0=Normal, 1..∞=Sınırsız Kademe Zorluğu (on-demand scaling)
  // Sınırsız Çanta / Taş Slotu, Değerli Envanter (Kasa), Ana Şalter & Kadim Rün Sistemi
  inventoryBonusSlots?: number;
  stoneBagBonusSlots?: number;
  vault?: Item[];
  autoVaultEnabled?: boolean;
  autoVaultMinTier?: number; // 0=Tümü, 10/20/25/30=min Kademe, -1=Takılı kademe+
  bulkAutoEnabled?: boolean;
  runeShards?: number;
  runes?: RuneItem[];
  equippedRuneIds?: string[];
  autoTierPush?: boolean;
  // Uzmanlık 2.0 – Gelişmiş Karakter Yetenek Ağacı Sistemi
  spec2?: Spec2State;
  // Yükseliş 3.0 – 6 Yeni Gelişim Sistemi
  ascension?: AscensionState;
  // Aktif Oyun Paketi: Boss Sonrası Kapı Etkisi
  activeGateBuff?: ActiveGateBuff | null;
  // Sınıfa özel aktif savaş duruşu
  activeStance?: 'aggressive' | 'balanced' | 'defensive';
  // Efsanevi 5'li Paket (Taş Oyma, Atlas, Relic, Pet Rolü, Legion, Günlük, Failstack)
  legendary?: import('../data/legendarySystems').LegendarySystemsState;
  // Metin Arenası (1..100 yığın, seviye ve ganimet odağı)
  metinArena?: import('../data/metinArena').MetinArenaState;
  // Ejderha Çarkı Yuva Geliştirme (+0..+15)
  dragonWheelPlus?: Partial<Record<DragonStoneElement, number>>;
  // Yeniden Uyanış (Dünyayı Değiştiren Tam Sıfırlama Sistemi)
  reawakening?: import('../data/reawakening').ReawakeningState;
  // K150 Efsanevi Boss Katili (1, 2, 3...) — her şey dahil uyanışı sıfırlayan kalıcı dünya unvanı
  bossSlayerLevel?: number;
  k150BossDefeated?: boolean;
  bossSlayerPoints?: number;
  bossSlayerNodes?: Partial<Record<import('../data/bossSlayerShop').BossSlayerNodeId, number>>;
  // Merkezi otomasyon tercihi: Yeni düşen daha güçlü eşyaları otomatik kuşan
  autoEquipBest?: boolean;
}

export interface TransmogEntry {
  id: string;
  slot: EquipSlot;
  name: string;
  rarity: Rarity;
  color: string;
}

export interface ActiveShadowMerc {
  userId: string;
  displayName: string;
  heroClass: HeroClass;
  level: number;
  powerScore: number;
  atkBonusPct: number;
  hpBonusPct: number;
  expiresAt: number;
}

export interface ExtractionRunState {
  active: boolean;
  depth: number;
  bankedGold: number;
  bankedPowder: number;
  bankedFragments: number;
  bankedCor: number;
  bankedChests: number;
  bestDepth: number;
  startedAt: number;
}

export interface BlackMarketV5Offer {
  id: string;
  label: string;
  desc: string;
  kind: 'cor' | 'fragment' | 'powder' | 'extract' | 'monster_stone' | 'mystery_box' | 'mythic_essence';
  qty: number;
  costGold: number;
  sold: boolean;
  color: string;
}

export interface BlackMarketV5State {
  windowId: number;
  expiresAt: number;
  offers: BlackMarketV5Offer[];
}

export type ParagonBranchId = 'destruction' | 'bastion' | 'fortune' | 'mastery';

export type TriggerRuneId =
  | 'chain_lightning'
  | 'emergency_aegis'
  | 'boss_opener'
  | 'crit_echo'
  | 'vampiric_surge'
  | 'execute_seal'
  | 'frost_nova'
  | 'meteor_proc';

export type MutatorId =
  | 'blood_haste'
  | 'iron_shell'
  | 'greedy_depths'
  | 'rune_storm'
  | 'boss_wrath'
  | 'double_elite';

export interface OmegaState {
  paragonPoints: number;
  paragonXp: number;
  paragonNodes: Record<string, number>;
  gemEssence: number;
  gemMasteryLevel: number;
  codexCounts: Record<string, number>;
  skillRunes: Record<string, 0 | 1 | 2>;
  activeTriggerRunes: TriggerRuneId[];
  affixLockStones: number;
  corruptSeals: number;
  claimedJournalIds: string[];
  contractProgress: Record<string, number>;
  contractCompletions: Record<string, number>;
  activeMutators: MutatorId[];
  classLegacyPoints: Record<string, number>;
  corruptCount: number;
  rerollCount: number;
  gemMeltCount: number;
  totalAdaptiveKills: number;
}

export type TownBuildingId =
  | 'mine'
  | 'alchemy_lab'
  | 'training_ground'
  | 'caravan'
  | 'treasury';

export interface CaravanExpedition {
  id: string;
  tierId: 'short' | 'medium' | 'long';
  startedAt: number;
  endsAt: number;
  label: string;
}

export interface TownState {
  buildings: Record<TownBuildingId, number>;
  lastCollectedAt: number;
  expeditions: CaravanExpedition[];
}

export interface PetGearState {
  collarLevel: number;
  clawLevel: number;
}

export interface AutoRulesState {
  autoPotionOnBossHpPct: number; // 0 = disabled, else 1..90
  autoFilterBagPct: number; // 0 = disabled, else 70..95
  autoRetreatOnDeath: boolean;
  retreatUntilAt?: number;
  // V5 Oto-Beyin 2.0
  autoFuseStones?: boolean;
  autoPolishGear?: boolean;
  retreatLowHpPct?: number; // 0 = off, else 15..45 (e.g. 25)
  farmPrevFloorOnBossFail?: boolean;
  farmPrevFloorMinutes?: number;
  // Auto-Brain 3.0 & Ultra Performans
  autoParagonBalanced?: boolean;
  autoCorProcess?: boolean;
  autoUpgradeTalisman?: boolean;
  autoDeliverBiologist?: boolean;
  ultraPerfMode?: boolean;
}

export interface SeasonPassState {
  seasonId: string;
  xp: number;
  claimedTiers: number[];
}

export interface PvpProfileState {
  rating: number;
  wins: number;
  losses: number;
  lastPublishedAt?: number;
  totalDuels: number;
}

export interface DailyGoalsState {
  dateKey: string;
  kills: number;
  bosses: number;
  upgrades: number;
  claimed: string[];
  streak: number;
}

export interface LootFilterConfig {
  enabled: boolean;
  action: 'salvage' | 'sell';
  minKeepRarity: Rarity;
  keepSets: boolean;
  keepGreaterAffix: boolean;
  minKeepSockets: number; // 0 = off, 2..4
  minKeepQuality: number; // 0 = off, e.g. 105
  autoLockMythic: boolean;
  autoLockLegendary: boolean;
  keepIfUpgrade?: boolean;
  keepIfPotentialUpgrade?: boolean;
  keepMinItemTier?: number; // 0 = off, 60 / 120 / 200 / 250
  autoLockMinItemTier?: number; // 0 = off, 60 / 120 / 200 / 250
}

export interface BuildPreset {
  id: string;
  name: string;
  equipmentIds: Partial<Record<EquipSlot, string>>;
  skillRanks: Record<string, number>;
  skillMastery?: Record<string, number>;
  activeTactics?: TacticId[];
  activeCurses?: CurseId[];
  activePetId?: PetId | null;
  activeTitle?: TitleId | null;
  savedAt: number;
}

export type TalismanId = 'fire' | 'ice' | 'earth' | 'wind' | 'lightning' | 'dark';

export type SebnemId = 'red' | 'pink' | 'yellow' | 'green' | 'blue' | 'white';

export type PauseReason = 'MANUAL' | 'POST_BOSS' | 'DEATH' | null;

export type GameScreen = 'TITLE_MENU' | 'PLAYING';

export type WorkspaceTab =
  | 'character'
  | 'skills'
  | 'party'
  | 'inventory'
  | 'blacksmith'
  | 'stones'
  | 'prestige';

// ============================================================
// UZMANLIK 2.0 – GELİŞMİŞ KARAKTER YETENEK AĞACI TİPLERİ
// ============================================================
export type Spec2BranchId =
  | 'w_berserker'
  | 'w_guardian'
  | 'w_weaponmaster'
  | 'm_pyromancer'
  | 'm_frostweaver'
  | 'm_arcanist'
  | 'n_assassin'
  | 'n_venomancer'
  | 'n_bladedancer'
  | 'p_retributor'
  | 'p_templar'
  | 'p_inquisitor'
  | 'ne_soulreaper'
  | 'ne_summoner'
  | 'ne_plaguebearer'
  | 'a_sharpshooter'
  | 'a_ranger'
  | 'a_trapmaster';

export type Spec2NodeKind = 'basic' | 'advanced' | 'major' | 'ultimate';

export type Spec2StatKey =
  | 'atkPct'
  | 'skillPct'
  | 'hpPct'
  | 'armorFlat'
  | 'armorPct'
  | 'critChance'
  | 'critDamage'
  | 'atkSpdPct'
  | 'lifestealPct'
  | 'dodgePct'
  | 'bossDmgPct'
  | 'bonusDmgPct'
  | 'skillDmgPct'
  | 'cdrPct'
  | 'ultChargePct'
  | 'elemDmgPct'
  | 'armorPenPct'
  | 'counterPct'
  | 'hpRegenPct'
  | 'lowHpDefPct'
  | 'lowHpDmgPct'
  | 'onKillAtkPct'
  | 'critEchoPct'
  | 'multiHitPct'
  | 'executeDmgPct'
  | 'goldPct'
  | 'expPct'
  | 'dropPct'
  | 'ultDmgPct';

export interface Spec2NodeEffect {
  key: Spec2StatKey;
  perRank: number;
}

export interface Spec2NodeDef {
  id: string;
  branchId: Spec2BranchId;
  kind: Spec2NodeKind;
  name: string;
  desc: string;
  tier: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  col: number; // 0..5 layout column
  maxRank: number; // 10 basic, 5 advanced, 3 major, 1 ultimate
  reqNodeIds: string[];
  reqLevel: number;
  reqSpecLevel: number;
  reqBossKills: number;
  costPointsPerRank: number;
  costPowder: number;
  costFragments: number;
  effects: Spec2NodeEffect[];
  mechanicTag?: string;
}

export interface Spec2ActiveSkillDef {
  id: string;
  branchId: Spec2BranchId;
  name: string;
  desc: string;
  kind: 'damage' | 'defense' | 'support' | 'status' | 'ultimate_synergy';
  color: string;
  cooldownSec: number;
  reqInvestedRanks: number;
  dmgMult: number;
  usesSkillPower?: boolean;
  healPct?: number;
  shieldPct?: number;
  freezeSec?: number;
  bleedStacks?: number;
  ultChargeGain?: number;
  buffDurationSec?: number;
  buffDmgPct?: number;
  buffAtkSpdPct?: number;
  staggerPct?: number;
}

export interface Spec2BranchDef {
  id: Spec2BranchId;
  heroClass: HeroClass;
  name: string;
  subtitle: string;
  desc: string;
  playstyle: string;
  color: string;
  accentColor: string;
  cosmeticTitle: string;
  nodes: Spec2NodeDef[];
  activeSkills: Spec2ActiveSkillDef[];
  recommendedPaths: {
    balanced: string[];
    boss: string[];
    farm: string[];
  };
}

export type Spec2AutoMode = 'off' | 'balanced' | 'boss' | 'farm';

export interface Spec2Template {
  id: string;
  name: string;
  branchId: Spec2BranchId;
  ranks: Record<string, number>;
  equippedActiveIds: string[];
  savedAt: number;
}

export interface Spec2State {
  activeBranchId: Spec2BranchId | null;
  specPoints: number;
  totalEarnedPoints: number;
  specLevel: number;
  specXp: number;
  nodeRanks: Record<string, number>;
  equippedActiveIds: string[];
  prestige: Partial<Record<Spec2BranchId, number>>;
  totalPrestige: number;
  unlockedCosmetics: string[];
  templates: Spec2Template[];
  autoAllocateMode: Spec2AutoMode;
  autoEquipActives: boolean;
  grantedMilestones: string[];
  claimedQuests: string[];
  specKills: number;
  specBossKills: number;
  specCrits: number;
  specSpecialClears: number;
  infiniteMastery?: Partial<Record<'might' | 'skill' | 'vital' | 'fortune', number>>;
}

export interface Spec2CombatTotals {
  activeBranchId: Spec2BranchId | null;
  branchName: string;
  branchPrestige: number;
  totalPrestige: number;
  investedRanks: number;
  atkPct: number;
  skillPct: number;
  hpPct: number;
  armorFlat: number;
  armorPct: number;
  critChance: number;
  critDamage: number;
  atkSpdPct: number;
  lifestealPct: number;
  dodgePct: number;
  bossDmgPct: number;
  bonusDmgPct: number;
  skillDmgPct: number;
  cdrPct: number;
  ultChargePct: number;
  elemDmgPct: number;
  armorPenPct: number;
  counterPct: number;
  hpRegenPct: number;
  lowHpDefPct: number;
  lowHpDmgPct: number;
  onKillAtkPct: number;
  critEchoPct: number;
  multiHitPct: number;
  executeDmgPct: number;
  goldPct: number;
  expPct: number;
  dropPct: number;
  ultDmgPct: number;
  ultimateUnlocked: boolean;
  ultimateName: string;
  ultimateMechanicTag: string;
}

export interface AscensionCombatTotals {
  bonusDmgPct: number;
  skillDmgPct: number;
  atkPct: number;
  hpPct: number;
  armorPct: number;
  critChance: number;
  critDamage: number;
  atkSpdPct: number;
  lifestealPct: number;
  bossDmgPct: number;
  goldPct: number;
  expPct: number;
  dropPct: number;
  firstStrikePct: number;
  activeReactionName: string | null;
  activeReactionColor: string | null;
  activeReactionProcText: string | null;
  activeReactionProcChance: number;
  activeReactionProcMult: number;
  egoLevel: number;
  egoName: string;
  egoColor: string;
  egoCharge: number;
  egoBurstActive: boolean;
  egoBurstRemainingSec: number;
  activeMountName: string | null;
  activeMountColor: string | null;
  claimedZoneCount: number;
  readyConquestCount: number;
  soulEssence: number;
}

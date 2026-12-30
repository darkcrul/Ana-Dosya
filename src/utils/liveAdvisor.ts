import {
  ASPECT_IMPRINT_GOLD,
  ASPECT_IMPRINT_POWDER,
  ASPECT_ORDER,
  BIOLOGIST_QUESTS,
  computeDragonWheelBonuses,
  DRAGON_ELEMENTS,
  getMasterworkCost,
  getUniqueMergeCostGold,
  SASH_GRADES,
  TIME_ELIXIR_GOLD_COST,
} from '../data/crossoverSystems';
import {
  ALL_EQUIP_SLOTS,
  canSynthesizeHybrid,
  CONSTELLATION_NODES,
  SUBCLASS_UNLOCK_LEVEL,
} from '../data/deepSystems';
import { SLOT_LABELS } from '../data/itemsAndStones';
import {
  canSpendAnySkillPoint,
  ensureOmegaState,
  getGemMasteryCost,
  HUNTING_CONTRACTS,
  JOURNAL_MILESTONES,
} from '../data/omegaSystems';
import {
  computeRuneTotals,
  computeSaveSizeKb,
  getActiveRuneResonances,
  getBagExpansionCost,
  getPlayerMaxInventory,
  getPlayerMaxStones,
  getRuneCraftCost,
  getRunePolishCost,
  getRuneUpgradeTierCost,
  isVaultWorthyItem,
  MAX_EQUIPPED_RUNES,
} from '../data/runeAndCraftSystems';
import { formatBigNum, formatCompactMult, getDungeonTierMults } from '../data/v5Systems';
import { SPEC2_BRANCHES, SPEC2_QUESTS } from '../data/spec2System';
import { ensureSpec2State, getSpec2QuestProgress } from './spec2Engine';
import { ComputedStats, EquipSlot, PlayerProgress, RuneTypeId } from '../types/game';
import type { AscensionTab } from '../data/ascensionSystems';
import { getPartyRecruitCost } from './statsEngine';

export type GuidePriority = 'critical' | 'high' | 'medium' | 'opportunity';

export type GuideWorkspaceTab =
  | 'character'
  | 'skills'
  | 'party'
  | 'inventory'
  | 'blacksmith'
  | 'stones'
  | 'prestige';

export type OmegaGuideTab =
  | 'paragon'
  | 'item_lab'
  | 'stones_runes'
  | 'skills_party'
  | 'journal'
  | 'contracts'
  | 'mutators';

export type GuideTarget =
  | {
      kind: 'workspace';
      tab: GuideWorkspaceTab;
      subTab?: string;
      nestedTab?: string;
    }
  | { kind: 'special_modal' }
  | { kind: 'omega_modal'; tab?: OmegaGuideTab }
  | { kind: 'ascension_modal'; tab?: AscensionTab }
  | { kind: 'none' };

export interface GuideRecommendation {
  id: string;
  priority: GuidePriority;
  badge: string;
  title: string;
  reason: string;
  missingHint?: string;
  actionLabel: string;
  target: GuideTarget;
}

export interface ResourceShortageTip {
  id: string;
  resource: string;
  currentText: string;
  advice: string;
  actionLabel: string;
  target: GuideTarget;
  color: string;
}

export interface LiveSystemsSnapshot {
  dungeonTier: number;
  autoTierPush: boolean;
  tierRewardMultText: string;
  tierEnemyMultText: string;
  runesOwned: number;
  runesEquipped: number;
  maxRunes: number;
  runeShards: number;
  activeResonances: string[];
  runeAtkMultPct: number;
  runeSkillMultPct: number;
  runeHpMultPct: number;
  runeBossDmgPct: number;
  invUsed: number;
  invMax: number;
  vaultCount: number;
  vaultWorthyInBag: number;
  autoVaultEnabled: boolean;
  bulkAutoEnabled: boolean;
  stonesUsed: number;
  stonesMax: number;
  k6Count: number;
  hybridCount: number;
  readyK6Pairs: number;
  readyHybridPairs: number;
  lowTierStoneCount: number;
  overcap: { label: string; value: string; color: string }[];
  saveSizeKb: number;
}

export interface LiveAnalysisResult {
  items: GuideRecommendation[];
  resourceTips: ResourceShortageTip[];
  criticalCount: number;
  highCount: number;
  readinessPct: number;
  summaryText: string;
  systems: LiveSystemsSnapshot;
}

const PRIORITY_RANK: Record<GuidePriority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  opportunity: 3,
};

const CRAFT_LEG_COST = { gold: 2200, ironOre: 18, arcaneDust: 14, enchantPowder: 8, ancientFragment: 3 };
const CRAFT_MYTH_COST = { gold: 6500, ironOre: 30, arcaneDust: 24, enchantPowder: 15, ancientFragment: 8 };

export function runLiveAnalysis(
  player: PlayerProgress,
  stats: ComputedStats
): LiveAnalysisResult {
  const items: GuideRecommendation[] = [];
  const needGoldReasons: string[] = [];
  const needPowderReasons: string[] = [];
  const needFragReasons: string[] = [];
  const needDustReasons: string[] = [];
  const needStonesReasons: string[] = [];
  const needExtractReasons: string[] = [];
  const needRuneShardReasons: string[] = [];

  const tickets = player.dungeonTickets ?? 0;
  const gold = player.gold ?? 0;
  const mats = player.materials;
  const maxInv = getPlayerMaxInventory(player);
  const maxStones = getPlayerMaxStones(player);
  const dungeonTier = Math.max(0, Math.floor(player.dungeonTier ?? 0));
  const tierMults = getDungeonTierMults(dungeonTier);
  const equippedEntries = ALL_EQUIP_SLOTS.map((s) => ({ slot: s, item: player.equipment[s] }));
  const equippedItems = equippedEntries.filter(
    (x): x is { slot: EquipSlot; item: NonNullable<typeof x.item> } => x.item !== null
  );

  const fmt = (n: number) => (n >= 1_000_000 ? formatBigNum(n) : Math.max(0, Math.round(n)).toLocaleString('tr-TR'));

  // ------------------------------------------------------------------
  // 1. FREE UNSPENT POINTS
  // ------------------------------------------------------------------
  if (player.statPoints > 0) {
    items.push({
      id: 'stat_points',
      priority: 'critical',
      badge: 'KRİTİK',
      title: `${player.statPoints} Statü Puanı Boşta`,
      reason:
        stats.maxHp < player.level * 90
          ? 'Canın seviyene göre düşük; puanların bir kısmını VIT (dayanıklılık), kalanını ana hasar statına dağıt.'
          : 'Dağıtılmamış puanlar doğrudan saf güç ve hayatta kalma kaybı demek.',
      actionLabel: 'Statüye Git',
      target: { kind: 'workspace', tab: 'character', subTab: 'stats' },
    });
  }

  if (canSpendAnySkillPoint(player)) {
    items.push({
      id: 'skill_points',
      priority: 'critical',
      badge: 'KRİTİK',
      title: `${player.skillPoints} Yetenek Puanı Boşta`,
      reason: 'Açabileceğin aktif/pasif yetenek veya M/G/P ustalığı var; hemen dağıtıp DPS’ini katla.',
      actionLabel: 'Yeteneklere Git',
      target: { kind: 'workspace', tab: 'skills', subTab: 'classic' },
    });
  } else if (player.skillPoints > 0 && player.level >= 99) {
    items.push({
      id: 'convert_excess_skill_points',
      priority: 'high',
      badge: 'PARAGON',
      title: `${player.skillPoints} Fazla Yetenek Puanı → Paragon!`,
      reason: 'Tüm yeteneklerin maksimuma ulaştı! Boşa bekleyen puanlarını Omega Çarkında kalıcı Paragon Puanına çevirebilirsin.',
      actionLabel: 'Paragon’a Çevir',
      target: { kind: 'omega_modal', tab: 'paragon' },
    });
  }

  // Uzmanlık 2.0 unspent points & claimable quests
  const spec2 = ensureSpec2State(player);
  if (spec2.specPoints > 0) {
    const brName = spec2.activeBranchId ? SPEC2_BRANCHES[spec2.activeBranchId]?.name : 'Uzmanlık';
    const brMaxed = spec2.activeBranchId
      ? SPEC2_BRANCHES[spec2.activeBranchId].nodes.every(
          (n) => (spec2.nodeRanks[n.id] ?? 0) >= n.maxRank
        )
      : false;
    items.push({
      id: 'spec2_points',
      priority: brMaxed ? 'medium' : spec2.specPoints >= 5 ? 'critical' : 'high',
      badge: 'UZM 2.0',
      title: brMaxed
        ? `${spec2.specPoints} Fazla Uzm. Puanı → Sonsuz Ustalık`
        : `${spec2.specPoints} Uzmanlık 2.0 Puanı Boşta (${brName})`,
      reason: brMaxed
        ? `${brName} dalı tamamen dolu (29/29)! Fazla puanlarını Sonsuz Ustalığa yatır veya Paragon / Ruh Özü / Rün Özü’ne çevir.`
        : '29 düğümlü sınıf ağacında yeni pasif, büyük mekanik veya aktif yetenek açıp gücünü katla!',
      actionLabel: brMaxed ? 'Ustalığa Yatır' : 'Uzmanlığa Git',
      target: { kind: 'workspace', tab: 'skills', subTab: 'spec2' },
    });
  }
  const spec2Claimable = SPEC2_QUESTS.filter(
    (q) => !spec2.claimedQuests.includes(q.id) && getSpec2QuestProgress(spec2, player, q) >= q.target
  );
  if (spec2Claimable.length > 0) {
    items.push({
      id: 'spec2_quest_claim',
      priority: 'high',
      badge: 'UZM 2.0',
      title: `${spec2Claimable.length} Uzmanlık Görevi Ödüle Hazır`,
      reason: `İlk hazır: “${spec2Claimable[0].title}” — tek tıkla +${spec2Claimable[0].rewardPoints} Uzmanlık Puanı al!`,
      actionLabel: 'Görevlere Git',
      target: { kind: 'workspace', tab: 'skills', subTab: 'spec2' },
    });
  }

  const hasOpenConstellation = CONSTELLATION_NODES.some(
    (n) => (player.constellation?.[n.id] ?? 0) < n.maxLevel
  );
  if ((player.starPoints ?? 0) > 0 && hasOpenConstellation) {
    items.push({
      id: 'star_points',
      priority: 'critical',
      badge: 'KRİTİK',
      title: `${player.starPoints} Kalıcı Yıldız Puanı Boşta`,
      reason: 'Takımyıldız ağaçları prestij sonrası bile sende kalır! Önce Can Çalma / HP veya Boss Hasarına ver.',
      actionLabel: 'Yıldıza Git',
      target: { kind: 'workspace', tab: 'character', subTab: 'deep', nestedTab: 'constellation' },
    });
  }

  // Omega: High-value live recommendations
  const om = ensureOmegaState(player.omega);
  if (om.paragonPoints > 0) {
    items.push({
      id: 'omega_paragon_points',
      priority: 'critical',
      badge: 'OMEGA',
      title: `${om.paragonPoints} Paragon Puanı Boşta!`,
      reason: '4 yönlü Kadim Çark (Yıkım / Kale / Hazine / Ustalık) puanların kalıcı hesap çarpanını büyütür.',
      actionLabel: 'Paragon Çarkı',
      target: { kind: 'omega_modal', tab: 'paragon' },
    });
  }

  const claimableJournals = JOURNAL_MILESTONES.filter(
    (m) => !om.claimedJournalIds.includes(m.id) && m.progress(player) >= m.target
  );
  if (claimableJournals.length > 0) {
    items.push({
      id: 'omega_journal_claim',
      priority: 'critical',
      badge: 'ÖDÜL',
      title: `${claimableJournals.length} Günlük Hedefi Ödüle Hazır`,
      reason: `İlk hazır: “${claimableJournals[0].title}” — tek tıkla kalıcı bonus ve Paragon/Mühür al!`,
      actionLabel: 'Günlüğe Git',
      target: { kind: 'omega_modal', tab: 'journal' },
    });
  }

  const claimableContracts = HUNTING_CONTRACTS.filter(
    (c) => (om.contractProgress[c.id] ?? 0) >= c.target
  );
  if (claimableContracts.length > 0) {
    items.push({
      id: 'omega_contract_claim',
      priority: 'high',
      badge: 'KONTRAT',
      title: `${claimableContracts.length} Avcılık Kontratı Tamamlandı`,
      reason: 'Affix Kilitleme Taşı, Karanlık Mühür ve Taş Özü ödüllerini hemen teslim al!',
      actionLabel: 'Kontratlara Git',
      target: { kind: 'omega_modal', tab: 'contracts' },
    });
  }

  const gemCost = getGemMasteryCost(om.gemMasteryLevel);
  if (om.gemMasteryLevel < 100 && om.gemEssence >= gemCost) {
    items.push({
      id: 'omega_gem_mastery_up',
      priority: 'high',
      badge: 'TAŞ',
      title: `Taş Ustalığı Sv.${om.gemMasteryLevel + 1} Hazır!`,
      reason: `${fmt(om.gemEssence)} Taş Özün var; yükselterek tüm soketli taşların etkisini ve can/hasarını artır.`,
      actionLabel: 'Taş & Rün',
      target: { kind: 'omega_modal', tab: 'stones_runes' },
    });
  }

  if (om.activeTriggerRunes.length < 2) {
    items.push({
      id: 'omega_trigger_rune_empty',
      priority: 'high',
      badge: 'RÜN',
      title: `Aktif Tetiklenen Rün Yuvan Boş (${om.activeTriggerRunes.length}/2)`,
      reason: 'Yıldırım Zinciri, Acil Kalkan, İnfaz Mührü veya Meteor Çağı takarak ücretsiz savaş etkisi kazan!',
      actionLabel: 'Rün Seç',
      target: { kind: 'omega_modal', tab: 'stones_runes' },
    });
  }

  const uncorruptedWeapon = player.equipment.weapon && !player.equipment.weapon.corrupted;
  if (uncorruptedWeapon && om.corruptSeals > 0 && player.level >= 25 && (player.equipment.weapon?.rarity === 'legendary' || player.equipment.weapon?.rarity === 'mythic')) {
    items.push({
      id: 'omega_corrupt_weapon',
      priority: 'opportunity',
      badge: 'MÜHÜR',
      title: `${om.corruptSeals} Karanlık Mühür Kullanılmayı Bekliyor`,
      reason: `${player.equipment.weapon?.name} eşyasına mühür basıp +1 Soket veya +%28 Saldırı şansı yakalayabilirsin!`,
      actionLabel: 'İtem Lab’a Git',
      target: { kind: 'omega_modal', tab: 'item_lab' },
    });
  }

  // ------------------------------------------------------------------
  // 2. SUBCLASS UNLOCKED BUT NOT CHOSEN
  // ------------------------------------------------------------------
  if (
    !player.subclass &&
    (player.level >= SUBCLASS_UNLOCK_LEVEL || (player.charPrestige ?? 0) >= 1)
  ) {
    items.push({
      id: 'subclass',
      priority: 'critical',
      badge: 'KRİTİK',
      title: 'Sınıf Uzmanlığın Seçilmedi!',
      reason: `Sv.${SUBCLASS_UNLOCK_LEVEL} geçildi; uzmanlık seçmek sınıfına özel dev pasif ve savaş etkileri açar.`,
      actionLabel: 'Uzmanlığa Git',
      target: { kind: 'workspace', tab: 'character', subTab: 'deep', nestedTab: 'subclass' },
    });
  }

  // ------------------------------------------------------------------
  // 3. BIOLOGIST QUEST READY TO DELIVER
  // ------------------------------------------------------------------
  const bio = player.biologist ?? { stageIndex: 0, delivered: 0, collected: 0, useExtract: false };
  const activeBio = BIOLOGIST_QUESTS[bio.stageIndex];
  if (activeBio && bio.collected > 0) {
    const remainingNeeded = Math.max(0, activeBio.target - bio.delivered);
    const canFinish = bio.collected >= remainingNeeded;
    const extracts = player.biologistExtracts ?? 0;
    const isHardStage = bio.stageIndex >= 1;
    let missingHint: string | undefined;
    if (isHardStage && extracts === 0) {
      needExtractReasons.push(`${activeBio.itemName} şansını artırmak için Özüt lazım`);
      missingHint = 'Araştırmacı Özütün yok; Kaos Taşı’ndan bedava alabilir veya 15.000 Altına alabilirsin.';
    }
    items.push({
      id: 'biologist_deliver',
      priority: canFinish ? 'critical' : 'high',
      badge: canFinish ? 'KRİTİK' : 'YÜKSEK',
      title: `Biyolog: ${bio.collected} ${activeBio.itemName} Teslime Hazır`,
      reason: canFinish
        ? `Şu an teslim edersen görevi bitirip kalıcı ${activeBio.bonusText} kazanabilirsin!`
        : `Çantandaki parçaları vererek ${activeBio.bonusText} ödülüne yaklaş (${bio.delivered}/${activeBio.target}).`,
      missingHint,
      actionLabel: 'Biyoloğa Git',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'biologist' },
    });
  }

  // ------------------------------------------------------------------
  // 4. OUTDATED / MISSING GEAR
  // ------------------------------------------------------------------
  const emptySlots = equippedEntries.filter((x) => x.item === null);
  const veryOldGear = equippedItems.filter(({ item }) => player.level - item.itemLevel >= 12);
  if (emptySlots.length > 0) {
    items.push({
      id: 'empty_equip_slot',
      priority: 'critical',
      badge: 'KRİTİK',
      title: `${emptySlots.length} Boş Ekipman Yuvam Var`,
      reason: `Boş yuvalar: ${emptySlots.map((x) => SLOT_LABELS[x.slot]).join(', ')}. Hemen doldur!`,
      actionLabel: 'Çantaya Git',
      target: { kind: 'workspace', tab: 'inventory', subTab: 'bag' },
    });
  } else if (veryOldGear.length > 0) {
    const worst = [...veryOldGear].sort((a, b) => a.item.itemLevel - b.item.itemLevel);
    const hasCoreOld = worst.some((x) => x.slot === 'weapon' || x.slot === 'armor' || x.slot === 'helmet');
    const slotText = worst
      .slice(0, 4)
      .map((x) => `${SLOT_LABELS[x.slot]} (Sv.${x.item.itemLevel})`)
      .join(', ');
    const canCraftLeg =
      gold >= CRAFT_LEG_COST.gold &&
      mats.ironOre >= CRAFT_LEG_COST.ironOre &&
      mats.arcaneDust >= CRAFT_LEG_COST.arcaneDust &&
      mats.enchantPowder >= CRAFT_LEG_COST.enchantPowder &&
      mats.ancientFragment >= CRAFT_LEG_COST.ancientFragment;
    const canCraftMyth =
      gold >= CRAFT_MYTH_COST.gold &&
      mats.ironOre >= CRAFT_MYTH_COST.ironOre &&
      mats.arcaneDust >= CRAFT_MYTH_COST.arcaneDust &&
      mats.enchantPowder >= CRAFT_MYTH_COST.enchantPowder &&
      mats.ancientFragment >= CRAFT_MYTH_COST.ancientFragment;

    let missingHint: string | undefined;
    if (!canCraftLeg) {
      const misses: string[] = [];
      if (gold < CRAFT_LEG_COST.gold) {
        misses.push(`${fmt(CRAFT_LEG_COST.gold - gold)} Altın`);
        needGoldReasons.push('Ekipman üretimi');
      }
      if (mats.ancientFragment < CRAFT_LEG_COST.ancientFragment) {
        misses.push(`${CRAFT_LEG_COST.ancientFragment - mats.ancientFragment} Kadim Parça`);
        needFragReasons.push('Efsanevi/Mitik üretim');
      }
      if (mats.arcaneDust < CRAFT_LEG_COST.arcaneDust) {
        misses.push(`${CRAFT_LEG_COST.arcaneDust - mats.arcaneDust} Büyü Özü`);
        needDustReasons.push('Ekipman üretimi');
      }
      if (mats.enchantPowder < CRAFT_LEG_COST.enchantPowder) {
        misses.push(`${CRAFT_LEG_COST.enchantPowder - mats.enchantPowder} Efsun Tozu`);
        needPowderReasons.push('Ekipman üretimi');
      }
      if (misses.length > 0) missingHint = `Efsanevi üretim için eksik: ${misses.join(', ')}.`;
    }

    items.push({
      id: 'outdated_gear',
      priority: hasCoreOld ? 'critical' : 'high',
      badge: hasCoreOld ? 'KRİTİK' : 'YÜKSEK',
      title: `${veryOldGear.length} Eşyan Seviyenin Çok Altında`,
      reason: `Sv.${player.level} karakterde hâlâ ${slotText} takılı. ${
        canCraftMyth
          ? 'Malzemen hazır — hemen Mitik (Kadim) üretebilirsin!'
          : canCraftLeg
          ? 'Malzemen hazır — hemen Efsanevi üretebilirsin!'
          : 'Çantana bak veya üst katlarda/üretimde yenile.'
      }`,
      missingHint,
      actionLabel: canCraftLeg ? 'Üretime Git' : 'Çantaya Git',
      target: canCraftLeg
        ? { kind: 'workspace', tab: 'blacksmith', subTab: 'craft' }
        : { kind: 'workspace', tab: 'inventory', subTab: 'bag' },
    });
  }

  // ------------------------------------------------------------------
  // 5. EMPTY SOCKETS & FULL STONE BAG
  // ------------------------------------------------------------------
  const emptySocketCount = equippedItems.reduce(
    (sum, { item }) => sum + item.sockets.filter((s) => s === null).length,
    0
  );
  if (emptySocketCount > 0 && player.stones.length > 0) {
    items.push({
      id: 'empty_sockets',
      priority: emptySocketCount >= 3 ? 'critical' : 'high',
      badge: emptySocketCount >= 3 ? 'KRİTİK' : 'YÜKSEK',
      title: `${emptySocketCount} Boş Taş Yuvan Var (${player.stones.length} Taş Çantada)`,
      reason:
        player.stones.length >= 25
          ? 'Önce Taş Ocağında “Tümünü Birleştir” yap, sonra en güçlü taş/rünlerini boş yuvalara tak!'
          : 'Elindeki taşları takmak tek başına saldırı ve canını ciddi artırır.',
      actionLabel: player.stones.length >= 25 ? 'Taş Birleştir' : 'Taş Tak',
      target: {
        kind: 'workspace',
        tab: 'stones',
        subTab: player.stones.length >= 25 ? 'fuse' : 'socket',
      },
    });
  } else if (emptySocketCount >= 2 && player.stones.length === 0) {
    needStonesReasons.push(`${emptySocketCount} boş taş yuvan var`);
  }

  // ------------------------------------------------------------------
  // 6. UNIQUE ACCESSORIES (KO)
  // ------------------------------------------------------------------
  const allUniques = player.uniqueAccessories ?? [];
  const eqUniqueCount = (player.equippedUniqueIds ?? []).length;
  if (allUniques.length > 0 && eqUniqueCount < Math.min(2, allUniques.length)) {
    items.push({
      id: 'equip_unique',
      priority: 'critical',
      badge: 'KRİTİK',
      title: `Unique Takı Yuvan Boş (${eqUniqueCount}/2)`,
      reason: `Çantanda ${allUniques.length} Unique takı var ama takılı değil! En iyi 2 tanesini hemen tak.`,
      actionLabel: 'Unique Takıya Git',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'unique' },
    });
  }

  // Check mergeable unique triple
  const uniqueGroups = new Map<string, { count: number; tier: number }>();
  for (const u of allUniques) {
    if (u.tier >= 4) continue;
    const k = `${u.kind}_${u.tier}`;
    const prev = uniqueGroups.get(k);
    uniqueGroups.set(k, { count: (prev?.count ?? 0) + 1, tier: u.tier });
  }
  const mergeableUnique = Array.from(uniqueGroups.values()).find((g) => g.count >= 3);
  if (mergeableUnique) {
    const cost = getUniqueMergeCostGold(mergeableUnique.tier);
    const short = gold < cost;
    if (short) needGoldReasons.push(`Unique takı birleştirme (${fmt(cost)} A)`);
    items.push({
      id: 'merge_unique',
      priority: 'high',
      badge: 'YÜKSEK',
      title: 'Unique Takı 3’lü Birleştirme Hazır!',
      reason: 'Aynı türden 3 Unique takın birikmiş; üst kademeye (Normal/+1/+2/+3) yükseltebilirsin.',
      missingHint: short ? `Eksik: ${fmt(cost - gold)} Altın.` : undefined,
      actionLabel: 'Unique Takıya Git',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'unique' },
    });
  }

  // ------------------------------------------------------------------
  // 7. DRAGON STONE ALCHEMY (METİN2)
  // ------------------------------------------------------------------
  const cor = player.corDraconis ?? 0;
  const dw = player.equippedDragonStones ?? {};
  const dwBag = player.dragonStones ?? [];
  const energySec = player.dragonWheelEnergySec ?? 0;
  const dwBonus = computeDragonWheelBonuses(dw, player.dragonWheelActive, energySec);
  const canFillEmptySlot = DRAGON_ELEMENTS.some(
    (el) => !dw[el] && dwBag.some((s) => s.element === el)
  );
  const dsDupCount = new Map<string, number>();
  for (const ds of dwBag) {
    if (ds.tier >= 5) continue;
    const k = `${ds.element}_${ds.tier}`;
    dsDupCount.set(k, (dsDupCount.get(k) ?? 0) + 1);
  }
  const hasDragonFuse = Array.from(dsDupCount.values()).some((c) => c >= 2);

  if (canFillEmptySlot) {
    items.push({
      id: 'dragon_equip',
      priority: 'critical',
      badge: 'KRİTİK',
      title: 'Ejderha Çarkında Boş Yuvaya Hazır Taş Var!',
      reason: 'Çantandaki ejderha taşlarını boş yuvalara tak; 6/6 olunca dev set bonusu (+%18 Hasar/+%15 Can/+%25 Krit) açılır!',
      actionLabel: 'Simyaya Git',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'alchemy' },
    });
  } else if (cor >= 1) {
    items.push({
      id: 'cor_open',
      priority: 'high',
      badge: 'YÜKSEK',
      title: `${cor} Adet Cor Draconis Açılmayı Bekliyor`,
      reason: 'Açıp taşları birleştirerek çarkını 6/6 Ender/Antika/Efsanevi seviyesine çıkarabilirsin.',
      actionLabel: 'Cor Draconis Aç',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'alchemy' },
    });
  } else if (hasDragonFuse) {
    items.push({
      id: 'dragon_fuse',
      priority: 'medium',
      badge: 'ORTA',
      title: 'Ejderha Taşı Arındırma (Birleştirme) Hazır',
      reason: 'Aynı element ve kademeden 2 ejderha taşını bir üst kademeye arındırabilirsin.',
      actionLabel: 'Simyaya Git',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'alchemy' },
    });
  }

  if (dwBonus.equippedCount >= 2 && !player.dragonWheelActive && energySec > 0) {
    items.push({
      id: 'dragon_turn_on',
      priority: 'high',
      badge: 'YÜKSEK',
      title: 'Ejderha Taşı Çarkın KAPALI!',
      reason: `${dwBonus.equippedCount}/6 taş takılı ve ${Math.floor(energySec / 60)} dk enerjin var. Boss ve kulelerde çarkı AÇ!`,
      actionLabel: 'Çarkı Aç',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'alchemy' },
    });
  } else if (player.dragonWheelActive && energySec < 300) {
    const short = gold < TIME_ELIXIR_GOLD_COST;
    if (short) needGoldReasons.push(`Zaman Özütü (${fmt(TIME_ELIXIR_GOLD_COST)} A)`);
    items.push({
      id: 'dragon_energy_low',
      priority: 'high',
      badge: 'YÜKSEK',
      title: `Ejderha Çarkı Enerjisi Bitiyor (${Math.floor(energySec / 60)} dk)`,
      reason: 'Zaman Özütü ile doldurmazsan çark kapanır ve set bonusunu kaybedersin.',
      missingHint: short ? `Eksik: ${fmt(TIME_ELIXIR_GOLD_COST - gold)} Altın.` : undefined,
      actionLabel: 'Enerji Doldur',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'alchemy' },
    });
  }

  // ------------------------------------------------------------------
  // 8. CODEX ASPECT IMPRINTING (DIABLO 4)
  // ------------------------------------------------------------------
  const unlockedAspects = ASPECT_ORDER.filter((id) => (player.unlockedAspects?.[id] ?? 0) > 0);
  const imprintedCount = equippedItems.filter(({ item }) => Boolean(item.imprintedAspect)).length;
  if (unlockedAspects.length > 0 && imprintedCount < Math.min(3, equippedItems.length)) {
    const shortGold = gold < ASPECT_IMPRINT_GOLD;
    const shortPow = mats.enchantPowder < ASPECT_IMPRINT_POWDER;
    if (shortGold) needGoldReasons.push(`Aspect mühürleme (${fmt(ASPECT_IMPRINT_GOLD)} A)`);
    if (shortPow) needPowderReasons.push('Aspect mühürleme');
    const misses: string[] = [];
    if (shortGold) misses.push(`${fmt(ASPECT_IMPRINT_GOLD - gold)} Altın`);
    if (shortPow) misses.push(`${ASPECT_IMPRINT_POWDER - mats.enchantPowder} Efsun Tozu`);
    items.push({
      id: 'imprint_aspect',
      priority: imprintedCount === 0 ? 'critical' : 'high',
      badge: imprintedCount === 0 ? 'KRİTİK' : 'YÜKSEK',
      title: `Güç Kodeksi Açık (${unlockedAspects.length}/10) ama ${imprintedCount} Mühür Var`,
      reason: 'Açtığın güçlü Aspectleri (Ölümsüz Kalkan, Yıldırım Çağı, Vampir Gecesi vb.) silah ve zırhına mühürle!',
      missingHint: misses.length > 0 ? `1 mühür için eksik: ${misses.join(', ')}.` : undefined,
      actionLabel: 'Kodekse Git',
      target: { kind: 'workspace', tab: 'blacksmith', subTab: 'imprint' },
    });
  }

  // ------------------------------------------------------------------
  // 9. MASTERWORKING (DIABLO 4)
  // ------------------------------------------------------------------
  const bestWeapon = player.equipment.weapon;
  if (
    bestWeapon &&
    !bestWeapon.corrupted &&
    (bestWeapon.rarity === 'legendary' || bestWeapon.rarity === 'mythic') &&
    (bestWeapon.masterworkLevel ?? 0) < 4 &&
    player.level >= 35
  ) {
    const mw = bestWeapon.masterworkLevel ?? 0;
    const mwCost = getMasterworkCost(mw);
    const misses: string[] = [];
    if (gold < mwCost.gold) {
      misses.push(`${fmt(mwCost.gold - gold)} Altın`);
      needGoldReasons.push(`Ustalık geliştirme (${fmt(mwCost.gold)} A)`);
    }
    if (mats.enchantPowder < mwCost.enchantPowder) {
      misses.push(`${mwCost.enchantPowder - mats.enchantPowder} Toz`);
      needPowderReasons.push('Ustalık geliştirme');
    }
    if (mats.arcaneDust < mwCost.arcaneDust) {
      misses.push(`${mwCost.arcaneDust - mats.arcaneDust} Büyü Özü`);
      needDustReasons.push('Ustalık geliştirme');
    }
    if (mats.ancientFragment < mwCost.ancientFragment) {
      misses.push(`${mwCost.ancientFragment - mats.ancientFragment} Kadim Parça`);
      needFragReasons.push('Ustalık geliştirme');
    }
    items.push({
      id: 'masterwork_weapon',
      priority: 'high',
      badge: 'YÜKSEK',
      title: `Silahında Ustalık (Masterwork) ${mw}/12`,
      reason: `${bestWeapon.name} eşyasını en az 4/12’ye çıkarırsan ilk +%25 CRIT efsun patlamasını alırsın!`,
      missingHint: misses.length > 0 ? `Sonraki adım için eksik: ${misses.join(', ')}.` : undefined,
      actionLabel: 'Ustalığa Git',
      target: { kind: 'workspace', tab: 'blacksmith', subTab: 'masterwork' },
    });
  }

  // ------------------------------------------------------------------
  // 10. SASH SYSTEM (METİN2)
  // ------------------------------------------------------------------
  const sash = player.sash ?? { grade: 0, absorbedItem: null };
  if (!sash.absorbedItem && player.level >= 15) {
    items.push({
      id: 'sash_absorb',
      priority: 'high',
      badge: 'YÜKSEK',
      title: 'Omuz Kuşağın Boş (Emilen Eşya Yok)',
      reason: 'Çantandaki fazladan bir silah/zırhı kuşağa yedirerek stat ve efsunlarının bir kısmını kalıcı al.',
      actionLabel: 'Kuşağa Git',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'sash' },
    });
  } else if (sash.absorbedItem && player.level - sash.absorbedItem.itemLevel >= 20) {
    items.push({
      id: 'sash_upgrade_item',
      priority: 'medium',
      badge: 'ORTA',
      title: `Kuşaktaki Eşya Eski (Sv.${sash.absorbedItem.itemLevel})`,
      reason: `Daha yüksek seviyeli bir silah/zırh yedirerek %${SASH_GRADES[sash.grade]?.pct ?? 5} emişten çok daha fazla stat alırsın.`,
      actionLabel: 'Kuşağa Git',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'sash' },
    });
  }

  const nextSash = SASH_GRADES[sash.grade + 1];
  if (nextSash && player.level >= 20) {
    const canUp = gold >= nextSash.costGold && mats.enchantPowder >= nextSash.costPowder;
    if (canUp) {
      items.push({
        id: 'sash_grade_up',
        priority: 'medium',
        badge: 'ORTA',
        title: `Omuz Kuşağı → ${nextSash.name} (%${nextSash.pct}) Hazır`,
        reason: `Altın ve tozun yeterli! Kuşak emiş oranını kalıcı olarak %${nextSash.pct}’e yükseltebilirsin.`,
        actionLabel: 'Kuşağı Yükselt',
        target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'sash' },
      });
    }
  }

  // ------------------------------------------------------------------
  // 11. SPECIAL DUNGEONS: CHAOS STONE, MONSTER STONE, TOWER, TICKETS
  // ------------------------------------------------------------------
  if (player.chaosStoneReady) {
    items.push({
      id: 'chaos_ready',
      priority: 'critical',
      badge: 'KRİTİK',
      title: 'Kaos Taşı İstila HAZIR! (Ücretsiz)',
      reason: 'Garanti Old Unique Takı + 2 Cor Draconis + Araştırmacı Özütü seni bekliyor!',
      actionLabel: 'Özel Zindana Git',
      target: { kind: 'special_modal' },
    });
  }

  if ((player.monsterStones ?? 0) > 0) {
    items.push({
      id: 'monster_stone_ready',
      priority: 'high',
      badge: 'YÜKSEK',
      title: `${player.monsterStones} Adet Monster Stone Hazır`,
      reason: 'Biletsiz 4 dalgalık hızlı av; her taş garanti Old Unique Takı + Cor Draconis verir.',
      actionLabel: 'Özel Zindana Git',
      target: { kind: 'special_modal' },
    });
  }

  if ((player.highestTowerFloor ?? 0) + 10 < player.currentFloor) {
    items.push({
      id: 'tower_push',
      priority: 'high',
      badge: 'YÜKSEK',
      title: `Kadim Kule Rekorun Geride (Kat ${player.highestTowerFloor ?? 0})`,
      reason: `Normal katın ${player.currentFloor}; biletsiz kuleye tırmanarak kalıcı % Hasar ve % Can bonusunu büyüt!`,
      actionLabel: 'Kuleye Git',
      target: { kind: 'special_modal' },
    });
  }

  // ------------------------------------------------------------------
  // 12. CHESTS, PET, PARTY, TACTICS, TITLE, PRESTIGE, BAG
  // ------------------------------------------------------------------
  if (player.chests.length > 0) {
    items.push({
      id: 'open_chests',
      priority: 'high',
      badge: 'YÜKSEK',
      title: `${player.chests.length} Sandık Açılmayı Bekliyor`,
      reason: 'Sandıklardan yüksek nadirlikte eşya, malzeme ve sürpriz ödüller çıkar.',
      actionLabel: 'Sandıklara Git',
      target: { kind: 'workspace', tab: 'inventory', subTab: 'chests' },
    });
  }

  if (!player.activePetId) {
    items.push({
      id: 'select_pet',
      priority: 'high',
      badge: 'YÜKSEK',
      title: 'Aktif Petin Yok!',
      reason: 'Bir yoldaş pet seçip besleyerek ekstra hasar, altın, EXP ve savunma bonusları al.',
      actionLabel: 'Pet Seç',
      target: { kind: 'workspace', tab: 'character', subTab: 'pets' },
    });
  }

  const partyCount = player.party?.length ?? 0;
  if (partyCount === 0 && player.level >= 20) {
    const recruitCost = getPartyRecruitCost(0);
    const short = gold < recruitCost;
    if (short) needGoldReasons.push(`İlk grup yoldaşı (${fmt(recruitCost)} A)`);
    items.push({
      id: 'recruit_party',
      priority: 'medium',
      badge: 'ORTA',
      title: 'Grup Yoldaşın Yok (1/10)',
      reason: 'En az 1–2 yoldaş işe almak ekstra DPS ve boss eriten Birleşme Saldırısı (Bond Ultimate) açar.',
      missingHint: short ? `Eksik: ${fmt(recruitCost - gold)} Altın.` : undefined,
      actionLabel: 'Gruba Git',
      target: { kind: 'workspace', tab: 'party' },
    });
  }

  if ((player.activeTactics?.length ?? 0) === 0 && player.level >= 15) {
    items.push({
      id: 'pick_tactic',
      priority: 'medium',
      badge: 'ORTA',
      title: 'Aktif Taktik Seçilmedi',
      reason: 'Taktik çarkından oyun tarzına uygun bonusları aktif ederek ücretsiz güç kazan.',
      actionLabel: 'Taktiklere Git',
      target: { kind: 'workspace', tab: 'character', subTab: 'deep', nestedTab: 'tactics' },
    });
  }

  if ((player.unlockedTitles?.length ?? 0) > 0 && !player.activeTitle) {
    items.push({
      id: 'pick_title',
      priority: 'medium',
      badge: 'ORTA',
      title: 'Açık Ünvanın Takılı Değil',
      reason: 'Kazandığın ünvanlar ekstra pasif istatistik verir; hemen birini aktif et.',
      actionLabel: 'Ünvanlara Git',
      target: { kind: 'workspace', tab: 'character', subTab: 'deep', nestedTab: 'titles' },
    });
  }

  if (player.currentFloor < player.highestFloor) {
    items.push({
      id: 'push_floor',
      priority: 'opportunity',
      badge: 'FIRSAT',
      title: `En Yüksek Katına Dön (Kat ${player.currentFloor} → ${player.highestFloor})`,
      reason: 'Üst katlarda daha yüksek seviyeli eşya, daha çok Altın, EXP ve Biyolog parçası düşer.',
      actionLabel: 'Arenaya Dön',
      target: { kind: 'none' },
    });
  }

  if (player.level >= 99 && (player.charPrestige ?? 0) < 99) {
    items.push({
      id: 'char_prestige_ready',
      priority: 'opportunity',
      badge: 'PRESTİJ',
      title: 'Karakter Prestiji (KP) Hazır!',
      reason: 'Sv.99’dasın! İstersen Omega hedeflerini bitirip KP atarak kalıcı çarpanlarını katlayabilirsin.',
      actionLabel: 'Prestije Git',
      target: { kind: 'workspace', tab: 'prestige' },
    });
  } else if (player.highestFloor >= 100 && player.level < 99) {
    items.push({
      id: 'dungeon_prestige_ready',
      priority: 'opportunity',
      badge: 'FIRSAT',
      title: 'Kat 100 Açık — Zindan Prestiji (ZP) Yakın!',
      reason: 'Kat 100 bossunu devirdikten sonra ZP atarak çok daha büyük ödül çarpanlarına geçebilirsin.',
      actionLabel: 'Prestije Git',
      target: { kind: 'workspace', tab: 'prestige' },
    });
  }

  // ------------------------------------------------------------------
  // 12B. V6 SYSTEMS: KADİM RÜNLER, MELEZ+MELEZ, KASA 2.0, KAPASİTE, KADEME
  // ------------------------------------------------------------------
  const runes = player.runes ?? [];
  const eqRuneIds = player.equippedRuneIds ?? [];
  const eqRuneSet = new Set(eqRuneIds);
  const runeShards = player.runeShards ?? 0;
  const runeTotals = computeRuneTotals(player);
  const activeResonances = getActiveRuneResonances(player);
  const unequippedRunes = runes.filter((r) => !eqRuneSet.has(r.id));
  const equippedRunes = runes.filter((r) => eqRuneSet.has(r.id));
  const runeCraftRandom = getRuneCraftCost(false);

  if (eqRuneIds.length < MAX_EQUIPPED_RUNES && unequippedRunes.length > 0) {
    items.push({
      id: 'rune_equip_empty',
      priority: eqRuneIds.length === 0 ? 'critical' : 'high',
      badge: 'RÜN',
      title: `Takılı Olmayan Rün Var (${eqRuneIds.length}/${MAX_EQUIPPED_RUNES} Yuva Dolu)`,
      reason: `Çantanda ${unequippedRunes.length} boşta Kadim Rün bekliyor! Boş yuvalara takıp çarpan hasar ve Rezonans Seti aç.`,
      actionLabel: 'Rünlere Git',
      target: { kind: 'workspace', tab: 'stones', subTab: 'runes' },
    });
  } else if (eqRuneIds.length < MAX_EQUIPPED_RUNES && runeShards >= runeCraftRandom.runeShards) {
    const shortGold = gold < runeCraftRandom.gold;
    const shortDust = mats.arcaneDust < runeCraftRandom.arcaneDust;
    if (shortGold) needGoldReasons.push(`Rün üretimi (${fmt(runeCraftRandom.gold)} A)`);
    if (shortDust) needDustReasons.push('Rün üretimi');
    const misses: string[] = [];
    if (shortGold) misses.push(`${fmt(runeCraftRandom.gold - gold)} Altın`);
    if (shortDust) misses.push(`${runeCraftRandom.arcaneDust - mats.arcaneDust} Büyü Özü`);
    items.push({
      id: 'rune_craft_ready',
      priority: shortGold || shortDust ? 'medium' : 'high',
      badge: 'RÜN',
      title: `Yeni Kadim Rün Üretebilirsin (${eqRuneIds.length}/${MAX_EQUIPPED_RUNES})`,
      reason: `${fmt(runeShards)} Rün Özün var! Rastgele üretim ${runeCraftRandom.runeShards} Rün Özü ile çarpan stat veren yeni rün verir.`,
      missingHint: misses.length > 0 ? `Eksik: ${misses.join(', ')}.` : undefined,
      actionLabel: 'Rün Üret',
      target: { kind: 'workspace', tab: 'stones', subTab: 'runes' },
    });
  } else if (eqRuneIds.length < MAX_EQUIPPED_RUNES && (player.level >= 30 || dungeonTier > 0)) {
    needRuneShardReasons.push(`Rün yuvalarını doldurmak (${eqRuneIds.length}/${MAX_EQUIPPED_RUNES})`);
  }

  // Duplicate unequipped runes ready to fuse
  const runeDupMap = new Map<string, number>();
  for (const r of unequippedRunes) {
    const k = `${r.type}_${r.tier}`;
    runeDupMap.set(k, (runeDupMap.get(k) ?? 0) + 1);
  }
  const hasRuneFuse = Array.from(runeDupMap.values()).some((c) => c >= 2);
  if (hasRuneFuse) {
    items.push({
      id: 'rune_fuse_ready',
      priority: 'high',
      badge: 'RÜN',
      title: 'Kadim Rün Birleştirme Hazır!',
      reason: 'Aynı tür ve kademeden 2 boşta rünün var; birleştirip daha yüksek kademeye ücretsiz yükseltebilirsin.',
      actionLabel: 'Rün Birleştir',
      target: { kind: 'workspace', tab: 'stones', subTab: 'runes' },
    });
  }

  // Equipped runes ready to upgrade tier or polish
  if (equippedRunes.length > 0) {
    const lowestEqRune = [...equippedRunes].sort((a, b) => a.tier - b.tier || a.polish - b.polish)[0];
    const upCost = getRuneUpgradeTierCost(lowestEqRune.tier);
    const polCost = getRunePolishCost(lowestEqRune.polish, lowestEqRune.tier);
    const canUpTier =
      gold >= upCost.gold &&
      runeShards >= upCost.runeShards &&
      mats.ancientFragment >= upCost.ancientFragment;
    const canPolish =
      gold >= polCost.gold &&
      mats.enchantPowder >= polCost.enchantPowder &&
      runeShards >= polCost.runeShards;
    if (canUpTier) {
      items.push({
        id: 'rune_tier_up',
        priority: 'medium',
        badge: 'RÜN',
        title: `Takılı Rün Kademe Yükseltme Hazır (K${lowestEqRune.tier} → K${lowestEqRune.tier + 1})`,
        reason: `${lowestEqRune.name} için malzemen tam! Kademe artışı rün etkisini çarpan olarak büyütür.`,
        actionLabel: 'Rünü Yükselt',
        target: { kind: 'workspace', tab: 'stones', subTab: 'runes' },
      });
    } else if (canPolish) {
      items.push({
        id: 'rune_polish_up',
        priority: 'opportunity',
        badge: 'RÜN',
        title: `Rün Parlatma Hazır (${lowestEqRune.name} +${lowestEqRune.polish} → +${lowestEqRune.polish + 1})`,
        reason: 'Sınırsız parlatma her seviyede +%14 kalıcı rün etkisi ekler.',
        actionLabel: 'Parlatmaya Git',
        target: { kind: 'workspace', tab: 'stones', subTab: 'runes' },
      });
    } else if (runeShards < upCost.runeShards && runes.length > 0) {
      needRuneShardReasons.push('Takılı rünleri Kademe+/Parlat');
    }
  }

  // Resonance set tip (if player owns all 3 types for a set or 6 distinct types, not all equipped)
  const ownedRuneTypes = new Set<RuneTypeId>(runes.map((r) => r.type));
  const eqRuneTypes = new Set<RuneTypeId>(equippedRunes.map((r) => r.type));
  const canUnlockBossSlayer =
    ownedRuneTypes.has('war') &&
    ownedRuneTypes.has('crit') &&
    ownedRuneTypes.has('slayer') &&
    !(eqRuneTypes.has('war') && eqRuneTypes.has('crit') && eqRuneTypes.has('slayer'));
  const canUnlockAncientFlow =
    ownedRuneTypes.has('arcane') &&
    ownedRuneTypes.has('titan') &&
    ownedRuneTypes.has('fortune') &&
    !(eqRuneTypes.has('arcane') && eqRuneTypes.has('titan') && eqRuneTypes.has('fortune'));
  const canUnlockSingularity = ownedRuneTypes.size >= 6 && eqRuneTypes.size < 6;
  if (canUnlockSingularity || canUnlockBossSlayer || canUnlockAncientFlow) {
    const resName = canUnlockSingularity
      ? 'Tekillik Rezonansı (+%60 Tüm Hasar & Can)'
      : canUnlockBossSlayer
      ? 'Boss Celladı (+%25 Saldırı, +%45 Boss)'
      : 'Kadim Akış (+%35 Yetenek/Can, +%40 Altın/EXP)';
    items.push({
      id: 'rune_resonance_ready',
      priority: 'high',
      badge: 'REZONANS',
      title: `Rün Rezonans Seti Açılabilir: ${resName.split(' (')[0]}`,
      reason: `Çantandaki rünleri düzenleyerek ${resName} set bonusunu hemen aktif edebilirsin!`,
      actionLabel: 'Rünleri Diz',
      target: { kind: 'workspace', tab: 'stones', subTab: 'runes' },
    });
  }

  // Melez Taş Sentezi (K6 → K7 & K7+ Melez+Melez)
  const k6Stones = player.stones.filter(
    (s) => s.tier === 6 && s.kind !== 'rune' && s.kind !== 'hybrid'
  );
  const hybridStones = player.stones.filter((s) => s.kind === 'hybrid' && s.tier >= 7);
  let readyK6Pairs = 0;
  const k6Used = new Set<string>();
  for (let i = 0; i < k6Stones.length; i++) {
    if (k6Used.has(k6Stones[i].id)) continue;
    const match = k6Stones.find(
      (s, idx) => idx > i && !k6Used.has(s.id) && canSynthesizeHybrid(k6Stones[i], s)
    );
    if (match) {
      k6Used.add(k6Stones[i].id);
      k6Used.add(match.id);
      readyK6Pairs++;
    }
  }
  let readyHybridPairs = 0;
  const hyUsed = new Set<string>();
  for (let i = 0; i < hybridStones.length; i++) {
    if (hyUsed.has(hybridStones[i].id)) continue;
    const match = hybridStones.find(
      (s, idx) => idx > i && !hyUsed.has(s.id) && canSynthesizeHybrid(hybridStones[i], s)
    );
    if (match) {
      hyUsed.add(hybridStones[i].id);
      hyUsed.add(match.id);
      readyHybridPairs++;
    }
  }
  if (readyK6Pairs > 0 || readyHybridPairs > 0) {
    items.push({
      id: 'hybrid_synth_ready',
      priority: 'high',
      badge: 'MELEZ',
      title: `Oto Melez Hazır (${readyK6Pairs} K6→K7 · ${readyHybridPairs} K7+ Çift)`,
      reason: 'Taş Simyasında K6 taşları birleştirip K7+, melez taşları da birbiriyle birleştirip sınırsız üst kademeye çıkarabilirsin!',
      actionLabel: 'Taş Simyasına Git',
      target: { kind: 'workspace', tab: 'stones', subTab: 'alchemy' },
    });
  }

  // Low-tier stones salvageable for Rün Özü
  const lowTierStoneCount = player.stones.filter((s) => s.tier <= 4 && s.kind !== 'hybrid' && s.kind !== 'rune').length;

  // Vault 2.0 (Değerli Envanter)
  const vaultCount = (player.vault ?? []).length;
  const vaultWorthyInBag = player.inventory.filter((it) => isVaultWorthyItem(it)).length;
  const autoVaultEnabled = Boolean(player.autoVaultEnabled);
  const bulkAutoEnabled = player.bulkAutoEnabled ?? true;

  if (vaultWorthyInBag > 0) {
    items.push({
      id: 'vault_worthy_bag',
      priority: 'medium',
      badge: 'KASA',
      title: `${vaultWorthyInBag} Değerli Eşya Normal Çantada Yer Kaplıyor`,
      reason: 'Evrimli, +12 veya yüksek kaliteli Kadim eşyalarını Kasaya (Değerli Envanter) taşıyıp çanta alanı aç!',
      actionLabel: 'Kasaya Git',
      target: { kind: 'workspace', tab: 'inventory', subTab: 'vault' },
    });
  } else if (!autoVaultEnabled && (player.highestFloor >= 60 || dungeonTier > 0)) {
    items.push({
      id: 'auto_vault_off',
      priority: 'opportunity',
      badge: 'KASA',
      title: 'Oto Kasa Aktarımı Kapalı',
      reason: 'Değerli eşyaların düştüğü anda normal çantada yer kaplamadan otomatik Kasaya gitmesi için Oto Kasayı aç.',
      actionLabel: 'Kasayı Aç',
      target: { kind: 'workspace', tab: 'inventory', subTab: 'vault' },
    });
  }

  if (!bulkAutoEnabled && player.inventory.length >= Math.floor(maxInv * 0.7)) {
    items.push({
      id: 'bulk_auto_disabled',
      priority: 'high',
      badge: 'ÇANTA',
      title: 'Oto Sat / Parçala Anahtarı Kapalı!',
      reason: `Çantan %${Math.round((player.inventory.length / maxInv) * 100)} dolu ve toplu oto işlem kapalı. Açarak çantanın dolmasını engelle.`,
      actionLabel: 'Çantaya Git',
      target: { kind: 'workspace', tab: 'inventory', subTab: 'bag' },
    });
  }

  // Dynamic Bag & Stone Bag fullness + expansion cost
  if (player.inventory.length >= Math.floor(maxInv * 0.85)) {
    const expCost = getBagExpansionCost(player.inventoryBonusSlots ?? 0, false);
    const canExpand = gold >= expCost.gold && mats.ancientFragment >= expCost.ancientFragment;
    items.push({
      id: 'bag_almost_full',
      priority: player.inventory.length >= maxInv ? 'critical' : 'medium',
      badge: player.inventory.length >= maxInv ? 'KRİTİK' : 'ÇANTA',
      title: `Çanta Doluyor (${player.inventory.length}/${maxInv})`,
      reason: canExpand
        ? `Gereksizleri parçala, değerlileri Kasaya taşı ya da çantayı sınırsız +20/+100 genişlet (maliyet hazır!).`
        : 'Gereksiz eşyaları parçalayıp Efsun Tozu / Kodeks aç veya değerli eşyaları Kasaya aktar.',
      missingHint: canExpand
        ? `+20 Yuva Genişletme hazır: ${fmt(expCost.gold)} Altın · ${expCost.ancientFragment} Kadim Parça.`
        : `Genişletme için: ${fmt(expCost.gold)} Altın · ${expCost.ancientFragment} Kadim Parça.`,
      actionLabel: 'Çantaya Git',
      target: { kind: 'workspace', tab: 'inventory', subTab: 'bag' },
    });
  }

  if (player.stones.length >= Math.floor(maxStones * 0.85)) {
    const sExpCost = getBagExpansionCost(player.stoneBagBonusSlots ?? 0, true);
    const canExpand = gold >= sExpCost.gold && mats.ancientFragment >= sExpCost.ancientFragment;
    items.push({
      id: 'stone_bag_almost_full',
      priority: player.stones.length >= maxStones ? 'critical' : 'medium',
      badge: player.stones.length >= maxStones ? 'KRİTİK' : 'TAŞ',
      title: `Taş Çantası Doluyor (${player.stones.length}/${maxStones})`,
      reason:
        lowTierStoneCount >= 10
          ? `${lowTierStoneCount} düşük kademe taşını parçalayıp Rün Özü kazanabilir veya +30/+150 genişletebilirsin.`
          : 'Taşlarını birleştir (veya Oto Melez kullan), fazlasını parçalayıp Rün Özü elde et.',
      missingHint: canExpand
        ? `+30 Taş Yuvası genişletme hazır (${fmt(sExpCost.gold)} A · ${sExpCost.ancientFragment} Kadim).`
        : undefined,
      actionLabel: 'Taş Ocağına Git',
      target: { kind: 'workspace', tab: 'stones', subTab: 'fuse' },
    });
  }

  // Unlimited Dungeon Tier & autoTierPush
  if (player.highestFloor >= 100 && dungeonTier === 0) {
    items.push({
      id: 'dungeon_tier_push',
      priority: 'high',
      badge: 'KADEME',
      title: 'Kat 100 Açık — Zindan Kademesi (∞) K0’da!',
      reason: 'Kademe yükselterek sınırsız zorluğa geçebilir, Altın/EXP/Efsun/Rün Özü ödüllerini katlayabilirsin!',
      actionLabel: 'Kademeye Git',
      target: { kind: 'workspace', tab: 'prestige' },
    });
  } else if (dungeonTier >= 1 && !player.autoTierPush && player.currentFloor >= 98) {
    items.push({
      id: 'auto_tier_push_off',
      priority: 'opportunity',
      badge: 'KADEME',
      title: 'Akıllı Kademe Tırmanış (Oto) Kapalı',
      reason: `Kademe ${dungeonTier} Kat ${player.currentFloor}’desin! Oto Tırmanış açarak Kat 100 bosslarını kestikçe otomatik üst kademeye geç.`,
      actionLabel: 'Prestije Git',
      target: { kind: 'workspace', tab: 'prestige' },
    });
  }

  // ------------------------------------------------------------------
  // 13. RESOURCE SHORTAGE ADVISOR ("HOW TO EARN IT RIGHT NOW")
  // ------------------------------------------------------------------
  const resourceTips: ResourceShortageTip[] = [];

  if (needGoldReasons.length > 0 || (gold < 30_000 && player.level >= 25)) {
    const why = needGoldReasons.length > 0 ? needGoldReasons.slice(0, 2).join(', ') : 'geliştirme ve birleştirme';
    resourceTips.push({
      id: 'short_gold',
      resource: 'Altın Sıkıntısı',
      currentText: `${fmt(gold)} Altın`,
      advice:
        tickets > 0
          ? `${why} için altın lazım! ${tickets} biletin var — Özel Zindan → Altın Mağarası veya yüksek katta Oto Sat aç.`
          : `${why} için altın lazım! Şu an biletin yok; en yüksek katında Oto Sat açıp düşen gereksiz eşyaları sat.`,
      actionLabel: tickets > 0 ? 'Altın Mağarası' : 'Çantaya Git',
      target: tickets > 0 ? { kind: 'special_modal' } : { kind: 'workspace', tab: 'inventory', subTab: 'bag' },
      color: '#fbbf24',
    });
  }

  if (needFragReasons.length > 0 || (mats.ancientFragment < 8 && player.level >= 35)) {
    resourceTips.push({
      id: 'short_frag',
      resource: 'Kadim Parça Lazım',
      currentText: `${fmt(mats.ancientFragment)} Kadim`,
      advice:
        tickets > 0
          ? `Özel Zindan → Boss Akını (${tickets} bilet) veya Malzeme Simyasında fazla malzemeleri dönüştürerek hızlı Kadim Parça kas!`
          : 'Efsanevi/Mitik eşyaları parçala, her 10. kat bossunu farmla veya Demirci → Simyada alt malzemeleri dönüştür.',
      actionLabel: tickets > 0 ? 'Boss Akını' : 'Malzeme Simyası',
      target:
        tickets > 0
          ? { kind: 'special_modal' }
          : { kind: 'workspace', tab: 'blacksmith', subTab: 'alchemy' },
      color: '#f43f5e',
    });
  }

  if (needPowderReasons.length > 0 || (mats.enchantPowder < 25 && player.level >= 20)) {
    resourceTips.push({
      id: 'short_powder',
      resource: 'Efsun Tozu Eksik',
      currentText: `${fmt(mats.enchantPowder)} Toz`,
      advice: 'Çantandaki gereksiz eşyaları satmak yerine “Toplu Parçala” veya Demirci → Simyada dönüştürerek hızla Toz kazan!',
      actionLabel: 'Çantaya Git',
      target: { kind: 'workspace', tab: 'inventory', subTab: 'bag' },
      color: '#f59e0b',
    });
  }

  if (needDustReasons.length > 0) {
    resourceTips.push({
      id: 'short_dust',
      resource: 'Büyü Özü Eksik',
      currentText: `${fmt(mats.arcaneDust)} Büyü Özü`,
      advice: 'Demirci → Simyada biriken Demir Külçelerini Büyü Özüne dönüştür ya da Destansı+ eşya parçala.',
      actionLabel: 'Simyaya Git',
      target: { kind: 'workspace', tab: 'blacksmith', subTab: 'alchemy' },
      color: '#38bdf8',
    });
  }

  if (needStonesReasons.length > 0) {
    resourceTips.push({
      id: 'short_stones',
      resource: 'Taş Eksik',
      currentText: `${player.stones.length} Taş`,
      advice:
        tickets > 0
          ? `Boş yuvaların için Özel Zindan → Taş Yarığı’na (${tickets} bilet) girip yüksek kademe taş topla.`
          : 'Üst katlardaki boss ve elit yaratıkları keserek taş biriktir.',
      actionLabel: tickets > 0 ? 'Taş Yarığı' : 'Arenaya Dön',
      target: tickets > 0 ? { kind: 'special_modal' } : { kind: 'none' },
      color: '#a855f7',
    });
  }

  if (needExtractReasons.length > 0) {
    resourceTips.push({
      id: 'short_extract',
      resource: 'Araştırmacı Özütü',
      currentText: `${player.biologistExtracts ?? 0} Özüt`,
      advice: player.chaosStoneReady
        ? 'Kaos Taşın hazır — kırdığında garanti Özüt düşer!'
        : 'Kaos Taşını doldur (60 av) veya Biyolog sekmesinden 15.000 Altına al.',
      actionLabel: player.chaosStoneReady ? 'Kaos Taşı' : 'Biyoloğa Git',
      target: player.chaosStoneReady
        ? { kind: 'special_modal' }
        : { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'biologist' },
      color: '#10b981',
    });
  }

  if (needRuneShardReasons.length > 0 || (runeShards < 10 && (player.level >= 35 || dungeonTier > 0))) {
    resourceTips.push({
      id: 'short_rune_shards',
      resource: 'Rün Özü Lazım',
      currentText: `${fmt(runeShards)} Rün Özü`,
      advice:
        lowTierStoneCount >= 8
          ? `Taş Ocağında ${lowTierStoneCount} düşük kademe taşı parçalayıp anında Rün Özü al! Ayrıca Bosslar ve yüksek Zindan Kademesi daha çok verir.`
          : 'K1–K5 taşlarını parçalayarak, yüksek Zindan Kademesinde boss keserek veya çevrimdışı farm ile Rün Özü kazan.',
      actionLabel: lowTierStoneCount >= 8 ? 'Taş Parçala' : 'Rün Sekmesi',
      target: { kind: 'workspace', tab: 'stones', subTab: lowTierStoneCount >= 8 ? 'fuse' : 'runes' },
      color: '#c084fc',
    });
  }

  // Sort by priority
  items.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

  const criticalCount = items.filter((i) => i.priority === 'critical').length;
  const highCount = items.filter((i) => i.priority === 'high').length;
  const penalty = criticalCount * 14 + highCount * 7;
  const readinessPct = Math.max(15, Math.min(100, 100 - penalty));

  const summaryText =
    criticalCount > 0
      ? `Hemen yapabileceğin ${criticalCount} kritik gelişim var — önce onları bitirerek ciddi güç sıçraması alabilirsin!`
      : highCount > 0
      ? `Karakterin iyi durumda; sıradaki ${highCount} yüksek öncelikli adımı yaparak hızlanabilirsin.`
      : 'Harikasın! Karakterindeki tüm ana sistemler aktif ve güncel — üst katlara ve prestije devam et!';

  const overcap: { label: string; value: string; color: string }[] = [];
  if ((stats.overcapCritDmg ?? 0) > 0) {
    overcap.push({ label: 'Krit Hasar', value: `+%${Math.round(stats.overcapCritDmg ?? 0)}`, color: '#facc15' });
  }
  if ((stats.overcapMultiHitPct ?? 0) > 0) {
    overcap.push({ label: 'Çoklu Vuruş', value: `%${(stats.overcapMultiHitPct ?? 0).toFixed(1)}`, color: '#f97316' });
  }
  if ((stats.overcapDmgRedPct ?? 0) > 0) {
    overcap.push({ label: 'Hsr. Azaltma', value: `%${(stats.overcapDmgRedPct ?? 0).toFixed(1)}`, color: '#38bdf8' });
  }
  if ((stats.overcapBonusDmgPct ?? 0) > 0) {
    overcap.push({ label: 'Ek Hasar', value: `+%${Math.round(stats.overcapBonusDmgPct ?? 0)}`, color: '#fb7185' });
  }
  if ((stats.overcapHpPct ?? 0) > 0) {
    overcap.push({ label: 'Ek Can', value: `+%${Math.round(stats.overcapHpPct ?? 0)}`, color: '#34d399' });
  }

  return {
    items,
    resourceTips,
    criticalCount,
    highCount,
    readinessPct,
    summaryText,
    systems: {
      dungeonTier,
      autoTierPush: Boolean(player.autoTierPush),
      tierRewardMultText: `${formatCompactMult(tierMults.goldMult)} Altın · ${formatCompactMult(tierMults.expMult)} EXP`,
      tierEnemyMultText: `${formatCompactMult(tierMults.hpMult)} HP`,
      runesOwned: runes.length,
      runesEquipped: eqRuneIds.length,
      maxRunes: MAX_EQUIPPED_RUNES,
      runeShards,
      activeResonances,
      runeAtkMultPct: runeTotals.atkMultPct,
      runeSkillMultPct: runeTotals.skillMultPct,
      runeHpMultPct: runeTotals.hpMultPct,
      runeBossDmgPct: runeTotals.bossDamagePct,
      invUsed: player.inventory.length,
      invMax: maxInv,
      vaultCount,
      vaultWorthyInBag,
      autoVaultEnabled,
      bulkAutoEnabled,
      stonesUsed: player.stones.length,
      stonesMax: maxStones,
      k6Count: k6Stones.length,
      hybridCount: hybridStones.length,
      readyK6Pairs,
      readyHybridPairs,
      lowTierStoneCount,
      overcap,
      saveSizeKb: computeSaveSizeKb(player),
    },
  };
}

import {
  getSpec2BranchesForClass,
  getSpec2NodeById,
  SPEC2_BRANCHES,
  SPEC2_QUESTS,
  Spec2QuestDef,
} from '../data/spec2System';
import {
  PlayerProgress,
  Spec2AutoMode,
  Spec2BranchDef,
  Spec2BranchId,
  Spec2CombatTotals,
  Spec2NodeDef,
  Spec2State,
  Spec2Template,
} from '../types/game';

export const SPEC2_MAX_EQUIPPED_ACTIVES = 5;
export const SPEC2_MAX_TEMPLATES = 10;
export const SPEC2_PRESTIGE_MIN_RANKS = 35;

export type Spec2InfiniteKey = 'might' | 'skill' | 'vital' | 'fortune';

export interface Spec2InfiniteNodeDef {
  id: Spec2InfiniteKey;
  name: string;
  desc: string;
  color: string;
  effectsLabel: (lv: number) => string;
}

export const SPEC2_INFINITE_NODES: Spec2InfiniteNodeDef[] = [
  {
    id: 'might',
    name: 'Uzm. Kudret',
    desc: 'Her seviye kalıcı Saldırı +%2 (sınırsız, prestijde silinmez).',
    color: '#f43f5e',
    effectsLabel: (lv) => `+${lv * 2}% Saldırı`,
  },
  {
    id: 'skill',
    name: 'Uzm. Bilgelik',
    desc: 'Her seviye Yetenek Hasarı +%2.5 · Boss +%1.5 (sınırsız).',
    color: '#a855f7',
    effectsLabel: (lv) => `+${(lv * 2.5).toFixed(lv % 2 === 0 ? 0 : 1)}% Yetenek · +${(lv * 1.5).toFixed(lv % 2 === 0 ? 0 : 1)}% Boss`,
  },
  {
    id: 'vital',
    name: 'Uzm. Dayanıklılık',
    desc: 'Her seviye Maks. Can +%2 · Zırh +%2 (sınırsız).',
    color: '#38bdf8',
    effectsLabel: (lv) => `+${lv * 2}% Can · +${lv * 2}% Zırh`,
  },
  {
    id: 'fortune',
    name: 'Uzm. Bereket',
    desc: 'Her seviye Altın +%4 · EXP +%3 · Drop +%1 (sınırsız).',
    color: '#fbbf24',
    effectsLabel: (lv) => `+${lv * 4}% Altın · +${lv * 3}% EXP · +${lv}% Drop`,
  },
];

export function getSpec2InfiniteCost(currentLv: number): number {
  return 1 + Math.floor(Math.max(0, currentLv) / 25);
}

export function computeSpec2InfiniteSpend(
  currentLv: number,
  availablePoints: number,
  wantedLevels: number
): { levelsGained: number; totalCost: number } {
  let lv = Math.max(0, Math.floor(currentLv));
  let remaining = Math.max(0, Math.floor(availablePoints));
  let gained = 0;
  let spent = 0;
  const maxTry = Math.max(0, Math.floor(wantedLevels));
  let blockGuard = 0;
  while (gained < maxTry && blockGuard++ < 10_000) {
    const cost = getSpec2InfiniteCost(lv);
    if (remaining < cost) break;
    const levelsLeftInBlock = 25 - (lv % 25);
    const maxAffordable = Math.floor(remaining / cost);
    const take = Math.min(maxTry - gained, levelsLeftInBlock, maxAffordable);
    if (take <= 0) break;
    remaining -= take * cost;
    spent += take * cost;
    lv += take;
    gained += take;
  }
  return { levelsGained: gained, totalCost: spent };
}

export function isSpec2BranchMaxed(
  spec: Spec2State,
  branchId: Spec2BranchId | null
): boolean {
  if (!branchId || !SPEC2_BRANCHES[branchId]) return false;
  return SPEC2_BRANCHES[branchId].nodes.every(
    (node) => (spec.nodeRanks[node.id] ?? 0) >= node.maxRank
  );
}

export function createEmptySpec2Totals(
  activeBranchId: Spec2BranchId | null = null,
  branchName = '',
  branchPrestige = 0,
  totalPrestige = 0,
  investedRanks = 0
): Spec2CombatTotals {
  return {
    activeBranchId,
    branchName,
    branchPrestige,
    totalPrestige,
    investedRanks,
    atkPct: 0,
    skillPct: 0,
    hpPct: 0,
    armorFlat: 0,
    armorPct: 0,
    critChance: 0,
    critDamage: 0,
    atkSpdPct: 0,
    lifestealPct: 0,
    dodgePct: 0,
    bossDmgPct: 0,
    bonusDmgPct: 0,
    skillDmgPct: 0,
    cdrPct: 0,
    ultChargePct: 0,
    elemDmgPct: 0,
    armorPenPct: 0,
    counterPct: 0,
    hpRegenPct: 0,
    lowHpDefPct: 0,
    lowHpDmgPct: 0,
    onKillAtkPct: 0,
    critEchoPct: 0,
    multiHitPct: 0,
    executeDmgPct: 0,
    goldPct: 0,
    expPct: 0,
    dropPct: 0,
    ultDmgPct: 0,
    ultimateUnlocked: false,
    ultimateName: '',
    ultimateMechanicTag: '',
  };
}

export function createDefaultSpec2State(): Spec2State {
  return {
    activeBranchId: null,
    specPoints: 0,
    totalEarnedPoints: 0,
    specLevel: 1,
    specXp: 0,
    nodeRanks: {},
    equippedActiveIds: [],
    prestige: {},
    totalPrestige: 0,
    unlockedCosmetics: [],
    templates: [],
    autoAllocateMode: 'off',
    autoEquipActives: true,
    grantedMilestones: [],
    claimedQuests: [],
    specKills: 0,
    specBossKills: 0,
    specCrits: 0,
    specSpecialClears: 0,
  };
}

function isValidBranchId(id: unknown): id is Spec2BranchId {
  return typeof id === 'string' && id in SPEC2_BRANCHES;
}

export function computeSpecLevelFromRanks(totalRanks: number, totalPrestige: number): number {
  return Math.max(1, 1 + Math.floor(totalRanks / 2.2) + totalPrestige * 2);
}

export function getBranchInvestedRanks(spec: Spec2State, branchId: Spec2BranchId | null): number {
  if (!branchId || !SPEC2_BRANCHES[branchId]) return 0;
  let total = 0;
  for (const node of SPEC2_BRANCHES[branchId].nodes) {
    total += Math.max(0, Math.min(node.maxRank, Math.floor(spec.nodeRanks[node.id] ?? 0)));
  }
  return total;
}

export function getTotalInvestedRanksAllBranches(spec: Spec2State): number {
  let total = 0;
  for (const [nodeId, raw] of Object.entries(spec.nodeRanks)) {
    const node = getSpec2NodeById(nodeId);
    if (!node) continue;
    total += Math.max(0, Math.min(node.maxRank, Math.floor(raw || 0)));
  }
  return total;
}

export function sanitizeSpec2State(raw: unknown, heroClass: PlayerProgress['heroClass']): Spec2State {
  const def = createDefaultSpec2State();
  if (!raw || typeof raw !== 'object') {
    const classBranches = getSpec2BranchesForClass(heroClass);
    def.activeBranchId = classBranches[0]?.id ?? null;
    return def;
  }
  const obj = raw as Partial<Spec2State>;
  const classBranches = getSpec2BranchesForClass(heroClass);
  const validBranch =
    isValidBranchId(obj.activeBranchId) && SPEC2_BRANCHES[obj.activeBranchId].heroClass === heroClass
      ? obj.activeBranchId
      : classBranches[0]?.id ?? null;

  const nodeRanks: Record<string, number> = {};
  if (obj.nodeRanks && typeof obj.nodeRanks === 'object') {
    for (const [k, v] of Object.entries(obj.nodeRanks)) {
      const node = getSpec2NodeById(k);
      if (!node || typeof v !== 'number' || !Number.isFinite(v)) continue;
      const clamped = Math.max(0, Math.min(node.maxRank, Math.floor(v)));
      if (clamped > 0) nodeRanks[k] = clamped;
    }
  }

  const prestige: Partial<Record<Spec2BranchId, number>> = {};
  let totalPrestige = 0;
  if (obj.prestige && typeof obj.prestige === 'object') {
    for (const [k, v] of Object.entries(obj.prestige)) {
      if (!isValidBranchId(k) || typeof v !== 'number' || !Number.isFinite(v)) continue;
      const clamped = Math.max(0, Math.min(100, Math.floor(v)));
      if (clamped > 0) {
        prestige[k] = clamped;
        totalPrestige += clamped;
      }
    }
  }

  const validActiveIds = new Set(
    validBranch ? SPEC2_BRANCHES[validBranch].activeSkills.map((a) => a.id) : []
  );
  const equippedActiveIds = Array.isArray(obj.equippedActiveIds)
    ? Array.from(new Set(obj.equippedActiveIds.filter((id) => typeof id === 'string' && validActiveIds.has(id)))).slice(
        0,
        SPEC2_MAX_EQUIPPED_ACTIVES
      )
    : [];

  const templates: Spec2Template[] = Array.isArray(obj.templates)
    ? obj.templates
        .filter((t): t is Spec2Template => Boolean(t && typeof t === 'object' && isValidBranchId(t.branchId)))
        .slice(0, SPEC2_MAX_TEMPLATES)
        .map((t, idx) => ({
          id: typeof t.id === 'string' ? t.id : `tpl-${idx}`,
          name: typeof t.name === 'string' && t.name.trim() ? t.name.trim().slice(0, 28) : `Şablon ${idx + 1}`,
          branchId: t.branchId,
          ranks: t.ranks && typeof t.ranks === 'object' ? { ...t.ranks } : {},
          equippedActiveIds: Array.isArray(t.equippedActiveIds)
            ? t.equippedActiveIds.filter((x) => typeof x === 'string').slice(0, SPEC2_MAX_EQUIPPED_ACTIVES)
            : [],
          savedAt: typeof t.savedAt === 'number' ? t.savedAt : Date.now(),
        }))
    : [];

  const autoMode: Spec2AutoMode =
    obj.autoAllocateMode === 'balanced' ||
    obj.autoAllocateMode === 'boss' ||
    obj.autoAllocateMode === 'farm'
      ? obj.autoAllocateMode
      : 'off';

  const result: Spec2State = {
    activeBranchId: validBranch,
    specPoints: Math.max(0, Math.floor(Number.isFinite(obj.specPoints as number) ? (obj.specPoints as number) : 0)),
    totalEarnedPoints: Math.max(
      0,
      Math.floor(Number.isFinite(obj.totalEarnedPoints as number) ? (obj.totalEarnedPoints as number) : 0)
    ),
    specLevel: 1,
    specXp: Math.max(0, Math.floor(Number.isFinite(obj.specXp as number) ? (obj.specXp as number) : 0)),
    nodeRanks,
    equippedActiveIds,
    prestige,
    totalPrestige,
    unlockedCosmetics: Array.isArray(obj.unlockedCosmetics)
      ? Array.from(new Set(obj.unlockedCosmetics.filter((c) => typeof c === 'string')))
      : [],
    templates,
    autoAllocateMode: autoMode,
    autoEquipActives: obj.autoEquipActives ?? true,
    grantedMilestones: Array.isArray(obj.grantedMilestones)
      ? Array.from(new Set(obj.grantedMilestones.filter((m) => typeof m === 'string')))
      : [],
    claimedQuests: Array.isArray(obj.claimedQuests)
      ? Array.from(new Set(obj.claimedQuests.filter((q) => typeof q === 'string')))
      : [],
    specKills: Math.max(0, Math.floor(Number(obj.specKills ?? 0) || 0)),
    specBossKills: Math.max(0, Math.floor(Number(obj.specBossKills ?? 0) || 0)),
    specCrits: Math.max(0, Math.floor(Number(obj.specCrits ?? 0) || 0)),
    specSpecialClears: Math.max(0, Math.floor(Number(obj.specSpecialClears ?? 0) || 0)),
    infiniteMastery: {
      might: Math.max(0, Math.floor(Number(obj.infiniteMastery?.might ?? 0) || 0)),
      skill: Math.max(0, Math.floor(Number(obj.infiniteMastery?.skill ?? 0) || 0)),
      vital: Math.max(0, Math.floor(Number(obj.infiniteMastery?.vital ?? 0) || 0)),
      fortune: Math.max(0, Math.floor(Number(obj.infiniteMastery?.fortune ?? 0) || 0)),
    },
  };

  result.specLevel = computeSpecLevelFromRanks(getTotalInvestedRanksAllBranches(result), result.totalPrestige);
  return result;
}

export function ensureSpec2State(player: PlayerProgress): Spec2State {
  const sanitized = sanitizeSpec2State(player.spec2, player.heroClass);
  return syncSpec2MilestonesForValues(
    sanitized,
    player.level,
    player.totalBossKills,
    player.prestige,
    player.charPrestige ?? 0
  ).state;
}

const LEVEL_MILESTONES: Array<{ lv: number; pts: number }> = [
  { lv: 1, pts: 3 },
  { lv: 3, pts: 2 },
  { lv: 6, pts: 2 },
  { lv: 10, pts: 2 },
  { lv: 15, pts: 2 },
  { lv: 20, pts: 3 },
  { lv: 25, pts: 2 },
  { lv: 30, pts: 4 },
  { lv: 35, pts: 2 },
  { lv: 40, pts: 3 },
  { lv: 45, pts: 3 },
  { lv: 50, pts: 5 },
  { lv: 55, pts: 3 },
  { lv: 60, pts: 4 },
  { lv: 65, pts: 4 },
  { lv: 70, pts: 5 },
  { lv: 75, pts: 4 },
  { lv: 80, pts: 5 },
  { lv: 85, pts: 6 },
  { lv: 90, pts: 6 },
  { lv: 95, pts: 6 },
  { lv: 99, pts: 8 },
];

const BOSS_MILESTONES: Array<{ kills: number; pts: number }> = [
  { kills: 5, pts: 2 },
  { kills: 15, pts: 3 },
  { kills: 30, pts: 3 },
  { kills: 60, pts: 4 },
  { kills: 100, pts: 5 },
  { kills: 175, pts: 6 },
  { kills: 275, pts: 7 },
  { kills: 400, pts: 8 },
  { kills: 600, pts: 9 },
  { kills: 900, pts: 10 },
  { kills: 1400, pts: 12 },
];

export function syncSpec2MilestonesForValues(
  spec: Spec2State,
  level: number,
  totalBossKills: number,
  prestige: number,
  charPrestige: number
): { state: Spec2State; added: number } {
  let added = 0;
  const granted = new Set(spec.grantedMilestones);

  for (const m of LEVEL_MILESTONES) {
    const key = `lv_${m.lv}`;
    if (level >= m.lv && !granted.has(key)) {
      granted.add(key);
      added += m.pts;
    }
  }
  for (const m of BOSS_MILESTONES) {
    const key = `boss_${m.kills}`;
    if (totalBossKills >= m.kills && !granted.has(key)) {
      granted.add(key);
      added += m.pts;
    }
  }
  const combinedPrestige = prestige + charPrestige;
  for (let p = 1; p <= Math.min(25, combinedPrestige); p++) {
    const key = `pr_${p}`;
    if (!granted.has(key)) {
      granted.add(key);
      added += 4;
    }
  }

  if (added === 0) return { state: spec, added: 0 };
  return {
    added,
    state: {
      ...spec,
      specPoints: spec.specPoints + added,
      totalEarnedPoints: spec.totalEarnedPoints + added,
      grantedMilestones: Array.from(granted),
    },
  };
}

export function getSpec2NodeStatus(
  spec: Spec2State,
  node: Spec2NodeDef,
  player: Pick<PlayerProgress, 'level' | 'totalBossKills' | 'materials'>
): {
  status: 'locked' | 'available' | 'upgraded' | 'maxed';
  rank: number;
  canUpgrade: boolean;
  reason?: string;
} {
  const rank = Math.max(0, Math.min(node.maxRank, spec.nodeRanks[node.id] ?? 0));
  if (rank >= node.maxRank) {
    return { status: 'maxed', rank, canUpgrade: false };
  }

  // Check prerequisites
  const missingReq = node.reqNodeIds.find((reqId) => (spec.nodeRanks[reqId] ?? 0) < 1);
  if (missingReq) {
    const reqNode = getSpec2NodeById(missingReq);
    return {
      status: rank > 0 ? 'upgraded' : 'locked',
      rank,
      canUpgrade: false,
      reason: `Önce: ${reqNode?.name ?? 'Önceki Düğüm'}`,
    };
  }
  if (player.level < node.reqLevel) {
    return {
      status: rank > 0 ? 'upgraded' : 'locked',
      rank,
      canUpgrade: false,
      reason: `Sv.${node.reqLevel} gerekir`,
    };
  }
  if (spec.specLevel < node.reqSpecLevel) {
    return {
      status: rank > 0 ? 'upgraded' : 'locked',
      rank,
      canUpgrade: false,
      reason: `Uzm. Sv.${node.reqSpecLevel} gerekir`,
    };
  }
  if (player.totalBossKills < node.reqBossKills) {
    return {
      status: rank > 0 ? 'upgraded' : 'locked',
      rank,
      canUpgrade: false,
      reason: `${node.reqBossKills} Boss avı gerekir`,
    };
  }
  if (spec.specPoints < node.costPointsPerRank) {
    return {
      status: rank > 0 ? 'upgraded' : 'available',
      rank,
      canUpgrade: false,
      reason: `${node.costPointsPerRank} Uzm. Puanı gerekir`,
    };
  }
  if (node.costPowder > 0 && (player.materials?.enchantPowder ?? 0) < node.costPowder) {
    return {
      status: rank > 0 ? 'upgraded' : 'available',
      rank,
      canUpgrade: false,
      reason: `${node.costPowder} Efsun Tozu gerekir`,
    };
  }
  if (node.costFragments > 0 && (player.materials?.ancientFragment ?? 0) < node.costFragments) {
    return {
      status: rank > 0 ? 'upgraded' : 'available',
      rank,
      canUpgrade: false,
      reason: `${node.costFragments} Kadim Parça gerekir`,
    };
  }

  return { status: rank > 0 ? 'upgraded' : 'available', rank, canUpgrade: true };
}

export function computeSpec2Totals(player: PlayerProgress): Spec2CombatTotals {
  const spec = sanitizeSpec2State(player.spec2, player.heroClass);
  const branchId = spec.activeBranchId;
  if (!branchId || !SPEC2_BRANCHES[branchId]) {
    return createEmptySpec2Totals();
  }
  const branch: Spec2BranchDef = SPEC2_BRANCHES[branchId];
  const branchPrestige = spec.prestige[branchId] ?? 0;
  const investedRanks = getBranchInvestedRanks(spec, branchId);
  const totals = createEmptySpec2Totals(
    branchId,
    branch.name,
    branchPrestige,
    spec.totalPrestige,
    investedRanks
  );

  // Permanent mastery bonus from branch prestige (balanced & capped safely)
  if (branchPrestige > 0) {
    totals.atkPct += branchPrestige * 6;
    totals.skillPct += branchPrestige * 6;
    totals.hpPct += branchPrestige * 6;
    totals.bossDmgPct += branchPrestige * 4;
  }
  // Small cross-branch mastery bonus from total prestige across other branches
  const otherPrestige = Math.max(0, spec.totalPrestige - branchPrestige);
  if (otherPrestige > 0) {
    totals.atkPct += otherPrestige * 2;
    totals.skillPct += otherPrestige * 2;
    totals.hpPct += otherPrestige * 2;
  }

  // Permanent infinite Uzmanlık 2.0 mastery (never resets on prestige)
  const inf = spec.infiniteMastery;
  if (inf) {
    if (inf.might) totals.atkPct += inf.might * 2;
    if (inf.skill) {
      totals.skillDmgPct += inf.skill * 2.5;
      totals.bossDmgPct += inf.skill * 1.5;
    }
    if (inf.vital) {
      totals.hpPct += inf.vital * 2;
      totals.armorPct += inf.vital * 2;
    }
    if (inf.fortune) {
      totals.goldPct += inf.fortune * 4;
      totals.expPct += inf.fortune * 3;
      totals.dropPct += inf.fortune * 1;
    }
  }

  for (const node of branch.nodes) {
    const rank = Math.max(0, Math.min(node.maxRank, spec.nodeRanks[node.id] ?? 0));
    if (rank <= 0) continue;
    for (const ef of node.effects) {
      totals[ef.key] += ef.perRank * rank;
    }
    if (node.kind === 'ultimate') {
      totals.ultimateUnlocked = true;
      totals.ultimateName = node.name;
      totals.ultimateMechanicTag = node.mechanicTag ?? '';
    }
  }

  // Clamp high-leverage mechanical percentages so balance never explodes uncontrollably
  totals.cdrPct = Math.min(45, totals.cdrPct);
  totals.dodgePct = Math.min(30, totals.dodgePct);
  totals.lifestealPct = Math.min(20, totals.lifestealPct);
  totals.critChance = Math.min(35, totals.critChance);
  totals.armorPenPct = Math.min(75, totals.armorPenPct);
  totals.multiHitPct = Math.min(80, totals.multiHitPct);
  totals.counterPct = Math.min(180, totals.counterPct);
  totals.lowHpDefPct = Math.min(55, totals.lowHpDefPct);
  totals.critEchoPct = Math.min(95, totals.critEchoPct);
  return totals;
}

export function autoEquipSpec2ActivesForState(spec: Spec2State): Spec2State {
  if (!spec.activeBranchId || !SPEC2_BRANCHES[spec.activeBranchId]) return spec;
  const branch = SPEC2_BRANCHES[spec.activeBranchId];
  const invested = getBranchInvestedRanks(spec, branch.id);
  const unlocked = branch.activeSkills
    .filter((a) => invested >= a.reqInvestedRanks)
    .sort((a, b) => b.reqInvestedRanks - a.reqInvestedRanks);
  return {
    ...spec,
    equippedActiveIds: unlocked.slice(0, SPEC2_MAX_EQUIPPED_ACTIVES).map((a) => a.id),
  };
}

export function upgradeSpec2Node(
  player: PlayerProgress,
  nodeId: string,
  toMax = false
): PlayerProgress {
  const node = getSpec2NodeById(nodeId);
  if (!node) return player;
  let spec = ensureSpec2State(player);
  if (SPEC2_BRANCHES[node.branchId].heroClass !== player.heroClass) return player;

  let powder = player.materials.enchantPowder;
  let fragments = player.materials.ancientFragment;
  let upgradedAny = false;

  const loops = toMax ? node.maxRank : 1;
  for (let i = 0; i < loops; i++) {
    const check = getSpec2NodeStatus(spec, node, {
      level: player.level,
      totalBossKills: player.totalBossKills,
      materials: { ...player.materials, enchantPowder: powder, ancientFragment: fragments },
    });
    if (!check.canUpgrade) break;
    const nextRank = check.rank + 1;
    powder -= node.costPowder;
    fragments -= node.costFragments;
    spec = {
      ...spec,
      activeBranchId: node.branchId,
      specPoints: spec.specPoints - node.costPointsPerRank,
      specXp: spec.specXp + 15,
      nodeRanks: { ...spec.nodeRanks, [node.id]: nextRank },
    };
    spec.specLevel = computeSpecLevelFromRanks(
      getTotalInvestedRanksAllBranches(spec),
      spec.totalPrestige
    );
    upgradedAny = true;
  }

  if (!upgradedAny) return player;
  if (spec.autoEquipActives) {
    spec = autoEquipSpec2ActivesForState(spec);
  }
  return {
    ...player,
    materials: {
      ...player.materials,
      enchantPowder: powder,
      ancientFragment: fragments,
    },
    spec2: spec,
  };
}

export function autoAllocateSpec2(
  player: PlayerProgress,
  mode: Exclude<Spec2AutoMode, 'off'>
): { player: PlayerProgress; spent: number } {
  let spec = ensureSpec2State(player);
  if (!spec.activeBranchId || !SPEC2_BRANCHES[spec.activeBranchId]) {
    return { player, spent: 0 };
  }
  const branch = SPEC2_BRANCHES[spec.activeBranchId];
  const order = branch.recommendedPaths[mode];
  let curPlayer: PlayerProgress = { ...player, spec2: spec };
  let spent = 0;

  for (let pass = 0; pass < 350; pass++) {
    const beforePts = (curPlayer.spec2?.specPoints ?? 0);
    if (beforePts <= 0) break;
    let progressed = false;
    for (const nodeId of order) {
      const node = getSpec2NodeById(nodeId);
      if (!node) continue;
      const curSpec = ensureSpec2State(curPlayer);
      const check = getSpec2NodeStatus(curSpec, node, curPlayer);
      if (check.canUpgrade) {
        const next = upgradeSpec2Node(curPlayer, nodeId, false);
        if ((next.spec2?.specPoints ?? beforePts) < beforePts) {
          spent += beforePts - (next.spec2?.specPoints ?? beforePts);
          curPlayer = next;
          progressed = true;
          break;
        }
      }
    }
    if (!progressed) break;
  }

  return { player: curPlayer, spent };
}

export function getSpec2QuestProgress(
  spec: Spec2State,
  player: PlayerProgress,
  quest: Spec2QuestDef
): number {
  switch (quest.metric) {
    case 'specKills':
      return spec.specKills;
    case 'specBossKills':
      return spec.specBossKills;
    case 'specCrits':
      return spec.specCrits;
    case 'specSpecialClears':
      return spec.specSpecialClears;
    case 'invested':
      return getTotalInvestedRanksAllBranches(spec);
    case 'level':
      return player.level;
    case 'prestige':
      return spec.totalPrestige;
    default:
      return 0;
  }
}

export function claimSpec2Quest(player: PlayerProgress, questId: string): PlayerProgress {
  const quest = SPEC2_QUESTS.find((q) => q.id === questId);
  if (!quest) return player;
  const spec = ensureSpec2State(player);
  if (spec.claimedQuests.includes(quest.id)) return player;
  if (getSpec2QuestProgress(spec, player, quest) < quest.target) return player;

  return {
    ...player,
    materials: {
      ...player.materials,
      enchantPowder: player.materials.enchantPowder + quest.rewardPowder,
      ancientFragment: player.materials.ancientFragment + quest.rewardFragments,
    },
    spec2: {
      ...spec,
      specPoints: spec.specPoints + quest.rewardPoints,
      totalEarnedPoints: spec.totalEarnedPoints + quest.rewardPoints,
      claimedQuests: [...spec.claimedQuests, quest.id],
    },
  };
}

export function canPrestigeSpec2(
  player: PlayerProgress,
  branchId: Spec2BranchId
): { ok: boolean; invested: number; refundPoints: number; bonusPoints: number; reason?: string } {
  const spec = ensureSpec2State(player);
  const branch = SPEC2_BRANCHES[branchId];
  if (!branch || branch.heroClass !== player.heroClass) {
    return { ok: false, invested: 0, refundPoints: 0, bonusPoints: 0, reason: 'Geçersiz dal' };
  }
  const invested = getBranchInvestedRanks(spec, branchId);
  let refundPoints = 0;
  for (const n of branch.nodes) {
    refundPoints += (spec.nodeRanks[n.id] ?? 0) * n.costPointsPerRank;
  }
  const ultUnlocked = (spec.nodeRanks[`${branchId}_u1`] ?? 0) >= 1;
  const bonusPoints = 6;

  if (invested < SPEC2_PRESTIGE_MIN_RANKS && !ultUnlocked) {
    return {
      ok: false,
      invested,
      refundPoints,
      bonusPoints,
      reason: `En az ${SPEC2_PRESTIGE_MIN_RANKS} kademe yatır veya Nihai yeteneği aç`,
    };
  }
  return { ok: true, invested, refundPoints, bonusPoints };
}

export function performSpec2Prestige(
  player: PlayerProgress,
  branchId: Spec2BranchId
): PlayerProgress {
  const check = canPrestigeSpec2(player, branchId);
  if (!check.ok) return player;
  const spec = ensureSpec2State(player);
  const branch = SPEC2_BRANCHES[branchId];

  const nextRanks = { ...spec.nodeRanks };
  for (const n of branch.nodes) {
    delete nextRanks[n.id];
  }
  const nextBranchPrestige = (spec.prestige[branchId] ?? 0) + 1;
  const nextPrestige = { ...spec.prestige, [branchId]: nextBranchPrestige };
  const nextTotalPrestige = Object.values(nextPrestige).reduce((a, b) => a + (b ?? 0), 0);
  const cosmetic = `${branch.cosmeticTitle} ★${nextBranchPrestige}`;
  const unlockedCosmetics = [
    ...spec.unlockedCosmetics.filter(
      (c) => c !== branch.cosmeticTitle && !c.startsWith(`${branch.cosmeticTitle} ★`)
    ),
    cosmetic,
  ];

  const nextSpec: Spec2State = {
    ...spec,
    nodeRanks: nextRanks,
    equippedActiveIds: [],
    specPoints: spec.specPoints + check.refundPoints + check.bonusPoints,
    totalEarnedPoints: spec.totalEarnedPoints + check.bonusPoints,
    prestige: nextPrestige,
    totalPrestige: nextTotalPrestige,
    unlockedCosmetics: Array.from(new Set(unlockedCosmetics)),
  };
  nextSpec.specLevel = computeSpecLevelFromRanks(
    getTotalInvestedRanksAllBranches(nextSpec),
    nextSpec.totalPrestige
  );

  return {
    ...player,
    spec2: nextSpec,
  };
}

export function spendSpec2InfiniteMastery(
  player: PlayerProgress,
  key: Spec2InfiniteKey,
  wantedLevels: number
): { player: PlayerProgress; gained: number; cost: number } {
  const spec = ensureSpec2State(player);
  const cur = spec.infiniteMastery?.[key] ?? 0;
  const { levelsGained, totalCost } = computeSpec2InfiniteSpend(
    cur,
    spec.specPoints,
    wantedLevels
  );
  if (levelsGained <= 0 || totalCost <= 0) {
    return { player, gained: 0, cost: 0 };
  }
  return {
    player: {
      ...player,
      spec2: {
        ...spec,
        specPoints: spec.specPoints - totalCost,
        infiniteMastery: {
          might: spec.infiniteMastery?.might ?? 0,
          skill: spec.infiniteMastery?.skill ?? 0,
          vital: spec.infiniteMastery?.vital ?? 0,
          fortune: spec.infiniteMastery?.fortune ?? 0,
          [key]: cur + levelsGained,
        },
      },
    },
    gained: levelsGained,
    cost: totalCost,
  };
}

export function resetSpec2Branch(player: PlayerProgress, branchId: Spec2BranchId): PlayerProgress {
  const spec = ensureSpec2State(player);
  const branch = SPEC2_BRANCHES[branchId];
  if (!branch) return player;

  let refund = 0;
  const nextRanks = { ...spec.nodeRanks };
  for (const n of branch.nodes) {
    const r = nextRanks[n.id] ?? 0;
    if (r > 0) {
      refund += r * n.costPointsPerRank;
      delete nextRanks[n.id];
    }
  }
  if (refund <= 0) return player;

  const nextSpec: Spec2State = {
    ...spec,
    nodeRanks: nextRanks,
    equippedActiveIds: spec.activeBranchId === branchId ? [] : spec.equippedActiveIds,
    specPoints: spec.specPoints + refund,
  };
  nextSpec.specLevel = computeSpecLevelFromRanks(
    getTotalInvestedRanksAllBranches(nextSpec),
    nextSpec.totalPrestige
  );
  return { ...player, spec2: nextSpec };
}

export function saveSpec2Template(player: PlayerProgress, name: string): PlayerProgress {
  const spec = ensureSpec2State(player);
  if (!spec.activeBranchId) return player;
  const branch = SPEC2_BRANCHES[spec.activeBranchId];
  const ranks: Record<string, number> = {};
  for (const n of branch.nodes) {
    const r = spec.nodeRanks[n.id] ?? 0;
    if (r > 0) ranks[n.id] = r;
  }
  const tpl: Spec2Template = {
    id: `spec2_tpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim().slice(0, 28) || `${branch.name} Şablonu`,
    branchId: branch.id,
    ranks,
    equippedActiveIds: [...spec.equippedActiveIds],
    savedAt: Date.now(),
  };
  return {
    ...player,
    spec2: {
      ...spec,
      templates: [tpl, ...spec.templates].slice(0, SPEC2_MAX_TEMPLATES),
    },
  };
}

export function loadSpec2Template(player: PlayerProgress, templateId: string): PlayerProgress {
  let spec = ensureSpec2State(player);
  const tpl = spec.templates.find((t) => t.id === templateId);
  if (!tpl || !SPEC2_BRANCHES[tpl.branchId]) return player;
  const branch = SPEC2_BRANCHES[tpl.branchId];
  if (branch.heroClass !== player.heroClass) return player;

  // Refund current active branch and template branch ranks so switching templates never loses or duplicates points
  const nextRanks = { ...spec.nodeRanks };
  let refund = 0;
  const branchesToRefund = new Set<Spec2BranchId>([tpl.branchId]);
  if (spec.activeBranchId) branchesToRefund.add(spec.activeBranchId);
  for (const bId of branchesToRefund) {
    const bDef = SPEC2_BRANCHES[bId];
    if (!bDef) continue;
    for (const n of bDef.nodes) {
      const r = nextRanks[n.id] ?? 0;
      if (r > 0) {
        refund += r * n.costPointsPerRank;
        delete nextRanks[n.id];
      }
    }
  }
  let pool = spec.specPoints + refund;

  // Re-apply template ranks safely within available points and prerequisites
  for (const n of branch.nodes) {
    const wanted = Math.max(0, Math.min(n.maxRank, Math.floor(tpl.ranks[n.id] ?? 0)));
    if (wanted <= 0) continue;
    if (player.level < n.reqLevel || player.totalBossKills < n.reqBossKills) continue;
    const reqsMet = n.reqNodeIds.every((reqId) => (nextRanks[reqId] ?? 0) >= 1);
    if (!reqsMet) continue;
    const costPer = n.costPointsPerRank;
    const affordable = Math.min(wanted, Math.floor(pool / costPer));
    if (affordable > 0) {
      nextRanks[n.id] = affordable;
      pool -= affordable * costPer;
    }
  }

  const invested = branch.nodes.reduce((s, n) => s + (nextRanks[n.id] ?? 0), 0);
  const validActives = new Set(
    branch.activeSkills.filter((a) => invested >= a.reqInvestedRanks).map((a) => a.id)
  );
  spec = {
    ...spec,
    activeBranchId: tpl.branchId,
    nodeRanks: nextRanks,
    specPoints: pool,
    equippedActiveIds: tpl.equippedActiveIds
      .filter((id) => validActives.has(id))
      .slice(0, SPEC2_MAX_EQUIPPED_ACTIVES),
  };
  spec.specLevel = computeSpecLevelFromRanks(
    getTotalInvestedRanksAllBranches(spec),
    spec.totalPrestige
  );
  if (spec.autoEquipActives && spec.equippedActiveIds.length === 0) {
    spec = autoEquipSpec2ActivesForState(spec);
  }
  return { ...player, spec2: spec };
}

export function deleteSpec2Template(player: PlayerProgress, templateId: string): PlayerProgress {
  const spec = ensureSpec2State(player);
  return {
    ...player,
    spec2: {
      ...spec,
      templates: spec.templates.filter((t) => t.id !== templateId),
    },
  };
}

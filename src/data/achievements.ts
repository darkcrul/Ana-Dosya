import { ComputedStats, MaterialId, PlayerProgress } from '../types/game';

export interface AchievementReward {
  gold: number;
  materials?: Partial<Record<MaterialId, number>>;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  target: number;
  getProgress: (player: PlayerProgress, stats: ComputedStats) => number;
  reward: AchievementReward;
}

function getMaxUpgradeLevel(player: PlayerProgress): number {
  let max = 0;
  for (const it of Object.values(player.equipment)) {
    if (it) {
      const score = (it.evolutionTier ?? 0) * 15 + it.upgradeLevel;
      if (score > max) max = score;
    }
  }
  for (const it of player.inventory) {
    const score = (it.evolutionTier ?? 0) * 15 + it.upgradeLevel;
    if (score > max) max = score;
  }
  return max;
}

function getMaxEvolutionTier(player: PlayerProgress): number {
  let max = 0;
  for (const it of Object.values(player.equipment)) {
    if (it && (it.evolutionTier ?? 0) > max) max = it.evolutionTier ?? 0;
  }
  for (const it of player.inventory) {
    if ((it.evolutionTier ?? 0) > max) max = it.evolutionTier ?? 0;
  }
  return max;
}

function getMaxMasteryLevel(player: PlayerProgress): number {
  let max = 0;
  for (const lv of Object.values(player.skillMastery ?? {})) {
    if (lv > max) max = lv;
  }
  return max;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'kills_25',
    title: 'İlk Av',
    description: 'Zindanda toplam 25 düşman yen.',
    target: 25,
    getProgress: (p) => p.totalKills,
    reward: { gold: 150, materials: { enchantPowder: 5 } },
  },
  {
    id: 'kills_250',
    title: 'Zindan Avcısı',
    description: 'Toplam 250 düşman yen.',
    target: 250,
    getProgress: (p) => p.totalKills,
    reward: { gold: 800, materials: { enchantPowder: 12, ancientFragment: 1 } },
  },
  {
    id: 'boss_1',
    title: 'Boss Fatihi',
    description: 'İlk kat bossunu mağlup et.',
    target: 1,
    getProgress: (p) => p.totalBossKills,
    reward: { gold: 300, materials: { enchantPowder: 6 } },
  },
  {
    id: 'boss_10',
    title: 'Kadim Katil',
    description: 'Toplam 10 Boss zaferi kazan.',
    target: 10,
    getProgress: (p) => p.totalBossKills,
    reward: { gold: 1200, materials: { enchantPowder: 15, ancientFragment: 2 } },
  },
  {
    id: 'floor_25',
    title: 'Derinliklere İniş',
    description: 'Zindanda 25. kata ulaş.',
    target: 25,
    getProgress: (p) => p.highestFloor,
    reward: { gold: 1000, materials: { enchantPowder: 10 } },
  },
  {
    id: 'floor_50',
    title: 'Yarı Yol Ustası',
    description: 'Zindanda 50. kata ulaş.',
    target: 50,
    getProgress: (p) => p.highestFloor,
    reward: { gold: 2500, materials: { enchantPowder: 20, ancientFragment: 3 } },
  },
  {
    id: 'floor_100',
    title: 'İmparatorun Sonu',
    description: '100. kata ulaşarak zirveyi fethet.',
    target: 100,
    getProgress: (p) => p.highestFloor,
    reward: { gold: 8000, materials: { enchantPowder: 40, ancientFragment: 6 } },
  },
  {
    id: 'set_first',
    title: 'Set Ustası',
    description: 'İlk 4/4 set bonusunu aktif et.',
    target: 1,
    getProgress: (_p, stats) => stats.setBonuses.filter((sb) => sb.active).length,
    reward: { gold: 1200, materials: { enchantPowder: 15, ancientFragment: 2 } },
  },
  {
    id: 'upgrade_10',
    title: 'Çelikten İrade',
    description: 'Herhangi bir ekipmanı +10 seviyesine yükselt.',
    target: 10,
    getProgress: (p) => getMaxUpgradeLevel(p),
    reward: { gold: 1500, materials: { enchantPowder: 20, ancientFragment: 2 } },
  },
  {
    id: 'mastery_p',
    title: 'Kusursuz Teknik',
    description: 'Bir yeteneği Perfect Master (P) seviyesine çıkar.',
    target: 3,
    getProgress: (p) => getMaxMasteryLevel(p),
    reward: { gold: 3000, materials: { enchantPowder: 25, ancientFragment: 4 } },
  },
  {
    id: 'prestige_first',
    title: 'Yeniden Doğuş',
    description: 'İlk Zindan veya Karakter Prestijini gerçekleştir.',
    target: 1,
    getProgress: (p) => p.prestige + (p.charPrestige ?? 0),
    reward: { gold: 4000, materials: { enchantPowder: 30, ancientFragment: 5 } },
  },
  {
    id: 'item_evolve_1',
    title: 'Usta Dövücü',
    description: 'Bir ekipmanı +15 sonrası üst kademeye (★1) yükselt.',
    target: 1,
    getProgress: (p) => getMaxEvolutionTier(p),
    reward: { gold: 6000, materials: { enchantPowder: 30, ancientFragment: 6 } },
  },
  {
    id: 'talisman_1',
    title: 'Tılsım Koleksiyoncusu',
    description: 'İlk Tılsımını satın alarak kuşan.',
    target: 1,
    getProgress: (p) => Object.values(p.talismans ?? {}).filter((lv) => (lv ?? 0) > 0).length,
    reward: { gold: 5000, materials: { arcaneDust: 20, enchantPowder: 20 } },
  },
  {
    id: 'sebnem_1',
    title: 'Simya Ustası',
    description: 'İlk Şebnemini satın alarak aktif et.',
    target: 1,
    getProgress: (p) => Object.values(p.sebnemler ?? {}).filter((lv) => (lv ?? 0) > 0).length,
    reward: { gold: 6500, materials: { enchantPowder: 25, ancientFragment: 4 } },
  },
];

export function isAchievementComplete(
  ach: AchievementDef,
  player: PlayerProgress,
  stats: ComputedStats
): boolean {
  return ach.getProgress(player, stats) >= ach.target;
}

export function getClaimableAchievementCount(
  player: PlayerProgress,
  stats: ComputedStats
): number {
  const claimed = new Set(player.claimedAchievements ?? []);
  return ACHIEVEMENTS.filter(
    (ach) => !claimed.has(ach.id) && isAchievementComplete(ach, player, stats)
  ).length;
}

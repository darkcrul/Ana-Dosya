import { ALL_EQUIP_SLOTS } from '../data/deepSystems';
import { MAX_UNIQUE_EQUIPPED } from '../data/crossoverSystems';
import { INFINITE_PARAGON_NODES, computeInfiniteParagonSpend, ensureOmegaState } from '../data/omegaSystems';
import { computeRuneTotals } from '../data/runeAndCraftSystems';
import { TALISMAN_DEFS, TALISMAN_MAX_LEVEL, TALISMAN_ORDER, getBulkRelicUpgradeCost } from '../data/talismansAndDew';
import { formatBigNum } from '../data/v5Systems';
import { ComputedStats, PlayerProgress } from '../types/game';
import { computeAscensionTotals } from './ascensionEngine';
import { GuideTarget } from './liveAdvisor';
import { computeSpec2Totals } from './spec2Engine';
import { getSlotMasteryBonusPct } from '../data/grandSystems';

export interface PowerCategoryItem {
  id: string;
  label: string;
  sharePct: number;
  rawWeight: number;
  badgeText: string;
  detail: string;
  color: string;
  target: GuideTarget;
}

export interface RoiUpgradeTip {
  id: string;
  title: string;
  gainLabel: string;
  costLabel: string;
  reason: string;
  priorityScore: number;
  target: GuideTarget;
  color: string;
}

export interface PowerBreakdownReport {
  totalPowerIndex: number;
  effectiveDpsScore: number;
  survivabilityScore: number;
  categories: PowerCategoryItem[];
  bestUpgrades: RoiUpgradeTip[];
}

export function computePowerBreakdown(
  player: PlayerProgress,
  stats: ComputedStats
): PowerBreakdownReport {
  const effectiveDpsScore = Math.round(
    (stats.attackPower * stats.attackSpeed + stats.skillPower * 0.45) *
      (1 + (stats.critChance / 100) * Math.max(0.5, stats.critDamage / 100 - 1)) *
      (1 + stats.bossDamagePct / 220)
  );
  const survivabilityScore = Math.round(
    stats.maxHp * (1 + stats.armor / 320) * (1 + stats.dodgePct / 200) * (1 + stats.lifestealPct / 120)
  );
  const totalPowerIndex = Math.max(1, Math.round(effectiveDpsScore * 1.4 + survivabilityScore * 0.15));

  // 1. Equipment & Evolution Resonance
  let eqCount = 0;
  let totalUpg = 0;
  let totalEvo = 0;
  let minEvo = 999;
  let totalSlotMastery = 0;
  let stoneCount = 0;
  let stoneScore = 0;
  for (const slot of ALL_EQUIP_SLOTS) {
    const it = player.equipment[slot];
    totalSlotMastery += player.slotMastery?.[slot]?.level ?? 0;
    if (!it) {
      minEvo = 0;
      continue;
    }
    eqCount += 1;
    totalUpg += it.upgradeLevel ?? 0;
    const ev = it.evolutionTier ?? 0;
    totalEvo += ev;
    minEvo = Math.min(minEvo, ev);
    for (const st of it.sockets ?? []) {
      if (!st) continue;
      stoneCount += 1;
      stoneScore += st.tier * 16 + (st.blessLevel ?? 0) * 14 + (st.runeLevel ?? 1) * 18;
    }
  }
  if (minEvo === 999) minEvo = 0;
  const evoResBonus = minEvo >= 20 ? 160 : minEvo >= 15 ? 90 : minEvo >= 10 ? 50 : minEvo >= 5 ? 25 : 0;

  // 2. Omega / Paragon / Gem Mastery
  const om = ensureOmegaState(player.omega);
  const totalParagonLv = Object.values(om.paragonNodes ?? {}).reduce((a, b) => a + b, 0);
  const gemMasteryLv = om.gemMasteryLevel ?? 0;

  // 3. Runes, Talismans, Dews
  const runeTotals = computeRuneTotals(player);
  const runeWeight = Math.max(
    1,
    Math.round(
      runeTotals.bonusDamagePct +
        runeTotals.skillDamagePct +
        runeTotals.bossDamagePct +
        runeTotals.atkMultPct * 2 +
        runeTotals.skillMultPct * 1.5
    )
  );
  const talismanSum = Object.values(player.talismans ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  const sebnemSum = Object.values(player.sebnemler ?? {}).reduce((a, b) => a + (b ?? 0), 0);

  // 4. Ascension 3.0 & Spec 2.0
  const ascTotals = computeAscensionTotals(player);
  const spec2Totals = computeSpec2Totals(player);

  // 5. Crossover (Dragon Wheel, Sash, Biologist, Unique Accessories)
  const dragonLvSum = Object.values(player.equippedDragonStones ?? {}).reduce(
    (a, s) => a + (s ? (s.tier + 1) * 12 : 0),
    0
  );
  const sashLv = (player.sash?.grade ?? 0) * 15 + (player.sash?.plus ?? 0) * 5;
  const uniqueEq = (player.equippedUniqueIds ?? []).length;
  const bioDone = player.biologist?.stageIndex ?? 0;

  // 6. Party, Pet & Synergy
  const partyCount = (player.party ?? []).length;
  const rankSum = (player.party ?? []).reduce((a, m) => a + (m.rank ?? 0), 0);
  const petSum = Object.values(player.pets ?? {}).reduce((a, v) => a + (v ?? 0), 0);

  // 7. Prestige & Astral
  const astral = player.astralLevels ?? { damage: 0, hp: 0, critDmg: 0, fortune: 0 };
  const astralSum = astral.damage + astral.hp + astral.critDmg + astral.fortune;

  // 8. Raw power weights per category
  const rawCats: Array<Omit<PowerCategoryItem, 'sharePct'>> = [
    {
      id: 'gear_evo',
      label: 'Ekipman & Evrim Rezonansı',
      rawWeight: Math.max(12, eqCount * 18 + totalEvo * 22 + evoResBonus * 2.4),
      badgeText: `${eqCount}/7 · Min ★${minEvo}`,
      detail: evoResBonus > 0 ? `Tam set rezonansı +%${evoResBonus} hasar aktif` : 'Tüm 7 yuvayı ★5 yapınca +25% rezonans açılır',
      color: '#f59e0b',
      target: { kind: 'workspace', tab: 'inventory' },
    },
    {
      id: 'transcend_slot',
      label: 'Aşkın Dövme & Yuva Ustalığı',
      rawWeight: Math.max(8, totalUpg * 4.5 + totalSlotMastery * 3.2),
      badgeText: `+${totalUpg} · Ustalık ${totalSlotMastery}`,
      detail: `Ortalama +${Math.round(totalUpg / 7)}/50 · Yuva bonusu +%${Math.round(
        ALL_EQUIP_SLOTS.reduce((a, s) => a + getSlotMasteryBonusPct(player.slotMastery?.[s]?.level ?? 0), 0) / 7
      )}`,
      color: '#fb923c',
      target: { kind: 'workspace', tab: 'blacksmith' },
    },
    {
      id: 'stones_runes',
      label: 'Taşlar, Rünler & Mücevher',
      rawWeight: Math.max(6, stoneScore * 0.8 + gemMasteryLv * 1.4 + runeWeight * 1.6),
      badgeText: `${stoneCount} Taş · M.Ust ${gemMasteryLv}`,
      detail: `Rün katkısı +%${Math.round(runeTotals.bonusDamagePct + runeTotals.atkMultPct)} · Mücevher Sv.${gemMasteryLv}/500`,
      color: '#38bdf8',
      target: { kind: 'workspace', tab: 'stones' },
    },
    {
      id: 'omega_paragon',
      label: 'Paragon & Sonsuz Çekirdek',
      rawWeight: Math.max(6, totalParagonLv * 1.8),
      badgeText: `Sv.${totalParagonLv.toLocaleString('tr-TR')}`,
      detail: `Boşta bekleyen ${om.paragonPoints.toLocaleString('tr-TR')} Paragon puanı`,
      color: '#e879f9',
      target: { kind: 'omega_modal', tab: 'paragon' },
    },
    {
      id: 'crossover',
      label: 'Simya, Kuşak, Biyolog & Takı',
      rawWeight: Math.max(6, dragonLvSum + sashLv + uniqueEq * 45 + bioDone * 28),
      badgeText: `Takı ${uniqueEq}/${MAX_UNIQUE_EQUIPPED} · Bio ${bioDone}`,
      detail: `Ejderha çarkı gücü ${dragonLvSum} · Kuşak +${player.sash?.plus ?? 0}`,
      color: '#c084fc',
      target: { kind: 'workspace', tab: 'character', subTab: 'alchemy' },
    },
    {
      id: 'ascension_spec',
      label: 'Yükseliş 3.0 & Uzmanlık 2.0',
      rawWeight: Math.max(
        6,
        ascTotals.atkPct * 2 +
          ascTotals.bonusDmgPct * 1.3 +
          spec2Totals.atkPct * 1.8 +
          spec2Totals.bonusDmgPct * 1.2
      ),
      badgeText: `+${Math.round(ascTotals.atkPct + spec2Totals.atkPct)}% Çarpan`,
      detail: `Yükseliş +%${Math.round(ascTotals.atkPct)} ATK · Uzmanlık +%${Math.round(spec2Totals.atkPct)} ATK`,
      color: '#2dd4bf',
      target: { kind: 'ascension_modal', tab: 'elements' },
    },
    {
      id: 'party_pet',
      label: 'Grup, Pet & Sinerji Auraları',
      rawWeight: Math.max(5, partyCount * 22 + rankSum * 16 + petSum * 2.2),
      badgeText: `Grup ${partyCount}/9 · Pet ${petSum}`,
      detail:
        partyCount >= 8
          ? '8+ Savaş Bandı Aurası AKTİF (+%40 Hasar, +%35 Drop)'
          : partyCount >= 6
          ? '6+ Savaş Bandı (+%24 Boss, +%30 Krit)'
          : partyCount >= 4
          ? '4+ Savaş Bandı (+%18 Hasar & Zırh)'
          : '4+ yoldaşla Savaş Bandı aurası açılır',
      color: '#34d399',
      target: { kind: 'workspace', tab: 'party' },
    },
    {
      id: 'prestige_astral',
      label: 'Prestij, Astral Öz & Tılsımlar',
      rawWeight: Math.max(6, (player.prestige ?? 0) * 18 + astralSum * 8 + (talismanSum + sebnemSum) * 1.6),
      badgeText: `P${player.prestige ?? 0} · Astral ${astralSum}`,
      detail: `Tılsım +${talismanSum} · Şebnem +${sebnemSum}`,
      color: '#fbbf24',
      target: { kind: 'workspace', tab: 'prestige' },
    },
    {
      id: 'base_stats',
      label: 'Temel Seviye & Statlar',
      rawWeight: Math.max(10, player.level * 1.6 + (stats.str + stats.int + stats.agi + stats.vit) * 0.08),
      badgeText: `Sv.${player.level} · ${player.statPoints} boş`,
      detail: `STR ${stats.str} · INT ${stats.int} · AGI ${stats.agi} · VIT ${stats.vit}`,
      color: '#94a3b8',
      target: { kind: 'workspace', tab: 'character' },
    },
  ];

  const weightSum = rawCats.reduce((a, c) => a + c.rawWeight, 0) || 1;
  const categories: PowerCategoryItem[] = rawCats
    .map((c) => ({
      ...c,
      sharePct: Number(((c.rawWeight / weightSum) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.sharePct - a.sharePct);

  // Best Next Upgrades (ROI Advisor)
  const bestUpgrades: RoiUpgradeTip[] = [];

  if (om.paragonPoints >= 1) {
    const sample = INFINITE_PARAGON_NODES[0];
    const spend = sample
      ? computeInfiniteParagonSpend(om.paragonNodes[sample.id] ?? 0, om.paragonPoints, 1_000_000)
      : { levelsGained: 0, totalCost: 0 };
    bestUpgrades.push({
      id: 'roi_paragon',
      title: 'Boş Paragon Puanlarını Dengeli Dağıt',
      gainLabel: spend.levelsGained > 0 ? `+%${Math.min(250, Math.max(2, Math.round(spend.levelsGained * 0.8)))} Güç` : '+Kalıcı Bonus',
      costLabel: `${om.paragonPoints.toLocaleString('tr-TR')} Paragon hazır`,
      reason: 'Sonsuz Paragon çekirdekleri O(1) tek tıkla anında güç çarpanı sağlar.',
      priorityScore: 100,
      target: { kind: 'omega_modal', tab: 'paragon' },
      color: '#e879f9',
    });
  }

  const allUniques = player.uniqueAccessories ?? [];
  if (uniqueEq < MAX_UNIQUE_EQUIPPED && allUniques.length > uniqueEq) {
    const emptyCount = Math.min(MAX_UNIQUE_EQUIPPED - uniqueEq, allUniques.length - uniqueEq);
    bestUpgrades.push({
      id: 'roi_uniques',
      title: `${emptyCount} Boş Unique Takı Yuvasını Doldur`,
      gainLabel: `+%${emptyCount * 14} Savaş Gücü`,
      costLabel: 'Ücretsiz (Çantada hazır)',
      reason: `Artık ${MAX_UNIQUE_EQUIPPED} Unique takı aynı anda takılabiliyor!`,
      priorityScore: 96,
      target: { kind: 'workspace', tab: 'character', subTab: 'uniques' },
      color: '#c084fc',
    });
  }

  if (player.statPoints > 0 || player.skillPoints > 0) {
    bestUpgrades.push({
      id: 'roi_points',
      title: 'Dağıtılmamış Stat / Yetenek Puanı Var',
      gainLabel: `+${player.statPoints + player.skillPoints} Puan`,
      costLabel: 'Ücretsiz',
      reason: 'Bekleyen puanlar temel hasar, kritik ve hayatta kalmayı doğrudan artırır.',
      priorityScore: 92,
      target: { kind: 'workspace', tab: player.statPoints > 0 ? 'character' : 'skills' },
      color: '#fbbf24',
    });
  }

  if (eqCount < 7 && player.inventory.length > 0) {
    bestUpgrades.push({
      id: 'roi_empty_slot',
      title: `${7 - eqCount} Ekipman Yuvası Boş`,
      gainLabel: `+%${(7 - eqCount) * 18} Güç`,
      costLabel: 'Ücretsiz',
      reason: 'Boş yuvalar ayrıca Evrim Rezonansı (★5/★10/★15/★20) kilidini de engelliyor.',
      priorityScore: 98,
      target: { kind: 'workspace', tab: 'inventory' },
      color: '#f43f5e',
    });
  }

  if (eqCount === 7 && minEvo < 20) {
    const nextRes = minEvo < 5 ? 5 : minEvo < 10 ? 10 : minEvo < 15 ? 15 : 20;
    const bonus = nextRes === 5 ? 25 : nextRes === 10 ? 50 : nextRes === 15 ? 90 : 160;
    bestUpgrades.push({
      id: 'roi_evo_res',
      title: `★${nextRes} Tam Ekipman Rezonansı`,
      gainLabel: `+%${bonus} Hasar & Can`,
      costLabel: `Şu an min ★${minEvo}`,
      reason: `Tüm 7 ekipmanı ★${nextRes} seviyesine taşımak büyük global rezonans bonusu açar.`,
      priorityScore: 76,
      target: { kind: 'workspace', tab: 'blacksmith' },
      color: '#f59e0b',
    });
  }

  // Affordable talisman check
  let affordableTal = 0;
  for (const tId of TALISMAN_ORDER) {
    const curLv = player.talismans?.[tId] ?? 0;
    if (curLv >= TALISMAN_MAX_LEVEL) continue;
    const { cost, actualSteps } = getBulkRelicUpgradeCost(
      TALISMAN_DEFS[tId],
      curLv,
      1,
      TALISMAN_MAX_LEVEL,
      player.talismanPrestige?.[tId] ?? 0
    );
    if (actualSteps > 0 && player.gold >= cost) affordableTal += 1;
  }
  if (affordableTal > 0) {
    bestUpgrades.push({
      id: 'roi_talisman',
      title: `${affordableTal} Tılsım Altınla Yükseltilebilir`,
      gainLabel: `+%${Math.min(45, affordableTal * 6)} Kalıcı`,
      costLabel: `${formatBigNum(player.gold)} Altın mevcut`,
      reason: 'Tılsımlar sıfırlanmayan kalıcı hasar, kritik ve boss bonusu verir.',
      priorityScore: 84,
      target: { kind: 'workspace', tab: 'character', subTab: 'talismans' },
      color: '#34d399',
    });
  }

  if ((player.corDraconis ?? 0) >= 5) {
    bestUpgrades.push({
      id: 'roi_cor',
      title: `${player.corDraconis} Cor Draconis Açılmayı Bekliyor`,
      gainLabel: 'Ejderha Taşı Yükselt',
      costLabel: 'Ücretsiz',
      reason: 'Toplu açıp otomatik birleştirerek Ejderha Çarkını hızlıca Astral/Tanrısal kademeye taşı.',
      priorityScore: 80,
      target: { kind: 'workspace', tab: 'character', subTab: 'alchemy' },
      color: '#38bdf8',
    });
  }

  if ((player.astralEssence ?? 0) >= 25) {
    bestUpgrades.push({
      id: 'roi_astral',
      title: 'Kader Özü (Astral) Harca',
      gainLabel: '+Global Çarpan',
      costLabel: `${formatBigNum(player.astralEssence ?? 0)} Öz hazır`,
      reason: 'Astral seviyeleri doğrudan tüm hasar, can ve kritik hasar çarpanlarını büyütür.',
      priorityScore: 82,
      target: { kind: 'workspace', tab: 'prestige' },
      color: '#a78bfa',
    });
  }

  if (bestUpgrades.length === 0) {
    bestUpgrades.push({
      id: 'roi_push',
      title: 'Bir Sonraki Zindan Kademesine Tırman',
      gainLabel: '+%25 Drop & EXP',
      costLabel: `Mevcut K${player.dungeonTier ?? 0}`,
      reason: 'Tüm hazır yükseltmeler tamam! K200/K300/K500/K1000 boss ödülleri için kademe artır.',
      priorityScore: 50,
      target: { kind: 'workspace', tab: 'prestige' },
      color: '#38bdf8',
    });
  }

  bestUpgrades.sort((a, b) => b.priorityScore - a.priorityScore);

  return {
    totalPowerIndex,
    effectiveDpsScore,
    survivabilityScore,
    categories,
    bestUpgrades: bestUpgrades.slice(0, 6),
  };
}

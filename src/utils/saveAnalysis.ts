import { HERO_CLASSES } from '../data/classes';
import {
  computeSaveSizeKb,
  getPlayerMaxInventory,
  getPlayerMaxStones,
  RUNE_TYPES_META,
} from '../data/runeAndCraftSystems';
import { formatBigNum } from '../data/v5Systems';
import { SPEC2_BRANCHES } from '../data/spec2System';
import { ensureSpec2State, getBranchInvestedRanks } from './spec2Engine';
import { getItemTierLabel, isGateBuffActive } from '../data/activeEndgameSystems';
import { EGO_PERSONALITIES, ELEMENT_CORES, MOUNTS, ZONE_CONQUEST_DEFS } from '../data/ascensionSystems';
import { ensureAscensionState, getReadyConquestCount } from './ascensionEngine';
import {
  ASPECT_DEFS,
  ASPECT_ORDER,
  BIOLOGIST_QUESTS,
  computeDragonWheelBonuses,
  DRAGON_ELEMENT_DEFS,
  DRAGON_ELEMENTS,
  DRAGON_TIER_NAMES,
  getSashAbsorptionPct,
  getUniqueAccessoryName,
  getUniqueMergeCostGold,
  SASH_GRADES,
} from '../data/crossoverSystems';
import { ALL_EQUIP_SLOTS, ITEM_SET_META, SUBCLASS_DEFS } from '../data/deepSystems';
import { TITLE_DEFS } from '../data/grandSystems';
import { MATERIAL_META, RARITY_META, SLOT_LABELS, STAT_LABELS } from '../data/itemsAndStones';
import { PET_DEFS } from '../data/petsAndQuests';
import {
  ComputedStats,
  HeroClass,
  Item,
  MaterialId,
  PlayerProgress,
} from '../types/game';
import { sanitizePlayerItemLevels } from './saveManager';
import { DIFFICULTY_META, getEffectiveAffixValue } from './statsEngine';
import type { GuideTarget } from './liveAdvisor';

export type DiagnosticSeverity = 'critical' | 'high' | 'medium';

export type DiagnosticQuickAction =
  | 'open_all_cor_draconis'
  | 'fuse_dragon_stones'
  | 'equip_best_dragon_stones'
  | 'merge_unique_accessories'
  | 'auto_equip_best_uniques'
  | 'auto_fill_empty_sockets'
  | 'complete_equipped_upgrades'
  | 'burn_monster_stones'
  | 'compact_stones_bag'
  | 'clean_vault_low_tier'
  | 'optimize_save'
  | 'open_all_chests'
  | 'enable_bulk_auto'
  | 'claim_ready_conquest'
  | 'trigger_ego_burst'
  | 'convert_bio_extracts'
  | 'auto_imprint_boss_aspect'
  | 'auto_replace_wasted_vampire'
  | 'auto_imprint_missing_aspects'
  | 'auto_absorb_best_sash_weapon';

export interface DiagnosticItem {
  id: string;
  severity: DiagnosticSeverity;
  badge: string;
  title: string;
  detail: string;
  target?: GuideTarget;
  quickAction?: DiagnosticQuickAction;
  quickActionLabel?: string;
}

const VALID_CLASSES: HeroClass[] = [
  'warrior',
  'mage',
  'ninja',
  'paladin',
  'necromancer',
  'archer',
];

const SEVERITY_ORDER: Record<DiagnosticSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
};

export function buildSmartDiagnostics(
  player: PlayerProgress,
  stats: ComputedStats
): DiagnosticItem[] {
  const items: DiagnosticItem[] = [];
  const equippedList = ALL_EQUIP_SLOTS.map((slot) => player.equipment[slot]).filter(
    (it): it is Item => Boolean(it)
  );
  const unlockedAspectKeys = ASPECT_ORDER.filter((id) => (player.unlockedAspects?.[id] ?? 0) > 0);
  const isEndgame = player.level >= 60 || player.highestFloor >= 60 || (player.dungeonTier ?? 0) > 0;

  // 1. Omuz Kuşağı check
  const sash = player.sash ?? { grade: 0, absorbedItem: null };
  const weapon = player.equipment.weapon;
  const absorbed = sash.absorbedItem;
  const vault = player.vault ?? [];
  const scoreWeaponForSash = (it: Item) =>
    (it.itemTier ?? 0) * 100000 + it.upgradeLevel * 2000 + it.itemLevel * 10 + (it.qualityPct ?? 100);
  const absScore = absorbed ? scoreWeaponForSash(absorbed) : -1;
  const spareWeapons = [
    ...player.inventory,
    ...vault,
  ].filter((it) => it.slot === 'weapon' && !it.locked);
  const hasBetterSpareWeapon = spareWeapons.some((it) => scoreWeaponForSash(it) > absScore);
  if (weapon) {
    const absTier = absorbed?.itemTier ?? 0;
    const wepTier = weapon.itemTier ?? 0;
    if (!absorbed) {
      items.push({
        id: 'sash_empty',
        severity: 'high',
        badge: 'Omuz Kuşağı',
        title: 'Kuşakta emilmiş silah yok',
        detail: `Omuz Kuşağı şu an %${getSashAbsorptionPct(sash)} emişle boş bekliyor. Yüksek + ve yüksek kademeli bir silah emdirerek ciddi saldırı gücü alabilirsin.`,
        target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'sash' },
        ...(hasBetterSpareWeapon
          ? { quickAction: 'auto_absorb_best_sash_weapon' as const, quickActionLabel: 'En İyi Yedeği Emdir' }
          : {}),
      });
    } else if (absorbed.upgradeLevel < 15 || absTier < wepTier) {
      const reasons: string[] = [];
      if (absorbed.upgradeLevel < 15) reasons.push(`+${absorbed.upgradeLevel} (hedef +15)`);
      if (absTier < wepTier) {
        const absLabel = absTier > 0 ? getItemTierLabel(absTier) : 'K0';
        const wepLabel = wepTier > 0 ? getItemTierLabel(wepTier) : 'K0';
        reasons.push(`${absLabel} < silah ${wepLabel}`);
      }
      items.push({
        id: 'sash_low',
        severity: absorbed.upgradeLevel < 15 && absTier < wepTier ? 'critical' : 'high',
        badge: 'Omuz Kuşağı',
        title: 'Kuşaktaki silah zayıf kalmış',
        detail: `Emilen "${absorbed.name}" (${reasons.join(', ')}). Daha yüksek +15 veya daha yüksek kademeli bir silah emdirmek kuşağın emiş değerini büyütür.`,
        target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'sash' },
        ...(hasBetterSpareWeapon
          ? { quickAction: 'auto_absorb_best_sash_weapon' as const, quickActionLabel: 'En İyi Yedeği Emdir' }
          : {}),
      });
    }
  }

  // 2. Kasa'da bekleyen yüksek kademeli eşyalar
  const higherVaultItems = vault.filter((it) => {
    const eq = player.equipment[it.slot];
    return (it.itemTier ?? 0) > (eq?.itemTier ?? 0);
  });
  if (higherVaultItems.length > 0) {
    const maxTier = higherVaultItems.reduce((m, it) => Math.max(m, it.itemTier ?? 0), 0);
    const affectedSlots = Array.from(new Set(higherVaultItems.map((it) => SLOT_LABELS[it.slot])));
    items.push({
      id: 'vault_higher_tier',
      severity: 'critical',
      badge: 'Kademe Fırsatı',
      title: `Kasada ${higherVaultItems.length} yüksek kademeli eşya bekliyor`,
      detail: `En yüksek ${getItemTierLabel(maxTier)}! Etkilenen yuvalar: ${affectedSlots.slice(0, 5).join(', ')}${affectedSlots.length > 5 ? '...' : ''}. "Aktar & Kuşan" ile eski eşyanın +15, Evrim, Aspect, Ustalık ve taşlarını kaybetmeden aktar.`,
      target: { kind: 'workspace', tab: 'inventory', subTab: 'vault' },
    });
  }

  // 2b. Kasa'da biriken düşük kademeli (yatırımsız) eşyalar
  const lowVaultCleanable = vault.filter((it) => {
    const eqTier = player.equipment[it.slot]?.itemTier ?? 0;
    const uninvested =
      (it.evolutionTier ?? 0) === 0 &&
      (it.masterworkLevel ?? 0) === 0 &&
      !it.imprintedAspect &&
      !it.sockets.some(Boolean);
    return uninvested && (it.itemTier ?? 0) < eqTier;
  });
  if (lowVaultCleanable.length >= 10) {
    items.push({
      id: 'vault_low_tier_bloat',
      severity: lowVaultCleanable.length >= 40 ? 'high' : 'medium',
      badge: 'Kasa Temizliği',
      title: `Kasada ${lowVaultCleanable.length} eski/yatırımsız eşya yer kaplıyor`,
      detail: `Takılı eşyadan daha düşük kademeli ve gelişimsiz eşyaları tek tıkla parçalayıp kayıt boyutunu küçültebilirsin.`,
      target: { kind: 'workspace', tab: 'inventory', subTab: 'vault' },
      quickAction: 'clean_vault_low_tier',
      quickActionLabel: `${lowVaultCleanable.length} Eski Parçala`,
    });
  }

  // 3. Takılı ekipman eksikleri (+15, Taş, Aspect, Ustalık)
  const missingPlus15 = equippedList.filter((it) => it.upgradeLevel < 15);
  if (missingPlus15.length > 0) {
    items.push({
      id: 'eq_missing_plus15',
      severity: missingPlus15.some((it) => it.slot === 'weapon') ? 'critical' : 'high',
      badge: 'Ekipman',
      title: `${missingPlus15.length} parçada +15 eksik`,
      detail: `Yuvalar: ${missingPlus15.map((it) => `${SLOT_LABELS[it.slot]}(+${it.upgradeLevel})`).join(', ')}.`,
      target: { kind: 'workspace', tab: 'blacksmith' },
      quickAction: 'complete_equipped_upgrades',
      quickActionLabel: 'Eksikleri Tamamla',
    });
  }

  const missingSockets = equippedList.filter((it) => it.sockets.filter(Boolean).length < it.maxSockets);
  if (missingSockets.length > 0) {
    items.push({
      id: 'eq_missing_sockets',
      severity: 'high',
      badge: 'Soket / Taş',
      title: `${missingSockets.length} parçada boş taş yuvası var`,
      detail: `Yuvalar: ${missingSockets.map((it) => `${SLOT_LABELS[it.slot]}(${it.sockets.filter(Boolean).length}/${it.maxSockets})`).join(', ')}.`,
      target: { kind: 'workspace', tab: 'stones' },
      ...(player.stones.length > 0
        ? { quickAction: 'auto_fill_empty_sockets' as const, quickActionLabel: 'En İyi Taşları Tak' }
        : {}),
    });
  }

  const missingAspect = equippedList.filter((it) => !it.imprintedAspect);
  if (unlockedAspectKeys.length > 0 && missingAspect.length > 0) {
    items.push({
      id: 'eq_missing_aspect',
      severity: 'high',
      badge: 'Aspect',
      title: `${missingAspect.length} parçada Aspect basılı değil`,
      detail: `Yuvalar: ${missingAspect.map((it) => SLOT_LABELS[it.slot]).join(', ')}. Güç Kodeksi'nde ${unlockedAspectKeys.length} Aspect açık, tek tıkla sınıfına uygun olanları işleyebilirsin.`,
      target: { kind: 'workspace', tab: 'blacksmith', subTab: 'imprint' },
      quickAction: 'auto_imprint_missing_aspects',
      quickActionLabel: 'Eksik Aspectleri Bas',
    });
  }

  const missingMw = isEndgame
    ? equippedList.filter((it) => (it.masterworkLevel ?? 0) < 12)
    : [];
  if (missingMw.length > 0) {
    items.push({
      id: 'eq_missing_mw',
      severity: 'medium',
      badge: 'Ustalık',
      title: `${missingMw.length} parçada Ustalık 12/12 değil`,
      detail: `Yuvalar: ${missingMw.map((it) => `${SLOT_LABELS[it.slot]}(${it.masterworkLevel ?? 0}/12)`).join(', ')}.`,
      target: { kind: 'workspace', tab: 'blacksmith', subTab: 'masterwork' },
      quickAction: 'complete_equipped_upgrades',
      quickActionLabel: 'Eksikleri Tamamla',
    });
  }

  // 4. Unique Takılar
  const allUniques = player.uniqueAccessories ?? [];
  const validUniqueIds = new Set(allUniques.map((u) => u.id));
  const eqUniqueIds = new Set(
    (player.equippedUniqueIds ?? []).filter((id) => validUniqueIds.has(id))
  );
  if (eqUniqueIds.size < 2 && allUniques.length >= 2) {
    items.push({
      id: 'unique_unequipped',
      severity: 'critical',
      badge: 'Unique Takı',
      title: `Unique Takı yuvası boş (${eqUniqueIds.size}/2)`,
      detail: `Çantanda ${allUniques.length} Unique Takı var ama sadece ${eqUniqueIds.size} tanesi takılı.`,
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'unique' },
      quickAction: 'auto_equip_best_uniques',
      quickActionLabel: 'En İyileri Tak',
    });
  }
  const uniquePairMap = new Map<string, number>();
  let canAffordUniqueMerge = false;
  for (const u of allUniques) {
    if (u.tier >= 4) continue;
    const key = `${u.kind}:${u.tier}`;
    const nextCount = (uniquePairMap.get(key) ?? 0) + 1;
    uniquePairMap.set(key, nextCount);
    if (nextCount >= 3 && player.gold >= getUniqueMergeCostGold(u.tier)) {
      canAffordUniqueMerge = true;
    }
  }
  let mergeablePairs = 0;
  for (const count of uniquePairMap.values()) {
    mergeablePairs += Math.floor(count / 3);
  }
  if (allUniques.length >= 10 || mergeablePairs >= 1) {
    items.push({
      id: 'unique_mergeable',
      severity: mergeablePairs >= 2 ? 'high' : 'medium',
      badge: 'Unique Takı',
      title: `${allUniques.length} takı birikmiş (${mergeablePairs} adet 3'lü birleştirme hazır)`,
      detail: `Aynı tür/kademedeki 3 Unique Takıyı birleştirerek +1/+2/+3 seviyesine çıkarabilirsin.`,
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'unique' },
      ...(canAffordUniqueMerge
        ? { quickAction: 'merge_unique_accessories' as const, quickActionLabel: 'Tümünü Birleştir' }
        : {}),
    });
  }

  // 5. Set parçası israfı (4'lü sette 3 parça veya 5+ parça)
  const setCounts = new Map<string, number>();
  for (const it of equippedList) {
    if (it.setId) setCounts.set(it.setId, (setCounts.get(it.setId) ?? 0) + 1);
  }
  const wastedSets: string[] = [];
  for (const [setId, count] of setCounts.entries()) {
    if (count === 3 || count > 4) {
      const name = ITEM_SET_META[setId as keyof typeof ITEM_SET_META]?.name ?? setId;
      wastedSets.push(`${name} (${count} parça)`);
    }
  }
  if (wastedSets.length > 0) {
    items.push({
      id: 'set_waste',
      severity: 'medium',
      badge: 'Set İsrafı',
      title: 'Ekstra set parçaları boşa duruyor',
      detail: `${wastedSets.join(', ')}. Setler 2 ve 4 parçada bonus verir; 3. veya 5.+ parça ek bonus kazandırmaz, başka bir 2'li sete veya yüksek kademeli eşyaya geçebilirsin.`,
      target: { kind: 'workspace', tab: 'inventory', subTab: 'equipped' },
    });
  }

  // 6. Aspect israfı / Boss Celladı kontrolü
  const equippedAspects = new Set(equippedList.map((it) => it.imprintedAspect).filter(Boolean));
  if ((player.unlockedAspects?.boss_executioner ?? 0) > 0 && !equippedAspects.has('boss_executioner')) {
    items.push({
      id: 'aspect_boss_unused',
      severity: 'critical',
      badge: 'Aspect',
      title: 'Boss Celladı açık ama hiçbir eşyada takılı değil',
      detail: `Güç Kodeksi'nde Boss Celladı (K${player.unlockedAspects?.boss_executioner}) açık olmasına rağmen takılı değil. Boss kesim hızını en çok artıran Aspect'lerden biridir.`,
      target: { kind: 'workspace', tab: 'blacksmith', subTab: 'imprint' },
      quickAction: 'auto_imprint_boss_aspect',
      quickActionLabel: 'Boss Celladı Bas',
    });
  }
  if (equippedAspects.has('vampire_night') && stats.lifestealPct >= 35) {
    const slots = equippedList.filter((it) => it.imprintedAspect === 'vampire_night').map((it) => SLOT_LABELS[it.slot]);
    items.push({
      id: 'aspect_vampire_overcap',
      severity: 'high',
      badge: 'Aspect İsrafı',
      title: 'Vampir Gecesi tavan Can Çalma (%35) yüzünden boşa gidiyor',
      detail: `Takılı yuvalar: ${slots.join(', ')}. Can çalma zaten tavanı (%35) doldurduğu için bu yuvaya hasar/boss Aspect'i işlemek çok daha verimli olur.`,
      target: { kind: 'workspace', tab: 'blacksmith', subTab: 'imprint' },
      quickAction: 'auto_replace_wasted_vampire',
      quickActionLabel: 'Akıllı Değiştir',
    });
  }

  // 7. Ustalık (MW Crit) israfı: AD odaklı kahramanda Yetenek Hasarı crit'i
  if (stats.attackPower > stats.skillPower * 1.4) {
    const mwWasteSlots: string[] = [];
    let mwWasteCount = 0;
    for (const it of equippedList) {
      let itemCrits = 0;
      for (const a of it.affixes) {
        if (a.stat === 'skillDamagePct') {
          itemCrits += it.masterworkCrits?.[a.id] ?? 0;
        }
      }
      if (itemCrits > 0) {
        mwWasteCount += itemCrits;
        mwWasteSlots.push(`${SLOT_LABELS[it.slot]} x${itemCrits}`);
      }
    }
    if (mwWasteCount > 0) {
      items.push({
        id: 'mw_waste_skill_on_ad',
        severity: 'medium',
        badge: 'MW İsrafı',
        title: `Fiziksel karakterde ${mwWasteCount} MW Crit "Yetenek Hasarı"na gelmiş`,
        detail: `Yuvalar: ${mwWasteSlots.join(', ')}. Saldırı gücün Yetenek Gücünden yüksek olduğu için bu MW Crit'leri sıfırlayıp Güç/Krit/Saldırı tarafına düşürmek DPS artırır.`,
        target: { kind: 'workspace', tab: 'blacksmith', subTab: 'masterwork' },
      });
    }
  }

  // 8. Ejderha Çarkı / Cor Draconis & takılmamış yüksek kademe taş
  const dw = player.equippedDragonStones ?? {};
  const mitsiCount = DRAGON_ELEMENTS.filter((el) => dw[el]?.tier === 5).length;
  const corCount = player.corDraconis ?? 0;
  if (mitsiCount < 6 && corCount >= 10) {
    items.push({
      id: 'dragon_mitsi_cor',
      severity: 'high',
      badge: 'Ejderha Simya',
      title: `${corCount.toLocaleString('tr-TR')} Cor Draconis bekliyor (Mitsi: ${mitsiCount}/6)`,
      detail: `Çark henüz 6/6 Mitsi değil. Tek tıkla anında açıp arındırarak ve en iyileri takarak çarkı tamamla.`,
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'alchemy' },
      quickAction: 'open_all_cor_draconis',
      quickActionLabel: 'Aç, Arındır & Tak',
    });
  }
  const bagDragonStones = player.dragonStones ?? [];
  const dsPairMap = new Map<string, number>();
  for (const ds of bagDragonStones) {
    if (ds.tier >= 5) continue;
    const key = `${ds.element}:${ds.tier}`;
    dsPairMap.set(key, (dsPairMap.get(key) ?? 0) + 1);
  }
  let fuseableDragonPairs = 0;
  for (const cnt of dsPairMap.values()) {
    fuseableDragonPairs += Math.floor(cnt / 2);
  }
  if (fuseableDragonPairs >= 1) {
    items.push({
      id: 'dragon_fuseable',
      severity: fuseableDragonPairs >= 5 ? 'high' : 'medium',
      badge: 'Ejderha Simya',
      title: `${fuseableDragonPairs} adet 2'li Ejderha Taşı arındırması hazır`,
      detail: `Çantadaki aynı element ve kademedeki taşları toplu birleştirerek daha yüksek kademeye çıkar.`,
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'alchemy' },
      quickAction: 'fuse_dragon_stones',
      quickActionLabel: 'Tümünü Arındır',
    });
  }
  const upgradeableDragonSlots = DRAGON_ELEMENTS.filter((el) => {
    const eqTier = dw[el]?.tier ?? -1;
    return bagDragonStones.some((ds) => ds.element === el && ds.tier > eqTier);
  });
  if (upgradeableDragonSlots.length > 0) {
    items.push({
      id: 'dragon_better_in_bag',
      severity: 'high',
      badge: 'Ejderha Simya',
      title: `Çantada daha yüksek kademeli Ejderha Taşı var (${upgradeableDragonSlots.length} yuva)`,
      detail: `Yuvalar: ${upgradeableDragonSlots.map((el) => DRAGON_ELEMENT_DEFS[el].name).join(', ')}. Tek tıkla takabilir veya filtre ekranından inceleyebilirsin.`,
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'alchemy' },
      quickAction: 'equip_best_dragon_stones',
      quickActionLabel: 'En İyileri Tak',
    });
  }

  // 9. Yükseliş 3.0 kontrolleri (Silah Ruhu, Ruh Özü, Bölge Hakimiyeti)
  const asc = ensureAscensionState(player);
  if (asc.egoCharge >= 100) {
    items.push({
      id: 'asc_ego_ready',
      severity: 'high',
      badge: 'Yükseliş 3.0',
      title: `Silah Ruhu şarjı %${Math.round(asc.egoCharge)} (HAZIR)`,
      detail: `Silah Ruhu (Ego) tamamen doldu; aktive edip/seviye atlatarak ek güç aç.`,
      target: { kind: 'ascension_modal', tab: 'ego' },
      quickAction: 'trigger_ego_burst',
      quickActionLabel: 'Ruh Patlat',
    });
  }
  if (asc.soulEssence >= 1000) {
    items.push({
      id: 'asc_soul_essence',
      severity: asc.unlockedMounts.length < 4 ? 'high' : 'medium',
      badge: 'Yükseliş 3.0',
      title: `${asc.soulEssence.toLocaleString('tr-TR')} Ruh Özü birikmiş`,
      detail:
        asc.unlockedMounts.length < 4
          ? `Bineklerin ${asc.unlockedMounts.length}/4 açık. Ruh Özünü yeni binek, eyer veya Ruh Bağı yükseltmesine harca.`
          : `Ruh Özünü Ruh Bağı, Element Çekirdeği veya dönüştürme için kullanabilirsin.`,
      target: { kind: 'ascension_modal', tab: asc.unlockedMounts.length < 4 ? 'mounts' : 'soullink' },
    });
  }
  const readyZoneCount = getReadyConquestCount(asc);
  if (readyZoneCount > 0) {
    const readyNames = ZONE_CONQUEST_DEFS.filter(
      (z) => (asc.conquestPoints[z.index] ?? 0) >= z.targetPoints && !asc.claimedZones.includes(z.index)
    )
      .slice(0, 3)
      .map((z) => z.name);
    items.push({
      id: 'asc_zones_ready',
      severity: 'high',
      badge: 'Fetih Hazır',
      title: `${readyZoneCount} bölge bayrağı toplanmaya hazır!`,
      detail: `${readyNames.join(', ')}${readyZoneCount > 3 ? '...' : ''} bölgelerinden kalıcı altın ve Ruh Özü ödülünü hemen al.`,
      target: { kind: 'ascension_modal', tab: 'conquest' },
      quickAction: 'claim_ready_conquest',
      quickActionLabel: 'Bayrakları Topla',
    });
  } else if (asc.claimedZones.length < 10 && isEndgame) {
    items.push({
      id: 'asc_zones_unclaimed',
      severity: 'medium',
      badge: 'Yükseliş 3.0',
      title: `Bölge Hakimiyeti ${asc.claimedZones.length}/10`,
      detail: `Tamamlanmış/alınmamış bölge ödüllerini kontrol edip kalıcı bonusları topla.`,
      target: { kind: 'ascension_modal', tab: 'conquest' },
    });
  }

  // 10. Biyolog Özütü birikmesi
  const bioStage = player.biologist?.stageIndex ?? 0;
  const bioExtracts = player.biologistExtracts ?? 0;
  if (bioStage >= BIOLOGIST_QUESTS.length && bioExtracts > 0) {
    items.push({
      id: 'bio_extracts_unused',
      severity: 'medium',
      badge: 'Biyolog',
      title: `Biyolog bitti ama ${bioExtracts} Özüt boşta`,
      detail: `Tüm Biyolog görevleri tamamlandı. Fazla özütleri tek tıkla Rün Özüne çevirebilir veya Biyolog sekmesinden başka ödül seçebilirsin.`,
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'biologist' },
      quickAction: 'convert_bio_extracts',
      quickActionLabel: 'Rün Özüne Çevir',
    });
  }

  // 11. Uzmanlık 2.0, Kader Özü, Sandık, Monster Stone, Kaos Taşı, Taş & Kayıt Boyutu
  const sp2 = ensureSpec2State(player);
  if (sp2.specPoints > 0) {
    items.push({
      id: 'spec2_points',
      severity: 'critical',
      badge: 'Uzmanlık 2.0',
      title: `${sp2.specPoints} Uzmanlık 2.0 puanı boşta`,
      detail: `Yetenek → Uzmanlık 2.0 sekmesinden puanları dağıt veya prestij/dönüşüm kullan.`,
      target: { kind: 'workspace', tab: 'skills', subTab: 'spec2' },
    });
  }

  const astral = player.astralEssence ?? 0;
  if (astral >= 500) {
    items.push({
      id: 'astral_essence',
      severity: 'medium',
      badge: 'Kader Özü',
      title: `${astral.toLocaleString('tr-TR')} Kader Özü birikmiş`,
      detail: `Omega Laboratuvarı veya özel geliştirmelerde değerlendirilebilir.`,
      target: { kind: 'omega_modal', tab: 'item_lab' },
    });
  }

  if (player.chests.length >= 10) {
    items.push({
      id: 'chests_pending',
      severity: 'medium',
      badge: 'Sandık',
      title: `${player.chests.length} açılmamış sandık bekliyor`,
      detail: `Envanter → Sandıklar sekmesinden veya tek tıkla açarak kademeli eşya ve taş yakala.`,
      target: { kind: 'workspace', tab: 'inventory', subTab: 'chests' },
      quickAction: 'open_all_chests',
      quickActionLabel: `${player.chests.length} Sandık Aç`,
    });
  }

  if ((player.monsterStones ?? 0) >= 10) {
    items.push({
      id: 'monster_stones',
      severity: (player.monsterStones ?? 0) >= 50 ? 'high' : 'medium',
      badge: 'Monster Stone',
      title: `${player.monsterStones} Monster Stone birikmiş`,
      detail: `Tek tıkla toplu kullanıp hızlıca altın, malzeme, Cor Draconis ve Unique Takı topla.`,
      target: { kind: 'special_modal' },
      quickAction: 'burn_monster_stones',
      quickActionLabel: `Toplu Kullan (${player.monsterStones})`,
    });
  }

  if (player.chaosStoneReady) {
    items.push({
      id: 'chaos_ready',
      severity: 'high',
      badge: 'Kaos Taşı',
      title: 'Kaos Taşı istilası HAZIR!',
      detail: `Ücretsiz ekstra ödül ve yüksek kademe ganimet için Kaos Taşı bossunu başlat.`,
      target: { kind: 'special_modal' },
    });
  }

  const maxStones = getPlayerMaxStones(player);
  if (player.stones.length >= Math.max(200, Math.floor(maxStones * 0.75))) {
    items.push({
      id: 'stones_crowded',
      severity: player.stones.length >= Math.floor(maxStones * 0.9) ? 'high' : 'medium',
      badge: 'Taş Çantası',
      title: `Taş çantası doluyor (${player.stones.length}/${maxStones})`,
      detail: `Aynı kademe taşları tek tıkla birleştirip çantayı ve kayıt boyutunu ferahlat.`,
      target: { kind: 'workspace', tab: 'stones' },
      quickAction: 'compact_stones_bag',
      quickActionLabel: 'Toplu Birleştir',
    });
  }

  const saveKb = computeSaveSizeKb(player);
  const bulkAuto = player.bulkAutoEnabled ?? true;
  if (!bulkAuto || saveKb >= 250) {
    items.push({
      id: 'save_hygiene',
      severity: saveKb >= 320 ? 'high' : 'medium',
      badge: 'Kayıt / Oto',
      title: !bulkAuto ? 'Oto Sat/Parçala kapalı' : `Kayıt boyutu büyüyor (~${saveKb} KB)`,
      detail: !bulkAuto
        ? `Oto Sat/Parçala kapalı olduğu için çanta ve kayıt dosyası hızla şişebilir (~${saveKb} KB).`
        : `Tek tık optimizasyonla Ejderha/normal taşları sıkıştırıp eski kayıt yükünü temizle.`,
      target: { kind: 'workspace', tab: 'inventory', subTab: 'bag' },
      ...(!bulkAuto
        ? { quickAction: 'enable_bulk_auto' as const, quickActionLabel: "Oto Sat'ı Aç" }
        : { quickAction: 'optimize_save' as const, quickActionLabel: 'Kayıt Optimize Et' }),
    });
  }

  return items.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
}

function formatItemLine(item: Item, player: PlayerProgress): string {
  const gaCount = item.affixes.filter((a) => a.isGreater).length;
  const stars = gaCount > 0 ? ` ${'★'.repeat(Math.min(3, gaCount))}` : '';
  const upg = item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : '';
  const evo = (item.evolutionTier ?? 0) > 0 ? ` [Evrim K${(item.evolutionTier ?? 0) + 1}]` : '';
  const mw = (item.masterworkLevel ?? 0) > 0 ? ` [Ustalık ${item.masterworkLevel}/12]` : '';
  const setTxt = item.setId ? ` {${ITEM_SET_META[item.setId].name}}` : '';
  const aspTxt = item.imprintedAspect
    ? ` [Aspect: ${ASPECT_DEFS[item.imprintedAspect].name} K${player.unlockedAspects?.[item.imprintedAspect] ?? 1}]`
    : '';
  const sockUsed = item.sockets.filter(Boolean).length;
  const sockTxt = ` (Taş: ${sockUsed}/${item.maxSockets})`;

  const critEntries = item.affixes
    .filter((a) => (item.masterworkCrits?.[a.id] ?? 0) > 0)
    .map((a) => `${STAT_LABELS[a.stat].label} x${item.masterworkCrits?.[a.id]} (+${getEffectiveAffixValue(a, item)}${STAT_LABELS[a.stat].suffix})`);
  const critTxt = critEntries.length > 0 ? ` | MW Crit: ${critEntries.join(', ')}` : '';
  const tierTxt = (item.itemTier ?? 0) > 0 ? ` ◆${getItemTierLabel(item.itemTier)}` : '';
  const awkTxt = item.awakenedPerk
    ? ` [Uyanış: ${item.awakenedPerk.label}]`
    : item.awakenGoal
    ? ` [Uykuda: ${item.awakenKills ?? 0}/${item.awakenGoal}]`
    : '';

  return `- ${SLOT_LABELS[item.slot]}: ${item.name}${upg}${stars}${tierTxt} (${RARITY_META[item.rarity].label}, Sv.${item.itemLevel}, K%${item.qualityPct ?? 100})${evo}${mw}${setTxt}${aspTxt}${awkTxt}${sockTxt}${critTxt}`;
}

export function buildAnalysisReport(player: PlayerProgress, stats: ComputedStats): string {
  const clsName = (HERO_CLASSES[player.heroClass] ?? HERO_CLASSES.warrior).name;
  const subName = player.subclass ? SUBCLASS_DEFS[player.subclass]?.name ?? player.subclass : 'Seçilmedi';
  const diffLabel = (DIFFICULTY_META[player.difficulty ?? 'torment'] ?? DIFFICULTY_META.torment).label;
  const titleName = player.activeTitle ? TITLE_DEFS[player.activeTitle]?.name ?? player.activeTitle : 'Yok';

  const mats = (Object.keys(MATERIAL_META) as MaterialId[])
    .map((k) => `${MATERIAL_META[k].label}: ${(player.materials[k] ?? 0).toLocaleString('tr-TR')}`)
    .join(' | ');

  const equippedLines = ALL_EQUIP_SLOTS.map((slot) => {
    const it = player.equipment[slot];
    return it ? formatItemLine(it, player) : `- ${SLOT_LABELS[slot]}: (Boş)`;
  });

  // Biologist
  const bio = player.biologist;
  const bioStage = bio?.stageIndex ?? 0;
  const curBio = BIOLOGIST_QUESTS[bioStage];
  const bioText = curBio
    ? `Aşama ${bioStage + 1}/${BIOLOGIST_QUESTS.length} (${curBio.itemName}: ${bio?.delivered ?? 0}/${curBio.target} teslim, ${bio?.collected ?? 0} çantada) | Özüt: ${player.biologistExtracts ?? 0}`
    : `Tümü Tamamlandı (${BIOLOGIST_QUESTS.length}/${BIOLOGIST_QUESTS.length}) | Özüt: ${player.biologistExtracts ?? 0}`;

  // Dragon Stone Wheel
  const dw = player.equippedDragonStones ?? {};
  const dwBonus = computeDragonWheelBonuses(dw, player.dragonWheelActive, player.dragonWheelEnergySec ?? 0);
  const dwList = DRAGON_ELEMENTS.map((el) => {
    const ds = dw[el];
    return ds ? `${DRAGON_ELEMENT_DEFS[el].name}:${DRAGON_TIER_NAMES[ds.tier]}` : `${DRAGON_ELEMENT_DEFS[el].name}:Boş`;
  }).join(', ');
  const energyMin = Math.floor((player.dragonWheelEnergySec ?? 0) / 60);

  // Sash
  const sash = player.sash ?? { grade: 0, absorbedItem: null };
  const sashGrade = SASH_GRADES[Math.min(SASH_GRADES.length - 1, sash.grade)];
  const sashText = `${sashGrade.name} (%${getSashAbsorptionPct(sash)} emiş) | Emilen: ${
    sash.absorbedItem ? `${sash.absorbedItem.name} (+${sash.absorbedItem.upgradeLevel})` : 'Yok'
  }`;

  // Unique Accessories
  const eqUniqueIds = new Set(player.equippedUniqueIds ?? []);
  const allUniques = player.uniqueAccessories ?? [];
  const eqUniques = allUniques.filter((u) => eqUniqueIds.has(u.id)).map(getUniqueAccessoryName);

  // Codex Aspects
  const unlockedAspectKeys = ASPECT_ORDER.filter((id) => (player.unlockedAspects?.[id] ?? 0) > 0);
  const aspectsSummary = unlockedAspectKeys.length
    ? unlockedAspectKeys.map((id) => `${ASPECT_DEFS[id].name}(K${player.unlockedAspects?.[id]})`).join(', ')
    : 'Henüz açılan Aspect yok';

  // Constellation
  const constTotal = Object.values(player.constellation ?? {}).reduce((a, b) => a + (b ?? 0), 0);

  // Active Pet
  const petName = player.activePetId
    ? `${PET_DEFS[player.activePetId]?.name ?? player.activePetId} (Sv.${player.pets?.[player.activePetId] ?? 1}, Tasma Sv.${player.petGearLevels?.[player.activePetId] ?? 0})`
    : 'Yok';

  // Set bonuses
  const activeSets = stats.setBonuses.filter((sb) => sb.active);
  const setText = activeSets.length > 0
    ? activeSets.map((sb) => `${sb.label} (${sb.count} parça: ${sb.bonusText})`).join(', ')
    : 'Aktif set yok';

  const diagnostics = buildSmartDiagnostics(player, stats);
  const diagLines =
    diagnostics.length > 0
      ? diagnostics.map((d) => {
          const sev = d.severity === 'critical' ? '[KRİTİK]' : d.severity === 'high' ? '[YÜKSEK]' : '[ORTA]';
          return `- ${sev} (${d.badge}) ${d.title}: ${d.detail}`;
        })
      : ['- Önemli eksik veya israf tespit edilmedi!'];

  const lines = [
    `=== ZİNDAN YÜKSELİŞİ — TAM ANALİZ RAPORU ===`,
    `İsim: ${player.playerName || 'İsimsiz Kahraman'} | Sınıf: ${clsName} (${subName}) | Ünvan: ${titleName}`,
    `Zorluk: ${diffLabel} | Zindan Kademesi: K${player.dungeonTier ?? 0} (∞) | Seviye: Sv.${player.level} | Kat: ${player.currentFloor}/100 (En Yüksek: ${player.highestFloor})`,
    `Prestij: ZP ${player.prestige} · KP ${player.charPrestige ?? 0} | Kadim Kule Rekor: Kat ${player.highestTowerFloor ?? 0}`,
    `Altın: ${formatBigNum(player.gold)} | Kader Özü: ${(player.astralEssence ?? 0).toLocaleString('tr-TR')} | Rün Özü: ${(player.runeShards ?? 0).toLocaleString('tr-TR')} | Boş Puan: ${player.statPoints} Statü / ${player.skillPoints} Yetenek / ${player.starPoints ?? 0} Yıldız`,
    `Malzemeler: ${mats}`,
    ``,
    `--- SAVAŞ İSTATİSTİKLERİ ---`,
    `HP: ${formatBigNum(stats.maxHp)} | MP: ${formatBigNum(stats.maxMp)} | Zırh: ${formatBigNum(stats.armor)} | Kaçınma: %${stats.dodgePct.toFixed(1)}`,
    `Saldırı: ${formatBigNum(stats.attackPower)} | Yetenek Gücü: ${formatBigNum(stats.skillPower)} | Hız: ${stats.attackSpeed.toFixed(2)}/sn`,
    `Kritik: %${stats.critChance.toFixed(1)} / %${stats.critDamage.toFixed(0)} | Can Çalma: %${stats.lifestealPct.toFixed(1)} | Boss Hasarı: +%${stats.bossDamagePct.toFixed(0)}`,
    `Tavan Aşımı (Overcap): KritHasar +%${stats.overcapCritDmg ?? 0} | Çoklu Vuruş %${stats.overcapMultiHitPct ?? 0} | Hsr.Azaltma %${stats.overcapDmgRedPct ?? 0} | Can +%${stats.overcapHpPct ?? 0}`,
    `Set Bonusları: ${setText}`,
    `Bonuslar: EXP +%${stats.expBonusPct.toFixed(0)} | Altın +%${stats.goldBonusPct.toFixed(0)} | Eşya +%${stats.itemDropPct.toFixed(0)}`,
    ``,
    `--- TAKILI EKİPMAN ---`,
    ...equippedLines,
    ``,
    `--- ÇANTA, KASA & GRUP ---`,
    `Çanta: ${player.inventory.length}/${getPlayerMaxInventory(player)} | Kasa: ${(player.vault ?? []).length} | Taş: ${player.stones.length}/${getPlayerMaxStones(player)} | Sandık: ${player.chests.length}`,
    `Oto Kasa: ${player.autoVaultEnabled ? 'AÇIK' : 'KAPALI'} | Oto Sat/Parçala: ${(player.bulkAutoEnabled ?? true) ? 'AÇIK' : 'KAPALI'} | Oto Kademe Tırmanış: ${player.autoTierPush ? 'AÇIK' : 'KAPALI'}`,
    `Kayıt Boyutu: ~${computeSaveSizeKb(player)} KB`,
    `Grup: ${1 + (player.party?.length ?? 0)}/10 (Grup Bağı Sv.${player.partyBondLevel ?? 1}) | Pet: ${petName}`,
    `Bilet: ${player.dungeonTickets ?? 0} | Kaos Taşı: ${player.chaosStoneReady ? 'HAZIR!' : `${player.chaosKillCounter ?? 0}/60`} | Monster Stone: ${player.monsterStones ?? 0}`,
    `Takımyıldız: ${constTotal} toplam kademe | Aktif Lanet: ${(player.activeCurses ?? []).length} | Yadigâr: ${(player.relics ?? []).length}`,
    `Aktif Taktik: ${(player.activeTactics ?? []).join(', ') || 'Yok'} | İksir: Sv.${player.potionLevel ?? 1}`,
    ``,
    `--- KADİM RÜNLER (V6) ---`,
    `Rünler (${(player.runes ?? []).length} adet, Takılı ${(player.equippedRuneIds ?? []).length}/6): ${(player.runes ?? []).filter((r) => (player.equippedRuneIds ?? []).includes(r.id)).map((r) => `${RUNE_TYPES_META[r.type].name} K${r.tier}${r.polish > 0 ? `+${r.polish}` : ''}`).join(', ') || 'Takılı rün yok'}`,
    `Aktif Rezonanslar: ${(stats.activeRuneResonances ?? []).join(' | ') || 'Yok'}`,
    ``,
    ...(() => {
      const sp2 = ensureSpec2State(player);
      const br = sp2.activeBranchId ? SPEC2_BRANCHES[sp2.activeBranchId] : null;
      const inv = getBranchInvestedRanks(sp2, sp2.activeBranchId);
      return [
        `--- UZMANLIK 2.0 ---`,
        `Dal: ${br ? br.name : 'Seçilmedi'} | Uzm. Sv.${sp2.specLevel} | Puan: ${sp2.specPoints} | Yatırılan: ${inv} kademe | Prestij: ${sp2.totalPrestige} (Aktif: ${sp2.activeBranchId ? sp2.prestige[sp2.activeBranchId] ?? 0 : 0})`,
        `Aktif Yetenekler: ${sp2.equippedActiveIds.length}/3 | Kayıtlı Şablon: ${sp2.templates.length}`,
        ``,
      ];
    })(),
    `--- EFSANE SİSTEMLER (Metin2 / KO / D4) ---`,
    `Biyolog: ${bioText}`,
    `Ejderha Çarkı: ${player.dragonWheelActive ? 'AÇIK' : 'KAPALI'} (${energyMin} dk enerji, ${player.corDraconis ?? 0} Cor Draconis, ${dwBonus.equippedCount}/6 takılı${dwBonus.setActive ? ' - SET AKTİF' : ''})`,
    `  Yuvalar: ${dwList}`,
    `Omuz Kuşağı: ${sashText}`,
    `Unique Takılar (${allUniques.length} adet): Takılı [${eqUniques.join(', ') || 'Yok'}]`,
    `Güç Kodeksi (${unlockedAspectKeys.length}/${ASPECT_ORDER.length}): ${aspectsSummary}`,
    ``,
    ...(() => {
      const asc = ensureAscensionState(player);
      const vault = player.vault ?? [];
      const maxVaultTier = vault.reduce((m, it) => Math.max(m, it.itemTier ?? 0), 0);
      const maxVaultCount = maxVaultTier > 0 ? vault.filter((it) => (it.itemTier ?? 0) === maxVaultTier).length : 0;
      const higherVaultCount = vault.filter((it) => {
        const eq = player.equipment[it.slot];
        return (it.itemTier ?? 0) > (eq?.itemTier ?? 0);
      }).length;
      const bestiaryTotal = Object.values(asc.bestiaryKills).reduce((a, b) => a + (b ?? 0), 0);
      const activeEls = asc.activeElements.map((id) => `${ELEMENT_CORES[id].name} Sv.${asc.elementLevels[id] ?? 1}`).join(', ') || 'Yok';
      const mountTxt = asc.activeMountId
        ? `${MOUNTS[asc.activeMountId].name} (Eyer Sv.${asc.saddleLevels[asc.activeMountId] ?? 1})`
        : 'Yok';
      const soulTotal = Object.values(asc.soulLinkLevels).reduce((a, b) => a + (b ?? 0), 0);
      const egoName = EGO_PERSONALITIES[asc.egoPersonality]?.name ?? asc.egoPersonality;
      const gateTxt = player.activeGateBuff && isGateBuffActive(player.activeGateBuff) ? player.activeGateBuff.label : 'Yok';
      return [
        `--- YÜKSELİŞ 3.0 & AKTİF KADEMELER ---`,
        `Kasa En Yüksek Kademe: ${maxVaultTier > 0 ? `${getItemTierLabel(maxVaultTier)} (${maxVaultCount} adet)` : 'K0 (Temel)'} | Kuşanılıdan Yüksek Kademe: ${higherVaultCount} adet`,
        `Ruh Özü: ${asc.soulEssence.toLocaleString('tr-TR')} | Ansiklopedi: ${bestiaryTotal.toLocaleString('tr-TR')} leş (Mühür: ${asc.equippedSeals.length}/2)`,
        `Element Çekirdeği: ${activeEls} | Bölge Hakimiyeti: ${asc.claimedZones.length}/10`,
        `Silah Ruhu: ${egoName} Sv.${asc.egoLevel} (Şarj %${Math.round(asc.egoCharge)}) | Binek: ${mountTxt} (${asc.unlockedMounts.length}/4) | Ruh Bağı Toplam: ${soulTotal}`,
        `Aktif Kapı Etkisi: ${gateTxt}`,
      ];
    })(),
    ``,
    `--- OTOMATİK EKSİK ANALİZİ (${diagnostics.length} bulgu) ---`,
    ...diagLines,
    `==========================================`,
  ];

  return lines.join('\n');
}

export function exportSaveJson(player: PlayerProgress, floor100Cleared: boolean): string {
  return JSON.stringify(
    {
      format: 'zindan_yukselisi_backup_v1',
      exportedAt: new Date().toISOString(),
      floor100Cleared,
      player,
    },
    null,
    2
  );
}

export function parseImportedSaveJson(
  raw: string
): { player: PlayerProgress; floor100Cleared: boolean } | { error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { error: 'Lütfen kayıt JSON metnini yapıştır.' };

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { error: 'Geçersiz JSON biçimi. Kopyaladığın metnin eksiksiz olduğundan emin ol.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { error: 'Kayıt verisi okunamadı.' };
  }

  const obj = parsed as Record<string, unknown>;
  // Accept both wrapped backup format and direct PlayerProgress object
  const candidatePlayer = (obj.player && typeof obj.player === 'object' ? obj.player : obj) as Partial<PlayerProgress>;
  const heroClass = candidatePlayer.heroClass;
  if (!heroClass || !VALID_CLASSES.includes(heroClass)) {
    return { error: 'Bu JSON geçerli bir Zindan Yükselişi kaydı içermiyor.' };
  }
  if (typeof candidatePlayer.level !== 'number' || typeof candidatePlayer.gold !== 'number') {
    return { error: 'Kayıt verisinde eksik karakter alanları bulundu.' };
  }

  const sanitized = sanitizePlayerItemLevels(candidatePlayer as PlayerProgress);
  return {
    player: sanitized,
    floor100Cleared: Boolean(obj.floor100Cleared),
  };
}

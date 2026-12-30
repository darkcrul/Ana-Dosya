import React, { useEffect, useMemo, useState } from 'react';
import { arePanelDataPropsEqual } from '../utils/panelMemo';
import { InfoTogglePanel } from './InfoTogglePanel';
import { InfoTopicId } from '../data/gameEncyclopedia';
import { Combine, Flame, Gem, RefreshCw, Search, Sparkles, X } from 'lucide-react';
import {
  ALL_EQUIP_SLOTS,
  canSynthesizeHybrid,
  getRuneLevelMult,
  getStoneBlessCost,
  getStoneBlessMult,
  MAX_RUNE_LEVEL,
  MAX_STONE_BLESS,
  STONE_BLESS_LABELS,
} from '../data/deepSystems';
import {
  RARITY_META,
  SLOT_LABELS,
  SPECIAL_ABILITY_META,
  STAT_LABELS,
  STONE_KINDS_META,
  STONE_TIER_NAMES,
} from '../data/itemsAndStones';
import {
  ALL_RUNE_TYPES,
  computeRuneTotals,
  CRAFTABLE_STONE_KINDS,
  getActiveRuneResonances,
  getRuneCraftCost,
  getRunePolishCost,
  getRuneUpgradeTierCost,
  getRuneValues,
  getStoneCraftCost,
  getStoneTierLabelSafe,
  MAX_EQUIPPED_RUNES,
  RUNE_TYPES_META,
} from '../data/runeAndCraftSystems';
import { HeroClass, Item, PlayerProgress, RuneTypeId, Stone, StoneKind } from '../types/game';
import { getEffectiveAffixValue } from '../utils/statsEngine';

interface StoneForgePanelProps {
  player: PlayerProgress;
  onFuseStones: (sampleStone: Stone, max?: boolean) => void;
  onFuseAllStones: () => void;
  onSocketStone: (itemId: string, socketIdx: number, stoneId: string) => void;
  onUnsocketStone: (itemId: string, socketIdx: number) => void;
  onModifyAffixWithStone: (itemId: string, affixId: string, stoneId: string) => void;
  onBlessStone: (stoneId: string, max?: boolean) => void;
  onSynthesizeHybrid: (stoneIdA: string, stoneIdB: string) => void;
  onEvolveRune: (sampleStone: Stone) => void;
  onEvolveAllRunes: () => void;
  onCraftStone?: (kind: StoneKind, tier: 1 | 2 | 3 | 4 | 5 | 6, qty: number) => void;
  onCraftRune?: (type?: RuneTypeId) => void;
  onToggleEquipRune?: (runeId: string) => void;
  onUpgradeRuneTier?: (runeId: string, max?: boolean) => void;
  onPolishRune?: (runeId: string, max?: boolean) => void;
  onFuseAllRunes?: () => void;
  onAutoSynthesizeHybrids?: () => void;
  onSalvageStonesByMaxTier?: (maxTier: number) => void;
  onUpgradeAllRunes?: () => void;
  onPolishAllRunes?: () => void;
  onAutoSocketBestEquipped?: () => void;
  navRequest?: { nonce: number; subTab?: string };
}

type StoneFilterCategory = 'all' | 'recommended' | 'rune' | 'combat' | 'farm';
type TierFilter = 'all' | '3+' | '4+' | '5+';

const RECOMMENDED_KINDS_BY_CLASS: Record<HeroClass, StoneKind[]> = {
  warrior: ['ruby', 'bloodstone', 'diamond', 'rune', 'hybrid'],
  mage: ['sapphire', 'diamond', 'wisdom', 'rune', 'hybrid'],
  ninja: ['emerald', 'diamond', 'bloodstone', 'rune', 'hybrid'],
  paladin: ['ruby', 'bloodstone', 'diamond', 'rune', 'hybrid'],
  necromancer: ['sapphire', 'bloodstone', 'emerald', 'rune', 'hybrid'],
  archer: ['emerald', 'diamond', 'ruby', 'rune', 'hybrid'],
};

const COMBAT_KINDS = new Set<StoneKind>(['ruby', 'sapphire', 'emerald', 'diamond', 'bloodstone', 'hybrid']);
const FARM_KINDS = new Set<StoneKind>(['wisdom', 'treasure']);

export const StoneForgePanel: React.FC<StoneForgePanelProps> = React.memo(({
  player,
  onFuseStones,
  onFuseAllStones,
  onSocketStone,
  onUnsocketStone,
  onModifyAffixWithStone,
  onBlessStone,
  onSynthesizeHybrid,
  onEvolveRune,
  onEvolveAllRunes,
  onCraftStone,
  onCraftRune,
  onToggleEquipRune,
  onUpgradeRuneTier,
  onPolishRune,
  onAutoSocketBestEquipped,
  onFuseAllRunes,
  onAutoSynthesizeHybrids,
  onSalvageStonesByMaxTier,
  onUpgradeAllRunes,
  onPolishAllRunes,
  navRequest,
}) => {
  const equippedItems = ALL_EQUIP_SLOTS.map((s) => ({ slot: s, item: player.equipment[s] }));
  const allItems: Array<{ item: Item; equipped: boolean }> = [
    ...equippedItems
      .filter((x): x is { slot: (typeof ALL_EQUIP_SLOTS)[number]; item: Item } => x.item !== null)
      .map(({ item }) => ({ item, equipped: true })),
    ...player.inventory.map((item) => ({ item, equipped: false })),
  ];

  const [subTab, setSubTab] = useState<'fuse' | 'craft' | 'socket' | 'alchemy' | 'runes'>('socket');
  const [craftKind, setCraftKind] = useState<StoneKind>('ruby');
  const [craftTier, setCraftTier] = useState<1 | 2 | 3 | 4 | 5 | 6>(3);
  const [runeCraftType, setRuneCraftType] = useState<RuneTypeId | 'random'>('random');

  useEffect(() => {
    const s = navRequest?.subTab;
    if (s === 'fuse' || s === 'craft' || s === 'socket' || s === 'alchemy' || s === 'runes') {
      setSubTab(s);
    }
  }, [navRequest?.nonce, navRequest?.subTab]);
  const [hybridA, setHybridA] = useState<string>('');
  const [hybridB, setHybridB] = useState<string>('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(
    allItems[0]?.item.id ?? null
  );
  const [selectedStoneKey, setSelectedStoneKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<StoneFilterCategory>('all');
  const [kindFilter, setKindFilter] = useState<StoneKind | 'all'>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [onlyStatStones, setOnlyStatStones] = useState<boolean>(false);

  const selectedItem =
    allItems.find((x) => x.item.id === selectedItemId)?.item || allItems[0]?.item || null;

  const firstEmptySocketIdx = selectedItem
    ? selectedItem.sockets.findIndex((s) => s === null)
    : -1;

  const recommendedKinds = RECOMMENDED_KINDS_BY_CLASS[player.heroClass];

  const describeStone = (st: Stone): string => {
    const bMult = getStoneBlessMult(st.blessLevel ?? 0);
    const parts: string[] = [];
    if (st.stat && st.statValue) {
      const sl = STAT_LABELS[st.stat];
      parts.push(`+${Number((st.statValue * bMult).toFixed(1))}${sl.suffix} ${sl.label}`);
    }
    if (st.secondaryStat && st.secondaryValue) {
      const sl2 = STAT_LABELS[st.secondaryStat];
      parts.push(`+${Number((st.secondaryValue * bMult).toFixed(1))}${sl2.suffix} ${sl2.label}`);
    }
    if (st.specialAbility) {
      const rl = getRuneLevelMult(st.runeLevel ?? 1);
      parts.push(`Rün ${rl.label}: ${SPECIAL_ABILITY_META[st.specialAbility].name}`);
    }
    if ((st.blessLevel ?? 0) > 0) {
      parts.unshift(STONE_BLESS_LABELS[st.blessLevel!]);
    }
    return parts.join(' · ');
  };

  // Group identical stones once for both Fusion and Socketing
  const groupedStones = useMemo(() => {
    const map = new Map<string, { key: string; sample: Stone; count: number; ids: string[] }>();
    for (const st of player.stones) {
      const key = `${st.kind}-${st.tier}-${st.specialAbility || 'none'}-${st.runeLevel ?? 1}-${st.blessLevel ?? 0}`;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        existing.ids.push(st.id);
      } else {
        map.set(key, { key, sample: st, count: 1, ids: [st.id] });
      }
    }
    return Array.from(map.values());
  }, [player.stones]);

  const fuseSortedGroups = useMemo(() => {
    return [...groupedStones].sort((a, b) => {
      const aCan = a.count >= 2 && a.sample.tier < 6 ? 1 : 0;
      const bCan = b.count >= 2 && b.sample.tier < 6 ? 1 : 0;
      if (aCan !== bCan) return bCan - aCan;
      if (a.sample.tier !== b.sample.tier) return b.sample.tier - a.sample.tier;
      return a.sample.name.localeCompare(b.sample.name, 'tr');
    });
  }, [groupedStones]);

  const fusableCount = fuseSortedGroups.filter(
    (g) => g.count >= 2 && g.sample.tier < 6
  ).length;

  // Present stone kinds in bag for quick kind filter pills
  const presentKinds = useMemo(() => {
    const set = new Set<StoneKind>();
    for (const g of groupedStones) set.add(g.sample.kind);
    return (Object.keys(STONE_KINDS_META) as StoneKind[]).filter((k) => set.has(k));
  }, [groupedStones]);

  // Filtered + sorted grouped stones for the Socket / Modify tab
  const socketFilteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr');
    const minTier = tierFilter === '5+' ? 5 : tierFilter === '4+' ? 4 : tierFilter === '3+' ? 3 : 1;

    return groupedStones
      .filter(({ sample }) => {
        if (sample.tier < minTier) return false;
        if (kindFilter !== 'all' && sample.kind !== kindFilter) return false;
        if (onlyStatStones && !sample.stat) return false;
        if (categoryFilter === 'recommended' && !recommendedKinds.includes(sample.kind)) return false;
        if (categoryFilter === 'rune' && sample.kind !== 'rune') return false;
        if (categoryFilter === 'combat' && !COMBAT_KINDS.has(sample.kind)) return false;
        if (categoryFilter === 'farm' && !FARM_KINDS.has(sample.kind)) return false;
        if (q) {
          const hay = [
            sample.name,
            STONE_KINDS_META[sample.kind].baseName,
            sample.stat ? STAT_LABELS[sample.stat].label : '',
            sample.secondaryStat ? STAT_LABELS[sample.secondaryStat].label : '',
            sample.specialAbility ? SPECIAL_ABILITY_META[sample.specialAbility].name : '',
            sample.specialAbility ? SPECIAL_ABILITY_META[sample.specialAbility].desc : '',
          ]
            .join(' ')
            .toLocaleLowerCase('tr');
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aRec = recommendedKinds.includes(a.sample.kind) ? 1 : 0;
        const bRec = recommendedKinds.includes(b.sample.kind) ? 1 : 0;
        if (a.sample.tier !== b.sample.tier) return b.sample.tier - a.sample.tier;
        if (aRec !== bRec) return bRec - aRec;
        return a.sample.name.localeCompare(b.sample.name, 'tr');
      });
  }, [groupedStones, searchQuery, tierFilter, kindFilter, onlyStatStones, categoryFilter, recommendedKinds]);

  const selectedGroup =
    socketFilteredGroups.find((g) => g.key === selectedStoneKey) ||
    groupedStones.find((g) => g.key === selectedStoneKey) ||
    socketFilteredGroups[0] ||
    null;

  const selectedStone = selectedGroup?.sample ?? null;

  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'all' ||
    kindFilter !== 'all' ||
    tierFilter !== 'all' ||
    onlyStatStones;

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setKindFilter('all');
    setTierFilter('all');
    setOnlyStatStones(false);
  };

  return (
    <div className="space-y-2.5 sm:space-y-4">
      {/* Sub-Tabs — single swipeable row on mobile */}
      <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1 p-1 bg-[#11151d] rounded-lg border border-white/10">
        <button
          onClick={() => setSubTab('fuse')}
          className={`shrink-0 sm:flex-1 min-w-fit min-h-[34px] px-2.5 sm:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'fuse'
              ? 'bg-amber-600 text-stone-950'
              : 'text-stone-300 hover:bg-[#1a202d]'
          }`}
        >
          Birleştir ({player.stones.length})
        </button>
        <button
          onClick={() => setSubTab('craft')}
          className={`shrink-0 sm:flex-1 min-w-fit min-h-[34px] px-2.5 sm:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'craft'
              ? 'bg-emerald-500 text-stone-950'
              : 'text-emerald-200 hover:bg-[#1a202d]'
          }`}
        >
          Üret
        </button>
        <button
          onClick={() => setSubTab('socket')}
          className={`shrink-0 sm:flex-1 min-w-fit min-h-[34px] px-2.5 sm:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'socket'
              ? 'bg-amber-600 text-stone-950'
              : 'text-stone-300 hover:bg-[#1a202d]'
          }`}
        >
          Tak
        </button>
        <button
          onClick={() => setSubTab('alchemy')}
          className={`shrink-0 sm:flex-1 min-w-fit min-h-[34px] px-2.5 sm:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'alchemy'
              ? 'bg-cyan-500 text-stone-950'
              : 'text-cyan-200 hover:bg-[#1a202d]'
          }`}
        >
          Melez & Simya
        </button>
        <button
          onClick={() => setSubTab('runes')}
          className={`shrink-0 sm:flex-1 min-w-fit min-h-[34px] px-2.5 sm:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'runes'
              ? 'bg-fuchsia-500 text-stone-950'
              : 'text-fuchsia-200 hover:bg-[#1a202d]'
          }`}
        >
          Rünler ({(player.runes ?? []).length})
        </button>
      </div>

      <InfoTogglePanel
        topicId={
          (
            {
              fuse: 'stone_fuse',
              craft: 'stone_fuse',
              socket: 'stone_socket',
              alchemy: 'stone_alchemy',
              runes: 'stone_alchemy',
            } as Record<string, InfoTopicId>
          )[subTab]
        }
      />

      {/* 1. Taş Birleştirme (2 Alt Kademe -> 1 Üst Kademe) */}
      {subTab === 'fuse' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-stone-100 flex items-center gap-1.5">
                <Combine className="w-4 h-4 text-amber-400" />
                Taş Birleştirme (2 → 1)
              </h3>
              <div className="text-xs text-stone-400">
                Aynı türden 2 alt kademe taşı birleştirip üst kademeye çıkar. Birleşebilenler en üstte gösterilir.
              </div>
            </div>

            <button
              onClick={onFuseAllStones}
              disabled={fusableCount === 0}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-semibold text-xs transition-colors cursor-pointer"
            >
              Tümünü Birleştir {fusableCount > 0 ? `(${fusableCount})` : ''}
            </button>
          </div>

          {onSalvageStonesByMaxTier && player.stones.length > 0 && (() => {
            const c3 = player.stones.filter((s) => s.tier <= 3 && s.kind !== 'hybrid').length;
            const c4 = player.stones.filter((s) => s.tier <= 4 && s.kind !== 'hybrid').length;
            const c5 = player.stones.filter((s) => s.tier <= 5 && s.kind !== 'hybrid').length;
            return (
              <div className="bg-[#15121d] border border-fuchsia-500/25 rounded-lg px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-stone-300">
                  Fazla taşları parçala → <strong className="text-fuchsia-300">Rün Özü</strong> + Toz
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => onSalvageStonesByMaxTier(3)}
                    disabled={c3 === 0}
                    className="px-2 py-1 rounded bg-fuchsia-950/60 hover:bg-fuchsia-900/70 disabled:opacity-35 border border-fuchsia-500/35 text-fuchsia-200 font-semibold cursor-pointer"
                  >
                    K1–K3 Parçala ({c3})
                  </button>
                  <button
                    onClick={() => onSalvageStonesByMaxTier(4)}
                    disabled={c4 === 0}
                    className="px-2 py-1 rounded bg-fuchsia-950/60 hover:bg-fuchsia-900/70 disabled:opacity-35 border border-fuchsia-500/35 text-fuchsia-200 font-semibold cursor-pointer"
                  >
                    K1–K4 Parçala ({c4})
                  </button>
                  <button
                    onClick={() => onSalvageStonesByMaxTier(5)}
                    disabled={c5 === 0}
                    className="px-2 py-1 rounded bg-fuchsia-900/60 hover:bg-fuchsia-800/70 disabled:opacity-35 border border-fuchsia-400/40 text-fuchsia-100 font-bold cursor-pointer"
                  >
                    K1–K5 Parçala ({c5})
                  </button>
                </div>
              </div>
            );
          })()}

          {player.stones.length === 0 ? (
            <div className="bg-[#11151d] border border-white/10 rounded-lg p-5 text-xs text-stone-400 text-center">
              Henüz taşın yok. Zindan yaratıklarını ve Bossları keserek taş ve rün topla.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 lg:max-h-[420px] lg:overflow-y-auto lg:pr-1">
              {fuseSortedGroups.map(({ key, sample, count }) => {
                const kindMeta = STONE_KINDS_META[sample.kind];
                const canFuse = count >= 2 && sample.tier < 6;
                return (
                  <div
                    key={key}
                    className={`bg-[#11151d] border rounded-lg p-3 flex items-center justify-between gap-2 ${
                      canFuse ? 'border-amber-500/40' : 'border-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold flex items-center gap-1.5 truncate">
                        <Gem className="w-3.5 h-3.5 shrink-0" style={{ color: kindMeta.color }} />
                        <span style={{ color: RARITY_META[sample.rarity].color }}>
                          {sample.name}
                        </span>
                        <span className="font-mono-tabular text-stone-300">x{count}</span>
                      </div>
                      <div className="text-[11px] text-stone-400 truncate mt-0.5">
                        K{sample.tier}/6 · {describeStone(sample)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => onFuseStones(sample)}
                        disabled={!canFuse}
                        className="min-h-[38px] px-2.5 py-1.5 rounded bg-[#1d2330] hover:bg-amber-600/25 disabled:opacity-35 text-amber-300 text-xs font-medium border border-white/10 cursor-pointer"
                      >
                        {sample.tier >= 6 ? 'Son' : 'Birleştir'}
                      </button>
                      {sample.tier < 6 && count >= 2 && (
                        <button
                          onClick={() => onFuseStones(sample, true)}
                          title="Bu gruptan birleşebilen tüm kademeleri birleştir"
                          className="min-h-[38px] px-2 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 text-[11px] font-bold cursor-pointer"
                        >
                          MAKS
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 1.5 Taş Üretimi */}
      {subTab === 'craft' && (() => {
        const unitCost = getStoneCraftCost(craftKind, craftTier);
        const can1 =
          player.gold >= unitCost.gold &&
          player.materials.enchantPowder >= unitCost.enchantPowder &&
          player.materials.arcaneDust >= unitCost.arcaneDust &&
          player.materials.ancientFragment >= unitCost.ancientFragment;
        const can5 =
          player.gold >= unitCost.gold * 5 &&
          player.materials.enchantPowder >= unitCost.enchantPowder * 5 &&
          player.materials.arcaneDust >= unitCost.arcaneDust * 5 &&
          player.materials.ancientFragment >= unitCost.ancientFragment * 5;
        return (
          <div className="bg-[#11151d] border border-emerald-500/30 rounded-xl p-3.5 space-y-3">
            <div>
              <h3 className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                <Gem className="w-4 h-4" /> Taş Üretim Atölyesi
              </h3>
              <p className="text-[11px] text-stone-400">
                İstediğin tür ve kademede taş üret. Kademe 6 taşları daha sonra <strong>Melez & Simya</strong> sekmesinde sınırsız K7, K8, K9+ taşlara dönüştürebilirsin.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] text-stone-400 font-semibold">Taş Türü</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {CRAFTABLE_STONE_KINDS.map((k) => {
                  const meta = STONE_KINDS_META[k];
                  return (
                    <button
                      key={k}
                      onClick={() => setCraftKind(k)}
                      className={`min-h-[36px] px-2 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer ${
                        craftKind === k
                          ? 'bg-[#202736] border-emerald-500/60'
                          : 'bg-[#161b26] border-white/10 hover:bg-[#1e2433]'
                      }`}
                      style={{ color: meta.color }}
                    >
                      <Gem className="w-3 h-3 shrink-0" />
                      <span className="truncate">{meta.baseName.replace(' Taşı', '')}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] text-stone-400 font-semibold">Kademe Seç</div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {([1, 2, 3, 4, 5, 6] as const).map((tier) => (
                  <button
                    key={tier}
                    onClick={() => setCraftTier(tier)}
                    className={`min-h-[34px] px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                      craftTier === tier
                        ? 'bg-emerald-600 text-stone-950 border-emerald-400'
                        : 'bg-[#161b26] text-stone-300 border-white/10 hover:bg-[#1e2433]'
                    }`}
                  >
                    K{tier} {STONE_TIER_NAMES[tier].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#161b26] border border-white/10 rounded-lg p-2.5 text-[11px] flex flex-wrap items-center justify-between gap-2">
              <span className="text-stone-300">{STONE_KINDS_META[craftKind].desc}</span>
              <span className="font-mono-tabular text-amber-300">
                {unitCost.gold.toLocaleString('tr-TR')}A · {unitCost.enchantPowder} Toz · {unitCost.arcaneDust} Büyü Özü
                {unitCost.ancientFragment > 0 ? ` · ${unitCost.ancientFragment} Kadim` : ''}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onCraftStone?.(craftKind, craftTier, 1)}
                disabled={!can1 || !onCraftStone}
                className="min-h-[40px] rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
              >
                1 Adet Üret
              </button>
              <button
                onClick={() => onCraftStone?.(craftKind, craftTier, 5)}
                disabled={!can5 || !onCraftStone}
                className="min-h-[40px] rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
              >
                5 Adet Üret
              </button>
            </div>
          </div>
        );
      })()}

      {/* 2. Ekipmana Taş Takma & Taşla Nitelik Değiştirme */}
      {subTab === 'socket' && (
        <div className="space-y-3">
          {/* Quick Equipped Slot Switcher */}
          <div className="space-y-2">
            <div className="text-[11px] text-stone-400 font-medium">
              1. Ekipman Seç (Kuşanılı slotlara tek tıkla geç)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {equippedItems.map(({ slot, item }) => {
                const isActive = item !== null && selectedItem?.id === item.id;
                const used = item ? item.sockets.filter(Boolean).length : 0;
                const total = item ? item.maxSockets : 0;
                const hasOpen = item !== null && used < total;
                return (
                  <button
                    key={slot}
                    onClick={() => item && setSelectedItemId(item.id)}
                    disabled={!item}
                    className={`min-h-[42px] px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-35 ${
                      isActive
                        ? 'bg-amber-600/20 border-amber-500 text-amber-200'
                        : 'bg-[#11151d] border-white/10 text-stone-300 hover:bg-[#19202e]'
                    }`}
                  >
                    <div className="text-[11px] font-semibold flex items-center justify-between gap-1">
                      <span className="truncate">{SLOT_LABELS[slot]}</span>
                      {item && (
                        <span
                          className={`font-mono-tabular text-[10px] px-1 rounded ${
                            hasOpen ? 'text-sky-300 bg-sky-950/60' : 'text-stone-400'
                          }`}
                        >
                          {used}/{total}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-stone-400 truncate">
                      {item ? item.name : 'Boş'}
                    </div>
                  </button>
                );
              })}
            </div>

            {player.inventory.length > 0 && (
              <select
                value={selectedItem && !allItems.find((x) => x.equipped && x.item.id === selectedItem.id) ? selectedItem.id : ''}
                onChange={(e) => {
                  if (e.target.value) setSelectedItemId(e.target.value);
                }}
                className="w-full min-h-[38px] bg-[#11151d] border border-white/10 rounded-lg px-3 text-xs text-stone-300 focus:outline-none focus:border-amber-500"
              >
                <option value="">Çantadaki başka bir ekipmanı seç...</option>
                {player.inventory.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({SLOT_LABELS[item.slot]} · {item.sockets.filter(Boolean).length}/
                    {item.maxSockets})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Selected Item Sockets & Affix Transform */}
          {selectedItem && (
            <div className="bg-[#11151d] border border-white/10 rounded-lg p-3 grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Sockets */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-stone-200 flex flex-wrap items-center justify-between gap-2">
                  <span>Yuvalar ({selectedItem.sockets.filter(Boolean).length}/{selectedItem.maxSockets})</span>
                  <div className="flex items-center gap-1.5">
                    {onAutoSocketBestEquipped && (
                      <button
                        type="button"
                        onClick={onAutoSocketBestEquipped}
                        className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-[10px] font-bold text-sky-200 cursor-pointer whitespace-nowrap"
                        title="Kuşanılı tüm eşyaların (K60/K120 dahil) boş yuvalarına çantadaki en iyi taşları takar"
                      >
                        Tüm Yuvalara En İyi Taş
                      </button>
                    )}
                    {firstEmptySocketIdx >= 0 ? (
                      <span className="text-[10px] text-sky-300 font-medium">
                        Boş yuva hazır
                      </span>
                    ) : (
                      <span className="text-[10px] text-stone-500">Tüm yuvalar dolu</span>
                    )}
                  </div>
                </div>
                {selectedItem.sockets.map((sock, idx) => (
                  <div
                    key={idx}
                    className="bg-[#161b26] border border-white/10 rounded-lg p-2 flex items-center justify-between gap-2 text-xs"
                  >
                    {sock ? (
                      <>
                        <div className="min-w-0">
                          <div className="font-semibold flex items-center gap-1 truncate" style={{ color: STONE_KINDS_META[sock.kind].color }}>
                            <Gem className="w-3 h-3 shrink-0" />
                            <span className="truncate">{sock.name}</span>
                          </div>
                          <div className="text-[10px] text-stone-400 truncate">
                            K{sock.tier} · {describeStone(sock)}
                          </div>
                        </div>
                        <button
                          onClick={() => onUnsocketStone(selectedItem.id, idx)}
                          className="min-h-[34px] px-2.5 py-1 rounded bg-[#232a3a] hover:bg-[#2d364a] text-stone-200 text-[11px] cursor-pointer shrink-0"
                        >
                          Çıkar
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="text-stone-500 text-[11px]">Boş Yuva #{idx + 1}</span>
                        <button
                          onClick={() =>
                            selectedStone && onSocketStone(selectedItem.id, idx, selectedStone.id)
                          }
                          disabled={!selectedStone}
                          className="min-h-[34px] px-2.5 py-1 rounded bg-sky-600/25 hover:bg-sky-600/40 disabled:opacity-35 text-sky-300 text-[11px] font-medium cursor-pointer"
                        >
                          {selectedStone ? `Tak (${selectedStone.name})` : 'Taş Seç'}
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>

              {/* Modify Existing Affix with Stone */}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-stone-200 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
                  Nitelik Değiştir
                </div>
                {selectedItem.affixes.map((afx) => (
                  <div
                    key={afx.id}
                    className="bg-[#161b26] border border-white/10 rounded-lg p-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-mono-tabular text-stone-200 text-[11px] truncate">
                      +{getEffectiveAffixValue(afx, selectedItem)}
                      {STAT_LABELS[afx.stat].suffix} {STAT_LABELS[afx.stat].label}
                    </span>
                    <button
                      onClick={() =>
                        selectedStone &&
                        onModifyAffixWithStone(selectedItem.id, afx.id, selectedStone.id)
                      }
                      disabled={!selectedStone || !selectedStone.stat}
                      className="min-h-[34px] px-2.5 py-1 rounded bg-amber-600/20 hover:bg-amber-600/35 disabled:opacity-35 text-amber-300 text-[11px] font-medium cursor-pointer shrink-0"
                    >
                      Dönüştür
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Smart Filterable & Grouped Stone Picker */}
          <div className="space-y-2.5 bg-[#11151d] border border-white/10 rounded-lg p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-stone-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span>2. Uygun Taşı Bul & Tek Tıkla Tak</span>
                <span className="text-[11px] font-mono-tabular text-stone-400">
                  ({socketFilteredGroups.length} çeşit / {player.stones.length} taş)
                </span>
              </div>
              {hasActiveFilter && (
                <button
                  onClick={resetFilters}
                  className="text-[11px] text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3 h-3" /> Filtreleri Temizle
                </button>
              )}
            </div>

            {/* Search + Tier Filter */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Taş, özellik veya rün ara... (örn: kritik, exp, vampir)"
                  className="w-full min-h-[38px] bg-[#161b26] border border-white/15 rounded-lg pl-8 pr-8 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-sky-500"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {(['all', '3+', '4+', '5+'] as TierFilter[]).map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setTierFilter(tf)}
                    className={`min-h-[38px] px-2.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                      tierFilter === tf
                        ? 'bg-sky-600/25 border-sky-500 text-sky-200'
                        : 'bg-[#161b26] border-white/10 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    {tf === 'all' ? 'Tümü' : `K${tf}`}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Tümü' },
                  { id: 'recommended', label: 'Önerilen' },
                  { id: 'combat', label: 'Savaş' },
                  { id: 'farm', label: 'Farm' },
                  { id: 'rune', label: 'Rün' },
                ] as Array<{ id: StoneFilterCategory; label: string }>
              ).map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold border cursor-pointer transition-colors ${
                    categoryFilter === cat.id
                      ? 'bg-amber-600 border-amber-500 text-stone-950'
                      : 'bg-[#161b26] border-white/10 text-stone-300 hover:bg-[#1e2534]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}

              <button
                onClick={() => setOnlyStatStones((v) => !v)}
                className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold border cursor-pointer transition-colors ${
                  onlyStatStones
                    ? 'bg-purple-600/30 border-purple-400 text-purple-200'
                    : 'bg-[#161b26] border-white/10 text-stone-400 hover:text-stone-200'
                }`}
              >
                Dönüştürülebilir
              </button>
            </div>

            {/* Stone Kind Filter Pills (only kinds currently owned) */}
            {presentKinds.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {presentKinds.map((kind) => {
                  const km = STONE_KINDS_META[kind];
                  const active = kindFilter === kind;
                  return (
                    <button
                      key={kind}
                      onClick={() => setKindFilter(active ? 'all' : kind)}
                      className={`px-2 py-1 rounded text-[11px] font-medium border flex items-center gap-1 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#232b3d] border-sky-400 text-stone-100'
                          : 'bg-[#161b26] border-white/10 text-stone-400 hover:text-stone-200'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: km.color }}
                      />
                      <span>{km.baseName.replace(' Taşı', '')}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Grouped Clickable Stone Grid (sorted highest tier first) */}
            {socketFilteredGroups.length === 0 ? (
              <div className="bg-[#161b26] border border-white/10 rounded-lg p-4 text-xs text-stone-400 text-center">
                {player.stones.length === 0
                  ? 'Çantanda hiç taş yok.'
                  : 'Bu filtreye uygun taş bulunamadı.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 lg:max-h-[300px] lg:overflow-y-auto lg:pr-1">
                {socketFilteredGroups.map((g) => {
                  const st = g.sample;
                  const km = STONE_KINDS_META[st.kind];
                  const isSelected = selectedGroup?.key === g.key;
                  const isRec = recommendedKinds.includes(st.kind);
                  return (
                    <div
                      key={g.key}
                      onClick={() => setSelectedStoneKey(g.key)}
                      className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-sky-950/35 border-sky-400'
                          : 'bg-[#161b26] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold flex items-center gap-1.5 flex-wrap">
                          <Gem className="w-3.5 h-3.5 shrink-0" style={{ color: km.color }} />
                          <span
                            className="truncate"
                            style={{ color: RARITY_META[st.rarity].color }}
                          >
                            {st.name}
                          </span>
                          <span className="text-[10px] font-mono-tabular px-1 rounded bg-white/10 text-stone-200">
                            K{st.tier}
                          </span>
                          <span className="text-[10px] font-mono-tabular text-stone-400">
                            x{g.count}
                          </span>
                          {isRec && (
                            <span className="text-[9px] font-semibold px-1 py-0.5 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-500/35">
                              Önerilen
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-stone-400 truncate mt-0.5">
                          {getStoneTierLabelSafe(st.tier)} · {describeStone(st)}
                        </div>
                      </div>

                      {selectedItem && firstEmptySocketIdx >= 0 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedStoneKey(g.key);
                            onSocketStone(selectedItem.id, firstEmptySocketIdx, st.id);
                          }}
                          className="min-h-[34px] px-2.5 py-1 rounded bg-sky-600/30 hover:bg-sky-500/45 text-sky-200 text-[11px] font-semibold border border-sky-500/40 shrink-0 cursor-pointer"
                        >
                          Tak
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Taş Simyası: K7+ Sınırsız Melez Taş, Taş Kutsama ve Rün Evrimi */}
      {subTab === 'alchemy' && (() => {
        const tier6StatStones = player.stones.filter(
          (s) => s.tier === 6 && s.kind !== 'rune' && s.kind !== 'hybrid'
        );
        const hybridStones = player.stones
          .filter((s) => s.kind === 'hybrid' && s.tier >= 7)
          .sort((a, b) => b.tier - a.tier);
        const synthCandidates = [...hybridStones, ...tier6StatStones];
        const stA = synthCandidates.find((s) => s.id === hybridA) || null;
        const stB = synthCandidates.find((s) => s.id === hybridB) || null;
        const canSynth = Boolean(stA && stB && canSynthesizeHybrid(stA, stB));
        const isHybridMerge = Boolean(stA?.kind === 'hybrid' && stB?.kind === 'hybrid');
        const nextHybridTier = stA && stB && isHybridMerge ? Math.max(stA.tier, stB.tier) + 1 : 7;

        const runeGroupsMap = new Map<string, { sample: Stone; count: number }>();
        for (const s of player.stones) {
          if (s.kind !== 'rune' || !s.specialAbility) continue;
          const rLv = s.runeLevel ?? 1;
          const key = `${s.specialAbility}-${rLv}`;
          const ex = runeGroupsMap.get(key);
          if (ex) ex.count += 1;
          else runeGroupsMap.set(key, { sample: s, count: 1 });
        }
        const runeGroups = Array.from(runeGroupsMap.values()).sort(
          (a, b) => (b.sample.runeLevel ?? 1) - (a.sample.runeLevel ?? 1)
        );

        const blessCandidates = [...player.stones]
          .filter((s) => (s.blessLevel ?? 0) < MAX_STONE_BLESS)
          .sort((a, b) => b.tier - a.tier)
          .slice(0, 12);

        return (
          <div className="space-y-4">
            {/* Hybrid K7+ Synthesis (Unlimited Hybrid + Hybrid!) */}
            <div className="bg-[#11151d] border border-cyan-500/35 rounded-xl p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> Melez Taş Sentezi (K6 → K7 → K8+ ∞)
                </h3>
                <span className="text-[10px] font-mono-tabular text-stone-400">
                  K6: {tier6StatStones.length} · Melez: {hybridStones.length}
                </span>
              </div>
              <p className="text-[11px] text-stone-400">
                İki farklı <strong>K6 stat taşını</strong> birleştirip <strong>K7 Melez</strong> üret, ya da iki <strong>Melez taşı</strong> birleştirip <strong>K8, K9, K10+ (sınırsız)</strong> yap!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={hybridA}
                  onChange={(e) => setHybridA(e.target.value)}
                  className="min-h-[40px] bg-[#161b26] border border-white/15 rounded-lg px-2.5 text-xs text-stone-100"
                >
                  <option value="">1. K6 veya Melez Taş Seç...</option>
                  {synthCandidates.map((s) => (
                    <option key={s.id} value={s.id}>
                      [K{s.tier}] {s.name} ({describeStone(s)})
                    </option>
                  ))}
                </select>
                <select
                  value={hybridB}
                  onChange={(e) => setHybridB(e.target.value)}
                  className="min-h-[40px] bg-[#161b26] border border-white/15 rounded-lg px-2.5 text-xs text-stone-100"
                >
                  <option value="">2. Farklı K6 veya Melez Taş Seç...</option>
                  {synthCandidates.map((s) => (
                    <option key={s.id} value={s.id}>
                      [K{s.tier}] {s.name} ({describeStone(s)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  onClick={() => {
                    if (stA && stB && canSynth) {
                      onSynthesizeHybrid(stA.id, stB.id);
                      setHybridA('');
                      setHybridB('');
                    }
                  }}
                  disabled={!canSynth}
                  className="flex-1 min-h-[40px] rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                >
                  {canSynth
                    ? isHybridMerge
                      ? `Melez + Melez Birleştir → K${nextHybridTier} Üret`
                      : 'Melez K7 Taş Üret'
                    : 'İki K6 veya İki Melez Taş Seç'}
                </button>
                {onAutoSynthesizeHybrids && (
                  <button
                    onClick={onAutoSynthesizeHybrids}
                    disabled={tier6StatStones.length < 2 && hybridStones.length < 2}
                    title="Farklı K6 taşlarını K7 Melez yapar, ardından K7+ Melez taşları otomatik üst kademeye birleştirir"
                    className="sm:w-auto min-h-[40px] px-3.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer whitespace-nowrap"
                  >
                    Tek Tık Oto Melez (K6→K8+)
                  </button>
                )}
              </div>
            </div>

            {/* Rune Evolution */}
            <div className="bg-[#11151d] border border-rose-500/35 rounded-xl p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                  <Flame className="w-4 h-4" /> Rün Evrimi (I → II → III)
                </div>
                <button
                  onClick={onEvolveAllRunes}
                  disabled={!runeGroups.some((g) => g.count >= 2 && (g.sample.runeLevel ?? 1) < MAX_RUNE_LEVEL)}
                  className="min-h-[30px] px-2.5 rounded bg-rose-600 hover:bg-rose-500 disabled:opacity-35 text-white text-[11px] font-bold cursor-pointer"
                >
                  Tümünü Evrimleştir
                </button>
              </div>
              <p className="text-[11px] text-stone-400">
                Aynı yetenek ve seviyedeki 2 Rün Taşını birleştirerek rün hasarını ve şansını büyüt.
              </p>
              {runeGroups.length === 0 ? (
                <div className="text-xs text-stone-500">Çantada Rün Taşı yok.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {runeGroups.map(({ sample, count }) => {
                    const rLv = sample.runeLevel ?? 1;
                    const canEvolve = count >= 2 && rLv < MAX_RUNE_LEVEL;
                    return (
                      <div
                        key={`${sample.specialAbility}-${rLv}`}
                        className="bg-[#161b26] border border-white/10 rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-rose-200 truncate">
                            {SPECIAL_ABILITY_META[sample.specialAbility!].name} {getRuneLevelMult(rLv).label}
                          </div>
                          <div className="text-[10px] font-mono-tabular text-stone-400">
                            Adet: x{count}
                          </div>
                        </div>
                        <button
                          onClick={() => onEvolveRune(sample)}
                          disabled={!canEvolve}
                          className="min-h-[34px] px-2.5 rounded bg-rose-600/25 hover:bg-rose-600/40 disabled:opacity-35 text-rose-200 text-[11px] font-semibold cursor-pointer shrink-0"
                        >
                          {rLv >= MAX_RUNE_LEVEL ? 'Maks' : 'Evrimleş'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Stone Blessing */}
            <div className="bg-[#11151d] border border-amber-500/35 rounded-xl p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Gem className="w-4 h-4" /> Taş Kutsama (+%12 / Kademe, Maks. III)
              </div>
              {blessCandidates.length === 0 ? (
                <div className="text-xs text-stone-500">Kutsanabilecek taş yok.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {blessCandidates.map((s) => {
                    const cost = getStoneBlessCost(s);
                    const ok =
                      player.gold >= cost.gold &&
                      player.materials.enchantPowder >= cost.powder &&
                      player.materials.ancientFragment >= cost.fragment;
                    return (
                      <div
                        key={s.id}
                        className="bg-[#161b26] border border-white/10 rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate" style={{ color: STONE_KINDS_META[s.kind].color }}>
                            {s.name} (K{s.tier})
                          </div>
                          <div className="text-[10px] font-mono-tabular text-stone-400">
                            {cost.gold.toLocaleString('tr-TR')}A · {cost.powder}T{cost.fragment > 0 ? ` · ${cost.fragment}K` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => onBlessStone(s.id)}
                            disabled={!ok}
                            className="min-h-[34px] px-2 rounded bg-amber-600/25 hover:bg-amber-600/40 disabled:opacity-35 text-amber-200 text-[11px] font-semibold cursor-pointer"
                          >
                            Kutsa
                          </button>
                          <button
                            onClick={() => onBlessStone(s.id, true)}
                            disabled={!ok}
                            title="III. kademeye kadar kutsa"
                            className="min-h-[34px] px-2 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-stone-950 text-[11px] font-bold cursor-pointer"
                          >
                            MAKS
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* 4. Kadim Rün Sistemi (Sınırsız Kademe, Parlatma & Birleştirme) */}
      {subTab === 'runes' && (() => {
        const runes = [...(player.runes ?? [])].sort((a, b) => {
          const aEq = (player.equippedRuneIds ?? []).includes(a.id) ? 1 : 0;
          const bEq = (player.equippedRuneIds ?? []).includes(b.id) ? 1 : 0;
          if (aEq !== bEq) return bEq - aEq;
          if (a.tier !== b.tier) return b.tier - a.tier;
          return b.polish - a.polish;
        });
        const eqIds = new Set(player.equippedRuneIds ?? []);
        const shards = player.runeShards ?? 0;
        const craftCost = getRuneCraftCost(runeCraftType !== 'random');
        const canCraftRune =
          player.gold >= craftCost.gold &&
          shards >= craftCost.runeShards &&
          player.materials.arcaneDust >= craftCost.arcaneDust;
        const totals = computeRuneTotals(player);

        return (
          <div className="space-y-3">
            <div className="bg-[#11151d] border border-fuchsia-500/35 rounded-xl p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-fuchsia-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> Kadim Rün Sistemi (Sınırsız ∞)
                  </h3>
                  <div className="text-[11px] text-stone-400">
                    Takılı: <strong className="text-stone-100">{eqIds.size}/{MAX_EQUIPPED_RUNES}</strong> · Rün Özü:{' '}
                    <strong className="text-fuchsia-300 font-mono-tabular">{shards.toLocaleString('tr-TR')}</strong>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {onUpgradeAllRunes && (
                    <button
                      onClick={onUpgradeAllRunes}
                      disabled={eqIds.size === 0}
                      className="min-h-[32px] px-2.5 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-stone-950 text-[11px] font-bold cursor-pointer"
                    >
                      Takılıları Kademe+
                    </button>
                  )}
                  {onPolishAllRunes && (
                    <button
                      onClick={onPolishAllRunes}
                      disabled={eqIds.size === 0}
                      className="min-h-[32px] px-2.5 rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-35 text-stone-950 text-[11px] font-bold cursor-pointer"
                    >
                      Takılıları Parlat
                    </button>
                  )}
                  {onFuseAllRunes && (
                    <button
                      onClick={onFuseAllRunes}
                      className="min-h-[32px] px-2.5 rounded bg-fuchsia-700 hover:bg-fuchsia-600 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Aynı Rünleri Birleştir
                    </button>
                  )}
                </div>
              </div>

              {(totals.atkMultPct > 0 || totals.skillMultPct > 0 || totals.hpMultPct > 0 || totals.critDamage > 0) && (
                <div className="bg-[#171222] border border-fuchsia-500/25 rounded-lg px-2.5 py-1.5 text-[11px] font-mono-tabular text-fuchsia-200 flex flex-wrap gap-x-3 gap-y-0.5">
                  {totals.atkMultPct > 0 && <span>Saldırı ×{(1 + totals.atkMultPct / 100).toFixed(2)}</span>}
                  {totals.skillMultPct > 0 && <span>Yetenek ×{(1 + totals.skillMultPct / 100).toFixed(2)}</span>}
                  {totals.hpMultPct > 0 && <span>Can ×{(1 + totals.hpMultPct / 100).toFixed(2)}</span>}
                  {totals.critDamage > 0 && <span>Krit +{totals.critDamage.toFixed(0)}%</span>}
                  {totals.bossDamagePct > 0 && <span>Boss +{totals.bossDamagePct.toFixed(0)}%</span>}
                  {totals.goldBonusPct > 0 && <span>Altın/EXP +{totals.goldBonusPct.toFixed(0)}%</span>}
                </div>
              )}

              {(() => {
                const resonances = getActiveRuneResonances(player);
                if (resonances.length === 0) return null;
                return (
                  <div className="flex flex-wrap gap-1.5">
                    {resonances.map((label) => (
                      <span
                        key={label}
                        className="px-2 py-1 rounded bg-fuchsia-950/60 border border-fuchsia-400/40 text-[10px] font-semibold text-fuchsia-200"
                      >
                        ✦ {label}
                      </span>
                    ))}
                  </div>
                );
              })()}

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <select
                  value={runeCraftType}
                  onChange={(e) => setRuneCraftType(e.target.value as RuneTypeId | 'random')}
                  className="w-full sm:w-auto max-w-full min-w-0 min-h-[36px] bg-[#161b26] border border-white/15 rounded-lg px-2 text-xs text-stone-100"
                >
                  <option value="random">Rastgele Rün (Ucuz)</option>
                  {ALL_RUNE_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {RUNE_TYPES_META[rt].name} ({RUNE_TYPES_META[rt].primaryLabel})
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => onCraftRune?.(runeCraftType === 'random' ? undefined : runeCraftType)}
                  disabled={!canCraftRune || !onCraftRune}
                  className="min-h-[36px] px-3 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                >
                  Rün Üret ({craftCost.gold.toLocaleString('tr-TR')}A · {craftCost.runeShards} Öz · {craftCost.arcaneDust} B.Özü)
                </button>
              </div>
            </div>

            {runes.length === 0 ? (
              <div className="bg-[#11151d] border border-white/10 rounded-lg p-5 text-center text-xs text-stone-400">
                Henüz Kadim Rünün yok. Bosslardan ve yüksek Zindan Kademelerinden <strong>Rün Özü</strong> kazanıp yukarıdan rün üretebilirsin!
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 lg:max-h-[440px] lg:overflow-y-auto lg:pr-1">
                {runes.map((r) => {
                  const meta = RUNE_TYPES_META[r.type];
                  const vals = getRuneValues(r);
                  const isEq = eqIds.has(r.id);
                  const upCost = getRuneUpgradeTierCost(r.tier);
                  const polCost = getRunePolishCost(r.polish, r.tier);
                  const canUp =
                    player.gold >= upCost.gold &&
                    shards >= upCost.runeShards &&
                    player.materials.ancientFragment >= upCost.ancientFragment;
                  const canPol =
                    player.gold >= polCost.gold &&
                    player.materials.enchantPowder >= polCost.enchantPowder &&
                    shards >= polCost.runeShards;
                  return (
                    <div
                      key={r.id}
                      className={`rounded-lg border p-3 bg-[#11151d] space-y-2 ${
                        isEq ? 'border-fuchsia-400/70' : 'border-white/10'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: meta.color }}>
                            <span>
                              {meta.name} K{r.tier} {r.polish > 0 ? `+${r.polish}` : ''}
                            </span>
                            {isEq && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-fuchsia-600/30 text-fuchsia-200">
                                TAKILI
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono-tabular text-stone-300 mt-0.5">
                            +%{vals.primary} {meta.primaryLabel} · +{vals.secondary}
                            {r.type === 'titan' ? '' : '%'} {meta.secondaryLabel}
                          </div>
                        </div>
                        <button
                          onClick={() => onToggleEquipRune?.(r.id)}
                          disabled={!isEq && eqIds.size >= MAX_EQUIPPED_RUNES}
                          className={`min-h-[32px] px-2.5 rounded text-[11px] font-bold cursor-pointer ${
                            isEq
                              ? 'bg-stone-700 hover:bg-stone-600 text-stone-200'
                              : 'bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-35 text-stone-950'
                          }`}
                        >
                          {isEq ? 'Çıkar' : 'Tak'}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px]">
                        <button
                          onClick={() => onUpgradeRuneTier?.(r.id, false)}
                          disabled={!canUp}
                          className="min-h-[32px] px-2 rounded bg-cyan-950/60 hover:bg-cyan-900/70 disabled:opacity-35 border border-cyan-500/35 text-cyan-200 font-semibold cursor-pointer"
                          title={`${upCost.gold.toLocaleString('tr-TR')}A · ${upCost.runeShards} Öz · ${upCost.ancientFragment} Kadim`}
                        >
                          Kademe +1
                        </button>
                        <button
                          onClick={() => onUpgradeRuneTier?.(r.id, true)}
                          disabled={!canUp}
                          className="min-h-[32px] px-2 rounded bg-cyan-600 hover:bg-cyan-500 disabled:opacity-35 text-stone-950 font-bold cursor-pointer"
                        >
                          Kademe MAKS
                        </button>
                        <button
                          onClick={() => onPolishRune?.(r.id, false)}
                          disabled={!canPol}
                          className="min-h-[32px] px-2 rounded bg-amber-950/60 hover:bg-amber-900/70 disabled:opacity-35 border border-amber-500/35 text-amber-200 font-semibold cursor-pointer"
                          title={`${polCost.gold.toLocaleString('tr-TR')}A · ${polCost.enchantPowder} Toz · ${polCost.runeShards} Öz`}
                        >
                          Parlat +1
                        </button>
                        <button
                          onClick={() => onPolishRune?.(r.id, true)}
                          disabled={!canPol}
                          className="min-h-[32px] px-2 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-stone-950 font-bold cursor-pointer"
                        >
                          Parlat MAKS
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}, arePanelDataPropsEqual);


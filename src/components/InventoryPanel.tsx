import React, { useEffect, useState } from 'react';
import { arePanelDataPropsEqual } from '../utils/panelMemo';
import { InfoTogglePanel } from './InfoTogglePanel';
import { InfoTopicId } from '../data/gameEncyclopedia';
import { compareItemPotentialPct, compareItemPowerPct, isSafeWeakerSalvageCandidate } from '../data/v2Systems';
import {
  ArrowDown,
  ArrowUp,
  Archive,
  Coins,
  FlaskConical,
  Gem,
  Hammer,
  Lock,
  PackageOpen,
  Plus,
  Search,
  Shield,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import {
  getBagExpansionCost,
  getPlayerMaxInventory,
  getPlayerMaxStones,
  INVENTORY_EXPAND_STEP,
  STONE_BAG_EXPAND_STEP,
} from '../data/runeAndCraftSystems';
import { ALL_EQUIP_SLOTS, ITEM_SET_META } from '../data/deepSystems';
import {
  canInfuseInto,
  getAwakenRerollCost,
  getInfusionCost,
  getItemTierColor,
  getItemTierLabel,
} from '../data/activeEndgameSystems';
import {
  ASPECT_DEFS,
  countGreaterAffixes,
  getAspectPowerValue,
  getMasterworkCritColor,
} from '../data/crossoverSystems';
import {
  getSalvageYield,
  MATERIAL_META,
  RARITY_META,
  SLOT_LABELS,
  SPECIAL_ABILITY_META,
  STAT_LABELS,
} from '../data/itemsAndStones';
import {
  getBulkRelicUpgradeCost,
  getMaxAffordableRelicSteps,
  getRelicBonusValue,
  getRelicPrestigeCost,
  SEBNEM_DEFS,
  SEBNEM_MAX_LEVEL,
  SEBNEM_ORDER,
  TALISMAN_DEFS,
  TALISMAN_MAX_LEVEL,
  TALISMAN_ORDER,
} from '../data/talismansAndDew';
import {
  Chest,
  EquipSlot,
  Item,
  MaterialId,
  PlayerProgress,
  Rarity,
  SebnemId,
  TalismanId,
  TransmogEntry,
} from '../types/game';
import {
  compareItems,
  getEffectiveAffixValue,
  getEffectiveItemStats,
  getEvolutionTierLabel,
} from '../utils/statsEngine';
import { HeroGearCanvas } from './HeroGearCanvas';
import { ItemIcon } from './ItemIcon';

interface InventoryPanelProps {
  player: PlayerProgress;
  onEquipItem: (item: Item) => void;
  onEquipBestAll?: () => void;
  onSellItem: (itemId: string) => void;
  onSalvageItem: (itemId: string) => void;
  onToggleLockItem: (itemId: string) => void;
  onChangeAutoLoot: (mode: 'off' | 'sell' | 'salvage', maxRarity: Rarity) => void;
  onBulkSell: (maxRarity: Rarity, includeLocked?: boolean) => void;
  onBulkSalvage: (maxRarity: Rarity, includeLocked?: boolean) => void;
  onSalvageWeakerItems?: () => void;
  onUnlockAllBagItems?: () => void;
  onApplyFilterToBag?: () => void;
  onDisableSmartFilter?: () => void;
  onToggleBulkAuto?: () => void;
  onToggleAutoVault?: () => void;
  onChangeAutoVaultMinTier?: (minTier: number) => void;
  onMoveItemToVault?: (itemId: string) => void;
  onMoveItemFromVault?: (itemId: string) => void;
  onMoveStrongItemsToVault?: () => void;
  onCleanVaultLowTier?: () => void;
  onCleanVaultBulk?: (mode: 'weaker_salvage' | 'weaker_sell' | 'all_unlocked_salvage' | 'all_unlocked_sell') => void;
  onCompleteEquippedUpgrades?: () => void;
  onExpandInventory?: () => void;
  onExpandStoneBag?: () => void;
  onExpandInventoryBulk?: (steps: number) => void;
  onExpandStoneBagBulk?: (steps: number) => void;
  onApplyLootProfile?: (profile: 'fast_farm' | 'mythic_vault' | 'gold_farm' | 'collect_all') => void;
  onVaultSellItem?: (itemId: string) => void;
  onVaultSalvageItem?: (itemId: string) => void;
  onOpenChest: (chest: Chest) => void;
  onOpenAllChests: () => void;
  onSaveLoadout: (slot: 'farm' | 'boss') => void;
  onApplyLoadout: (slot: 'farm' | 'boss') => void;
  onUpgradeTalisman: (id: TalismanId, steps: number) => void;
  onUpgradeAllTalismans?: () => void;
  onPrestigeTalisman?: (id: TalismanId) => void;
  onPrestigeAllTalismans?: () => void;
  onUpgradeSebnem: (id: SebnemId, steps: number) => void;
  onUpgradeAllSebnemler?: () => void;
  onPrestigeSebnem?: (id: SebnemId) => void;
  onPrestigeAllSebnemler?: () => void;
  onToggleAutoEquipBest?: () => void;
  onToggleAutoRule?: (key: 'autoFuseStones' | 'autoPolishGear') => void;
  onInfuseAndEquipItem?: (itemId: string) => void;
  onInfuseBestFromVault?: () => void;
  onRerollItemAwakening?: (itemId: string) => void;
  onApplyTransmog?: (slot: EquipSlot, entry: TransmogEntry | null) => void;
  navRequest?: { nonce: number; subTab?: string };
}

export const InventoryPanel: React.FC<InventoryPanelProps> = React.memo(({
  player,
  onEquipItem,
  onEquipBestAll,
  onSellItem,
  onSalvageItem,
  onToggleLockItem,
  onChangeAutoLoot,
  onBulkSell,
  onBulkSalvage,
  onSalvageWeakerItems,
  onUnlockAllBagItems,
  onApplyFilterToBag,
  onDisableSmartFilter,
  onToggleBulkAuto,
  onToggleAutoVault,
  onChangeAutoVaultMinTier,
  onMoveItemToVault,
  onMoveItemFromVault,
  onMoveStrongItemsToVault,
  onCleanVaultLowTier,
  onCleanVaultBulk,
  onCompleteEquippedUpgrades,
  onExpandInventory,
  onExpandStoneBag,
  onExpandInventoryBulk,
  onExpandStoneBagBulk,
  onApplyLootProfile,
  onVaultSellItem,
  onVaultSalvageItem,
  onOpenChest,
  onOpenAllChests,
  onSaveLoadout,
  onApplyLoadout,
  onUpgradeTalisman,
  onUpgradeAllTalismans,
  onPrestigeTalisman,
  onPrestigeAllTalismans,
  onUpgradeSebnem,
  onUpgradeAllSebnemler,
  onPrestigeSebnem,
  onPrestigeAllSebnemler,
  onToggleAutoEquipBest,
  onToggleAutoRule,
  onInfuseAndEquipItem,
  onInfuseBestFromVault,
  onRerollItemAwakening,
  onApplyTransmog,
  navRequest,
}) => {
  const [subTab, setSubTab] = useState<'bag' | 'vault' | 'equipped' | 'chests' | 'talismans' | 'sebnemler'>('bag');
  const [confirmForceMode, setConfirmForceMode] = useState<'salvage' | 'sell' | null>(null);

  useEffect(() => {
    const s = navRequest?.subTab;
    if (s === 'bag' || s === 'vault' || s === 'equipped' || s === 'chests' || s === 'talismans' || s === 'sebnemler') {
      setSubTab(s);
    }
  }, [navRequest?.nonce, navRequest?.subTab]);
  const [slotFilter, setSlotFilter] = useState<'all' | EquipSlot>('all');
  const [bagSearch, setBagSearch] = useState<string>('');
  const [bagQuickFilter, setBagQuickFilter] = useState<'all' | 'upgrade' | 'k60' | 'k120' | 'ga' | 'locked'>('all');
  const [vaultSearch, setVaultSearch] = useState<string>('');
  const [vaultSlotFilter, setVaultSlotFilter] = useState<'all' | EquipSlot>('all');
  const [vaultQuickFilter, setVaultQuickFilter] = useState<'all' | 'stronger' | 'potential' | 'k60' | 'k120' | 'ga' | 'locked'>('all');
  const [confirmVaultClean, setConfirmVaultClean] = useState<'all_unlocked_salvage' | 'all_unlocked_sell' | null>(null);
  const [itemSort, setItemSort] = useState<'default' | 'tier' | 'power'>('tier');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedAffixIds, setExpandedAffixIds] = useState<Set<string>>(() => new Set());
  const toggleAffixesExpanded = (itemId: string) => {
    setExpandedAffixIds((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  };
  const vaultItems = player.vault ?? [];
  const maxInv = getPlayerMaxInventory(player);
  const maxStn = getPlayerMaxStones(player);
  const bulkAutoOn = player.bulkAutoEnabled ?? true;
  const autoVaultOn = player.autoVaultEnabled ?? false;

  const sortItemList = (list: Item[]) => {
    if (itemSort === 'default') return list;
    return [...list].sort((a, b) => {
      if (itemSort === 'tier') {
        const dt = (b.itemTier ?? 0) - (a.itemTier ?? 0);
        if (dt !== 0) return dt;
      }
      const pa = compareItemPowerPct(a, player.equipment[a.slot]);
      const pb = compareItemPowerPct(b, player.equipment[b.slot]);
      if (pb !== pa) return pb - pa;
      return (b.itemTier ?? 0) - (a.itemTier ?? 0);
    });
  };

  const bagQuery = bagSearch.trim().toLocaleLowerCase('tr-TR');
  const filteredItems = sortItemList(
    player.inventory.filter((it) => {
      if (slotFilter !== 'all' && it.slot !== slotFilter) return false;
      if (bagQuickFilter === 'upgrade' && compareItemPowerPct(it, player.equipment[it.slot]) <= 0) {
        return false;
      }
      if (bagQuickFilter === 'k60' && (it.itemTier ?? 0) < 60) return false;
      if (bagQuickFilter === 'k120' && (it.itemTier ?? 0) < 120) return false;
      if (bagQuickFilter === 'ga' && countGreaterAffixes(it) <= 0) return false;
      if (bagQuickFilter === 'locked' && !it.locked) return false;
      if (bagQuery) {
        const tierToken = (it.itemTier ?? 0) > 0 ? `k${it.itemTier}` : '';
        const haystack = [
          it.name,
          SLOT_LABELS[it.slot],
          RARITY_META[it.rarity]?.label ?? '',
          tierToken,
          it.awakenedPerk?.label ?? '',
          it.setId ? ITEM_SET_META[it.setId]?.name ?? '' : '',
          ...it.affixes.map((a) => STAT_LABELS[a.stat]?.label ?? ''),
        ]
          .join(' ')
          .toLocaleLowerCase('tr-TR');
        if (!haystack.includes(bagQuery)) return false;
      }
      return true;
    })
  );

  const selectedItem =
    player.inventory.find((i) => i.id === selectedId) || filteredItems[0] || null;

  const ownedTalismans = Object.values(player.talismans ?? {}).filter((lv) => (lv ?? 0) > 0).length;
  const ownedSebnemler = Object.values(player.sebnemler ?? {}).filter((lv) => (lv ?? 0) > 0).length;

  const renderItemStats = (item: Item) => {
    const eff = getEffectiveItemStats(item);
    const gaCount = countGreaterAffixes(item);
    const mwLv = item.masterworkLevel ?? 0;
    const itemTier = item.itemTier ?? 0;
    const tierLabel = getItemTierLabel(itemTier);
    const tierColor = getItemTierColor(itemTier);
    return (
      <div className="space-y-1.5 text-xs">
        {(itemTier > 0 || gaCount > 0 || mwLv > 0) && (
          <div className="flex flex-wrap gap-2 text-[11px] font-mono-tabular font-bold">
            {itemTier > 0 && (
              <span style={{ color: tierColor }}>◆ {tierLabel}</span>
            )}
            {gaCount > 0 && (
              <span className="text-amber-300">{'★'.repeat(Math.min(4, gaCount))} {gaCount}GA Yüce Efsun</span>
            )}
            {mwLv > 0 && <span className="text-orange-300">Ustalık {mwLv}/12</span>}
          </div>
        )}
        {item.awakenedPerk ? (
          <div
            className="rounded-lg border px-2 py-1 text-[11px] flex items-center justify-between gap-2"
            style={{
              borderColor: `${item.awakenedPerk.color}66`,
              backgroundColor: 'rgba(15,23,42,0.7)',
            }}
          >
            <div className="min-w-0">
              <div className="font-bold truncate" style={{ color: item.awakenedPerk.color }}>
                🌟 Uyanış: {item.awakenedPerk.label}
              </div>
              <div className="text-[10px] text-stone-300">{item.awakenedPerk.desc}</div>
            </div>
            {onRerollItemAwakening && (() => {
              const rc = getAwakenRerollCost(item);
              const canAfford =
                player.gold >= rc.gold &&
                player.materials.ancientFragment >= rc.ancientFragment &&
                player.materials.arcaneDust >= rc.arcaneDust;
              return (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onRerollItemAwakening(item.id)}
                  title={`${rc.gold.toLocaleString('tr-TR')} Altın · ${rc.ancientFragment} Kadim Parça · ${rc.arcaneDust} Büyü Özü`}
                  className="shrink-0 px-2 py-1 rounded bg-purple-950/80 hover:bg-purple-900 disabled:opacity-40 border border-purple-500/40 text-[10px] font-bold text-purple-200 cursor-pointer"
                >
                  Yenile
                </button>
              );
            })()}
          </div>
        ) : item.awakenGoal ? (
          <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 px-2 py-1 text-[10px] text-amber-200 font-mono-tabular flex items-center justify-between">
            <span>🌙 Uykuda (Gizli Pasif)</span>
            <span>{item.awakenKills ?? 0}/{item.awakenGoal} Boss</span>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-3 font-mono-tabular text-stone-200">
          {eff.attack > 0 && <span>+{eff.attack} Saldırı</span>}
          {eff.armor > 0 && <span>+{eff.armor} Zırh</span>}
          {eff.hp > 0 && <span>+{eff.hp} Can</span>}
        </div>
        {(() => {
          const MAX_COLLAPSED_AFFIXES = 4;
          const totalAffixes = item.affixes.length;
          const isCollapsible = totalAffixes > MAX_COLLAPSED_AFFIXES;
          const isExpanded = !isCollapsible || expandedAffixIds.has(item.id);
          const ordered = isCollapsible && !isExpanded
            ? [...item.affixes].sort((a, b) => {
                const gaDiff = Number(Boolean(b.isGreater)) - Number(Boolean(a.isGreater));
                if (gaDiff !== 0) return gaDiff;
                return (item.masterworkCrits?.[b.id] ?? 0) - (item.masterworkCrits?.[a.id] ?? 0);
              })
            : item.affixes;
          const visibleAffixes = isExpanded ? ordered : ordered.slice(0, MAX_COLLAPSED_AFFIXES);
          const hiddenCount = totalAffixes - visibleAffixes.length;
          return (
            <div className="space-y-0.5">
              {visibleAffixes.map((afx) => {
                const st = STAT_LABELS[afx.stat];
                const val = getEffectiveAffixValue(afx, item);
                const mwCrits = item.masterworkCrits?.[afx.id] ?? 0;
                const critCol = getMasterworkCritColor(mwCrits);
                return (
                  <div
                    key={afx.id}
                    className={`font-mono-tabular flex items-center gap-1 ${
                      afx.isGreater ? 'text-amber-300 font-bold' : afx.isEfsun ? 'text-amber-200' : 'text-sky-300'
                    }`}
                    style={mwCrits > 0 ? { color: critCol } : undefined}
                  >
                    {afx.isGreater && <span>★</span>}
                    <span>
                      +{val}
                      {st.suffix} {st.label} {afx.isEfsun ? '(Efsun)' : ''}
                      {mwCrits > 0 ? ` [CRIT x${mwCrits}]` : ''}
                    </span>
                  </div>
                );
              })}
              {isCollapsible && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleAffixesExpanded(item.id);
                  }}
                  className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-semibold text-amber-200 cursor-pointer"
                >
                  {isExpanded ? 'Efsunları gizle' : `+${hiddenCount} efsunu göster (${totalAffixes})`}
                </button>
              )}
            </div>
          );
        })()}
        {item.imprintedAspect && (
          <div
            className="pt-1 border-t border-white/10 text-[11px] font-semibold"
            style={{ color: ASPECT_DEFS[item.imprintedAspect].color }}
          >
            Aspect: {ASPECT_DEFS[item.imprintedAspect].name} (%
            {getAspectPowerValue(
              item.imprintedAspect,
              player.unlockedAspects?.[item.imprintedAspect] ?? 1
            )}
            )
          </div>
        )}
        {item.sockets.some((s) => s !== null) && (
          <div className="pt-1 border-t border-white/10 space-y-1">
            {item.sockets.map((st, idx) =>
              st ? (
                <div key={idx} className="text-[11px] text-purple-300 flex items-center gap-1.5">
                  <Gem className="w-3 h-3 shrink-0" />
                  <span>
                    {st.name}
                    {st.specialAbility
                      ? ` (${SPECIAL_ABILITY_META[st.specialAbility].name})`
                      : st.stat && st.statValue
                      ? ` (+${st.statValue}${STAT_LABELS[st.stat].suffix} ${STAT_LABELS[st.stat].label})`
                      : ''}
                  </span>
                </div>
              ) : null
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2.5 sm:space-y-4">
      {/* Sub-Tabs — single swipeable row on mobile */}
      <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1 p-1 bg-[#11151d] rounded-lg border border-white/10">
        <button
          onClick={() => setSubTab('bag')}
          className={`shrink-0 sm:flex-1 min-w-fit min-h-[34px] px-2.5 sm:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'bag'
              ? 'bg-amber-600 text-stone-950'
              : 'text-stone-300 hover:bg-[#1a202d]'
          }`}
        >
          Çanta ({player.inventory.length}/{maxInv})
        </button>
        <button
          onClick={() => setSubTab('vault')}
          className={`shrink-0 sm:flex-1 min-w-fit min-h-[34px] px-2.5 sm:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'vault'
              ? 'bg-purple-500 text-stone-950'
              : 'text-purple-200 hover:bg-[#1a202d]'
          }`}
        >
          Kasa ({vaultItems.length})
        </button>
        <button
          onClick={() => setSubTab('equipped')}
          className={`shrink-0 sm:flex-1 min-w-fit min-h-[34px] px-2.5 sm:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'equipped'
              ? 'bg-amber-600 text-stone-950'
              : 'text-stone-300 hover:bg-[#1a202d]'
          }`}
        >
          Ekip. (7)
        </button>
        <button
          onClick={() => setSubTab('chests')}
          className={`shrink-0 sm:flex-1 min-w-fit min-h-[34px] px-2.5 sm:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'chests'
              ? 'bg-amber-600 text-stone-950'
              : 'text-stone-300 hover:bg-[#1a202d]'
          }`}
        >
          Sandık{player.chests.length > 0 ? ` (${player.chests.length})` : ''}
        </button>
        <button
          onClick={() => setSubTab('talismans')}
          className={`shrink-0 sm:flex-1 min-w-fit min-h-[34px] px-2.5 sm:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'talismans'
              ? 'bg-amber-600 text-stone-950'
              : 'text-stone-300 hover:bg-[#1a202d]'
          }`}
        >
          Tılsım ({ownedTalismans}/6)
        </button>
        <button
          onClick={() => setSubTab('sebnemler')}
          className={`shrink-0 sm:flex-1 min-w-fit min-h-[34px] px-2.5 sm:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'sebnemler'
              ? 'bg-amber-600 text-stone-950'
              : 'text-stone-300 hover:bg-[#1a202d]'
          }`}
        >
          Şebnem ({ownedSebnemler}/6)
        </button>
      </div>

      <InfoTogglePanel
        topicId={
          (
            {
              bag: 'inv_bag',
              vault: 'inv_bag',
              equipped: 'inv_equipped',
              chests: 'inv_chests',
              talismans: 'inv_talismans',
              sebnemler: 'inv_sebnemler',
            } as Record<string, InfoTopicId>
          )[subTab]
        }
      />

      {/* SubTab 1: Backpack (Inspector First on Mobile!) */}
      {subTab === 'bag' && (
        <div className="space-y-3">
          {/* Unified Otomasyon Merkezi — single swipeable compact bar */}
          <div className="flex overflow-x-auto no-scrollbar items-center gap-1.5 px-2 py-1.5 bg-[#0f141e] border border-white/10 rounded-lg text-[10px]">
            <span className="shrink-0 font-bold text-amber-300 pr-1 whitespace-nowrap">
              Otomasyon:
            </span>
            {onToggleAutoEquipBest && (
              <button
                type="button"
                onClick={onToggleAutoEquipBest}
                className={`shrink-0 min-h-[28px] px-2 rounded border font-semibold cursor-pointer whitespace-nowrap ${
                  player.autoEquipBest
                    ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                    : 'bg-[#171d29] border-white/10 text-stone-400 hover:text-stone-200'
                }`}
              >
                Oto Kuşan: {player.autoEquipBest ? 'Açık' : 'Kapalı'}
              </button>
            )}
            {onToggleBulkAuto && (
              <button
                type="button"
                onClick={onToggleBulkAuto}
                className={`shrink-0 min-h-[28px] px-2 rounded border font-semibold cursor-pointer whitespace-nowrap ${
                  bulkAutoOn
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                    : 'bg-[#171d29] border-white/10 text-stone-400 hover:text-stone-200'
                }`}
              >
                Toplu Oto: {bulkAutoOn ? 'Açık' : 'Kapalı'}
              </button>
            )}
            {onToggleAutoVault && (
              <button
                type="button"
                onClick={onToggleAutoVault}
                className={`shrink-0 min-h-[28px] px-2 rounded border font-semibold cursor-pointer whitespace-nowrap ${
                  autoVaultOn
                    ? 'bg-purple-500/20 border-purple-400/50 text-purple-200'
                    : 'bg-[#171d29] border-white/10 text-stone-400 hover:text-stone-200'
                }`}
              >
                Oto Kasa: {autoVaultOn ? 'Açık' : 'Kapalı'}
              </button>
            )}
            {onToggleAutoRule && (
              <>
                <button
                  type="button"
                  onClick={() => onToggleAutoRule('autoFuseStones')}
                  className={`shrink-0 min-h-[28px] px-2 rounded border font-semibold cursor-pointer whitespace-nowrap ${
                    player.autoRules?.autoFuseStones
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                      : 'bg-[#171d29] border-white/10 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  Oto Taş: {player.autoRules?.autoFuseStones ? 'Açık' : 'Kapalı'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleAutoRule('autoPolishGear')}
                  className={`shrink-0 min-h-[28px] px-2 rounded border font-semibold cursor-pointer whitespace-nowrap ${
                    player.autoRules?.autoPolishGear
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-[#171d29] border-white/10 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  Oto Parlat: {player.autoRules?.autoPolishGear ? 'Açık' : 'Kapalı'}
                </button>
              </>
            )}
          </div>

          {/* Hızlı Arama, Filtre ve Sıralama Çubuğu */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={bagSearch}
                  onChange={(e) => setBagSearch(e.target.value)}
                  placeholder="Eşya, efsun, set veya K60/K120 ara..."
                  className="w-full min-h-[34px] pl-8 pr-7 rounded-lg bg-[#11151d] border border-white/10 text-[11px] text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400/60"
                />
                {bagSearch && (
                  <button
                    type="button"
                    onClick={() => setBagSearch('')}
                    aria-label="Aramayı temizle"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <select
                value={itemSort}
                onChange={(e) => setItemSort(e.target.value as 'default' | 'tier' | 'power')}
                aria-label="Sıralama"
                className="min-h-[34px] px-2 rounded-lg bg-[#11151d] border border-white/10 text-[11px] font-semibold text-stone-200 focus:outline-none focus:border-amber-400/60 shrink-0 cursor-pointer"
              >
                <option value="tier">Sırala: Kademe</option>
                <option value="power">Sırala: Güç %</option>
                <option value="default">Sırala: Varsayılan</option>
              </select>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 text-[11px]">
              {(
                [
                  { id: 'all', label: 'Tümü' },
                  { id: 'upgrade', label: '↑ Yükseltme' },
                  { id: 'k60', label: 'K60+' },
                  { id: 'k120', label: 'K120+' },
                  { id: 'ga', label: '★ GA' },
                  { id: 'locked', label: '🔒 Kilitli' },
                ] as const
              ).map((chip) => {
                const active = bagQuickFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setBagQuickFilter(chip.id)}
                    className={`shrink-0 min-h-[28px] px-2 rounded border font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? chip.id === 'upgrade'
                          ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                          : chip.id === 'k120'
                          ? 'bg-rose-500/25 border-rose-400/60 text-rose-200'
                          : 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                        : 'bg-[#11151d] border-white/10 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
              {(bagSearch || bagQuickFilter !== 'all' || slotFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setBagSearch('');
                    setBagQuickFilter('all');
                    setSlotFilter('all');
                  }}
                  className="shrink-0 min-h-[28px] px-2 rounded border border-rose-500/35 bg-rose-950/35 text-rose-200 font-semibold whitespace-nowrap cursor-pointer"
                >
                  Sıfırla
                </button>
              )}
              <span className="shrink-0 ml-auto pl-2 text-[10px] font-mono-tabular text-stone-400 whitespace-nowrap">
                {filteredItems.length}/{player.inventory.length}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar items-center gap-1 p-1 bg-[#11151d] rounded-lg border border-white/10 w-full sm:w-auto">
              {(['all', ...ALL_EQUIP_SLOTS] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setSlotFilter(f)}
                  className={`shrink-0 min-h-[32px] px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    slotFilter === f
                      ? 'bg-[#252d3d] text-amber-300'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {f === 'all' ? 'Tümü' : SLOT_LABELS[f]}
                </button>
              ))}
            </div>

            <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar items-center gap-1.5 w-full sm:w-auto pb-0.5 sm:pb-0">
              {onEquipBestAll && (
                <button
                  type="button"
                  onClick={onEquipBestAll}
                  className="shrink-0 min-h-[34px] px-2.5 py-1 rounded bg-emerald-600/85 hover:bg-emerald-500 text-[11px] font-bold text-stone-950 border border-emerald-400/60 transition-colors cursor-pointer whitespace-nowrap"
                  title="Çantadaki daha yüksek skorlu eşyaları tüm yuvalara tek tıkla kuşanır"
                >
                  En İyilerini Kuşan
                </button>
              )}
              <button
                onClick={() => onBulkSell('common', false)}
                className="shrink-0 min-h-[34px] px-2.5 py-1 rounded bg-[#1d2330] hover:bg-[#283142] text-[11px] text-amber-300 border border-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                Sıradan Sat
              </button>
              <button
                onClick={() => onBulkSalvage('rare', false)}
                className="shrink-0 min-h-[34px] px-2.5 py-1 rounded bg-[#1d2330] hover:bg-[#283142] text-[11px] text-sky-300 border border-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                Nadir Parçala
              </button>
              {onSalvageWeakerItems && (() => {
                const weakerCount = player.inventory.filter((it) =>
                  isSafeWeakerSalvageCandidate(it, player.equipment[it.slot])
                ).length;
                return (
                  <button
                    type="button"
                    disabled={weakerCount === 0}
                    onClick={onSalvageWeakerItems}
                    className="shrink-0 min-h-[36px] px-2.5 py-1 rounded bg-purple-950/75 hover:bg-purple-900/80 disabled:opacity-40 text-[11px] font-bold text-purple-200 border border-purple-500/50 transition-colors cursor-pointer whitespace-nowrap"
                    title="Kilitli, yükseltilmiş, uyanışlı, daha yüksek K-kademeli ve potansiyel yükseltme olan eşyaları koruyarak strictly zayıf eşyaları eritir"
                  >
                    Zayıfları Erit ({weakerCount})
                  </button>
                );
              })()}
              <button
                onClick={() => onBulkSalvage('mythic', false)}
                className="shrink-0 min-h-[36px] px-2.5 py-1 rounded bg-sky-950/60 hover:bg-sky-900/70 text-[11px] font-semibold text-sky-200 border border-sky-500/40 transition-colors cursor-pointer whitespace-nowrap"
                title="Kilitli ve yükseltilmiş eşyaları koruyarak çantadaki tüm diğer eşyaları parçalar"
              >
                Kilitsiz Tümünü Parçala
              </button>
              <button
                onClick={() => onBulkSell('mythic', false)}
                className="shrink-0 min-h-[36px] px-2.5 py-1 rounded bg-amber-950/60 hover:bg-amber-900/70 text-[11px] font-semibold text-amber-200 border border-amber-500/40 transition-colors cursor-pointer whitespace-nowrap"
                title="Kilitli ve yükseltilmiş eşyaları koruyarak çantadaki tüm diğer eşyaları satar"
              >
                Kilitsiz Tümünü Sat
              </button>
            </div>
          </div>

          {/* Kilitli Eşya Toplu Yönetim Barı */}
          {(() => {
            const lockedCount = player.inventory.filter((it) => it.locked).length;
            if (player.inventory.length === 0) return null;
            return (
              <div className="bg-[#161219] border border-rose-500/25 rounded-lg p-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-stone-300">
                  Çanta: <strong className="text-stone-100 font-mono-tabular">{player.inventory.length}</strong> eşya
                  {lockedCount > 0 ? (
                    <> · <strong className="text-amber-300 font-mono-tabular">{lockedCount}</strong> kilitli</>
                  ) : null}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {lockedCount > 0 && onUnlockAllBagItems && (
                    <button
                      onClick={() => {
                        setConfirmForceMode(null);
                        onUnlockAllBagItems();
                      }}
                      className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 border border-white/10 cursor-pointer"
                    >
                      Tüm Kilitleri Aç ({lockedCount})
                    </button>
                  )}
                  {confirmForceMode ? (
                    <>
                      <span className="text-rose-300 font-semibold">
                        Kilitli dahil TÜMÜ {confirmForceMode === 'salvage' ? 'parçalansın' : 'satılsın'} mı?
                      </span>
                      <button
                        onClick={() => {
                          if (confirmForceMode === 'salvage') onBulkSalvage('mythic', true);
                          else onBulkSell('mythic', true);
                          setConfirmForceMode(null);
                        }}
                        className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                      >
                        Evet, Hepsini {confirmForceMode === 'salvage' ? 'Parçala' : 'Sat'}
                      </button>
                      <button
                        onClick={() => setConfirmForceMode(null)}
                        className="px-2 py-1 rounded bg-stone-700 hover:bg-stone-600 text-stone-200 cursor-pointer"
                      >
                        İptal
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setConfirmForceMode('salvage')}
                        className="px-2 py-1 rounded bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 border border-rose-500/40 cursor-pointer"
                        title="Soketli taşları kurtararak kilitli dahil tüm çantayı parçalar"
                      >
                        Kilitli Dahil Parçala
                      </button>
                      <button
                        onClick={() => setConfirmForceMode('sell')}
                        className="px-2 py-1 rounded bg-amber-950/60 hover:bg-amber-900/70 text-amber-200 border border-amber-500/40 cursor-pointer"
                        title="Soketli taşları kurtararak kilitli dahil tüm çantayı satar"
                      >
                        Kilitli Dahil Sat
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Sınırsız Çanta / Taş Slotu Genişletme */}
          {(onExpandInventory || onExpandStoneBag) && (() => {
            const invCost = getBagExpansionCost(player.inventoryBonusSlots ?? 0, false);
            const stnCost = getBagExpansionCost(player.stoneBagBonusSlots ?? 0, true);
            const canInv =
              player.gold >= invCost.gold && player.materials.ancientFragment >= invCost.ancientFragment;
            const canStn =
              player.gold >= stnCost.gold && player.materials.ancientFragment >= stnCost.ancientFragment;
            return (
              <div className="bg-[#11151d] border border-emerald-500/25 rounded-lg p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-stone-300">
                  Kapasite (∞): <strong className="text-stone-100 font-mono-tabular">Çanta {player.inventory.length}/{maxInv}</strong> ·{' '}
                  <strong className="text-sky-300 font-mono-tabular">Taş {player.stones.length}/{maxStn}</strong>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {onExpandInventory && (
                    <button
                      onClick={onExpandInventory}
                      disabled={!canInv}
                      className="px-2 py-1 rounded bg-emerald-900/50 hover:bg-emerald-800/60 disabled:opacity-35 border border-emerald-500/35 text-emerald-200 font-semibold flex items-center gap-1 cursor-pointer"
                      title={`+${INVENTORY_EXPAND_STEP} Çanta Slotu ekle`}
                    >
                      <Plus className="w-3 h-3" /> +{INVENTORY_EXPAND_STEP} Çanta ({invCost.gold.toLocaleString('tr-TR')}A · {invCost.ancientFragment}K)
                    </button>
                  )}
                  {onExpandInventoryBulk && (
                    <button
                      onClick={() => onExpandInventoryBulk(5)}
                      disabled={!canInv}
                      className="px-2 py-1 rounded bg-emerald-700/70 hover:bg-emerald-600/80 disabled:opacity-35 border border-emerald-400/40 text-emerald-50 font-bold cursor-pointer"
                      title={`Bütçen yettiğince en fazla +${INVENTORY_EXPAND_STEP * 5} çanta slotu açar`}
                    >
                      +{INVENTORY_EXPAND_STEP * 5}
                    </button>
                  )}
                  {onExpandStoneBag && (
                    <button
                      onClick={onExpandStoneBag}
                      disabled={!canStn}
                      className="px-2 py-1 rounded bg-sky-900/50 hover:bg-sky-800/60 disabled:opacity-35 border border-sky-500/35 text-sky-200 font-semibold flex items-center gap-1 cursor-pointer"
                      title={`+${STONE_BAG_EXPAND_STEP} Taş Slotu ekle`}
                    >
                      <Plus className="w-3 h-3" /> +{STONE_BAG_EXPAND_STEP} Taş ({stnCost.gold.toLocaleString('tr-TR')}A · {stnCost.ancientFragment}K)
                    </button>
                  )}
                  {onExpandStoneBagBulk && (
                    <button
                      onClick={() => onExpandStoneBagBulk(5)}
                      disabled={!canStn}
                      className="px-2 py-1 rounded bg-sky-700/70 hover:bg-sky-600/80 disabled:opacity-35 border border-sky-400/40 text-sky-50 font-bold cursor-pointer"
                      title={`Bütçen yettiğince en fazla +${STONE_BAG_EXPAND_STEP * 5} taş slotu açar`}
                    >
                      +{STONE_BAG_EXPAND_STEP * 5}
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Auto-Loot Filter Strip + Master On/Off & Auto-Vault */}
          {(() => {
            const autoMode = player.autoLootMode ?? 'off';
            const autoMax = player.autoLootMaxRarity ?? 'common';
            const smartOn = Boolean(player.lootFilter?.enabled);
            return (
              <div className="bg-[#11151d] border border-white/10 rounded-lg p-2.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-white/10">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {onToggleBulkAuto && (
                      <button
                        onClick={onToggleBulkAuto}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                          bulkAutoOn
                            ? 'bg-emerald-600/25 border-emerald-500/50 text-emerald-300'
                            : 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                        }`}
                      >
                        Oto Sat/Parçala: {bulkAutoOn ? 'AÇIK' : 'KAPALI'}
                      </button>
                    )}
                    {onToggleAutoVault && (
                      <button
                        onClick={onToggleAutoVault}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                          autoVaultOn
                            ? 'bg-purple-600/25 border-purple-500/50 text-purple-200'
                            : 'bg-[#171c27] border-white/10 text-stone-400 hover:text-stone-200'
                        }`}
                        title="Güçlü düşen eşyaları seçili kademe eşiğine göre direkt Kasaya aktarır"
                      >
                        Oto Kasa: {autoVaultOn ? 'AÇIK' : 'KAPALI'}
                      </button>
                    )}
                    {autoVaultOn && onChangeAutoVaultMinTier && (
                      <div className="flex flex-wrap items-center gap-1 bg-[#0b0f17] border border-purple-500/25 rounded-md px-1.5 py-0.5">
                        <span className="text-[10px] text-purple-300/80 font-semibold">Eşik:</span>
                        {([
                          [0, 'Tümü'],
                          [10, 'K10+'],
                          [20, 'K20+'],
                          [25, 'K25+'],
                          [30, 'K30+'],
                          [-1, 'Takılı+'],
                        ] as const).map(([val, label]) => {
                          const active = (player.autoVaultMinTier ?? 0) === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => onChangeAutoVaultMinTier(val)}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                active
                                  ? 'bg-purple-600 text-white'
                                  : 'text-stone-400 hover:text-stone-200'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(() => {
                      const bestBySlot = new Map<string, { item: Item; pct: number }>();
                      for (const it of player.inventory) {
                        if (it.itemLevel > player.level) continue;
                        const pct = compareItemPowerPct(it, player.equipment[it.slot]);
                        if (pct <= 0) continue;
                        const prev = bestBySlot.get(it.slot);
                        if (!prev || pct > prev.pct) bestBySlot.set(it.slot, { item: it, pct });
                      }
                      const upgrades = Array.from(bestBySlot.values());
                      if (upgrades.length === 0) return null;
                      return (
                        <button
                          type="button"
                          onClick={() => upgrades.forEach((u) => onEquipItem(u.item))}
                          className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-600/25 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 flex items-center gap-1 cursor-pointer"
                          title="Her yuva için çantandaki seviye uyumlu en güçlü yükseltmeyi tek tıkla kuşanır"
                        >
                          <ArrowUp className="w-3 h-3" /> Daha İyilerini Tak ({upgrades.length})
                        </button>
                      );
                    })()}
                    {onMoveStrongItemsToVault && (
                      <button
                        onClick={onMoveStrongItemsToVault}
                        className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-purple-900/50 hover:bg-purple-800/60 border border-purple-500/35 text-purple-200 flex items-center gap-1 cursor-pointer"
                      >
                        <Archive className="w-3 h-3" /> Güçlüleri Kasaya Taşı
                      </button>
                    )}
                  </div>
                </div>

                {onApplyLootProfile && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[11px] text-stone-400 font-medium shrink-0">Hızlı Profil:</span>
                    {([
                      ['fast_farm', 'Hızlı Farm', 'Efsanevi altına kadar oto parçala, Oto Kasa açık'],
                      ['mythic_vault', 'Sadece Mitik & Kasa', 'Mitik dahil zayıf düşenleri parçala, güçlüleri Kasaya at'],
                      ['gold_farm', 'Altın Farmı', 'Efsanevi dahil oto sat'],
                      ['collect_all', 'Hepsini Topla', 'Oto sat/parçala kapat'],
                    ] as const).map(([id, label, title]) => (
                      <button
                        key={id}
                        onClick={() => onApplyLootProfile(id)}
                        title={title}
                        className="px-2 py-1 rounded bg-[#1a2130] hover:bg-[#253044] border border-white/10 text-[10px] font-semibold text-stone-200 cursor-pointer"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {smartOn && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-amber-950/45 border border-amber-500/35 text-[11px] text-amber-200">
                    <span>
                      <strong>Akıllı Filtre (Filtre 2.0)</strong> açık olduğu için düşen eşyaları ve sandıkları o yönetiyor (set/soket/kalite/mitik kilitleme kuralları dahil).
                    </span>
                    <div className="flex items-center gap-1.5">
                      {onApplyFilterToBag && (
                        <button
                          onClick={onApplyFilterToBag}
                          className="px-2 py-1 rounded bg-amber-600/80 hover:bg-amber-500 text-stone-950 font-bold cursor-pointer"
                        >
                          Çantaya Uygula
                        </button>
                      )}
                      {onDisableSmartFilter && (
                        <button
                          onClick={onDisableSmartFilter}
                          className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
                        >
                          Kapat
                        </button>
                      )}
                    </div>
                  </div>
                )}
                <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${!bulkAutoOn ? 'opacity-45' : ''}`}>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-stone-400 font-medium shrink-0">Oto İşlem (Sandık Dahil):</span>
                    <div className="grid grid-cols-3 gap-1">
                      {([
                        ['off', 'Kapalı'],
                        ['sell', 'Oto Sat'],
                        ['salvage', 'Oto Parçala'],
                      ] as const).map(([m, label]) => (
                        <button
                          key={m}
                          onClick={() => onChangeAutoLoot(m, autoMax)}
                          className={`min-h-[34px] px-2 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                            autoMode === m
                              ? m === 'sell'
                                ? 'bg-amber-600 text-stone-950 font-semibold'
                                : m === 'salvage'
                                ? 'bg-sky-600 text-stone-950 font-semibold'
                                : 'bg-[#252d3d] text-stone-100'
                              : 'bg-[#171c27] text-stone-400 hover:text-stone-200'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {autoMode !== 'off' && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] text-stone-400 shrink-0">En fazla:</span>
                      <div className="flex flex-wrap gap-1">
                        {(['common', 'rare', 'epic', 'legendary', 'mythic'] as const).map((rar) => (
                          <button
                            key={rar}
                            onClick={() => onChangeAutoLoot(autoMode, rar)}
                            className={`min-h-[34px] px-2 rounded text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                              autoMax === rar
                                ? `${RARITY_META[rar].border} bg-[#202736]`
                                : 'border-white/5 bg-[#171c27] text-stone-400 hover:text-stone-200'
                            }`}
                            style={autoMax === rar ? { color: RARITY_META[rar].color } : undefined}
                          >
                            {RARITY_META[rar].label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {filteredItems.length === 0 ? (
            <div className="bg-[#11151d] border border-white/5 rounded-lg p-6 text-center text-xs text-stone-400">
              Çantanda bu kategoride eşya bulunmuyor. Zindanda canavar kestikçe yeni ekipmanlar düşecek.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-stone-400">
                  Sıralama ({filteredItems.length} eşya)
                </span>
                <div className="flex items-center gap-1">
                  {([
                    ['tier', 'Kademe ↓'],
                    ['power', 'Güç ↓'],
                    ['default', 'Sıra'],
                  ] as const).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setItemSort(mode)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                        itemSort === mode
                          ? 'bg-cyan-900/70 border-cyan-400/60 text-cyan-200'
                          : 'bg-[#171c27] border-white/10 text-stone-400 hover:text-stone-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {/* List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 xl:max-h-[260px] xl:overflow-y-auto xl:pr-1">
                {filteredItems.map((item) => {
                  const rMeta = RARITY_META[item.rarity];
                  const isSel = selectedItem?.id === item.id;
                  const levelLocked = item.itemLevel > player.level;
                  const cmp = compareItems(item, player.equipment[item.slot]);
                  const powerPct = compareItemPowerPct(item, player.equipment[item.slot]);
                  const evoLabel = getEvolutionTierLabel(item.evolutionTier);
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`w-full min-h-[54px] text-left rounded-lg border p-2.5 transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isSel
                          ? 'border-amber-500 bg-[#1a202e]'
                          : `${rMeta.border} bg-[#11151d] hover:bg-[#171c27]`
                      }`}
                    >
                      <ItemIcon item={item} heroClass={player.heroClass} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate flex items-center gap-1.5" style={{ color: rMeta.color }}>
                          {item.locked && (
                            <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                          )}
                          <span className="truncate">
                            {evoLabel ? `${evoLabel} ` : ''}
                            {item.name} {item.upgradeLevel > 0 ? `+${item.upgradeLevel}` : ''}
                          </span>
                          {levelLocked ? (
                            <span className="text-[10px] font-mono-tabular text-rose-400 flex items-center gap-0.5 shrink-0">
                              <Lock className="w-2.5 h-2.5" /> Sv.{item.itemLevel}
                            </span>
                          ) : powerPct > 0 ? (
                            <span className="text-[10px] font-mono-tabular text-emerald-400 flex items-center shrink-0">
                              <ArrowUp className="w-3 h-3" />+%{powerPct}
                            </span>
                          ) : powerPct < 0 ? (
                            <span className="text-[10px] font-mono-tabular text-rose-400 flex items-center shrink-0">
                              <ArrowDown className="w-3 h-3" />-%{Math.abs(powerPct)}
                            </span>
                          ) : cmp.netScoreDiff !== 0 ? (
                            <span className="text-[10px] font-mono-tabular text-stone-400 shrink-0">
                              {cmp.netScoreDiff > 0 ? `+${cmp.netScoreDiff}` : cmp.netScoreDiff}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[11px] text-stone-400 font-mono-tabular flex flex-wrap items-center gap-x-1.5">
                          {(item.itemTier ?? 0) > 0 && (
                            <span className="font-bold" style={{ color: getItemTierColor(item.itemTier) }}>
                              ◆ {getItemTierLabel(item.itemTier)}
                            </span>
                          )}
                          <span>
                            {SLOT_LABELS[item.slot]} · Sv.{item.itemLevel} · K%{item.qualityPct ?? 100} ·{' '}
                            {item.maxSockets} Yuva
                          </span>
                          {item.awakenedPerk && (
                            <span className="font-semibold" style={{ color: item.awakenedPerk.color }}>
                              · 🌟 {item.awakenedPerk.label}
                            </span>
                          )}
                          {!item.awakenedPerk && item.awakenGoal && (
                            <span className="text-amber-300/80">
                              · 🌙 {item.awakenKills ?? 0}/{item.awakenGoal}
                            </span>
                          )}
                          {item.setId && (
                            <span className="font-semibold" style={{ color: ITEM_SET_META[item.setId].color }}>
                              · {ITEM_SET_META[item.setId].name}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-mono-tabular text-amber-400 shrink-0">
                        {item.sellPrice} Altın
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Inspector + Equipped Comparison (Appears at TOP on Mobile!) */}
              {selectedItem && (() => {
                const equippedInSlot = player.equipment[selectedItem.slot];
                const cmp = compareItems(selectedItem, equippedInSlot);
                const levelLocked = selectedItem.itemLevel > player.level;
                const selEvo = getEvolutionTierLabel(selectedItem.evolutionTier);
                const eqEvo = equippedInSlot ? getEvolutionTierLabel(equippedInSlot.evolutionTier) : '';
                const formatDiff = (val: number, suffix = '') =>
                  val > 0 ? `+${val}${suffix}` : `${val}${suffix}`;

                return (
                  <div className="bg-[#11151d] border border-amber-500/35 rounded-lg p-3.5 flex flex-col justify-between gap-3 min-w-0">
                    <div className="space-y-2.5">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ItemIcon item={selectedItem} heroClass={player.heroClass} size="md" />
                            <div
                              className="text-sm font-bold leading-snug min-w-0"
                              style={{ color: RARITY_META[selectedItem.rarity].color }}
                            >
                              {selEvo ? `${selEvo} ` : ''}
                              {selectedItem.name}{' '}
                              {selectedItem.upgradeLevel > 0 ? `+${selectedItem.upgradeLevel}` : ''}
                            </div>
                          </div>
                          <button
                            onClick={() => onToggleLockItem(selectedItem.id)}
                            title={selectedItem.locked ? 'Kilidi Aç' : 'Eşyayı Kilitle (Koruma)'}
                            className={`min-h-[32px] px-2 rounded-md border text-[11px] font-medium flex items-center gap-1 shrink-0 transition-colors cursor-pointer ${
                              selectedItem.locked
                                ? 'bg-amber-600/20 border-amber-500/50 text-amber-300'
                                : 'bg-[#171c27] border-white/10 text-stone-400 hover:text-stone-200'
                            }`}
                          >
                            {selectedItem.locked ? (
                              <>
                                <Lock className="w-3 h-3" /> Kilitli
                              </>
                            ) : (
                              <>
                                <Unlock className="w-3 h-3" /> Kilitle
                              </>
                            )}
                          </button>
                        </div>
                        {levelLocked && (
                          <div className="text-[11px] font-mono-tabular text-rose-400 flex items-center gap-1 mt-0.5">
                            <Lock className="w-3 h-3" /> Kuşanmak için Sv.{selectedItem.itemLevel} Gerekli
                          </div>
                        )}
                        <div className="text-[11px] text-stone-400 flex flex-wrap items-center gap-x-1.5">
                          <span>
                            {RARITY_META[selectedItem.rarity].label} {SLOT_LABELS[selectedItem.slot]} · Sv.
                            {selectedItem.itemLevel} · Kalite %{selectedItem.qualityPct ?? 100} ·{' '}
                            {selectedItem.sockets.filter(Boolean).length}/{selectedItem.maxSockets} Yuva
                            {(selectedItem.evolutionTier ?? 0) > 0
                              ? ` · Kademe ${(selectedItem.evolutionTier ?? 0) + 1}`
                              : ''}
                          </span>
                          {selectedItem.setId && (
                            <span
                              className="font-semibold"
                              style={{ color: ITEM_SET_META[selectedItem.setId].color }}
                            >
                              · {ITEM_SET_META[selectedItem.setId].name}
                            </span>
                          )}
                        </div>
                      </div>

                      {renderItemStats(selectedItem)}

                      {/* Side-by-side Diff vs Currently Equipped */}
                      <div className="pt-2 border-t border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-stone-200 truncate">
                            {equippedInSlot
                              ? `Kuşanılanla Fark (${eqEvo ? `${eqEvo} ` : ''}${equippedInSlot.name}${equippedInSlot.upgradeLevel > 0 ? ` +${equippedInSlot.upgradeLevel}` : ''})`
                              : 'Kuşanılan Eşya: Boş Yuva'}
                          </span>
                          <span
                            className={`font-mono-tabular font-semibold shrink-0 ml-2 ${
                              cmp.netScoreDiff > 0
                                ? 'text-emerald-400'
                                : cmp.netScoreDiff < 0
                                ? 'text-rose-400'
                                : 'text-stone-400'
                            }`}
                          >
                            Güç: {cmp.netScoreDiff > 0 ? `+${cmp.netScoreDiff}` : cmp.netScoreDiff}
                          </span>
                        </div>
                        {(() => {
                          const rawPct = compareItemPowerPct(selectedItem, equippedInSlot);
                          const potPct = compareItemPotentialPct(selectedItem, equippedInSlot);
                          return (
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono-tabular">
                              <span
                                className={`px-2 py-0.5 rounded border font-bold ${
                                  rawPct > 0
                                    ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                                    : rawPct < 0
                                    ? 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                                    : 'bg-stone-900 border-white/10 text-stone-300'
                                }`}
                              >
                                Ham {rawPct > 0 ? `+${rawPct}` : rawPct}%
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded border font-bold ${
                                  potPct > 0
                                    ? 'bg-sky-950/70 border-sky-400/60 text-sky-300'
                                    : potPct < 0
                                    ? 'bg-stone-900/70 border-white/10 text-stone-400'
                                    : 'bg-stone-900 border-white/10 text-stone-300'
                                }`}
                                title="Takılı eşyayla aynı +, evrim ve sokete getirildiğindeki tahmini güç farkı"
                              >
                                Potansiyel {potPct > 0 ? `+${potPct}` : potPct}%
                              </span>
                              {potPct > 0 && rawPct <= 0 && (
                                <span className="text-sky-300 font-semibold">
                                  ✦ Geliştirilince daha güçlü!
                                </span>
                              )}
                            </div>
                          );
                        })()}

                        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] font-mono-tabular bg-[#0d1118] border border-white/5 rounded-lg p-2">
                          {cmp.atkDiff !== 0 && (
                            <div className={cmp.atkDiff > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                              Saldırı: {formatDiff(cmp.atkDiff)}
                            </div>
                          )}
                          {cmp.armDiff !== 0 && (
                            <div className={cmp.armDiff > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                              Zırh: {formatDiff(cmp.armDiff)}
                            </div>
                          )}
                          {cmp.hpDiff !== 0 && (
                            <div className={cmp.hpDiff > 0 ? 'text-emerald-400' : 'text-rose-400'}>
                              Can: {formatDiff(cmp.hpDiff)}
                            </div>
                          )}
                          {cmp.statDiffs.map(({ stat, diff }) => {
                            const sl = STAT_LABELS[stat];
                            return (
                              <div
                                key={stat}
                                className={diff > 0 ? 'text-emerald-400' : 'text-rose-400'}
                              >
                                {sl.label}: {formatDiff(diff, sl.suffix)}
                              </div>
                            );
                          })}
                          {cmp.atkDiff === 0 &&
                            cmp.armDiff === 0 &&
                            cmp.hpDiff === 0 &&
                            cmp.statDiffs.length === 0 && (
                              <div className="col-span-2 text-stone-400">
                                Özellikler kuşanılan eşyayla aynı.
                              </div>
                            )}
                        </div>
                      </div>

                      <div className="pt-1 text-[11px] text-stone-400">
                        Parçalama:{' '}
                        {Object.entries(getSalvageYield(selectedItem))
                          .filter(([, v]) => v > 0)
                          .map(([k, v]) => `${v} ${MATERIAL_META[k as MaterialId].label}`)
                          .join(', ')}
                      </div>
                    </div>

                    {onInfuseAndEquipItem &&
                      equippedInSlot &&
                      canInfuseInto(equippedInSlot, selectedItem) &&
                      (() => {
                        const infCost = getInfusionCost(equippedInSlot, selectedItem);
                        const canInfuse =
                          !levelLocked &&
                          player.gold >= infCost.gold &&
                          player.materials.enchantPowder >= infCost.enchantPowder &&
                          player.materials.ancientFragment >= infCost.ancientFragment;
                        return (
                          <button
                            type="button"
                            disabled={!canInfuse}
                            onClick={() => onInfuseAndEquipItem(selectedItem.id)}
                            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 disabled:opacity-40 border border-cyan-400/50 text-cyan-200 font-bold text-xs flex items-center justify-between gap-2 cursor-pointer"
                            title="Mevcut eşyanın +seviyesi, Evrim, Masterwork, Aspect ve Taşlarını bu yeni eşyaya kayıpsız aktarır."
                          >
                            <span className="flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                              Aktar &amp; Kuşan (Taş/Aspect/MW/+)
                            </span>
                            <span className="text-[10px] font-mono-tabular text-cyan-300/90 shrink-0">
                              {infCost.gold.toLocaleString('tr-TR')}A · {infCost.enchantPowder}T · {infCost.ancientFragment}P
                            </span>
                          </button>
                        );
                      })()}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10">
                      <button
                        onClick={() => onEquipItem(selectedItem)}
                        disabled={levelLocked}
                        title={
                          levelLocked
                            ? `Seviye ${selectedItem.itemLevel} gerekir`
                            : equippedInSlot && canInfuseInto(equippedInSlot, selectedItem)
                            ? 'Dikkat: Eski eşyadaki +15, Evrim, Aspect, Ustalık ve Taşlar AKTARILMAZ! Korumak için yukarıdaki Aktar & Kuşan tuşunu kullan.'
                            : undefined
                        }
                        className={`min-h-[42px] px-3 py-2 rounded disabled:bg-[#1e2433] disabled:text-stone-500 font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer ${
                          equippedInSlot && canInfuseInto(equippedInSlot, selectedItem)
                            ? 'bg-[#202736] hover:bg-[#2a3345] border border-amber-500/30 text-amber-200'
                            : 'bg-amber-600 hover:bg-amber-500 text-stone-950'
                        }`}
                      >
                        {levelLocked ? (
                          <>
                            <Lock className="w-3.5 h-3.5" /> Sv.{selectedItem.itemLevel}
                          </>
                        ) : (
                          <>
                            <Shield className="w-3.5 h-3.5" />{' '}
                            {equippedInSlot && canInfuseInto(equippedInSlot, selectedItem)
                              ? 'Sadece Giy'
                              : 'Giy'}
                          </>
                        )}
                      </button>
                      {onMoveItemToVault && (
                        <button
                          onClick={() => onMoveItemToVault(selectedItem.id)}
                          className="min-h-[42px] px-3 py-2 rounded bg-purple-950/60 hover:bg-purple-900/70 border border-purple-500/35 text-purple-200 text-xs font-medium flex items-center justify-center gap-1 cursor-pointer"
                          title="Değerli Envantere (Kasaya) aktar — çantada yer kaplamaz"
                        >
                          <Archive className="w-3.5 h-3.5" /> Kasaya At
                        </button>
                      )}
                      <button
                        onClick={() => onSellItem(selectedItem.id)}
                        disabled={selectedItem.locked}
                        title={selectedItem.locked ? 'Kilitli eşya satılamaz' : undefined}
                        className="min-h-[42px] px-3 py-2 rounded bg-[#1d2330] hover:bg-[#272f40] disabled:opacity-40 disabled:cursor-not-allowed text-amber-300 text-xs font-medium flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Coins className="w-3.5 h-3.5" /> Sat
                      </button>
                      <button
                        onClick={() => onSalvageItem(selectedItem.id)}
                        disabled={selectedItem.locked}
                        title={selectedItem.locked ? 'Kilitli eşya parçalanamaz' : undefined}
                        className="min-h-[42px] px-3 py-2 rounded bg-[#1d2330] hover:bg-[#272f40] disabled:opacity-40 disabled:cursor-not-allowed text-sky-300 text-xs font-medium flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Hammer className="w-3.5 h-3.5" /> Parçala
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* SubTab: Değerli Envanter (Kasa 2.0) */}
      {subTab === 'vault' && (() => {
        const q = vaultSearch.trim().toLocaleLowerCase('tr-TR');
        const strongerCount = vaultItems.filter(
          (it) => compareItemPowerPct(it, player.equipment[it.slot]) > 0
        ).length;
        const potentialCount = vaultItems.filter(
          (it) => compareItemPotentialPct(it, player.equipment[it.slot]) > 0
        ).length;
        const weakerCount = vaultItems.filter((it) => {
          if (it.locked) return false;
          const eq = player.equipment[it.slot];
          const invested =
            (it.evolutionTier ?? 0) > 0 ||
            (it.masterworkLevel ?? 0) > 0 ||
            Boolean(it.imprintedAspect);
          return !invested && compareItemPowerPct(it, eq) <= 0 && compareItemPotentialPct(it, eq) <= 0;
        }).length;
        const unlockedVaultCount = vaultItems.filter((it) => !it.locked).length;

        const baseFilteredVault = vaultItems.filter((it) => {
          if (vaultSlotFilter !== 'all' && it.slot !== vaultSlotFilter) return false;
          const eq = player.equipment[it.slot];
          if (vaultQuickFilter === 'stronger' && compareItemPowerPct(it, eq) <= 0) return false;
          if (vaultQuickFilter === 'potential' && compareItemPotentialPct(it, eq) <= 0) return false;
          if (vaultQuickFilter === 'k60' && (it.itemTier ?? 0) < 60) return false;
          if (vaultQuickFilter === 'k120' && (it.itemTier ?? 0) < 120) return false;
          if (vaultQuickFilter === 'ga' && countGreaterAffixes(it) <= 0) return false;
          if (vaultQuickFilter === 'locked' && !it.locked) return false;
          if (!q) return true;
          const tierToken = (it.itemTier ?? 0) > 0 ? `k${it.itemTier}` : '';
          const haystack = [
            it.name,
            SLOT_LABELS[it.slot],
            RARITY_META[it.rarity]?.label ?? '',
            tierToken,
            it.awakenedPerk?.label ?? '',
            it.setId ? ITEM_SET_META[it.setId].name : '',
            ...it.affixes.map((a) => STAT_LABELS[a.stat]?.label ?? ''),
          ]
            .join(' ')
            .toLocaleLowerCase('tr-TR');
          return haystack.includes(q);
        });

        const filteredVault =
          vaultQuickFilter === 'potential'
            ? [...baseFilteredVault].sort(
                (a, b) =>
                  compareItemPotentialPct(b, player.equipment[b.slot]) -
                    compareItemPotentialPct(a, player.equipment[a.slot]) ||
                  (b.itemTier ?? 0) - (a.itemTier ?? 0)
              )
            : sortItemList(baseFilteredVault);

        // Find best potential/tier upgrade candidate per slot inside vault
        const potentialUpgrades: Item[] = [];
        for (const sl of ALL_EQUIP_SLOTS) {
          const eq = player.equipment[sl];
          if (!eq) continue;
          const eqTier = eq.itemTier ?? 0;
          const best = vaultItems
            .filter(
              (it) =>
                it.slot === sl &&
                it.itemLevel <= player.level &&
                canInfuseInto(eq, it) &&
                (compareItemPotentialPct(it, eq) > 0 || (it.itemTier ?? 0) > eqTier)
            )
            .sort(
              (a, b) =>
                compareItemPotentialPct(b, eq) - compareItemPotentialPct(a, eq) ||
                (b.itemTier ?? 0) - (a.itemTier ?? 0) ||
                compareItemPowerPct(b, eq) - compareItemPowerPct(a, eq)
            )[0];
          if (best) potentialUpgrades.push(best);
        }
        return (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-purple-200 flex items-center gap-1.5">
                  <Archive className="w-4 h-4 text-purple-400" /> Değerli Envanter (Kasa 2.0)
                </h3>
                <div className="text-[11px] text-stone-400">
                  Takılı eşyadan güçlü veya yükselince geçebilecekleri filtrele ve kasayı güvenle temizle.
                </div>
              </div>
              {onMoveStrongItemsToVault && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {onCleanVaultLowTier && (() => {
                    const cleanCount = vaultItems.filter((it) => {
                      const eqTier = player.equipment[it.slot]?.itemTier ?? 0;
                      const uninvested =
                        (it.evolutionTier ?? 0) === 0 &&
                        (it.masterworkLevel ?? 0) === 0 &&
                        !it.imprintedAspect &&
                        !it.sockets.some(Boolean);
                      return uninvested && (it.itemTier ?? 0) < eqTier;
                    }).length;
                    if (cleanCount <= 0) return null;
                    return (
                      <button
                        type="button"
                        onClick={onCleanVaultLowTier}
                        className="min-h-[34px] px-2.5 rounded-lg bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/45 text-rose-200 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                        title="Takılı eşyadan düşük kademeli ve gelişimsiz (Aspect/Ustalık/Evrim/Taşsız) eşyaları parçalar"
                      >
                        Eski Kademe ({cleanCount})
                      </button>
                    );
                  })()}
                  <button
                    onClick={onMoveStrongItemsToVault}
                    className="min-h-[34px] px-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-stone-950 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                  >
                    Güçlüleri Kasaya Aktar
                  </button>
                </div>
              )}
            </div>

            {vaultItems.length > 0 && (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    value={vaultSearch}
                    onChange={(e) => setVaultSearch(e.target.value)}
                    placeholder="Kasa içinde ara (isim, efsun, set, K60/K120)..."
                    className="w-full min-h-[36px] pl-8 pr-8 rounded-lg bg-[#11151d] border border-purple-500/25 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-purple-400"
                  />
                  {vaultSearch && (
                    <button
                      type="button"
                      onClick={() => setVaultSearch('')}
                      aria-label="Kasa aramasını temizle"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-100 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Hızlı Güç & Potansiyel Filtreleri */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 text-[11px]">
                  {(
                    [
                      { id: 'all', label: `Tümü (${vaultItems.length})` },
                      { id: 'stronger', label: `↑ Takılıdan Güçlü (${strongerCount})` },
                      { id: 'potential', label: `★ Güçlenebilir (${potentialCount})` },
                      { id: 'k60', label: 'K60+' },
                      { id: 'k120', label: 'K120+' },
                      { id: 'ga', label: '★ GA' },
                      { id: 'locked', label: '🔒 Kilitli' },
                    ] as const
                  ).map((chip) => {
                    const active = vaultQuickFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setVaultQuickFilter(chip.id)}
                        className={`shrink-0 min-h-[28px] px-2 rounded border font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          active
                            ? chip.id === 'stronger'
                              ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                              : chip.id === 'potential'
                              ? 'bg-cyan-500/25 border-cyan-400/60 text-cyan-200'
                              : chip.id === 'k120'
                              ? 'bg-rose-500/25 border-rose-400/60 text-rose-200'
                              : 'bg-purple-500/30 border-purple-400/60 text-purple-100'
                            : 'bg-[#11151d] border-white/10 text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                  {(vaultSearch || vaultQuickFilter !== 'all' || vaultSlotFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setVaultSearch('');
                        setVaultQuickFilter('all');
                        setVaultSlotFilter('all');
                      }}
                      className="shrink-0 min-h-[28px] px-2 rounded border border-rose-500/35 bg-rose-950/35 text-rose-200 font-semibold whitespace-nowrap cursor-pointer"
                    >
                      Sıfırla
                    </button>
                  )}
                </div>

                {/* Kasa Temizleme Araç Çubuğu */}
                {onCleanVaultBulk && (weakerCount > 0 || unlockedVaultCount > 0) && (
                  <div className="rounded-lg bg-[#16121f] border border-rose-500/25 p-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-stone-300">
                      Kasa Temizliği:{' '}
                      <strong className="text-rose-300 font-mono-tabular">{weakerCount}</strong> zayıf ·{' '}
                      <strong className="text-stone-100 font-mono-tabular">{unlockedVaultCount}</strong> kilitsiz
                    </span>
                    <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar items-center gap-1.5 w-full sm:w-auto pb-0.5 sm:pb-0">
                      {confirmVaultClean ? (
                        <>
                          <span className="text-rose-300 font-semibold whitespace-nowrap">
                            {unlockedVaultCount} kilitsiz eşya {confirmVaultClean === 'all_unlocked_salvage' ? 'parçalansın' : 'satılsın'} mı?
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onCleanVaultBulk(confirmVaultClean);
                              setConfirmVaultClean(null);
                            }}
                            className="shrink-0 min-h-[28px] px-2.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer whitespace-nowrap"
                          >
                            Evet, Temizle
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmVaultClean(null)}
                            className="shrink-0 min-h-[28px] px-2 rounded bg-stone-700 hover:bg-stone-600 text-stone-200 cursor-pointer whitespace-nowrap"
                          >
                            İptal
                          </button>
                        </>
                      ) : (
                        <>
                          {weakerCount > 0 && (
                            <>
                              <button
                                type="button"
                                onClick={() => onCleanVaultBulk('weaker_salvage')}
                                className="shrink-0 min-h-[28px] px-2 rounded bg-sky-950/70 hover:bg-sky-900/70 border border-sky-500/40 text-sky-200 font-semibold cursor-pointer whitespace-nowrap"
                                title="Kilitli, gelişmiş, takılıdan güçlü ve güçlenebilir eşyaları koruyarak zayıfları parçalar (taşları kurtarır)"
                              >
                                Zayıfları Parçala ({weakerCount})
                              </button>
                              <button
                                type="button"
                                onClick={() => onCleanVaultBulk('weaker_sell')}
                                className="shrink-0 min-h-[28px] px-2 rounded bg-amber-950/70 hover:bg-amber-900/70 border border-amber-500/40 text-amber-200 font-semibold cursor-pointer whitespace-nowrap"
                                title="Kilitli, gelişmiş, takılıdan güçlü ve güçlenebilir eşyaları koruyarak zayıfları satar (taşları kurtarır)"
                              >
                                Zayıfları Sat ({weakerCount})
                              </button>
                            </>
                          )}
                          {unlockedVaultCount > 0 && (
                            <>
                              <button
                                type="button"
                                onClick={() => setConfirmVaultClean('all_unlocked_salvage')}
                                className="shrink-0 min-h-[28px] px-2 rounded bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 font-semibold cursor-pointer whitespace-nowrap"
                                title="Kilitli eşyaları koruyarak kasadaki diğer tüm eşyaları parçalar (taşları kurtarır)"
                              >
                                Kasayı Parçala ({unlockedVaultCount})
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmVaultClean('all_unlocked_sell')}
                                className="shrink-0 min-h-[28px] px-2 rounded bg-rose-950/40 hover:bg-rose-900/60 border border-amber-500/35 text-amber-200 font-semibold cursor-pointer whitespace-nowrap"
                                title="Kilitli eşyaları koruyarak kasadaki diğer tüm eşyaları satar (taşları kurtarır)"
                              >
                                Kasayı Sat ({unlockedVaultCount})
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 p-1 bg-[#11151d] rounded-lg border border-white/10">
                  <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar items-center gap-1 w-full sm:w-auto">
                    {(['all', ...ALL_EQUIP_SLOTS] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setVaultSlotFilter(f)}
                        className={`shrink-0 min-h-[30px] px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                          vaultSlotFilter === f
                            ? 'bg-purple-700/60 text-purple-100'
                            : 'text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {f === 'all' ? 'Tüm Yuvalar' : SLOT_LABELS[f]}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {([
                      ['tier', 'Kademe ↓'],
                      ['power', 'Güç ↓'],
                      ['default', 'Sıra'],
                    ] as const).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setItemSort(mode)}
                        className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer ${
                          itemSort === mode
                            ? 'bg-cyan-900/70 border-cyan-400/60 text-cyan-200'
                            : 'bg-[#171c27] border-white/10 text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                {potentialUpgrades.length > 0 && onInfuseAndEquipItem && (() => {
                  const affordableCount = potentialUpgrades.filter((it) => {
                    const eq = player.equipment[it.slot];
                    if (!eq) return false;
                    const ic = getInfusionCost(eq, it);
                    return (
                      player.gold >= ic.gold &&
                      player.materials.enchantPowder >= ic.enchantPowder &&
                      player.materials.ancientFragment >= ic.ancientFragment
                    );
                  }).length;
                  return (
                    <div className="rounded-lg border border-cyan-500/40 bg-cyan-950/25 p-2.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[11px] font-bold text-cyan-200 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                          Kasada Güçlenebilir {potentialUpgrades.length} Eşya Bulundu!
                        </div>
                        {onInfuseBestFromVault && (
                          <button
                            type="button"
                            disabled={affordableCount === 0}
                            onClick={onInfuseBestFromVault}
                            className="min-h-[30px] px-2.5 rounded-md bg-cyan-500 hover:bg-cyan-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                            title="Her yuva için en yüksek potansiyelli eşyaya mevcut emekleri aktarıp tek tuşla kuşanır"
                          >
                            ⚡ Tümünü Aktar &amp; Kuşan ({affordableCount})
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {potentialUpgrades.map((it) => {
                          const eq = player.equipment[it.slot];
                          const potPct = eq ? compareItemPotentialPct(it, eq) : 0;
                          const infCost = eq ? getInfusionCost(eq, it) : null;
                          const canAfford = !infCost || (
                            player.gold >= infCost.gold &&
                            player.materials.enchantPowder >= infCost.enchantPowder &&
                            player.materials.ancientFragment >= infCost.ancientFragment
                          );
                          return (
                            <button
                              key={it.id}
                              type="button"
                              disabled={!canAfford}
                              onClick={() => onInfuseAndEquipItem(it.id)}
                              className="px-2.5 py-1 rounded-md bg-cyan-900/70 hover:bg-cyan-800 disabled:opacity-40 border border-cyan-400/50 text-[10px] font-bold text-cyan-100 cursor-pointer flex items-center gap-1"
                              title={
                                infCost
                                  ? `Aktarım: ${infCost.gold.toLocaleString('tr-TR')}A · ${infCost.enchantPowder}T · ${infCost.ancientFragment}P`
                                  : 'Doğrudan kuşan'
                              }
                            >
                              {(it.itemTier ?? 0) > 0 && (
                                <span style={{ color: getItemTierColor(it.itemTier) }}>◆{getItemTierLabel(it.itemTier)}</span>
                              )}
                              <span>{SLOT_LABELS[it.slot]}</span>
                              {potPct > 0 && (
                                <span className="text-emerald-300 font-mono-tabular">+%{potPct}</span>
                              )}
                              <span>→ Aktar</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {vaultItems.length === 0 ? (
              <div className="bg-[#11151d] border border-purple-500/20 rounded-lg p-6 text-center text-xs text-stone-400">
                Kasanda henüz eşya yok. Çantadaki bir eşyada <strong>Kasaya At</strong> diyerek veya <strong>Oto Kasa</strong> açarak güçlü eşyaları buraya yönlendirebilirsin.
              </div>
            ) : filteredVault.length === 0 ? (
              <div className="bg-[#11151d] border border-white/10 rounded-lg p-5 text-center text-xs text-stone-400">
                Arama veya slot filtresine uyan eşya bulunamadı.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 xl:max-h-[520px] xl:overflow-y-auto xl:pr-1">
                {filteredVault.map((item) => {
                  const rMeta = RARITY_META[item.rarity];
                  const evoLabel = getEvolutionTierLabel(item.evolutionTier);
                  const powerPct = compareItemPowerPct(item, player.equipment[item.slot]);
                  const potentialPct = compareItemPotentialPct(item, player.equipment[item.slot]);
                  const cmp = compareItems(item, player.equipment[item.slot]);
                  return (
                    <div
                      key={item.id}
                      className={`rounded-lg border ${rMeta.border} bg-[#11151d] p-3 space-y-2`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <ItemIcon item={item} heroClass={player.heroClass} size="sm" />
                          <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold flex items-center gap-1.5 flex-wrap" style={{ color: rMeta.color }}>
                            {item.locked && <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                            <span>
                              {evoLabel ? `${evoLabel} ` : ''}
                              {item.name} {item.upgradeLevel > 0 ? `+${item.upgradeLevel}` : ''}
                            </span>
                            {powerPct > 0 ? (
                              <span className="text-[10px] font-mono-tabular text-emerald-400 flex items-center shrink-0">
                                <ArrowUp className="w-3 h-3" />+%{powerPct}
                              </span>
                            ) : powerPct < 0 ? (
                              <span className="text-[10px] font-mono-tabular text-rose-400 flex items-center shrink-0">
                                <ArrowDown className="w-3 h-3" />-%{Math.abs(powerPct)}
                              </span>
                            ) : cmp.netScoreDiff !== 0 ? (
                              <span className="text-[10px] font-mono-tabular text-stone-400 shrink-0">
                                {cmp.netScoreDiff > 0 ? `+${cmp.netScoreDiff}` : cmp.netScoreDiff}
                              </span>
                            ) : null}
                            {potentialPct > 0 && powerPct <= 0 && (
                              <span
                                className="px-1.5 py-px rounded bg-cyan-950/90 border border-cyan-400/50 text-[9px] font-mono-tabular font-bold text-cyan-200 shrink-0"
                                title="Takılı eşyanın +, Evrim, Ustalık, Aspect ve taşları bu eşyaya aktarıldığında ulaşacağı güç farkı"
                              >
                                ★ Potansiyel +%{potentialPct}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-stone-400 font-mono-tabular flex flex-wrap items-center gap-x-1.5">
                            {(item.itemTier ?? 0) > 0 && (
                              <span className="font-bold" style={{ color: getItemTierColor(item.itemTier) }}>
                                ◆ {getItemTierLabel(item.itemTier)}
                              </span>
                            )}
                            <span>
                              {SLOT_LABELS[item.slot]} · Sv.{item.itemLevel} · K%{item.qualityPct ?? 100} ·{' '}
                              {item.sockets.filter(Boolean).length}/{item.maxSockets} Yuva
                            </span>
                            {item.awakenedPerk && (
                              <span className="font-semibold" style={{ color: item.awakenedPerk.color }}>
                                · 🌟 {item.awakenedPerk.label}
                              </span>
                            )}
                            {!item.awakenedPerk && item.awakenGoal && (
                              <span className="text-amber-300/80">
                                · 🌙 {item.awakenKills ?? 0}/{item.awakenGoal}
                              </span>
                            )}
                            {item.setId && (
                              <span className="font-semibold" style={{ color: ITEM_SET_META[item.setId].color }}>
                                · {ITEM_SET_META[item.setId].name}
                              </span>
                            )}
                          </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => onToggleLockItem(item.id)}
                            title={item.locked ? 'Kilidi Aç' : 'Kilitle'}
                            className={`min-h-[32px] px-2 rounded border text-[11px] flex items-center gap-1 cursor-pointer ${
                              item.locked
                                ? 'bg-amber-600/20 border-amber-500/50 text-amber-300'
                                : 'bg-[#171c27] border-white/10 text-stone-400 hover:text-stone-200'
                            }`}
                          >
                            {item.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                          </button>
                          {onInfuseAndEquipItem &&
                            player.equipment[item.slot] &&
                            canInfuseInto(player.equipment[item.slot], item) &&
                            (() => {
                              const eq = player.equipment[item.slot]!;
                              const ic = getInfusionCost(eq, item);
                              const ok =
                                item.itemLevel <= player.level &&
                                player.gold >= ic.gold &&
                                player.materials.enchantPowder >= ic.enchantPowder &&
                                player.materials.ancientFragment >= ic.ancientFragment;
                              return (
                                <button
                                  type="button"
                                  disabled={!ok}
                                  onClick={() => onInfuseAndEquipItem(item.id)}
                                  title={`Taş/Aspect/MW/Evrim/+ aktar (${ic.gold.toLocaleString('tr-TR')}A · ${ic.enchantPowder}T · ${ic.ancientFragment}P)`}
                                  className={`min-h-[32px] px-2.5 rounded disabled:opacity-35 font-bold text-[11px] cursor-pointer ${
                                    potentialPct > 0 || powerPct > 0
                                      ? 'bg-cyan-500 hover:bg-cyan-400 text-stone-950 border border-cyan-300'
                                      : 'bg-cyan-900/80 hover:bg-cyan-800 border border-cyan-400/50 text-cyan-100'
                                  }`}
                                >
                                  {potentialPct > 0 ? `Aktar & Kuşan (+%${potentialPct})` : 'Aktar & Kuşan'}
                                </button>
                              );
                            })()}
                          {(() => {
                            const canInf =
                              Boolean(onInfuseAndEquipItem) &&
                              Boolean(player.equipment[item.slot]) &&
                              canInfuseInto(player.equipment[item.slot], item);
                            return (
                              <button
                                onClick={() => onEquipItem(item)}
                                disabled={item.itemLevel > player.level}
                                title={
                                  canInf
                                    ? 'Dikkat: Eski eşyadaki +15, Evrim, Aspect, Ustalık ve Taşlar AKTARILMAZ! Korumak için Aktar & Kuşan kullan.'
                                    : undefined
                                }
                                className={`min-h-[32px] px-2.5 rounded disabled:opacity-35 font-semibold text-[11px] cursor-pointer ${
                                  canInf
                                    ? 'bg-[#202736] hover:bg-[#2a3345] border border-amber-500/30 text-amber-200'
                                    : 'bg-amber-600 hover:bg-amber-500 text-stone-950'
                                }`}
                              >
                                {canInf ? 'Sadece Giy' : 'Giy'}
                              </button>
                            );
                          })()}
                          {onMoveItemFromVault && (
                            <button
                              onClick={() => onMoveItemFromVault(item.id)}
                              className="min-h-[32px] px-2.5 rounded bg-[#1d2330] hover:bg-[#2a3345] text-stone-200 border border-white/10 text-[11px] font-medium cursor-pointer"
                            >
                              Çantaya
                            </button>
                          )}
                          {onVaultSellItem && (
                            <button
                              onClick={() => onVaultSellItem(item.id)}
                              disabled={item.locked}
                              title={item.locked ? 'Önce kilidi aç' : `Sat (${item.sellPrice.toLocaleString('tr-TR')} Altın)`}
                              className="min-h-[32px] px-2 rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-amber-300 border border-white/10 text-[11px] cursor-pointer"
                            >
                              Sat
                            </button>
                          )}
                          {onVaultSalvageItem && (
                            <button
                              onClick={() => onVaultSalvageItem(item.id)}
                              disabled={item.locked}
                              title={item.locked ? 'Önce kilidi aç' : 'Parçala (taşları kurtarır)'}
                              className="min-h-[32px] px-2 rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-sky-300 border border-white/10 text-[11px] cursor-pointer"
                            >
                              Parçala
                            </button>
                          )}
                        </div>
                      </div>
                      {renderItemStats(item)}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* SubTab 2: Equipped Gear */}
      {subTab === 'equipped' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-display text-sm font-bold text-stone-100">
              Kuşanılan Ekipmanlar
            </h3>
            <span className="text-xs text-stone-400">Sınıfına Özel Ekipmanlar</span>
          </div>

          {/* 2 Loadout Presets (Farm / Boss) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {([
              ['farm', 'Farm Seti (EXP/Altın)', 'border-emerald-500/35 bg-emerald-950/15', 'text-emerald-300'],
              ['boss', 'Boss Seti (Hasar/Savunma)', 'border-rose-500/35 bg-rose-950/15', 'text-rose-300'],
            ] as const).map(([key, label, cls, txt]) => {
              const saved = player.loadouts?.[key];
              const count = saved ? Object.values(saved).filter(Boolean).length : 0;
              return (
                <div
                  key={key}
                  className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 ${cls}`}
                >
                  <div className="min-w-0">
                    <div className={`text-xs font-semibold truncate ${txt}`}>{label}</div>
                    <div className="text-[10px] text-stone-400">
                      {count > 0 ? `${count} parça kayıtlı` : 'Henüz kaydedilmedi'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => onSaveLoadout(key)}
                      className="min-h-[32px] px-2 rounded bg-[#1d2330] hover:bg-[#2a3345] text-[10px] font-semibold text-stone-200 border border-white/10 cursor-pointer"
                    >
                      Kaydet
                    </button>
                    <button
                      onClick={() => onApplyLoadout(key)}
                      disabled={count === 0}
                      className="min-h-[32px] px-2 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-[10px] font-bold text-stone-950 cursor-pointer"
                    >
                      Giy
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tek Bakışta Eksik Özeti */}
          {(() => {
            let missingAspect = 0;
            let missingMw = 0;
            let missingSock = 0;
            let missingPlus = 0;
            for (const sl of ALL_EQUIP_SLOTS) {
              const e = player.equipment[sl];
              if (!e) continue;
              if (!e.imprintedAspect) missingAspect += 1;
              if ((e.masterworkLevel ?? 0) < 12) missingMw += 1;
              if (e.sockets.filter(Boolean).length < e.maxSockets) missingSock += 1;
              if (e.upgradeLevel < 15) missingPlus += 1;
            }
            const totalMissing = missingAspect + missingMw + missingSock + missingPlus;
            if (totalMissing === 0) return null;
            return (
              <div className="rounded-lg border border-amber-500/35 bg-amber-950/20 px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-amber-300">Tek Bakışta Eksikler:</span>
                  {missingPlus > 0 && <span className="px-1.5 py-0.5 rounded bg-rose-950/60 border border-rose-500/40 text-rose-200">{missingPlus} slotta +15 eksik</span>}
                  {missingSock > 0 && <span className="px-1.5 py-0.5 rounded bg-purple-950/60 border border-purple-500/40 text-purple-200">{missingSock} slotta taş boş</span>}
                  {missingAspect > 0 && <span className="px-1.5 py-0.5 rounded bg-sky-950/60 border border-sky-500/40 text-sky-200">{missingAspect} slotta Aspect yok</span>}
                  {missingMw > 0 && <span className="px-1.5 py-0.5 rounded bg-orange-950/60 border border-orange-500/40 text-orange-200">{missingMw} slotta Ustalık &lt;12</span>}
                </div>
                {onCompleteEquippedUpgrades && (missingPlus > 0 || missingMw > 0 || missingSock > 0) && (
                  <button
                    type="button"
                    onClick={onCompleteEquippedUpgrades}
                    className="min-h-[30px] px-3 rounded-md bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                    title="Kaynak yettiği kadar tüm takılı eşyalarda +15, Ustalık 12/12 ve boş taş yuvalarını tek tıkla tamamlar"
                  >
                    Eksikleri Tamamla
                  </button>
                )}
              </div>
            );
          })()}

          <div className="rounded-xl border border-amber-500/30 bg-[#0b0f18] overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
              <div className="sm:col-span-5 relative border-b sm:border-b-0 sm:border-r border-white/10">
                <HeroGearCanvas player={player} height={190} scale={1.08} />
                <div className="absolute bottom-1.5 inset-x-2 flex items-center justify-between text-[10px] pointer-events-none">
                  <span className="px-1.5 py-0.5 rounded bg-black/70 border border-white/10 text-amber-200 font-semibold">
                    Canlı Görünüm
                  </span>
                  <span className="text-stone-400">Tıkla: Saldırı Dene</span>
                </div>
              </div>
              <div className="sm:col-span-7 p-2.5 space-y-2 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-amber-300">Görünüm / Transmog</span>
                  <span className="text-[10px] font-mono-tabular text-stone-400">
                    {(player.transmogCollection ?? []).length} kayıtlı stil
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 max-h-[132px] overflow-y-auto pr-0.5">
                  {(['weapon', 'helmet', 'armor', 'boots'] as EquipSlot[]).map((slot) => {
                    const eq = player.equipment[slot];
                    const options = (player.transmogCollection ?? []).filter((t) => t.slot === slot);
                    if (!eq) return null;
                    return (
                      <div key={slot} className="bg-[#121723] border border-white/10 rounded-lg p-1.5 space-y-1">
                        <div className="text-[10px] text-stone-400 flex items-center justify-between gap-1">
                          <span>{SLOT_LABELS[slot]}</span>
                          {eq.transmogId && <span className="text-fuchsia-300 font-bold">Stil</span>}
                        </div>
                        {onApplyTransmog && options.length > 0 ? (
                          <select
                            value={eq.transmogId ?? ''}
                            onChange={(e) => {
                              const id = e.target.value;
                              if (!id) {
                                onApplyTransmog(slot, null);
                              } else {
                                const found = options.find((o) => o.id === id) ?? null;
                                onApplyTransmog(slot, found);
                              }
                            }}
                            className="w-full rounded bg-[#0b0f18] border border-white/15 px-1.5 py-1 text-[10px] text-stone-200 cursor-pointer"
                          >
                            <option value="">Varsayılan ({eq.name.slice(0, 14)})</option>
                            {options.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="text-[10px] text-stone-500 truncate">
                            {options.length === 0 ? 'Stil yok' : eq.transmogName || 'Varsayılan'}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ALL_EQUIP_SLOTS.map((slot) => {
              const eq = player.equipment[slot];
              if (!eq) {
                return (
                  <div
                    key={slot}
                    className="bg-[#11151d] border border-dashed border-white/10 rounded-lg p-3 flex items-center justify-between gap-2 text-xs text-stone-500"
                  >
                    <div className="flex items-center gap-2">
                      <ItemIcon slot={slot} heroClass={player.heroClass} size="xs" showBadges={false} />
                      <span>{SLOT_LABELS[slot]}</span>
                    </div>
                    <span>Boş Yuva</span>
                  </div>
                );
              }
              const rMeta = RARITY_META[eq.rarity];
              const evoLabel = getEvolutionTierLabel(eq.evolutionTier);
              const eqTier = eq.itemTier ?? 0;
              const missingTags: string[] = [];
              if (eq.upgradeLevel < 15) missingTags.push(`+${eq.upgradeLevel}/15`);
              if (eq.sockets.filter(Boolean).length < eq.maxSockets) missingTags.push(`Taş ${eq.sockets.filter(Boolean).length}/${eq.maxSockets}`);
              if (!eq.imprintedAspect) missingTags.push('Aspect Yok');
              if ((eq.masterworkLevel ?? 0) < 12) missingTags.push(`MW ${eq.masterworkLevel ?? 0}/12`);
              return (
                <div
                  key={slot}
                  className={`rounded-lg border p-3 ${rMeta.border} ${rMeta.bg} space-y-1.5`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ItemIcon item={eq} heroClass={player.heroClass} size="sm" />
                      <span className="text-xs font-semibold truncate" style={{ color: rMeta.color }}>
                        {evoLabel ? `${evoLabel} ` : ''}
                        {eq.name} {eq.upgradeLevel > 0 ? `+${eq.upgradeLevel}` : ''}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono-tabular shrink-0 flex items-center gap-1">
                      {eqTier > 0 && (
                        <span className="font-bold" style={{ color: getItemTierColor(eqTier) }}>
                          ◆{getItemTierLabel(eqTier)}
                        </span>
                      )}
                      <span className="text-stone-400">{SLOT_LABELS[slot]}</span>
                    </span>
                  </div>
                  {missingTags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {missingTags.map((t) => (
                        <span
                          key={t}
                          className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-950/60 border border-rose-500/40 text-rose-200"
                        >
                          ! {t}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-x-2 text-[10px] font-mono-tabular text-stone-400">
                    <span>Kalite %{eq.qualityPct ?? 100}</span>
                    <span>Yuva {eq.sockets.filter(Boolean).length}/{eq.maxSockets}</span>
                    {eq.setId && (
                      <span className="font-semibold" style={{ color: ITEM_SET_META[eq.setId].color }}>
                        {ITEM_SET_META[eq.setId].name}
                      </span>
                    )}
                  </div>
                  {renderItemStats(eq)}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SubTab 3: Chests & Materials */}
      {subTab === 'chests' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="text-sm font-semibold text-amber-300 flex items-center gap-1.5">
                <PackageOpen className="w-4 h-4" />
                Boss Sandıkları ({player.chests.length})
              </h4>
              {player.chests.length > 1 && (
                <button
                  onClick={onOpenAllChests}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs cursor-pointer transition-colors"
                >
                  Tüm Sandıkları Aç ({player.chests.length})
                </button>
              )}
            </div>
            {player.chests.length === 0 ? (
              <div className="bg-[#11151d] border border-white/10 rounded-lg p-4 text-xs text-stone-400">
                Henüz açılmamış Boss Sandığın yok. Her 10 katta Bossları yenerek sandık kazanabilirsin.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {player.chests.map((chest) => (
                  <div
                    key={chest.id}
                    className="bg-[#181d28] border border-amber-500/40 rounded-lg p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-amber-300 truncate">{chest.name}</div>
                      <div className="text-[11px] text-stone-400">
                        Nadir ekipman, taş ve malzeme içerir
                      </div>
                    </div>
                    <button
                      onClick={() => onOpenChest(chest)}
                      className="min-h-[40px] px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs transition-colors cursor-pointer shrink-0"
                    >
                      Sandığı Aç
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-white/10">
            <div className="text-xs font-semibold text-stone-300 mb-2">Üretim Malzemeleri</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(Object.keys(MATERIAL_META) as MaterialId[]).map((matId) => (
                <div
                  key={matId}
                  title={MATERIAL_META[matId].desc}
                  className="bg-[#11151d] border border-white/10 rounded-lg px-3 py-2.5 text-xs"
                >
                  <div className="truncate text-[11px]" style={{ color: MATERIAL_META[matId].color }}>
                    {MATERIAL_META[matId].label}
                  </div>
                  <div className="font-mono-tabular font-semibold text-stone-100 mt-0.5 text-sm">
                    {player.materials[matId]}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SubTab 4: Tılsımlar (6 Talismans, +1 to +99) */}
      {subTab === 'talismans' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-stone-100 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                Kadim Tılsımlar ({ownedTalismans}/6)
              </h3>
              <div className="text-xs text-stone-400">
                Altınla satın al ve +99'a kadar yükselt. Prestijlerde korunur!
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {onUpgradeAllTalismans && (
                <button
                  type="button"
                  onClick={onUpgradeAllTalismans}
                  className="min-h-[34px] px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-500 text-stone-950 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                  title="Altının yettiği kadar tüm tılsımları sırayla yükseltir"
                >
                  Tümünü Yükselt (MAKS)
                </button>
              )}
              {onPrestigeAllTalismans && (
                <button
                  type="button"
                  onClick={onPrestigeAllTalismans}
                  className="min-h-[34px] px-2.5 py-1 rounded-md bg-purple-600/80 hover:bg-purple-500 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap border border-purple-300/40"
                  title="+99 olan ve altının yettiği tüm tılsımları tek tıkla prestijler"
                >
                  Tümünü Prestijle
                </button>
              )}
              <span className="text-xs font-mono-tabular text-amber-300">
                {player.gold.toLocaleString('tr-TR')} Altın
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {TALISMAN_ORDER.map((tId) => {
              const def = TALISMAN_DEFS[tId];
              const lv = player.talismans?.[tId] ?? 0;
              const pCnt = player.talismanPrestige?.[tId] ?? 0;
              const isOwned = lv > 0 || pCnt > 0;
              const isMax = lv >= TALISMAN_MAX_LEVEL;
              const cost1 = getBulkRelicUpgradeCost(def, lv, 1, TALISMAN_MAX_LEVEL, pCnt);
              const cost5 = getBulkRelicUpgradeCost(def, lv, 5, TALISMAN_MAX_LEVEL, pCnt);
              const maxAff = getMaxAffordableRelicSteps(def, lv, player.gold, TALISMAN_MAX_LEVEL, pCnt);
              const prestigeCost = getRelicPrestigeCost(def, pCnt);
              const pct = Math.min(100, (lv / TALISMAN_MAX_LEVEL) * 100);

              return (
                <div
                  key={tId}
                  className={`rounded-lg border p-3 flex flex-col justify-between gap-2.5 ${
                    isOwned ? `${def.accentBg} border-white/15` : 'bg-[#11151d] border-white/10'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold flex items-center gap-1" style={{ color: def.color }}>
                        <span>{def.name}</span>
                        {pCnt > 0 && (
                          <span className="px-1 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[9px] font-mono-tabular">
                            ★{pCnt}
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] font-mono-tabular font-semibold text-stone-200">
                        {isOwned ? `+${lv} / +${TALISMAN_MAX_LEVEL}` : 'Kilitli'}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-400 leading-snug">{def.desc}</p>

                    <div className="space-y-0.5 text-[11px] font-mono-tabular">
                      {def.bonuses.map((b) => {
                        const meta = STAT_LABELS[b.stat];
                        const cur = getRelicBonusValue(b, lv, pCnt);
                        const nxt = getRelicBonusValue(b, Math.min(TALISMAN_MAX_LEVEL, lv + 1), pCnt);
                        return (
                          <div key={b.stat} className="flex items-center justify-between">
                            <span className="text-stone-300">{meta.label}:</span>
                            <span>
                              <span className={isOwned ? 'text-emerald-400 font-semibold' : 'text-stone-500'}>
                                +{cur}
                                {meta.suffix}
                              </span>
                              {!isMax && (
                                <span className="text-stone-400">
                                  {' '}→ +{nxt}
                                  {meta.suffix}
                                </span>
                              )}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="w-full h-1.5 bg-stone-800/90 rounded-full overflow-hidden">
                      <div
                        className="h-full transition-[width] duration-200"
                        style={{ width: `${pct}%`, backgroundColor: def.color }}
                      />
                    </div>
                  </div>

                  {!isOwned ? (
                    <button
                      onClick={() => onUpgradeTalisman(tId, 1)}
                      disabled={player.gold < cost1.cost}
                      className="min-h-[40px] w-full rounded-md bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5" />
                      Satın Al ({cost1.cost.toLocaleString('tr-TR')} Altın)
                    </button>
                  ) : isMax ? (
                    <button
                      onClick={() => onPrestigeTalisman?.(tId)}
                      disabled={!onPrestigeTalisman || player.gold < prestigeCost}
                      className="min-h-[40px] w-full rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Prestij ★{pCnt} → ★{pCnt + 1} (×1.45) · {prestigeCost.toLocaleString('tr-TR')}A
                    </button>
                  ) : (
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={() => onUpgradeTalisman(tId, 1)}
                        disabled={player.gold < cost1.cost}
                        className="min-h-[40px] px-1.5 rounded-md bg-amber-600/25 hover:bg-amber-600/40 disabled:opacity-35 border border-amber-500/40 text-amber-200 text-[10px] font-mono-tabular font-semibold cursor-pointer"
                      >
                        +1 ({cost1.cost.toLocaleString('tr-TR')})
                      </button>
                      <button
                        onClick={() => onUpgradeTalisman(tId, cost5.actualSteps)}
                        disabled={cost5.actualSteps <= 1 || player.gold < cost5.cost}
                        className="min-h-[40px] px-1.5 rounded-md bg-[#1d2330] hover:bg-[#283142] disabled:opacity-35 border border-white/10 text-stone-200 text-[10px] font-mono-tabular font-semibold cursor-pointer"
                      >
                        +{cost5.actualSteps} ({cost5.cost.toLocaleString('tr-TR')})
                      </button>
                      <button
                        onClick={() => onUpgradeTalisman(tId, maxAff.actualSteps)}
                        disabled={maxAff.actualSteps < 1}
                        title="Altının yettiği son seviyeye kadar yükselt"
                        className="min-h-[40px] px-1.5 rounded-md bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-stone-950 text-[10px] font-bold cursor-pointer"
                      >
                        MAKS{maxAff.actualSteps > 0 ? ` (+${maxAff.actualSteps})` : ''}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SubTab 5: Şebnemler (6 Elixirs, +1 to +99) */}
      {subTab === 'sebnemler' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-stone-100 flex items-center gap-1.5">
                <FlaskConical className="w-4 h-4 text-emerald-400" />
                Kadim Şebnemler ({ownedSebnemler}/6)
              </h3>
              <div className="text-xs text-stone-400">
                Pahalı ama çok etkili kalıcı savaş iksirleri (+99). Prestijlerde korunur!
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {onUpgradeAllSebnemler && (
                <button
                  type="button"
                  onClick={onUpgradeAllSebnemler}
                  className="min-h-[34px] px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-stone-950 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                  title="Altının yettiği kadar tüm şebnemleri sırayla yükseltir"
                >
                  Tümünü Yükselt (MAKS)
                </button>
              )}
              {onPrestigeAllSebnemler && (
                <button
                  type="button"
                  onClick={onPrestigeAllSebnemler}
                  className="min-h-[34px] px-2.5 py-1 rounded-md bg-purple-600/80 hover:bg-purple-500 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap border border-purple-300/40"
                  title="+99 olan ve altının yettiği tüm şebnemleri tek tıkla prestijler"
                >
                  Tümünü Prestijle
                </button>
              )}
              <span className="text-xs font-mono-tabular text-amber-300">
                {player.gold.toLocaleString('tr-TR')} Altın
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SEBNEM_ORDER.map((sId) => {
              const def = SEBNEM_DEFS[sId];
              const lv = player.sebnemler?.[sId] ?? 0;
              const pCnt = player.sebnemPrestige?.[sId] ?? 0;
              const isOwned = lv > 0 || pCnt > 0;
              const isMax = lv >= SEBNEM_MAX_LEVEL;
              const cost1 = getBulkRelicUpgradeCost(def, lv, 1, SEBNEM_MAX_LEVEL, pCnt);
              const cost5 = getBulkRelicUpgradeCost(def, lv, 5, SEBNEM_MAX_LEVEL, pCnt);
              const maxAff = getMaxAffordableRelicSteps(def, lv, player.gold, SEBNEM_MAX_LEVEL, pCnt);
              const prestigeCost = getRelicPrestigeCost(def, pCnt);
              const pct = Math.min(100, (lv / SEBNEM_MAX_LEVEL) * 100);

              return (
                <div
                  key={sId}
                  className={`rounded-lg border p-3 flex flex-col justify-between gap-2.5 ${
                    isOwned ? `${def.accentBg} border-white/15` : 'bg-[#11151d] border-white/10'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold flex items-center gap-1" style={{ color: def.color }}>
                        <span>{def.name}</span>
                        {pCnt > 0 && (
                          <span className="px-1 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[9px] font-mono-tabular">
                            ★{pCnt}
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] font-mono-tabular font-semibold text-stone-200">
                        {isOwned ? `+${lv} / +${SEBNEM_MAX_LEVEL}` : 'Kilitli'}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-400 leading-snug">{def.desc}</p>

                    <div className="space-y-0.5 text-[11px] font-mono-tabular">
                      {def.bonuses.map((b) => {
                        const meta = STAT_LABELS[b.stat];
                        const cur = getRelicBonusValue(b, lv, pCnt);
                        const nxt = getRelicBonusValue(b, Math.min(SEBNEM_MAX_LEVEL, lv + 1), pCnt);
                        return (
                          <div key={b.stat} className="flex items-center justify-between">
                            <span className="text-stone-300">{meta.label}:</span>
                            <span>
                              <span className={isOwned ? 'text-emerald-400 font-semibold' : 'text-stone-500'}>
                                +{cur}
                                {meta.suffix}
                              </span>
                              {!isMax && (
                                <span className="text-stone-400">
                                  {' '}→ +{nxt}
                                  {meta.suffix}
                                </span>
                              )}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="w-full h-1.5 bg-stone-800/90 rounded-full overflow-hidden">
                      <div
                        className="h-full transition-[width] duration-200"
                        style={{ width: `${pct}%`, backgroundColor: def.color }}
                      />
                    </div>
                  </div>

                  {!isOwned ? (
                    <button
                      onClick={() => onUpgradeSebnem(sId, 1)}
                      disabled={player.gold < cost1.cost}
                      className="min-h-[40px] w-full rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      Satın Al ({cost1.cost.toLocaleString('tr-TR')} Altın)
                    </button>
                  ) : isMax ? (
                    <button
                      onClick={() => onPrestigeSebnem?.(sId)}
                      disabled={!onPrestigeSebnem || player.gold < prestigeCost}
                      className="min-h-[40px] w-full rounded-md bg-emerald-500 hover:bg-emerald-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Prestij ★{pCnt} → ★{pCnt + 1} (×1.45) · {prestigeCost.toLocaleString('tr-TR')}A
                    </button>
                  ) : (
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={() => onUpgradeSebnem(sId, 1)}
                        disabled={player.gold < cost1.cost}
                        className="min-h-[40px] px-1.5 rounded-md bg-emerald-600/25 hover:bg-emerald-600/40 disabled:opacity-35 border border-emerald-500/40 text-emerald-200 text-[10px] font-mono-tabular font-semibold cursor-pointer"
                      >
                        +1 ({cost1.cost.toLocaleString('tr-TR')})
                      </button>
                      <button
                        onClick={() => onUpgradeSebnem(sId, cost5.actualSteps)}
                        disabled={cost5.actualSteps <= 1 || player.gold < cost5.cost}
                        className="min-h-[40px] px-1.5 rounded-md bg-[#1d2330] hover:bg-[#283142] disabled:opacity-35 border border-white/10 text-stone-200 text-[10px] font-mono-tabular font-semibold cursor-pointer"
                      >
                        +{cost5.actualSteps} ({cost5.cost.toLocaleString('tr-TR')})
                      </button>
                      <button
                        onClick={() => onUpgradeSebnem(sId, maxAff.actualSteps)}
                        disabled={maxAff.actualSteps < 1}
                        title="Altının yettiği son seviyeye kadar yükselt"
                        className="min-h-[40px] px-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 text-stone-950 text-[10px] font-bold cursor-pointer"
                      >
                        MAKS{maxAff.actualSteps > 0 ? ` (+${maxAff.actualSteps})` : ''}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}, arePanelDataPropsEqual);

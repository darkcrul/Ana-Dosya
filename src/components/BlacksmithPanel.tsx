import React, { useEffect, useState } from 'react';
import { arePanelDataPropsEqual } from '../utils/panelMemo';
import { InfoTogglePanel } from './InfoTogglePanel';
import { InfoTopicId } from '../data/gameEncyclopedia';
import { ArrowRightLeft, ArrowUpCircle, Flame, Hammer, Lock, Sparkles, Star, Unlock } from 'lucide-react';
import {
  ALL_EQUIP_SLOTS,
  getDifficultyCostMult,
  getDrillSocketCost,
  getPolishCost,
  getSetSealCost,
  getTransferCost,
  ITEM_SET_META,
  MAX_SOCKETS_LIMIT,
} from '../data/deepSystems';
import {
  getMaxAffixesForRarity,
  MATERIAL_META,
  RARITY_META,
  SLOT_LABELS,
  STAT_LABELS,
} from '../data/itemsAndStones';
import { AspectId, ComputedStats, EquipSlot, Item, MaterialId, PlayerProgress, Rarity } from '../types/game';
import {
  CLASSIC_EVOLUTION_CAP,
  getEffectiveAffixValue,
  getEffectiveItemStats,
  getEvolutionRankInfo,
  getEvolutionTierLabel,
  getItemEvolutionCost,
  getItemHoneConfig,
  getItemUpgradeCost,
  ITEM_TRANSCEND_MILESTONES,
  MAX_ITEM_EVOLUTION,
  MAX_ITEM_TRANSCEND_UPGRADE,
  MAX_ITEM_UPGRADE,
} from '../utils/statsEngine';
import { BlacksmithExtras } from './BlacksmithExtras';
import { BlacksmithCrossover } from './BlacksmithCrossover';

interface BlacksmithPanelProps {
  player: PlayerProgress;
  stats?: ComputedStats;
  onUpgradeItem: (itemId: string, max?: boolean) => void;
  onHoneItem?: (itemId: string, untilSuccess?: boolean) => void;
  onEvolveItem: (itemId: string) => void;
  onEnchantAddOrReroll: (itemId: string, mode: 'add' | 'reroll') => void;
  onToggleAffixLock: (itemId: string, affixId: string) => void;
  onCraftItem: (slot: EquipSlot, rarity: Exclude<Rarity, 'common'>) => void;
  onPolishItem: (itemId: string, max?: boolean) => void;
  onDrillSocket: (itemId: string) => void;
  onRerollSetSeal: (itemId: string) => void;
  onTransferItem: (sourceId: string, targetId: string) => void;
  onAbsorbItem: (itemId: string) => void;
  onAbsorbAllItems: () => void;
  onTransmuteMaterial: (recipeId: string, times: number) => void;
  onBuyMarketOffer: (offerId: string) => void;
  onRefreshMarket: () => void;
  onMasterworkItem: (itemId: string, max?: boolean) => void;
  onResetMasterwork: (itemId: string) => void;
  onGuaranteedMwCrit?: (itemId: string, affixId: string) => void;
  onImprintAspect: (itemId: string, aspectId: AspectId) => void;
  navRequest?: { nonce: number; subTab?: string };
}

export const CRAFT_RECIPES: Record<
  Exclude<Rarity, 'common'>,
  { gold: number; materials: Partial<Record<MaterialId, number>> }
> = {
  rare: { gold: 180, materials: { ironOre: 5, shadowLeather: 3 } },
  epic: { gold: 650, materials: { ironOre: 10, arcaneDust: 7, shadowLeather: 5 } },
  legendary: {
    gold: 2200,
    materials: { ironOre: 18, arcaneDust: 14, enchantPowder: 8, ancientFragment: 3 },
  },
  mythic: {
    gold: 6500,
    materials: { ironOre: 30, arcaneDust: 24, enchantPowder: 15, ancientFragment: 8 },
  },
};

export const BlacksmithPanel: React.FC<BlacksmithPanelProps> = React.memo(({
  player,
  stats,
  onUpgradeItem,
  onHoneItem,
  onEvolveItem,
  onEnchantAddOrReroll,
  onToggleAffixLock,
  onCraftItem,
  onPolishItem,
  onDrillSocket,
  onRerollSetSeal,
  onTransferItem,
  onAbsorbItem,
  onAbsorbAllItems,
  onTransmuteMaterial,
  onBuyMarketOffer,
  onRefreshMarket,
  onMasterworkItem,
  onResetMasterwork,
  onGuaranteedMwCrit,
  onImprintAspect,
  navRequest,
}) => {
  const allItems: Array<{ item: Item; equipped: boolean }> = [
    ...ALL_EQUIP_SLOTS
      .map((s) => player.equipment[s])
      .filter((x): x is Item => x !== null)
      .map((item) => ({ item, equipped: true })),
    ...player.inventory.map((item) => ({ item, equipped: false })),
  ];

  const [subTab, setSubTab] = useState<
    'enchant' | 'craft' | 'transfer' | 'mirror' | 'alchemy' | 'market' | 'masterwork' | 'imprint'
  >('enchant');

  useEffect(() => {
    const s = navRequest?.subTab;
    if (
      s === 'enchant' ||
      s === 'craft' ||
      s === 'transfer' ||
      s === 'mirror' ||
      s === 'alchemy' ||
      s === 'market' ||
      s === 'masterwork' ||
      s === 'imprint'
    ) {
      setSubTab(s);
    }
  }, [navRequest?.nonce, navRequest?.subTab]);
  const [selectedId, setSelectedId] = useState<string | null>(allItems[0]?.item.id ?? null);
  const [craftSlot, setCraftSlot] = useState<EquipSlot>('weapon');
  const [craftRarity, setCraftRarity] = useState<Exclude<Rarity, 'common'>>('rare');
  const [transferSourceId, setTransferSourceId] = useState<string>('');
  const [transferTargetId, setTransferTargetId] = useState<string>('');

  const selectedEntry = allItems.find((e) => e.item.id === selectedId) || allItems[0] || null;
  const selItem = selectedEntry?.item ?? null;
  const diffMult = getDifficultyCostMult(player.difficulty, player.customDifficulty?.upgradeCostMult);
  const polishCost = selItem ? getPolishCost(selItem, diffMult) : { gold: 0, ironOre: 0 };
  const drillCost = selItem ? getDrillSocketCost(selItem, diffMult) : { gold: 0, ancientFragment: 0, arcaneDust: 0 };
  const setSealCost = selItem ? getSetSealCost(selItem, diffMult) : { gold: 0, enchantPowder: 0, ancientFragment: 0 };

  const evoTier = selItem?.evolutionTier ?? 0;
  const evoRank = getEvolutionRankInfo(evoTier);
  const maxAffixes = selItem ? getMaxAffixesForRarity(selItem.rarity) : 6;
  const upgCost = selItem ? getItemUpgradeCost(selItem, player.difficulty, player.customDifficulty) : { gold: 0, powder: 0 };
  const evoCost = selItem
    ? getItemEvolutionCost(selItem, player.difficulty, player.customDifficulty)
    : { gold: 0, powder: 0, ironOre: 0, ancientFragment: 0, arcaneDust: 0, astralEssence: 0 };
  const honeCfg = selItem
    ? getItemHoneConfig(selItem, player.difficulty, player.customDifficulty)
    : null;
  const honePity = Math.min(100, Math.round(selItem?.honePity ?? 0));
  const honeGuaranteed = honePity >= 100;
  const effectiveHoneChance = honeCfg ? (honeGuaranteed ? 1 : honeCfg.chance) : 0;
  const canAffordHone = Boolean(
    selItem &&
      honeCfg &&
      player.gold >= honeCfg.gold &&
      player.materials.enchantPowder >= honeCfg.powder &&
      player.materials.arcaneDust >= honeCfg.arcaneDust &&
      player.materials.ancientFragment >= honeCfg.ancientFragment &&
      (player.astralEssence ?? 0) >= honeCfg.astralEssence
  );
  const enchantGoldCost = selItem ? 110 + selItem.itemLevel * 8 : 0;
  const enchantPowderCost = 2;
  const lockedAffixCount = selItem ? selItem.affixes.filter((a) => a.locked).length : 0;
  const allAffixesLocked = selItem ? selItem.affixes.length > 0 && lockedAffixCount >= selItem.affixes.length : false;
  const rerollGoldCost = Math.round(enchantGoldCost * (1 + lockedAffixCount * 0.85));
  const rerollPowderCost = enchantPowderCost + lockedAffixCount * 2;

  const isAtMaxUpg = selItem ? selItem.upgradeLevel >= MAX_ITEM_UPGRADE : false;
  const isAtTranscendCap = selItem ? selItem.upgradeLevel >= MAX_ITEM_TRANSCEND_UPGRADE : false;
  const isTranscendUnlocked = Boolean(selItem && selItem.upgradeLevel >= MAX_ITEM_UPGRADE && evoTier >= CLASSIC_EVOLUTION_CAP);
  const preservesLevelOnEvolve = evoTier >= CLASSIC_EVOLUTION_CAP;
  const canEvolve =
    Boolean(selItem) &&
    isAtMaxUpg &&
    evoTier < MAX_ITEM_EVOLUTION &&
    player.gold >= evoCost.gold &&
    player.materials.enchantPowder >= evoCost.powder &&
    player.materials.ironOre >= evoCost.ironOre &&
    player.materials.ancientFragment >= evoCost.ancientFragment &&
    player.materials.arcaneDust >= evoCost.arcaneDust &&
    (player.astralEssence ?? 0) >= evoCost.astralEssence;

  const curEff = selItem ? getEffectiveItemStats(selItem) : null;
  const nextPreviewItem =
    selItem && !isAtMaxUpg
      ? { ...selItem, upgradeLevel: selItem.upgradeLevel + 1 }
      : selItem && isTranscendUnlocked && !isAtTranscendCap
      ? { ...selItem, upgradeLevel: selItem.upgradeLevel + 1 }
      : selItem && isAtMaxUpg && evoTier < MAX_ITEM_EVOLUTION
      ? { ...selItem, upgradeLevel: preservesLevelOnEvolve ? selItem.upgradeLevel : 0, evolutionTier: evoTier + 1 }
      : null;
  const nextEff = nextPreviewItem ? getEffectiveItemStats(nextPreviewItem) : null;

  const recipe = CRAFT_RECIPES[craftRarity];
  const canAffordCraft =
    player.gold >= recipe.gold &&
    Object.entries(recipe.materials).every(
      ([mat, qty]) => player.materials[mat as MaterialId] >= (qty || 0)
    );

  return (
    <div className="space-y-2.5 sm:space-y-4">
      {/* Sub-Tabs — single swipeable row on mobile */}
      <div className="flex overflow-x-auto no-scrollbar sm:grid sm:grid-cols-4 gap-1 p-1 bg-[#0c1019] rounded-lg border border-amber-500/20">
        {([
          ['enchant', 'Geliştir', 'df-btn-gold'],
          ['craft', 'Üretim', 'df-btn-gold'],
          ['transfer', 'Aktarım', 'bg-sky-600 text-stone-950 border border-sky-300/40'],
          ['mirror', 'Ayna', 'bg-violet-600 text-white border border-violet-300/40'],
          ['alchemy', 'Simya', 'df-btn-gold'],
          ['market', 'Borsa', 'bg-emerald-600 text-stone-950 border border-emerald-300/40'],
          ['masterwork', 'Ustalık', 'bg-orange-600 text-stone-950 border border-orange-300/40'],
          ['imprint', 'Kodeks', 'df-btn-gold'],
        ] as const).map(([key, label, activeCls]) => (
          <button
            key={key}
            onClick={() => setSubTab(key)}
            className={`shrink-0 min-w-fit min-h-[34px] px-2.5 sm:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer text-center whitespace-nowrap ${
              subTab === key ? activeCls : 'text-stone-300 hover:bg-[#161e2e] hover:text-amber-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <InfoTogglePanel
        topicId={
          (
            {
              enchant: 'bs_enchant',
              craft: 'bs_craft',
              transfer: 'bs_transfer',
              mirror: 'bs_mirror',
              alchemy: 'bs_alchemy',
              market: 'bs_market',
              masterwork: 'bs_masterwork',
              imprint: 'bs_imprint',
            } as Record<string, InfoTopicId>
          )[subTab]
        }
      />

      {/* Section 1: Efsun Basma, Yükseltme & Kademe Evrimi */}
      {subTab === 'enchant' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-stone-100">
                Demirci Ocağı
              </h3>
              <div className="text-xs text-stone-400">
                +15 → ★5 sonrası <span className="text-amber-300 font-medium">Aşkın Dövme (+30)</span> ve <span className="text-cyan-300 font-medium">Kozmik Evrim (★12)</span> açılır!
              </div>
            </div>
            <div className="text-xs font-mono-tabular text-amber-300 text-right shrink-0">
              <div>{player.gold.toLocaleString('tr-TR')} Altın</div>
              <div className="text-stone-300">
                {player.materials.enchantPowder} Toz · {player.materials.arcaneDust} Öz · {player.materials.ancientFragment} Kadim · {(player.astralEssence ?? 0).toLocaleString('tr-TR')} Kader
              </div>
            </div>
          </div>

          {allItems.length === 0 ? (
            <div className="bg-[#11151d] border border-white/10 rounded-lg p-5 text-xs text-stone-400 text-center">
              İşlenecek ekipman bulunmuyor.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {/* Item Picker */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 xl:max-h-[220px] xl:overflow-y-auto xl:pr-1">
                {allItems.map(({ item, equipped }) => {
                  const rMeta = RARITY_META[item.rarity];
                  const active = selItem?.id === item.id;
                  const evoLabel = getEvolutionTierLabel(item.evolutionTier);
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`w-full min-w-0 min-h-[50px] text-left rounded-lg border p-2.5 text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-amber-500 bg-[#1a202e]'
                          : 'border-white/10 bg-[#11151d] hover:bg-[#171c27]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold truncate" style={{ color: rMeta.color }}>
                          {evoLabel ? `${evoLabel} ` : ''}
                          {item.name} {item.upgradeLevel > 0 ? `+${item.upgradeLevel}` : ''}
                        </span>
                        {equipped && (
                          <span className="text-[10px] text-emerald-400 shrink-0">Kuşanılı</span>
                        )}
                      </div>
                      <div className="text-[11px] text-stone-400 font-mono-tabular truncate">
                        {SLOT_LABELS[item.slot]} · Sv.{item.itemLevel} · {item.affixes.length} Özellik
                        {item.upgradeLevel >= MAX_ITEM_UPGRADE && (item.evolutionTier ?? 0) < CLASSIC_EVOLUTION_CAP
                          ? ' · Evrime Hazır!'
                          : item.upgradeLevel >= MAX_ITEM_UPGRADE &&
                            (item.evolutionTier ?? 0) >= CLASSIC_EVOLUTION_CAP &&
                            (item.upgradeLevel < MAX_ITEM_TRANSCEND_UPGRADE || (item.evolutionTier ?? 0) < MAX_ITEM_EVOLUTION)
                          ? ' · Aşkın!'
                          : ''}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Item Actions */}
              {selItem && curEff && (
                <div className="bg-[#11151d] border border-amber-500/35 rounded-lg p-3.5 sm:p-4 space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                    <div>
                      <div
                        className="text-sm font-bold flex items-center gap-1.5 flex-wrap"
                        style={{ color: RARITY_META[selItem.rarity].color }}
                      >
                        {evoTier > 0 && (
                          <span className="text-xs font-mono-tabular text-amber-300 flex items-center gap-0.5">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            K{evoTier + 1}
                          </span>
                        )}
                        <span>
                          {selItem.name} {selItem.upgradeLevel > 0 ? `+${selItem.upgradeLevel}` : ''}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-400 font-mono-tabular mt-0.5 flex flex-wrap items-center gap-x-2">
                        <span>
                          Yükseltme: +{selItem.upgradeLevel} / +{isTranscendUnlocked || selItem.upgradeLevel > MAX_ITEM_UPGRADE ? MAX_ITEM_TRANSCEND_UPGRADE : MAX_ITEM_UPGRADE}
                        </span>
                        <span>·</span>
                        <span style={{ color: evoRank.color }}>
                          {evoRank.label} Kademe {evoTier + 1}/{MAX_ITEM_EVOLUTION + 1} (★{evoTier})
                        </span>
                        <span>·</span>
                        <span>Efsun: {selItem.affixes.length}/{maxAffixes}</span>
                      </div>
                    </div>
                  </div>

                  {/* Base Stats with Live Upgrade/Evolution Preview */}
                  <div className="bg-[#0d1118] border border-white/5 rounded-lg p-2.5 space-y-1 text-xs font-mono-tabular">
                    <div className="text-[10px] text-stone-400 mb-1">
                      {isTranscendUnlocked && !isAtTranscendCap
                        ? `Aşkın Dövme Önizlemesi (+${selItem.upgradeLevel} → +${selItem.upgradeLevel + 1} · ${honeCfg?.tierLabel ?? 'Kadim'})`
                        : isAtMaxUpg && evoTier < MAX_ITEM_EVOLUTION
                        ? preservesLevelOnEvolve
                          ? `Üst Evrim Önizlemesi (★${evoTier} → ★${evoTier + 1} · + Seviyesi KORUNUR!)`
                          : 'Üst Kademe Önizlemesi (x1.42 taban + sıfırdan +15)'
                        : isAtTranscendCap && evoTier >= MAX_ITEM_EVOLUTION
                        ? 'Kozmik Zirve: Maksimum Kademe ve +30!'
                        : 'Temel Özellikler (Her + artı doğrudan etki eder)'}
                    </div>
                    {curEff.attack > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-stone-300">Saldırı:</span>
                        <span>
                          <span className="text-stone-100 font-semibold">+{curEff.attack}</span>
                          {nextEff && nextEff.attack !== curEff.attack && (
                            <span className={nextEff.attack > curEff.attack ? 'text-emerald-400' : 'text-amber-300'}>
                              {' '}→ +{nextEff.attack}
                            </span>
                          )}
                        </span>
                      </div>
                    )}
                    {curEff.armor > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-stone-300">Zırh:</span>
                        <span>
                          <span className="text-stone-100 font-semibold">+{curEff.armor}</span>
                          {nextEff && nextEff.armor !== curEff.armor && (
                            <span className={nextEff.armor > curEff.armor ? 'text-emerald-400' : 'text-amber-300'}>
                              {' '}→ +{nextEff.armor}
                            </span>
                          )}
                        </span>
                      </div>
                    )}
                    {curEff.hp > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-stone-300">Maks. Can:</span>
                        <span>
                          <span className="text-stone-100 font-semibold">+{curEff.hp}</span>
                          {nextEff && nextEff.hp !== curEff.hp && (
                            <span className={nextEff.hp > curEff.hp ? 'text-emerald-400' : 'text-amber-300'}>
                              {' '}→ +{nextEff.hp}
                            </span>
                          )}
                        </span>
                      </div>
                    )}
                    {isAtMaxUpg && evoTier < MAX_ITEM_EVOLUTION && !preservesLevelOnEvolve && (
                      <div className="text-[10px] text-amber-300/90 pt-1">
                        Kademe yükseltildiğinde +0 olarak başlar; ★5 olduktan sonra + seviyesi korunur ve Aşkın Dövme (+16 → +30) açılır!
                      </div>
                    )}
                    {isTranscendUnlocked && (
                      <div className="text-[10px] text-cyan-300/90 pt-1">
                        Aşkın Dövme başarısız olursa eşya kırılmaz veya + düşmez; sadece Dövme Enerjisi (%) dolar ve %100'de kesin tutar!
                      </div>
                    )}
                  </div>

                  {/* Scaled Affixes with Efsun Lock toggles */}
                  <div className="space-y-1 text-xs font-mono-tabular">
                    <div className="text-[10px] text-stone-400 flex items-center justify-between pb-0.5">
                      <span>Özellikler (yenilemede korumak için kilitle)</span>
                      {lockedAffixCount > 0 && (
                        <span className="text-amber-300 font-semibold">
                          {lockedAffixCount} kilitli
                        </span>
                      )}
                    </div>
                    {selItem.affixes.map((afx) => {
                      const curVal = getEffectiveAffixValue(afx, selItem);
                      const nextVal = nextPreviewItem ? getEffectiveAffixValue(afx, nextPreviewItem) : curVal;
                      const st = STAT_LABELS[afx.stat];
                      return (
                        <div
                          key={afx.id}
                          className={`flex items-center justify-between gap-2 px-2 py-1 rounded border ${
                            afx.locked
                              ? 'bg-amber-950/25 border-amber-500/40'
                              : 'bg-[#0e121a] border-white/5'
                          } ${afx.isEfsun ? 'text-amber-300' : 'text-sky-300'}`}
                        >
                          <span className="truncate">
                            +{curVal}
                            {st.suffix} {st.label} {afx.isEfsun ? '(Efsun)' : ''}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {nextVal !== curVal && (
                              <span className="text-[11px] text-emerald-400">
                                → +{nextVal}
                                {st.suffix}
                              </span>
                            )}
                            <button
                              onClick={() => onToggleAffixLock(selItem.id, afx.id)}
                              title={afx.locked ? 'Kilidi Aç' : 'Yenilemede Koru (Kilitle)'}
                              className={`p-1 rounded border transition-colors cursor-pointer ${
                                afx.locked
                                  ? 'bg-amber-500/25 border-amber-400/60 text-amber-300'
                                  : 'bg-[#171d29] border-white/10 text-stone-400 hover:text-stone-200'
                              }`}
                            >
                              {afx.locked ? (
                                <Lock className="w-3 h-3" />
                              ) : (
                                <Unlock className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Transcendent Honing (+16..+30) Panel for ★5+ items */}
                  {isTranscendUnlocked && honeCfg && (
                    <div className="bg-[#0e1320] border border-cyan-500/40 rounded-lg p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-cyan-200 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                            <span>
                              Aşkın Dövme ({isAtTranscendCap ? 'MAKS +30' : `+${selItem.upgradeLevel} → +${selItem.upgradeLevel + 1} · ${honeCfg.tierLabel}`})
                            </span>
                          </div>
                          {!isAtTranscendCap && (
                            <div className="text-[10px] text-stone-400 font-mono-tabular mt-0.5">
                              Başarı Şansı:{' '}
                              <span className={honeGuaranteed ? 'text-emerald-300 font-bold' : 'text-amber-300 font-semibold'}>
                                {honeGuaranteed ? '%100 (GARANTİ!)' : `%${Math.round(effectiveHoneChance * 100)}`}
                              </span>
                              {' · '}Başarısızlıkta +{honeCfg.pityGain}% Enerji
                            </div>
                          )}
                        </div>
                        <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-400/40 text-cyan-200">
                          Enerji %{honePity}
                        </span>
                      </div>

                      {!isAtTranscendCap && (
                        <>
                          <div className="h-2 rounded-full bg-black/50 overflow-hidden border border-white/10">
                            <div
                              className={`h-full transition-all ${honeGuaranteed ? 'bg-emerald-400' : 'bg-cyan-400'}`}
                              style={{ width: `${honePity}%` }}
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono-tabular">
                            <span className="text-stone-400">Bedel:</span>
                            <span className={player.gold >= honeCfg.gold ? 'text-amber-300' : 'text-rose-400'}>
                              {honeCfg.gold.toLocaleString('tr-TR')} Altın
                            </span>
                            <span className={player.materials.enchantPowder >= honeCfg.powder ? 'text-stone-200' : 'text-rose-400'}>
                              {player.materials.enchantPowder}/{honeCfg.powder} Toz
                            </span>
                            <span className={player.materials.arcaneDust >= honeCfg.arcaneDust ? 'text-sky-300' : 'text-rose-400'}>
                              {player.materials.arcaneDust}/{honeCfg.arcaneDust} Öz
                            </span>
                            {honeCfg.ancientFragment > 0 && (
                              <span className={player.materials.ancientFragment >= honeCfg.ancientFragment ? 'text-rose-300' : 'text-rose-500'}>
                                {player.materials.ancientFragment}/{honeCfg.ancientFragment} Kadim
                              </span>
                            )}
                            {honeCfg.astralEssence > 0 && (
                              <span className={(player.astralEssence ?? 0) >= honeCfg.astralEssence ? 'text-violet-300' : 'text-rose-500'}>
                                {player.astralEssence ?? 0}/{honeCfg.astralEssence} Kader
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => onHoneItem?.(selItem.id, false)}
                              disabled={!canAffordHone}
                              className="min-h-[44px] px-2 rounded-lg bg-cyan-600/25 hover:bg-cyan-600/40 disabled:opacity-40 border border-cyan-400/50 text-cyan-100 text-xs font-bold cursor-pointer"
                            >
                              +1 Dövme Dene
                            </button>
                            <button
                              onClick={() => onHoneItem?.(selItem.id, true)}
                              disabled={!canAffordHone}
                              className="min-h-[44px] px-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 text-xs font-bold cursor-pointer"
                            >
                              Tutana Kadar Dene
                            </button>
                          </div>
                        </>
                      )}

                      {/* Milestone Perks Strip */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 pt-1 border-t border-white/10">
                        {ITEM_TRANSCEND_MILESTONES.map((ms) => {
                          const unlocked = selItem.upgradeLevel >= ms.level;
                          return (
                            <div
                              key={ms.level}
                              className={`px-2 py-1 rounded border text-[10px] ${
                                unlocked
                                  ? 'bg-emerald-950/35 border-emerald-400/45 text-emerald-200'
                                  : 'bg-[#090d14] border-white/10 text-stone-500'
                              }`}
                            >
                              <div className="font-mono-tabular font-bold">
                                +{ms.level} {ms.name}
                              </div>
                              <div className="truncate opacity-85">{ms.desc}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Evolution Cost Strip when at +15 */}
                  {isAtMaxUpg && evoTier < MAX_ITEM_EVOLUTION && (
                    <div className="bg-amber-950/25 border border-amber-500/40 rounded-lg p-2.5 text-[11px] font-mono-tabular flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-amber-200 font-semibold">
                        Evrim Bedeli ({preservesLevelOnEvolve ? '+ Korunur' : '+0 Sıfırlar'}):
                      </span>
                      <span className={player.gold >= evoCost.gold ? 'text-amber-300' : 'text-rose-400'}>
                        {evoCost.gold.toLocaleString('tr-TR')} Altın
                      </span>
                      <span className={player.materials.enchantPowder >= evoCost.powder ? 'text-stone-200' : 'text-rose-400'}>
                        {player.materials.enchantPowder}/{evoCost.powder} Toz
                      </span>
                      <span className={player.materials.ironOre >= evoCost.ironOre ? 'text-stone-200' : 'text-rose-400'}>
                        {player.materials.ironOre}/{evoCost.ironOre} Demir
                      </span>
                      <span className={player.materials.ancientFragment >= evoCost.ancientFragment ? 'text-rose-300' : 'text-rose-500'}>
                        {player.materials.ancientFragment}/{evoCost.ancientFragment} Kadim
                      </span>
                      {evoCost.arcaneDust > 0 && (
                        <span className={player.materials.arcaneDust >= evoCost.arcaneDust ? 'text-sky-300' : 'text-rose-400'}>
                          {player.materials.arcaneDust}/{evoCost.arcaneDust} Öz
                        </span>
                      )}
                      {evoCost.astralEssence > 0 && (
                        <span className={(player.astralEssence ?? 0) >= evoCost.astralEssence ? 'text-violet-300' : 'text-rose-500'}>
                          {player.astralEssence ?? 0}/{evoCost.astralEssence} Kader
                        </span>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-white/10">
                    {isAtMaxUpg && evoTier < MAX_ITEM_EVOLUTION ? (
                      <button
                        onClick={() => onEvolveItem(selItem.id)}
                        disabled={!canEvolve}
                        className="min-h-[50px] px-2 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 text-xs font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                      >
                        <span className="flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-current" /> Kademe Atla
                        </span>
                        <span className="text-[10px] font-mono-tabular opacity-80">
                          ★{evoTier} → ★{evoTier + 1} {preservesLevelOnEvolve ? `(+${selItem.upgradeLevel})` : ''}
                        </span>
                      </button>
                    ) : (
                      <div className="flex gap-1">
                        <button
                          onClick={() => onUpgradeItem(selItem.id)}
                          disabled={
                            isAtMaxUpg ||
                            player.gold < upgCost.gold ||
                            player.materials.enchantPowder < upgCost.powder
                          }
                          className="flex-1 min-h-[50px] px-1.5 py-2 rounded-lg bg-[#1d2330] hover:bg-[#272f40] disabled:opacity-40 text-xs font-medium text-stone-100 border border-white/10 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                        >
                          <span className="flex items-center gap-1 font-semibold text-emerald-300">
                            <ArrowUpCircle className="w-3.5 h-3.5" />
                            {isAtMaxUpg ? 'MAKS' : '+1'}
                          </span>
                          <span className="text-[9px] font-mono-tabular text-stone-400">
                            {isAtMaxUpg
                              ? `★${MAX_ITEM_EVOLUTION} +${selItem.upgradeLevel}`
                              : `${upgCost.gold.toLocaleString('tr-TR')}A·${upgCost.powder}T`}
                          </span>
                        </button>
                        {!isAtMaxUpg && (
                          <button
                            onClick={() => onUpgradeItem(selItem.id, true)}
                            disabled={
                              player.gold < upgCost.gold ||
                              player.materials.enchantPowder < upgCost.powder
                            }
                            title="Malzeme yettiği kadar +15'e bas"
                            className="min-h-[50px] px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[10px] flex flex-col items-center justify-center cursor-pointer shrink-0"
                          >
                            <span>MAKS</span>
                            <span className="text-[9px] opacity-80">→+15</span>
                          </button>
                        )}
                      </div>
                    )}

                    <button
                      onClick={() => onEnchantAddOrReroll(selItem.id, 'add')}
                      disabled={
                        selItem.affixes.length >= maxAffixes ||
                        player.gold < enchantGoldCost ||
                        player.materials.enchantPowder < enchantPowderCost
                      }
                      className="min-h-[50px] px-2 py-2 rounded-lg bg-amber-600/20 hover:bg-amber-600/35 disabled:opacity-40 text-xs font-medium text-amber-200 border border-amber-500/40 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                    >
                      <span className="flex items-center gap-1 font-semibold">
                        <Sparkles className="w-3.5 h-3.5" /> Efsun Ekle
                      </span>
                      <span className="text-[10px] font-mono-tabular text-amber-300/80">
                        {enchantGoldCost}A · {enchantPowderCost}T
                      </span>
                    </button>

                    <button
                      onClick={() => onEnchantAddOrReroll(selItem.id, 'reroll')}
                      disabled={
                        allAffixesLocked ||
                        selItem.affixes.length === 0 ||
                        player.gold < rerollGoldCost ||
                        player.materials.enchantPowder < rerollPowderCost
                      }
                      className="min-h-[50px] px-2 py-2 rounded-lg bg-[#1d2330] hover:bg-[#272f40] disabled:opacity-40 text-xs font-medium text-sky-300 border border-white/10 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                    >
                      <span className="flex items-center gap-1 font-semibold">
                        <Flame className="w-3.5 h-3.5" /> Yenile
                      </span>
                      <span className="text-[10px] font-mono-tabular text-stone-400">
                        {rerollGoldCost}A · {rerollPowderCost}T
                      </span>
                    </button>
                  </div>

                  {/* Quality Polish / Socket Drill / Set Seal */}
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular">
                      <span className="px-2 py-0.5 rounded bg-[#181e2b] text-emerald-300 border border-white/10">
                        Kalite: %{selItem.qualityPct ?? 100}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#181e2b] text-sky-300 border border-white/10">
                        Yuva: {selItem.maxSockets}/{Math.max(MAX_SOCKETS_LIMIT, selItem.maxSockets)}
                      </span>
                      {selItem.setId ? (
                        <span
                          className="px-2 py-0.5 rounded bg-[#181e2b] border border-white/10 font-semibold"
                          style={{ color: ITEM_SET_META[selItem.setId].color }}
                        >
                          {ITEM_SET_META[selItem.setId].name}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-[#181e2b] text-stone-500 border border-white/10">
                          Setsiz
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="flex gap-1">
                        <button
                          onClick={() => onPolishItem(selItem.id)}
                          disabled={
                            (selItem.qualityPct ?? 100) >= 120 ||
                            player.gold < polishCost.gold ||
                            player.materials.ironOre < polishCost.ironOre
                          }
                          className="flex-1 min-h-[44px] px-1.5 rounded-lg bg-[#1d2330] hover:bg-emerald-900/30 disabled:opacity-40 text-[11px] border border-white/10 text-emerald-300 flex flex-col items-center justify-center cursor-pointer"
                        >
                          <span className="font-semibold">
                            {(selItem.qualityPct ?? 100) >= 120 ? 'MAKS' : 'Parlat +5%'}
                          </span>
                          <span className="text-[9px] font-mono-tabular text-stone-400">
                            {polishCost.gold.toLocaleString('tr-TR')}A · {polishCost.ironOre}D
                          </span>
                        </button>
                        {(selItem.qualityPct ?? 100) < 120 && (
                          <button
                            onClick={() => onPolishItem(selItem.id, true)}
                            disabled={
                              player.gold < polishCost.gold ||
                              player.materials.ironOre < polishCost.ironOre
                            }
                            title="%120 kaliteye kadar parlat"
                            className="min-h-[44px] px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 text-stone-950 font-bold text-[10px] cursor-pointer shrink-0"
                          >
                            MAKS
                          </button>
                        )}
                      </div>

                      <button
                        onClick={() => onDrillSocket(selItem.id)}
                        disabled={
                          selItem.maxSockets >= MAX_SOCKETS_LIMIT ||
                          player.gold < drillCost.gold ||
                          player.materials.ancientFragment < drillCost.ancientFragment ||
                          player.materials.arcaneDust < drillCost.arcaneDust
                        }
                        className="min-h-[44px] px-1.5 rounded-lg bg-[#1d2330] hover:bg-sky-900/30 disabled:opacity-40 text-[11px] border border-white/10 text-sky-300 flex flex-col items-center justify-center cursor-pointer"
                      >
                        <span className="font-semibold">
                          {selItem.maxSockets >= MAX_SOCKETS_LIMIT ? 'MAKS' : '+1 Yuva Aç'}
                        </span>
                        <span className="text-[9px] font-mono-tabular text-stone-400">
                          {drillCost.gold.toLocaleString('tr-TR')}A · {drillCost.ancientFragment}K
                        </span>
                      </button>

                      <button
                        onClick={() => onRerollSetSeal(selItem.id)}
                        disabled={
                          selItem.rarity === 'common' ||
                          player.gold < setSealCost.gold ||
                          player.materials.enchantPowder < setSealCost.enchantPowder ||
                          player.materials.ancientFragment < setSealCost.ancientFragment
                        }
                        className="min-h-[44px] px-1.5 rounded-lg bg-[#1d2330] hover:bg-purple-900/30 disabled:opacity-40 text-[11px] border border-white/10 text-purple-300 flex flex-col items-center justify-center cursor-pointer"
                      >
                        <span className="font-semibold">Set Mührü</span>
                        <span className="text-[9px] font-mono-tabular text-stone-400">
                          {setSealCost.gold.toLocaleString('tr-TR')}A · {setSealCost.ancientFragment}K
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Section 2: Ekipman Üretimi */}
      {subTab === 'craft' && (
        <div className="space-y-3">
          <div>
            <h3 className="font-display text-sm font-bold text-stone-100 flex items-center gap-1.5">
              <Hammer className="w-4 h-4 text-amber-400" />
              Yeni Ekipman Üretimi
            </h3>
            <div className="text-xs text-stone-400">
              Malzemelerle sınıfına özel yüksek nadirlikte ekipman üret.
            </div>
          </div>

          <div className="bg-[#11151d] border border-white/10 rounded-lg p-4 space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-1.5">
                <div className="text-xs text-stone-400">Ekipman Türü</div>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                  {ALL_EQUIP_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      onClick={() => setCraftSlot(slot)}
                      className={`min-h-[42px] py-2 px-2 rounded text-xs font-medium border transition-colors cursor-pointer ${
                        craftSlot === slot
                          ? 'bg-amber-600/20 border-amber-500 text-amber-300'
                          : 'bg-[#171c27] border-white/10 text-stone-300 hover:bg-[#1e2534]'
                      }`}
                    >
                      {SLOT_LABELS[slot]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs text-stone-400">Nadirlik Seviyesi</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(['rare', 'epic', 'legendary', 'mythic'] as Array<Exclude<Rarity, 'common'>>).map(
                    (r) => (
                      <button
                        key={r}
                        onClick={() => setCraftRarity(r)}
                        style={{ color: craftRarity === r ? RARITY_META[r].color : undefined }}
                        className={`min-h-[42px] py-2 px-2 rounded text-xs font-medium border transition-colors cursor-pointer ${
                          craftRarity === r
                            ? 'bg-[#1e2534] border-amber-500'
                            : 'bg-[#171c27] border-white/10 text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {RARITY_META[r].label}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-white/10">
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular">
                <span className={player.gold >= recipe.gold ? 'text-amber-300' : 'text-rose-400'}>
                  {recipe.gold.toLocaleString('tr-TR')} Altın
                </span>
                {Object.entries(recipe.materials).map(([mat, qty]) => {
                  const have = player.materials[mat as MaterialId];
                  const ok = have >= (qty || 0);
                  return (
                    <span key={mat} className={ok ? 'text-stone-200' : 'text-rose-400'}>
                      {have}/{qty} {MATERIAL_META[mat as MaterialId].label}
                    </span>
                  );
                })}
              </div>

              <button
                onClick={() => onCraftItem(craftSlot, craftRarity)}
                disabled={!canAffordCraft}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                {RARITY_META[craftRarity].label} {SLOT_LABELS[craftSlot]} Üret
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Section 3: Eşya Aktarımı (+Seviye, Kademe ve Taşları Yeni Eşyaya Aktar) */}
      {subTab === 'transfer' && (() => {
        const sources = allItems.filter(
          (e) =>
            e.item.upgradeLevel > 0 ||
            (e.item.evolutionTier ?? 0) > 0 ||
            e.item.sockets.some((s) => s !== null)
        );
        const srcItem = sources.find((e) => e.item.id === transferSourceId)?.item ?? null;
        const targets = srcItem
          ? allItems.filter((e) => e.item.id !== srcItem.id && e.item.slot === srcItem.slot)
          : [];
        const tgtItem = targets.find((e) => e.item.id === transferTargetId)?.item ?? null;
        const tCost = srcItem ? getTransferCost(srcItem, diffMult) : null;
        const canTransfer = Boolean(
          srcItem &&
            tgtItem &&
            tCost &&
            player.gold >= tCost.gold &&
            player.materials.enchantPowder >= tCost.enchantPowder &&
            player.materials.arcaneDust >= tCost.arcaneDust
        );

        return (
          <div className="bg-[#11151d] border border-sky-500/35 rounded-xl p-4 space-y-3">
            <div>
              <h3 className="font-display text-sm font-bold text-sky-300 flex items-center gap-1.5">
                <ArrowRightLeft className="w-4 h-4" /> Eşya Aktarımı
              </h3>
              <p className="text-xs text-stone-400">
                Eski eşyanın +seviyesini, ★ kademesini ve taşlarını aynı slottaki yeni eşyaya tek tıkla aktar. Kaynak eşyanın +seviyesi ve yuvaları sıfırlanır.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] text-stone-400">Kaynak Eşya (+, ★ veya Taşlı)</label>
                <select
                  value={transferSourceId}
                  onChange={(e) => {
                    setTransferSourceId(e.target.value);
                    setTransferTargetId('');
                  }}
                  className="w-full min-h-[42px] bg-[#161b26] border border-white/15 rounded-lg px-3 text-xs text-stone-100"
                >
                  <option value="">Kaynak seç...</option>
                  {sources.map(({ item, equipped }) => (
                    <option key={item.id} value={item.id}>
                      {equipped ? '[Kuşanılı] ' : ''}
                      {item.name} (+{item.upgradeLevel} ★{item.evolutionTier ?? 0} · {item.sockets.filter(Boolean).length} taş)
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-stone-400">Hedef Eşya (Aynı Slot)</label>
                <select
                  value={transferTargetId}
                  onChange={(e) => setTransferTargetId(e.target.value)}
                  disabled={!srcItem}
                  className="w-full min-h-[42px] bg-[#161b26] border border-white/15 rounded-lg px-3 text-xs text-stone-100 disabled:opacity-45"
                >
                  <option value="">Hedef seç...</option>
                  {targets.map(({ item, equipped }) => (
                    <option key={item.id} value={item.id}>
                      {equipped ? '[Kuşanılı] ' : ''}
                      {item.name} (Sv.{item.itemLevel} · %{item.qualityPct ?? 100})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {tCost && (
              <div className="text-xs font-mono-tabular flex flex-wrap gap-3 text-stone-300">
                <span className={player.gold >= tCost.gold ? 'text-amber-300' : 'text-rose-400'}>
                  {tCost.gold.toLocaleString('tr-TR')} Altın
                </span>
                <span className={player.materials.enchantPowder >= tCost.enchantPowder ? 'text-amber-200' : 'text-rose-400'}>
                  {tCost.enchantPowder} Efsun Tozu
                </span>
                <span className={player.materials.arcaneDust >= tCost.arcaneDust ? 'text-sky-300' : 'text-rose-400'}>
                  {tCost.arcaneDust} Büyü Özü
                </span>
              </div>
            )}

            <button
              onClick={() => {
                if (srcItem && tgtItem && canTransfer) {
                  onTransferItem(srcItem.id, tgtItem.id);
                  setTransferSourceId('');
                  setTransferTargetId('');
                }
              }}
              disabled={!canTransfer}
              className="w-full min-h-[44px] rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
            >
              Gücü ve Taşları Aktar
            </button>
          </div>
        );
      })()}

      {(subTab === 'mirror' || subTab === 'alchemy' || subTab === 'market') && (
        <BlacksmithExtras
          mode={subTab}
          player={player}
          onAbsorbItem={onAbsorbItem}
          onAbsorbAllItems={onAbsorbAllItems}
          onTransmuteMaterial={onTransmuteMaterial}
          onBuyMarketOffer={onBuyMarketOffer}
          onRefreshMarket={onRefreshMarket}
        />
      )}
      {(subTab === 'masterwork' || subTab === 'imprint') && (
        <BlacksmithCrossover
          mode={subTab}
          player={player}
          stats={stats}
          onMasterworkItem={onMasterworkItem}
          onResetMasterwork={onResetMasterwork}
          onGuaranteedMwCrit={onGuaranteedMwCrit}
          onImprintAspect={onImprintAspect}
        />
      )}
    </div>
  );
}, arePanelDataPropsEqual);

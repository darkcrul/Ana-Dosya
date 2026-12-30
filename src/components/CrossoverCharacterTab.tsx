import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, FlaskConical, Gem, Shield, Sparkles } from 'lucide-react';
import { formatBigNum } from '../data/v5Systems';
import {
  ASPECT_DEFS,
  ASPECT_ORDER,
  BIOLOGIST_EXTRACT_GOLD_COST,
  BIOLOGIST_QUESTS,
  computeDragonWheelBonuses,
  COR_DRACONIS_GOLD_COST,
  DRAGON_ELEMENT_DEFS,
  DRAGON_ELEMENTS,
  DRAGON_MAX_TIER,
  DRAGON_TIER_COLORS,
  DRAGON_TIER_NAMES,
  DRAGON_WHEEL_MAX_ENERGY_SEC,
  DRAGON_WHEEL_MAX_PLUS,
  getAspectPowerValue,
  getDragonStoneName,
  getDragonStoneValue,
  getDragonWheelPlusCost,
  getSashAbsorptionPct,
  getSashPlusCost,
  getUniqueAccessoryName,
  getUniqueMergeCostGold,
  getUniqueTierMult,
  MAX_UNIQUE_EQUIPPED,
  SASH_GRADES,
  SASH_MAX_PLUS,
  TIME_ELIXIR_GOLD_COST,
  UNIQUE_ACCESSORY_DEFS,
  UNIQUE_TIER_COLORS,
} from '../data/crossoverSystems';
import { RARITY_META, SLOT_LABELS } from '../data/itemsAndStones';
import { DragonStone, DragonStoneElement, PlayerProgress, UniqueAccessoryItem } from '../types/game';
import { getItemTierColor, getItemTierLabel } from '../data/activeEndgameSystems';
import { getEffectiveItemStats } from '../utils/statsEngine';
import { InfoTogglePanel } from './InfoTogglePanel';
import { InfoTopicId } from '../data/gameEncyclopedia';

export interface CrossoverHandlers {
  onDeliverBiologist: (all: boolean) => void;
  onToggleBiologistExtract: () => void;
  onBuyBiologistExtract: () => void;
  onConvertBiologistExtract?: (target: 'rune_shards' | 'soul_essence' | 'cor_draconis', count: number) => void;
  onOpenCorDraconis: (count: number, autoFuse?: boolean, autoEquip?: boolean) => void;
  onBuyCorDraconis: () => void;
  onFuseDragonStone: (ds: DragonStone) => void;
  onFuseAllDragonStones: () => void;
  onEquipDragonStone: (dsId: string) => void;
  onUnequipDragonStone: (el: DragonStoneElement) => void;
  onToggleDragonWheel: () => void;
  onRefillDragonEnergy: () => void;
  onUpgradeDragonWheelSlot?: (el: DragonStoneElement) => void;
  onUpgradeAllDragonWheelSlots?: (max: boolean) => void;
  onUpgradeSash: (max?: boolean) => void;
  onUpgradeSashPlus?: (max?: boolean) => void;
  onAbsorbItemIntoSash: (itemId: string) => void;
  onEquipUniqueAccessory: (uniqueId: string) => void;
  onMergeUniqueAccessory: (sample: UniqueAccessoryItem) => void;
  onMergeAllUniqueAccessories: () => void;
}

interface CrossoverCharacterTabProps {
  player: PlayerProgress;
  handlers: CrossoverHandlers;
  nestedNavRequest?: { nonce: number; sub?: string };
}

type SubKey = 'biologist' | 'alchemy' | 'sash' | 'unique' | 'codex';

export const CrossoverCharacterTab: React.FC<CrossoverCharacterTabProps> = ({
  player,
  handlers,
  nestedNavRequest,
}) => {
  const [sub, setSub] = useState<SubKey>('biologist');

  useEffect(() => {
    const s = nestedNavRequest?.sub;
    if (s === 'biologist' || s === 'alchemy' || s === 'sash' || s === 'unique' || s === 'codex') {
      setSub(s);
    }
  }, [nestedNavRequest?.nonce, nestedNavRequest?.sub]);

  const nav: Array<{ id: SubKey; label: string }> = [
    { id: 'biologist', label: 'Biyolog' },
    { id: 'alchemy', label: 'Ejderha Simya' },
    { id: 'sash', label: 'Omuz Kuşağı' },
    { id: 'unique', label: 'Unique Takı' },
    { id: 'codex', label: 'Güç Kodeksi' },
  ];

  return (
    <div className="space-y-2.5 sm:space-y-3">
      <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1 p-1 bg-[#11151d] rounded-lg border border-white/10">
        {nav.map((t) => (
          <button
            key={t.id}
            onClick={() => setSub(t.id)}
            className={`shrink-0 sm:flex-1 min-w-fit min-h-[34px] px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer text-center whitespace-nowrap ${
              sub === t.id
                ? 'bg-amber-600 text-stone-950'
                : 'text-stone-300 hover:bg-[#1b2230]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <InfoTogglePanel
        topicId={
          (
            {
              biologist: 'cross_biologist',
              alchemy: 'cross_alchemy',
              sash: 'cross_sash',
              unique: 'cross_unique',
              codex: 'cross_codex',
            } as Record<SubKey, InfoTopicId>
          )[sub]
        }
      />

      {sub === 'biologist' && <BiologistView player={player} handlers={handlers} />}
      {sub === 'alchemy' && <DragonAlchemyView player={player} handlers={handlers} />}
      {sub === 'sash' && <SashView player={player} handlers={handlers} />}
      {sub === 'unique' && <UniqueAccessoryView player={player} handlers={handlers} />}
      {sub === 'codex' && <CodexView player={player} />}
    </div>
  );
};

const BiologistView: React.FC<CrossoverCharacterTabProps> = ({ player, handlers }) => {
  const bio = player.biologist ?? { stageIndex: 0, delivered: 0, collected: 0, useExtract: false };
  const extracts = player.biologistExtracts ?? 0;
  const activeQuest = BIOLOGIST_QUESTS[bio.stageIndex];
  const chancePct = activeQuest
    ? Math.min(95, Math.round((activeQuest.baseSuccessChance + (bio.useExtract && extracts > 0 ? 0.3 : 0)) * 100))
    : 0;

  return (
    <div className="space-y-2.5 text-xs">
      <div className="bg-[#11151d] border border-emerald-500/35 rounded-xl p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-display font-bold text-emerald-300 flex items-center gap-1.5">
            <FlaskConical className="w-4 h-4 shrink-0" /> Biyolog Araştırmaları (Metin2)
          </div>
          <span className="text-[10px] font-mono-tabular text-stone-400 shrink-0">
            {Math.min(bio.stageIndex, BIOLOGIST_QUESTS.length)}/{BIOLOGIST_QUESTS.length} Tamam
          </span>
        </div>

        {activeQuest ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-sm" style={{ color: activeQuest.color }}>
                  {activeQuest.title} · {activeQuest.itemName}
                </div>
                <div className="text-[11px] text-stone-400">
                  Kat {activeQuest.minFloor}+ düşmanlardan düşer · Ödül:{' '}
                  <span className="text-emerald-300 font-semibold">{activeQuest.bonusText}</span>
                </div>
              </div>
              <div className="text-right font-mono-tabular">
                <div className="text-amber-300 font-bold">
                  Teslim: {bio.delivered}/{activeQuest.target}
                </div>
                <div className="text-[11px] text-sky-300">Çantada: {bio.collected}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handlers.onToggleBiologistExtract}
                  className={`min-h-[32px] px-2.5 rounded text-[11px] font-semibold border cursor-pointer ${
                    bio.useExtract
                      ? 'bg-purple-600/30 border-purple-400 text-purple-200'
                      : 'bg-[#1a202c] border-white/10 text-stone-400'
                  }`}
                >
                  Özüt: {bio.useExtract ? 'Açık' : 'Kapalı'} ({extracts})
                </button>
                <button
                  onClick={handlers.onBuyBiologistExtract}
                  disabled={player.gold < BIOLOGIST_EXTRACT_GOLD_COST}
                  className="min-h-[32px] px-2.5 rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-amber-300 border border-white/10 text-[11px] font-semibold cursor-pointer"
                >
                  +1 Özüt ({BIOLOGIST_EXTRACT_GOLD_COST.toLocaleString('tr-TR')} A)
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono-tabular text-stone-400">
                  Şans: %{chancePct}
                </span>
                <button
                  onClick={() => handlers.onDeliverBiologist(false)}
                  disabled={bio.collected <= 0}
                  className="min-h-[32px] px-2.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                >
                  Ver x1
                </button>
                <button
                  onClick={() => handlers.onDeliverBiologist(true)}
                  disabled={bio.collected <= 0}
                  className="min-h-[32px] px-2.5 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                >
                  Hepsini Ver
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-2.5 py-1">
            <div className="text-emerald-300 font-semibold">
              Tüm Biyolog Araştırmaları tamamlandı! Tüm kalıcı bonuslar aktif.
            </div>
            {handlers.onConvertBiologistExtract && (
              <div className="rounded-lg bg-[#0d111a] border border-purple-400/35 p-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-purple-200">
                    Özüt Dönüşümü (Fazla Araştırmacı Özütü)
                  </span>
                  <span className="font-mono-tabular text-amber-300 font-bold">
                    Elinde: {extracts} Özüt
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {([
                    { id: 'rune_shards' as const, label: 'Rün Özü', cost: 1, rate: '1 → +12', color: '#38bdf8' },
                    { id: 'soul_essence' as const, label: 'Ruh Özü', cost: 1, rate: '1 → +10', color: '#c084fc' },
                    { id: 'cor_draconis' as const, label: 'Cor Draconis', cost: 2, rate: '2 → +1', color: '#fb923c' },
                  ]).map((ex) => {
                    const maxTimes = Math.floor(extracts / ex.cost);
                    return (
                      <div key={ex.id} className="rounded border border-white/10 bg-[#121723] p-2 space-y-1.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold" style={{ color: ex.color }}>{ex.label}</span>
                          <span className="text-stone-400 font-mono-tabular">{ex.rate}</span>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handlers.onConvertBiologistExtract?.(ex.id, 1)}
                            disabled={maxTimes < 1}
                            className="flex-1 min-h-[28px] rounded bg-purple-600/25 hover:bg-purple-600/40 disabled:opacity-35 border border-purple-400/35 text-purple-100 font-bold text-[10px] cursor-pointer"
                          >
                            x1
                          </button>
                          <button
                            onClick={() => handlers.onConvertBiologistExtract?.(ex.id, 5)}
                            disabled={maxTimes < 5}
                            className="flex-1 min-h-[28px] rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-stone-200 font-bold text-[10px] cursor-pointer"
                          >
                            x5
                          </button>
                          <button
                            onClick={() => handlers.onConvertBiologistExtract?.(ex.id, maxTimes)}
                            disabled={maxTimes < 1}
                            className="flex-1 min-h-[28px] rounded bg-purple-600 hover:bg-purple-500 disabled:opacity-35 text-white font-bold text-[10px] cursor-pointer"
                          >
                            HEPSİ
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {BIOLOGIST_QUESTS.map((q, idx) => {
          const done = bio.stageIndex > idx;
          const isCur = bio.stageIndex === idx;
          return (
            <div
              key={q.id}
              className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 text-[11px] ${
                done
                  ? 'bg-emerald-950/20 border-emerald-500/35'
                  : isCur
                  ? 'bg-[#171c28] border-amber-500/40'
                  : 'bg-[#10141c] border-white/5 opacity-60'
              }`}
            >
              <div>
                <div className="font-bold" style={{ color: q.color }}>
                  {q.itemName}
                </div>
                <div className="text-[10px] text-stone-400">{q.bonusText}</div>
              </div>
              <span className="font-mono-tabular text-[10px] text-stone-300">
                {done ? 'Bitti' : isCur ? 'Aktif' : `Kat ${q.minFloor}+`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const DragonAlchemyView: React.FC<CrossoverCharacterTabProps> = ({ player, handlers }) => {
  const cor = player.corDraconis ?? 0;
  const stones = player.dragonStones ?? [];
  const equipped = player.equippedDragonStones ?? {};
  const active = Boolean(player.dragonWheelActive);
  const energySec = player.dragonWheelEnergySec ?? 0;
  const energyMin = Math.floor(energySec / 60);
  const bonus = computeDragonWheelBonuses(equipped, active, energySec, player.dragonWheelPlus);

  const [tierFilter, setTierFilter] = useState<'all' | number>('all');
  const [elementFilter, setElementFilter] = useState<'all' | DragonStoneElement>('all');
  const [onlyFuseable, setOnlyFuseable] = useState(false);

  const DRAGON_DISPLAY_CAP = 80;

  const { pairCounts, tierCounts, elementCounts, hasAnyFuseable, upgradeCount } = useMemo(() => {
    const pMap = new Map<string, number>();
    const tCnt = Array(DRAGON_MAX_TIER + 1).fill(0);
    const eCnt: Record<DragonStoneElement, number> = {
      ruby: 0,
      jade: 0,
      sapphire: 0,
      garnet: 0,
      diamond: 0,
      onyx: 0,
    };
    const bestBagTier: Partial<Record<DragonStoneElement, number>> = {};
    for (const ds of stones) {
      const k = `${ds.element}:${ds.tier}`;
      pMap.set(k, (pMap.get(k) ?? 0) + 1);
      if (ds.tier >= 0 && ds.tier <= DRAGON_MAX_TIER) tCnt[ds.tier] += 1;
      eCnt[ds.element] = (eCnt[ds.element] ?? 0) + 1;
      if (bestBagTier[ds.element] === undefined || ds.tier > bestBagTier[ds.element]!) {
        bestBagTier[ds.element] = ds.tier;
      }
    }
    let fuseable = false;
    for (const [k, cnt] of pMap.entries()) {
      const tier = Number(k.split(':')[1]);
      if (tier < DRAGON_MAX_TIER && cnt >= 2) {
        fuseable = true;
        break;
      }
    }
    let upgrades = 0;
    for (const el of DRAGON_ELEMENTS) {
      const bt = bestBagTier[el];
      const eqT = equipped[el]?.tier ?? -1;
      if (bt !== undefined && bt > eqT) upgrades += 1;
    }
    return {
      pairCounts: pMap,
      tierCounts: tCnt,
      elementCounts: eCnt,
      hasAnyFuseable: fuseable,
      upgradeCount: upgrades,
    };
  }, [stones, equipped]);

  const filteredStones = useMemo(() => {
    return stones
      .filter((ds) => (tierFilter === 'all' ? true : ds.tier === tierFilter))
      .filter((ds) => (elementFilter === 'all' ? true : ds.element === elementFilter))
      .filter((ds) => {
        if (!onlyFuseable) return true;
        return ds.tier < DRAGON_MAX_TIER && (pairCounts.get(`${ds.element}:${ds.tier}`) ?? 0) >= 2;
      })
      .sort((a, b) => {
        if (b.tier !== a.tier) return b.tier - a.tier;
        return DRAGON_ELEMENTS.indexOf(a.element) - DRAGON_ELEMENTS.indexOf(b.element);
      });
  }, [stones, tierFilter, elementFilter, onlyFuseable, pairCounts]);

  const visibleStones = filteredStones.slice(0, DRAGON_DISPLAY_CAP);
  const hiddenCount = Math.max(0, filteredStones.length - visibleStones.length);

  return (
    <div className="space-y-2.5 text-xs">
      <div className="bg-[#11151d] border border-sky-500/35 rounded-xl p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-display font-bold text-sky-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Ejderha Taşı Simyası (6&apos;lı Çark)
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={handlers.onToggleDragonWheel}
              className={`min-h-[30px] px-2.5 rounded text-[11px] font-bold cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-stone-950'
                  : 'bg-[#1d2330] text-stone-300 border border-white/10'
              }`}
            >
              Çark: {active ? 'AÇIK' : 'KAPALI'}
            </button>
            <button
              onClick={handlers.onRefillDragonEnergy}
              disabled={player.gold < TIME_ELIXIR_GOLD_COST || energySec >= DRAGON_WHEEL_MAX_ENERGY_SEC}
              className="min-h-[30px] px-2.5 rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-amber-300 border border-white/10 text-[10px] font-semibold cursor-pointer"
            >
              Süre ({energyMin} dk) · Doldur
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-stone-300">
            Cor Draconis:{' '}
            <strong className="text-amber-300 font-mono-tabular" title={cor.toLocaleString('tr-TR')}>
              {cor >= 10_000 ? formatBigNum(cor) : cor.toLocaleString('tr-TR')}
            </strong>
            {bonus.setActive && (
              <span className="ml-2 text-emerald-300 font-bold">
                · 6&apos;lı Set Aktif! (+%18 Hasar/+%15 Can/+%25 Krit)
              </span>
            )}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={handlers.onBuyCorDraconis}
              disabled={player.gold < COR_DRACONIS_GOLD_COST}
              className="min-h-[30px] px-2.5 rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-amber-300 border border-white/10 text-[10px] font-semibold cursor-pointer"
            >
              Al ({COR_DRACONIS_GOLD_COST.toLocaleString('tr-TR')} A)
            </button>
            <button
              onClick={() => handlers.onOpenCorDraconis(1)}
              disabled={cor < 1}
              className="min-h-[30px] px-2.5 rounded bg-sky-600 hover:bg-sky-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[10px] cursor-pointer"
            >
              Aç x1
            </button>
            <button
              onClick={() => handlers.onOpenCorDraconis(10)}
              disabled={cor < 10}
              className="min-h-[30px] px-2.5 rounded bg-amber-600/30 hover:bg-amber-600/45 disabled:bg-[#1e2433] disabled:text-stone-500 border border-amber-500/40 text-amber-200 font-bold text-[10px] cursor-pointer"
            >
              Aç x10
            </button>
            {cor >= 100 && (
              <button
                onClick={() => handlers.onOpenCorDraconis(Math.min(cor, 1000), true, true)}
                className="min-h-[30px] px-2.5 rounded bg-purple-600/35 hover:bg-purple-600/55 border border-purple-400/50 text-purple-100 font-bold text-[10px] cursor-pointer"
                title="Donma olmadan hızlıca açar, birleştirir ve daha iyilerini çarka takar"
              >
                Arındır x{Math.min(cor, 1000).toLocaleString('tr-TR')}
              </button>
            )}
            {cor > 0 && (
              <button
                onClick={() => handlers.onOpenCorDraconis(cor, true, true)}
                className="min-h-[30px] px-2.5 rounded bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-[10px] cursor-pointer"
                title="Tüm Cor Draconis'i anında açar, tüm kademeleri arındırır, çanta şişirmeden en iyilerini takar"
              >
                Hepsini Aç &amp; Arındır
              </button>
            )}
            {handlers.onUpgradeAllDragonWheelSlots && (
              <>
                <button
                  type="button"
                  onClick={() => handlers.onUpgradeAllDragonWheelSlots?.(false)}
                  className="min-h-[30px] px-2.5 rounded bg-amber-600/30 hover:bg-amber-600/45 border border-amber-400/45 text-amber-200 font-bold text-[10px] cursor-pointer"
                  title="Uygun malzemeyle tüm Ejderha Çarkı yuvalarını +1 güçlendirir"
                >
                  Tüm Yuvaları +1
                </button>
                <button
                  type="button"
                  onClick={() => handlers.onUpgradeAllDragonWheelSlots?.(true)}
                  className="min-h-[30px] px-2.5 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-[10px] cursor-pointer"
                  title="Malzeme yettiği kadar tüm Ejderha Çarkı yuvalarını maksimum seviyeye kadar güçlendirir"
                >
                  Tüm Yuvaları MAKS
                </button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {DRAGON_ELEMENTS.map((el) => {
            const def = DRAGON_ELEMENT_DEFS[el];
            const eq = equipped[el];
            const slotPlus = player.dragonWheelPlus?.[el] ?? 0;
            const slotCost = getDragonWheelPlusCost(slotPlus);
            const canPlus =
              slotPlus < DRAGON_WHEEL_MAX_PLUS &&
              player.gold >= slotCost.gold &&
              player.materials.enchantPowder >= slotCost.enchantPowder &&
              player.materials.arcaneDust >= slotCost.arcaneDust &&
              player.materials.ancientFragment >= slotCost.ancientFragment;
            return (
              <div
                key={el}
                className="rounded-lg border p-2 bg-[#0f131b] space-y-1.5"
                style={{ borderColor: eq ? `${def.color}88` : 'rgba(255,255,255,0.08)' }}
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span style={{ color: def.color }}>
                    {def.name} {slotPlus > 0 ? `+${slotPlus}` : ''}
                  </span>
                  {eq && (
                    <button
                      onClick={() => handlers.onUnequipDragonStone(el)}
                      className="text-[9px] text-stone-400 hover:text-rose-300 cursor-pointer"
                    >
                      Çıkar
                    </button>
                  )}
                </div>
                {eq ? (
                  <div className="text-[10px]">
                    <div style={{ color: DRAGON_TIER_COLORS[eq.tier] }} className="font-semibold">
                      {DRAGON_TIER_NAMES[eq.tier]} (K{eq.tier + 1}/{DRAGON_MAX_TIER + 1})
                    </div>
                    <div className="text-stone-300 font-mono-tabular">
                      +{getDragonStoneValue(el, eq.tier, slotPlus)} {def.statLabel}
                    </div>
                  </div>
                ) : (
                  <div className="text-[10px] text-stone-500">Boş yuva</div>
                )}
                {handlers.onUpgradeDragonWheelSlot && (
                  <button
                    type="button"
                    onClick={() => handlers.onUpgradeDragonWheelSlot?.(el)}
                    disabled={!canPlus}
                    title={`Yuva Güçlendirme (+8% güç/sv): ${slotCost.gold.toLocaleString('tr-TR')}A, ${slotCost.enchantPowder}T, ${slotCost.arcaneDust}Ö${slotCost.ancientFragment > 0 ? `, ${slotCost.ancientFragment}K` : ''}`}
                    className="w-full min-h-[24px] rounded bg-sky-600/20 hover:bg-sky-600/35 disabled:opacity-35 border border-sky-400/35 text-sky-200 text-[9px] font-mono-tabular font-bold cursor-pointer"
                  >
                    {slotPlus >= DRAGON_WHEEL_MAX_PLUS
                      ? `MAKS (+${DRAGON_WHEEL_MAX_PLUS})`
                      : `Yuva +1 (${formatBigNum(slotCost.gold)}A)`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-semibold text-stone-400">
            Ejderha Taşı Çantası ({filteredStones.length}/{stones.length}) — Kademe ↓ sıralı
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {upgradeCount > 0 && (
              <button
                type="button"
                onClick={() => handlers.onOpenCorDraconis(0, false, true)}
                className="min-h-[28px] px-2.5 rounded bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-[10px] font-bold cursor-pointer"
              >
                En İyileri Tak ({upgradeCount})
              </button>
            )}
            {stones.length > 0 && (
              <button
                type="button"
                onClick={() => setOnlyFuseable((v) => !v)}
                className={`min-h-[28px] px-2 rounded border text-[10px] font-bold cursor-pointer ${
                  onlyFuseable
                    ? 'bg-amber-600/25 border-amber-400/60 text-amber-200'
                    : 'bg-[#11151d] border-white/10 text-stone-400 hover:text-stone-200'
                }`}
              >
                Birleşebilir
              </button>
            )}
            {stones.length >= 2 && (
              <button
                onClick={handlers.onFuseAllDragonStones}
                disabled={!hasAnyFuseable}
                className="min-h-[28px] px-2.5 rounded bg-purple-600 hover:bg-purple-500 disabled:opacity-35 text-white text-[10px] font-bold cursor-pointer"
              >
                Tümünü Birleştir
              </button>
            )}
          </div>
        </div>

        {/* Kademe & Sınıf (Element) Filtreleri */}
        {stones.length > 0 && (
          <div className="space-y-1.5 bg-[#0e121a] border border-white/10 rounded-lg p-2">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] text-stone-500 mr-1 font-semibold">Kademe:</span>
              <button
                type="button"
                onClick={() => setTierFilter('all')}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                  tierFilter === 'all'
                    ? 'bg-sky-600/30 border-sky-400/60 text-sky-200'
                    : 'bg-[#151a26] border-white/5 text-stone-400 hover:text-stone-200'
                }`}
              >
                Tümü ({stones.length})
              </button>
              {[9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((t) => {
                const cnt = tierCounts[t];
                if (cnt === 0 && tierFilter !== t) return null;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTierFilter(t)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                      tierFilter === t
                        ? 'bg-[#202736] border-white/40'
                        : 'bg-[#151a26] border-white/5 hover:border-white/20'
                    }`}
                    style={{ color: DRAGON_TIER_COLORS[t] }}
                  >
                    {DRAGON_TIER_NAMES[t]} ({cnt})
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10px] text-stone-500 mr-1 font-semibold">Sınıf:</span>
              <button
                type="button"
                onClick={() => setElementFilter('all')}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                  elementFilter === 'all'
                    ? 'bg-sky-600/30 border-sky-400/60 text-sky-200'
                    : 'bg-[#151a26] border-white/5 text-stone-400 hover:text-stone-200'
                }`}
              >
                Tümü
              </button>
              {DRAGON_ELEMENTS.map((el) => {
                const cnt = elementCounts[el];
                if (cnt === 0 && elementFilter !== el) return null;
                return (
                  <button
                    key={el}
                    type="button"
                    onClick={() => setElementFilter(el)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                      elementFilter === el
                        ? 'bg-[#202736] border-white/40'
                        : 'bg-[#151a26] border-white/5 hover:border-white/20'
                    }`}
                    style={{ color: DRAGON_ELEMENT_DEFS[el].color }}
                  >
                    {DRAGON_ELEMENT_DEFS[el].name} ({cnt})
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {stones.length === 0 ? (
          <div className="bg-[#11151d] border border-white/5 rounded-lg p-3 text-center text-[11px] text-stone-500">
            Bosslardan Cor Draconis düşür veya yukarıdan satın alıp aç.
          </div>
        ) : filteredStones.length === 0 ? (
          <div className="bg-[#11151d] border border-white/5 rounded-lg p-3 text-center text-[11px] text-stone-400">
            Seçili kademe / sınıf filtresine uygun taş yok.
          </div>
        ) : (
          <>
          {hiddenCount > 0 && (
            <div className="text-[10px] text-amber-300 bg-amber-950/25 border border-amber-500/30 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2">
              <span>Performans için ilk {visibleStones.length} taş gösteriliyor ({hiddenCount.toLocaleString('tr-TR')} gizli).</span>
              <span className="font-semibold text-amber-200">Tümünü Birleştir ile temizle</span>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[240px] overflow-y-auto pr-1">
            {visibleStones.map((ds) => {
              const canFuse = ds.tier < DRAGON_MAX_TIER && (pairCounts.get(`${ds.element}:${ds.tier}`) ?? 0) >= 2;
              const eqInSlot = equipped[ds.element];
              const isUpgrade = !eqInSlot || ds.tier > eqInSlot.tier;
              return (
                <div
                  key={ds.id}
                  className={`bg-[#11151d] border rounded-lg p-2 flex items-center justify-between gap-2 text-[11px] ${
                    isUpgrade ? 'border-emerald-500/45' : 'border-white/10'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate flex items-center gap-1" style={{ color: DRAGON_TIER_COLORS[ds.tier] }}>
                      <span className="truncate">{getDragonStoneName(ds)}</span>
                      {isUpgrade && (
                        <span className="text-[9px] font-bold px-1 rounded bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 shrink-0">
                          ↑
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-stone-400 font-mono-tabular">
                      {DRAGON_TIER_NAMES[ds.tier]} · {DRAGON_ELEMENT_DEFS[ds.element].name} · +{getDragonStoneValue(ds.element, ds.tier)} {DRAGON_ELEMENT_DEFS[ds.element].statLabel}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {canFuse && (
                      <button
                        onClick={() => handlers.onFuseDragonStone(ds)}
                        className="px-2 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Birleştir
                      </button>
                    )}
                    <button
                      onClick={() => handlers.onEquipDragonStone(ds.id)}
                      className={`px-2 py-1 rounded text-stone-950 text-[10px] font-bold cursor-pointer ${
                        isUpgrade ? 'bg-emerald-500 hover:bg-emerald-400' : 'bg-sky-600 hover:bg-sky-500'
                      }`}
                    >
                      Tak
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          </>
        )}
      </div>
    </div>
  );
};

const SashView: React.FC<CrossoverCharacterTabProps> = ({ player, handlers }) => {
  const sash = player.sash ?? { grade: 0, plus: 0, absorbedItem: null };
  const sashPlus = sash.plus ?? 0;
  const curGrade = SASH_GRADES[Math.min(SASH_GRADES.length - 1, sash.grade)];
  const nextGrade = sash.grade < SASH_GRADES.length - 1 ? SASH_GRADES[sash.grade + 1] : null;
  const pct = getSashAbsorptionPct(sash);
  const plusCost = getSashPlusCost(sashPlus, sash.grade);
  const canAffordPlus =
    sashPlus < SASH_MAX_PLUS &&
    player.gold >= plusCost.gold &&
    player.materials.enchantPowder >= plusCost.enchantPowder &&
    player.materials.arcaneDust >= plusCost.arcaneDust;
  const canAffordGrade = Boolean(
    nextGrade &&
      player.gold >= nextGrade.costGold &&
      player.materials.enchantPowder >= nextGrade.costPowder &&
      player.materials.arcaneDust >= nextGrade.costDust
  );
  const candidates = player.inventory
    .filter((it) => !it.locked && (it.slot === 'weapon' || it.slot === 'armor'))
    .sort((a, b) => {
      const td = (b.itemTier ?? 0) - (a.itemTier ?? 0);
      if (td !== 0) return td;
      const ud = b.upgradeLevel - a.upgradeLevel;
      if (ud !== 0) return ud;
      return b.itemLevel - a.itemLevel;
    });

  return (
    <div className="space-y-2.5 text-xs">
      <div className="bg-[#11151d] border border-amber-500/35 rounded-xl p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-display font-bold flex items-center gap-1.5" style={{ color: curGrade.color }}>
              <Shield className="w-4 h-4" /> {curGrade.name} {sashPlus > 0 ? `+${sashPlus}` : ''} (%{pct} Emiş)
            </div>
            <div className="text-[11px] text-stone-400">
              Kademe {sash.grade + 1}/{SASH_GRADES.length} · Geliştirme +{sashPlus}/{SASH_MAX_PLUS} (+%2 emiş/seviye)
            </div>
          </div>
          {nextGrade && (
            <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
              <button
                onClick={() => handlers.onUpgradeSash(false)}
                disabled={!canAffordGrade}
                className="flex-1 sm:flex-none min-h-[36px] px-3 py-1.5 rounded bg-amber-600/25 hover:bg-amber-600/40 disabled:bg-[#1e2433] disabled:text-stone-500 border border-amber-500/40 text-amber-200 font-bold text-[11px] text-center leading-tight cursor-pointer"
              >
                → {nextGrade.name} (%{nextGrade.pct}) · {formatBigNum(nextGrade.costGold)}A, {nextGrade.costPowder}T
                {nextGrade.costDust > 0 ? `, ${nextGrade.costDust}Ö` : ''}
              </button>
              <button
                onClick={() => handlers.onUpgradeSash(true)}
                disabled={!canAffordGrade}
                className="min-h-[36px] px-3 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
              >
                MAKS Kademe
              </button>
            </div>
          )}
        </div>

        {handlers.onUpgradeSashPlus && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
            <div className="text-[10px] font-mono-tabular text-stone-300">
              Kuşak Geliştirme (+{sashPlus}/{SASH_MAX_PLUS}):{' '}
              {sashPlus >= SASH_MAX_PLUS ? (
                <span className="text-emerald-300 font-bold">MAKS! (+%{SASH_MAX_PLUS * 2} ekstra emiş)</span>
              ) : (
                <span className="text-cyan-300">
                  {formatBigNum(plusCost.gold)}A · {plusCost.enchantPowder} Toz · {plusCost.arcaneDust} Öz → +%2 emiş
                </span>
              )}
            </div>
            {sashPlus < SASH_MAX_PLUS && (
              <div className="flex gap-1.5">
                <button
                  onClick={() => handlers.onUpgradeSashPlus?.(false)}
                  disabled={!canAffordPlus}
                  className="min-h-[30px] px-2.5 rounded bg-cyan-600/25 hover:bg-cyan-600/40 disabled:opacity-35 border border-cyan-400/40 text-cyan-200 font-bold text-[10px] cursor-pointer"
                >
                  +1 Geliştir
                </button>
                <button
                  onClick={() => handlers.onUpgradeSashPlus?.(true)}
                  disabled={!canAffordPlus}
                  className="min-h-[30px] px-2.5 rounded bg-cyan-500 hover:bg-cyan-400 disabled:opacity-35 text-stone-950 font-bold text-[10px] cursor-pointer"
                >
                  MAKS +{SASH_MAX_PLUS}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="bg-[#0d1017] border border-white/10 rounded-lg p-2.5 text-[11px]">
          {sash.absorbedItem ? (
            (() => {
              const eff = getEffectiveItemStats(sash.absorbedItem);
              const r = pct / 100;
              return (
                <div className="space-y-0.5">
                  <div className="font-bold flex flex-wrap items-center gap-1.5" style={{ color: RARITY_META[sash.absorbedItem.rarity].color }}>
                    <span>
                      Emilen: {sash.absorbedItem.name} (+{sash.absorbedItem.upgradeLevel})
                    </span>
                    {(sash.absorbedItem.itemTier ?? 0) > 0 && (
                      <span
                        className="text-[10px] font-mono-tabular font-bold"
                        style={{ color: getItemTierColor(sash.absorbedItem.itemTier) }}
                      >
                        ◆{getItemTierLabel(sash.absorbedItem.itemTier)}
                      </span>
                    )}
                  </div>
                  <div className="text-emerald-300 font-mono-tabular">
                    Kazanım: +{Math.round(eff.attack * r)} Sald. · +{Math.round(eff.armor * r)} Zırh · +{Math.round(eff.hp * r)} Can + %{pct} efsunlar
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="text-stone-500">Henüz bir eşya emilmedi. Aşağıdan bir silah veya zırh seç.</div>
          )}
        </div>
      </div>

      <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
        {candidates.length === 0 ? (
          <div className="bg-[#11151d] border border-white/5 rounded-lg p-3 text-center text-[11px] text-stone-500">
            Çantanda kilitsiz silah veya zırh yok.
          </div>
        ) : (
          candidates.slice(0, 20).map((it) => (
            <div
              key={it.id}
              className="bg-[#11151d] border border-white/10 rounded-lg p-2 flex items-center justify-between gap-2 text-[11px]"
            >
              <div className="min-w-0">
                <div className="font-semibold truncate flex items-center gap-1.5" style={{ color: RARITY_META[it.rarity].color }}>
                  <span className="truncate">
                    {it.name} {it.upgradeLevel > 0 ? `+${it.upgradeLevel}` : ''}
                  </span>
                  {(it.itemTier ?? 0) > 0 && (
                    <span
                      className="text-[10px] font-mono-tabular font-bold shrink-0"
                      style={{ color: getItemTierColor(it.itemTier) }}
                    >
                      ◆{getItemTierLabel(it.itemTier)}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-stone-400">
                  {SLOT_LABELS[it.slot]} · Sv.{it.itemLevel}
                </div>
              </div>
              <button
                onClick={() => handlers.onAbsorbItemIntoSash(it.id)}
                className="min-h-[30px] px-2.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-[10px] cursor-pointer shrink-0"
              >
                Kuşağa Yedir
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const UniqueAccessoryView: React.FC<CrossoverCharacterTabProps> = ({ player, handlers }) => {
  const all = player.uniqueAccessories ?? [];
  const equippedIds = new Set(player.equippedUniqueIds ?? []);

  const countSame = (u: UniqueAccessoryItem) =>
    all.filter((x) => x.kind === u.kind && x.tier === u.tier).length;

  return (
    <div className="space-y-2.5 text-xs">
      <div className="bg-[#11151d] border border-purple-500/35 rounded-xl p-3 space-y-1">
        <div className="font-display font-bold text-purple-300 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <Gem className="w-4 h-4 shrink-0" /> Unique Takılar (Knight Online)
          </span>
          <div className="flex items-center gap-2">
            {all.some((u) => u.tier < 4 && countSame(u) >= 3 && player.gold >= getUniqueMergeCostGold(u.tier)) && (
              <button
                onClick={handlers.onMergeAllUniqueAccessories}
                className="min-h-[26px] px-2.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-sans font-bold text-[10px] cursor-pointer"
              >
                Tümünü Birleştir
              </button>
            )}
            <span className="text-[11px] font-mono-tabular text-amber-300 shrink-0">
              Takılı: {equippedIds.size}/{MAX_UNIQUE_EQUIPPED}
            </span>
          </div>
        </div>
        <p className="text-[11px] text-stone-400">
          Kaos Taşı, Monster Stone ve bosslardan Old Unique takı düşer. <strong>3x Old → Normal → +1 → +2 → +3</strong> olarak birleştir!
        </p>
      </div>

      {all.length === 0 ? (
        <div className="bg-[#11151d] border border-white/5 rounded-lg p-4 text-center text-[11px] text-stone-500">
          Henüz Unique takın yok. Özel Zindanlar&apos;dan <strong>Kaos Taşı</strong> veya <strong>Monster Stone</strong> ile avla!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[260px] overflow-y-auto pr-1">
          {all.map((u) => {
            const def = UNIQUE_ACCESSORY_DEFS[u.kind];
            const isEq = equippedIds.has(u.id);
            const canMerge = u.tier < 4 && countSame(u) >= 3 && player.gold >= getUniqueMergeCostGold(u.tier);
            const m = getUniqueTierMult(u.tier);
            return (
              <div
                key={u.id}
                className={`rounded-lg border p-2.5 space-y-1.5 text-[11px] ${
                  isEq ? 'bg-purple-950/25 border-purple-400/50' : 'bg-[#11151d] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold truncate" style={{ color: UNIQUE_TIER_COLORS[u.tier] }}>
                    {getUniqueAccessoryName(u)}
                  </span>
                  <span className="text-[10px] font-mono-tabular text-stone-400">
                    x{countSame(u)}
                  </span>
                </div>
                <div className="text-[10px] text-stone-300">
                  {def.desc} (x{m.toFixed(1)})
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => handlers.onEquipUniqueAccessory(u.id)}
                    className={`min-h-[28px] px-2.5 rounded text-[10px] font-bold cursor-pointer ${
                      isEq
                        ? 'bg-emerald-600 text-stone-950'
                        : 'bg-[#1d2330] text-stone-200 border border-white/10 hover:bg-[#2a3345]'
                    }`}
                  >
                    {isEq ? 'Takılı (Çıkar)' : 'Tak'}
                  </button>
                  {u.tier < 4 && (
                    <button
                      onClick={() => handlers.onMergeUniqueAccessory(u)}
                      disabled={!canMerge}
                      className="min-h-[28px] px-2.5 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 text-[10px] font-bold cursor-pointer"
                    >
                      3&apos;lü Birleştir ({getUniqueMergeCostGold(u.tier).toLocaleString('tr-TR')} A)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const CodexView: React.FC<{ player: PlayerProgress }> = ({ player }) => {
  const unlocked = player.unlockedAspects ?? {};
  const count = ASPECT_ORDER.filter((id) => (unlocked[id] ?? 0) > 0).length;
  return (
    <div className="space-y-2.5 text-xs">
      <div className="bg-[#11151d] border border-amber-500/35 rounded-xl p-3 space-y-1">
        <div className="font-display font-bold text-amber-300 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 shrink-0" /> Güç Kodeksi (Diablo 4 Aspect)
          </span>
          <span className="text-[11px] font-mono-tabular text-stone-300 shrink-0">
            {count}/{ASPECT_ORDER.length} Açık
          </span>
        </div>
        <p className="text-[11px] text-stone-400">
          Efsanevi/Mitik eşya parçaladığında veya düşürdüğünde yeni Aspect güçleri açılır ve kademesi (1→5) artar. Demirci → <strong>Kodeks</strong> sekmesinden eşyalarına mühürle!
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {ASPECT_ORDER.map((id) => {
          const def = ASPECT_DEFS[id];
          const tier = unlocked[id] ?? 0;
          const isOpen = tier > 0;
          return (
            <div
              key={id}
              className={`rounded-lg border p-2.5 text-[11px] ${
                isOpen
                  ? 'bg-[#11151d] border-amber-500/35'
                  : 'bg-[#0d1017] border-white/5 opacity-55'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold" style={{ color: isOpen ? def.color : '#64748b' }}>
                  {def.name}
                </span>
                <span className="text-[10px] font-mono-tabular text-amber-300">
                  {isOpen ? `K${tier} · %${getAspectPowerValue(id, tier)}` : 'Kilitli'}
                </span>
              </div>
              <div className="text-[10px] text-stone-400 mt-0.5">{def.desc}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

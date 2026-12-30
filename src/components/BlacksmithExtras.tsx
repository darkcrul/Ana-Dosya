import React from 'react';
import { ArrowRight, RefreshCw, ShoppingBag, Sparkles } from 'lucide-react';
import { ALL_EQUIP_SLOTS } from '../data/deepSystems';
import {
  getItemAbsorbXp,
  getSlotMasteryBonusPct,
  getSlotMasteryXpNeeded,
  MARKET_REFRESH_GOLD,
  MATERIAL_ALCHEMY_RECIPES,
  MAX_SLOT_MASTERY_LEVEL,
} from '../data/grandSystems';
import { MATERIAL_META, RARITY_META, SLOT_LABELS } from '../data/itemsAndStones';
import { PlayerProgress } from '../types/game';

interface BlacksmithExtrasProps {
  mode: 'mirror' | 'alchemy' | 'market';
  player: PlayerProgress;
  onAbsorbItem: (itemId: string) => void;
  onAbsorbAllItems: () => void;
  onTransmuteMaterial: (recipeId: string, times: number) => void;
  onBuyMarketOffer: (offerId: string) => void;
  onRefreshMarket: () => void;
}

export const BlacksmithExtras: React.FC<BlacksmithExtrasProps> = ({
  mode,
  player,
  onAbsorbItem,
  onAbsorbAllItems,
  onTransmuteMaterial,
  onBuyMarketOffer,
  onRefreshMarket,
}) => {
  if (mode === 'mirror') {
    const slotMastery = player.slotMastery ?? {};
    const absorbable = player.inventory.filter((it) => !it.locked);
    const bulkAbsorbCount = absorbable.filter(
      (it) => (slotMastery[it.slot]?.level ?? 0) < MAX_SLOT_MASTERY_LEVEL
    ).length;
    return (
      <div className="space-y-3">
        <div className="bg-[#11151d] border border-purple-500/35 rounded-xl p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-display text-sm font-bold text-purple-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Ruh Aynası (Kalıcı Yuva Ustalığı)
            </div>
            {bulkAbsorbCount > 0 && (
              <button
                onClick={onAbsorbAllItems}
                className="min-h-[32px] px-3 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-[11px] cursor-pointer"
              >
                Tümünü Özümse ({bulkAbsorbCount})
              </button>
            )}
          </div>
          <p className="text-[11px] text-stone-400">
            Çantandaki kilitsiz eşyaları özümseyerek o yuvayı kalıcı olarak güçlendir (takılı taşlar korunur). Yeni eşya taksan bile her seviye taban statüyü +3% artırır (maks. Sv.20 = +%60)!
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ALL_EQUIP_SLOTS.map((slot) => {
              const st = slotMastery[slot] ?? { level: 0, xp: 0 };
              const need = getSlotMasteryXpNeeded(st.level);
              const pct = st.level >= MAX_SLOT_MASTERY_LEVEL ? 100 : Math.min(100, (st.xp / need) * 100);
              return (
                <div key={slot} className="bg-[#0d1017] border border-white/10 rounded-lg p-2 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-stone-200 font-semibold truncate">{SLOT_LABELS[slot]}</span>
                    <span className="font-mono-tabular text-purple-300 font-bold">Sv.{st.level}</span>
                  </div>
                  <div className="text-[10px] font-mono-tabular text-emerald-400">
                    +%{getSlotMasteryBonusPct(st.level)} Yuva Gücü
                  </div>
                  <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
                    <div className="h-full bg-purple-500" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="text-[9px] font-mono-tabular text-stone-500">
                    {st.level >= MAX_SLOT_MASTERY_LEVEL ? 'MAKS' : `${st.xp}/${need} XP`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
          {absorbable.length === 0 ? (
            <div className="bg-[#11151d] border border-white/5 rounded-lg p-4 text-center text-xs text-stone-400">
              Çantanda özümsenebilecek kilitsiz eşya yok.
            </div>
          ) : (
            absorbable.map((it) => {
              const xpGain = getItemAbsorbXp(it);
              const curLv = slotMastery[it.slot]?.level ?? 0;
              const isMax = curLv >= MAX_SLOT_MASTERY_LEVEL;
              return (
                <div
                  key={it.id}
                  className="bg-[#11151d] border border-white/10 rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate" style={{ color: RARITY_META[it.rarity].color }}>
                      {it.name} {it.upgradeLevel > 0 ? `+${it.upgradeLevel}` : ''}
                    </div>
                    <div className="text-[10px] text-stone-400 font-mono-tabular">
                      {SLOT_LABELS[it.slot]} · Sv.{it.itemLevel} → +{xpGain} Ustalık XP
                    </div>
                  </div>
                  <button
                    onClick={() => onAbsorbItem(it.id)}
                    disabled={isMax}
                    className="min-h-[34px] px-3 rounded bg-purple-600 hover:bg-purple-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-white font-bold text-[11px] shrink-0 cursor-pointer"
                  >
                    {isMax ? 'MAKS' : 'Özümse'}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  if (mode === 'alchemy') {
    return (
      <div className="space-y-3">
        <div className="bg-[#11151d] border border-amber-500/30 rounded-xl p-3.5 text-xs space-y-1">
          <div className="font-display text-sm font-bold text-amber-300">
            Malzeme Simyası (Dönüştürme Masası)
          </div>
          <p className="text-[11px] text-stone-400">
            Biriken alt seviye malzemelerini üst kademe malzemelere ve Kader Özü’ne dönüştür.
          </p>
        </div>

        <div className="space-y-2">
          {MATERIAL_ALCHEMY_RECIPES.map((rec) => {
            const have = player.materials[rec.from] ?? 0;
            const maxTimes = Math.max(
              0,
              Math.floor(Math.min(have / rec.fromQty, player.gold / Math.max(1, rec.costGold)))
            );
            const can1 = maxTimes >= 1;
            const can5 = maxTimes >= 5;
            const toLabel =
              rec.to === 'astralEssence' ? 'Kader Özü' : MATERIAL_META[rec.to].label;
            return (
              <div
                key={rec.id}
                className="bg-[#11151d] border border-white/10 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="font-bold flex items-center gap-1.5" style={{ color: rec.color }}>
                    <span>{rec.fromQty} {MATERIAL_META[rec.from].label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>{rec.toQty} {toLabel}</span>
                  </div>
                  <div className="text-[10px] font-mono-tabular text-stone-400">
                    Mevcut: {have.toLocaleString('tr-TR')} · Maliyet: {rec.costGold.toLocaleString('tr-TR')} Altın
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => onTransmuteMaterial(rec.id, 1)}
                    disabled={!can1}
                    className="min-h-[34px] px-2.5 rounded bg-amber-600/25 hover:bg-amber-600/40 disabled:bg-[#1e2433] disabled:text-stone-500 border border-amber-500/40 text-amber-200 font-bold text-[11px] cursor-pointer"
                  >
                    x1
                  </button>
                  <button
                    onClick={() => onTransmuteMaterial(rec.id, 5)}
                    disabled={!can5}
                    className="min-h-[34px] px-2.5 rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-stone-200 border border-white/10 font-bold text-[11px] cursor-pointer"
                  >
                    x5
                  </button>
                  <button
                    onClick={() => onTransmuteMaterial(rec.id, maxTimes)}
                    disabled={!can1}
                    className="min-h-[34px] px-2.5 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                  >
                    MAKS{maxTimes > 0 ? ` (${maxTimes})` : ''}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Black Market
  const market = player.blackMarket;
  const offers = market?.offers ?? [];
  const minsLeft = market
    ? Math.max(0, Math.ceil((market.refreshesAt - Date.now()) / 60000))
    : 0;

  return (
    <div className="space-y-3">
      <div className="bg-[#11151d] border border-emerald-500/35 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div>
          <div className="font-display text-sm font-bold text-emerald-300 flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4" /> Kara Borsa (Gezgin Tüccar)
          </div>
          <div className="text-[11px] text-stone-400">
            Otomatik yenilenme: ~{minsLeft} dk · Fazla malzemelerle nadir fırsatlar yakala!
          </div>
        </div>
        <button
          onClick={onRefreshMarket}
          disabled={player.gold < MARKET_REFRESH_GOLD}
          className="min-h-[36px] px-3 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 border border-white/10 text-amber-300 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Yenile ({MARKET_REFRESH_GOLD.toLocaleString('tr-TR')} A)
        </button>
      </div>

      {offers.length === 0 ? (
        <div className="bg-[#11151d] border border-white/5 rounded-lg p-5 text-center text-xs text-stone-400">
          Stok henüz açılmadı. Yukarıdan Yenile butonuna basarak tüccarı çağırabilirsin.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {offers.map((of) => {
            const hasMat =
              !of.costMaterial ||
              (player.materials[of.costMaterial] ?? 0) >= (of.costMaterialQty ?? 0);
            const canBuy = !of.sold && player.gold >= of.costGold && hasMat;
            return (
              <div
                key={of.id}
                className={`rounded-lg border p-3 flex flex-col justify-between gap-2 text-xs ${
                  of.sold
                    ? 'bg-[#0d1017] border-white/5 opacity-55'
                    : 'bg-[#11151d] border-white/10'
                }`}
              >
                <div>
                  <div className="font-bold truncate" style={{ color: of.color }}>
                    {of.label}
                  </div>
                  <div className="text-[11px] text-stone-400 mt-0.5">{of.desc}</div>
                </div>
                <div className="text-[10px] font-mono-tabular flex flex-wrap gap-2 text-stone-300">
                  <span className={player.gold >= of.costGold ? 'text-amber-300' : 'text-rose-400'}>
                    {of.costGold.toLocaleString('tr-TR')} Altın
                  </span>
                  {of.costMaterial && of.costMaterialQty && (
                    <span className={hasMat ? 'text-sky-300' : 'text-rose-400'}>
                      {of.costMaterialQty} {MATERIAL_META[of.costMaterial].label}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => onBuyMarketOffer(of.id)}
                  disabled={!canBuy}
                  className="min-h-[34px] w-full rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                >
                  {of.sold ? 'Satıldı' : 'Satın Al'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

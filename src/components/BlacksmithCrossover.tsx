import React, { useState } from 'react';
import { BookOpen, RotateCcw, Sparkles } from 'lucide-react';
import {
  ASPECT_DEFS,
  ASPECT_IMPRINT_GOLD,
  ASPECT_IMPRINT_POWDER,
  ASPECT_ORDER,
  getAspectPowerValue,
  getMasterworkCost,
  getMasterworkCritColor,
  MASTERWORK_RESET_GOLD,
  MAX_MASTERWORK_LEVEL,
} from '../data/crossoverSystems';
import { ALL_EQUIP_SLOTS } from '../data/deepSystems';
import { RARITY_META, SLOT_LABELS, STAT_LABELS } from '../data/itemsAndStones';
import { AspectId, ComputedStats, Item, PlayerProgress } from '../types/game';
import { MW_FAILSTACK_THRESHOLD } from '../data/legendarySystems';
import { getEffectiveAffixValue } from '../utils/statsEngine';

interface BlacksmithCrossoverProps {
  mode: 'masterwork' | 'imprint';
  player: PlayerProgress;
  stats?: ComputedStats;
  onMasterworkItem: (itemId: string, max?: boolean) => void;
  onResetMasterwork: (itemId: string) => void;
  onGuaranteedMwCrit?: (itemId: string, affixId: string) => void;
  onImprintAspect: (itemId: string, aspectId: AspectId) => void;
}

export const BlacksmithCrossover: React.FC<BlacksmithCrossoverProps> = ({
  mode,
  player,
  stats,
  onMasterworkItem,
  onResetMasterwork,
  onGuaranteedMwCrit,
  onImprintAspect,
}) => {
  const allItems: Array<{ item: Item; equipped: boolean }> = [
    ...ALL_EQUIP_SLOTS.map((s) => player.equipment[s])
      .filter((x): x is Item => x !== null)
      .map((item) => ({ item, equipped: true })),
    ...player.inventory.map((item) => ({ item, equipped: false })),
  ];

  const [selectedId, setSelectedId] = useState<string | null>(allItems[0]?.item.id ?? null);
  const [selectedAspect, setSelectedAspect] = useState<AspectId | null>(null);
  const selItem = (allItems.find((x) => x.item.id === selectedId) ?? allItems[0])?.item ?? null;

  if (mode === 'masterwork') {
    const mw = selItem?.masterworkLevel ?? 0;
    const cost = getMasterworkCost(mw);
    const canMw =
      Boolean(selItem) &&
      mw < MAX_MASTERWORK_LEVEL &&
      player.gold >= cost.gold &&
      player.materials.enchantPowder >= cost.enchantPowder &&
      player.materials.arcaneDust >= cost.arcaneDust &&
      player.materials.ancientFragment >= cost.ancientFragment;
    const nextIsCrit = mw === 3 || mw === 7 || mw === 11;

    return (
      <div className="space-y-3 text-xs">
        <div className="bg-[#11151d] border border-orange-500/35 rounded-xl p-3 space-y-1">
          <div className="font-display font-bold text-orange-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Masterworking (Diablo 4 · 12 Kademe)
          </div>
          <p className="text-[11px] text-stone-400">
            Her kademe tüm efsunları +%5 güçlendirir. <strong>4, 8 ve 12. kademede</strong> rastgele TEK bir efsun <strong>+%25 Kritik</strong> patlar (Mavi → Sarı → Turuncu)!
          </p>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[175px] overflow-y-auto pr-1">
            {allItems.map(({ item, equipped }) => (
              <button
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`w-full min-w-0 text-left p-2 rounded-lg border cursor-pointer ${
                  selItem?.id === item.id
                    ? 'bg-[#1c2333] border-orange-400'
                    : 'bg-[#11151d] border-white/10 hover:bg-[#171c27]'
                }`}
              >
                <div className="font-semibold truncate" style={{ color: RARITY_META[item.rarity].color }}>
                  {item.name} {item.upgradeLevel > 0 ? `+${item.upgradeLevel}` : ''}
                </div>
                <div className="text-[10px] text-stone-400 flex items-center justify-between gap-1">
                  <span className="truncate">{SLOT_LABELS[item.slot]} {equipped ? '(Takılı)' : ''}</span>
                  <span className="font-mono-tabular text-orange-300 shrink-0">Mw {item.masterworkLevel ?? 0}/12</span>
                </div>
              </button>
            ))}
          </div>

          <div className="bg-[#11151d] border border-white/10 rounded-xl p-3 space-y-3">
            {selItem ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate" style={{ color: RARITY_META[selItem.rarity].color }}>
                      {selItem.name}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-orange-300 flex flex-wrap items-center gap-x-2">
                      <span>Ustalık: {mw} / {MAX_MASTERWORK_LEVEL}</span>
                      {nextIsCrit && (
                        <span className="text-amber-300 font-bold">
                          · Sonraki Adım CRİT (+%25)!
                        </span>
                      )}
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${
                          (player.legendary?.mwFailstack ?? 0) >= MW_FAILSTACK_THRESHOLD
                            ? 'bg-emerald-950/70 border-emerald-400/60 text-emerald-300'
                            : 'bg-[#171c27] border-white/10 text-stone-300'
                        }`}
                        title="Her Ustalık sıfırlamasında +1 Failstack birikir. 5 olunca istediğin efsuna kesin Crit basabilirsin!"
                      >
                        Failstack: {player.legendary?.mwFailstack ?? 0}/{MW_FAILSTACK_THRESHOLD}
                      </span>
                    </div>
                  </div>
                  {mw > 0 && (
                    <button
                      onClick={() => onResetMasterwork(selItem.id)}
                      disabled={player.gold < MASTERWORK_RESET_GOLD}
                      className="min-h-[32px] px-2.5 rounded bg-[#1d2330] hover:bg-rose-950/50 disabled:opacity-35 text-rose-300 border border-rose-500/30 text-[10px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" /> Sıfırla ({MASTERWORK_RESET_GOLD.toLocaleString('tr-TR')} A)
                    </button>
                  )}
                </div>

                <div className="space-y-1">
                  {selItem.affixes.map((afx) => {
                    const crits = selItem.masterworkCrits?.[afx.id] ?? 0;
                    const critColor = getMasterworkCritColor(crits);
                    const effVal = getEffectiveAffixValue(afx, selItem);
                    const isAdHero = stats ? stats.attackPower > stats.skillPower * 1.4 : false;
                    const isWastedCrit =
                      crits > 0 &&
                      ((afx.stat === 'skillDamagePct' && isAdHero) ||
                        (afx.stat === 'lifestealPct' && (stats?.lifestealPct ?? 0) >= 35));
                    return (
                      <div
                        key={afx.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#0d1017] border text-[11px]"
                        style={{
                          borderColor: isWastedCrit
                            ? 'rgba(244,63,94,0.65)'
                            : crits > 0
                            ? critColor
                            : 'rgba(255,255,255,0.06)',
                        }}
                      >
                        <span className="text-stone-200 flex flex-wrap items-center gap-1 min-w-0">
                          {afx.isGreater && <span className="text-amber-300 font-bold">★</span>}
                          <span>{STAT_LABELS[afx.stat].label}</span>
                          {crits > 0 && (
                            <span className="font-mono-tabular font-bold text-[10px]" style={{ color: critColor }}>
                              (CRIT x{crits})
                            </span>
                          )}
                          {isWastedCrit && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-950/70 border border-rose-500/45 text-rose-300">
                              İsraf
                            </span>
                          )}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {onGuaranteedMwCrit &&
                            (player.legendary?.mwFailstack ?? 0) >= MW_FAILSTACK_THRESHOLD && (
                              <button
                                type="button"
                                onClick={() => onGuaranteedMwCrit(selItem.id, afx.id)}
                                className="px-1.5 py-0.5 rounded bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-[9px] cursor-pointer whitespace-nowrap"
                                title="5 Failstack harcayarak bu efsuna kesin +1 MW Crit bas!"
                              >
                                Kesin Crit (-5)
                              </button>
                            )}
                          <span className="font-mono-tabular font-bold text-amber-200">
                            +{effVal}{STAT_LABELS[afx.stat].suffix}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="text-[11px] font-mono-tabular flex flex-wrap gap-3 text-stone-300">
                  <span className={player.gold >= cost.gold ? 'text-amber-300' : 'text-rose-400'}>
                    {cost.gold.toLocaleString('tr-TR')} Altın
                  </span>
                  <span className={player.materials.enchantPowder >= cost.enchantPowder ? 'text-amber-200' : 'text-rose-400'}>
                    {cost.enchantPowder} Efsun Tozu
                  </span>
                  <span className={player.materials.arcaneDust >= cost.arcaneDust ? 'text-sky-300' : 'text-rose-400'}>
                    {cost.arcaneDust} Büyü Özü
                  </span>
                  {cost.ancientFragment > 0 && (
                    <span className={player.materials.ancientFragment >= cost.ancientFragment ? 'text-orange-300' : 'text-rose-400'}>
                      {cost.ancientFragment} Kadim Parça
                    </span>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => onMasterworkItem(selItem.id)}
                    disabled={!canMw}
                    className="flex-1 min-h-[42px] rounded-lg bg-orange-600/25 hover:bg-orange-600/40 disabled:bg-[#1e2433] disabled:text-stone-500 border border-orange-500/40 text-orange-200 font-bold text-xs cursor-pointer"
                  >
                    {mw >= MAX_MASTERWORK_LEVEL ? 'Maksimum Ustalık (12/12)' : `Ustalık Geliştir (→ ${mw + 1}/12)`}
                  </button>
                  {mw < MAX_MASTERWORK_LEVEL && (
                    <button
                      onClick={() => onMasterworkItem(selItem.id, true)}
                      disabled={!canMw}
                      className="min-h-[42px] px-4 rounded-lg bg-orange-500 hover:bg-orange-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer shrink-0"
                    >
                      MAKS (→12)
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="text-stone-500 text-center py-6">Eşya seç.</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Aspect Imprint Mode
  const unlockedIds = ASPECT_ORDER.filter((id) => (player.unlockedAspects?.[id] ?? 0) > 0);
  const chosenAsp = selectedAspect && unlockedIds.includes(selectedAspect) ? selectedAspect : unlockedIds[0] ?? null;
  const canImprint =
    Boolean(selItem) &&
    Boolean(chosenAsp) &&
    player.gold >= ASPECT_IMPRINT_GOLD &&
    player.materials.enchantPowder >= ASPECT_IMPRINT_POWDER;

  return (
    <div className="space-y-3 text-xs">
      <div className="bg-[#11151d] border border-amber-500/35 rounded-xl p-3 space-y-1">
        <div className="font-display font-bold text-amber-300 flex items-center gap-1.5">
          <BookOpen className="w-4 h-4" /> Güç Kodeksi Mühürleme (Aspect Imprint)
        </div>
        <p className="text-[11px] text-stone-400">
          Açtığın Aspect güçlerinden birini seçtiğin eşyaya kalıcı mühürle! Maliyet:{' '}
          <strong className="text-amber-300">{ASPECT_IMPRINT_GOLD.toLocaleString('tr-TR')} Altın</strong> +{' '}
          <strong className="text-amber-200">{ASPECT_IMPRINT_POWDER} Efsun Tozu</strong>.
        </p>
      </div>

      {unlockedIds.length === 0 ? (
        <div className="bg-[#11151d] border border-white/10 rounded-lg p-5 text-center text-stone-400">
          Henüz açık Aspect yok. Efsanevi veya Mitik eşya düşürerek / parçalayarak Güç Kodeksi&apos;ni doldur!
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[170px] overflow-y-auto pr-1">
            {allItems.map(({ item, equipped }) => (
              <button
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`w-full min-w-0 text-left p-2 rounded-lg border cursor-pointer ${
                  selItem?.id === item.id
                    ? 'bg-[#1c2333] border-amber-400'
                    : 'bg-[#11151d] border-white/10 hover:bg-[#171c27]'
                }`}
              >
                <div className="font-semibold truncate" style={{ color: RARITY_META[item.rarity].color }}>
                  {item.name}
                </div>
                <div className="text-[10px] text-stone-400 flex items-center justify-between gap-1">
                  <span className="truncate">{SLOT_LABELS[item.slot]} {equipped ? '(Takılı)' : ''}</span>
                  {item.imprintedAspect && (
                    <span className="truncate" style={{ color: ASPECT_DEFS[item.imprintedAspect].color }}>
                      {ASPECT_DEFS[item.imprintedAspect].name}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[240px] overflow-y-auto pr-1">
              {[...unlockedIds]
                .sort((a, b) => {
                  const priority = (id: AspectId) => {
                    if (id === 'boss_executioner') return 0;
                    if (id === 'dragon_heart' || id === 'fury_surge' || id === 'storm_call') return 1;
                    if (id === 'immortal_aegis') return 2;
                    if (id === 'vampire_night' && (stats?.lifestealPct ?? 0) >= 35) return 9;
                    return 4;
                  };
                  return priority(a) - priority(b);
                })
                .map((aspId) => {
                  const def = ASPECT_DEFS[aspId];
                  const tier = player.unlockedAspects?.[aspId] ?? 1;
                  const active = chosenAsp === aspId;
                  const isBoss = aspId === 'boss_executioner';
                  const isRec =
                    aspId === 'dragon_heart' ||
                    aspId === 'fury_surge' ||
                    aspId === 'storm_call' ||
                    aspId === 'immortal_aegis';
                  const isVampWaste = aspId === 'vampire_night' && (stats?.lifestealPct ?? 0) >= 35;
                  return (
                    <button
                      key={aspId}
                      onClick={() => setSelectedAspect(aspId)}
                      className={`text-left p-2.5 rounded-lg border cursor-pointer min-w-0 ${
                        active ? 'bg-amber-950/35 border-amber-400' : 'bg-[#11151d] border-white/10'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-bold">
                        <span className="truncate flex items-center gap-1" style={{ color: def.color }}>
                          <span className="truncate">{def.name}</span>
                          {isBoss && (
                            <span className="text-[9px] px-1 py-0.5 rounded bg-rose-950/70 border border-rose-500/45 text-rose-300 shrink-0">
                              Boss
                            </span>
                          )}
                          {!isBoss && isRec && (
                            <span className="text-[9px] px-1 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 shrink-0">
                              Önerilen
                            </span>
                          )}
                          {isVampWaste && (
                            <span className="text-[9px] px-1 py-0.5 rounded bg-amber-950/70 border border-amber-500/45 text-amber-300 shrink-0">
                              Tavan %35
                            </span>
                          )}
                        </span>
                        <span className="font-mono-tabular text-amber-300 shrink-0">K{tier} · %{getAspectPowerValue(aspId, tier)}</span>
                      </div>
                      <div className="text-[10px] text-stone-400 mt-0.5">{def.desc}</div>
                    </button>
                  );
                })}
            </div>
            <button
              onClick={() => selItem && chosenAsp && onImprintAspect(selItem.id, chosenAsp)}
              disabled={!canImprint}
              className="w-full min-h-[42px] rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
            >
              Aspect&apos;i Mühürle
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

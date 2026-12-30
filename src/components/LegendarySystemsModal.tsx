import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Crown,
  Gem,
  PawPrint,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import {
  ABILITY_STONE_FACET_GOLD,
  ABILITY_STONE_FACET_POWDER,
  ABILITY_STONE_NEW_GOLD,
  ABILITY_STONE_NEW_POWDER,
  ATLAS_NODES,
  countStoneSuccess,
  ensureLegendaryState,
  getAbilityStoneBonuses,
  getAtlasUpgradeCost,
  getRelicStageDef,
  isLegionLinkEligible,
  JOURNAL_MILESTONES,
  LEGION_LINK_DEFS,
  LegendaryTab,
  MW_FAILSTACK_THRESHOLD,
  PET_EVO_DEFS,
  PET_ROLE_DEFS,
  PetRoleId,
  RELIC_STAGES,
} from '../data/legendarySystems';
import { formatBigNum } from '../data/v5Systems';
import { PlayerProgress } from '../types/game';

interface LegendarySystemsModalProps {
  open: boolean;
  tab: LegendaryTab;
  player: PlayerProgress;
  onClose: () => void;
  onChangeTab: (tab: LegendaryTab) => void;
  onNewAbilityStone: () => void;
  onFacetStone: (row: 'row1' | 'row2' | 'curse') => void;
  onEquipFacetedStone: () => void;
  onUpgradeAtlasNode: (nodeId: string) => void;
  onEvolveRelic: () => void;
  onToggleRelicGlow: () => void;
  onSelectPetRole: (role: PetRoleId) => void;
  onEvolvePet: () => void;
  onClaimLegionLink: (linkId: string) => void;
  onClaimJournal: (milestoneId: string) => void;
}

const TABS: Array<{ id: LegendaryTab; label: string; icon: React.ReactNode }> = [
  { id: 'stone', label: 'Taş Oyma', icon: <Gem className="w-3.5 h-3.5" /> },
  { id: 'atlas', label: 'Zindan Atlası', icon: <Compass className="w-3.5 h-3.5" /> },
  { id: 'relic_pet', label: 'Relic & Pet', icon: <Swords className="w-3.5 h-3.5" /> },
  { id: 'legion', label: 'Legion Bağı', icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'journal', label: 'Günlük', icon: <BookOpen className="w-3.5 h-3.5" /> },
];

export const LegendarySystemsModal: React.FC<LegendarySystemsModalProps> = ({
  open,
  tab,
  player,
  onClose,
  onChangeTab,
  onNewAbilityStone,
  onFacetStone,
  onEquipFacetedStone,
  onUpgradeAtlasNode,
  onEvolveRelic,
  onToggleRelicGlow,
  onSelectPetRole,
  onEvolvePet,
  onClaimLegionLink,
  onClaimJournal,
}) => {
  if (!open) return null;

  const leg = ensureLegendaryState(player);
  const astral = player.astralEssence ?? 0;
  const soul = player.ascension?.soulEssence ?? 0;
  const dust = player.materials.arcaneDust ?? 0;
  const frag = player.materials.ancientFragment ?? 0;

  const readyJournalCount = JOURNAL_MILESTONES.filter(
    (m) => !leg.claimedJournalIds.includes(m.id) && m.check(player, leg)
  ).length;
  const readyLinkCount = LEGION_LINK_DEFS.filter(
    (l) => !leg.claimedLinks.includes(l.id) && isLegionLinkEligible(player, l)
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92dvh] bg-[#0d111a] border border-amber-500/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-3 sm:px-4 py-2 sm:py-3 border-b border-white/10 bg-[#121725] flex items-center justify-between gap-2 sm:gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-lg font-bold text-amber-200 flex items-center gap-1.5 sm:gap-2 truncate">
              <Crown className="w-4 h-4 text-amber-400 shrink-0" />
              Efsanevi Sistemler (5&apos;li Paket)
            </h2>
            <div className="text-[11px] text-stone-400 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono-tabular">
              <span className="text-amber-300">Altın: {formatBigNum(player.gold)}</span>
              <span className="text-fuchsia-300">Kader Özü: {astral.toLocaleString('tr-TR')}</span>
              <span className="text-cyan-300">Ruh Özü: {soul.toLocaleString('tr-TR')}</span>
              <span className="text-emerald-300">Failstack: {leg.mwFailstack}/{MW_FAILSTACK_THRESHOLD}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] rounded-lg bg-[#1c2333] hover:bg-[#283147] text-stone-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-2.5 sm:px-3 py-1.5 sm:py-2 border-b border-white/10 bg-[#0f1420] flex overflow-x-auto no-scrollbar gap-1.5">
          {TABS.map((t) => {
            const active = tab === t.id;
            const badge =
              t.id === 'journal'
                ? readyJournalCount
                : t.id === 'legion'
                ? readyLinkCount
                : 0;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTab(t.id)}
                className={`min-h-[34px] px-2.5 sm:px-3 py-1 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-[#171c29] border-white/10 text-stone-400 hover:text-stone-200'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                {badge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-stone-950 text-[9px] font-bold leading-none">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-2.5 sm:p-4 overflow-y-auto overscroll-contain flex-1 space-y-2.5 sm:space-y-3 text-xs">
          {/* TAB 1: LOST ARK ABILITY STONE */}
          {tab === 'stone' && (() => {
            const active = leg.activeStone;
            const eq = leg.equippedStone;
            const eqBonus = getAbilityStoneBonuses(eq);
            const canNew =
              player.gold >= ABILITY_STONE_NEW_GOLD &&
              player.materials.enchantPowder >= ABILITY_STONE_NEW_POWDER;
            const canFacet =
              player.gold >= ABILITY_STONE_FACET_GOLD &&
              player.materials.enchantPowder >= ABILITY_STONE_FACET_POWDER;

            const renderRow = (
              key: 'row1' | 'row2' | 'curse',
              titleColor: string,
              pipColor: string
            ) => {
              if (!active) return null;
              const row = active[key];
              const succ = countStoneSuccess(row);
              const done = row.slots.every((s) => s !== null);
              return (
                <div className="rounded-xl border border-white/10 bg-[#121725] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold truncate" style={{ color: titleColor }}>
                        {row.label}
                      </span>
                      <span className="font-mono-tabular font-bold text-[11px] text-stone-200 shrink-0">
                        {succ}/10
                        {key !== 'curse' && succ >= 7 && (
                          <span className="ml-1 text-amber-300">
                            {succ >= 9 ? '★9+' : '★7+'}
                          </span>
                        )}
                        {key === 'curse' && succ >= 5 && (
                          <span className="ml-1 text-rose-400">Aktif Ceza!</span>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {row.slots.map((s, idx) => (
                        <div
                          key={idx}
                          className="w-5 h-5 rounded-sm rotate-45 border flex items-center justify-center m-0.5"
                          style={{
                            borderColor: s === true ? pipColor : s === false ? '#475569' : 'rgba(255,255,255,0.16)',
                            backgroundColor: s === true ? pipColor : s === false ? '#1e293b' : '#0b0f18',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={done || !canFacet}
                    onClick={() => onFacetStone(key)}
                    className={`min-h-[40px] px-3.5 rounded-lg font-bold text-[11px] cursor-pointer shrink-0 border ${
                      done
                        ? 'bg-[#171c27] border-white/10 text-stone-500'
                        : key === 'curse'
                        ? 'bg-rose-950/60 hover:bg-rose-900/60 border-rose-500/45 text-rose-200 disabled:opacity-40'
                        : 'bg-sky-600/25 hover:bg-sky-600/40 border-sky-400/50 text-sky-200 disabled:opacity-40'
                    }`}
                  >
                    {done ? 'Bitti' : `Oy (%${active.probPct})`}
                  </button>
                </div>
              );
            };

            return (
              <div className="space-y-3">
                <div className="rounded-xl border border-sky-500/35 bg-[#111521] p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="font-display font-bold text-sky-300">
                      Lost Ark Yetenek Taşı Oyma (Ability Stone)
                    </div>
                    <p className="text-[11px] text-stone-400">
                      Başarınca şans <strong>-%10</strong> düşer, başarısızlıkta <strong>+%10</strong> artar (%25–%75). İyi satırlarda 7+/9+ ekstra rezonans verir; lanet sadece <strong>5+</strong> olursa ceza uygular!
                    </p>
                  </div>
                  <div className="text-right font-mono-tabular text-[11px]">
                    <div className="text-amber-300">Rekor: {leg.bestStoneScore}/20</div>
                    <div className="text-stone-400">Oyulan: {leg.stonesFaceted}</div>
                  </div>
                </div>

                {/* Currently Equipped Stone */}
                <div className="rounded-xl border border-amber-500/30 bg-[#121723] p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-amber-300">
                      Takılı Taş: {eq ? `${eq.name} (${countStoneSuccess(eq.row1)}/${countStoneSuccess(eq.row2)} · Lanet ${countStoneSuccess(eq.curse)})` : 'Henüz takılı değil'}
                    </div>
                    <div className="text-[10px] text-stone-300 font-mono-tabular flex flex-wrap gap-2 mt-0.5">
                      {eqBonus.atkPct !== 0 && <span>Saldırı {eqBonus.atkPct > 0 ? `+${eqBonus.atkPct}` : eqBonus.atkPct}%</span>}
                      {eqBonus.bossDmgPct !== 0 && <span>Boss +{eqBonus.bossDmgPct}%</span>}
                      {eqBonus.critDmg !== 0 && <span>Krit +{eqBonus.critDmg}%</span>}
                      {eqBonus.hpPct !== 0 && <span>Can +{eqBonus.hpPct}%</span>}
                      {eqBonus.armorPct !== 0 && <span>Zırh {eqBonus.armorPct > 0 ? `+${eqBonus.armorPct}` : eqBonus.armorPct}%</span>}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canNew}
                    onClick={onNewAbilityStone}
                    className="min-h-[38px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                  >
                    Yeni Taş Al ({formatBigNum(ABILITY_STONE_NEW_GOLD)} A · {ABILITY_STONE_NEW_POWDER} Toz)
                  </button>
                </div>

                {active ? (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-stone-200">Tezgâh: {active.name}</span>
                      <span className="font-mono-tabular text-sky-300">
                        Oyma maliyeti: {formatBigNum(ABILITY_STONE_FACET_GOLD)} Altın + {ABILITY_STONE_FACET_POWDER} Toz · Şans %{active.probPct}
                      </span>
                    </div>
                    {renderRow('row1', '#38bdf8', '#38bdf8')}
                    {renderRow('row2', '#34d399', '#34d399')}
                    {renderRow('curse', '#f43f5e', '#f43f5e')}

                    <button
                      type="button"
                      onClick={onEquipFacetedStone}
                      className="w-full min-h-[42px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs cursor-pointer"
                    >
                      Bu Taşı Kuşan ({countStoneSuccess(active.row1)}/{countStoneSuccess(active.row2)} · Lanet {countStoneSuccess(active.curse)})
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-stone-400">
                    Başlamak için yukarıdan <strong>Yeni Taş Al</strong> düğmesine tıkla!
                  </div>
                )}
              </div>
            );
          })()}

          {/* TAB 2: POE DUNGEON ATLAS */}
          {tab === 'atlas' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-purple-500/35 bg-[#111521] p-3 space-y-1">
                <div className="font-display font-bold text-purple-300">
                  Path of Exile — Zindan Atlas Ağacı
                </div>
                <p className="text-[11px] text-stone-400">
                  Biriken <strong>Kader Özü</strong> ve <strong>Ruh Özü</strong> ile kendi zindan drop kurallarını ve boss ödüllerini kalıcı olarak şekillendir!
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ATLAS_NODES.map((node) => {
                  const rank = leg.atlasNodes[node.id] ?? 0;
                  const isMax = rank >= node.maxRank;
                  const cost = getAtlasUpgradeCost(node, rank);
                  const canBuy = !isMax && astral >= cost.astral && soul >= cost.soul;
                  return (
                    <div
                      key={node.id}
                      className="rounded-xl border bg-[#121725] p-3 flex flex-col justify-between gap-2.5"
                      style={{ borderColor: rank > 0 ? `${node.color}66` : 'rgba(255,255,255,0.1)' }}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm" style={{ color: node.color }}>
                            {node.name}
                          </span>
                          <span className="font-mono-tabular text-[11px] text-stone-300">
                            {rank}/{node.maxRank}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-400">{node.desc}</p>
                        <div className="text-[10px] font-semibold text-amber-200">
                          Her kademe: {node.effectPerRank}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="text-[10px] font-mono-tabular text-stone-300">
                          {isMax ? (
                            <span className="text-emerald-300 font-bold">MAKSİMUM</span>
                          ) : (
                            <>
                              <span className={astral >= cost.astral ? 'text-fuchsia-300' : 'text-rose-400'}>
                                {cost.astral} Kader
                              </span>
                              {' · '}
                              <span className={soul >= cost.soul ? 'text-cyan-300' : 'text-rose-400'}>
                                {cost.soul} Ruh
                              </span>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onUpgradeAtlasNode(node.id)}
                          className="min-h-[34px] px-3 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                        >
                          {isMax ? 'Tamam' : 'Yükselt'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: RELIC WEAPON & PET ROLE/EVOLUTION */}
          {tab === 'relic_pet' && (() => {
            const curRelic = getRelicStageDef(leg.relicStage);
            const nextRelic = RELIC_STAGES[leg.relicStage + 1] ?? null;
            const canEvolveRelic =
              Boolean(nextRelic) &&
              leg.relicKills >= nextRelic!.reqKills &&
              leg.relicBossKills >= nextRelic!.reqBossKills &&
              dust >= nextRelic!.costDust &&
              frag >= nextRelic!.costFragments;

            const curEvo = PET_EVO_DEFS[leg.petEvoTier];
            const nextEvo = PET_EVO_DEFS[leg.petEvoTier + 1] ?? null;
            const canEvolvePet =
              Boolean(nextEvo) &&
              soul >= nextEvo!.costSoul &&
              frag >= nextEvo!.costFragments;

            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Relic Weapon */}
                <div className="rounded-xl border border-amber-500/35 bg-[#121725] p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-display font-bold text-sm" style={{ color: curRelic.color }}>
                        Relic Silah: {curRelic.name}
                      </div>
                      <div className="text-[11px] text-stone-400">
                        Kademe {leg.relicStage}/5 · Arenadaki silah halesini dönüştürür!
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleRelicGlow}
                      className={`px-2 py-1 rounded border text-[10px] font-bold cursor-pointer ${
                        leg.relicActiveGlow
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-[#171c27] border-white/10 text-stone-400'
                      }`}
                    >
                      {leg.relicActiveGlow ? 'Görünüm: Açık' : 'Görünüm: Kapalı'}
                    </button>
                  </div>

                  <div className="text-[11px] font-mono-tabular bg-[#0b0f18] border border-white/10 rounded-lg p-2.5 space-y-1">
                    <div className="text-amber-200">
                      Mevcut Bonus: +{curRelic.atkPct}% Saldırı · +{curRelic.bossDmgPct}% Boss · +{curRelic.critDmg}% Krit
                    </div>
                    <div className="text-stone-300">
                      İlerleme: {leg.relicKills.toLocaleString('tr-TR')} Düşman · {leg.relicBossKills.toLocaleString('tr-TR')} Boss
                    </div>
                  </div>

                  {nextRelic ? (
                    <div className="space-y-2">
                      <div className="text-[11px] font-mono-tabular text-stone-300 space-y-0.5">
                        <div className="font-bold" style={{ color: nextRelic.color }}>
                          Sonraki: {nextRelic.name} (+{nextRelic.atkPct}% Sald · +{nextRelic.bossDmgPct}% Boss)
                        </div>
                        <div>
                          Şart: {leg.relicKills}/{nextRelic.reqKills} Leş · {leg.relicBossKills}/{nextRelic.reqBossKills} Boss
                        </div>
                        <div>
                          Maliyet:{' '}
                          <span className={dust >= nextRelic.costDust ? 'text-sky-300' : 'text-rose-400'}>
                            {formatBigNum(nextRelic.costDust)} Büyü Özü
                          </span>
                          {' · '}
                          <span className={frag >= nextRelic.costFragments ? 'text-orange-300' : 'text-rose-400'}>
                            {formatBigNum(nextRelic.costFragments)} Kadim Parça
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canEvolveRelic}
                        onClick={onEvolveRelic}
                        className="w-full min-h-[40px] rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Relic&apos;i Evrimleştir
                      </button>
                    </div>
                  ) : (
                    <div className="text-emerald-300 font-bold text-center py-2">
                      Sonsuz Relic zirvesine ulaşıldı!
                    </div>
                  )}
                </div>

                {/* Pet Role & Evolution */}
                <div className="rounded-xl border border-emerald-500/35 bg-[#121725] p-3.5 space-y-3">
                  <div>
                    <div className="font-display font-bold text-sm text-emerald-300 flex items-center gap-1.5">
                      <PawPrint className="w-4 h-4" /> Pet Rolü &amp; Görsel Evrim ({curEvo.name})
                    </div>
                    <div className="text-[11px] text-stone-400">
                      Rol seçimi savaşta gerçek destek verir; evrim peti büyütür ve arenada hâle ekler!
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    {(['dps', 'tank', 'healer'] as PetRoleId[]).map((rId) => {
                      const def = PET_ROLE_DEFS[rId];
                      const active = leg.petRole === rId;
                      return (
                        <button
                          key={rId}
                          type="button"
                          onClick={() => onSelectPetRole(rId)}
                          className={`text-left p-2.5 rounded-lg border cursor-pointer ${
                            active ? 'bg-[#1a2234]' : 'bg-[#0e121c] border-white/10 hover:bg-[#151b29]'
                          }`}
                          style={active ? { borderColor: def.color } : undefined}
                        >
                          <div className="font-bold text-[11px]" style={{ color: def.color }}>
                            {def.name} {active ? '(Aktif)' : ''}
                          </div>
                          <div className="text-[10px] text-stone-400">{def.desc}</div>
                        </button>
                      );
                    })}
                  </div>

                  {nextEvo ? (
                    <div className="space-y-2 pt-1">
                      <div className="text-[11px] font-mono-tabular text-stone-300">
                        Evrim → <strong className="text-amber-300">{nextEvo.name}</strong> (x{nextEvo.bonusMult} rol bonusu) ·{' '}
                        <span className={soul >= nextEvo.costSoul ? 'text-cyan-300' : 'text-rose-400'}>
                          {nextEvo.costSoul} Ruh Özü
                        </span>
                        {' · '}
                        <span className={frag >= nextEvo.costFragments ? 'text-orange-300' : 'text-rose-400'}>
                          {formatBigNum(nextEvo.costFragments)} Parça
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={!canEvolvePet}
                        onClick={onEvolvePet}
                        className="w-full min-h-[40px] rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                      >
                        Peti Evrimleştir ({curEvo.name} → {nextEvo.name})
                      </button>
                    </div>
                  ) : (
                    <div className="text-emerald-300 font-bold text-center py-1">
                      Kadim Evrim tamamlandı!
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* TAB 4: MAPLESTORY LEGION / LINK SYNERGY */}
          {tab === 'legion' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-cyan-500/35 bg-[#111521] p-3 space-y-1">
                <div className="font-display font-bold text-cyan-300">
                  MapleStory — Legion &amp; Sınıf Bağı (Link Skills)
                </div>
                <p className="text-[11px] text-stone-400">
                  Ana sınıfın, grup üyelerin (Sv.10+) veya miras puanların üzerinden her sınıfın kalıcı Link bonusunu aktif et! ({leg.claimedLinks.length}/{LEGION_LINK_DEFS.length})
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {LEGION_LINK_DEFS.map((link) => {
                  const claimed = leg.claimedLinks.includes(link.id);
                  const eligible = isLegionLinkEligible(player, link);
                  return (
                    <div
                      key={link.id}
                      className="rounded-xl border bg-[#121725] p-3 flex items-center justify-between gap-2.5"
                      style={{ borderColor: claimed ? `${link.color}77` : 'rgba(255,255,255,0.1)' }}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-xs" style={{ color: link.color }}>
                          {link.name}
                        </div>
                        <div className="text-[11px] text-stone-200">{link.desc}</div>
                        {!eligible && (
                          <div className="text-[10px] text-stone-500">
                            Gereksinim: Grubuna bu sınıftan üye al ve Sv.{link.reqPartyLevel}+ yap.
                          </div>
                        )}
                      </div>
                      {claimed ? (
                        <span className="px-2 py-1 rounded bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-bold text-[10px] shrink-0 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Aktif
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!eligible}
                          onClick={() => onClaimLegionLink(link.id)}
                          className="min-h-[34px] px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer shrink-0"
                        >
                          Bağı Aç
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: BDO ADVENTURE JOURNAL */}
          {tab === 'journal' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-500/35 bg-[#111521] p-3 space-y-1">
                <div className="font-display font-bold text-amber-300">
                  BDO — Macera Günlüğü ({leg.claimedJournalIds.length}/{JOURNAL_MILESTONES.length})
                </div>
                <p className="text-[11px] text-stone-400">
                  Tamamladığın her kilometre taşı karakterine kalıcı stat kazandırır.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {JOURNAL_MILESTONES.map((jm) => {
                  const claimed = leg.claimedJournalIds.includes(jm.id);
                  const ready = !claimed && jm.check(player, leg);
                  return (
                    <div
                      key={jm.id}
                      className={`rounded-xl border p-3 flex items-center justify-between gap-2.5 ${
                        claimed
                          ? 'bg-emerald-950/20 border-emerald-500/35'
                          : ready
                          ? 'bg-amber-950/25 border-amber-400/60'
                          : 'bg-[#121725] border-white/10'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-xs text-stone-100">{jm.title}</div>
                        <div className="text-[10px] text-stone-400">{jm.desc}</div>
                        <div className="text-[10px] font-semibold text-amber-300">{jm.rewardLabel}</div>
                      </div>
                      {claimed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimJournal(jm.id)}
                          className="min-h-[34px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer shrink-0"
                        >
                          Al
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

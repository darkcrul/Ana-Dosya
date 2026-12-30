import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Flame,
  Gem,
  Lock,
  RefreshCw,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Target,
  Unlock,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  canSpendAnySkillPoint,
  CHAOS_MUTATORS,
  CLASS_LEGACY_META,
  CODEX_SLOTS,
  CODEX_THRESHOLDS,
  computeGlobalPowerScore,
  ensureOmegaState,
  evaluatePartySynergies,
  evaluateSocketResonances,
  GEM_MASTERY_MAX,
  getCodexTier,
  getGemMasteryCost,
  getLegacyTier,
  getStoneEssenceYield,
  HUNTING_CONTRACTS,
  JOURNAL_MILESTONES,
  LEGACY_PERK_TIERS,
  PARAGON_BRANCH_META,
  PARAGON_NODES,
  INFINITE_PARAGON_NODES,
  PARAGON_EXCHANGE_DEFS,
  ParagonExchangeId,
  computeInfiniteParagonSpend,
  getInfiniteParagonCost,
  PARTY_SYNERGY_AURAS,
  SKILL_RUNE_OPTIONS,
  SOCKET_RESONANCES,
  TRIGGER_RUNES,
} from '../data/omegaSystems';
import { HERO_CLASSES } from '../data/classes';
import { ALL_EQUIP_SLOTS } from '../data/deepSystems';
import { SLOT_LABELS, STAT_LABELS } from '../data/itemsAndStones';
import {
  ComputedStats,
  EquipSlot,
  HeroClass,
  MutatorId,
  ParagonBranchId,
  PlayerProgress,
  TriggerRuneId,
} from '../types/game';
import { OmegaGuideTab } from '../utils/liveAdvisor';

export interface OmegaHubModalProps {
  initialTab?: OmegaGuideTab;
  player: PlayerProgress;
  stats: ComputedStats;
  onSpendParagon: (nodeId: string, bulk?: number) => void;
  onSpendInfiniteParagon: (nodeId: string, wantedLevels: number) => void;
  onBalancedInfiniteParagon?: () => void;
  onExchangeParagon: (exchangeId: ParagonExchangeId, times: number) => void;
  onConvertSkillPointsToParagon: () => void;
  onToggleAffixLock: (slot: EquipSlot, affixId: string) => void;
  onRerollItemAffixes: (slot: EquipSlot) => void;
  onCorruptItem: (slot: EquipSlot) => void;
  onMeltStonesForEssence: (maxTier: number) => void;
  onUpgradeGemMastery: (max?: boolean) => void;
  onExchangeGemEssence?: (target: 'rune_shards' | 'lock_stone' | 'paragon', times: number) => void;
  onToggleTriggerRune: (runeId: TriggerRuneId) => void;
  onSetSkillRune: (skillId: string, runeIdx: 0 | 1 | 2) => void;
  onInvestLegacyPoint: (heroClass: HeroClass, max?: boolean) => void;
  onClaimJournal: (journalId: string) => void;
  onClaimAllJournals: () => void;
  onClaimContract: (contractId: string) => void;
  onClaimAllContracts: () => void;
  onToggleMutator: (mutatorId: MutatorId) => void;
  onClose: () => void;
}

const TABS: Array<{ id: OmegaGuideTab; label: string; icon: React.ReactNode }> = [
  { id: 'paragon', label: 'Paragon', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'item_lab', label: 'İtem Lab', icon: <Swords className="w-3.5 h-3.5" /> },
  { id: 'stones_runes', label: 'Taş & Rün', icon: <Gem className="w-3.5 h-3.5" /> },
  { id: 'skills_party', label: 'Yetenek & Grup', icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'journal', label: 'Günlük', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'contracts', label: 'Kontrat', icon: <Target className="w-3.5 h-3.5" /> },
  { id: 'mutators', label: 'Mutatör', icon: <Skull className="w-3.5 h-3.5" /> },
];

export const OmegaHubModal: React.FC<OmegaHubModalProps> = ({
  initialTab = 'paragon',
  player,
  stats,
  onSpendParagon,
  onSpendInfiniteParagon,
  onBalancedInfiniteParagon,
  onExchangeParagon,
  onConvertSkillPointsToParagon,
  onToggleAffixLock,
  onRerollItemAffixes,
  onCorruptItem,
  onMeltStonesForEssence,
  onUpgradeGemMastery,
  onExchangeGemEssence,
  onToggleTriggerRune,
  onSetSkillRune,
  onInvestLegacyPoint,
  onClaimJournal,
  onClaimAllJournals,
  onClaimContract,
  onClaimAllContracts,
  onToggleMutator,
  onClose,
}) => {
  const [tab, setTab] = useState<OmegaGuideTab>(initialTab);
  const [branch, setBranch] = useState<ParagonBranchId>('destruction');
  const [selectedSlot, setSelectedSlot] = useState<EquipSlot>('weapon');
  const [journalPhase, setJournalPhase] = useState<'Tümü' | 'Erken' | 'Orta' | 'Son'>('Tümü');

  const om = useMemo(() => ensureOmegaState(player.omega), [player.omega]);
  const gScore = useMemo(() => computeGlobalPowerScore(player), [player]);
  const resonances = useMemo(() => evaluateSocketResonances(player), [player]);
  const partySyn = useMemo(() => evaluatePartySynergies(player), [player]);
  const cls = HERO_CLASSES[player.heroClass];
  const activeSkills = cls.skills.filter((s) => s.type === 'active');

  const canConvertSkillPts = player.skillPoints > 0 && !canSpendAnySkillPoint(player) && player.level >= 99;
  const gemCost = getGemMasteryCost(om.gemMasteryLevel);
  const claimableJournalCount = JOURNAL_MILESTONES.filter(
    (m) => !om.claimedJournalIds.includes(m.id) && m.progress(player) >= m.target
  ).length;
  const claimableContractCount = HUNTING_CONTRACTS.filter(
    (c) => (om.contractProgress[c.id] ?? 0) >= c.target
  ).length;

  const selectedItem = player.equipment[selectedSlot];

  const meltPreview = (maxTier: number) =>
    player.stones
      .filter((s) => s.tier <= maxTier && s.kind !== 'hybrid')
      .reduce((acc, s) => acc + getStoneEssenceYield(s), 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col bg-[#121620] border border-fuchsia-500/45 rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 bg-[#0d1018] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-fuchsia-600 to-amber-500 flex items-center justify-center text-white font-display font-black text-base shrink-0">
              Ω
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-stone-100 truncate">
                Omega Gelişim Merkezi
              </h2>
              <div className="text-[11px] text-stone-400 truncate flex items-center gap-2 flex-wrap">
                <span style={{ color: gScore.tier.color }} className="font-semibold">
                  {gScore.tier.label} (x{gScore.tier.mult.toFixed(2)})
                </span>
                <span>· Puan: {gScore.score}</span>
                <span className="text-fuchsia-300">· Paragon: {om.paragonPoints}</span>
                <span className="text-sky-300">· Özüt: {om.gemEssence.toLocaleString('tr-TR')}</span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] text-stone-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Global Account Power Progress Bar */}
        <div className="px-4 py-2 bg-[#151a26] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-stone-400">Küresel Güç Çarpanı:</span>
            <span className="font-mono-tabular font-bold" style={{ color: gScore.tier.color }}>
              x{gScore.tier.mult.toFixed(2)} Tüm Stat
            </span>
          </div>
          <div className="flex items-center gap-2 min-w-[180px] flex-1 max-w-xs">
            <div className="flex-1 h-2 bg-stone-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-fuchsia-500 to-amber-400 transition-[width] duration-300"
                style={{
                  width: `${
                    gScore.nextTier
                      ? Math.min(
                          100,
                          ((gScore.score - gScore.tier.threshold) /
                            Math.max(1, gScore.nextTier.threshold - gScore.tier.threshold)) *
                            100
                        )
                      : 100
                  }%`,
                }}
              />
            </div>
            <span className="text-[10px] font-mono-tabular text-stone-400 shrink-0">
              {gScore.nextTier ? `${gScore.score}/${gScore.nextTier.threshold}` : 'MAKS'}
            </span>
          </div>
        </div>

        {/* Navigation Strip */}
        <div className="px-2.5 sm:px-3 py-1.5 sm:py-2 bg-[#0f131c] border-b border-white/10 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
          {TABS.map((t) => {
            const badge =
              t.id === 'paragon' && om.paragonPoints > 0
                ? om.paragonPoints
                : t.id === 'journal' && claimableJournalCount > 0
                ? claimableJournalCount
                : t.id === 'contracts' && claimableContractCount > 0
                ? claimableContractCount
                : 0;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`min-h-[36px] px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  tab === t.id
                    ? 'bg-fuchsia-600 text-white'
                    : 'bg-[#191f2d] text-stone-300 hover:bg-[#232b3e]'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                {badge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[9px] font-bold leading-none">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 p-3.5 sm:p-4 overflow-y-auto space-y-4">
          {/* 1. PARAGON WHEEL */}
          {tab === 'paragon' && (
            <div className="space-y-3">
              {canConvertSkillPts && (
                <div className="rounded-xl border border-amber-400/50 bg-amber-950/25 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-amber-100">
                    <b>{player.skillPoints} fazla Yetenek Puanın</b> var (tüm yeteneklerin maks!). Hepsini kalıcı{' '}
                    <b>Paragon Puanına</b> çevir.
                  </div>
                  <button
                    onClick={onConvertSkillPointsToParagon}
                    className="min-h-[36px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    +{player.skillPoints} Paragon’a Çevir
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['destruction', 'bastion', 'fortune', 'mastery'] as ParagonBranchId[]).map((b) => {
                  const meta = PARAGON_BRANCH_META[b];
                  const pts = PARAGON_NODES.filter((n) => n.branch === b).reduce(
                    (s, n) => s + (om.paragonNodes[n.id] ?? 0),
                    0
                  );
                  return (
                    <button
                      key={b}
                      onClick={() => setBranch(b)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                        branch === b
                          ? 'bg-[#1c2233] border-white/30'
                          : 'bg-[#10141d] border-white/10 hover:bg-[#171c29]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold" style={{ color: meta.color }}>
                          {meta.label}
                        </span>
                        <span className="text-[10px] font-mono-tabular text-stone-400">{pts} Puan</span>
                      </div>
                      <div className="text-[10px] text-stone-400 mt-1 line-clamp-2">{meta.desc}</div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PARAGON_NODES.filter((n) => n.branch === branch).map((n) => {
                  const lv = om.paragonNodes[n.id] ?? 0;
                  const maxed = lv >= n.maxLevel;
                  const meta = PARAGON_BRANCH_META[n.branch];
                  return (
                    <div
                      key={n.id}
                      className="rounded-xl border border-white/10 bg-[#10141d] p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-stone-100">{n.name}</span>
                          <span className="text-[10px] font-mono-tabular" style={{ color: meta.color }}>
                            Sv.{lv}/{n.maxLevel}
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-400 mt-0.5">{n.desc}</div>
                        <div className="text-[10px] font-mono-tabular text-emerald-300 mt-0.5">
                          Aktif: +{(lv * n.perLevel).toFixed(lv * n.perLevel % 1 === 0 ? 0 : 1)}
                          {n.suffix}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => onSpendParagon(n.id, 1)}
                          disabled={maxed || om.paragonPoints < 1}
                          className="min-h-[34px] px-2 rounded-lg bg-fuchsia-600/30 hover:bg-fuchsia-600/45 disabled:opacity-35 text-fuchsia-100 border border-fuchsia-500/40 font-bold text-[11px] cursor-pointer"
                        >
                          +1
                        </button>
                        <button
                          onClick={() => onSpendParagon(n.id, 5)}
                          disabled={maxed || om.paragonPoints < 5}
                          className="min-h-[34px] px-2 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-fuchsia-200 font-bold text-[11px] cursor-pointer"
                        >
                          +5
                        </button>
                        <button
                          onClick={() => onSpendParagon(n.id, om.paragonPoints)}
                          disabled={maxed || om.paragonPoints < 1}
                          title="Kalan tüm Paragon puanlarını bu düğüme yatır"
                          className="min-h-[34px] px-2 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-35 text-white font-bold text-[11px] cursor-pointer"
                        >
                          MAKS
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sonsuz Paragon Çekirdeği (No max cap!) */}
              <div className="rounded-xl border border-amber-400/35 bg-[#121626] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-display font-bold text-amber-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      Sonsuz Paragon Çekirdeği (Sınırsız)
                    </div>
                    <div className="text-[10px] text-stone-400">
                      Ana çark dolduktan sonra biriken puanların asla boşa gitmez. Her 25 seviyede maliyet +1 artar.
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono-tabular font-bold text-fuchsia-300">
                      Boş Puan: {om.paragonPoints.toLocaleString('tr-TR')}
                    </span>
                    {onBalancedInfiniteParagon && (
                      <button
                        type="button"
                        onClick={onBalancedInfiniteParagon}
                        disabled={om.paragonPoints < 1}
                        title="Boş puanları tüm Sonsuz Paragon çekirdeklerine dengeli olarak dağıt (O(1))"
                        className="min-h-[30px] px-2.5 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-35 text-white font-bold text-[10px] cursor-pointer"
                      >
                        Dengeli Dağıt
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {INFINITE_PARAGON_NODES.map((inf) => {
                    const lv = om.paragonNodes[inf.id] ?? 0;
                    const nextCost = getInfiniteParagonCost(lv);
                    const spend100 = computeInfiniteParagonSpend(lv, om.paragonPoints, 100);
                    const spend1000 = computeInfiniteParagonSpend(lv, om.paragonPoints, 1000);
                    const spendAll = computeInfiniteParagonSpend(lv, om.paragonPoints, 1_000_000);
                    return (
                      <div
                        key={inf.id}
                        className="rounded-xl border border-white/10 bg-[#0d111b] p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold" style={{ color: inf.color }}>
                              {inf.name}
                            </span>
                            <span className="text-[10px] font-mono-tabular text-stone-300">
                              Sv.{lv.toLocaleString('tr-TR')} / ∞
                            </span>
                          </div>
                          <div className="text-[10px] text-emerald-300 font-mono-tabular mt-0.5">
                            {inf.effects
                              .map((ef) => `+${(lv * ef.perLevel).toLocaleString('tr-TR')}${ef.suffix} ${ef.label}`)
                              .join(' · ')}
                          </div>
                          <div className="text-[9px] text-stone-500 mt-0.5">
                            Sonraki maliyet: {nextCost.toLocaleString('tr-TR')} Paragon
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-1 shrink-0 max-w-[165px]">
                          <button
                            onClick={() => onSpendInfiniteParagon(inf.id, 1)}
                            disabled={om.paragonPoints < nextCost}
                            className="min-h-[30px] px-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 disabled:opacity-35 text-amber-100 border border-amber-400/40 font-bold text-[10px] cursor-pointer"
                          >
                            +1
                          </button>
                          <button
                            onClick={() => onSpendInfiniteParagon(inf.id, 100)}
                            disabled={spend100.levelsGained < 1}
                            className="min-h-[30px] px-1.5 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-amber-200 font-bold text-[10px] cursor-pointer"
                          >
                            +100
                          </button>
                          <button
                            onClick={() => onSpendInfiniteParagon(inf.id, 1000)}
                            disabled={spend1000.levelsGained < 1}
                            className="min-h-[30px] px-1.5 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-sky-200 font-bold text-[10px] cursor-pointer"
                          >
                            +1K
                          </button>
                          <button
                            onClick={() => onSpendInfiniteParagon(inf.id, 1_000_000)}
                            disabled={spendAll.levelsGained < 1}
                            title={`Maksimum +${spendAll.levelsGained} seviye`}
                            className="min-h-[30px] px-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-35 text-stone-950 font-bold text-[10px] cursor-pointer"
                          >
                            HEPSİ
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Paragon Kaynak Dönüşümü (Exchange Shop) */}
              <div className="rounded-xl border border-purple-400/30 bg-[#111320] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-display font-bold text-purple-200">
                      Paragon Kaynak Dönüşümü
                    </div>
                    <div className="text-[10px] text-stone-400">
                      Fazla Paragon puanlarını nadir eşya, rün ve Yükseliş 3.0 kaynaklarına çevir.
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {PARAGON_EXCHANGE_DEFS.map((ex) => {
                    const maxTimes = Math.floor(om.paragonPoints / ex.costParagon);
                    return (
                      <div
                        key={ex.id}
                        className="rounded-lg border border-white/10 bg-[#0c0f18] p-2.5 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold" style={{ color: ex.color }}>
                            {ex.name}
                          </span>
                          <span className="text-[10px] font-mono-tabular text-fuchsia-300 font-bold">
                            {ex.costParagon} Puan
                          </span>
                        </div>
                        <div className="text-[10px] text-stone-400 leading-snug">{ex.desc}</div>
                        <div className="text-[10px] font-bold text-emerald-300">{ex.rewardLabel}</div>
                        <div className="flex items-center gap-1 mt-auto pt-0.5">
                          <button
                            onClick={() => onExchangeParagon(ex.id, 1)}
                            disabled={maxTimes < 1}
                            className="flex-1 min-h-[30px] rounded bg-purple-600/25 hover:bg-purple-600/40 disabled:opacity-35 border border-purple-400/40 text-purple-100 font-bold text-[10px] cursor-pointer"
                          >
                            x1
                          </button>
                          <button
                            onClick={() => onExchangeParagon(ex.id, 5)}
                            disabled={maxTimes < 5}
                            className="flex-1 min-h-[30px] rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-stone-200 font-bold text-[10px] cursor-pointer"
                          >
                            x5
                          </button>
                          <button
                            onClick={() => onExchangeParagon(ex.id, maxTimes)}
                            disabled={maxTimes < 1}
                            className="flex-1 min-h-[30px] rounded bg-purple-600 hover:bg-purple-500 disabled:opacity-35 text-white font-bold text-[10px] cursor-pointer"
                          >
                            HEPSİ ({maxTimes})
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 2. ITEM LAB: AFFIX LOCK/REROLL, CORRUPT, CODEX */}
          {tab === 'item_lab' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#10141d] border border-white/10 rounded-xl p-3">
                <div className="flex flex-wrap gap-3">
                  <span className="text-sky-300 font-semibold">
                    <Lock className="w-3.5 h-3.5 inline mr-1" />
                    Affix Kilit Taşı: {om.affixLockStones}
                  </span>
                  <span className="text-rose-300 font-semibold">
                    <Flame className="w-3.5 h-3.5 inline mr-1" />
                    Karanlık Mühür: {om.corruptSeals}
                  </span>
                </div>
                <span className="text-stone-400 text-[11px]">
                  Çevirme: 10.000 Altın + kilit başına 1 Kilit Taşı
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {ALL_EQUIP_SLOTS.map((slot) => {
                  const it = player.equipment[slot];
                  return (
                    <button
                      key={slot}
                      onClick={() => setSelectedSlot(slot)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer border ${
                        selectedSlot === slot
                          ? 'bg-amber-600 text-stone-950 border-amber-400'
                          : 'bg-[#10141d] text-stone-300 border-white/10 hover:bg-[#1a2030]'
                      }`}
                    >
                      {SLOT_LABELS[slot]} {it?.corrupted ? '☠' : ''}
                    </button>
                  );
                })}
              </div>

              {selectedItem ? (
                <div className="rounded-xl border border-white/15 bg-[#10141d] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-stone-100 flex items-center gap-2">
                        {selectedItem.name}
                        {selectedItem.corrupted && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-950/70 border border-rose-500/50 text-rose-300 font-bold">
                            {selectedItem.corruptLabel ?? 'Mühürlü'}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-stone-400 mt-0.5">
                        Sv.{selectedItem.itemLevel} · Saldırı {selectedItem.baseAttack} · Zırh{' '}
                        {selectedItem.baseArmor} · Can {selectedItem.baseHp}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => onRerollItemAffixes(selectedSlot)}
                        disabled={selectedItem.corrupted || player.gold < 10_000}
                        className="min-h-[36px] px-3 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-35 text-stone-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Kilitsizleri Çevir
                      </button>
                      <button
                        onClick={() => onCorruptItem(selectedSlot)}
                        disabled={selectedItem.corrupted || om.corruptSeals < 1}
                        className="min-h-[36px] px-3 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-35 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Flame className="w-3.5 h-3.5" />
                        Karanlık Mühür Bas
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {selectedItem.affixes.map((a) => {
                      const locked = (selectedItem.lockedAffixIds ?? []).includes(a.id);
                      return (
                        <div
                          key={a.id}
                          className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                            locked
                              ? 'border-sky-400/60 bg-sky-950/25'
                              : 'border-white/10 bg-[#161c28]'
                          }`}
                        >
                          <span className={a.isGreater ? 'text-amber-300 font-semibold' : 'text-stone-200'}>
                            {a.isGreater ? '★ ' : ''}
                            {STAT_LABELS[a.stat]?.label ?? a.stat} +{a.value}
                            {STAT_LABELS[a.stat]?.suffix ?? ''}
                          </span>
                          <button
                            onClick={() => onToggleAffixLock(selectedSlot, a.id)}
                            disabled={selectedItem.corrupted}
                            className={`px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-35 ${
                              locked
                                ? 'bg-sky-500 text-stone-950'
                                : 'bg-[#22293a] text-stone-300 hover:bg-[#2c364c]'
                            }`}
                          >
                            {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                            {locked ? 'Kilitli' : 'Kilitle'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-stone-400 p-4 text-center border border-white/10 rounded-xl">
                  Bu yuvada takılı eşya yok.
                </div>
              )}

              {/* Item Codex */}
              <div className="space-y-2">
                <div className="text-xs font-display font-bold text-amber-300">
                  Eşya Kodeksi (Parçaladığın Efsanevi/Mitik eşyalar kalıcı bonus verir · 21 Kademe)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CODEX_SLOTS.map((cs) => {
                    const cnt = om.codexCounts[cs.slot] ?? 0;
                    const tier = getCodexTier(cnt);
                    const nextTarget = CODEX_THRESHOLDS[tier] ?? CODEX_THRESHOLDS[CODEX_THRESHOLDS.length - 1];
                    return (
                      <div key={cs.slot} className="rounded-lg border border-white/10 bg-[#10141d] p-2.5 text-[11px]">
                        <div className="font-bold text-stone-100">{cs.label}</div>
                        <div className="text-[10px] text-amber-300 font-mono-tabular">
                          Kademe {tier}/3 · {cnt}/{nextTarget}
                        </div>
                        <div className="text-[10px] text-emerald-300 mt-0.5">
                          +{tier * cs.bonusPerTier}
                          {cs.suffix}{' '}
                          {cs.stat === 'attackPct'
                            ? 'Saldırı Gücü'
                            : cs.stat === 'hpPct'
                            ? 'Maks Can'
                            : STAT_LABELS[cs.stat]?.label ?? cs.stat}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 3. STONES, RESONANCES & TRIGGER RUNES */}
          {tab === 'stones_runes' && (
            <div className="space-y-4">
              {/* Gem Mastery & Melt */}
              <div className="rounded-xl border border-sky-500/40 bg-[#10141d] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-sky-300">
                      Küresel Taş Ustalığı Sv.{om.gemMasteryLevel}/{GEM_MASTERY_MAX}
                    </div>
                    <div className="text-[11px] text-stone-400">
                      Etki: +%{om.gemMasteryLevel * 2} Taş Gücü · +{(om.gemMasteryLevel * 1.2).toFixed(1)}% Hasar · +
                      {(om.gemMasteryLevel * 0.8).toFixed(1)}% Can
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onUpgradeGemMastery(false)}
                      disabled={om.gemMasteryLevel >= GEM_MASTERY_MAX || om.gemEssence < gemCost}
                      className="min-h-[38px] px-3 rounded-lg bg-sky-600/25 hover:bg-sky-600/40 disabled:opacity-35 border border-sky-500/40 text-sky-200 font-bold text-xs cursor-pointer"
                    >
                      +1 ({gemCost} Özüt)
                    </button>
                    <button
                      onClick={() => onUpgradeGemMastery(true)}
                      disabled={om.gemMasteryLevel >= GEM_MASTERY_MAX || om.gemEssence < gemCost}
                      className="min-h-[38px] px-3 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-35 text-stone-950 font-bold text-xs cursor-pointer"
                    >
                      MAKS Yükselt
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[2, 3, 4].map((tier) => {
                    const y = meltPreview(tier);
                    return (
                      <button
                        key={tier}
                        onClick={() => onMeltStonesForEssence(tier)}
                        disabled={y <= 0}
                        className="px-3 py-1.5 rounded-lg bg-[#1c2333] hover:bg-[#273046] disabled:opacity-35 border border-white/10 text-[11px] font-semibold text-stone-200 cursor-pointer"
                      >
                        K{tier} ve altını erit (+{y} Özüt)
                      </button>
                    );
                  })}
                </div>

                {onExchangeGemEssence && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-sky-200">
                        Taş Özü Dönüşümü (Elinde: {om.gemEssence.toLocaleString('tr-TR')} Özüt)
                      </span>
                      {om.gemMasteryLevel >= GEM_MASTERY_MAX && (
                        <span className="text-[10px] text-amber-300 font-semibold">
                          Taş Ustalığı MAKS! Fazla özütü değerlendir.
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {([
                        { id: 'rune_shards' as const, label: 'Rün Özü', cost: 50, rate: '50 → +15', color: '#c084fc' },
                        { id: 'lock_stone' as const, label: 'Kilit Taşı', cost: 60, rate: '60 → +1', color: '#38bdf8' },
                        { id: 'paragon' as const, label: 'Paragon Puanı', cost: 100, rate: '100 → +1', color: '#e879f9' },
                      ]).map((ex) => {
                        const maxTimes = Math.floor(om.gemEssence / ex.cost);
                        return (
                          <div key={ex.id} className="rounded-lg border border-white/10 bg-[#0c0f18] p-2 space-y-1.5">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="font-bold" style={{ color: ex.color }}>{ex.label}</span>
                              <span className="text-stone-400 font-mono-tabular">{ex.rate}</span>
                            </div>
                            <div className="flex gap-1">
                              <button
                                onClick={() => onExchangeGemEssence(ex.id, 1)}
                                disabled={maxTimes < 1}
                                className="flex-1 min-h-[28px] rounded bg-sky-600/25 hover:bg-sky-600/40 disabled:opacity-35 border border-sky-400/35 text-sky-100 font-bold text-[10px] cursor-pointer"
                              >
                                x1
                              </button>
                              <button
                                onClick={() => onExchangeGemEssence(ex.id, 5)}
                                disabled={maxTimes < 5}
                                className="flex-1 min-h-[28px] rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-stone-200 font-bold text-[10px] cursor-pointer"
                              >
                                x5
                              </button>
                              <button
                                onClick={() => onExchangeGemEssence(ex.id, maxTimes)}
                                disabled={maxTimes < 1}
                                className="flex-1 min-h-[28px] rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-35 text-stone-950 font-bold text-[10px] cursor-pointer"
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

              {/* 8 Trigger Runes */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-display font-bold text-fuchsia-300">
                    Aktif Tetiklenen Rünler (Savaşta otomatik patlar)
                  </span>
                  <span className="text-[11px] font-mono-tabular text-amber-300">
                    Seçili: {om.activeTriggerRunes.length}/2
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TRIGGER_RUNES.map((tr) => {
                    const active = om.activeTriggerRunes.includes(tr.id);
                    return (
                      <button
                        key={tr.id}
                        onClick={() => onToggleTriggerRune(tr.id)}
                        className={`rounded-xl border p-2.5 text-left cursor-pointer transition-colors ${
                          active
                            ? 'bg-fuchsia-950/35 border-fuchsia-400/70'
                            : 'bg-[#10141d] border-white/10 hover:bg-[#171d2c]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold" style={{ color: tr.color }}>
                            <Zap className="w-3 h-3 inline mr-1" />
                            {tr.name}
                          </span>
                          <span className="text-[10px] font-bold text-stone-300">
                            {active ? 'TAKILI' : 'Seç'}
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-400 mt-0.5">{tr.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 12 Socket Resonances */}
              <div className="space-y-2">
                <div className="text-xs font-display font-bold text-amber-300">
                  Soket Rezonans Dizilimleri ({resonances.active.length}/{SOCKET_RESONANCES.length} Aktif)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {SOCKET_RESONANCES.map((r) => {
                    const on = resonances.active.some((a) => a.id === r.id);
                    return (
                      <div
                        key={r.id}
                        className={`rounded-lg border p-2.5 text-[11px] ${
                          on ? 'bg-emerald-950/25 border-emerald-400/60' : 'bg-[#10141d] border-white/10 opacity-65'
                        }`}
                      >
                        <div className="font-bold flex items-center justify-between" style={{ color: r.color }}>
                          <span>{r.name}</span>
                          {on && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                        </div>
                        <div className="text-[10px] text-stone-300 mt-0.5">{r.desc}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 4. SKILL RUNES, CROSS-CLASS LEGACY & PARTY SYNERGIES */}
          {tab === 'skills_party' && (
            <div className="space-y-4">
              {/* Skill Runes */}
              <div className="space-y-2">
                <div className="text-xs font-display font-bold text-amber-300">
                  Aktif Yetenek Rün Modları ({cls.name})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeSkills.map((sk) => {
                    const chosen = om.skillRunes[sk.id] ?? 0;
                    return (
                      <div key={sk.id} className="rounded-xl border border-white/10 bg-[#10141d] p-3 space-y-2">
                        <div className="text-xs font-bold text-stone-100">{sk.name}</div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {SKILL_RUNE_OPTIONS.map((opt) => (
                            <button
                              key={opt.index}
                              onClick={() => onSetSkillRune(sk.id, opt.index)}
                              className={`p-1.5 rounded-lg border text-center cursor-pointer transition-colors ${
                                chosen === opt.index
                                  ? 'bg-[#1d2438] border-white/40'
                                  : 'bg-[#141925] border-white/10 opacity-65 hover:opacity-100'
                              }`}
                            >
                              <div className="text-[11px] font-bold" style={{ color: opt.color }}>
                                {opt.name}
                              </div>
                              <div className="text-[9px] text-stone-300 leading-tight mt-0.5">{opt.tag}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Cross-Class Legacy (30 perks) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-display font-bold text-violet-300">
                    Sınıf Çapraz Mirası (30 Kalıcı Kademe)
                  </span>
                  <span className="text-[11px] text-fuchsia-300 font-mono-tabular">
                    1 Puan = 1 Paragon ({om.paragonPoints} boş)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(Object.keys(HERO_CLASSES) as HeroClass[]).map((hc) => {
                    const meta = CLASS_LEGACY_META[hc];
                    const pts = om.classLegacyPoints[hc] ?? 0;
                    const tier = getLegacyTier(pts);
                    const nextNeed = LEGACY_PERK_TIERS[tier] ?? LEGACY_PERK_TIERS[LEGACY_PERK_TIERS.length - 1];
                    return (
                      <div key={hc} className="rounded-lg border border-white/10 bg-[#10141d] p-2.5 space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="font-bold" style={{ color: meta.color }}>
                            {meta.label}
                          </span>
                          <span className="text-[10px] font-mono-tabular text-stone-400">
                            K{tier}/5 ({pts}/{nextNeed})
                          </span>
                        </div>
                        <div className="text-[10px] text-emerald-300">
                          Aktif: +{tier * meta.perTier}
                          {meta.suffix}
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => onInvestLegacyPoint(hc, false)}
                            disabled={tier >= 5 || om.paragonPoints < 1}
                            className="flex-1 min-h-[30px] rounded bg-violet-600/30 hover:bg-violet-600/45 disabled:opacity-35 border border-violet-500/40 text-violet-100 font-bold text-[10px] cursor-pointer"
                          >
                            {tier >= 5 ? 'Maksimum' : '+1 Ver'}
                          </button>
                          {tier < 5 && (
                            <button
                              onClick={() => onInvestLegacyPoint(hc, true)}
                              disabled={om.paragonPoints < 1}
                              className="min-h-[30px] px-2.5 rounded bg-violet-600 hover:bg-violet-500 disabled:opacity-35 text-white font-bold text-[10px] cursor-pointer"
                            >
                              MAKS
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 8 Party Synergies */}
              <div className="space-y-2">
                <div className="text-xs font-display font-bold text-emerald-300">
                  Grup Sinerji Auraları ({partySyn.active.length}/8 Aktif · Kadro: {partySyn.size}/10)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {partySyn.active.length === 0 && (
                    <div className="text-[11px] text-stone-400 col-span-full">
                      Grup sekmesinden farklı sınıflarda yoldaş ekleyerek sinerji auralarını aç!
                    </div>
                  )}
                  {PARTY_SYNERGY_AURAS_RENDER(partySyn.active.map((a) => a.id))}
                </div>
              </div>
            </div>
          )}

          {/* 5. HERO JOURNAL (24 MILESTONES) */}
          {tab === 'journal' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1">
                  {(['Tümü', 'Erken', 'Orta', 'Son'] as const).map((ph) => (
                    <button
                      key={ph}
                      onClick={() => setJournalPhase(ph)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        journalPhase === ph ? 'bg-amber-500 text-stone-950' : 'bg-[#1a2030] text-stone-300'
                      }`}
                    >
                      {ph}
                    </button>
                  ))}
                </div>
                {claimableJournalCount > 0 && (
                  <button
                    onClick={onClaimAllJournals}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    Tümünü Al ({claimableJournalCount})
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {JOURNAL_MILESTONES.filter((m) => journalPhase === 'Tümü' || m.phase === journalPhase).map((m) => {
                  const prog = Math.min(m.target, m.progress(player));
                  const claimed = om.claimedJournalIds.includes(m.id);
                  const ready = !claimed && prog >= m.target;
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${
                        claimed
                          ? 'bg-emerald-950/15 border-emerald-500/30 opacity-70'
                          : ready
                          ? 'bg-amber-950/25 border-amber-400/60'
                          : 'bg-[#10141d] border-white/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-stone-100">
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-stone-300">
                            {m.phase}
                          </span>
                          <span className="truncate">{m.title}</span>
                        </div>
                        <div className="text-[11px] text-stone-400 mt-0.5">{m.desc}</div>
                        <div className="text-[10px] font-mono-tabular text-emerald-300 mt-0.5">
                          {prog.toLocaleString('tr-TR')}/{m.target.toLocaleString('tr-TR')}
                          {m.permBonus ? ` · Kalıcı ${m.permBonus.label}` : ''}
                        </div>
                      </div>
                      <button
                        onClick={() => onClaimJournal(m.id)}
                        disabled={!ready}
                        className="min-h-[34px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer shrink-0"
                      >
                        {claimed ? 'Alındı' : ready ? 'Ödülü Al' : 'Sürüyor'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. REPEATABLE HUNTING CONTRACTS */}
          {tab === 'contracts' && (
            <div className="space-y-3">
              {claimableContractCount > 0 && (
                <div className="flex justify-end">
                  <button
                    onClick={onClaimAllContracts}
                    className="min-h-[36px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    Tümünü Teslim Al ({claimableContractCount})
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {HUNTING_CONTRACTS.map((c) => {
                  const prog = Math.min(c.target, om.contractProgress[c.id] ?? 0);
                  const done = om.contractCompletions[c.id] ?? 0;
                  const ready = prog >= c.target;
                  return (
                    <div
                      key={c.id}
                      className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${
                        ready ? 'bg-amber-950/25 border-amber-400/60' : 'bg-[#10141d] border-white/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-stone-100">
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-900/50 text-sky-300">
                            Akt {c.act}
                          </span>
                          <span>{c.title}</span>
                        </div>
                        <div className="text-[10px] font-mono-tabular text-stone-300 mt-0.5">
                          İlerleme: {prog}/{c.target} · Tamamlanan: {done}
                        </div>
                        <div className="text-[10px] text-amber-300 mt-0.5">
                          {c.reward.gold.toLocaleString('tr-TR')} Altın · {c.reward.gemEssence} Özüt
                          {c.reward.affixLockStones ? ` · ${c.reward.affixLockStones} Kilit` : ''}
                          {c.reward.corruptSeals ? ` · ${c.reward.corruptSeals} Mühür` : ''}
                          {c.reward.paragonPoints ? ` · +${c.reward.paragonPoints} Paragon` : ''}
                        </div>
                      </div>
                      <button
                        onClick={() => onClaimContract(c.id)}
                        disabled={!ready}
                        className="min-h-[34px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer shrink-0"
                      >
                        {ready ? 'Teslim Al' : 'Aktif'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 7. CHAOS MUTATORS */}
          {tab === 'mutators' && (
            <div className="space-y-3">
              <div className="text-xs text-stone-300">
                İstediğin mutatörleri açarak düşmanları bilerek zorlaştır ve karşılığında yüksek <b>Altın, EXP, Taş Özü ve Drop</b> çarpanı kazan! (Aktif: {om.activeMutators.length}/6)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CHAOS_MUTATORS.map((m) => {
                  const on = om.activeMutators.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      onClick={() => onToggleMutator(m.id)}
                      className={`rounded-xl border p-3 text-left cursor-pointer transition-colors ${
                        on
                          ? 'bg-rose-950/30 border-rose-400/70'
                          : 'bg-[#10141d] border-white/10 hover:bg-[#171d2c]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold" style={{ color: m.color }}>
                          <Shield className="w-3.5 h-3.5 inline mr-1" />
                          {m.name}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            on ? 'bg-rose-500 text-white' : 'bg-white/10 text-stone-300'
                          }`}
                        >
                          {on ? 'AÇIK' : 'KAPALI'}
                        </span>
                      </div>
                      <div className="text-[11px] text-rose-300 mt-1">Risk: {m.risk}</div>
                      <div className="text-[11px] text-emerald-300">Ödül: {m.reward}</div>
                    </button>
                  );
                })}
              </div>
              <div className="text-[11px] text-stone-400">
                Mevcut Saldırı: {stats.attackPower.toLocaleString('tr-TR')} · Maks Can: {stats.maxHp.toLocaleString('tr-TR')}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Local helper to render all 8 party synergy aura cards cleanly
function PARTY_SYNERGY_AURAS_RENDER(activeIds: string[]) {
  return PARTY_SYNERGY_AURAS.map((a) => {
    const on = activeIds.includes(a.id);
    return (
      <div
        key={a.id}
        className={`rounded-lg border p-2.5 text-[11px] ${
          on ? 'bg-emerald-950/25 border-emerald-400/60' : 'bg-[#10141d] border-white/10 opacity-65'
        }`}
      >
        <div className="font-bold flex items-center justify-between" style={{ color: a.color }}>
          <span>{a.name}</span>
          {on && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
        </div>
        <div className="text-[10px] text-stone-300 mt-0.5">{a.desc}</div>
      </div>
    );
  });
}

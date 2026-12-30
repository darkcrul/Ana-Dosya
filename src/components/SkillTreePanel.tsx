import React, { useState } from 'react';
import { arePanelDataPropsEqual } from '../utils/panelMemo';
import { Flame, Lock, RotateCcw, Shield, Sparkles, Zap } from 'lucide-react';
import { HERO_CLASSES } from '../data/classes';
import { SKILL_COMBOS_BY_CLASS } from '../data/grandSystems';
import { PlayerProgress, SkillNode, Spec2AutoMode, Spec2BranchId } from '../types/game';
import { SKILL_MASTERY_META } from '../utils/statsEngine';
import { ensureSpec2State, Spec2InfiniteKey } from '../utils/spec2Engine';
import { InfoTogglePanel } from './InfoTogglePanel';
import { Spec2Panel } from './Spec2Panel';

interface SkillTreePanelProps {
  player: PlayerProgress;
  onUpgradeSkill: (skillId: string, max?: boolean) => void;
  onAutoAllocateSkills: () => void;
  onResetSkills: () => void;
  spec2Cooldowns?: Record<string, number>;
  navRequest?: { nonce: number; subTab?: string };
  onSpec2SelectBranch?: (branchId: Spec2BranchId) => void;
  onSpec2UpgradeNode?: (nodeId: string, toMax?: boolean) => void;
  onSpec2ResetBranch?: (branchId: Spec2BranchId) => void;
  onSpec2ToggleEquipActive?: (skillId: string) => void;
  onSpec2CastActive?: (skillId: string) => void;
  onSpec2AutoEquipActives?: () => void;
  onSpec2SetAutoMode?: (mode: Spec2AutoMode, autoEquipActives?: boolean) => void;
  onSpec2AutoAllocate?: (mode: Exclude<Spec2AutoMode, 'off'>) => void;
  onSpec2ClaimQuest?: (questId: string) => void;
  onSpec2PrestigeBranch?: (branchId: Spec2BranchId) => void;
  onSpec2SaveTemplate?: (name: string) => void;
  onSpec2LoadTemplate?: (templateId: string) => void;
  onSpec2DeleteTemplate?: (templateId: string) => void;
  onSpec2SpendInfiniteMastery?: (key: Spec2InfiniteKey, wantedLevels: number) => void;
  onSpec2ExchangePoints?: (target: 'paragon' | 'soul_essence' | 'rune_shards', times: number) => void;
}

export const SkillTreePanel: React.FC<SkillTreePanelProps> = React.memo(({
  player,
  onUpgradeSkill,
  onAutoAllocateSkills,
  onResetSkills,
  spec2Cooldowns,
  navRequest,
  onSpec2SelectBranch,
  onSpec2UpgradeNode,
  onSpec2ResetBranch,
  onSpec2ToggleEquipActive,
  onSpec2CastActive,
  onSpec2AutoEquipActives,
  onSpec2SetAutoMode,
  onSpec2AutoAllocate,
  onSpec2ClaimQuest,
  onSpec2PrestigeBranch,
  onSpec2SaveTemplate,
  onSpec2LoadTemplate,
  onSpec2DeleteTemplate,
  onSpec2SpendInfiniteMastery,
  onSpec2ExchangePoints,
}) => {
  const cls = HERO_CLASSES[player.heroClass];
  const tiers: Array<1 | 2 | 3 | 4> = [1, 2, 3, 4];
  const [mobileTier, setMobileTier] = useState<1 | 2 | 3 | 4 | 'all'>(1);
  const [viewMode, setViewMode] = useState<'classic' | 'spec2'>(
    navRequest?.subTab === 'spec2' ? 'spec2' : 'classic'
  );

  React.useEffect(() => {
    if (navRequest?.subTab === 'spec2') setViewMode('spec2');
    else if (navRequest?.subTab === 'classic') setViewMode('classic');
  }, [navRequest?.nonce, navRequest?.subTab]);

  const spec2Pts = ensureSpec2State(player).specPoints;
  const masteryMap = player.skillMastery ?? {};

  const canUpgrade = (
    sk: SkillNode
  ): { ok: boolean; isMastery: boolean; cost: number; nextMastery?: 1 | 2 | 3; reason?: string } => {
    const rank = player.skillRanks[sk.id] || 0;
    const mastery = Math.min(3, Math.max(0, masteryMap[sk.id] || 0)) as 0 | 1 | 2 | 3;

    if (rank < sk.maxRank) {
      if (player.level < sk.requiredLevel) {
        return { ok: false, isMastery: false, cost: 1, reason: `Seviye ${sk.requiredLevel} Gerekir` };
      }
      if (sk.requiredSkillId && (player.skillRanks[sk.requiredSkillId] || 0) < 1) {
        const reqName = cls.skills.find((s) => s.id === sk.requiredSkillId)?.name || 'Önceki Yetenek';
        return { ok: false, isMastery: false, cost: 1, reason: `Önce: ${reqName}` };
      }
      if (player.skillPoints < 1) {
        return { ok: false, isMastery: false, cost: 1, reason: '1 Puan Gerekir' };
      }
      return { ok: true, isMastery: false, cost: 1 };
    }

    // Mastery progression: Normal(max) -> M(3) -> G(4) -> P(5)
    if (mastery >= 3) {
      return { ok: false, isMastery: true, cost: 0, reason: 'Perfect Master' };
    }
    const cost = SKILL_MASTERY_META[mastery].costToNext;
    const nextMastery = (mastery + 1) as 1 | 2 | 3;
    if (player.skillPoints < cost) {
      return {
        ok: false,
        isMastery: true,
        cost,
        nextMastery,
        reason: `${cost} Puan Gerekir`,
      };
    }
    return { ok: true, isMastery: true, cost, nextMastery };
  };

  return (
    <div className="space-y-3">
      {/* Top mode switcher: Classic Skills (M/G/P) vs Uzmanlık 2.0 */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-[#11151d] rounded-lg border border-white/10">
        <button
          onClick={() => setViewMode('classic')}
          className={`min-h-[38px] px-2 rounded-md text-xs font-bold cursor-pointer truncate ${
            viewMode === 'classic'
              ? 'bg-amber-600 text-stone-950'
              : 'text-stone-300 hover:bg-[#1a202d]'
          }`}
        >
          Klasik Yetenekler ({player.skillPoints} P)
        </button>
        <button
          onClick={() => setViewMode('spec2')}
          className={`min-h-[38px] px-2 rounded-md text-xs font-bold cursor-pointer truncate ${
            viewMode === 'spec2'
              ? 'bg-gradient-to-r from-amber-500 to-violet-500 text-stone-950'
              : 'text-violet-200 hover:bg-[#1f1830]'
          }`}
        >
          Uzmanlık 2.0 ({spec2Pts} P)
        </button>
      </div>

      {viewMode === 'spec2' && onSpec2SelectBranch && onSpec2UpgradeNode && onSpec2ResetBranch && onSpec2ToggleEquipActive && onSpec2CastActive && onSpec2AutoEquipActives && onSpec2SetAutoMode && onSpec2AutoAllocate && onSpec2ClaimQuest && onSpec2PrestigeBranch && onSpec2SaveTemplate && onSpec2LoadTemplate && onSpec2DeleteTemplate ? (
        <Spec2Panel
          player={player}
          spec2Cooldowns={spec2Cooldowns}
          onSelectBranch={onSpec2SelectBranch}
          onUpgradeNode={onSpec2UpgradeNode}
          onResetBranch={onSpec2ResetBranch}
          onToggleEquipActive={onSpec2ToggleEquipActive}
          onCastActive={onSpec2CastActive}
          onAutoEquipActives={onSpec2AutoEquipActives}
          onSetAutoMode={onSpec2SetAutoMode}
          onAutoAllocate={onSpec2AutoAllocate}
          onClaimQuest={onSpec2ClaimQuest}
          onPrestigeBranch={onSpec2PrestigeBranch}
          onSaveTemplate={onSpec2SaveTemplate}
          onLoadTemplate={onSpec2LoadTemplate}
          onDeleteTemplate={onSpec2DeleteTemplate}
          onSpendInfiniteMastery={onSpec2SpendInfiniteMastery}
          onExchangePoints={onSpec2ExchangePoints}
        />
      ) : (
        <>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div>
          <h3 className="font-display text-sm sm:text-base font-bold text-stone-100">
            {cls.name} Yetenek Ağacı
          </h3>
          <div className="text-[11px] sm:text-xs text-stone-400">
            Maks. seviyeden sonra kalan puanlarla M (3) → G (4) → P (5) ustalığına yükselt.
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono-tabular font-semibold text-amber-400">
            Puan: {player.skillPoints}
          </span>
          {player.skillPoints > 0 && (
            <button
              onClick={onAutoAllocateSkills}
              title="Kalan puanları önce temel yeteneklere, sonra M→G→P ustalığına dağıtır"
              className="flex items-center gap-1.5 px-3 min-h-[40px] rounded-lg bg-amber-600 hover:bg-amber-500 text-xs text-stone-950 font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Tek Tık Dağıt
            </button>
          )}
          <button
            onClick={onResetSkills}
            className="flex items-center gap-1.5 px-3 min-h-[40px] rounded-lg bg-[#1d2330] hover:bg-[#272f40] text-xs text-stone-200 border border-white/10 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Sıfırla
          </button>
        </div>
      </div>

      <InfoTogglePanel topicId="skills" />

      {/* Skill Link Combos Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {SKILL_COMBOS_BY_CLASS[player.heroClass].map((cb) => (
          <div
            key={cb.title}
            className="bg-[#11151d] border border-white/10 rounded-lg px-3 py-2 text-[11px]"
          >
            <div className="font-bold flex items-center gap-1" style={{ color: cb.color }}>
              <Sparkles className="w-3 h-3 shrink-0" />
              {cb.title}
            </div>
            <div className="text-stone-400 mt-0.5 leading-snug">{cb.desc}</div>
          </div>
        ))}
      </div>

      {/* Mobile Tier Switcher */}
      <div className="grid grid-cols-5 lg:hidden gap-1 p-1 rounded-lg bg-[#0d1017] border border-white/10">
        {tiers.map((t) => (
          <button
            key={t}
            onClick={() => setMobileTier(t)}
            className={`min-h-[38px] rounded text-[11px] font-semibold transition-colors cursor-pointer ${
              mobileTier === t
                ? 'bg-amber-600 text-stone-950'
                : 'text-stone-300 hover:bg-[#171c26]'
            }`}
          >
            K{t}
          </button>
        ))}
        <button
          onClick={() => setMobileTier('all')}
          className={`min-h-[38px] rounded text-[11px] font-semibold transition-colors cursor-pointer ${
            mobileTier === 'all'
              ? 'bg-amber-600 text-stone-950'
              : 'text-stone-300 hover:bg-[#171c26]'
          }`}
        >
          Tümü
        </button>
      </div>

      <div className="space-y-4">
        {tiers.map((tier) => {
          const nodes = cls.skills.filter((s) => s.tier === tier);
          if (nodes.length === 0) return null;
          const hiddenOnMobile = mobileTier !== 'all' && mobileTier !== tier;
          return (
            <div key={tier} className={`${hiddenOnMobile ? 'hidden lg:block' : 'block'} space-y-2`}>
              <div className="text-xs font-medium text-stone-400">
                Kademe {tier} {tier === 4 ? '· Nihai Yetenek' : ''}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {nodes.map((sk) => {
                  const rank = player.skillRanks[sk.id] || 0;
                  const mastery = Math.min(3, Math.max(0, masteryMap[sk.id] || 0)) as 0 | 1 | 2 | 3;
                  const mMeta = SKILL_MASTERY_META[mastery];
                  const check = canUpgrade(sk);
                  const unlocked = rank > 0;
                  const effectiveCd =
                    sk.type === 'active' && sk.cooldownSec
                      ? Number((sk.cooldownSec * (1 - mMeta.cdReduction)).toFixed(1))
                      : undefined;

                  return (
                    <div
                      key={sk.id}
                      className={`rounded-lg border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                        mastery === 3
                          ? 'bg-[#1b1a24] border-amber-400/55'
                          : mastery >= 1
                          ? 'bg-[#171b2a] border-purple-500/45'
                          : unlocked
                          ? 'bg-[#161c28] border-amber-500/35'
                          : 'bg-[#11151d] border-white/10'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {sk.type === 'active' ? (
                              sk.tier === 4 ? (
                                <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                              ) : (
                                <Zap className="w-4 h-4 text-sky-400 shrink-0" />
                              )
                            ) : (
                              <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                            )}
                            <span className="text-sm font-semibold text-stone-100 truncate">
                              {sk.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 font-mono-tabular text-xs">
                            {mastery > 0 && (
                              <span
                                className="px-1.5 py-0.5 rounded bg-black/40 border border-white/10 font-bold"
                                style={{ color: mMeta.color }}
                              >
                                {mMeta.code}
                              </span>
                            )}
                            <span className="text-amber-400">
                              {rank}/{sk.maxRank}
                            </span>
                          </div>
                        </div>

                        <div className="text-[11px] text-stone-400">
                          {sk.type === 'active'
                            ? `Aktif · Bekleme: ${effectiveCd}sn · Mana: ${sk.manaCost}`
                            : 'Pasif Yetenek · Kalıcı Güçlendirme'}
                        </div>

                        <p className="text-xs text-stone-300 leading-relaxed">{sk.description}</p>

                        {mastery > 0 && (
                          <div
                            className="text-[11px] font-medium flex items-center gap-1 pt-0.5"
                            style={{ color: mMeta.color }}
                          >
                            <Sparkles className="w-3 h-3 shrink-0" />
                            <span>
                              {mMeta.label}:{' '}
                              {sk.type === 'active'
                                ? `+%${Math.round(mMeta.activeMultBonus * 100)} Hasar · -%${Math.round(mMeta.cdReduction * 100)} Bekleme`
                                : `+${mMeta.passiveExtraRanks} Ekstra Etki Kademesi`}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
                        <span className="text-[11px] text-stone-400">
                          {mastery >= 3 ? (
                            <span className="text-amber-300 font-semibold">Zirve (P)</span>
                          ) : !check.ok && check.reason ? (
                            <span className="flex items-center gap-1 text-stone-400">
                              <Lock className="w-3 h-3" /> {check.reason}
                            </span>
                          ) : check.isMastery && check.nextMastery ? (
                            <span style={{ color: SKILL_MASTERY_META[check.nextMastery].color }}>
                              {SKILL_MASTERY_META[check.nextMastery].label} hazır
                            </span>
                          ) : (
                            <span className="text-amber-300">Geliştirmeye Hazır</span>
                          )}
                        </span>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => onUpgradeSkill(sk.id)}
                            disabled={!check.ok}
                            className={`px-3 min-h-[40px] rounded-lg disabled:bg-[#1e2433] disabled:text-stone-500 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap ${
                              check.isMastery
                                ? 'bg-purple-600 hover:bg-purple-500 text-white'
                                : 'bg-amber-600 hover:bg-amber-500 text-stone-950'
                            }`}
                          >
                            {mastery >= 3
                              ? 'Maks.'
                              : check.isMastery && check.nextMastery
                              ? `${SKILL_MASTERY_META[check.nextMastery].code} (${check.cost}P)`
                              : unlocked
                              ? 'Yükselt (+1)'
                              : 'Öğren'}
                          </button>
                          {mastery < 3 && (
                            <button
                              onClick={() => onUpgradeSkill(sk.id, true)}
                              disabled={!check.ok}
                              title="Bu yeteneği puan yettiği son seviyeye / ustalığa kadar yükselt"
                              className="px-2.5 min-h-[40px] rounded-lg bg-amber-500/20 hover:bg-amber-500/35 disabled:opacity-30 border border-amber-500/45 text-amber-200 font-bold text-[11px] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              MAKS
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
        </>
      )}
    </div>
  );
}, arePanelDataPropsEqual);

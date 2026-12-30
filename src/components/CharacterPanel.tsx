import React from 'react';
import { arePanelDataPropsEqual } from '../utils/panelMemo';
import { Check, PawPrint, Plus, Sparkles, Trophy } from 'lucide-react';
import { ACHIEVEMENTS, getClaimableAchievementCount } from '../data/achievements';
import { MATERIAL_META, SPECIAL_ABILITY_META, STAT_LABELS } from '../data/itemsAndStones';
import {
  getPetBonusValue,
  getPetFeedCost,
  PET_DEFS,
  PET_MAX_LEVEL,
  PET_ORDER,
} from '../data/petsAndQuests';
import {
  getPetCollarCost,
  getPetEvolutionStage,
  MAX_PET_COLLAR_LEVEL,
  PET_ATTACK_LABELS,
  PET_EVOLUTION_TITLES,
} from '../data/grandSystems';
import {
  ComputedStats,
  ConstellationNodeId,
  CurseId,
  MaterialId,
  PetId,
  PlayerProgress,
  PrimaryStatKey,
  SubclassId,
  TacticId,
  TitleId,
} from '../types/game';
import { getTrainingCost, GOLD_TRAINING_COSTS } from '../utils/statsEngine';
import { DeepProgressSection } from './DeepProgressSection';
import { CrossoverCharacterTab, CrossoverHandlers } from './CrossoverCharacterTab';
import { InfoTogglePanel } from './InfoTogglePanel';
import { InfoTopicId } from '../data/gameEncyclopedia';
import { STAT_PRESETS, StatPresetId } from '../data/v5Systems';
import { HeroShowcase } from './HeroShowcase';

interface CharacterPanelProps {
  player: PlayerProgress;
  stats: ComputedStats;
  sessionRates: { expPerMin: number; goldPerMin: number; killsPerMin: number; elapsedMin: number };
  onAllocateStat: (stat: PrimaryStatKey, amount: number) => void;
  onTrainCombatStat: (key: keyof PlayerProgress['training'], max?: boolean) => void;
  onClaimAchievement: (id: string) => void;
  onClaimAllAchievements: () => void;
  onClaimBounty: (id: string) => void;
  onClaimAllBounties: () => void;
  onFeedPet: (id: PetId, max?: boolean) => void;
  onSelectPet: (id: PetId) => void;
  onSelectSubclass: (id: SubclassId) => void;
  onUpgradeConstellation: (id: ConstellationNodeId, max?: boolean) => void;
  onConvertStarPoints?: (target: 'paragon' | 'soul_essence' | 'astral_essence', count: number) => void;
  onToggleCurse: (id: CurseId) => void;
  onUpgradePetCollar: (id: PetId, max?: boolean) => void;
  onToggleTactic: (id: TacticId) => void;
  onSelectTitle: (id: TitleId | null) => void;
  crossoverHandlers: CrossoverHandlers;
  navRequest?: { nonce: number; subTab?: string; nestedTab?: string };
  onApplyStatPreset?: (presetId: StatPresetId) => void;
  onQuickJump?: (dest: 'spec2' | 'equipment' | 'cosmetics' | 'paragon') => void;
}

const PRIMARY_STATS_INFO: Array<{ key: PrimaryStatKey; label: string; desc: string }> = [
  { key: 'str', label: 'Güç (STR)', desc: 'Fiziksel saldırıyı ve maksimum canı artırır.' },
  { key: 'int', label: 'Zeka (INT)', desc: 'Yetenek gücünü ve maksimum manayı artırır.' },
  { key: 'agi', label: 'Çeviklik (AGI)', desc: 'Saldırı hızı, kritik şansı ve kaçınmayı artırır.' },
  { key: 'vit', label: 'Dayanıklılık (VIT)', desc: 'Maksimum canı ve zırh savunmasını artırır.' },
];

export const CharacterPanel: React.FC<CharacterPanelProps> = React.memo(({
  player,
  stats,
  sessionRates,
  onAllocateStat,
  onTrainCombatStat,
  onClaimAchievement,
  onClaimAllAchievements,
  onClaimBounty,
  onClaimAllBounties,
  onFeedPet,
  onSelectPet,
  onSelectSubclass,
  onUpgradeConstellation,
  onConvertStarPoints,
  onToggleCurse,
  onUpgradePetCollar,
  onToggleTactic,
  onSelectTitle,
  onApplyStatPreset,
  onQuickJump,
  crossoverHandlers,
  navRequest,
}) => {
  const [subTab, setSubTab] = React.useState<
    'stats' | 'combat' | 'training' | 'pets' | 'quests' | 'deep' | 'crossover'
  >('stats');

  React.useEffect(() => {
    const s = navRequest?.subTab;
    if (
      s === 'stats' ||
      s === 'combat' ||
      s === 'training' ||
      s === 'pets' ||
      s === 'quests' ||
      s === 'deep' ||
      s === 'crossover'
    ) {
      setSubTab(s);
    }
  }, [navRequest?.nonce, navRequest?.subTab]);
  const claimableAch = getClaimableAchievementCount(player, stats);
  const bounties = player.bountyQuests ?? [];
  const claimableBounty = bounties.filter((b) => b.progress >= b.target).length;
  const claimableCount = claimableAch + claimableBounty;
  const starPts = player.starPoints ?? 0;
  const claimedSet = new Set(player.claimedAchievements ?? []);

  return (
    <div className="space-y-2.5 sm:space-y-4">
      {/* Dark Fantasy Visual Hero Showcase */}
      <HeroShowcase player={player} onJumpTo={onQuickJump} />

      {/* Sub-Tabs — single swipeable row on mobile, full row on desktop */}
      <div className="flex overflow-x-auto no-scrollbar md:flex-wrap gap-1 p-1 bg-[#0c1019] rounded-lg border border-amber-500/20">
        <button
          onClick={() => setSubTab('stats')}
          className={`shrink-0 md:flex-1 min-w-fit min-h-[34px] px-2.5 md:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'stats'
              ? 'df-btn-gold'
              : 'text-stone-300 hover:bg-[#161e2e] hover:text-amber-200'
          }`}
        >
          Statü{player.statPoints > 0 ? ` (${player.statPoints})` : ''}
        </button>
        <button
          onClick={() => setSubTab('combat')}
          className={`shrink-0 md:flex-1 min-w-fit min-h-[34px] px-2.5 md:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'combat'
              ? 'df-btn-gold'
              : 'text-stone-300 hover:bg-[#161e2e] hover:text-amber-200'
          }`}
        >
          Güç
        </button>
        <button
          onClick={() => setSubTab('training')}
          className={`shrink-0 md:flex-1 min-w-fit min-h-[34px] px-2.5 md:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'training'
              ? 'df-btn-gold'
              : 'text-stone-300 hover:bg-[#161e2e] hover:text-amber-200'
          }`}
        >
          Eğitim
        </button>
        <button
          onClick={() => setSubTab('pets')}
          className={`shrink-0 md:flex-1 min-w-fit min-h-[34px] px-2.5 md:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'pets'
              ? 'df-btn-gold'
              : 'text-stone-300 hover:bg-[#161e2e] hover:text-amber-200'
          }`}
        >
          Yoldaş
        </button>
        <button
          onClick={() => setSubTab('quests')}
          className={`shrink-0 md:flex-1 min-w-fit min-h-[34px] px-2.5 md:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'quests'
              ? 'df-btn-gold'
              : 'text-stone-300 hover:bg-[#161e2e] hover:text-amber-200'
          }`}
        >
          Görev{claimableCount > 0 ? ` (${claimableCount})` : ''}
        </button>
        <button
          onClick={() => setSubTab('deep')}
          className={`shrink-0 md:flex-1 min-w-fit min-h-[34px] px-2.5 md:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'deep'
              ? 'df-btn-gold'
              : 'text-stone-300 hover:bg-[#161e2e] hover:text-amber-200'
          }`}
        >
          Derin{starPts > 0 ? ` (${starPts})` : ''}
        </button>
        <button
          onClick={() => setSubTab('crossover')}
          className={`shrink-0 md:flex-1 min-w-fit min-h-[34px] px-2.5 md:px-2 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'crossover'
              ? 'bg-violet-600 text-white border border-violet-300/40'
              : 'text-violet-300 hover:bg-[#161e2e]'
          }`}
        >
          Efsane
        </button>
      </div>

      {(subTab === 'stats' ||
        subTab === 'combat' ||
        subTab === 'training' ||
        subTab === 'pets' ||
        subTab === 'quests') && (
        <InfoTogglePanel
          topicId={
            (
              {
                stats: 'char_stats',
                combat: 'char_combat',
                training: 'char_training',
                pets: 'char_pets',
                quests: 'char_quests',
              } as Record<string, InfoTopicId>
            )[subTab]
          }
        />
      )}

      {/* SubTab 1: Stat Point Allocation */}
      {subTab === 'stats' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-stone-100">Temel Statüler</h4>
            <div className="flex flex-wrap items-center gap-1.5">
              {onApplyStatPreset && player.statPoints > 0 && STAT_PRESETS.map((pr) => (
                <button
                  key={pr.id}
                  onClick={() => onApplyStatPreset(pr.id)}
                  title={pr.desc}
                  className="px-2 py-1 rounded-md border border-white/10 bg-[#171e2d] hover:bg-white/10 text-[10px] font-bold transition-colors cursor-pointer"
                  style={{ color: pr.color }}
                >
                  {pr.name}
                </button>
              ))}
              <span className="text-xs font-mono-tabular text-amber-400 font-semibold ml-1">
                Dağıtılabilir Puan: {player.statPoints}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PRIMARY_STATS_INFO.map((item) => (
              <div
                key={item.key}
                className="bg-[#11151d] border border-white/10 rounded-lg p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-stone-100 flex items-center gap-2">
                    <span>{item.label}</span>
                    <span className="font-mono-tabular text-amber-400">{stats[item.key]}</span>
                  </div>
                  <div className="text-[11px] text-stone-400 mt-0.5 leading-snug">{item.desc}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => onAllocateStat(item.key, 1)}
                    disabled={player.statPoints < 1}
                    className="min-w-[38px] min-h-[40px] px-2 rounded bg-amber-600/20 hover:bg-amber-600/35 disabled:opacity-30 text-amber-300 text-xs font-mono-tabular font-semibold transition-colors cursor-pointer"
                  >
                    +1
                  </button>
                  <button
                    onClick={() => onAllocateStat(item.key, 5)}
                    disabled={player.statPoints < 5}
                    className="min-w-[38px] min-h-[40px] px-2 rounded bg-[#1d2330] hover:bg-[#283142] disabled:opacity-30 text-stone-200 text-xs font-mono-tabular transition-colors cursor-pointer"
                  >
                    +5
                  </button>
                  <button
                    onClick={() => onAllocateStat(item.key, player.statPoints)}
                    disabled={player.statPoints < 1}
                    title="Kalan tüm statü puanlarını buna yatır"
                    className="min-w-[46px] min-h-[40px] px-2 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-30 text-stone-950 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    MAKS
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SubTab 2: Combat Stats Readout */}
      {subTab === 'combat' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs bg-[#11151d] border border-white/10 rounded-lg p-3.5 font-mono-tabular">
            <div className="flex justify-between">
              <span className="text-stone-400">Saldırı:</span>
              <span className="text-stone-100 font-semibold">{stats.attackPower}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Yetenek:</span>
              <span className="text-sky-300 font-semibold">{stats.skillPower}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Ek Hasar:</span>
              <span className="text-amber-300 font-semibold">%{stats.bonusDamagePct}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Kritik %:</span>
              <span className="text-rose-300 font-semibold">%{stats.critChance}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Kritik Hasar:</span>
              <span className="text-rose-300 font-semibold">%{stats.critDamage}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Saldırı Hızı:</span>
              <span className="text-emerald-300 font-semibold">{stats.attackSpeed}/sn</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Yetenek %:</span>
              <span className="text-sky-300 font-semibold">+%{stats.skillDamagePct}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Can Çalma:</span>
              <span className="text-emerald-400 font-semibold">%{stats.lifestealPct}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Kaçınma:</span>
              <span className="text-stone-200 font-semibold">%{stats.dodgePct}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">EXP Bonusu:</span>
              <span className="text-purple-300 font-semibold">+%{stats.expBonusPct}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Altın Oranı:</span>
              <span className="text-amber-300 font-semibold">+%{stats.goldBonusPct}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Eşya Düşürme:</span>
              <span className="text-sky-300 font-semibold">+%{stats.itemDropPct}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Prestij Çarp.:</span>
              <span className="text-amber-400 font-semibold">
                x{stats.prestigeBonusMultiplier.toFixed(1)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Zırh:</span>
              <span className="text-stone-200 font-semibold">{stats.armor}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-400">Boss Hasarı:</span>
              <span className="text-rose-400 font-semibold">+%{stats.bossDamagePct ?? 0}</span>
            </div>
          </div>

          {(stats.stoneExpRawPct > 0 || stats.stoneGoldRawPct > 0) && (
            <div className="text-[11px] text-stone-400">
              Taşlardan gelen EXP (+%{stats.stoneExpRawPct}) ve Altın (+%{stats.stoneGoldRawPct}) bonusları Zindan Prestij çarpanı (x{stats.prestigeBonusMultiplier.toFixed(1)}) ile otomatik katlanır.
            </div>
          )}

          {/* Active Talismans & Sebnemler Summary */}
          {(() => {
            const tEntries = Object.values(player.talismans ?? {}).filter((v) => (v ?? 0) > 0) as number[];
            const sEntries = Object.values(player.sebnemler ?? {}).filter((v) => (v ?? 0) > 0) as number[];
            const tSum = tEntries.reduce((a, b) => a + b, 0);
            const sSum = sEntries.reduce((a, b) => a + b, 0);
            return (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-tabular bg-[#11151d] border border-white/10 rounded-lg p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-400">Tılsımlar:</span>
                    <span className="text-amber-300 font-semibold">
                      {tEntries.length}/6 (Top. +{tSum})
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-400">Şebnemler:</span>
                    <span className="text-emerald-300 font-semibold">
                      {sEntries.length}/6 (Top. +{sSum})
                    </span>
                  </div>
                </div>

                {/* Live Farm Efficiency & Records */}
                <div className="bg-[#11151d] border border-white/10 rounded-lg p-3 space-y-2 text-[11px] font-mono-tabular">
                  <div className="text-xs font-semibold text-amber-300">
                    Farm Verimliliği & Rekorlar
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-[#0d1017] rounded p-1.5">
                      <div className="text-stone-500 text-[10px]">EXP / dk</div>
                      <div className="text-purple-300 font-semibold">
                        {Math.round(sessionRates.expPerMin).toLocaleString('tr-TR')}
                      </div>
                    </div>
                    <div className="bg-[#0d1017] rounded p-1.5">
                      <div className="text-stone-500 text-[10px]">Altın / dk</div>
                      <div className="text-amber-300 font-semibold">
                        {Math.round(sessionRates.goldPerMin).toLocaleString('tr-TR')}
                      </div>
                    </div>
                    <div className="bg-[#0d1017] rounded p-1.5">
                      <div className="text-stone-500 text-[10px]">Av / dk</div>
                      <div className="text-emerald-300 font-semibold">
                        {sessionRates.killsPerMin.toFixed(1)}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-stone-300 pt-1">
                    <div className="flex justify-between">
                      <span className="text-stone-400">En Yüksek Kritik:</span>
                      <span className="text-rose-300 font-semibold">
                        {(player.records?.maxCritHit ?? 0).toLocaleString('tr-TR')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">En Hızlı P1:</span>
                      <span className="text-sky-300 font-semibold">
                        {player.records?.fastestPrestige1Sec
                          ? `${Math.floor(player.records.fastestPrestige1Sec / 60)} dk ${player.records.fastestPrestige1Sec % 60} sn`
                          : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Kesilen Elit:</span>
                      <span>{player.records?.totalElitesKilled ?? 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Kesilen Goblin:</span>
                      <span className="text-amber-300">{player.records?.totalGoblinsKilled ?? 0}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Set Bonuses Section */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            <h4 className="text-sm font-semibold text-stone-100 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Set Bonusları (4/4 Parça)
            </h4>
            {stats.setBonuses.length === 0 ? (
              <div className="bg-[#11151d] border border-white/10 rounded-lg p-3 text-xs text-stone-400">
                Henüz tamamlanan veya 3/4 parçaya ulaşan set yok. Tüm ekipmanlarında (Silah, Kask, Zırh, Bot) aynı nitelik, aynı efsun veya aynı taşı toplayarak set bonusu açabilirsin.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {stats.setBonuses.map((sb) => (
                  <div
                    key={sb.id}
                    className={`rounded-lg border p-2.5 text-xs ${
                      sb.active
                        ? 'bg-[#171c28] border-amber-500/45'
                        : 'bg-[#11151d] border-white/10 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold truncate" style={{ color: sb.color }}>
                        {sb.label}
                      </span>
                      <span
                        className={`font-mono-tabular text-[11px] shrink-0 ${
                          sb.active ? 'text-emerald-400 font-semibold' : 'text-stone-400'
                        }`}
                      >
                        {sb.count}/4 {sb.active ? 'Aktif' : ''}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-300 mt-0.5 font-mono-tabular">
                      {sb.bonusText}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {stats.activeAbilities.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <h4 className="text-sm font-semibold text-stone-100 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-rose-400" />
                Aktif Rün Yetenekleri
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {stats.activeAbilities.map((abId) => {
                  const meta = SPECIAL_ABILITY_META[abId];
                  return (
                    <div
                      key={abId}
                      className="bg-[#11151d] border border-white/10 rounded-lg p-2.5 text-xs"
                    >
                      <div className="font-semibold" style={{ color: meta.color }}>
                        {meta.name}
                      </div>
                      <div className="text-stone-400 mt-0.5 text-[11px]">{meta.desc}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SubTab 3: Gold Combat Training */}
      {subTab === 'training' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-stone-100">Altın ile Savaş Eğitimi</h4>
            <span className="text-xs font-mono-tabular text-amber-400">
              Altın: {player.gold.toLocaleString('tr-TR')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(Object.keys(GOLD_TRAINING_COSTS) as Array<keyof PlayerProgress['training']>).map(
              (key) => {
                const cfg = GOLD_TRAINING_COSTS[key];
                const lv = player.training[key];
                const cost = getTrainingCost(key, lv);
                const canAfford = player.gold >= cost;

                return (
                  <div
                    key={key}
                    className="min-h-[52px] bg-[#11151d] border border-white/10 rounded-lg p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-stone-100">
                        {cfg.label} <span className="text-stone-400 font-mono-tabular">Sv.{lv}</span>
                      </div>
                      <div className="text-[11px] text-emerald-400 font-mono-tabular">
                        +{Number((lv * cfg.step).toFixed(1))}
                        {cfg.suffix} → +{Number(((lv + 1) * cfg.step).toFixed(1))}
                        {cfg.suffix}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => onTrainCombatStat(key)}
                        disabled={!canAfford}
                        className="min-h-[38px] px-2.5 rounded-md bg-[#19202c] hover:bg-[#232d3f] disabled:opacity-40 border border-white/10 flex items-center gap-1 text-[11px] font-mono-tabular text-amber-300 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        {cost.toLocaleString('tr-TR')}
                      </button>
                      <button
                        onClick={() => onTrainCombatStat(key, true)}
                        disabled={!canAfford}
                        title="Altının yettiği son seviyeye kadar eğit"
                        className="min-h-[38px] px-2.5 rounded-md bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                      >
                        MAKS
                      </button>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </div>
      )}

      {/* SubTab 4: Pet Companions */}
      {subTab === 'pets' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-stone-100 flex items-center gap-1.5">
                <PawPrint className="w-4 h-4 text-amber-400" />
                Sadık Yoldaşlar (Petler)
              </h4>
              <div className="text-[11px] text-stone-400">
                Seçtiğin yoldaş savaşta yanında uçar, pasif can yeniler ve bonuslarını ekler.
              </div>
            </div>
            <span className="text-xs font-mono-tabular text-amber-400 shrink-0">
              {player.gold.toLocaleString('tr-TR')} Altın
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PET_ORDER.map((id) => {
              const def = PET_DEFS[id];
              const lv = player.pets?.[id] ?? 0;
              const isOwned = lv > 0;
              const isActive = player.activePetId === id;
              const isMax = lv >= PET_MAX_LEVEL;
              const cost = getPetFeedCost(def, lv);
              const canAfford = !isMax && player.gold >= cost;

              return (
                <div
                  key={id}
                  className={`rounded-lg border p-3 space-y-2.5 ${
                    isActive
                      ? 'bg-[#1a2030] border-amber-500/60'
                      : 'bg-[#11151d] border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: def.color }}>
                        <span>{def.name}</span>
                        {isActive && (
                          <span className="text-[10px] text-emerald-400 font-semibold">(Aktif)</span>
                        )}
                      </div>
                      <div className="text-[11px] text-stone-400">{def.role}</div>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-stone-300 shrink-0">
                      {isOwned ? `Sv.${lv}/${PET_MAX_LEVEL}` : 'Kilitli'}
                    </span>
                  </div>

                  <div className="space-y-0.5 text-[11px] font-mono-tabular">
                    {def.bonuses.map((b) => {
                      const sl = STAT_LABELS[b.stat];
                      const cur = getPetBonusValue(b, Math.max(1, lv));
                      const nxt = getPetBonusValue(b, Math.min(PET_MAX_LEVEL, Math.max(1, lv) + 1));
                      return (
                        <div key={b.stat} className="flex justify-between text-stone-200">
                          <span className="text-stone-400">{sl.label}:</span>
                          <span>
                            +{cur}
                            {sl.suffix}
                            {isOwned && !isMax && (
                              <span className="text-emerald-400"> → +{nxt}{sl.suffix}</span>
                            )}
                          </span>
                        </div>
                      );
                    })}
                    <div className="flex justify-between text-stone-300">
                      <span className="text-stone-400">Pasif Yenileme:</span>
                      <span className="text-emerald-400">
                        +{(def.hpRegenPctPerSec * 100).toFixed(2)}%/sn
                      </span>
                    </div>
                    {isOwned && (() => {
                      const stage = getPetEvolutionStage(lv);
                      const atkMeta = PET_ATTACK_LABELS[id];
                      const collarLv = player.petGearLevels?.[id] ?? 0;
                      return (
                        <div className="pt-1 border-t border-white/5 space-y-0.5">
                          <div className="flex justify-between">
                            <span className="text-stone-400">Evrim:</span>
                            <span className="text-amber-300 font-semibold">
                              {PET_EVOLUTION_TITLES[id][stage]} (Aşama {stage + 1}/3)
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-stone-400">Savaş Saldırısı:</span>
                            <span style={{ color: atkMeta.color }}>{atkMeta.label} (4sn)</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-stone-400">Pet Takısı (Tasma):</span>
                            <span className="text-sky-300">Sv.{collarLv}/{MAX_PET_COLLAR_LEVEL} (+%{collarLv * 12})</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {isOwned && !isActive && (
                      <button
                        onClick={() => onSelectPet(id)}
                        className="min-h-[36px] px-2.5 rounded-md bg-sky-600/25 hover:bg-sky-600/40 border border-sky-500/40 text-sky-200 text-[11px] font-semibold cursor-pointer"
                      >
                        Yanına Al
                      </button>
                    )}
                    <button
                      onClick={() => onFeedPet(id)}
                      disabled={!canAfford}
                      className="flex-1 min-h-[36px] px-2 rounded-md bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                    >
                      {isMax
                        ? 'Maks. Seviye'
                        : `${isOwned ? 'Besle (+1)' : 'Sahiplen'} · ${cost.toLocaleString('tr-TR')}A`}
                    </button>
                    {!isMax && (
                      <button
                        onClick={() => onFeedPet(id, true)}
                        disabled={!canAfford}
                        title="Altının yettiği kadar besle"
                        className="min-h-[36px] px-2.5 rounded-md bg-amber-500/25 hover:bg-amber-500/40 disabled:opacity-35 border border-amber-500/45 text-amber-200 font-bold text-[11px] cursor-pointer"
                      >
                        MAKS
                      </button>
                    )}
                    {isOwned && (() => {
                      const cLv = player.petGearLevels?.[id] ?? 0;
                      const cCost = getPetCollarCost(cLv);
                      const cMax = cLv >= MAX_PET_COLLAR_LEVEL;
                      const canCollar = !cMax && player.gold >= cCost.gold && player.materials.arcaneDust >= cCost.arcaneDust;
                      return (
                        <div className="w-full flex gap-1.5">
                          <button
                            onClick={() => onUpgradePetCollar(id)}
                            disabled={!canCollar}
                            className="flex-1 min-h-[32px] px-2 rounded-md bg-purple-600/25 hover:bg-purple-600/40 disabled:opacity-35 border border-purple-500/40 text-purple-200 text-[10px] font-semibold cursor-pointer"
                          >
                            {cMax
                              ? 'Tasma Maks. (+%120)'
                              : `Tasma +1 (${cCost.gold.toLocaleString('tr-TR')}A · ${cCost.arcaneDust} Öz)`}
                          </button>
                          {!cMax && (
                            <button
                              onClick={() => onUpgradePetCollar(id, true)}
                              disabled={!canCollar}
                              className="min-h-[32px] px-2.5 rounded-md bg-purple-600 hover:bg-purple-500 disabled:opacity-35 text-white text-[10px] font-bold cursor-pointer"
                            >
                              MAKS
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SubTab 5: Repeatable Bounty Quests & Permanent Achievements */}
      {subTab === 'quests' && (
        <div className="space-y-3">
          {/* Repeatable Bounty Quests */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-sky-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Dönen Zindan Görevleri
              </h4>
              <div className="flex items-center gap-2">
                {claimableBounty > 0 && (
                  <button
                    onClick={onClaimAllBounties}
                    className="min-h-[28px] px-2.5 rounded bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-[11px] cursor-pointer"
                  >
                    Tümünü Al ({claimableBounty})
                  </button>
                )}
                <span className="text-[11px] text-stone-400 hidden sm:inline">Bittikçe yenilenir</span>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {bounties.map((bq) => {
                const prog = Math.min(bq.target, bq.progress);
                const pct = Math.min(100, (prog / Math.max(1, bq.target)) * 100);
                const ready = bq.progress >= bq.target;
                const rewards = [`+${bq.rewardGold.toLocaleString('tr-TR')}A`];
                if (bq.rewardPowder > 0) rewards.push(`+${bq.rewardPowder} Toz`);
                if (bq.rewardFragment > 0) rewards.push(`+${bq.rewardFragment} Kadim`);
                if (bq.rewardEssence > 0) rewards.push(`+${bq.rewardEssence} Öz`);
                if (bq.rewardTickets > 0) rewards.push(`+${bq.rewardTickets} Bilet`);
                return (
                  <div
                    key={bq.id}
                    className={`rounded-lg border p-2.5 space-y-1.5 ${
                      ready
                        ? 'bg-[#1a2232] border-sky-400/60'
                        : 'bg-[#11151d] border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-stone-100">{bq.title}</span>
                      <button
                        onClick={() => onClaimBounty(bq.id)}
                        disabled={!ready}
                        className="min-h-[30px] px-2.5 rounded bg-sky-500 hover:bg-sky-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer shrink-0"
                      >
                        {ready ? 'Ödülü Al' : `${prog}/${bq.target}`}
                      </button>
                    </div>
                    <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-[width] duration-200 ${ready ? 'bg-sky-400' : 'bg-amber-500/80'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-[10px] font-mono-tabular text-amber-300">
                      Ödül: {rewards.join(' · ')}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
            <h4 className="text-sm font-semibold text-stone-100 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              Kalıcı Başarımlar
            </h4>
            <div className="flex items-center gap-2">
              {claimableAch > 0 && (
                <button
                  onClick={onClaimAllAchievements}
                  className="min-h-[28px] px-2.5 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-[11px] cursor-pointer"
                >
                  Tümünü Al ({claimableAch})
                </button>
              )}
              <span className="text-xs font-mono-tabular text-stone-400">
                {claimedSet.size} / {ACHIEVEMENTS.length}
              </span>
            </div>
          </div>

          <div className="space-y-2 xl:max-h-[340px] xl:overflow-y-auto xl:pr-1">
            {ACHIEVEMENTS.map((ach) => {
              const rawProg = ach.getProgress(player, stats);
              const prog = Math.min(ach.target, rawProg);
              const pct = Math.min(100, (prog / ach.target) * 100);
              const isClaimed = claimedSet.has(ach.id);
              const isReady = !isClaimed && rawProg >= ach.target;

              const rewardParts = [`+${ach.reward.gold.toLocaleString('tr-TR')} Altın`];
              if (ach.reward.materials) {
                for (const [mId, qty] of Object.entries(ach.reward.materials)) {
                  if (qty && qty > 0) {
                    rewardParts.push(`+${qty} ${MATERIAL_META[mId as MaterialId].label}`);
                  }
                }
              }

              return (
                <div
                  key={ach.id}
                  className={`rounded-lg border p-3 flex flex-col gap-2 ${
                    isClaimed
                      ? 'bg-[#0e121a] border-white/5 opacity-70'
                      : isReady
                      ? 'bg-[#1a1f2d] border-amber-500/50'
                      : 'bg-[#11151d] border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-stone-100">{ach.title}</div>
                      <div className="text-[11px] text-stone-400 mt-0.5">{ach.description}</div>
                    </div>
                    {isClaimed ? (
                      <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1 shrink-0">
                        <Check className="w-3.5 h-3.5" /> Alındı
                      </span>
                    ) : (
                      <button
                        onClick={() => onClaimAchievement(ach.id)}
                        disabled={!isReady}
                        className="min-h-[34px] px-2.5 rounded-md bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-semibold text-[11px] shrink-0 transition-colors cursor-pointer"
                      >
                        {isReady ? 'Ödülü Al' : 'Devam Ediyor'}
                      </button>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-[width] duration-200 ${
                          isClaimed ? 'bg-emerald-500' : isReady ? 'bg-amber-400' : 'bg-sky-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono-tabular gap-2">
                      <span className="text-stone-400 truncate">
                        Ödül: <span className="text-amber-300">{rewardParts.join(' · ')}</span>
                      </span>
                      <span className="text-stone-300 shrink-0">
                        {prog} / {ach.target}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* SubTab 6: Deep Progression (Constellation, Subclass, Bestiary, Relics, Curses, Tactics, Titles) */}
      {subTab === 'deep' && (
        <DeepProgressSection
          player={player}
          onSelectSubclass={onSelectSubclass}
          onUpgradeConstellation={onUpgradeConstellation}
          onConvertStarPoints={onConvertStarPoints}
          onToggleCurse={onToggleCurse}
          onToggleTactic={onToggleTactic}
          onSelectTitle={onSelectTitle}
          nestedNavRequest={
            navRequest?.subTab === 'deep'
              ? { nonce: navRequest.nonce, tab: navRequest.nestedTab }
              : undefined
          }
        />
      )}
      {/* SubTab 7: Metin2 / Knight Online / Diablo 4 Crossover Pack */}
      {subTab === 'crossover' && (
        <CrossoverCharacterTab
          player={player}
          handlers={crossoverHandlers}
          nestedNavRequest={
            navRequest?.subTab === 'crossover'
              ? { nonce: navRequest.nonce, sub: navRequest.nestedTab }
              : undefined
          }
        />
      )}
    </div>
  );
}, arePanelDataPropsEqual);

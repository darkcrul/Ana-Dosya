import React, { useState } from 'react';
import {
  Activity,
  Award,
  Bookmark,
  Check,
  Cloud,
  Copy,
  Crown,
  Filter,
  Flame,
  MapPin,
  RotateCcw,
  Share2,
  Shield,
  Sparkles,
  Swords,
  Timer,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { RARITY_META } from '../data/itemsAndStones';
import {
  computeCollectionProgress,
  createDefaultLootFilter,
  DAILY_GOAL_DEFS,
  decodeBuildShareCode,
  DecodedBuildShare,
  DPS_SOURCE_META,
  DpsSnapshot,
  DpsSourceKey,
  encodeBuildShareCode,
  ensureDailyGoalsFresh,
  EventRoomDef,
  getCurrentWeeklyChallenge,
  RARITY_ORDER,
  WORLD_BOSS_DURATION_SEC,
  WORLD_BOSS_TIERS,
} from '../data/v2Systems';
import { HERO_CLASSES } from '../data/classes';
import { BuildPreset, LootFilterConfig, PlayerProgress, Rarity, SpecialDungeonMode } from '../types/game';
import { GuideTarget } from '../utils/liveAdvisor';
import { CloudSyncTab } from './CloudSyncTab';

export type V2HubTab = 'town' | 'loot' | 'dps' | 'presets' | 'events' | 'collection' | 'cloud';

interface LootSessionStats {
  salvaged: number;
  sold: number;
  goldEarned: number;
  autoLocked: number;
}

interface V2HubModalProps {
  initialTab?: V2HubTab;
  player: PlayerProgress;
  dps: DpsSnapshot;
  dpsHistory: number[];
  lootStats: LootSessionStats;
  specialMode: SpecialDungeonMode | null;
  pendingEventRoom: EventRoomDef | null;
  onUpdateLootFilter: (next: LootFilterConfig) => void;
  onApplyFilterToBag: () => void;
  onResetDps: () => void;
  onSavePreset: (slotId: string, name: string) => void;
  onApplyPreset: (preset: BuildPreset) => void;
  onApplySharedSkills: (shared: DecodedBuildShare) => void;
  onDeletePreset: (slotId: string) => void;
  onStartMode: (mode: SpecialDungeonMode) => void;
  onOpenEventRoom: () => void;
  onClaimDailyGoal: (goalId: 'kills' | 'bosses' | 'upgrades') => void;
  onRestoreCloudSave: (data: PlayerProgress) => void;
  onNavigate: (target: GuideTarget) => void;
  onClose: () => void;
}

export const V2HubModal: React.FC<V2HubModalProps> = ({
  initialTab = 'town',
  player,
  dps,
  dpsHistory,
  lootStats,
  specialMode,
  pendingEventRoom,
  onUpdateLootFilter,
  onApplyFilterToBag,
  onResetDps,
  onSavePreset,
  onApplyPreset,
  onApplySharedSkills,
  onDeletePreset,
  onStartMode,
  onOpenEventRoom,
  onClaimDailyGoal,
  onRestoreCloudSave,
  onNavigate,
  onClose,
}) => {
  const [tab, setTab] = useState<V2HubTab>(initialTab);
  const [presetName, setPresetName] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shareInput, setShareInput] = useState('');
  const [decodedPreview, setDecodedPreview] = useState<DecodedBuildShare | null>(null);
  const [decodeErr, setDecodeErr] = useState('');

  const filter = player.lootFilter ?? createDefaultLootFilter();
  const presets = player.buildPresets ?? [];
  const weekly = getCurrentWeeklyChallenge();
  const isThisWeek = player.weeklyWeekKey === weekly.weekKey;
  const weeklyBest = isThisWeek ? player.weeklyBestWave ?? 0 : 0;
  const dailyGoals = ensureDailyGoalsFresh(player.dailyGoals);
  const collection = computeCollectionProgress(player);

  const liveDps = dps.elapsedSec > 0.5 ? Math.round(dps.totalDamage / dps.elapsedSec) : 0;
  const sourceOrder: DpsSourceKey[] = [
    'hero_basic',
    'hero_skill',
    'hero_combo',
    'party',
    'pet',
    'bond_ult',
  ];
  const topSkills = Object.values(dps.bySkill)
    .sort((a, b) => b.damage - a.damage)
    .slice(0, 6);

  const tabs: Array<{ id: V2HubTab; label: string; icon: React.ReactNode }> = [
    { id: 'town', label: 'Kasaba', icon: <MapPin className="w-3.5 h-3.5" /> },
    { id: 'loot', label: 'Filtre 2.0', icon: <Filter className="w-3.5 h-3.5" /> },
    { id: 'dps', label: 'DPS', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'presets', label: 'Buildler', icon: <Bookmark className="w-3.5 h-3.5" /> },
    { id: 'events', label: 'Etkinlik', icon: <Trophy className="w-3.5 h-3.5" /> },
    { id: 'collection', label: 'Koleksiyon', icon: <Award className="w-3.5 h-3.5" /> },
    { id: 'cloud', label: 'Bulut', icon: <Cloud className="w-3.5 h-3.5" /> },
  ];

  const handleCopyShare = (preset: BuildPreset) => {
    const code = encodeBuildShareCode(preset, {
      heroClass: player.heroClass,
      level: player.level,
      floor: player.currentFloor,
    });
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedId(preset.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDecode = () => {
    const res = decodeBuildShareCode(shareInput);
    if (!res) {
      setDecodedPreview(null);
      setDecodeErr('Geçersiz kod. ZY2: ile başlayan bir build kodu yapıştır.');
    } else {
      setDecodeErr('');
      setDecodedPreview(res);
    }
  };

  const townShortcuts: Array<{
    title: string;
    desc: string;
    accent: string;
    target: GuideTarget;
  }> = [
    {
      title: 'Biyolog Araştırmaları',
      desc: 'Kalıcı görev bonusları & Özüt',
      accent: '#22c55e',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'biologist' },
    },
    {
      title: 'Ejderha Simya Çarkı',
      desc: 'Cor Draconis & 6’lı set bonusu',
      accent: '#38bdf8',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'alchemy' },
    },
    {
      title: 'Omuz Kuşağı',
      desc: 'Eşya emdir & oran yükselt',
      accent: '#f43f5e',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'sash' },
    },
    {
      title: 'Unique Takı (KO)',
      desc: 'Old → +1/+2/+3 birleştirme',
      accent: '#fbbf24',
      target: { kind: 'workspace', tab: 'character', subTab: 'crossover', nestedTab: 'unique' },
    },
    {
      title: 'Demirci & Masterwork',
      desc: '+15, Evrim, Aktarım, Ustalık',
      accent: '#f97316',
      target: { kind: 'workspace', tab: 'blacksmith', subTab: 'enchant' },
    },
    {
      title: 'Kara Borsa Tüccarı',
      desc: 'Süreli nadir taş & malzeme',
      accent: '#10b981',
      target: { kind: 'workspace', tab: 'blacksmith', subTab: 'market' },
    },
    {
      title: 'Taş Ocağı & Simya',
      desc: 'Birleştirme, Kutsama, Hibrit',
      accent: '#22d3ee',
      target: { kind: 'workspace', tab: 'stones', subTab: 'alchemy' },
    },
    {
      title: 'Özel Zindanlar & Kule',
      desc: 'Kaos Taşı, MS, Kadim Kule',
      accent: '#a855f7',
      target: { kind: 'special_modal' },
    },
    {
      title: 'Yıldız Takımyıldızı',
      desc: 'Prestijlerde kalıcı güç ağacı',
      accent: '#c084fc',
      target: { kind: 'workspace', tab: 'character', subTab: 'deep', nestedTab: 'constellation' },
    },
  ];

  const slotTemplates = [
    { id: 'preset_boss', fallbackName: 'Boss Avı' },
    { id: 'preset_farm', fallbackName: 'Hızlı Farm' },
    { id: 'preset_tower', fallbackName: 'Kule Tırmanışı' },
  ];

  return (
    <div className="fixed inset-0 z-[65] bg-black/85 flex items-center justify-center p-2.5 sm:p-4">
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col bg-[#141821] border border-amber-500/45 rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 bg-[#0f131b] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-stone-100 flex items-center gap-2">
                <span>Komuta Merkezi</span>
                <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300">
                  V2.5
                </span>
              </h3>
              <p className="text-[11px] text-stone-400 truncate">
                Filtre 2.0, Canlı DPS Grafiği, Koleksiyon, Günlük Hedefler & Bulut Sıralama
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] text-stone-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex overflow-x-auto no-scrollbar gap-1 p-1.5 sm:p-2 bg-[#10141c] border-b border-white/10 shrink-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`shrink-0 flex-1 min-w-fit min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-amber-600 text-stone-950'
                  : 'bg-[#191f2b] text-stone-300 hover:bg-[#232b3b]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 p-4 overflow-y-auto space-y-4 text-xs">
          {/* TAB 1: TOWN / HUB */}
          {tab === 'town' && (
            <div className="space-y-3">
              {pendingEventRoom && (
                <div className="rounded-xl border border-fuchsia-500/50 bg-fuchsia-950/30 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-fuchsia-300 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      Olay Odası Bekliyor: {pendingEventRoom.title}
                    </div>
                    <div className="text-[11px] text-stone-300">{pendingEventRoom.desc}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenEventRoom();
                    }}
                    className="min-h-[36px] px-3 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-bold text-[11px] cursor-pointer"
                  >
                    Odaya Gir
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {townShortcuts.map((s) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => {
                      onNavigate(s.target);
                      onClose();
                    }}
                    className="text-left rounded-xl bg-[#0e121a] hover:bg-[#161c28] border border-white/10 hover:border-amber-500/40 p-3 transition-colors cursor-pointer space-y-1"
                  >
                    <div className="font-semibold text-xs" style={{ color: s.accent }}>
                      {s.title}
                    </div>
                    <div className="text-[11px] text-stone-400">{s.desc}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                <div className="rounded-lg bg-[#0d1017] border border-white/10 p-2.5 text-center">
                  <div className="text-[10px] text-stone-400">Canlı DPS</div>
                  <div className="text-sm font-mono-tabular font-bold text-amber-300">
                    {liveDps.toLocaleString('tr-TR')}/sn
                  </div>
                </div>
                <div className="rounded-lg bg-[#0d1017] border border-white/10 p-2.5 text-center">
                  <div className="text-[10px] text-stone-400">Otomatik İşlem</div>
                  <div className="text-sm font-mono-tabular font-bold text-emerald-300">
                    {lootStats.salvaged + lootStats.sold}
                  </div>
                </div>
                <div className="rounded-lg bg-[#0d1017] border border-white/10 p-2.5 text-center">
                  <div className="text-[10px] text-stone-400">Dünya Bossu Rekor</div>
                  <div className="text-sm font-mono-tabular font-bold text-rose-300">
                    {(player.worldBossBestDmg ?? 0).toLocaleString('tr-TR')}
                  </div>
                </div>
                <div className="rounded-lg bg-[#0d1017] border border-white/10 p-2.5 text-center">
                  <div className="text-[10px] text-stone-400">Haftalık En İyi</div>
                  <div className="text-sm font-mono-tabular font-bold text-sky-300">
                    D{weeklyBest}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SMART LOOT FILTER */}
          {tab === 'loot' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#0e121a] border border-emerald-500/35 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-display text-sm font-bold text-emerald-300">
                    Akıllı Ganimet Filtresi
                  </div>
                  <p className="text-[11px] text-stone-400">
                    Eşya düştüğü anda kurallara göre korur, kilitler veya otomatik parçalar/satar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateLootFilter({ ...filter, enabled: !filter.enabled })}
                  className={`min-h-[38px] px-4 rounded-lg font-bold text-xs cursor-pointer transition-colors ${
                    filter.enabled
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-stone-950'
                      : 'bg-[#1d2330] hover:bg-[#2a3345] text-stone-300 border border-white/10'
                  }`}
                >
                  {filter.enabled ? 'FİLTRE AKTİF' : 'FİLTRE KAPALI'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-2">
                  <div className="font-semibold text-stone-200">Elenen Eşyalara Ne Yapılsın?</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['salvage', 'sell'] as const).map((act) => (
                      <button
                        key={act}
                        type="button"
                        onClick={() => onUpdateLootFilter({ ...filter, action: act })}
                        className={`min-h-[36px] rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          filter.action === act
                            ? 'bg-amber-600/20 border-amber-500 text-amber-300'
                            : 'bg-[#161b26] border-white/10 text-stone-300'
                        }`}
                      >
                        {act === 'salvage' ? 'Otomatik Parçala' : 'Otomatik Sat'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-2">
                  <div className="font-semibold text-stone-200">En Düşük Saklanacak Nadirlik</div>
                  <div className="flex flex-wrap gap-1">
                    {RARITY_ORDER.map((r: Rarity) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => onUpdateLootFilter({ ...filter, minKeepRarity: r })}
                        className={`px-2 py-1.5 rounded-md border text-[10px] font-bold cursor-pointer ${
                          filter.minKeepRarity === r
                            ? 'bg-white/15 border-amber-400'
                            : 'bg-[#161b26] border-white/10 opacity-75'
                        }`}
                        style={{ color: RARITY_META[r].color }}
                      >
                        {RARITY_META[r].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-2.5">
                <div className="font-semibold text-stone-200">İstisna & Otomatik Koruma Kuralları</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { key: 'keepIfUpgrade', label: 'Takılı Eşyadan Güçlüyse Her Zaman Sakla' },
                    { key: 'keepIfPotentialUpgrade', label: 'Potansiyel Yükseltmeyse Sakla (+eşitlendiğinde)' },
                    { key: 'keepSets', label: 'Set Parçalarını Her Zaman Sakla' },
                    { key: 'keepGreaterAffix', label: 'Büyük Efsunlu (Greater) Eşyaları Sakla' },
                    { key: 'autoLockMythic', label: 'Mitik Eşyaları Otomatik Kilitle' },
                    { key: 'autoLockLegendary', label: 'Efsanevi Eşyaları Otomatik Kilitle' },
                  ].map((opt) => {
                    const checked = Boolean(filter[opt.key as keyof LootFilterConfig]);
                    return (
                      <label
                        key={opt.key}
                        className="flex items-center gap-2 min-h-[38px] p-2 rounded-lg bg-[#141924] border border-white/5 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            onUpdateLootFilter({ ...filter, [opt.key]: e.target.checked })
                          }
                          className="accent-emerald-500"
                        />
                        <span className="text-[11px] text-stone-200">{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={onApplyFilterToBag}
                  disabled={!filter.enabled}
                  className="w-full min-h-[38px] rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-[#1d2330] disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer transition-colors"
                >
                  Filtreyi Mevcut Çantaya Uygula (Kilitli Eşyalara Dokunmaz)
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="flex items-center justify-between gap-2 bg-[#141924] border border-white/5 rounded-lg px-3 py-2">
                    <span className="text-[11px] text-stone-300">Min. Soket Koruması</span>
                    <select
                      value={filter.minKeepSockets}
                      onChange={(e) =>
                        onUpdateLootFilter({ ...filter, minKeepSockets: Number(e.target.value) })
                      }
                      className="bg-[#0d1017] border border-white/15 rounded px-2 py-1 text-[11px] text-amber-300"
                    >
                      <option value={0}>Kapalı</option>
                      <option value={2}>2+ Soket</option>
                      <option value={3}>3+ Soket</option>
                      <option value={4}>4 Soket</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between gap-2 bg-[#141924] border border-white/5 rounded-lg px-3 py-2">
                    <span className="text-[11px] text-stone-300">Min. Kalite Koruması</span>
                    <select
                      value={filter.minKeepQuality}
                      onChange={(e) =>
                        onUpdateLootFilter({ ...filter, minKeepQuality: Number(e.target.value) })
                      }
                      className="bg-[#0d1017] border border-white/15 rounded px-2 py-1 text-[11px] text-amber-300"
                    >
                      <option value={0}>Kapalı</option>
                      <option value={100}>K%100+</option>
                      <option value={105}>K%105+</option>
                      <option value={108}>K%108+</option>
                      <option value={112}>K%112+</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between gap-2 bg-[#141924] border border-white/5 rounded-lg px-3 py-2">
                    <span className="text-[11px] text-stone-300">Min. Kademe Koruması</span>
                    <select
                      value={filter.keepMinItemTier ?? 0}
                      onChange={(e) =>
                        onUpdateLootFilter({ ...filter, keepMinItemTier: Number(e.target.value) })
                      }
                      className="bg-[#0d1017] border border-white/15 rounded px-2 py-1 text-[11px] text-cyan-300"
                    >
                      <option value={0}>Kapalı</option>
                      <option value={60}>K60+ (Saf Beyaz)</option>
                      <option value={120}>K120+ (Ezeli)</option>
                      <option value={200}>K200+ (Astral)</option>
                      <option value={250}>K250+ (Tanrısal)</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between gap-2 bg-[#141924] border border-white/5 rounded-lg px-3 py-2">
                    <span className="text-[11px] text-stone-300">Oto-Kilit Kademe</span>
                    <select
                      value={filter.autoLockMinItemTier ?? 0}
                      onChange={(e) =>
                        onUpdateLootFilter({ ...filter, autoLockMinItemTier: Number(e.target.value) })
                      }
                      className="bg-[#0d1017] border border-white/15 rounded px-2 py-1 text-[11px] text-fuchsia-300"
                    >
                      <option value={0}>Kapalı</option>
                      <option value={60}>K60+ Otomatik Kilitle</option>
                      <option value={120}>K120+ Otomatik Kilitle</option>
                      <option value={200}>K200+ Otomatik Kilitle</option>
                      <option value={250}>K250+ Otomatik Kilitle</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-lg bg-[#0d1017] border border-white/10 p-2 text-center">
                  <div className="text-[10px] text-stone-400">Parçalanan</div>
                  <div className="text-sm font-mono-tabular font-bold text-purple-300">{lootStats.salvaged}</div>
                </div>
                <div className="rounded-lg bg-[#0d1017] border border-white/10 p-2 text-center">
                  <div className="text-[10px] text-stone-400">Satılan</div>
                  <div className="text-sm font-mono-tabular font-bold text-amber-300">{lootStats.sold}</div>
                </div>
                <div className="rounded-lg bg-[#0d1017] border border-white/10 p-2 text-center">
                  <div className="text-[10px] text-stone-400">Oto Altın</div>
                  <div className="text-sm font-mono-tabular font-bold text-yellow-300">
                    {lootStats.goldEarned.toLocaleString('tr-TR')}
                  </div>
                </div>
                <div className="rounded-lg bg-[#0d1017] border border-white/10 p-2 text-center">
                  <div className="text-[10px] text-stone-400">Oto Kilitlenen</div>
                  <div className="text-sm font-mono-tabular font-bold text-sky-300">{lootStats.autoLocked}</div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: REAL-TIME DPS METER */}
          {tab === 'dps' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0e121a] border border-sky-500/35 p-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1 min-w-0">
                  <div>
                    <div className="text-[10px] text-stone-400">Canlı DPS</div>
                    <div className="text-base font-mono-tabular font-bold text-amber-300">
                      {liveDps.toLocaleString('tr-TR')}/sn
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-stone-400">Toplam Hasar</div>
                    <div className="text-base font-mono-tabular font-bold text-stone-100">
                      {dps.totalDamage.toLocaleString('tr-TR')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-stone-400">Rekor Vuruş</div>
                    <div className="text-base font-mono-tabular font-bold text-rose-400">
                      {dps.peakHit.toLocaleString('tr-TR')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-stone-400">Süre / Kesim</div>
                    <div className="text-base font-mono-tabular font-bold text-emerald-300">
                      {Math.floor(dps.elapsedSec)}sn · {dps.kills}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onResetDps}
                  className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] border border-white/10 text-[11px] text-stone-200 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Sıfırla
                </button>
              </div>

              {/* 60s Rolling DPS Sparkline */}
              <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-stone-200">Son 60 Saniye DPS Eğrisi</span>
                  <span className="font-mono-tabular text-sky-300">
                    Zirve: {Math.max(0, ...dpsHistory).toLocaleString('tr-TR')}/sn
                  </span>
                </div>
                {dpsHistory.length < 2 ? (
                  <div className="h-[68px] flex items-center justify-center text-[11px] text-stone-500">
                    Grafik birkaç saniye içinde oluşacak...
                  </div>
                ) : (() => {
                  const maxVal = Math.max(1, ...dpsHistory);
                  const pts = dpsHistory
                    .map((v, i) => {
                      const x = (i / Math.max(1, dpsHistory.length - 1)) * 100;
                      const y = 94 - (v / maxVal) * 86;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ');
                  const areaPts = `0,98 ${pts} 100,98`;
                  return (
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-[68px]">
                      <polygon points={areaPts} fill="rgba(56,189,248,0.16)" />
                      <polyline
                        points={pts}
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="2"
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                  );
                })()}
              </div>

              <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-2">
                <div className="font-semibold text-stone-200">Hasar Kaynağı Dağılımı</div>
                {sourceOrder.map((src) => {
                  const val = dps.bySource[src] ?? 0;
                  const pct = dps.totalDamage > 0 ? (val / dps.totalDamage) * 100 : 0;
                  const meta = DPS_SOURCE_META[src];
                  return (
                    <div key={src} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold" style={{ color: meta.color }}>
                          {meta.label}
                        </span>
                        <span className="font-mono-tabular text-stone-300">
                          {val.toLocaleString('tr-TR')} ({pct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-stone-800 rounded-full overflow-hidden">
                        <div
                          className="h-full transition-[width] duration-300"
                          style={{ width: `${Math.min(100, pct)}%`, backgroundColor: meta.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {topSkills.length > 0 && (
                <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-2">
                  <div className="font-semibold text-stone-200">En Çok Vuran Yetenekler</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {topSkills.map((sk) => {
                      const pct = dps.totalDamage > 0 ? (sk.damage / dps.totalDamage) * 100 : 0;
                      return (
                        <div
                          key={sk.name}
                          className="rounded-lg bg-[#141924] border border-white/5 px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold truncate" style={{ color: sk.color }}>
                              {sk.name}
                            </div>
                            <div className="text-[10px] text-stone-400">
                              {sk.hits} isabet · %{pct.toFixed(1)}
                            </div>
                          </div>
                          <div className="font-mono-tabular font-bold text-stone-100 shrink-0">
                            {sk.damage.toLocaleString('tr-TR')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: FULL BUILD PRESETS + SHARE CODE */}
          {tab === 'presets' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#0e121a] border border-amber-500/30 p-3 space-y-2">
                <div className="font-display text-sm font-bold text-amber-300">
                  Tam Build Şablonları (Ekipman + Yetenek + Taktik + Lanet + Yoldaş)
                </div>
                <p className="text-[11px] text-stone-400">
                  Tek tıkla Boss Avı, Hızlı Farm veya Kule dizilimlerine geç. Kaydettiğin build’i kod olarak arkadaşınla paylaşabilirsin.
                </p>
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value.slice(0, 24))}
                  placeholder="İsteğe bağlı özel şablon adı (kaydederken kullanılır)"
                  className="w-full min-h-[36px] px-3 rounded-lg bg-[#0a0d12] border border-white/10 text-xs text-stone-100 placeholder:text-stone-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {slotTemplates.map((slot) => {
                  const saved = presets.find((p) => p.id === slot.id);
                  const displayName = saved?.name ?? slot.fallbackName;
                  return (
                    <div
                      key={slot.id}
                      className="rounded-xl bg-[#0d1017] border border-white/10 p-3 flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1">
                        <div className="font-semibold text-stone-100 truncate">{displayName}</div>
                        {saved ? (
                          <div className="text-[10px] text-emerald-300 space-y-0.5">
                            <div>{Object.values(saved.equipmentIds).filter(Boolean).length} ekipman kayıtlı</div>
                            <div>
                              {(saved.activeTactics?.length ?? 0)} taktik · {(saved.activeCurses?.length ?? 0)} lanet
                            </div>
                          </div>
                        ) : (
                          <div className="text-[10px] text-stone-500">Henüz kayıtlı değil</div>
                        )}
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSavePreset(slot.id, presetName.trim() || displayName)}
                          className="min-h-[34px] rounded-lg bg-amber-600/25 hover:bg-amber-600/40 border border-amber-500/40 text-amber-200 font-semibold text-[11px] cursor-pointer"
                        >
                          Mevcut Build’i Kaydet
                        </button>
                        {saved && (
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => onApplyPreset(saved)}
                              className="flex-1 min-h-[34px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                            >
                              Yükle
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyShare(saved)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-sky-600/25 hover:bg-sky-600/40 border border-sky-500/40 text-sky-300 cursor-pointer"
                              title="Paylaşım kodunu kopyala"
                            >
                              {copiedId === saved.id ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeletePreset(saved.id)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/35 text-rose-300 cursor-pointer"
                              title="Sil"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Build Share Code Inspector */}
              <div className="rounded-xl bg-[#0d1017] border border-sky-500/30 p-3 space-y-2">
                <div className="font-semibold text-sky-300 flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5" />
                  Build Kodu İncele (ZY2:...)
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={shareInput}
                    onChange={(e) => setShareInput(e.target.value)}
                    placeholder="Arkadaşının paylaştığı ZY2:... kodunu yapıştır"
                    className="flex-1 min-w-0 min-h-[36px] px-3 rounded-lg bg-[#090c11] border border-white/10 text-[11px] text-stone-100 placeholder:text-stone-500"
                  />
                  <button
                    type="button"
                    onClick={handleDecode}
                    className="min-h-[36px] px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-stone-950 font-bold text-[11px] cursor-pointer shrink-0"
                  >
                    İncele
                  </button>
                </div>
                {decodeErr && <div className="text-[11px] text-rose-400">{decodeErr}</div>}
                {decodedPreview && (
                  <div className="rounded-lg bg-[#141924] border border-sky-500/25 p-2.5 text-[11px] space-y-1">
                    <div className="font-bold text-stone-100">
                      {decodedPreview.name} —{' '}
                      <span className="text-amber-300">
                        {HERO_CLASSES[decodedPreview.heroClass as keyof typeof HERO_CLASSES]?.name ??
                          decodedPreview.heroClass}
                      </span>{' '}
                      (Sv.{decodedPreview.level} · Kat {decodedPreview.floor})
                    </div>
                    <div className="text-stone-300">
                      Taktikler: {decodedPreview.activeTactics.length > 0 ? decodedPreview.activeTactics.join(', ') : 'Yok'} · Lanetler: {decodedPreview.activeCurses.length}
                    </div>
                    <div className="text-emerald-300">
                      Yetenek Puanı Kullanımı: {Object.values(decodedPreview.skillRanks).reduce((a, b) => a + b, 0)} normal rank
                    </div>
                    {decodedPreview.heroClass === player.heroClass ? (
                      <button
                        type="button"
                        onClick={() => onApplySharedSkills(decodedPreview)}
                        className="mt-1.5 min-h-[34px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                      >
                        Yetenek Dizilimini Kendi Karakterime Uygula
                      </button>
                    ) : (
                      <div className="text-[10px] text-amber-300 pt-1">
                        Bu dizilim farklı bir sınıfa ait olduğu için doğrudan uygulanamaz.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: WORLD BOSS & WEEKLY RIFT */}
          {tab === 'events' && (
            <div className="space-y-3">
              {/* World Boss */}
              <div className="rounded-xl border border-rose-500/45 bg-rose-950/20 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="font-display text-sm font-bold text-rose-300 flex items-center gap-1.5">
                      <Flame className="w-4 h-4" />
                      Dünya Bossu: Kadim Felankor ({WORLD_BOSS_DURATION_SEC} sn)
                    </div>
                    <p className="text-[11px] text-stone-300">
                      60 saniye boyunca ölümsüz dev bossa maksimum hasarı vur! Kademene göre sandık, altın, Kadim Parça ve Kader Özü kazan.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(specialMode)}
                    onClick={() => {
                      onStartMode('world_boss');
                      onClose();
                    }}
                    className="min-h-[40px] px-4 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:bg-[#1d2330] disabled:text-stone-500 text-white font-bold text-xs cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                  >
                    <Timer className="w-3.5 h-3.5" />
                    {specialMode ? 'Özel Mod Aktif' : 'Sınava Gir (Ücretsiz)'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="text-stone-400">En İyi Rekor:</span>
                  <span className="font-mono-tabular font-bold text-amber-300">
                    {(player.worldBossBestDmg ?? 0).toLocaleString('tr-TR')} Hasar
                  </span>
                  {player.worldBossBestTier && (
                    <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 font-bold">
                      {player.worldBossBestTier}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {WORLD_BOSS_TIERS.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-lg bg-[#0d1017] border border-white/10 p-2 text-center space-y-0.5"
                    >
                      <div className="text-[11px] font-bold" style={{ color: t.color }}>
                        {t.label}
                      </div>
                      <div className="text-[10px] font-mono-tabular text-stone-300">
                        {(t.minDmg / 1000).toLocaleString('tr-TR')}K+
                      </div>
                      <div className="text-[9px] text-stone-400">
                        {t.chests} Sandık · {t.frag} Kadim
                        {t.essence > 0 ? ` · +${t.essence} Öz` : ''}
                      </div>
                    </div>
                  ))}
                </div>

                {(player.worldBossHistory ?? []).length > 0 && (
                  <div className="rounded-lg bg-[#0d1017] border border-white/10 p-2.5 space-y-1">
                    <div className="text-[10px] font-semibold text-stone-300">Son 5 Dünya Bossu Koşusu</div>
                    <div className="space-y-1">
                      {(player.worldBossHistory ?? []).slice(0, 5).map((h, idx) => (
                        <div key={`${h.at}-${idx}`} className="flex items-center justify-between text-[10px] font-mono-tabular text-stone-400">
                          <span>#{idx + 1} · {h.tier}</span>
                          <span className="text-amber-300">{h.dmg.toLocaleString('tr-TR')} Hasar</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Weekly Challenge Rift */}
              <div
                className="rounded-xl border p-4 space-y-2.5"
                style={{
                  borderColor: `${weekly.color}66`,
                  backgroundColor: `${weekly.color}14`,
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Crown className="w-4 h-4" style={{ color: weekly.color }} />
                      <span className="font-display text-sm font-bold" style={{ color: weekly.color }}>
                        {weekly.title}
                      </span>
                      <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-black/40 border border-white/15 text-stone-200">
                        {weekly.weekKey}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-200">{weekly.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(specialMode)}
                    onClick={() => {
                      onStartMode('weekly_rift');
                      onClose();
                    }}
                    className="min-h-[40px] px-4 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-[#1d2330] disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    {specialMode ? 'Özel Mod Aktif' : 'Meydan Oku (Ücretsiz)'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-stone-300">
                  <span>
                    Bu Haftaki Rekor:{' '}
                    <strong className="font-mono-tabular text-sky-300">Dalga {weeklyBest}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <Shield className="w-3 h-3" /> Her 3. dalgada Boss → +1 Sandık, +2 Kadim Parça, +1 Kader Özü
                  </span>
                </div>
              </div>
            </div>
          )}
          {/* TAB 6: COLLECTION SHOWCASE & DAILY 3 MINI GOALS */}
          {tab === 'collection' && (
            <div className="space-y-3">
              {/* Daily 3 Mini Goals */}
              <div className="rounded-xl bg-[#0e121a] border border-emerald-500/35 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-bold text-emerald-300">
                      Günlük 3 Mini Hedef
                    </div>
                    <div className="text-[10px] text-stone-400">
                      Tarih: {dailyGoals.dateKey} (UTC) · Her gün yenilenir
                    </div>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold font-mono-tabular">
                    Seri: {dailyGoals.streak} Gün
                  </div>
                </div>

                <div className="space-y-2">
                  {DAILY_GOAL_DEFS.map((g) => {
                    const cur = Math.min(g.target, dailyGoals[g.id] ?? 0);
                    const done = cur >= g.target;
                    const claimed = dailyGoals.claimed.includes(g.id);
                    const pct = Math.round((cur / g.target) * 100);
                    return (
                      <div
                        key={g.id}
                        className="rounded-lg bg-[#0d1017] border border-white/10 p-2.5 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-stone-100">{g.label}</div>
                            <div className="text-[10px] text-stone-400">{g.rewardText}</div>
                          </div>
                          {claimed ? (
                            <span className="text-[10px] font-bold text-emerald-400 inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Alındı
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!done}
                              onClick={() => onClaimDailyGoal(g.id)}
                              className="min-h-[32px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#1d2330] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                            >
                              {done ? 'Ödülü Al' : `${cur}/${g.target}`}
                            </button>
                          )}
                        </div>
                        <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 transition-[width] duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Collection Showcase */}
              <div className="rounded-xl bg-[#0d1017] border border-amber-500/35 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-bold text-amber-300">
                      Koleksiyon Vitrini (%{collection.overallPct})
                    </div>
                    <div className="text-[11px] text-stone-400">
                      Aktif Kademe: %{collection.activeTier} · +%{collection.milestoneBonusDmgPct} Hasar · +%{collection.milestoneBonusGoldPct} Altın
                    </div>
                  </div>
                  <div className="flex gap-1 text-[10px] font-mono-tabular">
                    {[25, 50, 75, 100].map((m) => (
                      <span
                        key={m}
                        className={`px-1.5 py-0.5 rounded border ${
                          collection.overallPct >= m
                            ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
                            : 'bg-[#141924] border-white/10 text-stone-500'
                        }`}
                      >
                        %{m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {collection.buckets.map((b) => (
                    <div key={b.id} className="rounded-lg bg-[#141924] border border-white/5 p-2.5 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold" style={{ color: b.color }}>{b.label}</span>
                        <span className="font-mono-tabular text-stone-300">
                          {b.owned}/{b.total} (%{b.pct})
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
                        <div
                          className="h-full transition-[width] duration-300"
                          style={{ width: `${b.pct}%`, backgroundColor: b.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: CLOUD SAVE & ONLINE LEADERBOARD */}
          {tab === 'cloud' && (
            <CloudSyncTab player={player} onRestoreCloudSave={onRestoreCloudSave} />
          )}
        </div>
      </div>
    </div>
  );
};

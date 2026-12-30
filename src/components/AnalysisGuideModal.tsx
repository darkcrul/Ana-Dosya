import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Archive,
  CheckCircle2,
  ClipboardCopy,
  Compass,
  Flame,
  Gem,
  Layers,
  Shield,
  Sparkles,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { formatBigNum } from '../data/v5Systems';
import { ComputedStats, PlayerProgress } from '../types/game';
import {
  GuidePriority,
  GuideTarget,
  runLiveAnalysis,
} from '../utils/liveAdvisor';
import {
  buildAnalysisReport,
  buildSmartDiagnostics,
  DiagnosticQuickAction,
  DiagnosticSeverity,
} from '../utils/saveAnalysis';
import { computePowerBreakdown } from '../utils/powerBreakdown';

const DIAG_META: Record<
  DiagnosticSeverity,
  { border: string; bg: string; badgeCls: string; label: string; titleCls: string }
> = {
  critical: {
    border: 'border-rose-500/45',
    bg: 'bg-rose-950/25',
    badgeCls: 'bg-rose-500/20 text-rose-300 border border-rose-500/45',
    label: 'Kritik',
    titleCls: 'text-rose-200',
  },
  high: {
    border: 'border-amber-500/40',
    bg: 'bg-amber-950/20',
    badgeCls: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
    label: 'Yüksek',
    titleCls: 'text-amber-200',
  },
  medium: {
    border: 'border-sky-500/35',
    bg: 'bg-sky-950/15',
    badgeCls: 'bg-sky-500/20 text-sky-300 border border-sky-500/40',
    label: 'Orta',
    titleCls: 'text-sky-200',
  },
};

export type EndgameConvertKind =
  | 'powder_to_astral'
  | 'fragment_to_soul'
  | 'ore_dust_to_rune'
  | 'astral_to_tier_mythic';

interface AnalysisGuideModalProps {
  initialTab?: 'power' | 'guide';
  player: PlayerProgress;
  stats: ComputedStats;
  onNavigate: (target: GuideTarget) => void;
  onQuickAction?: (action: DiagnosticQuickAction) => void;
  onEndgameConvert?: (kind: EndgameConvertKind, times: number) => void;
  onClose: () => void;
}

const PRIORITY_META: Record<
  GuidePriority,
  { border: string; bg: string; badgeCls: string; titleCls: string }
> = {
  critical: {
    border: 'border-rose-500/45',
    bg: 'bg-rose-950/20',
    badgeCls: 'bg-rose-500/20 text-rose-300 border border-rose-500/40',
    titleCls: 'text-rose-200',
  },
  high: {
    border: 'border-amber-500/40',
    bg: 'bg-amber-950/15',
    badgeCls: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
    titleCls: 'text-amber-200',
  },
  medium: {
    border: 'border-sky-500/35',
    bg: 'bg-sky-950/15',
    badgeCls: 'bg-sky-500/20 text-sky-300 border border-sky-500/40',
    titleCls: 'text-sky-200',
  },
  opportunity: {
    border: 'border-emerald-500/35',
    bg: 'bg-emerald-950/15',
    badgeCls: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40',
    titleCls: 'text-emerald-200',
  },
};

export const AnalysisGuideModal: React.FC<AnalysisGuideModalProps> = ({
  initialTab = 'power',
  player,
  stats,
  onNavigate,
  onQuickAction,
  onEndgameConvert,
  onClose,
}) => {
  const [modalTab, setModalTab] = useState<'power' | 'guide'>(initialTab);
  const [filter, setFilter] = useState<'all' | 'critical' | 'high' | 'systems' | 'resources'>('all');
  const [copied, setCopied] = useState(false);

  const analysis = useMemo(() => runLiveAnalysis(player, stats), [player, stats]);
  const diagnostics = useMemo(() => buildSmartDiagnostics(player, stats), [player, stats]);
  const powerReport = useMemo(() => computePowerBreakdown(player, stats), [player, stats]);
  const quickFixCount = useMemo(
    () => diagnostics.filter((d) => Boolean(d.quickAction)).length,
    [diagnostics]
  );
  const sys = analysis.systems;

  const visibleItems = useMemo(() => {
    if (filter === 'critical') return analysis.items.filter((i) => i.priority === 'critical');
    if (filter === 'high') return analysis.items.filter((i) => i.priority === 'high' || i.priority === 'critical');
    if (filter === 'resources' || filter === 'systems') return [];
    return analysis.items;
  }, [analysis.items, filter]);

  const handleCopyReport = async () => {
    const report = buildAnalysisReport(player, stats);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(report);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // silent fallback
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#151923] border border-sky-500/45 rounded-xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-[#11151d] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-5 h-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-stone-100 truncate">
                Analiz Rehberi
              </h3>
              <div className="text-[11px] text-stone-400 truncate">
                Sv.{player.level} · Kat {player.currentFloor}/100
                {sys.dungeonTier > 0 ? ` · K${sys.dungeonTier}` : ''} · {formatBigNum(player.gold)} A · ~{sys.saveSizeKb} KB
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleCopyReport}
              className="min-h-[34px] px-2.5 rounded-md bg-[#1d2330] hover:bg-[#272f40] border border-white/10 text-[11px] font-semibold text-sky-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <ClipboardCopy className="w-3.5 h-3.5 shrink-0" />
              <span>{copied ? 'Kopyalandı!' : 'Rapor Kopyala'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] text-stone-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Top Switcher */}
        <div className="px-3.5 sm:px-4 py-2 bg-[#0d111a] border-b border-white/10 flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setModalTab('power')}
            className={`flex-1 min-h-[34px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors border ${
              modalTab === 'power'
                ? 'bg-amber-500/20 border-amber-400/55 text-amber-200'
                : 'bg-[#151b28] border-white/10 text-stone-400 hover:text-stone-200'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
            <span>Güç Dağılımı &amp; En Karlı</span>
          </button>
          <button
            type="button"
            onClick={() => setModalTab('guide')}
            className={`flex-1 min-h-[34px] px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors border ${
              modalTab === 'guide'
                ? 'bg-sky-500/20 border-sky-400/55 text-sky-200'
                : 'bg-[#151b28] border-white/10 text-stone-400 hover:text-stone-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span>Eksik &amp; Öneriler ({analysis.criticalCount + analysis.highCount})</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 p-3.5 sm:p-4 space-y-3 overflow-y-auto">
          {modalTab === 'power' && (
            <div className="space-y-3">
              {/* Total Power Summary */}
              <div className="rounded-xl border border-amber-500/35 bg-gradient-to-br from-[#191521] via-[#121622] to-[#10141d] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-amber-300/80 font-bold">
                      Toplam Savaş Gücü İndeksi
                    </div>
                    <div className="text-xl sm:text-2xl font-display font-bold text-amber-200 font-mono-tabular">
                      {formatBigNum(powerReport.totalPowerIndex)}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px] font-mono-tabular">
                    <div className="px-2 py-1 rounded-lg bg-black/35 border border-white/10">
                      <span className="text-stone-400 block">Efektif DPS</span>
                      <span className="text-rose-300 font-bold">{formatBigNum(powerReport.effectiveDpsScore)}</span>
                    </div>
                    <div className="px-2 py-1 rounded-lg bg-black/35 border border-white/10">
                      <span className="text-stone-400 block">Dayanıklılık</span>
                      <span className="text-emerald-300 font-bold">{formatBigNum(powerReport.survivabilityScore)}</span>
                    </div>
                    <div className="col-span-2 sm:col-span-1 px-2 py-1 rounded-lg bg-black/35 border border-white/10">
                      <span className="text-stone-400 block">Boss Hasarı</span>
                      <span className="text-amber-300 font-bold">+%{stats.bossDamagePct}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Best Next Upgrades (ROI) */}
              <div className="rounded-xl border border-emerald-500/35 bg-[#10141d] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-display font-bold text-emerald-300">
                    <Zap className="w-4 h-4 shrink-0" />
                    <span>En Karlı Sonraki Yükseltmeler (ROI)</span>
                  </div>
                  <span className="text-[10px] text-stone-400">Canlı analiz</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {powerReport.bestUpgrades.map((tip) => (
                    <div
                      key={tip.id}
                      className="rounded-lg border border-white/10 bg-[#141a26] p-2.5 flex flex-col justify-between gap-2"
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="text-[11px] font-bold leading-tight" style={{ color: tip.color }}>
                            {tip.title}
                          </span>
                          <span className="text-[9px] font-mono-tabular font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 shrink-0">
                            {tip.gainLabel}
                          </span>
                        </div>
                        <p className="text-[10px] text-stone-300 leading-snug">{tip.reason}</p>
                        <div className="text-[9px] font-mono-tabular text-stone-400">{tip.costLabel}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate(tip.target)}
                        className="min-h-[30px] w-full rounded-md bg-[#1d2536] hover:bg-[#28334a] border border-white/10 text-amber-200 font-semibold text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>Hemen Git</span>
                        <ArrowRight className="w-3 h-3 shrink-0" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* All 9 Power Sources Breakdown */}
              <div className="rounded-xl border border-white/10 bg-[#10141d] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-display font-bold text-stone-100">
                    <Layers className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Tüm Güç Kaynaklarının Katkısı</span>
                  </div>
                  <span className="text-[10px] text-stone-400">Tıkla → Sisteme git</span>
                </div>
                <div className="space-y-2">
                  {powerReport.categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => onNavigate(cat.target)}
                      className="w-full text-left rounded-lg bg-[#141925] hover:bg-[#1a2232] border border-white/10 p-2.5 space-y-1.5 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span className="font-bold text-stone-100 truncate">{cat.label}</span>
                          <span className="text-[9px] font-mono-tabular px-1.5 py-0.5 rounded bg-black/40 border border-white/10 text-stone-300 shrink-0">
                            {cat.badgeText}
                          </span>
                        </div>
                        <span className="font-mono-tabular font-bold shrink-0" style={{ color: cat.color }}>
                          %{cat.sharePct.toFixed(1)}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
                        <div
                          className="h-full transition-[width] duration-300 rounded-full"
                          style={{
                            width: `${Math.max(2, Math.min(100, cat.sharePct * 2.2))}%`,
                            backgroundColor: cat.color,
                          }}
                        />
                      </div>
                      <div className="text-[10px] text-stone-400">{cat.detail}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {modalTab === 'guide' && (
          <>
          {/* Readiness Banner */}
          <div className="rounded-xl border border-white/10 bg-[#10141d] p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-bold text-stone-100">
                  Gelişim Hazırlık Skoru
                </span>
              </div>
              <span
                className={`text-sm font-mono-tabular font-bold ${
                  analysis.readinessPct >= 80
                    ? 'text-emerald-300'
                    : analysis.readinessPct >= 55
                    ? 'text-amber-300'
                    : 'text-rose-300'
                }`}
              >
                %{analysis.readinessPct}
              </span>
            </div>
            <div className="w-full h-2 bg-stone-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-[width] duration-300 ${
                  analysis.readinessPct >= 80
                    ? 'bg-emerald-500'
                    : analysis.readinessPct >= 55
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${analysis.readinessPct}%` }}
              />
            </div>
            <p className="text-[11px] text-stone-300 leading-snug">{analysis.summaryText}</p>
            <div className="flex flex-wrap gap-2 text-[10px] font-mono-tabular">
              <span className="px-2 py-0.5 rounded bg-rose-950/40 border border-rose-500/35 text-rose-300">
                {analysis.criticalCount} Kritik
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-950/40 border border-amber-500/35 text-amber-300">
                {analysis.highCount} Yüksek
              </span>
              <span className="px-2 py-0.5 rounded bg-sky-950/40 border border-sky-500/35 text-sky-300">
                {analysis.resourceTips.length} Kaynak Önerisi
              </span>
              <span className="px-2 py-0.5 rounded bg-violet-950/40 border border-violet-500/35 text-violet-300">
                {diagnostics.length} Otomatik Bulgu
              </span>
            </div>
          </div>

          {/* Smart Auto-Diagnostics Panel */}
          <div className="rounded-xl border border-amber-500/35 bg-[#10141d] p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-display font-bold text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Otomatik Eksik &amp; Fırsat Analizi</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono-tabular text-stone-400">
                {quickFixCount > 0 && onQuickAction && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold">
                    {quickFixCount} Tek Tık
                  </span>
                )}
                <span>
                  {diagnostics.filter((d) => d.severity === 'critical').length} Kritik ·{' '}
                  {diagnostics.filter((d) => d.severity === 'high').length} Yüksek ·{' '}
                  {diagnostics.filter((d) => d.severity === 'medium').length} Orta
                </span>
              </div>
            </div>

            {diagnostics.length === 0 ? (
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/15 p-2.5 flex items-center gap-2 text-[11px] text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Harika! Belirgin bir eksik, israf veya bekleyen yükseltme fırsatı bulunamadı.</span>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[290px] overflow-y-auto pr-0.5">
                {diagnostics.map((item) => {
                  const meta = DIAG_META[item.severity];
                  const canJump = Boolean(item.target && item.target.kind !== 'none');
                  const canFix = Boolean(item.quickAction && onQuickAction);
                  return (
                    <div
                      key={item.id}
                      className={`rounded-lg border px-2.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${meta.border} ${meta.bg}`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${meta.badgeCls}`}>
                            {meta.label}
                          </span>
                          <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-black/35 border border-white/10 text-stone-300">
                            {item.badge}
                          </span>
                          <span className={`text-[11px] font-bold ${meta.titleCls}`}>
                            {item.title}
                          </span>
                        </div>
                        <p className="text-[10px] text-stone-300 leading-snug">{item.detail}</p>
                      </div>
                      {(canFix || canJump) && (
                        <div className="flex flex-row sm:flex-col lg:flex-row items-center gap-1.5 shrink-0 w-full sm:w-auto">
                          {canFix && item.quickAction && (
                            <button
                              type="button"
                              onClick={() => onQuickAction!(item.quickAction!)}
                              className="flex-1 sm:flex-initial min-h-[30px] px-2.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-[10px] flex items-center justify-center gap-1 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Zap className="w-3 h-3 shrink-0" />
                              <span>{item.quickActionLabel ?? 'Hızlı Çöz'}</span>
                            </button>
                          )}
                          {canJump && item.target && (
                            <button
                              type="button"
                              onClick={() => onNavigate(item.target!)}
                              className="flex-1 sm:flex-initial min-h-[30px] px-2.5 rounded-md bg-[#1d2330] hover:bg-amber-500 hover:text-stone-950 border border-white/15 text-amber-200 font-bold text-[10px] flex items-center justify-center gap-1 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <span>Git</span>
                              <ArrowRight className="w-3 h-3 shrink-0" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Endgame Resource & Essence Sink Center */}
          {onEndgameConvert && (() => {
            const powder = player.materials.enchantPowder ?? 0;
            const frag = player.materials.ancientFragment ?? 0;
            const ore = player.materials.ironOre ?? 0;
            const dust = player.materials.arcaneDust ?? 0;
            const astral = player.astralEssence ?? 0;
            const soul = player.ascension?.soulEssence ?? 0;
            const sinks: Array<{
              kind: EndgameConvertKind;
              title: string;
              rate: string;
              maxTimes: number;
              haveTxt: string;
              accent: string;
            }> = [
              {
                kind: 'powder_to_astral',
                title: 'Efsun Tozu → Kader Özü',
                rate: '100K Toz = +50 Kader Özü',
                maxTimes: Math.floor(powder / 100_000),
                haveTxt: `${formatBigNum(powder)} Toz`,
                accent: '#c084fc',
              },
              {
                kind: 'fragment_to_soul',
                title: 'Kadim Parça → Ruh Özü',
                rate: '50K Parça = +100 Ruh Özü',
                maxTimes: Math.floor(frag / 50_000),
                haveTxt: `${formatBigNum(frag)} Parça`,
                accent: '#38bdf8',
              },
              {
                kind: 'ore_dust_to_rune',
                title: 'Demir + Büyü Özü → Rün Özü',
                rate: '100K Demir + 100K Büyü = +50 Rün',
                maxTimes: Math.min(Math.floor(ore / 100_000), Math.floor(dust / 100_000)),
                haveTxt: `${formatBigNum(ore)} / ${formatBigNum(dust)}`,
                accent: '#fbbf24',
              },
              {
                kind: 'astral_to_tier_mythic',
                title: 'Kader Özü → K+1 Mitik Eşya',
                rate: '500 Kader Özü = Garantili K+1 Mitik',
                maxTimes: Math.floor(astral / 500),
                haveTxt: `${astral.toLocaleString('tr-TR')} Kader Özü`,
                accent: '#34d399',
              },
            ];
            const showAny = sinks.some((s) => s.maxTimes >= 1) || soul >= 1000;
            if (!showAny && filter !== 'resources') return null;
            return (
              <div className="rounded-xl border border-emerald-500/35 bg-[#10141d] p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-display font-bold text-emerald-300">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>Biriken Kaynak &amp; Öz Harcama Merkezi</span>
                  </div>
                  {soul >= 500 && (
                    <button
                      type="button"
                      onClick={() => onNavigate({ kind: 'ascension_modal', tab: 'mounts' })}
                      className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 cursor-pointer"
                    >
                      Ruh Özü Harca ({soul.toLocaleString('tr-TR')}) →
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {sinks.map((s) => (
                    <div
                      key={s.kind}
                      className="rounded-lg border border-white/10 bg-[#151a26] p-2 flex flex-col justify-between gap-1.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                          <span style={{ color: s.accent }}>{s.title}</span>
                          <span className="text-[9px] font-mono-tabular text-stone-400">{s.haveTxt}</span>
                        </div>
                        <div className="text-[10px] text-stone-400">{s.rate}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={s.maxTimes < 1}
                          onClick={() => onEndgameConvert(s.kind, 1)}
                          className="flex-1 min-h-[26px] rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-stone-100 font-bold text-[10px] cursor-pointer"
                        >
                          x1
                        </button>
                        <button
                          type="button"
                          disabled={s.maxTimes < 10}
                          onClick={() => onEndgameConvert(s.kind, 10)}
                          className="flex-1 min-h-[26px] rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-amber-200 font-bold text-[10px] cursor-pointer"
                        >
                          x10
                        </button>
                        <button
                          type="button"
                          disabled={s.maxTimes < 1}
                          onClick={() => onEndgameConvert(s.kind, s.kind === 'astral_to_tier_mythic' ? Math.min(10, s.maxTimes) : s.maxTimes)}
                          className="flex-1 min-h-[26px] rounded bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 text-stone-950 font-bold text-[10px] cursor-pointer"
                        >
                          {s.kind === 'astral_to_tier_mythic' ? `MAX (${Math.min(10, s.maxTimes)})` : `MAX (${s.maxTimes})`}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Filter Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1 p-1 bg-[#11151d] rounded-lg border border-white/10">
            {([
              ['all', `Tümü (${analysis.items.length})`],
              ['critical', `Kritik (${analysis.criticalCount})`],
              ['high', `Önemli (${analysis.criticalCount + analysis.highCount})`],
              ['systems', 'Yeni Sistemler'],
              ['resources', `Kaynak (${analysis.resourceTips.length})`],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`min-w-0 truncate min-h-[34px] px-2 rounded-md text-[11px] font-semibold cursor-pointer ${
                  key === 'all' ? 'col-span-2 sm:col-span-1' : ''
                } ${
                  filter === key
                    ? 'bg-sky-600 text-stone-950'
                    : 'text-stone-300 hover:bg-[#1a202d]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* V6 Live Systems Snapshot */}
          {(filter === 'all' || filter === 'systems') && (
            <div className="rounded-xl border border-violet-500/35 bg-[#10141d] p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-display font-bold text-violet-300 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 shrink-0" />
                  <span>Yeni Sistemler Canlı Durumu</span>
                </div>
                <span className="text-[10px] font-mono-tabular text-stone-400">
                  Kayıt: ~{sys.saveSizeKb} KB
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                {/* Zindan Kademesi */}
                <div className="rounded-lg border border-white/10 bg-[#151a26] p-2.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-amber-300 flex items-center gap-1 min-w-0 truncate">
                      <Flame className="w-3.5 h-3.5 shrink-0" />
                      Zindan Kademesi (∞)
                    </span>
                    <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-amber-950/50 border border-amber-500/35 text-amber-200 shrink-0">
                      K{sys.dungeonTier}
                    </span>
                  </div>
                  <div className="text-[10px] text-stone-300 leading-snug">
                    Ödül: <span className="text-amber-200 font-mono-tabular">{sys.tierRewardMultText}</span>
                    <br />
                    Düşman: <span className="text-rose-300 font-mono-tabular">{sys.tierEnemyMultText}</span> · Oto Tırmanış:{' '}
                    <span className={sys.autoTierPush ? 'text-emerald-300 font-bold' : 'text-stone-400'}>
                      {sys.autoTierPush ? 'AÇIK' : 'KAPALI'}
                    </span>
                  </div>
                  <button
                    onClick={() => onNavigate({ kind: 'workspace', tab: 'prestige' })}
                    className="min-h-[30px] w-full rounded bg-[#1d2330] hover:bg-[#2a3345] border border-white/10 text-amber-200 font-semibold text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Kademe / Prestij</span>
                    <ArrowRight className="w-3 h-3 shrink-0" />
                  </button>
                </div>

                {/* Kadim Rünler */}
                <div className="rounded-lg border border-white/10 bg-[#151a26] p-2.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-purple-300 flex items-center gap-1 min-w-0 truncate">
                      <Gem className="w-3.5 h-3.5 shrink-0" />
                      Kadim Rünler
                    </span>
                    <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-purple-950/50 border border-purple-500/35 text-purple-200 shrink-0">
                      {sys.runesEquipped}/{sys.maxRunes}
                    </span>
                  </div>
                  <div className="text-[10px] text-stone-300 leading-snug">
                    Çanta: <span className="text-stone-100 font-mono-tabular">{sys.runesOwned}</span> rün · Rün Özü:{' '}
                    <span className="text-purple-200 font-mono-tabular">{formatBigNum(sys.runeShards)}</span>
                    <br />
                    Çarpan: <span className="text-emerald-300 font-mono-tabular">
                      +{Math.round(sys.runeAtkMultPct)}% Sld · +{Math.round(sys.runeHpMultPct)}% Can · +{Math.round(sys.runeBossDmgPct)}% Boss
                    </span>
                  </div>
                  <button
                    onClick={() => onNavigate({ kind: 'workspace', tab: 'stones', subTab: 'runes' })}
                    className="min-h-[30px] w-full rounded bg-[#1d2330] hover:bg-[#2a3345] border border-white/10 text-purple-200 font-semibold text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Rün Ocağı</span>
                    <ArrowRight className="w-3 h-3 shrink-0" />
                  </button>
                </div>

                {/* Kasa 2.0 & Kapasite */}
                <div className="rounded-lg border border-white/10 bg-[#151a26] p-2.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-sky-300 flex items-center gap-1 min-w-0 truncate">
                      <Archive className="w-3.5 h-3.5 shrink-0" />
                      Kasa 2.0 &amp; Kapasite
                    </span>
                    <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-sky-950/50 border border-sky-500/35 text-sky-200 shrink-0">
                      Kasa: {sys.vaultCount}
                    </span>
                  </div>
                  <div className="text-[10px] text-stone-300 leading-snug">
                    Çanta: <span className="text-stone-100 font-mono-tabular">{sys.invUsed}/{sys.invMax}</span> · Taş:{' '}
                    <span className="text-stone-100 font-mono-tabular">{sys.stonesUsed}/{sys.stonesMax}</span>
                    <br />
                    Oto Kasa:{' '}
                    <span className={sys.autoVaultEnabled ? 'text-emerald-300 font-bold' : 'text-stone-400'}>
                      {sys.autoVaultEnabled ? 'AÇIK' : 'KAPALI'}
                    </span>{' '}
                    · Oto Sat/Parçala:{' '}
                    <span className={sys.bulkAutoEnabled ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                      {sys.bulkAutoEnabled ? 'AÇIK' : 'KAPALI'}
                    </span>
                    {sys.vaultWorthyInBag > 0 && (
                      <>
                        <br />
                        <span className="text-amber-300 font-semibold">
                          Çantada {sys.vaultWorthyInBag} değerli eşya kasaya taşınabilir
                        </span>
                      </>
                    )}
                  </div>
                  <button
                    onClick={() => onNavigate({ kind: 'workspace', tab: 'inventory', subTab: 'vault' })}
                    className="min-h-[30px] w-full rounded bg-[#1d2330] hover:bg-[#2a3345] border border-white/10 text-sky-200 font-semibold text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Değerli Envanter</span>
                    <ArrowRight className="w-3 h-3 shrink-0" />
                  </button>
                </div>

                {/* Melez Taşlar & Parçalama */}
                <div className="rounded-lg border border-white/10 bg-[#151a26] p-2.5 flex flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-emerald-300 flex items-center gap-1 min-w-0 truncate">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      Melez Taş &amp; Özümseme
                    </span>
                    <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-emerald-950/50 border border-emerald-500/35 text-emerald-200 shrink-0">
                      K6:{sys.k6Count} · M:{sys.hybridCount}
                    </span>
                  </div>
                  <div className="text-[10px] text-stone-300 leading-snug">
                    Oto Melez Hazır:{' '}
                    <span className="text-emerald-200 font-mono-tabular">
                      {sys.readyK6Pairs} K6→K7 · {sys.readyHybridPairs} K7+
                    </span>
                    <br />
                    Parçalanabilir K1–K4:{' '}
                    <span className="text-purple-200 font-mono-tabular">{sys.lowTierStoneCount} taş</span>
                  </div>
                  <button
                    onClick={() => onNavigate({ kind: 'workspace', tab: 'stones', subTab: 'alchemy' })}
                    className="min-h-[30px] w-full rounded bg-[#1d2330] hover:bg-[#2a3345] border border-white/10 text-emerald-200 font-semibold text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>Taş Simyası</span>
                    <ArrowRight className="w-3 h-3 shrink-0" />
                  </button>
                </div>
              </div>

              {/* Active Rune Resonances */}
              <div className="rounded-lg border border-purple-500/25 bg-[#151a26] p-2.5 space-y-1">
                <div className="text-[10px] font-bold text-purple-200">
                  Aktif Rün Rezonans Setleri ({sys.activeResonances.length}/3)
                </div>
                {sys.activeResonances.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {sys.activeResonances.map((label) => (
                      <span
                        key={label}
                        className="text-[10px] px-2 py-0.5 rounded bg-purple-950/60 border border-purple-500/40 text-purple-100 leading-snug"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-[10px] text-stone-400">
                    Boss Celladı (Savaş+İsabet+Avcı), Kadim Akış (Büyü+Titan+Talih) veya 6 farklı rün ile Tekillik Rezonansı açabilirsin.
                  </div>
                )}
              </div>

              {/* Overcap Bonuses */}
              <div className="rounded-lg border border-white/10 bg-[#151a26] p-2.5 space-y-1">
                <div className="text-[10px] font-bold text-amber-200 flex items-center gap-1">
                  <Shield className="w-3 h-3 shrink-0" />
                  <span>Tavan Aşımı (Overcap) Bonusları</span>
                </div>
                {sys.overcap.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {sys.overcap.map((oc) => (
                      <span
                        key={oc.label}
                        className="text-[10px] font-mono-tabular px-2 py-0.5 rounded bg-[#0f131c] border border-white/10"
                        style={{ color: oc.color }}
                      >
                        {oc.label}: {oc.value}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-[10px] text-stone-400">
                    Krit Şansı, Kaçınma, Saldırı Hızı veya Can Çalma tavanı aştığında otomatik ek hasar ve dayanıklılığa dönüşür.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Prioritized Action Cards */}
          {filter !== 'resources' && filter !== 'systems' && (
            visibleItems.length === 0 ? (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/15 p-5 text-center space-y-1.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
                <div className="text-sm font-bold text-emerald-200">
                  Bu kategoride bekleyen acil iş yok!
                </div>
                <div className="text-xs text-stone-400">
                  Üst katlara ilerleyip yeni eşya, taş ve boss ganimetleri toplamaya devam et.
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {visibleItems.map((item, idx) => {
                  const meta = PRIORITY_META[item.priority];
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${meta.border} ${meta.bg}`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-mono-tabular text-stone-400">
                            #{idx + 1}
                          </span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${meta.badgeCls}`}
                          >
                            {item.badge}
                          </span>
                          <span className={`text-xs font-bold ${meta.titleCls}`}>
                            {item.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-300 leading-snug">{item.reason}</p>
                        {item.missingHint && (
                          <div className="flex items-start gap-1.5 text-[10px] text-amber-200 bg-amber-950/35 border border-amber-500/30 rounded-md px-2 py-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                            <span>{item.missingHint}</span>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => onNavigate(item.target)}
                        className="w-full sm:w-auto min-h-[38px] px-3 rounded-lg bg-[#1d2330] hover:bg-sky-600 hover:text-stone-950 border border-white/15 text-sky-200 font-bold text-[11px] flex items-center justify-center gap-1 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{item.actionLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {/* Resource & Gold Earning Recommendations */}
          {(filter === 'all' || filter === 'resources') && analysis.resourceTips.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-xs font-display font-bold text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 shrink-0" />
                Eksik Kaynak &amp; Altın Kazanma Planı
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {analysis.resourceTips.map((tip) => (
                  <div
                    key={tip.id}
                    className="rounded-lg border border-white/10 bg-[#10141d] p-3 flex flex-col justify-between gap-2 text-[11px]"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1 font-bold">
                        <span style={{ color: tip.color }}>{tip.resource}</span>
                        <span className="text-[10px] font-mono-tabular text-stone-400">
                          {tip.currentText}
                        </span>
                      </div>
                      <p className="text-stone-300 leading-snug">{tip.advice}</p>
                    </div>
                    <button
                      onClick={() => onNavigate(tip.target)}
                      className="min-h-[32px] w-full rounded bg-[#1d2330] hover:bg-[#2a3345] border border-white/10 text-amber-200 font-semibold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>{tip.actionLabel}</span>
                      <ArrowRight className="w-3 h-3 shrink-0" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          </>
          )}
        </div>
      </div>
    </div>
  );
};

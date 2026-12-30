import React, { useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  Check,
  CheckCircle2,
  Crown,
  Flame,
  Lock,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Zap,
} from 'lucide-react';
import { HERO_CLASSES } from '../data/classes';
import { SUBCLASS_DEFS } from '../data/deepSystems';
import {
  getSpec2BranchesForClass,
  SPEC2_BRANCHES,
  SPEC2_QUESTS,
  SPEC2_STAT_LABELS,
} from '../data/spec2System';
import {
  PlayerProgress,
  Spec2AutoMode,
  Spec2BranchId,
  Spec2NodeDef,
} from '../types/game';
import {
  canPrestigeSpec2,
  computeSpec2InfiniteSpend,
  ensureSpec2State,
  getBranchInvestedRanks,
  getSpec2InfiniteCost,
  getSpec2NodeStatus,
  getSpec2QuestProgress,
  isSpec2BranchMaxed,
  SPEC2_INFINITE_NODES,
  SPEC2_MAX_EQUIPPED_ACTIVES,
  SPEC2_MAX_TEMPLATES,
  Spec2InfiniteKey,
} from '../utils/spec2Engine';

interface Spec2PanelProps {
  player: PlayerProgress;
  spec2Cooldowns?: Record<string, number>;
  onSelectBranch: (branchId: Spec2BranchId) => void;
  onUpgradeNode: (nodeId: string, toMax?: boolean) => void;
  onResetBranch: (branchId: Spec2BranchId) => void;
  onToggleEquipActive: (skillId: string) => void;
  onCastActive: (skillId: string) => void;
  onAutoEquipActives: () => void;
  onSetAutoMode: (mode: Spec2AutoMode, autoEquipActives?: boolean) => void;
  onAutoAllocate: (mode: Exclude<Spec2AutoMode, 'off'>) => void;
  onClaimQuest: (questId: string) => void;
  onPrestigeBranch: (branchId: Spec2BranchId) => void;
  onSaveTemplate: (name: string) => void;
  onLoadTemplate: (templateId: string) => void;
  onDeleteTemplate: (templateId: string) => void;
  onSpendInfiniteMastery?: (key: Spec2InfiniteKey, wantedLevels: number) => void;
  onExchangePoints?: (target: 'paragon' | 'soul_essence' | 'rune_shards', times: number) => void;
}

type Spec2SubTab = 'tree' | 'actives' | 'quests' | 'templates';

const TIER_META: Array<{ tier: 1 | 2 | 3 | 4 | 5 | 6 | 7; label: string; y: number }> = [
  { tier: 1, label: 'T1 · Temel', y: 42 },
  { tier: 2, label: 'T2 · Temel', y: 122 },
  { tier: 3, label: 'T3 · Temel', y: 202 },
  { tier: 4, label: 'T4 · Temel', y: 282 },
  { tier: 5, label: 'T5 · Gelişmiş', y: 368 },
  { tier: 6, label: 'T6 · Büyük', y: 454 },
  { tier: 7, label: 'T7 · Nihai', y: 540 },
];

const SVG_W = 660;
const SVG_H = 594;

function nodePos(node: Spec2NodeDef): { x: number; y: number } {
  const tierInfo = TIER_META.find((t) => t.tier === node.tier) ?? TIER_META[0];
  const x = 68 + node.col * 105;
  return { x, y: tierInfo.y };
}

function formatEffectsLine(node: Spec2NodeDef, rank: number): string {
  const r = Math.max(1, rank);
  return node.effects
    .map((ef) => {
      const m = SPEC2_STAT_LABELS[ef.key];
      const val = Number((ef.perRank * r).toFixed(1));
      return `+${val}${m.suffix} ${m.label}`;
    })
    .join(' · ');
}

export const Spec2Panel: React.FC<Spec2PanelProps> = ({
  player,
  spec2Cooldowns = {},
  onSelectBranch,
  onUpgradeNode,
  onResetBranch,
  onToggleEquipActive,
  onCastActive,
  onAutoEquipActives,
  onSetAutoMode,
  onAutoAllocate,
  onClaimQuest,
  onPrestigeBranch,
  onSaveTemplate,
  onLoadTemplate,
  onDeleteTemplate,
  onSpendInfiniteMastery,
  onExchangePoints,
}) => {
  const cls = HERO_CLASSES[player.heroClass];
  const branches = useMemo(() => getSpec2BranchesForClass(player.heroClass), [player.heroClass]);
  const spec = useMemo(() => ensureSpec2State(player), [player]);
  const activeBranch = (spec.activeBranchId && SPEC2_BRANCHES[spec.activeBranchId]) || branches[0];

  const [subTab, setSubTab] = useState<Spec2SubTab>('tree');
  const [selectedNodeId, setSelectedNodeId] = useState<string>(activeBranch.nodes[0]?.id ?? '');
  const [templateName, setTemplateName] = useState('');
  const [confirmPrestige, setConfirmPrestige] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const selectedNode = useMemo(() => {
    return (
      activeBranch.nodes.find((n) => n.id === selectedNodeId) ??
      activeBranch.nodes[0]
    );
  }, [activeBranch, selectedNodeId]);

  const investedRanks = getBranchInvestedRanks(spec, activeBranch.id);
  const unlockedNodesCount = activeBranch.nodes.filter((n) => (spec.nodeRanks[n.id] ?? 0) > 0).length;
  const branchPrestige = spec.prestige[activeBranch.id] ?? 0;
  const prestigeCheck = canPrestigeSpec2(player, activeBranch.id);
  const subClassName = player.subclass ? SUBCLASS_DEFS[player.subclass]?.name ?? player.subclass : 'Seçilmedi';

  const claimableQuestCount = SPEC2_QUESTS.filter(
    (q) => !spec.claimedQuests.includes(q.id) && getSpec2QuestProgress(spec, player, q) >= q.target
  ).length;

  const nodeMap = useMemo(() => {
    const m = new Map<string, Spec2NodeDef>();
    for (const n of activeBranch.nodes) m.set(n.id, n);
    return m;
  }, [activeBranch]);

  const selectedStatus = selectedNode
    ? getSpec2NodeStatus(spec, selectedNode, player)
    : null;
  const branchMaxed = isSpec2BranchMaxed(spec, activeBranch.id);

  const renderInfiniteOverflowCard = () => {
    if (!onSpendInfiniteMastery && !onExchangePoints) return null;
    const inf = spec.infiniteMastery ?? {};
    return (
      <div className="rounded-xl border border-amber-400/45 bg-gradient-to-br from-[#1b1628] to-[#121622] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-display font-bold text-amber-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Sonsuz Uzmanlık Ustalığı & Puan Dönüşümü</span>
            </div>
            <p className="text-[10px] text-stone-300 mt-0.5">
              Dal 29/29 olduktan sonra artan puanların asla boşa gitmez. Bu geliştirmeler prestijde <b>sıfırlanmaz</b>; her 25 seviyede maliyet +1 artar.
            </p>
          </div>
          <span className="text-[11px] font-mono-tabular font-bold px-2 py-0.5 rounded bg-black/40 border border-amber-400/35 text-amber-300 shrink-0">
            Boş: {spec.specPoints} P
          </span>
        </div>

        {onSpendInfiniteMastery && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SPEC2_INFINITE_NODES.map((node) => {
              const lv = inf[node.id] ?? 0;
              const nextCost = getSpec2InfiniteCost(lv);
              const s5 = computeSpec2InfiniteSpend(lv, spec.specPoints, 5);
              const sAll = computeSpec2InfiniteSpend(lv, spec.specPoints, 9999);
              return (
                <div
                  key={node.id}
                  className="rounded-lg border border-white/10 bg-[#0d111a] p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold truncate" style={{ color: node.color }}>
                        {node.name}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-stone-300 shrink-0">
                        Sv.{lv}/∞
                      </span>
                    </div>
                    <div className="text-[10px] font-mono-tabular text-emerald-300 mt-0.5 truncate">
                      {node.effectsLabel(lv)}
                    </div>
                    <div className="text-[9px] text-stone-500 mt-0.5">
                      Sonraki: {nextCost} Uzm. Puanı
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => onSpendInfiniteMastery(node.id, 1)}
                      disabled={spec.specPoints < nextCost}
                      className="min-h-[30px] px-2 rounded bg-amber-500/20 hover:bg-amber-500/35 disabled:opacity-35 border border-amber-400/40 text-amber-100 font-bold text-[10px] cursor-pointer"
                    >
                      +1
                    </button>
                    <button
                      onClick={() => onSpendInfiniteMastery(node.id, 5)}
                      disabled={s5.levelsGained < 1}
                      className="min-h-[30px] px-2 rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-amber-200 font-bold text-[10px] cursor-pointer"
                    >
                      +{Math.max(1, s5.levelsGained)}
                    </button>
                    <button
                      onClick={() => onSpendInfiniteMastery(node.id, 9999)}
                      disabled={sAll.levelsGained < 1}
                      title={`Maksimum +${sAll.levelsGained} seviye`}
                      className="min-h-[30px] px-2 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-35 text-stone-950 font-bold text-[10px] cursor-pointer"
                    >
                      HEPSİ
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {onExchangePoints && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            {([
              { id: 'paragon' as const, label: 'Paragon Puanı', rate: '+1 Paragon / 1 P', color: '#e879f9' },
              { id: 'soul_essence' as const, label: 'Ruh Özü', rate: '+8 Ruh Özü / 1 P', color: '#c084fc' },
              { id: 'rune_shards' as const, label: 'Rün Özü', rate: '+10 Rün Özü / 1 P', color: '#38bdf8' },
            ]).map((ex) => (
              <div
                key={ex.id}
                className="rounded-lg border border-white/10 bg-[#0d111a] p-2 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold" style={{ color: ex.color }}>
                    {ex.label}
                  </span>
                  <span className="text-[9px] font-mono-tabular text-stone-400">{ex.rate}</span>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => onExchangePoints(ex.id, 1)}
                    disabled={spec.specPoints < 1}
                    className="flex-1 min-h-[28px] rounded bg-violet-600/25 hover:bg-violet-600/40 disabled:opacity-35 border border-violet-400/35 text-violet-100 font-bold text-[10px] cursor-pointer"
                  >
                    x1
                  </button>
                  <button
                    onClick={() => onExchangePoints(ex.id, 10)}
                    disabled={spec.specPoints < 10}
                    className="flex-1 min-h-[28px] rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-stone-200 font-bold text-[10px] cursor-pointer"
                  >
                    x10
                  </button>
                  <button
                    onClick={() => onExchangePoints(ex.id, spec.specPoints)}
                    disabled={spec.specPoints < 1}
                    className="flex-1 min-h-[28px] rounded bg-violet-600 hover:bg-violet-500 disabled:opacity-35 text-white font-bold text-[10px] cursor-pointer"
                  >
                    HEPSİ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Top Dark Fantasy Overview Banner */}
      <div className="rounded-xl border border-violet-500/40 bg-gradient-to-br from-[#191528] via-[#131722] to-[#1d1812] p-3 space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Crown className="w-4 h-4 text-amber-400 shrink-0" />
              <h3 className="font-display text-sm sm:text-base font-bold text-amber-200">
                Uzmanlık 2.0 Merkezi
              </h3>
              {spec.unlockedCosmetics.length > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-violet-950/70 border border-violet-400/45 text-violet-200">
                  {spec.unlockedCosmetics[spec.unlockedCosmetics.length - 1]}
                </span>
              )}
            </div>
            <div className="text-[11px] text-stone-300 mt-0.5">
              {cls.name} · Alt-Sınıf: <span className="text-amber-300 font-semibold">{subClassName}</span> ·
              Aktif Dal: <span style={{ color: activeBranch.color }} className="font-bold">{activeBranch.name}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-mono-tabular shrink-0">
            <div className="px-2 py-1 rounded-lg bg-[#0f131c] border border-amber-500/35">
              <div className="text-stone-400 text-[9px]">PUAN</div>
              <div className="text-amber-300 font-bold text-xs">{spec.specPoints}</div>
            </div>
            <div className="px-2 py-1 rounded-lg bg-[#0f131c] border border-violet-500/35">
              <div className="text-stone-400 text-[9px]">UZM. SV</div>
              <div className="text-violet-300 font-bold text-xs">{spec.specLevel}</div>
            </div>
            <div className="px-2 py-1 rounded-lg bg-[#0f131c] border border-emerald-500/35">
              <div className="text-stone-400 text-[9px]">PRESTİJ</div>
              <div className="text-emerald-300 font-bold text-xs">{spec.totalPrestige}</div>
            </div>
          </div>
        </div>

        {/* 3 Distinct Branch Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {branches.map((br) => {
            const isActive = br.id === activeBranch.id;
            const brInvested = getBranchInvestedRanks(spec, br.id);
            const brPr = spec.prestige[br.id] ?? 0;
            const brUnlocked = br.nodes.filter((n) => (spec.nodeRanks[n.id] ?? 0) > 0).length;
            return (
              <button
                key={br.id}
                onClick={() => {
                  onSelectBranch(br.id);
                  setSelectedNodeId(br.nodes[0]?.id ?? '');
                  setConfirmPrestige(false);
                  setConfirmReset(false);
                }}
                className={`text-left rounded-lg border p-2.5 transition-colors cursor-pointer min-w-0 ${
                  isActive
                    ? 'bg-[#1f1b30] border-amber-400/75 shadow-sm'
                    : 'bg-[#11151d] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold truncate" style={{ color: br.color }}>
                    {br.name}
                  </span>
                  <span className="text-[9px] font-mono-tabular px-1.5 py-0.5 rounded bg-black/40 border border-white/10 text-stone-200 shrink-0">
                    {brUnlocked}/29{brPr > 0 ? ` · P${brPr}` : ''}
                  </span>
                </div>
                <div className="text-[10px] font-semibold text-stone-300 mt-0.5 truncate">
                  {br.subtitle} · {br.playstyle}
                </div>
                <div className="text-[10px] text-stone-400 mt-0.5 leading-snug line-clamp-2">
                  {br.desc}
                </div>
                <div className="text-[9px] font-mono-tabular text-amber-300/90 mt-1">
                  Yatırılan: {brInvested} kademe {isActive ? '· AKTİF' : ''}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-[#11151d] rounded-lg border border-white/10">
        {([
          ['tree', `Ağaç (${unlockedNodesCount}/29)`],
          ['actives', `Aktifler (${spec.equippedActiveIds.length}/${SPEC2_MAX_EQUIPPED_ACTIVES})`],
          ['quests', `Görev & Prestij${claimableQuestCount > 0 ? ` (${claimableQuestCount})` : ''}`],
          ['templates', `Şablon & Oto (${spec.templates.length})`],
        ] as Array<[Spec2SubTab, string]>).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setSubTab(k)}
            className={`min-w-0 truncate min-h-[34px] px-2 rounded-md text-[11px] font-semibold cursor-pointer ${
              subTab === k
                ? 'bg-gradient-to-r from-amber-500 to-violet-500 text-stone-950 font-bold'
                : 'text-stone-300 hover:bg-[#1b2230]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* SUBTAB 1: CONNECTED 29-NODE TREE */}
      {subTab === 'tree' && (
        <div className="space-y-2.5">
          {branchMaxed && spec.specPoints > 0 && renderInfiniteOverflowCard()}
          {/* Quick status legend + auto-fill strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] px-1">
            <div className="flex flex-wrap items-center gap-2 text-stone-400">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-stone-700 border border-stone-500" />
                Kilitli
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-900 border border-violet-400" />
                Açılabilir
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-700 border border-amber-400" />
                Geliştirilmiş
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-yellow-200" />
                Maks
              </span>
            </div>
            {spec.specPoints > 0 && (
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => onAutoAllocate('balanced')}
                  className="px-2 py-1 rounded bg-violet-700 hover:bg-violet-600 text-white font-semibold cursor-pointer"
                >
                  Oto: Dengeli
                </button>
                <button
                  onClick={() => onAutoAllocate('boss')}
                  className="px-2 py-1 rounded bg-rose-700 hover:bg-rose-600 text-white font-semibold cursor-pointer"
                >
                  Oto: Boss
                </button>
                <button
                  onClick={() => onAutoAllocate('farm')}
                  className="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-semibold cursor-pointer"
                >
                  Oto: Farm
                </button>
              </div>
            )}
          </div>

          {/* Connected SVG Skill Tree Map */}
          <div className="rounded-xl border border-white/10 bg-[#0d1018] p-2 overflow-x-auto">
            <div className="min-w-[620px]">
              <svg
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={`${activeBranch.name} 29 düğümlü yetenek ağacı`}
              >
                {/* Row tier bands & labels */}
                {TIER_META.map((t) => (
                  <g key={t.tier}>
                    <line
                      x1={8}
                      x2={SVG_W - 8}
                      y1={t.y}
                      y2={t.y}
                      stroke="rgba(255,255,255,0.05)"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={10}
                      y={t.y - 24}
                      fill={t.tier === 7 ? '#fbbf24' : t.tier === 6 ? '#c084fc' : 'rgba(168,162,158,0.65)'}
                      fontSize="9"
                      fontWeight="700"
                    >
                      {t.label}
                    </text>
                  </g>
                ))}

                {/* Prerequisite connector edges */}
                {activeBranch.nodes.map((node) => {
                  const to = nodePos(node);
                  return node.reqNodeIds.map((reqId) => {
                    const req = nodeMap.get(reqId);
                    if (!req) return null;
                    const from = nodePos(req);
                    const reqDone = (spec.nodeRanks[req.id] ?? 0) > 0;
                    const bothDone = reqDone && (spec.nodeRanks[node.id] ?? 0) > 0;
                    return (
                      <line
                        key={`${req.id}->${node.id}`}
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke={
                          bothDone
                            ? '#fbbf24'
                            : reqDone
                            ? activeBranch.color
                            : 'rgba(120,113,108,0.35)'
                        }
                        strokeWidth={bothDone ? 2.6 : reqDone ? 2 : 1.3}
                        strokeOpacity={bothDone ? 0.9 : reqDone ? 0.75 : 0.6}
                      />
                    );
                  });
                })}

                {/* Nodes */}
                {activeBranch.nodes.map((node) => {
                  const pos = nodePos(node);
                  const st = getSpec2NodeStatus(spec, node, player);
                  const isSel = selectedNode?.id === node.id;
                  const r = node.kind === 'ultimate' ? 27 : node.kind === 'major' ? 22 : node.kind === 'advanced' ? 19 : 17;

                  let fill = '#1a1f2c';
                  let stroke = '#475569';
                  let textColor = '#94a3b8';
                  if (st.status === 'maxed') {
                    fill = '#422006';
                    stroke = '#facc15';
                    textColor = '#fef08a';
                  } else if (st.status === 'upgraded') {
                    fill = '#2e1a0f';
                    stroke = '#f59e0b';
                    textColor = '#fde68a';
                  } else if (st.status === 'available') {
                    fill = '#25183a';
                    stroke = st.canUpgrade ? '#c084fc' : '#7c3aed';
                    textColor = '#f3e8ff';
                  }

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      onClick={() => setSelectedNodeId(node.id)}
                      className="cursor-pointer"
                    >
                      {isSel && (
                        <circle
                          r={r + 5}
                          fill="none"
                          stroke="#fbbf24"
                          strokeWidth={2.2}
                          strokeDasharray="3 2"
                        />
                      )}
                      {node.kind === 'ultimate' ? (
                        <polygon
                          points={`0,-${r} ${r},0 0,${r} -${r},0`}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={isSel ? 3 : 2.2}
                        />
                      ) : node.kind === 'major' ? (
                        <rect
                          x={-r}
                          y={-r}
                          width={r * 2}
                          height={r * 2}
                          rx={8}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={isSel ? 2.8 : 2}
                        />
                      ) : (
                        <circle
                          r={r}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={isSel ? 2.6 : 1.8}
                        />
                      )}
                      <text
                        y={3}
                        textAnchor="middle"
                        fill={textColor}
                        fontSize={node.kind === 'ultimate' ? '10' : '9'}
                        fontWeight="800"
                      >
                        {st.rank}/{node.maxRank}
                      </text>
                      <text
                        y={r + 12}
                        textAnchor="middle"
                        fill={st.status === 'locked' ? '#78716c' : '#e7e5e4'}
                        fontSize="8.5"
                        fontWeight={isSel ? '700' : '600'}
                      >
                        {node.name.length > 15 ? `${node.name.slice(0, 14)}…` : node.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Selected Node Detail Card */}
          {selectedNode && selectedStatus && (
            <div className="rounded-xl border border-amber-500/40 bg-[#151824] p-3 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                        selectedNode.kind === 'ultimate'
                          ? 'bg-amber-950/60 border-amber-400 text-amber-200'
                          : selectedNode.kind === 'major'
                          ? 'bg-violet-950/60 border-violet-400 text-violet-200'
                          : selectedNode.kind === 'advanced'
                          ? 'bg-sky-950/60 border-sky-400 text-sky-200'
                          : 'bg-stone-800 border-stone-500 text-stone-200'
                      }`}
                    >
                      {selectedNode.kind === 'ultimate'
                        ? 'Nihai'
                        : selectedNode.kind === 'major'
                        ? 'Büyük'
                        : selectedNode.kind === 'advanced'
                        ? 'Gelişmiş'
                        : 'Temel'}
                    </span>
                    <span className="text-sm font-bold text-stone-100">
                      {selectedNode.name}
                    </span>
                    <span className="text-xs font-mono-tabular text-amber-300 font-bold">
                      Sv.{selectedStatus.rank}/{selectedNode.maxRank}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-300 mt-1 leading-snug">
                    {selectedNode.desc}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {selectedStatus.status === 'maxed' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Maks
                    </span>
                  ) : (
                    <>
                      <button
                        disabled={!selectedStatus.canUpgrade}
                        onClick={() => onUpgradeNode(selectedNode.id, false)}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                          selectedStatus.canUpgrade
                            ? 'bg-amber-500 hover:bg-amber-400 text-stone-950'
                            : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        +1 Geliştir
                      </button>
                      {selectedNode.maxRank > 1 && (
                        <button
                          disabled={!selectedStatus.canUpgrade}
                          onClick={() => onUpgradeNode(selectedNode.id, true)}
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                            selectedStatus.canUpgrade
                              ? 'bg-violet-600 hover:bg-violet-500 text-white'
                              : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          Maks
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-[#0f131c] border border-white/10 p-2">
                  <div className="text-[10px] text-stone-400 font-semibold">
                    {selectedStatus.rank > 0 ? 'Mevcut Bonus' : 'Seviye 1 Önizleme'}
                  </div>
                  <div className="text-emerald-300 font-semibold mt-0.5">
                    {formatEffectsLine(selectedNode, Math.max(1, selectedStatus.rank))}
                  </div>
                </div>
                {selectedStatus.rank < selectedNode.maxRank && (
                  <div className="rounded-lg bg-[#0f131c] border border-white/10 p-2">
                    <div className="text-[10px] text-stone-400 font-semibold">
                      Sonraki Seviye (Sv.{selectedStatus.rank + 1}) &amp; Maliyet
                    </div>
                    <div className="text-amber-300 font-semibold mt-0.5">
                      {formatEffectsLine(selectedNode, selectedStatus.rank + 1)}
                    </div>
                    <div className="text-[10px] text-stone-400 font-mono-tabular mt-0.5">
                      {selectedNode.costPointsPerRank} Uzm. Puanı
                      {selectedNode.costPowder > 0 ? ` · ${selectedNode.costPowder} Toz` : ''}
                      {selectedNode.costFragments > 0 ? ` · ${selectedNode.costFragments} Kadim` : ''}
                      {selectedNode.reqLevel > 1 ? ` · Sv.${selectedNode.reqLevel}` : ''}
                      {selectedNode.reqSpecLevel > 1 ? ` · Uzm.Sv.${selectedNode.reqSpecLevel}` : ''}
                      {selectedNode.reqBossKills > 0 ? ` · ${selectedNode.reqBossKills} Boss` : ''}
                    </div>
                  </div>
                )}
              </div>

              {selectedStatus.reason && (
                <div className="flex items-center gap-1.5 text-[11px] text-rose-300 bg-rose-950/30 border border-rose-500/35 rounded-md px-2.5 py-1.5">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>{selectedStatus.reason}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: 5 BRANCH ACTIVE SKILLS */}
      {subTab === 'actives' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#11151d] p-2.5 text-[11px]">
            <div className="text-stone-300">
              Kuşanılı: <span className="text-amber-300 font-bold">{spec.equippedActiveIds.length}/{SPEC2_MAX_EQUIPPED_ACTIVES}</span> · Yatırılan kademe:{' '}
              <span className="text-violet-300 font-bold">{investedRanks}</span> (Oto-Savaş açıkken otomatik kullanılır)
            </div>
            <button
              onClick={onAutoEquipActives}
              className="px-2.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-bold text-[11px] cursor-pointer"
            >
              En İyileri Oto Kuşan
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {activeBranch.activeSkills.map((sk) => {
              const unlocked = investedRanks >= sk.reqInvestedRanks;
              const equipped = spec.equippedActiveIds.includes(sk.id);
              const cd = spec2Cooldowns[sk.id] ?? 0;
              return (
                <div
                  key={sk.id}
                  className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                    equipped
                      ? 'border-amber-400/65 bg-[#1e1a28]'
                      : unlocked
                      ? 'border-white/15 bg-[#121621]'
                      : 'border-white/5 bg-[#0f1219] opacity-70'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-bold flex items-center gap-1.5 min-w-0 truncate" style={{ color: sk.color }}>
                        {sk.kind === 'defense' ? (
                          <Shield className="w-3.5 h-3.5 shrink-0" />
                        ) : sk.kind === 'ultimate_synergy' ? (
                          <Zap className="w-3.5 h-3.5 shrink-0" />
                        ) : sk.kind === 'support' ? (
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Swords className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="truncate">{sk.name}</span>
                      </span>
                      <span className="text-[9px] font-mono-tabular px-1.5 py-0.5 rounded bg-black/40 border border-white/10 text-stone-300 shrink-0">
                        {sk.cooldownSec}sn
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-300 leading-snug">{sk.desc}</p>
                    <div className="text-[10px] text-stone-400">
                      Gereksinim: {sk.reqInvestedRanks} kademe yatırım
                      {sk.ultChargeGain ? ` · +${sk.ultChargeGain} Ult` : ''}
                      {sk.healPct ? ` · +%${Math.round(sk.healPct * 100)} Şifa` : ''}
                      {sk.shieldPct ? ` · +%${Math.round(sk.shieldPct * 100)} Kalkan` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!unlocked ? (
                      <div className="w-full py-1.5 rounded-lg bg-stone-900 border border-white/5 text-center text-[10px] text-stone-400 font-semibold flex items-center justify-center gap-1">
                        <Lock className="w-3 h-3" />
                        {sk.reqInvestedRanks - investedRanks} kademe daha gerekir
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => onToggleEquipActive(sk.id)}
                          className={`flex-1 min-h-[34px] px-2 rounded-lg text-[11px] font-bold cursor-pointer ${
                            equipped
                              ? 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                              : 'bg-[#1d2330] text-stone-200 border border-white/10 hover:bg-[#272f40]'
                          }`}
                        >
                          {equipped ? (
                            <span className="inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Kuşanıldı
                            </span>
                          ) : (
                            'Kuşan'
                          )}
                        </button>
                        {equipped && (
                          <button
                            disabled={cd > 0}
                            onClick={() => onCastActive(sk.id)}
                            className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                              cd > 0
                                ? 'bg-stone-800 text-stone-500 cursor-not-allowed'
                                : 'bg-violet-600 hover:bg-violet-500 text-white'
                            }`}
                          >
                            <Play className="w-3 h-3" />
                            {cd > 0 ? `${cd.toFixed(1)}s` : 'Kullan'}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 3: QUESTS & SPECIALIZATION PRESTIGE */}
      {subTab === 'quests' && (
        <div className="space-y-3">
          {/* Prestige Card */}
          <div className="rounded-xl border border-amber-500/45 bg-gradient-to-br from-[#23192e] to-[#1a1510] p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-display font-bold text-amber-300 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 shrink-0" />
                  <span>{activeBranch.name} — Uzmanlık Prestiji (P{branchPrestige})</span>
                </div>
                <p className="text-[11px] text-stone-300 mt-0.5 leading-snug">
                  Yalnızca bu dalın puanlarını sıfırlayıp tamamını iade eder ve kalıcı <strong>+%6 Saldırı/Yetenek/Can, +%4 Boss</strong>, <strong>+{prestigeCheck.bonusPoints} ekstra Uzm. Puanı</strong> ile kozmetik <strong>“{activeBranch.cosmeticTitle}”</strong> rozeti verir. Karakter seviyen ve diğer sistemler sıfırlanmaz.
                </p>
              </div>
              <div className="shrink-0">
                {!confirmPrestige ? (
                  <button
                    disabled={!prestigeCheck.ok}
                    onClick={() => setConfirmPrestige(true)}
                    className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold cursor-pointer ${
                      prestigeCheck.ok
                        ? 'bg-gradient-to-r from-amber-500 to-violet-500 text-stone-950 hover:opacity-90'
                        : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    Prestij At
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        onPrestigeBranch(activeBranch.id);
                        setConfirmPrestige(false);
                      }}
                      className="min-h-[36px] px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Onayla
                    </button>
                    <button
                      onClick={() => setConfirmPrestige(false)}
                      className="min-h-[36px] px-2.5 rounded-lg bg-stone-800 text-stone-200 text-xs cursor-pointer"
                    >
                      Vazgeç
                    </button>
                  </div>
                )}
              </div>
            </div>
            {!prestigeCheck.ok && prestigeCheck.reason && (
              <div className="text-[10px] text-amber-200/90">
                Durum: {prestigeCheck.invested} kademe yatırıldı · {prestigeCheck.reason}
              </div>
            )}
          </div>

          {renderInfiniteOverflowCard()}

          {/* Quests List */}
          <div className="space-y-2">
            <div className="text-xs font-display font-bold text-violet-300 flex items-center gap-1.5">
              <Award className="w-4 h-4 shrink-0" />
              <span>Uzmanlık Görevleri</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SPEC2_QUESTS.map((q) => {
                const prog = getSpec2QuestProgress(spec, player, q);
                const claimed = spec.claimedQuests.includes(q.id);
                const done = prog >= q.target;
                const pct = Math.min(100, Math.round((prog / Math.max(1, q.target)) * 100));
                return (
                  <div
                    key={q.id}
                    className={`rounded-lg border p-2.5 flex flex-col justify-between gap-2 text-[11px] ${
                      claimed
                        ? 'border-emerald-500/25 bg-emerald-950/10 opacity-75'
                        : done
                        ? 'border-amber-400/55 bg-[#201a28]'
                        : 'border-white/10 bg-[#11151d]'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1 font-bold">
                        <span className="text-stone-100">{q.title}</span>
                        <span className="text-[10px] font-mono-tabular text-amber-300">
                          +{q.rewardPoints} Puan
                        </span>
                      </div>
                      <div className="text-[10px] text-stone-400">{q.desc}</div>
                      <div className="w-full h-1.5 rounded-full bg-stone-800 overflow-hidden">
                        <div
                          className={`h-full ${done ? 'bg-amber-400' : 'bg-violet-500'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono-tabular text-stone-400">
                        <span>
                          {Math.min(prog, q.target)}/{q.target}
                        </span>
                        <span>
                          {q.rewardPowder > 0 ? `+${q.rewardPowder} Toz` : ''}
                          {q.rewardFragments > 0 ? ` · +${q.rewardFragments} Kadim` : ''}
                        </span>
                      </div>
                    </div>
                    {claimed ? (
                      <div className="text-[10px] text-emerald-300 font-bold text-center py-1">
                        Alındı ✓
                      </div>
                    ) : done ? (
                      <button
                        onClick={() => onClaimQuest(q.id)}
                        className="w-full min-h-[32px] rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-[11px] cursor-pointer"
                      >
                        Ödülü Al
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: TEMPLATES & AUTOMATION */}
      {subTab === 'templates' && (
        <div className="space-y-3">
          {/* Auto-Allocate Modes */}
          <div className="rounded-xl border border-white/10 bg-[#11151d] p-3 space-y-2.5">
            <div className="text-xs font-display font-bold text-amber-300">
              Otomatik Uzmanlık Dağıtımı &amp; Önerilen Dizilimler
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {([
                ['balanced', 'Dengeli Dizilim', 'Hasar, dayanıklılık ve ekonomi dengesi', 'bg-violet-700 hover:bg-violet-600'],
                ['boss', 'Boss Odaklı', 'Boss hasarı, zırh delme ve kritik öncelikli', 'bg-rose-700 hover:bg-rose-600'],
                ['farm', 'Farm Odaklı', 'Saldırı hızı, altın, EXP ve eşya düşme', 'bg-emerald-700 hover:bg-emerald-600'],
              ] as const).map(([mode, title, desc, btnCls]) => (
                <div
                  key={mode}
                  className="rounded-lg border border-white/10 bg-[#151926] p-2.5 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-stone-100">{title}</div>
                    <div className="text-[10px] text-stone-400 mt-0.5">{desc}</div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => onAutoAllocate(mode)}
                      className={`flex-1 min-h-[32px] rounded-md text-white text-[11px] font-bold cursor-pointer ${btnCls}`}
                    >
                      Şimdi Dağıt
                    </button>
                    <button
                      onClick={() =>
                        onSetAutoMode(spec.autoAllocateMode === mode ? 'off' : mode)
                      }
                      className={`px-2 min-h-[32px] rounded-md text-[10px] font-bold border cursor-pointer ${
                        spec.autoAllocateMode === mode
                          ? 'bg-amber-500 text-stone-950 border-amber-400'
                          : 'bg-[#1d2330] text-stone-300 border-white/10'
                      }`}
                    >
                      {spec.autoAllocateMode === mode ? 'Oto: AÇIK' : 'Oto'}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
              <label className="inline-flex items-center gap-2 text-xs text-stone-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={spec.autoEquipActives}
                  onChange={(e) => onSetAutoMode(spec.autoAllocateMode, e.target.checked)}
                  className="accent-amber-500"
                />
                Yeni aktif yetenekler açıldığında otomatik kuşan
              </label>

              {!confirmReset ? (
                <button
                  disabled={investedRanks === 0}
                  onClick={() => setConfirmReset(true)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    investedRanks > 0
                      ? 'bg-[#1d2330] hover:bg-[#2a3345] text-stone-200 border-white/10'
                      : 'bg-stone-900 text-stone-600 border-white/5 cursor-not-allowed'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Bu Dalı Sıfırla
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      onResetBranch(activeBranch.id);
                      setConfirmReset(false);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Sıfırla &amp; Puanları İade Et
                  </button>
                  <button
                    onClick={() => setConfirmReset(false)}
                    className="px-2 py-1.5 rounded-lg bg-stone-800 text-stone-200 text-[11px] cursor-pointer"
                  >
                    İptal
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Save / Load Templates */}
          <div className="rounded-xl border border-white/10 bg-[#11151d] p-3 space-y-2.5">
            <div className="text-xs font-display font-bold text-violet-300 flex items-center gap-1.5">
              <Bookmark className="w-4 h-4 shrink-0" />
              <span>Uzmanlık Şablonları ({spec.templates.length}/{SPEC2_MAX_TEMPLATES})</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder={`Örn: ${activeBranch.name} Boss Build`}
                maxLength={28}
                className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#0d1018] border border-white/15 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
              />
              <button
                onClick={() => {
                  onSaveTemplate(templateName);
                  setTemplateName('');
                }}
                className="min-h-[38px] px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer shrink-0"
              >
                Mevcut Dizilimi Kaydet
              </button>
            </div>

            {spec.templates.length === 0 ? (
              <div className="text-[11px] text-stone-400 text-center py-3">
                Henüz kayıtlı uzmanlık şablonun yok. İstediğin kadar farklı Boss / Farm dizilimi kaydedip tek tıkla geçebilirsin.
              </div>
            ) : (
              <div className="space-y-2">
                {spec.templates.map((tpl) => {
                  const br = SPEC2_BRANCHES[tpl.branchId];
                  const rankCount = Object.values(tpl.ranks).reduce((a, b) => a + b, 0);
                  return (
                    <div
                      key={tpl.id}
                      className="rounded-lg border border-white/10 bg-[#151926] p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-stone-100 truncate">{tpl.name}</div>
                        <div className="text-[10px] text-stone-400">
                          <span style={{ color: br?.color }}>{br?.name}</span> · {rankCount} kademe ·{' '}
                          {tpl.equippedActiveIds.length} aktif
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => onLoadTemplate(tpl.id)}
                          className="min-h-[32px] px-3 rounded-md bg-violet-600 hover:bg-violet-500 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Yükle
                        </button>
                        <button
                          onClick={() => onDeleteTemplate(tpl.id)}
                          className="min-h-[32px] p-1.5 rounded-md bg-stone-800 hover:bg-rose-700 text-stone-300 hover:text-white cursor-pointer"
                          title="Şablonu sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

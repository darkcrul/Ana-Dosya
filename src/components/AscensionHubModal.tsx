import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Flame,
  Flag,
  Link2,
  Lock,
  Shield,
  Sparkles,
  Sword,
  Swords,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  AscensionTab,
  BESTIARY_ENTRIES,
  BestiaryKind,
  EGO_ORDER,
  EGO_PERSONALITIES,
  EgoPersonalityId,
  ELEMENT_CORES,
  ELEMENT_ORDER,
  ELEMENT_REACTIONS,
  ElementCoreId,
  MAX_BESTIARY_SEALS,
  MAX_ELEMENT_LEVEL,
  MAX_SADDLE_LEVEL,
  MAX_SOUL_LINK_LEVEL,
  MOUNTS,
  MOUNT_ORDER,
  MountId,
  SOUL_LINK_DEFS,
  SOUL_LINK_ORDER,
  ZONE_CONQUEST_DEFS,
  getBestiaryTierInfo,
  getEgoXpForLevel,
  getElementUpgradeCost,
  getSaddleUpgradeCost,
  getSoulLinkUpgradeCost,
} from '../data/ascensionSystems';
import {
  computeAscensionTotals,
  ensureAscensionState,
  getActiveReactionPair,
  getCrossSlotBonusLevel,
  getReadyConquestCount,
  scanOtherSaveSlotClassLevels,
} from '../utils/ascensionEngine';
import type { HeroClass, PlayerProgress } from '../types/game';

interface AscensionHubModalProps {
  open: boolean;
  player: PlayerProgress;
  initialTab?: AscensionTab;
  onClose: () => void;
  onToggleSeal: (kind: BestiaryKind) => void;
  onUpgradeElement: (core: ElementCoreId) => void;
  onToggleElementBind: (core: ElementCoreId) => void;
  onSelectEgo: (personality: EgoPersonalityId) => void;
  onTriggerEgoBurst: () => void;
  onUnlockOrEquipMount: (mountId: MountId) => void;
  onUpgradeSaddle: (mountId: MountId) => void;
  onUpgradeSoulLink: (heroClass: HeroClass) => void;
  onClaimZone: (zoneIndex: number) => void;
  onConvertSoulEssence?: (target: 'rune_shards' | 'paragon' | 'arcane_dust', times: number) => void;
}

const TABS: Array<{ id: AscensionTab; label: string; icon: React.ReactNode }> = [
  { id: 'bestiary', label: 'Ansiklopedi', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'elements', label: 'Elementler', icon: <Flame className="w-3.5 h-3.5" /> },
  { id: 'ego', label: 'Silah Ruhu', icon: <Sword className="w-3.5 h-3.5" /> },
  { id: 'mounts', label: 'Binekler', icon: <Wind className="w-3.5 h-3.5" /> },
  { id: 'soullink', label: 'Ruh Bağı', icon: <Link2 className="w-3.5 h-3.5" /> },
  { id: 'conquest', label: 'Bölge Fetih', icon: <Flag className="w-3.5 h-3.5" /> },
];

function fmt(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}Mr`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}B`;
  return Math.round(n).toLocaleString('tr-TR');
}

export const AscensionHubModal: React.FC<AscensionHubModalProps> = ({
  open,
  player,
  initialTab = 'bestiary',
  onClose,
  onToggleSeal,
  onUpgradeElement,
  onToggleElementBind,
  onSelectEgo,
  onTriggerEgoBurst,
  onUnlockOrEquipMount,
  onUpgradeSaddle,
  onUpgradeSoulLink,
  onClaimZone,
  onConvertSoulEssence,
}) => {
  const [tab, setTab] = useState<AscensionTab>(initialTab);

  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const asc = useMemo(() => ensureAscensionState(player), [player]);
  const totals = useMemo(() => computeAscensionTotals(player), [player]);
  const activeReaction = useMemo(() => getActiveReactionPair(asc), [asc]);
  const readyConquests = useMemo(() => getReadyConquestCount(asc), [asc]);
  const slotLevels = useMemo(
    () => (open ? scanOtherSaveSlotClassLevels(true) : scanOtherSaveSlotClassLevels(false)),
    [open]
  );

  if (!open) return null;

  const egoNeedXp = getEgoXpForLevel(asc.egoLevel);
  const egoXpPct = Math.min(100, Math.round((asc.egoXp / Math.max(1, egoNeedXp)) * 100));
  const egoDef = EGO_PERSONALITIES[asc.egoPersonality];
  const dust = player.materials.arcaneDust ?? 0;
  const leather = player.materials.shadowLeather ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92dvh] df-gold-frame rounded-2xl flex flex-col overflow-hidden"
        style={{ background: 'linear-gradient(180deg, #101622 0%, #090c14 100%)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-amber-500/25 bg-[#131a28] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-lg border border-amber-400/50 bg-amber-500/15 flex items-center justify-center text-amber-300 shrink-0">
              <Sparkles className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-amber-100 truncate">
                Yükseliş 3.0 — Kadim Gelişim Merkezi
              </h2>
              <p className="text-[11px] text-stone-400 truncate">
                Ansiklopedi · Element Reaksiyonları · Silah Ruhu · Binek · Ruh Bağı · Bölge Fetih
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-[#1b2334] hover:bg-[#253047] border border-white/10 text-stone-200 cursor-pointer shrink-0"
            title="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Summary Strip */}
        <div className="px-3 py-2 border-b border-white/10 bg-[#0b101b] grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
          <div className="rounded-lg px-2.5 py-1.5 bg-[#131a28] border border-purple-500/25">
            <div className="text-[10px] text-stone-400">Ruh Özü</div>
            <div className="font-mono-tabular font-bold text-purple-300">{fmt(asc.soulEssence)}</div>
          </div>
          <div className="rounded-lg px-2.5 py-1.5 bg-[#131a28] border border-rose-500/25">
            <div className="text-[10px] text-stone-400">Silah Ruhu</div>
            <div className="font-bold truncate" style={{ color: egoDef.color }}>
              Sv.{asc.egoLevel} · {Math.round(asc.egoCharge)}%
            </div>
          </div>
          <div className="rounded-lg px-2.5 py-1.5 bg-[#131a28] border border-amber-500/25">
            <div className="text-[10px] text-stone-400">Aktif Reaksiyon</div>
            <div
              className="font-bold truncate"
              style={{ color: activeReaction?.color ?? '#78716c' }}
            >
              {activeReaction?.name ?? '2 Element Seç'}
            </div>
          </div>
          <div className="rounded-lg px-2.5 py-1.5 bg-[#131a28] border border-sky-500/25">
            <div className="text-[10px] text-stone-400">Aktif Binek</div>
            <div
              className="font-bold truncate"
              style={{ color: totals.activeMountColor ?? '#78716c' }}
            >
              {totals.activeMountName ?? 'Yok'}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-lg px-2.5 py-1.5 bg-[#131a28] border border-emerald-500/25 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] text-stone-400">Bölge Fetih</div>
              <div className="font-mono-tabular font-bold text-emerald-300">
                {asc.claimedZones.length}/10
              </div>
            </div>
            {totals.egoCharge >= 100 && (
              <button
                type="button"
                onClick={onTriggerEgoBurst}
                className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold cursor-pointer shrink-0"
              >
                Patlat
              </button>
            )}
          </div>
        </div>

        {/* Tab Bar */}
        <div className="px-3 py-2 border-b border-white/10 bg-[#0d121d] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {TABS.map((t) => {
            const active = tab === t.id;
            const alert =
              (t.id === 'conquest' && readyConquests > 0) ||
              (t.id === 'ego' && asc.egoCharge >= 100);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-2 min-h-[36px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer border relative ${
                  active
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400/60'
                    : 'bg-[#141b28] text-stone-400 border-white/5 hover:text-stone-100 hover:border-white/20'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                {alert && <span className="w-2 h-2 rounded-full bg-amber-400" />}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-4">
          {/* 1. CANAVAR ANSİKLOPEDİSİ */}
          {tab === 'bestiary' && (
            <div className="space-y-3">
              <div className="rounded-xl p-3 bg-[#101624] border border-amber-500/25 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-amber-200">Aktif Av Mühürleri:</span>{' '}
                  <span className="text-stone-300">
                    {asc.equippedSeals.length}/{MAX_BESTIARY_SEALS} seçili (Bronz kademeden itibaren takılabilir; o türe karşı hasar +%50 güçlenir).
                  </span>
                </div>
                <div className="text-[11px] font-mono-tabular text-amber-300">
                  Mühür: +{totals.bonusDmgPct > 0 ? totals.dropPct : 0}% Drop · +{asc.equippedSeals.length} Slot
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {BESTIARY_ENTRIES.map((entry) => {
                  const kills = asc.bestiaryKills[entry.kind] ?? 0;
                  const { current, next, progressPct } = getBestiaryTierInfo(kills);
                  const equipped = asc.equippedSeals.includes(entry.kind);
                  const canEquip = current.tier >= 1;
                  return (
                    <div
                      key={entry.kind}
                      className={`rounded-xl p-3 border flex flex-col gap-2 ${
                        equipped
                          ? 'bg-[#1c1627] border-amber-400/70'
                          : 'bg-[#121826] border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate" style={{ color: entry.color }}>
                            {entry.name}
                          </div>
                          <div className="text-[10px] text-stone-400 truncate">
                            Zayıflık: {entry.weakness}
                          </div>
                        </div>
                        <span
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0"
                          style={{
                            color: current.color,
                            borderColor: `${current.color}55`,
                            backgroundColor: `${current.color}18`,
                          }}
                        >
                          {current.label}
                        </span>
                      </div>

                      <div className="text-[10px] text-stone-400 leading-snug">{entry.subtitle}</div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono-tabular">
                          <span className="text-stone-300">{fmt(kills)} av</span>
                          <span className="text-stone-500">
                            {next ? `${fmt(next.kills)} (${next.label})` : 'MAKS'}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-950 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${progressPct}%`, backgroundColor: current.color }}
                          />
                        </div>
                      </div>

                      <div className="text-[10px] text-stone-300 space-y-0.5">
                        <div>
                          Türe karşı: <span className="text-amber-300 font-bold">+{current.vsKindDmgPct}%</span> hasar
                        </div>
                        <div>
                          Mühür: <span className="text-sky-300">+{current.sealBonusDmgPct}%</span> hasar ·{' '}
                          <span className="text-emerald-300">+{current.sealDropPct}%</span> drop
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canEquip}
                        onClick={() => onToggleSeal(entry.kind)}
                        className={`mt-auto w-full py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          equipped
                            ? 'bg-amber-500/25 border-amber-400/70 text-amber-100'
                            : 'bg-[#1a2234] hover:bg-[#232e46] border-white/10 text-stone-200'
                        }`}
                      >
                        {equipped
                          ? `Mühür Takılı ✓`
                          : canEquip
                          ? `${entry.trophyLabel} Tak`
                          : 'Bronz için 20 Av'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. ELEMENT REAKSİYONLARI */}
          {tab === 'elements' && (
            <div className="space-y-3">
              {/* Active reaction banner */}
              <div
                className="rounded-xl p-3 border flex flex-wrap items-center justify-between gap-2"
                style={{
                  background: '#111726',
                  borderColor: activeReaction ? `${activeReaction.color}70` : 'rgba(255,255,255,0.1)',
                }}
              >
                <div className="space-y-0.5">
                  <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: activeReaction?.color ?? '#fbbf24' }}>
                    <Zap className="w-4 h-4" />
                    {activeReaction
                      ? `Aktif Reaksiyon: ${activeReaction.name}`
                      : 'Reaksiyon için 2 Element Çekirdeği bağla'}
                  </div>
                  <div className="text-[11px] text-stone-300">
                    {activeReaction
                      ? `${activeReaction.effectText} · Şans: %${Math.round(activeReaction.procChance * 100)} (+%${Math.round(activeReaction.procBonusMult * 100)} ek patlama)`
                      : 'Aşağıdan 2 farklı element seçerek 10 benzersiz savaş reaksiyonundan birini aktif et.'}
                  </div>
                </div>
                <div className="text-[11px] font-mono-tabular text-stone-300">
                  Altın: <span className="text-amber-300 font-bold">{fmt(player.gold)}</span> · Toz:{' '}
                  <span className="text-sky-300 font-bold">{fmt(dust)}</span>
                </div>
              </div>

              {/* 5 Element Cores */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {ELEMENT_ORDER.map((el) => {
                  const def = ELEMENT_CORES[el];
                  const lv = asc.elementLevels[el] ?? 1;
                  const bound = asc.activeElements.includes(el);
                  const maxed = lv >= MAX_ELEMENT_LEVEL;
                  const cost = getElementUpgradeCost(lv);
                  const canAfford = !maxed && player.gold >= cost.gold && dust >= cost.arcaneDust;
                  return (
                    <div
                      key={el}
                      className={`rounded-xl p-3 border flex flex-col gap-2 ${
                        bound ? 'bg-[#1a1829]' : 'bg-[#121826]'
                      }`}
                      style={{ borderColor: bound ? `${def.color}99` : 'rgba(255,255,255,0.1)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-bold truncate" style={{ color: def.color }}>
                          {def.name.replace(' Çekirdeği', '')}
                        </div>
                        <span className="text-[10px] font-mono-tabular text-stone-200 font-bold">
                          Sv.{lv}/{MAX_ELEMENT_LEVEL}
                        </span>
                      </div>
                      <div className="text-[10px] text-stone-400 leading-snug">{def.shortDesc}</div>
                      <div className="text-[10px] text-stone-300 space-y-0.5">
                        <div>+{Math.round(def.dmgPctPerLv * (1 + (lv - 1) * 0.85))}% Hasar</div>
                        {def.critDmgPerLv > 0 && <div>+{Math.round(def.critDmgPerLv * (lv - 1))}% Kritik Hasar</div>}
                        {def.atkSpdPerLv > 0 && <div>+{Math.round(def.atkSpdPerLv * (lv - 1))}% Saldırı Hızı</div>}
                        {def.hpPctPerLv > 0 && <div>+{Math.round(def.hpPctPerLv * (lv - 1))}% Maks Can</div>}
                        <div>+{Math.round(def.skillDmgPerLv * (lv - 1))}% Yetenek</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleElementBind(el)}
                        className={`w-full py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          bound
                            ? 'text-slate-950 border-transparent'
                            : 'bg-[#1a2234] hover:bg-[#232e46] border-white/10 text-stone-200'
                        }`}
                        style={bound ? { backgroundColor: def.color } : undefined}
                      >
                        {bound ? 'Bağlı ✓' : 'Elementi Bağla'}
                      </button>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUpgradeElement(el)}
                        className="w-full py-1.5 rounded-lg text-[10px] font-bold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-100 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {maxed ? 'MAKS' : `Yükselt (${fmt(cost.gold)}A / ${cost.arcaneDust} Toz)`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* 10 Reaction Pairs */}
              <div className="rounded-xl p-3 bg-[#0e131e] border border-white/10 space-y-2">
                <div className="text-[11px] font-bold text-stone-200">Tüm Element Reaksiyonları (10 İkili)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {Object.values(ELEMENT_REACTIONS).map((rx) => {
                    const isActive = activeReaction?.id === rx.id;
                    return (
                      <div
                        key={rx.id}
                        className={`rounded-lg p-2 border text-[10px] space-y-0.5 ${
                          isActive ? 'bg-[#1c162b]' : 'bg-[#131926]'
                        }`}
                        style={{ borderColor: isActive ? rx.color : 'rgba(255,255,255,0.06)' }}
                      >
                        <div className="font-bold flex items-center justify-between gap-1" style={{ color: rx.color }}>
                          <span className="truncate">{rx.name}</span>
                          {isActive && <Check className="w-3 h-3 shrink-0" />}
                        </div>
                        <div className="text-stone-400">
                          {ELEMENT_CORES[rx.pair[0]].name.replace(' Çekirdeği', '')} +{' '}
                          {ELEMENT_CORES[rx.pair[1]].name.replace(' Çekirdeği', '')}
                        </div>
                        <div className="text-stone-300 leading-snug">{rx.effectText}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 3. YAŞAYAN SİLAH RUHU (EGO WEAPON) */}
          {tab === 'ego' && (
            <div className="space-y-3">
              <div
                className="rounded-xl p-4 border space-y-3"
                style={{
                  background: '#121626',
                  borderColor: `${egoDef.color}70`,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold flex items-center gap-2" style={{ color: egoDef.color }}>
                      <Sword className="w-4 h-4" />
                      Yaşayan Silah Ruhu · {egoDef.name} (Sv.{asc.egoLevel})
                    </div>
                    <div className="text-xs text-stone-300 mt-0.5">{egoDef.desc}</div>
                  </div>
                  <button
                    type="button"
                    disabled={asc.egoCharge < 100}
                    onClick={onTriggerEgoBurst}
                    className="px-4 py-2 rounded-lg font-bold text-xs text-white border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: asc.egoCharge >= 100 ? egoDef.color : '#292524',
                      borderColor: `${egoDef.color}99`,
                    }}
                  >
                    {totals.egoBurstActive
                      ? `Patlama Aktif (${totals.egoBurstRemainingSec}sn)`
                      : asc.egoCharge >= 100
                      ? 'Ruh Patlamasını Tetikle!'
                      : `Şarj: %${Math.round(asc.egoCharge)}`}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-mono-tabular text-stone-300">
                      <span>Silah Ruhu Deneyimi</span>
                      <span>
                        {fmt(asc.egoXp)} / {fmt(egoNeedXp)} XP
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${egoXpPct}%`, backgroundColor: egoDef.color }}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-mono-tabular text-stone-300">
                      <span>Ruh Patlaması Barı (+%{egoDef.burstBonusDmgPct} Saldırı · {egoDef.burstDurationSec}sn)</span>
                      <span>%{Math.round(asc.egoCharge)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, asc.egoCharge)}%`,
                          backgroundColor: asc.egoCharge >= 100 ? '#fde047' : egoDef.color,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {EGO_ORDER.map((id) => {
                  const def = EGO_PERSONALITIES[id];
                  const unlocked = asc.egoLevel >= def.unlockLevel;
                  const active = asc.egoPersonality === id;
                  return (
                    <div
                      key={id}
                      className={`rounded-xl p-3 border flex flex-col gap-2 ${
                        active ? 'bg-[#1c162b]' : 'bg-[#121826]'
                      }`}
                      style={{ borderColor: active ? def.color : 'rgba(255,255,255,0.1)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-bold" style={{ color: def.color }}>
                          {def.name}
                        </div>
                        {!unlocked && (
                          <span className="text-[10px] text-stone-400 flex items-center gap-0.5">
                            <Lock className="w-3 h-3" /> Sv.{def.unlockLevel}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-stone-400 leading-snug">{def.desc}</div>
                      <div className="text-[10px] text-stone-300 space-y-0.5">
                        <div>+{def.bonusDmgPct}% Hasar (Sv ile artar)</div>
                        {def.skillDmgPct > 0 && <div>+{def.skillDmgPct}% Yetenek</div>}
                        {def.bossDmgPct > 0 && <div>+{def.bossDmgPct}% Boss</div>}
                        {def.hpPct > 0 && <div>+{def.hpPct}% Can · +{def.armorPct}% Zırh</div>}
                        {def.goldPct > 0 && <div>+{def.goldPct}% Altın · +{def.dropPct}% Drop</div>}
                        {def.lifestealPct > 0 && <div>+{def.lifestealPct}% Can Çalma</div>}
                      </div>
                      <div className="text-[10px] italic text-stone-500">“{def.quotes[0]}”</div>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onSelectEgo(id)}
                        className={`mt-auto w-full py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          active
                            ? 'text-slate-950 border-transparent'
                            : 'bg-[#1a2234] hover:bg-[#232e46] border-white/10 text-stone-200'
                        }`}
                        style={active ? { backgroundColor: def.color } : undefined}
                      >
                        {active ? 'Aktif Kişilik ✓' : unlocked ? 'Ruhu Seç' : `Ruh Sv.${def.unlockLevel}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. BİNEK & SÜVARİ USTALIĞI */}
          {tab === 'mounts' && (
            <div className="space-y-3">
              <div className="rounded-xl p-3 bg-[#101624] border border-sky-500/25 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-stone-300">
                  Her binek saldırı hızı, can, zırh ve düşmana yapılan ilk darbede{' '}
                  <span className="text-amber-300 font-bold">İlk Hücum</span> hasar bonusu verir.
                </span>
                <span className="font-mono-tabular text-[11px] text-stone-300">
                  Altın: <span className="text-amber-300 font-bold">{fmt(player.gold)}</span> · Deri:{' '}
                  <span className="text-emerald-300 font-bold">{fmt(leather)}</span> · Ruh Özü:{' '}
                  <span className="text-purple-300 font-bold">{fmt(asc.soulEssence)}</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MOUNT_ORDER.map((id) => {
                  const def = MOUNTS[id];
                  const unlocked = asc.unlockedMounts.includes(id);
                  const active = asc.activeMountId === id;
                  const saddleLv = asc.saddleLevels[id] ?? 1;
                  const sScale = Math.max(0, saddleLv - 1);
                  const cost = getSaddleUpgradeCost(saddleLv);
                  const canUnlock =
                    !unlocked &&
                    player.highestFloor >= def.unlockFloor &&
                    player.gold >= def.unlockGold &&
                    asc.soulEssence >= def.unlockEssence;
                  const canUpgrade =
                    unlocked &&
                    saddleLv < MAX_SADDLE_LEVEL &&
                    player.gold >= cost.gold &&
                    leather >= cost.shadowLeather;

                  return (
                    <div
                      key={id}
                      className={`rounded-xl p-3.5 border flex flex-col gap-2.5 ${
                        active ? 'bg-[#1b1929]' : 'bg-[#121826]'
                      }`}
                      style={{ borderColor: active ? def.color : 'rgba(255,255,255,0.1)' }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold" style={{ color: def.color }}>
                            {def.name}
                          </div>
                          <div className="text-[11px] text-stone-400">{def.subtitle}</div>
                        </div>
                        <span className="text-[11px] font-mono-tabular font-bold px-2 py-0.5 rounded bg-slate-900 border border-white/10 text-stone-200">
                          {unlocked ? `Eyer Sv.${saddleLv}/${MAX_SADDLE_LEVEL}` : `Kat ${def.unlockFloor}+`}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <div className="rounded-lg bg-[#0d121d] px-2.5 py-1.5 text-stone-300">
                          Saldırı Hızı: <span className="text-sky-300 font-bold">+{(def.baseAtkSpdPct + sScale * def.saddleAtkSpdPerLv).toFixed(1)}%</span>
                        </div>
                        <div className="rounded-lg bg-[#0d121d] px-2.5 py-1.5 text-stone-300">
                          İlk Hücum: <span className="text-amber-300 font-bold">+{(def.baseFirstStrikePct + sScale * def.saddleFirstStrikePerLv).toFixed(0)}%</span>
                        </div>
                        <div className="rounded-lg bg-[#0d121d] px-2.5 py-1.5 text-stone-300">
                          Maks Can: <span className="text-emerald-300 font-bold">+{(def.baseHpPct + sScale * def.saddleHpPerLv).toFixed(1)}%</span>
                        </div>
                        <div className="rounded-lg bg-[#0d121d] px-2.5 py-1.5 text-stone-300">
                          Zırh: <span className="text-stone-100 font-bold">+{(def.baseArmorPct + sScale * def.saddleArmorPerLv).toFixed(1)}%</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mt-auto">
                        <button
                          type="button"
                          disabled={!unlocked && !canUnlock}
                          onClick={() => onUnlockOrEquipMount(id)}
                          className={`flex-1 py-2 rounded-lg text-xs font-bold border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            active
                              ? 'text-slate-950 border-transparent'
                              : unlocked
                              ? 'bg-[#1a2234] hover:bg-[#232e46] border-white/15 text-stone-100'
                              : 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/40 text-amber-100'
                          }`}
                          style={active ? { backgroundColor: def.color } : undefined}
                        >
                          {active
                            ? 'Binek Kuşanılı ✓'
                            : unlocked
                            ? 'Bineğe Bin'
                            : `Aç (${fmt(def.unlockGold)}A${def.unlockEssence > 0 ? ` + ${def.unlockEssence} Öz` : ''})`}
                        </button>
                        {unlocked && (
                          <button
                            type="button"
                            disabled={!canUpgrade}
                            onClick={() => onUpgradeSaddle(id)}
                            className="px-3 py-2 rounded-lg text-[11px] font-bold bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-100 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                          >
                            {saddleLv >= MAX_SADDLE_LEVEL
                              ? 'MAKS'
                              : `Eyer (${fmt(cost.gold)}A / ${cost.shadowLeather} Deri)`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. HESAP ÇAPLI RUH BAĞI */}
          {tab === 'soullink' && (
            <div className="space-y-3">
              <div className="rounded-xl p-3 bg-[#101624] border border-purple-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-stone-300">
                  Diğer kayıt slotlarındaki sınıflar <span className="text-purple-300 font-bold">otomatik</span> olarak miras seviyesi ekler; ayrıca{' '}
                  <span className="text-amber-300 font-bold">Ruh Özü</span> yatırarak tüm 6 sınıf bağını büyütebilirsin.
                </span>
                <span className="font-mono-tabular font-bold text-purple-300">
                  Ruh Özü: {fmt(asc.soulEssence)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {SOUL_LINK_ORDER.map((hc) => {
                  const def = SOUL_LINK_DEFS[hc];
                  const investedLv = asc.soulLinkLevels[hc] ?? 0;
                  const slotRawLv = slotLevels[hc] ?? 0;
                  const slotBonusLv = getCrossSlotBonusLevel(slotRawLv);
                  const totalLv = investedLv + slotBonusLv;
                  const cost = getSoulLinkUpgradeCost(investedLv);
                  const canAfford = investedLv < MAX_SOUL_LINK_LEVEL && asc.soulEssence >= cost;

                  return (
                    <div
                      key={hc}
                      className="rounded-xl p-3 bg-[#121826] border border-white/10 flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold" style={{ color: def.color }}>
                            {def.className} · {def.linkName}
                          </div>
                          <div className="text-[10px] text-stone-400">
                            Slot Mirası: {slotRawLv > 0 ? `Sv.${slotRawLv} (+${slotBonusLv})` : 'Kayıt yok'}
                          </div>
                        </div>
                        <span className="text-[11px] font-mono-tabular font-bold text-purple-200">
                          Top. Sv.{totalLv}
                        </span>
                      </div>

                      <div className="text-[10px] text-stone-300 leading-snug">{def.desc}</div>
                      <div className="text-[10px] text-stone-300 flex flex-wrap gap-x-2 gap-y-0.5">
                        {def.bonusDmgPerLv > 0 && <span>+{(def.bonusDmgPerLv * totalLv).toFixed(1)}% Hasar</span>}
                        {def.skillDmgPerLv > 0 && <span>+{(def.skillDmgPerLv * totalLv).toFixed(1)}% Yetenek</span>}
                        {def.critChancePerLv > 0 && <span>+{(def.critChancePerLv * totalLv).toFixed(1)}% Kritik</span>}
                        {def.atkSpdPerLv > 0 && <span>+{(def.atkSpdPerLv * totalLv).toFixed(1)}% Hız</span>}
                        {def.armorPctPerLv > 0 && <span>+{(def.armorPctPerLv * totalLv).toFixed(1)}% Zırh</span>}
                        {def.hpPctPerLv > 0 && <span>+{(def.hpPctPerLv * totalLv).toFixed(1)}% Can</span>}
                        {def.lifestealPerLv > 0 && <span>+{(def.lifestealPerLv * totalLv).toFixed(1)}% Can Çalma</span>}
                        {def.goldPctPerLv > 0 && <span>+{(def.goldPctPerLv * totalLv).toFixed(0)}% Altın</span>}
                        {def.dropPctPerLv > 0 && <span>+{(def.dropPctPerLv * totalLv).toFixed(0)}% Drop</span>}
                        {def.expPctPerLv > 0 && <span>+{(def.expPctPerLv * totalLv).toFixed(0)}% EXP</span>}
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUpgradeSoulLink(hc)}
                        className="mt-auto w-full py-1.5 rounded-lg text-[11px] font-bold bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/40 text-purple-100 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {investedLv >= MAX_SOUL_LINK_LEVEL
                          ? `MAKS (${investedLv}/${MAX_SOUL_LINK_LEVEL})`
                          : `Bağı Güçlendir (${cost} Ruh Özü)`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {onConvertSoulEssence && (
                <div className="rounded-xl p-3 bg-[#101424] border border-purple-500/30 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-purple-200">
                      Ruh Özü Dönüşümü (Fazla Özleri Değerlendir)
                    </span>
                    <span className="font-mono-tabular text-purple-300 font-bold">
                      {fmt(asc.soulEssence)} Ruh Özü
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {([
                      { id: 'rune_shards' as const, label: 'Rün Özü', cost: 20, rate: '20 → +10', color: '#38bdf8' },
                      { id: 'paragon' as const, label: 'Paragon Puanı', cost: 25, rate: '25 → +1', color: '#e879f9' },
                      { id: 'arcane_dust' as const, label: 'Büyü Özü', cost: 15, rate: '15 → +12', color: '#fbbf24' },
                    ]).map((ex) => {
                      const maxTimes = Math.floor(asc.soulEssence / ex.cost);
                      return (
                        <div key={ex.id} className="rounded-lg border border-white/10 bg-[#0c101a] p-2 space-y-1.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold" style={{ color: ex.color }}>{ex.label}</span>
                            <span className="text-stone-400 font-mono-tabular">{ex.rate}</span>
                          </div>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => onConvertSoulEssence(ex.id, 1)}
                              disabled={maxTimes < 1}
                              className="flex-1 min-h-[28px] rounded bg-purple-600/25 hover:bg-purple-600/40 disabled:opacity-35 border border-purple-400/35 text-purple-100 font-bold text-[10px] cursor-pointer"
                            >
                              x1
                            </button>
                            <button
                              type="button"
                              onClick={() => onConvertSoulEssence(ex.id, 5)}
                              disabled={maxTimes < 5}
                              className="flex-1 min-h-[28px] rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-stone-200 font-bold text-[10px] cursor-pointer"
                            >
                              x5
                            </button>
                            <button
                              type="button"
                              onClick={() => onConvertSoulEssence(ex.id, maxTimes)}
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

          {/* 6. BÖLGE HAKİMİYETİ */}
          {tab === 'conquest' && (
            <div className="space-y-3">
              <div className="rounded-xl p-3 bg-[#101624] border border-emerald-500/25 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-stone-300">
                  Her bölgede canavar ve boss kestikçe fetih puanı dolar. <span className="text-emerald-300 font-bold">%100</span> olduğunda Bölge Bayrağını dik ve kalıcı bonus kazan.
                </span>
                <span className="font-mono-tabular font-bold text-emerald-300">
                  Fethedilen: {asc.claimedZones.length}/10
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ZONE_CONQUEST_DEFS.map((zone) => {
                  const pts = asc.conquestPoints[zone.index] ?? 0;
                  const pct = Math.min(100, Math.round((pts / zone.targetPoints) * 100));
                  const claimed = asc.claimedZones.includes(zone.index);
                  const ready = !claimed && pts >= zone.targetPoints;
                  return (
                    <div
                      key={zone.index}
                      className={`rounded-xl p-3 border flex flex-col gap-2 ${
                        claimed
                          ? 'bg-[#12201b] border-emerald-500/50'
                          : ready
                          ? 'bg-[#1f1a28] border-amber-400/70'
                          : 'bg-[#121826] border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold" style={{ color: zone.color }}>
                            {zone.name}
                          </div>
                          <div className="text-[10px] text-stone-400">{zone.floorRange}</div>
                        </div>
                        <span className="text-[11px] font-mono-tabular font-bold text-stone-200">
                          %{pct}
                        </span>
                      </div>

                      <div className="h-2 rounded-full bg-slate-950 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: claimed ? '#34d399' : zone.color,
                          }}
                        />
                      </div>

                      <div className="text-[10px] text-stone-300 flex flex-wrap gap-x-2 gap-y-0.5">
                        <span className="text-amber-300">+{zone.bonusGoldPct}% Altın</span>
                        <span className="text-sky-300">+{zone.bonusExpPct}% EXP</span>
                        <span className="text-emerald-300">+{zone.bonusDropPct}% Drop</span>
                        <span className="text-rose-300">+{zone.bonusAtkPct}% Saldırı</span>
                        <span className="text-purple-300">+{zone.bonusHpPct}% Can</span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-auto">
                        <span className="text-[10px] text-stone-400 font-mono-tabular">
                          {pts}/{zone.targetPoints} Puan
                        </span>
                        {claimed ? (
                          <span className="text-[11px] font-bold text-emerald-300 flex items-center gap-1">
                            <Flag className="w-3.5 h-3.5" /> Bayrak Dikildi
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!ready}
                            onClick={() => onClaimZone(zone.index)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                              ready
                                ? 'bg-amber-500 text-slate-950 border-amber-300 hover:bg-amber-400'
                                : 'bg-[#1a2234] border-white/10 text-stone-400'
                            }`}
                          >
                            {ready
                              ? `Bayrağı Al (+${fmt(zone.rewardGold)}A / +${zone.rewardEssence} Öz)`
                              : 'Fetih Sürüyor'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer summary */}
        <div className="px-4 py-2.5 border-t border-white/10 bg-[#0b101b] flex flex-wrap items-center justify-between gap-2 text-[10px] text-stone-300">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-tabular">
            <span className="flex items-center gap-1 text-amber-300">
              <Swords className="w-3 h-3" /> +{totals.bonusDmgPct}% Hasar · +{totals.atkPct}% Saldırı
            </span>
            <span className="flex items-center gap-1 text-sky-300">
              <Shield className="w-3 h-3" /> +{totals.hpPct}% Can · +{totals.armorPct}% Zırh
            </span>
            <span className="text-purple-300">
              +{totals.skillDmgPct}% Yetenek · +{totals.critDamage}% Kr.Hasar
            </span>
            <span className="text-emerald-300">
              +{totals.goldPct}% Altın · +{totals.expPct}% EXP · +{totals.dropPct}% Drop
            </span>
          </div>
          <span className="text-stone-500">Tüm ilerleme otomatik kaydedilir</span>
        </div>
      </div>
    </div>
  );
};

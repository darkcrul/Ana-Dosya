import React, { useEffect, useState } from 'react';
import {
  Bot,
  Castle,
  Check,
  Compass,
  Flame,
  Hammer,
  MapPin,
  PawPrint,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { HERO_CLASSES } from '../data/classes';
import { SLOT_LABELS } from '../data/itemsAndStones';
import { PET_DEFS } from '../data/petsAndQuests';
import { DuelSimulationResult, simulatePvpDuel } from '../data/v3Systems';
import { buildMyPvpFighter } from '../utils/v3Online';
import {
  ABYSS_RELICS,
  AbyssCardDef,
  AbyssRunState,
  ACT_DEFS,
  ACT_REP_THRESHOLDS,
  CARAVAN_TIERS,
  CaravanTierDef,
  computeScaledCaravanReward,
  computeTownPendingYield,
  ensureAutoRules,
  ensurePetGear,
  ensureTownState,
  FORGE_AFFIX_CHOICES,
  FORGE_COST_ESSENCE,
  FORGE_COST_FRAG,
  FORGE_COST_GOLD,
  getActRepTier,
  getMaxOfflineSeconds,
  getMeltEssenceYield,
  getPetGearCost,
  getTownUpgradeCost,
  NPC_CHAMPIONS,
  NpcChampionDef,
  PET_FUSIONS,
  PET_GEAR_MAX_LEVEL,
  PetFusionDef,
  simulateWaveSurvival,
  startAbyssRun,
  stepAbyssRoom,
  TOWN_BUILDING_ORDER,
  TOWN_BUILDINGS,
} from '../data/v4Systems';
import { formatBigNum } from '../data/v5Systems';
import {
  AutoRulesState,
  CombatStatKey,
  ComputedStats,
  EquipSlot,
  Item,
  PlayerProgress,
  TownBuildingId,
} from '../types/game';

export type V4HubTab = 'town' | 'acts' | 'forge' | 'abyss' | 'arena' | 'pets' | 'automation';

interface V4HubModalProps {
  initialTab?: V4HubTab;
  player: PlayerProgress;
  stats: ComputedStats;
  onUpgradeTownBuilding: (id: TownBuildingId, max?: boolean) => void;
  onCollectTown: () => void;
  onStartCaravan: (tierId: CaravanTierDef['id']) => void;
  onClaimCaravan: (expeditionId: string) => void;
  onTravelToFloor: (floor: number) => void;
  onMeltItemForForge: (itemId: string) => void;
  onMeltEpicsForForge: () => void;
  onCraftArtifact: (name: string, slot: EquipSlot, selectedStats: CombatStatKey[]) => void;
  onAbyssRunFinish: (shardsEarned: number, bestRoom: number) => void;
  onBuyAbyssRelic: (relicId: string, max?: boolean) => void;
  onNpcChampionDefeated: (npc: NpcChampionDef) => void;
  onWaveSurvivalComplete: (waves: number, gold: number, shards: number) => void;
  onUpgradePetGear: (slot: 'collar' | 'claw', max?: boolean) => void;
  onUnlockPetFusion: (fusion: PetFusionDef) => void;
  onUpdateAutoRules: (patch: Partial<AutoRulesState>) => void;
  onClose: () => void;
}

const SLOT_OPTIONS: EquipSlot[] = ['weapon', 'helmet', 'armor', 'boots', 'ring1', 'necklace'];

export const V4HubModal: React.FC<V4HubModalProps> = ({
  initialTab = 'town',
  player,
  stats,
  onUpgradeTownBuilding,
  onCollectTown,
  onStartCaravan,
  onClaimCaravan,
  onTravelToFloor,
  onMeltItemForForge,
  onMeltEpicsForForge,
  onCraftArtifact,
  onAbyssRunFinish,
  onBuyAbyssRelic,
  onNpcChampionDefeated,
  onWaveSurvivalComplete,
  onUpgradePetGear,
  onUnlockPetFusion,
  onUpdateAutoRules,
  onClose,
}) => {
  const [tab, setTab] = useState<V4HubTab>(initialTab);
  const [nowMs, setNowMs] = useState(Date.now());
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Artifact Forge form state
  const [forgeName, setForgeName] = useState('İmparatorun Kılıcı');
  const [forgeSlot, setForgeSlot] = useState<EquipSlot>('weapon');
  const [forgeStats, setForgeStats] = useState<CombatStatKey[]>([
    'bonusDamagePct',
    'critChance',
    'critDamage',
    'lifestealPct',
  ]);

  // Infinite Abyss local run state
  const [abyssRun, setAbyssRun] = useState<AbyssRunState | null>(null);

  // Offline Arena / Wave Survival state
  const [duelReplay, setDuelReplay] = useState<{
    npc: NpcChampionDef;
    res: DuelSimulationResult;
  } | null>(null);
  const [waveStance, setWaveStance] = useState<'offensive' | 'balanced' | 'defensive'>('balanced');
  const [waveResult, setWaveResult] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const town = ensureTownState(player.town);
  const pendingTown = computeTownPendingYield(player, nowMs);
  const maxOfflineHrs = Math.round(getMaxOfflineSeconds(player) / 3600);
  const caravanSlotsMax = 1 + Math.min(3, Math.floor((town.buildings.caravan + 1) / 2));

  const meltableItems: Item[] = player.inventory.filter(
    (it) => !it.locked && (it.rarity === 'legendary' || it.rarity === 'mythic' || it.rarity === 'epic')
  );

  const toggleForgeStat = (stat: CombatStatKey) => {
    setForgeStats((prev) => {
      if (prev.includes(stat)) return prev.filter((x) => x !== stat);
      if (prev.length >= 4) return prev;
      return [...prev, stat];
    });
  };

  const handleForgeCraft = () => {
    if (forgeStats.length !== 4) {
      setMsg({ kind: 'err', text: 'Lütfen tam olarak 4 efsun seç!' });
      return;
    }
    if ((player.forgeEssence ?? 0) < FORGE_COST_ESSENCE || player.gold < FORGE_COST_GOLD || player.materials.ancientFragment < FORGE_COST_FRAG) {
      setMsg({ kind: 'err', text: 'Dövme Özütü, Altın veya Kadim Parça yetersiz!' });
      return;
    }
    onCraftArtifact(forgeName, forgeSlot, forgeStats);
    setMsg({ kind: 'ok', text: `🔥 "${forgeName}" başarıyla dövüldü ve çantana eklendi!` });
  };

  const handleAbyssStart = () => {
    setAbyssRun(startAbyssRun(stats));
    setMsg(null);
  };

  const handleAbyssNext = () => {
    if (!abyssRun) return;
    const next = stepAbyssRoom(abyssRun, stats);
    setAbyssRun(next);
    if (!next.active) {
      onAbyssRunFinish(next.shardsEarned, next.room);
      setMsg({
        kind: 'ok',
        text: `Uçurum koşusu tamamlandı! Oda ${next.room} · +${next.shardsEarned} Uçurum Parçası.`,
      });
    }
  };

  const handleAbyssPickCard = (card: AbyssCardDef) => {
    if (!abyssRun) return;
    setAbyssRun({
      ...abyssRun,
      cards: [...abyssRun.cards, card.id],
      pendingDraft: null,
      log: [`✨ Kart seçildi: ${card.name}`, ...abyssRun.log].slice(0, 14),
    });
  };

  const handleAbyssRetreat = () => {
    if (!abyssRun || !abyssRun.active) return;
    onAbyssRunFinish(abyssRun.shardsEarned, Math.max(1, abyssRun.room - 1));
    setMsg({
      kind: 'ok',
      text: `Güvenle çekildin! +${abyssRun.shardsEarned} Uçurum Parçası kasaya eklendi.`,
    });
    setAbyssRun(null);
  };

  const handleChallengeNpc = (npc: NpcChampionDef) => {
    const me = buildMyPvpFighter('local_hero', player, stats);
    const res = simulatePvpDuel(me, npc.fighter);
    setDuelReplay({ npc, res });
    if (res.won) {
      onNpcChampionDefeated(npc);
      setMsg({ kind: 'ok', text: `🏆 ${npc.fighter.displayName} yenildi! Ödüller hesabına eklendi.` });
    } else {
      setMsg({ kind: 'err', text: `⚔️ ${npc.fighter.displayName} karşısında yenildin. Biraz daha güçlen!` });
    }
  };

  const handleRunWaveSurvival = () => {
    const r = simulateWaveSurvival(stats, waveStance);
    onWaveSurvivalComplete(r.wavesCleared, r.gold, r.shards);
    setWaveResult(r.summary);
    setMsg({ kind: 'ok', text: `🛡️ Sürü Savunması tamamlandı: ${r.wavesCleared} dalga!` });
  };

  const petGear = ensurePetGear(player.petGear);
  const collarCost = getPetGearCost(petGear.collarLevel);
  const clawCost = getPetGearCost(petGear.clawLevel);
  const autoRules = ensureAutoRules(player.autoRules);

  const tabs: Array<{ id: V4HubTab; label: string; icon: React.ReactNode }> = [
    { id: 'town', label: 'Kasaba', icon: <Castle className="w-3.5 h-3.5" /> },
    { id: 'acts', label: 'Bölgeler (1-5)', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'forge', label: 'Kadim Dövme', icon: <Hammer className="w-3.5 h-3.5" /> },
    { id: 'abyss', label: 'Uçurum', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'arena', label: 'NPC Turnuva', icon: <Trophy className="w-3.5 h-3.5" /> },
    { id: 'pets', label: 'Pet Çiftliği', icon: <PawPrint className="w-3.5 h-3.5" /> },
    { id: 'automation', label: 'Oto-Beyin', icon: <Bot className="w-3.5 h-3.5" /> },
  ];

  const formatTimer = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    return h > 0 ? `${h}sa ${m}dk` : `${m}dk ${rem}sn`;
  };

  return (
    <div className="fixed inset-0 z-[67] bg-black/85 flex items-center justify-center p-2.5 sm:p-4">
      <div className="w-full max-w-5xl max-h-[92dvh] flex flex-col bg-[#141821] border border-emerald-500/45 rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 bg-[#0f131b] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Castle className="w-5 h-5 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-stone-100 flex items-center gap-2">
                <span>Krallığın Yükselişi</span>
                <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-200">
                  V4.0 OFFLINE
                </span>
              </h3>
              <p className="text-[11px] text-stone-400 truncate">
                Kasaba İmparatorluğu, Bölgeler 1-5, Kadim Dövme, Sonsuz Uçurum, NPC Turnuva, Pet Çiftliği & Oto-Beyin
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
              onClick={() => {
                setTab(t.id);
                setMsg(null);
              }}
              className={`shrink-0 flex-1 min-w-fit min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-emerald-600 text-stone-950 font-bold'
                  : 'bg-[#191f2b] text-stone-300 hover:bg-[#232b3b]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 p-4 overflow-y-auto space-y-3 text-xs">
          {msg && (
            <div
              className={`rounded-lg border px-3 py-2 text-[11px] font-medium ${
                msg.kind === 'ok'
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
              }`}
            >
              {msg.text}
            </div>
          )}

          {/* TAB 1: TOWN & CARAVAN */}
          {tab === 'town' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#0e121a] border border-emerald-500/35 p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-display text-sm font-bold text-emerald-300">
                    Kasaba Üretim Özeti (Offline Sınır: {maxOfflineHrs} saat)
                  </div>
                  <div className="text-[11px] text-stone-300 font-mono-tabular">
                    Biriken: +{pendingTown.ore} Demir · +{pendingTown.frag} Kadim · +{pendingTown.powder} Toz · +{pendingTown.dust} Büyü Özü · +{pendingTown.cor} Cor · +{pendingTown.reserveExp.toLocaleString('tr-TR')} Yedek EXP
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onCollectTown();
                    setMsg({ kind: 'ok', text: 'Kasaba üretimleri ve yedek grup EXP toplandı!' });
                  }}
                  className="min-h-[36px] px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-xs cursor-pointer shrink-0"
                >
                  Üretimleri Topla
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {TOWN_BUILDING_ORDER.map((bId) => {
                  const def = TOWN_BUILDINGS[bId];
                  const lv = town.buildings[bId] ?? 0;
                  const maxed = lv >= def.maxLevel;
                  const cost = getTownUpgradeCost(bId, lv);
                  const canAfford = player.gold >= cost.gold && player.materials.ironOre >= cost.ore;
                  return (
                    <div key={bId} className="rounded-xl bg-[#0d1017] border border-white/10 p-3 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs" style={{ color: def.color }}>{def.name}</span>
                          <span className="font-mono-tabular text-[10px] text-stone-300">Sv.{lv}/{def.maxLevel}</span>
                        </div>
                        <p className="text-[10px] text-stone-400 mt-0.5">{def.shortDesc}</p>
                        <div className="text-[10px] text-emerald-300 mt-1.5 font-medium">{def.effectText(lv)}</div>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={maxed || !canAfford}
                          onClick={() => {
                            onUpgradeTownBuilding(bId, false);
                            setMsg({ kind: 'ok', text: `${def.name} → Sv.${lv + 1} yükseltildi!` });
                          }}
                          className="flex-1 min-h-[32px] px-2 rounded-lg bg-amber-600/25 hover:bg-amber-600/40 disabled:bg-[#1d2330] disabled:text-stone-500 border border-amber-500/40 text-amber-200 font-bold text-[10px] cursor-pointer"
                        >
                          {maxed
                            ? 'Maksimum'
                            : `+1 (${cost.gold.toLocaleString('tr-TR')}A · ${cost.ore}D)`}
                        </button>
                        {!maxed && (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => {
                              onUpgradeTownBuilding(bId, true);
                              setMsg({ kind: 'ok', text: `${def.name} kaynak yettiğince yükseltildi!` });
                            }}
                            className="min-h-[32px] px-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-[#1d2330] disabled:text-stone-500 text-stone-950 font-bold text-[10px] cursor-pointer shrink-0"
                          >
                            MAKS
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Caravan Expeditions */}
              <div className="rounded-xl bg-[#0d1017] border border-amber-500/30 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-amber-300">
                    Kervansaray Keşif Seferleri ({town.expeditions.length}/{caravanSlotsMax})
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {CARAVAN_TIERS.map((tier) => {
                    const scaled = computeScaledCaravanReward(tier, player);
                    return (
                      <div key={tier.id} className="rounded-lg bg-[#141924] border border-white/10 p-2.5 space-y-1.5 flex flex-col justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <div className="font-semibold text-stone-100">{tier.name}</div>
                            {scaled.tierMult > 1.2 && (
                              <span className="text-[9px] font-mono-tabular font-bold px-1.5 py-px rounded bg-emerald-950/70 border border-emerald-500/40 text-emerald-300">
                                ×{scaled.tierMult}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-amber-200 leading-relaxed">
                            {formatBigNum(scaled.gold)} Altın · {formatBigNum(scaled.powder)} Toz · {scaled.cor} Cor
                            {scaled.extract > 0 ? ` · ${scaled.extract} Özüt` : ''}
                            {scaled.monsterStone > 0 ? ` · ${scaled.monsterStone} MS` : ''}
                            {scaled.chests > 0 ? ` · ${scaled.chests} Sandık` : ''}
                            {scaled.ancientFragment > 0 ? ` · ${scaled.ancientFragment} Kadim` : ''}
                            {scaled.astralEssence > 0 ? ` · ${formatBigNum(scaled.astralEssence)} Kader Özü` : ''}
                            {scaled.soulEssence > 0 ? ` · ${formatBigNum(scaled.soulEssence)} Ruh Özü` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={town.expeditions.length >= caravanSlotsMax || player.gold < scaled.costGold}
                          onClick={() => {
                            onStartCaravan(tier.id);
                            setMsg({ kind: 'ok', text: `${tier.name} kervanı yola çıktı!` });
                          }}
                          className="min-h-[34px] w-full rounded bg-amber-600 hover:bg-amber-500 disabled:bg-[#1d2330] disabled:text-stone-500 text-stone-950 font-bold text-[10px] cursor-pointer"
                        >
                          Gönder ({formatBigNum(scaled.costGold)} Altın)
                        </button>
                      </div>
                    );
                  })}
                </div>

                {town.expeditions.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {town.expeditions.map((ex) => {
                      const leftSec = Math.ceil((ex.endsAt - nowMs) / 1000);
                      const ready = leftSec <= 0;
                      return (
                        <div key={ex.id} className="rounded-lg bg-[#141924] border border-white/10 px-3 py-2 flex items-center justify-between gap-2">
                          <div>
                            <div className="font-semibold text-stone-100">{ex.label}</div>
                            <div className="text-[10px] text-stone-400 font-mono-tabular">
                              {ready ? 'Sefer tamamlandı!' : `Kalan süre: ${formatTimer(leftSec)}`}
                            </div>
                          </div>
                          {ready && (
                            <button
                              type="button"
                              onClick={() => {
                                onClaimCaravan(ex.id);
                                setMsg({ kind: 'ok', text: 'Kervan ganimeti toplandı!' });
                              }}
                              className="min-h-[30px] px-3 rounded bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-[10px] cursor-pointer"
                            >
                              Ödülü Al
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: ACTS 1-5 WORLD MAP & REPUTATION */}
          {tab === 'acts' && (
            <div className="space-y-2.5">
              <div className="rounded-xl bg-[#0e121a] border border-sky-500/35 p-3">
                <div className="font-display text-sm font-bold text-sky-300">
                  Bölge Haritası & İtibar Sistemi (Act 1–5)
                </div>
                <p className="text-[11px] text-stone-400">
                  Her kat aralığında düşman kestikçe o bölgenin itibarı artar ve kalıcı istatistik kademeleri açılır.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ACT_DEFS.map((act) => {
                  const rep = player.actReputation?.[act.id] ?? 0;
                  const tier = getActRepTier(rep);
                  const nextGoal = ACT_REP_THRESHOLDS[tier] ?? ACT_REP_THRESHOLDS[ACT_REP_THRESHOLDS.length - 1];
                  const unlocked = player.highestFloor >= act.minFloor;
                  const pct = Math.min(100, (rep / nextGoal) * 100);
                  return (
                    <div
                      key={act.id}
                      className={`rounded-xl bg-[#0d1017] border p-3.5 space-y-2 ${
                        unlocked ? 'border-white/15' : 'border-white/5 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm flex items-center gap-1.5" style={{ color: act.color }}>
                            <MapPin className="w-4 h-4 shrink-0" />
                            <span>{act.title}</span>
                          </div>
                          <div className="text-[10px] text-stone-400">
                            {act.subtitle} · Hükümdar: <strong className="text-stone-200">{act.bossName}</strong>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-[#181e2c] border border-white/10 text-[10px] font-mono-tabular text-amber-300 shrink-0">
                          Kademe {tier}/5
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-300 italic">“{act.lore}”</p>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-mono-tabular">
                          <span className="text-emerald-300">{act.repBonusLabel}</span>
                          <span className="text-stone-400">{rep} / {nextGoal} İtibar</span>
                        </div>
                        <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 transition-[width]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          onTravelToFloor(act.minFloor);
                          onClose();
                        }}
                        className="min-h-[32px] w-full rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-[#1d2330] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                      >
                        {unlocked ? `Bölgeye Git (Kat ${act.minFloor})` : `Kat ${act.minFloor}’e Ulaşınca Açılır`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: ARTIFACT FORGE */}
          {tab === 'forge' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#0e121a] border border-orange-500/40 p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-display text-sm font-bold text-orange-300">
                    Kadim Dövme (Kendi İmparatorluk Eşyanı Yarat)
                  </div>
                  <p className="text-[11px] text-stone-400">
                    Çantandaki fazla Epik/Efsanevi/Mitik eşyaları erit, <strong className="text-stone-200">4 efsun + 4 soket + özel isim</strong> ile Mitik eşya döv!
                  </p>
                </div>
                <div className="px-3 py-1.5 rounded-lg bg-[#141924] border border-orange-400/35 font-mono-tabular text-xs">
                  Dövme Özütü: <strong className="text-orange-300">{player.forgeEssence ?? 0}</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {/* Craft Form */}
                <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-2.5">
                  <div className="font-bold text-amber-300">Yeni Mitik Eşya Tasarla</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={forgeName}
                      onChange={(e) => setForgeName(e.target.value.slice(0, 28))}
                      placeholder="Eşya Adı"
                      className="min-h-[36px] px-3 rounded-lg bg-[#090c11] border border-white/10 text-stone-100"
                    />
                    <select
                      value={forgeSlot}
                      onChange={(e) => setForgeSlot(e.target.value as EquipSlot)}
                      className="min-h-[36px] px-3 rounded-lg bg-[#090c11] border border-white/10 text-stone-100"
                    >
                      {SLOT_OPTIONS.map((s) => (
                        <option key={s} value={s}>{SLOT_LABELS[s]}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="text-[10px] text-stone-400 mb-1.5">
                      Efsunları Seç ({forgeStats.length}/4):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {FORGE_AFFIX_CHOICES.map((c) => {
                        const active = forgeStats.includes(c.stat);
                        return (
                          <button
                            key={c.stat}
                            type="button"
                            onClick={() => toggleForgeStat(c.stat)}
                            className={`px-2 py-1 rounded text-[10px] font-semibold border cursor-pointer ${
                              active
                                ? 'bg-orange-500/25 border-orange-400 text-orange-200'
                                : 'bg-[#141924] border-white/10 text-stone-300'
                            }`}
                          >
                            {c.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="text-[10px] text-stone-400 font-mono-tabular">
                    Maliyet: {FORGE_COST_ESSENCE} Dövme Özütü · {FORGE_COST_GOLD.toLocaleString('tr-TR')} Altın · {FORGE_COST_FRAG} Kadim Parça
                  </div>
                  <button
                    type="button"
                    onClick={handleForgeCraft}
                    className="min-h-[38px] w-full rounded-lg bg-orange-600 hover:bg-orange-500 text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    Mitik Eşyayı Döv (4 Soket + %100 Kalite)
                  </button>
                </div>

                {/* Melt List */}
                <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-stone-200">
                      Eşya Erit → Dövme Özütü Çıkar ({meltableItems.length})
                    </div>
                    {(() => {
                      const epicCount = meltableItems.filter((it) => it.rarity === 'epic').length;
                      return epicCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            onMeltEpicsForForge();
                            setMsg({
                              kind: 'ok',
                              text: `${epicCount} kilitsiz Epik eşya güvenle eritildi (Efsanevi/Mitik korundu)!`,
                            });
                          }}
                          className="min-h-[28px] px-2.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] cursor-pointer"
                        >
                          Epikleri Erit ({epicCount})
                        </button>
                      ) : null;
                    })()}
                  </div>
                  <div className="sm:max-h-[240px] sm:overflow-y-auto space-y-1.5 sm:pr-1">
                    {meltableItems.length === 0 ? (
                      <div className="text-stone-500 text-[11px] py-3">
                        Çantanda kilitsiz Epik / Efsanevi / Mitik eşya bulunmuyor.
                      </div>
                    ) : (
                      meltableItems.slice(0, 20).map((it) => (
                        <div key={it.id} className="rounded-lg bg-[#141924] border border-white/5 px-3 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-semibold text-stone-100 truncate">
                              {it.name} {it.upgradeLevel > 0 ? `+${it.upgradeLevel}` : ''}
                            </div>
                            <div className="text-[10px] text-stone-400">
                              {it.rarity.toUpperCase()} · Sv.{it.itemLevel} · {SLOT_LABELS[it.slot]}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onMeltItemForForge(it.id);
                              setMsg({
                                kind: 'ok',
                                text: `${it.name} eritildi (+${getMeltEssenceYield(it)} Dövme Özütü).`,
                              });
                            }}
                            className="min-h-[30px] px-2.5 rounded bg-rose-600/80 hover:bg-rose-500 text-white font-bold text-[10px] shrink-0 cursor-pointer"
                          >
                            Erit (+{getMeltEssenceYield(it)})
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: INFINITE ABYSS (ROGUELITE) */}
          {tab === 'abyss' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-gradient-to-r from-violet-950/60 via-[#111520] to-rose-950/50 border border-violet-500/45 p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-display text-sm font-bold text-violet-200 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-rose-400" />
                    Sonsuz Uçurum (Offline Roguelite)
                  </div>
                  <div className="text-[11px] text-stone-300 font-mono-tabular">
                    Rekor Oda: {player.abyssBestRoom ?? 0} · Uçurum Parçası: <strong className="text-amber-300">{player.abyssShards ?? 0}</strong>
                  </div>
                </div>
                {!abyssRun || !abyssRun.active ? (
                  <button
                    type="button"
                    onClick={handleAbyssStart}
                    className="min-h-[36px] px-4 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs cursor-pointer"
                  >
                    Yeni Koşu Başlat
                  </button>
                ) : (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={!!abyssRun.pendingDraft}
                      onClick={handleAbyssNext}
                      className="min-h-[36px] px-4 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:bg-[#1d2330] text-white font-bold text-xs cursor-pointer"
                    >
                      Oda {abyssRun.room}’e Gir
                    </button>
                    <button
                      type="button"
                      onClick={handleAbyssRetreat}
                      className="min-h-[36px] px-3 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] text-stone-200 text-xs cursor-pointer"
                    >
                      Çekil (+{abyssRun.shardsEarned})
                    </button>
                  </div>
                )}
              </div>

              {abyssRun && (
                <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-2.5">
                  <div className="flex flex-wrap justify-between gap-2 text-[11px] font-mono-tabular">
                    <span>Oda: <strong className="text-violet-300">{abyssRun.room}</strong></span>
                    <span>Can: <strong className="text-emerald-300">{abyssRun.hp.toLocaleString('tr-TR')} / {abyssRun.maxHp.toLocaleString('tr-TR')}</strong></span>
                    <span>Kazanılan Parça: <strong className="text-amber-300">{abyssRun.shardsEarned}</strong></span>
                    <span>Aktif Kart: <strong>{abyssRun.cards.length}</strong></span>
                  </div>

                  {abyssRun.pendingDraft && (
                    <div className="space-y-1.5">
                      <div className="font-bold text-amber-300 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" /> Bir Uçurum Kartı Seç!
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {abyssRun.pendingDraft.map((card) => (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() => handleAbyssPickCard(card)}
                            className="rounded-xl bg-[#141924] hover:bg-[#1e2636] border border-white/15 p-3 text-left space-y-1 cursor-pointer"
                          >
                            <div className="font-bold text-xs" style={{ color: card.color }}>{card.name}</div>
                            <div className="text-[10px] text-stone-300">{card.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="sm:max-h-[120px] sm:overflow-y-auto space-y-1 text-[10px] font-mono-tabular text-stone-300">
                    {abyssRun.log.map((l, i) => (
                      <div key={i}>{l}</div>
                    ))}
                  </div>
                </div>
              )}

              {/* Permanent Abyss Relics */}
              <div className="space-y-1.5">
                <div className="font-bold text-stone-200">Kalıcı Uçurum Yadigârları</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {ABYSS_RELICS.map((rel) => {
                    const lv = player.abyssRelics?.[rel.id] ?? 0;
                    const cost = Math.round(rel.baseCost * Math.pow(1.42, lv));
                    const maxed = lv >= rel.maxLv;
                    return (
                      <div key={rel.id} className="rounded-xl bg-[#0d1017] border border-white/10 p-3 flex flex-col justify-between gap-2">
                        <div>
                          <div className="flex justify-between">
                            <span className="font-bold text-violet-300">{rel.name}</span>
                            <span className="font-mono-tabular text-[10px] text-stone-400">Sv.{lv}/{rel.maxLv}</span>
                          </div>
                          <div className="text-[10px] text-emerald-300">{rel.label}</div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={maxed || (player.abyssShards ?? 0) < cost}
                            onClick={() => onBuyAbyssRelic(rel.id, false)}
                            className="flex-1 min-h-[30px] rounded-lg bg-violet-600/30 hover:bg-violet-600/45 disabled:bg-[#1d2330] disabled:text-stone-500 border border-violet-500/40 text-violet-100 font-bold text-[10px] cursor-pointer"
                          >
                            {maxed ? 'MAKS' : `+1 (${cost} P)`}
                          </button>
                          {!maxed && (
                            <button
                              type="button"
                              disabled={(player.abyssShards ?? 0) < cost}
                              onClick={() => onBuyAbyssRelic(rel.id, true)}
                              className="min-h-[30px] px-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:bg-[#1d2330] disabled:text-stone-500 text-white font-bold text-[10px] cursor-pointer shrink-0"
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
            </div>
          )}

          {/* TAB 5: OFFLINE NPC TOURNAMENT & WAVE SURVIVAL */}
          {tab === 'arena' && (
            <div className="space-y-3">
              {/* Wave Survival */}
              <div className="rounded-xl bg-[#0e121a] border border-amber-500/35 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-bold text-amber-300 flex items-center gap-1.5">
                      <Shield className="w-4 h-4" /> Sürü Hayatta Kalma (Offline)
                    </div>
                    <div className="text-[11px] text-stone-400">
                      Rekor Dalga: <strong className="text-emerald-300">{player.waveSurvivalBest ?? 0}</strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['offensive', 'balanced', 'defensive'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setWaveStance(st)}
                        className={`px-2.5 py-1.5 rounded text-[10px] font-bold cursor-pointer ${
                          waveStance === st ? 'bg-amber-500 text-stone-950' : 'bg-[#191f2b] text-stone-300'
                        }`}
                      >
                        {st === 'offensive' ? 'Saldırı' : st === 'balanced' ? 'Dengeli' : 'Savunma'}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleRunWaveSurvival}
                      className="min-h-[34px] px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] cursor-pointer"
                    >
                      Sürüye Gir
                    </button>
                  </div>
                </div>
                {waveResult && <div className="text-[11px] text-emerald-300 font-medium">{waveResult}</div>}
              </div>

              {duelReplay && (
                <div className="rounded-xl bg-[#0b0e15] border border-rose-500/45 p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-stone-100">
                      Düello: Sen vs {duelReplay.npc.fighter.displayName} —{' '}
                      <span className={duelReplay.res.won ? 'text-emerald-400' : 'text-rose-400'}>
                        {duelReplay.res.won ? 'ZAFER!' : 'YENİLGİ'}
                      </span>
                    </span>
                    <button type="button" onClick={() => setDuelReplay(null)} className="text-[10px] text-stone-400 cursor-pointer">
                      Kapat
                    </button>
                  </div>
                  <div className="sm:max-h-[110px] sm:overflow-y-auto text-[10px] font-mono-tabular space-y-0.5">
                    {duelReplay.res.rounds.slice(0, 12).map((r, i) => (
                      <div key={i} className={r.actor === 'me' ? 'text-emerald-300' : 'text-rose-300'}>
                        T{r.round} {r.actor === 'me' ? 'Sen' : duelReplay.npc.fighter.displayName}: -{r.dmg.toLocaleString('tr-TR')} [Sen {r.meHp} | Rakip {r.oppHp}]
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 12 AI Champions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {NPC_CHAMPIONS.map((npc) => {
                  const beaten = player.offlineArenaDefeated?.includes(npc.id) ?? false;
                  return (
                    <div
                      key={npc.id}
                      className={`rounded-xl bg-[#0d1017] border p-3 flex flex-col justify-between gap-2 ${
                        beaten ? 'border-emerald-500/40' : 'border-white/10'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-stone-100 truncate">{npc.fighter.displayName}</span>
                          {beaten && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        </div>
                        <div className="text-[10px] text-amber-300">{npc.tier} · Sv.{npc.fighter.level} · {HERO_CLASSES[npc.fighter.heroClass as keyof typeof HERO_CLASSES]?.name ?? npc.fighter.heroClass}</div>
                        <div className="text-[10px] text-stone-400">
                          Ödül: {npc.rewardGold.toLocaleString('tr-TR')} Altın · +{npc.rewardShards} Parça{npc.rewardChests > 0 ? ` · +${npc.rewardChests} Sandık` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleChallengeNpc(npc)}
                        className="min-h-[30px] rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white font-bold text-[10px] inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Swords className="w-3 h-3" /> {beaten ? 'Tekrar Düello' : 'Meydan Oku'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 6: PET FARM (GEAR & FUSIONS) */}
          {tab === 'pets' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-[#0d1017] border border-sky-500/35 p-3 space-y-2">
                  <div className="flex justify-between">
                    <span className="font-bold text-sky-300">Tılsımlı Tasma</span>
                    <span className="font-mono-tabular text-[10px] text-stone-400">Sv.{petGear.collarLevel}/{PET_GEAR_MAX_LEVEL}</span>
                  </div>
                  <div className="text-[11px] text-emerald-300">
                    +{petGear.collarLevel * 2}% Maks. Can · +{petGear.collarLevel * 12} Zırh
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={petGear.collarLevel >= PET_GEAR_MAX_LEVEL || player.gold < collarCost.gold || player.materials.arcaneDust < collarCost.dust}
                      onClick={() => onUpgradePetGear('collar', false)}
                      className="flex-1 min-h-[32px] rounded-lg bg-sky-600/25 hover:bg-sky-600/40 disabled:bg-[#1d2330] disabled:text-stone-500 border border-sky-500/40 text-sky-200 font-bold text-[10px] cursor-pointer"
                    >
                      +1 ({collarCost.gold.toLocaleString('tr-TR')}A · {collarCost.dust} Öz)
                    </button>
                    <button
                      type="button"
                      disabled={petGear.collarLevel >= PET_GEAR_MAX_LEVEL || player.gold < collarCost.gold || player.materials.arcaneDust < collarCost.dust}
                      onClick={() => onUpgradePetGear('collar', true)}
                      className="min-h-[32px] px-3 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-[#1d2330] disabled:text-stone-500 text-stone-950 font-bold text-[10px] cursor-pointer shrink-0"
                    >
                      MAKS
                    </button>
                  </div>
                </div>

                <div className="rounded-xl bg-[#0d1017] border border-rose-500/35 p-3 space-y-2">
                  <div className="flex justify-between">
                    <span className="font-bold text-rose-300">Pençe & Rün Dişi</span>
                    <span className="font-mono-tabular text-[10px] text-stone-400">Sv.{petGear.clawLevel}/{PET_GEAR_MAX_LEVEL}</span>
                  </div>
                  <div className="text-[11px] text-emerald-300">
                    +{petGear.clawLevel * 2}% Hasar · +{petGear.clawLevel * 3}% Kritik Hasar
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={petGear.clawLevel >= PET_GEAR_MAX_LEVEL || player.gold < clawCost.gold || player.materials.arcaneDust < clawCost.dust}
                      onClick={() => onUpgradePetGear('claw', false)}
                      className="flex-1 min-h-[32px] rounded-lg bg-rose-600/25 hover:bg-rose-600/40 disabled:bg-[#1d2330] disabled:text-stone-500 border border-rose-500/40 text-rose-200 font-bold text-[10px] cursor-pointer"
                    >
                      +1 ({clawCost.gold.toLocaleString('tr-TR')}A · {clawCost.dust} Öz)
                    </button>
                    <button
                      type="button"
                      disabled={petGear.clawLevel >= PET_GEAR_MAX_LEVEL || player.gold < clawCost.gold || player.materials.arcaneDust < clawCost.dust}
                      onClick={() => onUpgradePetGear('claw', true)}
                      className="min-h-[32px] px-3 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:bg-[#1d2330] disabled:text-stone-500 text-white font-bold text-[10px] cursor-pointer shrink-0"
                    >
                      MAKS
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-stone-200">Hibrit Pet Füzyonu</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {PET_FUSIONS.map((f) => {
                    const unlocked = player.petFusions?.includes(f.id) ?? false;
                    const lvA = player.pets?.[f.reqA as keyof typeof player.pets] ?? 0;
                    const lvB = player.pets?.[f.reqB as keyof typeof player.pets] ?? 0;
                    const nameA = PET_DEFS[f.reqA as keyof typeof PET_DEFS]?.name ?? f.reqA;
                    const nameB = PET_DEFS[f.reqB as keyof typeof PET_DEFS]?.name ?? f.reqB;
                    const ready = lvA >= f.reqLv && lvB >= f.reqLv && player.gold >= f.costGold;
                    return (
                      <div key={f.id} className="rounded-xl bg-[#0d1017] border border-white/10 p-3 flex flex-col justify-between gap-2">
                        <div>
                          <div className="font-bold text-xs" style={{ color: f.color }}>{f.name}</div>
                          <div className="text-[10px] text-stone-400 mt-0.5">
                            Şart: {nameA} Sv.{lvA}/{f.reqLv} + {nameB} Sv.{lvB}/{f.reqLv}
                          </div>
                          <div className="text-[10px] text-emerald-300 mt-1">{f.bonusText}</div>
                        </div>
                        {unlocked ? (
                          <span className="text-emerald-400 font-bold text-[10px] inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Aktif Kalıcı Bonus
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!ready}
                            onClick={() => {
                              onUnlockPetFusion(f);
                              setMsg({ kind: 'ok', text: `✨ ${f.name} birleştirildi ve kalıcı bonusu açıldı!` });
                            }}
                            className="min-h-[30px] rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-[#1d2330] disabled:text-stone-500 text-stone-950 font-bold text-[10px] cursor-pointer"
                          >
                            Birleştir ({f.costGold.toLocaleString('tr-TR')} Altın)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: OFFLINE BRAIN (AUTOMATION RULES) */}
          {tab === 'automation' && (
            <div className="space-y-2.5">
              <div className="rounded-xl bg-[#0e121a] border border-teal-500/35 p-3">
                <div className="font-display text-sm font-bold text-teal-300">
                  Offline Beyin (Otomasyon Kuralları)
                </div>
                <p className="text-[11px] text-stone-400">
                  Sen ekrana bakmazken bile kahramanının nasıl karar vereceğini buradan ayarla.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-2">
                  <div className="font-bold text-stone-100">Boss Acil İksir Eşiği</div>
                  <p className="text-[10px] text-stone-400">
                    Boss savaşında canın bu yüzdenin altına düşerse otomatik iksir basılır.
                  </p>
                  <select
                    value={autoRules.autoPotionOnBossHpPct}
                    onChange={(e) => onUpdateAutoRules({ autoPotionOnBossHpPct: Number(e.target.value) })}
                    className="w-full min-h-[34px] px-2.5 rounded-lg bg-[#090c11] border border-white/10 text-stone-100"
                  >
                    <option value={0}>Kapalı</option>
                    <option value={35}>%35 Can</option>
                    <option value={50}>%50 Can</option>
                    <option value={65}>%65 Can</option>
                    <option value={80}>%80 Can</option>
                  </select>
                </div>

                <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-2">
                  <div className="font-bold text-stone-100">Otomatik Çanta Temizliği</div>
                  <p className="text-[10px] text-stone-400">
                    Çanta doluluk oranı bu eşiği geçince Ganimet Filtresi 2.0 otomatik çalışır.
                  </p>
                  <select
                    value={autoRules.autoFilterBagPct}
                    onChange={(e) => onUpdateAutoRules({ autoFilterBagPct: Number(e.target.value) })}
                    className="w-full min-h-[34px] px-2.5 rounded-lg bg-[#090c11] border border-white/10 text-stone-100"
                  >
                    <option value={0}>Kapalı</option>
                    <option value={75}>%75 Dolunca</option>
                    <option value={85}>%85 Dolunca</option>
                    <option value={92}>%92 Dolunca</option>
                  </select>
                </div>

                <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-2">
                  <div className="font-bold text-stone-100">Akıllı Geri Çekilme</div>
                  <p className="text-[10px] text-stone-400">
                    Ölürsen otomatik 2 kat geri çekilip güvenli farm yapar, 5 dk sonra katına döner.
                  </p>
                  <button
                    type="button"
                    onClick={() => onUpdateAutoRules({ autoRetreatOnDeath: !autoRules.autoRetreatOnDeath })}
                    className={`min-h-[34px] w-full rounded-lg font-bold text-xs cursor-pointer ${
                      autoRules.autoRetreatOnDeath
                        ? 'bg-emerald-600 text-stone-950'
                        : 'bg-[#1d2330] text-stone-300'
                    }`}
                  >
                    {autoRules.autoRetreatOnDeath ? 'AKTİF' : 'KAPALI'}
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-[#0e121a] border border-fuchsia-500/35 p-3 mt-2">
                <div className="font-display text-xs font-bold text-fuchsia-300">
                  Oto-Beyin 3.0 & Performans
                </div>
                <p className="text-[10px] text-stone-400">
                  Yüksek kademelerde (K50–K1000+) oyunu sıfır takılma ve tam otomasyonla çalıştır.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {[
                  {
                    key: 'autoParagonBalanced' as const,
                    title: 'Oto Paragon Dağıt',
                    desc: 'Boş Paragon puanlarını dengeli dağıtır (O(1)).',
                  },
                  {
                    key: 'autoCorProcess' as const,
                    title: 'Oto Cor Draconis',
                    desc: 'Biriken Cor Draconis taşlarını açıp birleştirir.',
                  },
                  {
                    key: 'autoUpgradeTalisman' as const,
                    title: 'Oto Tılsım Yükselt',
                    desc: 'Uygun tılsımları otomatik +1 güçlendirir.',
                  },
                  {
                    key: 'autoDeliverBiologist' as const,
                    title: 'Oto Biyolog Teslim',
                    desc: 'Biyolog görev malzemelerini otomatik teslim eder.',
                  },
                  {
                    key: 'ultraPerfMode' as const,
                    title: 'Ultra Performans',
                    desc: 'Ekstra efekt ve parçacıkları kapatıp 60 FPS kilitler.',
                  },
                ].map((opt) => {
                  const active = Boolean(autoRules[opt.key]);
                  return (
                    <div
                      key={opt.key}
                      className="rounded-xl bg-[#0d1017] border border-white/10 p-2.5 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-[11px] text-stone-100">{opt.title}</div>
                        <p className="text-[10px] text-stone-400 mt-0.5">{opt.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUpdateAutoRules({ [opt.key]: !active })}
                        className={`min-h-[30px] w-full rounded-lg font-bold text-[10px] cursor-pointer ${
                          active ? 'bg-fuchsia-600 text-white' : 'bg-[#1d2330] text-stone-300'
                        }`}
                      >
                        {active ? 'AÇIK' : 'KAPALI'}
                      </button>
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

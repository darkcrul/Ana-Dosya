import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Award,
  Check,
  Crown,
  Flame,
  LogIn,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { auth } from '../firebase';
import { HERO_CLASSES } from '../data/classes';
import { SLOT_LABELS, STONE_KINDS_META } from '../data/itemsAndStones';
import { getCurrentIsoWeekKey } from '../data/v2Systems';
import {
  COSMETIC_DEFS,
  CURRENT_SEASON_NAME,
  DuelSimulationResult,
  ensureSeasonPassState,
  getActiveRunewords,
  getPvpRankMeta,
  getSeasonTierDef,
  getWeaponGlowColor,
  PvpFighterStats,
  RUNEWORD_DEFS,
  SEASON_TIERS,
  SEASON_XP_PER_TIER,
  simulatePvpDuel,
} from '../data/v3Systems';
import { formatBigNum } from '../data/v5Systems';
import { ComputedStats, PlayerProgress } from '../types/game';
import { signInGoogle } from '../utils/cloudSync';
import {
  buildMyPvpFighter,
  createOnlineGuild,
  fetchOnlineGuild,
  getGuildLevelFromXp,
  getGuildRaidMaxHp,
  GUILD_RAID_MAX_HP,
  GuildDoc,
  joinOnlineGuild,
  leaveOnlineGuild,
  listOnlineGuilds,
  listPvpFighters,
  publishMyPvpFighter,
  strikeGuildRaidBoss,
} from '../utils/v3Online';

export type V3HubTab = 'runewords' | 'cosmetics' | 'season' | 'guild' | 'pvp';

interface V3HubModalProps {
  initialTab?: V3HubTab;
  player: PlayerProgress;
  stats: ComputedStats;
  onEquipCosmetic: (slot: 'wing' | 'aura', id: string | null) => void;
  onClaimSeasonTier: (tier: number) => void;
  onClaimAllSeasonTiers: () => void;
  onUpdatePvpResult: (won: boolean, ratingDelta: number, goldReward: number) => void;
  onSetGuild: (guildId: string | null, guildName: string | null) => void;
  onGuildRaidHitReward: (dmg: number, bossDefeated: boolean, weekKey: string) => void;
  onClaimGuildWeeklyReward: (weekKey: string) => void;
  onClose: () => void;
}

export const V3HubModal: React.FC<V3HubModalProps> = ({
  initialTab = 'runewords',
  player,
  stats,
  onEquipCosmetic,
  onClaimSeasonTier,
  onClaimAllSeasonTiers,
  onUpdatePvpResult,
  onSetGuild,
  onGuildRaidHitReward,
  onClaimGuildWeeklyReward,
  onClose,
}) => {
  const [tab, setTab] = useState<V3HubTab>(initialTab);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Guild state
  const [guilds, setGuilds] = useState<GuildDoc[]>([]);
  const [myGuild, setMyGuild] = useState<GuildDoc | null>(null);
  const [newGuildName, setNewGuildName] = useState('');
  const [newGuildTag, setNewGuildTag] = useState('');

  // PvP state
  const [fighters, setFighters] = useState<PvpFighterStats[]>([]);
  const [duelReplay, setDuelReplay] = useState<{
    opp: PvpFighterStats;
    result: DuelSimulationResult;
  } | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const refreshGuilds = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const list = await listOnlineGuilds();
      setGuilds(list);
      if (player.guildId) {
        const g = await fetchOnlineGuild(player.guildId);
        setMyGuild(g);
      } else {
        const found = list.find((g) => g.memberIds.includes(auth.currentUser!.uid)) ?? null;
        setMyGuild(found);
        if (found) onSetGuild(found.guildId, found.name);
      }
    } catch {
      setMsg({ kind: 'err', text: 'Lonca verileri alınamadı. İndeks oluşuyor olabilir.' });
    }
  }, [player.guildId, onSetGuild]);

  const refreshPvp = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const list = await listPvpFighters();
      setFighters(list);
    } catch {
      setMsg({ kind: 'err', text: 'PvP sıralaması yüklenemedi. İndeks oluşuyor olabilir.' });
    }
  }, []);

  useEffect(() => {
    if (!user || !authReady) return;
    if (tab === 'guild') refreshGuilds();
    if (tab === 'pvp') refreshPvp();
  }, [tab, user, authReady, refreshGuilds, refreshPvp]);

  const handleLogin = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await signInGoogle();
      setMsg({ kind: 'ok', text: 'Google hesabınla bağlandın!' });
    } catch {
      setMsg({ kind: 'err', text: 'Giriş iptal edildi veya başarısız oldu.' });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateGuild = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const scaledHp = getGuildRaidMaxHp(player.dungeonTier ?? 0, player.prestige ?? 0);
      const g = await createOnlineGuild(newGuildName, newGuildTag, scaledHp);
      setMyGuild(g);
      onSetGuild(g.guildId, g.name);
      setNewGuildName('');
      setNewGuildTag('');
      await refreshGuilds();
      setMsg({ kind: 'ok', text: `[${g.tag}] ${g.name} loncası kuruldu!` });
    } catch (e) {
      setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'Lonca kurulamadı.' });
    } finally {
      setBusy(false);
    }
  };

  const handleJoinGuild = async (g: GuildDoc) => {
    setBusy(true);
    setMsg(null);
    try {
      await joinOnlineGuild(g.guildId);
      onSetGuild(g.guildId, g.name);
      await refreshGuilds();
      setMsg({ kind: 'ok', text: `[${g.tag}] ${g.name} loncasına katıldın!` });
    } catch {
      setMsg({ kind: 'err', text: 'Loncaya katılınamadı.' });
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveGuild = async () => {
    if (!myGuild) return;
    setBusy(true);
    setMsg(null);
    try {
      await leaveOnlineGuild(myGuild.guildId);
      setMyGuild(null);
      onSetGuild(null, null);
      await refreshGuilds();
      setMsg({ kind: 'ok', text: 'Loncadan ayrıldın.' });
    } catch {
      setMsg({ kind: 'err', text: 'Loncadan ayrılırken hata oluştu.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRaidStrike = async () => {
    if (!myGuild) return;
    const last = player.guildRaidLastHitAt ?? 0;
    const waitMs = 30_000 - (Date.now() - last);
    if (waitMs > 0) {
      setMsg({ kind: 'err', text: `Bir sonraki lonca darbesi için ${Math.ceil(waitMs / 1000)}sn bekle.` });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const dmg = Math.round(
        (stats.attackPower * 12 + stats.skillPower * 8) * (1 + stats.critChance / 180)
      );
      const scaledHp = getGuildRaidMaxHp(player.dungeonTier ?? 0, player.prestige ?? 0);
      const res = await strikeGuildRaidBoss(myGuild.guildId, dmg, scaledHp);
      onGuildRaidHitReward(dmg, res.defeated, res.weekKey);
      await refreshGuilds();
      setMsg({
        kind: 'ok',
        text: `🔥 Lonca Ejderhasına ${formatBigNum(dmg)} hasar vurdun!${res.defeated ? ' BOSS YENİLDİ!' : ''}`,
      });
    } catch {
      setMsg({ kind: 'err', text: 'Lonca darbesi gönderilemedi.' });
    } finally {
      setBusy(false);
    }
  };

  const handlePublishFighter = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await publishMyPvpFighter(player, stats);
      await refreshPvp();
      setMsg({ kind: 'ok', text: 'Savaşçın PvP Arenasına kaydedildi!' });
    } catch (e) {
      setMsg({ kind: 'err', text: e instanceof Error ? e.message : 'Kaydedilemedi.' });
    } finally {
      setBusy(false);
    }
  };

  const handleChallenge = (opp: PvpFighterStats) => {
    if (!user) return;
    const me = buildMyPvpFighter(user.uid, player, stats);
    const result = simulatePvpDuel(me, opp);
    const goldReward = result.won ? 15_000 + opp.level * 1500 : 4_000;
    onUpdatePvpResult(result.won, result.ratingDelta, goldReward);
    setDuelReplay({ opp, result });
    setMsg({
      kind: result.won ? 'ok' : 'err',
      text: result.won
        ? `🏆 ${opp.displayName} karşısında ZAFER! (+${result.ratingDelta} ELO, +${goldReward.toLocaleString('tr-TR')} Altın)`
        : `⚔️ ${opp.displayName} karşısında yenildin. (${result.ratingDelta} ELO, +${goldReward.toLocaleString('tr-TR')} Altın)`,
    });
  };

  const activeRunewords = getActiveRunewords(player);
  const season = ensureSeasonPassState(player.seasonPass);
  const seasonLevel = Math.floor(season.xp / SEASON_XP_PER_TIER);
  const displayedSeasonMax = Math.max(SEASON_TIERS.length, seasonLevel + 4);
  const displayedSeasonTiers = Array.from({ length: Math.min(displayedSeasonMax, seasonLevel + 10) }, (_, i) =>
    getSeasonTierDef(i + 1)
  );
  const weaponGlow = getWeaponGlowColor(
    player.equipment.weapon?.upgradeLevel ?? 0,
    player.equipment.weapon?.evolutionTier ?? 0
  );
  const pvpRating = player.pvp?.rating ?? 1000;
  const pvpRank = getPvpRankMeta(pvpRating);
  const weekKey = getCurrentIsoWeekKey();

  const tabs: Array<{ id: V3HubTab; label: string; icon: React.ReactNode }> = [
    { id: 'runewords', label: 'Rün Kelimeleri', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'cosmetics', label: 'Kanat & Görünüm', icon: <Crown className="w-3.5 h-3.5" /> },
    { id: 'season', label: 'Sezon Pass', icon: <Award className="w-3.5 h-3.5" /> },
    { id: 'guild', label: 'Lonca (Online)', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'pvp', label: 'PvP Arenası', icon: <Swords className="w-3.5 h-3.5" /> },
  ];

  const renderAuthGate = () => (
    <div className="rounded-xl bg-[#0d1017] border border-sky-500/35 p-5 text-center space-y-3">
      <div className="font-display text-sm font-bold text-sky-300">Çevrimiçi Özellikler İçin Giriş Yap</div>
      <p className="text-[11px] text-stone-400">
        Lonca kurmak, haftalık ortak bossa saldırmak ve gerçek oyunculara karşı PvP düello etmek için Google hesabınla bağlan.
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={handleLogin}
        className="min-h-[38px] px-4 rounded-lg bg-sky-600 hover:bg-sky-500 text-stone-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
      >
        <LogIn className="w-4 h-4" /> Google ile Giriş Yap
      </button>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[66] bg-black/85 flex items-center justify-center p-2.5 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col bg-[#141821] border border-violet-500/45 rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 bg-[#0f131b] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Crown className="w-5 h-5 text-violet-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-stone-100 flex items-center gap-2">
                <span>Efsane Çağrısı</span>
                <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-violet-500/25 border border-violet-400/50 text-violet-200">
                  V3.0
                </span>
              </h3>
              <p className="text-[11px] text-stone-400 truncate">
                Rün Kelimeleri, Kanatlar & Silah Parlaması, Sezon Pass, Online Lonca & PvP Arenası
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
              className={`shrink-0 flex-1 min-w-fit min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-violet-600 text-white'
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

          {/* TAB 1: RUNEWORDS */}
          {tab === 'runewords' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#0e121a] border border-violet-500/35 p-3">
                <div className="font-display text-sm font-bold text-violet-300">
                  Rün Kelimeleri (Diablo 2 Tarzı)
                </div>
                <p className="text-[11px] text-stone-400">
                  Belirtilen taşları aynı ekipmana <strong className="text-stone-200">sırasıyla</strong> yerleştirdiğinde gizli efsanevi güç otomatik uyanır!
                </p>
                <div className="text-[11px] mt-1.5 text-emerald-300 font-semibold">
                  Aktif Rün Kelimelerin: {activeRunewords.length > 0 ? activeRunewords.map((x) => `${x.rw.name} (${SLOT_LABELS[x.slot]})`).join(', ') : 'Henüz yok'}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {RUNEWORD_DEFS.map((rw) => {
                  const activeOn = activeRunewords.find((a) => a.rw.id === rw.id);
                  return (
                    <div
                      key={rw.id}
                      className={`rounded-xl bg-[#0d1017] border p-3 space-y-2 ${
                        activeOn ? 'border-emerald-400/70' : 'border-white/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm" style={{ color: rw.color }}>
                            {rw.name}
                          </div>
                          <div className="text-[10px] text-stone-400">
                            {rw.allowedSlots.map((s) => SLOT_LABELS[s]).join(' / ')} · {rw.tagline}
                          </div>
                        </div>
                        {activeOn && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold">
                            AKTİF
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {rw.sequence.map((kind, i) => {
                          const meta = STONE_KINDS_META[kind];
                          return (
                            <React.Fragment key={`${rw.id}-${i}`}>
                              <span
                                className="px-2 py-0.5 rounded border border-white/15 bg-[#141924] text-[10px] font-bold"
                                style={{ color: meta.color }}
                              >
                                {meta.baseName.replace(' Taşı', '')}
                              </span>
                              {i < rw.sequence.length - 1 && (
                                <span className="text-stone-500 text-[10px]">→</span>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>

                      <div className="text-[11px] text-stone-200">{rw.effectText}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: COSMETICS (WINGS, AURAS, WEAPON GLOW) */}
          {tab === 'cosmetics' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#0e121a] border border-amber-500/35 p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-display text-sm font-bold text-amber-300">
                    Görsel Evrim & Kozmetik Vitrini
                  </div>
                  <p className="text-[11px] text-stone-400">
                    Kuşandığın kanatlar, hâle ve silah parlaması arenada karakterinin üzerinde canlı görünür.
                  </p>
                </div>
                <div className="text-[11px] rounded-lg bg-[#141924] border border-white/10 px-3 py-1.5">
                  Silah Parlaması:{' '}
                  <strong style={{ color: weaponGlow?.color ?? '#94a3b8' }}>
                    {weaponGlow
                      ? `+${player.equipment.weapon?.upgradeLevel ?? 0}${
                          (player.equipment.weapon?.evolutionTier ?? 0) > 0 ? ' (Evrimli)' : ''
                        } Aktif`
                      : '+6 ve üzeri açılır'}
                  </strong>
                </div>
              </div>

              {(['wing', 'aura'] as const).map((slotType) => (
                <div key={slotType} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-200 text-xs">
                      {slotType === 'wing' ? 'Kanatlar' : 'Enerji Hâleleri (Aura)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEquipCosmetic(slotType, null)}
                      className="text-[10px] text-stone-400 hover:text-stone-200 cursor-pointer"
                    >
                      Gizle / Çıkar
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {COSMETIC_DEFS.filter((c) => c.slot === slotType).map((c) => {
                      const unlocked = c.isUnlocked(player);
                      const equipped =
                        slotType === 'wing'
                          ? player.equippedWingId === c.id
                          : player.equippedAuraId === c.id;
                      return (
                        <div
                          key={c.id}
                          className={`rounded-xl bg-[#0d1017] border p-3 flex items-center justify-between gap-2 ${
                            equipped ? 'border-amber-400/80' : 'border-white/10'
                          }`}
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="font-bold flex items-center gap-1.5" style={{ color: c.primaryColor }}>
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: c.primaryColor, boxShadow: `0 0 8px ${c.primaryColor}` }}
                              />
                              <span className="truncate">{c.name}</span>
                            </div>
                            <div className="text-[10px] text-stone-400">{c.desc}</div>
                            <div className="text-[10px] text-emerald-300">
                              {unlocked ? 'Açıldı' : `Kilit: ${c.unlockLabel}`}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() => onEquipCosmetic(slotType, equipped ? null : c.id)}
                            className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer ${
                              equipped
                                ? 'bg-amber-500 text-stone-950'
                                : unlocked
                                ? 'bg-violet-600 hover:bg-violet-500 text-white'
                                : 'bg-[#1d2330] text-stone-500 cursor-not-allowed'
                            }`}
                          >
                            {equipped ? 'Kuşanılı' : unlocked ? 'Kuşan' : 'Kilitli'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: SEASON PASS */}
          {tab === 'season' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-gradient-to-r from-rose-950/50 via-[#111520] to-violet-950/50 border border-rose-500/40 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-bold text-rose-300 flex items-center gap-1.5">
                      <Flame className="w-4 h-4" />
                      {CURRENT_SEASON_NAME}
                    </div>
                    <div className="text-[11px] text-stone-300">
                      Sezon Aşaması: <strong className="text-amber-300">{seasonLevel}/∞</strong> · Toplam XP: <strong className="font-mono-tabular text-sky-300">{season.xp.toLocaleString('tr-TR')}</strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(() => {
                      const claimableCount = displayedSeasonTiers.filter(
                        (t) => season.xp >= t.xpReq && !season.claimedTiers.includes(t.tier)
                      ).length;
                      return claimableCount > 0 ? (
                        <button
                          type="button"
                          onClick={onClaimAllSeasonTiers}
                          className="min-h-[30px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                        >
                          Tümünü Al ({claimableCount})
                        </button>
                      ) : null;
                    })()}
                    <div className="text-[10px] text-stone-400">
                      20 sonrası her aşama sonsuz bonus sandık, öz ve Cor Draconis verir
                    </div>
                  </div>
                </div>
                <div className="w-full h-2 bg-stone-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-[width] duration-300"
                    style={{
                      width: `${Math.min(100, ((season.xp % SEASON_XP_PER_TIER) / SEASON_XP_PER_TIER) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:max-h-[380px] sm:overflow-y-auto sm:pr-1">
                {displayedSeasonTiers.map((t) => {
                  const unlocked = season.xp >= t.xpReq;
                  const claimed = season.claimedTiers.includes(t.tier);
                  const isSpecial = t.tier === 10 || t.tier === 15 || t.tier === 20 || t.tier > 20;
                  return (
                    <div
                      key={t.tier}
                      className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 ${
                        isSpecial
                          ? 'bg-violet-950/30 border-violet-500/50'
                          : 'bg-[#0d1017] border-white/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-stone-100 flex items-center gap-1.5">
                          <span className="font-mono-tabular text-amber-300">#{t.tier}</span>
                          <span className="text-[10px] text-stone-400">({t.xpReq.toLocaleString('tr-TR')} XP)</span>
                        </div>
                        <div className="text-[10px] text-stone-300 truncate">{t.label}</div>
                      </div>
                      {claimed ? (
                        <span className="text-[10px] font-bold text-emerald-400 inline-flex items-center gap-1 shrink-0">
                          <Check className="w-3.5 h-3.5" /> Alındı
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onClaimSeasonTier(t.tier)}
                          className="min-h-[32px] px-3 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-[#1d2330] disabled:text-stone-500 text-stone-950 font-bold text-[10px] cursor-pointer shrink-0"
                        >
                          {unlocked ? 'Al' : 'Kilitli'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: ONLINE GUILDS & WEEKLY RAID BOSS */}
          {tab === 'guild' && (
            <div className="space-y-3">
              {!authReady ? (
                <div className="p-4 text-center text-stone-400">Bağlanıyor...</div>
              ) : !user ? (
                renderAuthGate()
              ) : (
                <>
                  {myGuild ? (
                    <div className="rounded-xl bg-[#0e121a] border border-emerald-500/40 p-3.5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-bold text-emerald-300 flex items-center gap-2">
                            <Shield className="w-4 h-4" />
                            [{myGuild.tag}] {myGuild.name}
                          </div>
                          <div className="text-[11px] text-stone-300">
                            Seviye {getGuildLevelFromXp(myGuild.xp)} · {myGuild.memberIds.length}/30 Üye · Toplam XP: {myGuild.xp.toLocaleString('tr-TR')}
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={refreshGuilds}
                            className="min-h-[32px] px-2.5 rounded-lg bg-[#1c2333] text-stone-200 text-[10px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" /> Yenile
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleLeaveGuild}
                            className="min-h-[32px] px-2.5 rounded-lg bg-rose-950/60 border border-rose-500/40 text-rose-300 text-[10px] cursor-pointer"
                          >
                            Ayrıl
                          </button>
                        </div>
                      </div>

                      {/* Weekly Shared Guild Raid Boss */}
                      {(() => {
                        const isNewWeek = myGuild.raidWeekKey !== weekKey;
                        const maxHp = myGuild.raidBossMaxHp || GUILD_RAID_MAX_HP;
                        const curHp = isNewWeek ? maxHp : myGuild.raidBossHp;
                        const pct = Math.max(0, Math.min(100, (curHp / maxHp) * 100));
                        const defeated = curHp <= 0;
                        const alreadyClaimed = player.guildClaimedWeekKey === weekKey;
                        return (
                          <div className="rounded-lg bg-[#0d1017] border border-rose-500/35 p-3 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <div className="font-bold text-rose-300">
                                  Haftalık Ortak Lonca Ejderhası ({weekKey})
                                </div>
                                <div className="text-[10px] font-mono-tabular text-stone-300">
                                  Can: {formatBigNum(curHp)} / {formatBigNum(maxHp)} (%{pct.toFixed(1)})
                                </div>
                              </div>
                              {defeated ? (
                                alreadyClaimed ? (
                                  <span className="text-emerald-400 font-bold text-[11px]">Haftalık Ödül Alındı</span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onClaimGuildWeeklyReward(weekKey)}
                                    className="min-h-[36px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-[11px] cursor-pointer"
                                  >
                                    Zafer Ödülünü Al (+3 Sandık +3 Öz)
                                  </button>
                                )
                              ) : (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={handleRaidStrike}
                                  className="min-h-[36px] px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] cursor-pointer"
                                >
                                  Bossa Saldır!
                                </button>
                              )}
                            </div>
                            <div className="w-full h-2.5 bg-stone-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-rose-600 to-amber-500 transition-[width] duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-[#0e121a] border border-violet-500/35 p-3 space-y-2.5">
                      <div className="font-semibold text-violet-300">Yeni Lonca Kur</div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={newGuildName}
                          onChange={(e) => setNewGuildName(e.target.value.slice(0, 28))}
                          placeholder="Lonca Adı (örn: Kızıl Şafak)"
                          className="sm:col-span-2 min-h-[36px] px-3 rounded-lg bg-[#090c11] border border-white/10 text-stone-100"
                        />
                        <input
                          type="text"
                          value={newGuildTag}
                          onChange={(e) => setNewGuildTag(e.target.value.toUpperCase().slice(0, 6))}
                          placeholder="Etiket (KZL)"
                          className="min-h-[36px] px-3 rounded-lg bg-[#090c11] border border-white/10 text-stone-100 uppercase"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleCreateGuild}
                        className="min-h-[36px] px-4 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs cursor-pointer"
                      >
                        Lonca Kur
                      </button>
                    </div>
                  )}

                  <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-2">
                    <div className="font-semibold text-stone-200">Açık Loncalar</div>
                    {guilds.length === 0 ? (
                      <div className="text-stone-500 text-[11px] py-2">Henüz lonca yok. İlk loncayı sen kur!</div>
                    ) : (
                      <div className="space-y-1.5 sm:max-h-[200px] sm:overflow-y-auto sm:pr-1">
                        {guilds.map((g) => {
                          const isMember = g.memberIds.includes(user.uid);
                          return (
                            <div
                              key={g.guildId}
                              className="rounded-lg bg-[#141924] border border-white/5 px-3 py-2 flex items-center justify-between gap-2"
                            >
                              <div>
                                <div className="font-semibold text-stone-100">
                                  <span className="text-amber-300">[{g.tag}]</span> {g.name}
                                </div>
                                <div className="text-[10px] text-stone-400">
                                  Sv.{getGuildLevelFromXp(g.xp)} · {g.memberIds.length}/30 Üye · {g.xp} XP
                                </div>
                              </div>
                              {!myGuild && !isMember && (
                                <button
                                  type="button"
                                  disabled={busy || g.memberIds.length >= 30}
                                  onClick={() => handleJoinGuild(g)}
                                  className="min-h-[32px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-[10px] cursor-pointer"
                                >
                                  Katıl
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 5: ASYNC PVP ARENA */}
          {tab === 'pvp' && (
            <div className="space-y-3">
              {!authReady ? (
                <div className="p-4 text-center text-stone-400">Bağlanıyor...</div>
              ) : !user ? (
                renderAuthGate()
              ) : (
                <>
                  <div className="rounded-xl bg-[#0e121a] border border-amber-500/35 p-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-display text-sm font-bold text-amber-300 flex items-center gap-2">
                        <Trophy className="w-4 h-4" />
                        <span>Senin Derecen:</span>
                        <span style={{ color: pvpRank.color }}>
                          {pvpRank.label} ({pvpRating} ELO)
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-400">
                        Galibiyet: {player.pvp?.wins ?? 0} · Mağlubiyet: {player.pvp?.losses ?? 0}
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={refreshPvp}
                        className="min-h-[36px] px-3 rounded-lg bg-[#1c2333] text-stone-200 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" /> Yenile
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handlePublishFighter}
                        className="min-h-[36px] px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                      >
                        Savaşçımı Kaydet
                      </button>
                    </div>
                  </div>

                  {duelReplay && (
                    <div className="rounded-xl bg-[#0b0e15] border border-rose-500/45 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-stone-100">
                          Düello Özeti: Sen vs {duelReplay.opp.displayName} —{' '}
                          <span className={duelReplay.result.won ? 'text-emerald-400' : 'text-rose-400'}>
                            {duelReplay.result.won ? 'ZAFER!' : 'YENİLGİ'}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setDuelReplay(null)}
                          className="text-[10px] text-stone-400 hover:text-stone-200 cursor-pointer"
                        >
                          Kapat
                        </button>
                      </div>
                      <div className="sm:max-h-[140px] sm:overflow-y-auto space-y-1 text-[10px] font-mono-tabular sm:pr-1">
                        {duelReplay.result.rounds.map((r, idx) => (
                          <div key={idx} className={r.actor === 'me' ? 'text-emerald-300' : 'text-rose-300'}>
                            T{r.round} {r.actor === 'me' ? 'Sen' : duelReplay.opp.displayName}:{' '}
                            {r.dodged
                              ? 'Kaçınıldı!'
                              : `${r.isSkill ? 'YETENEK ' : ''}${r.isCrit ? 'KRİTİK ' : ''}-${r.dmg.toLocaleString('tr-TR')}${
                                  r.healed > 0 ? ` (+${r.healed} can)` : ''
                                }`}{' '}
                            <span className="text-stone-500">
                              [Sen: {r.meHp} | Rakip: {r.oppHp}]
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-1.5">
                    <div className="font-semibold text-stone-200">Arena Savaşçıları (İlk 20)</div>
                    {fighters.length === 0 ? (
                      <div className="text-stone-500 text-[11px] py-2">
                        Henüz savaşçı yok. İlk savaşçıyı sen kaydet!
                      </div>
                    ) : (
                      <div className="space-y-1.5 sm:max-h-[240px] sm:overflow-y-auto sm:pr-1">
                        {fighters.map((f, i) => {
                          const isMe = f.userId === user.uid;
                          const rk = getPvpRankMeta(f.rating);
                          return (
                            <div
                              key={f.userId}
                              className={`rounded-lg px-3 py-2 flex items-center justify-between gap-2 border ${
                                isMe
                                  ? 'bg-amber-950/30 border-amber-500/45'
                                  : 'bg-[#141924] border-white/5'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-stone-100 truncate">
                                  #{i + 1} {f.displayName} {isMe ? '(Sen)' : ''}
                                </div>
                                <div className="text-[10px] text-stone-400">
                                  {HERO_CLASSES[f.heroClass as keyof typeof HERO_CLASSES]?.name ?? f.heroClass} · Sv.{f.level} ·{' '}
                                  <span style={{ color: rk.color }}>
                                    {rk.label} {f.rating}
                                  </span>{' '}
                                  · {f.wins}G/{f.losses}M
                                </div>
                              </div>
                              {!isMe && (
                                <button
                                  type="button"
                                  onClick={() => handleChallenge(f)}
                                  className="min-h-[32px] px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] cursor-pointer shrink-0"
                                >
                                  Düello Et
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

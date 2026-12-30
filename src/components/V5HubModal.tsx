import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bot,
  Crown,
  Download,
  Flame,
  Gift,
  Palette,
  RefreshCw,
  Shield,
  Sparkles,
  Store,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { auth } from '../firebase';
import { HERO_CLASSES } from '../data/classes';
import { getCurrentIsoWeekKey } from '../data/v2Systems';
import { getCosmeticById } from '../data/v3Systems';
import { TITLE_DEFS } from '../data/grandSystems';
import {
  BlackMarketV5Offer,
  ComputedStats,
  EquipSlot,
  HeroClass,
  PlayerProgress,
  TransmogEntry,
} from '../types/game';
import {
  canUnlockLegacySubclass,
  detectPossibleReactions,
  generateBlackMarketV5,
  getActiveWorldEvent,
  getExtractionRiskWinChance,
  getExtractionStepLoot,
  getShadowMercBonusLabel,
  LEGACY_SKILL_DEFS,
  STAT_PRESETS,
  StatPresetId,
  TRANSMOG_SLOTS,
} from '../data/v5Systems';
import { fetchLeaderboard, LeaderboardRow } from '../utils/cloudSync';
import {
  cancelGuildTrade,
  claimGuildTrade,
  computeHeroPowerScore,
  createGuildTrade,
  GuildTradeDoc,
  listGuildTrades,
  listShadowMercs,
  publishMyShadowMerc,
  ShadowMercDoc,
  TRADE_MATERIAL_LABELS,
  TradeMaterialKey,
} from '../utils/v5Online';

export type V5HubTab = 'world' | 'social' | 'build' | 'card' | 'auto';

interface V5HubModalProps {
  open: boolean;
  initialTab?: V5HubTab;
  player: PlayerProgress;
  stats: ComputedStats;
  onClose: () => void;
  onStartExtraction: () => void;
  onPushExtraction: () => void;
  onCashoutExtraction: () => void;
  onBuyBlackMarketV5: (offer: BlackMarketV5Offer) => void;
  onRefreshBlackMarketV5: () => void;
  onSelectLegacyClass: (cls: HeroClass | null) => void;
  onApplyTransmog: (slot: EquipSlot, entry: TransmogEntry | null) => void;
  onApplyStatPreset: (presetId: StatPresetId) => void;
  onRentShadowMerc: (merc: ShadowMercDoc) => void;
  onTradeComplete: (giveMat: TradeMaterialKey, giveQty: number, getMat: TradeMaterialKey, getQty: number) => void;
  onTradeReserve: (giveMat: TradeMaterialKey, giveQty: number) => boolean;
  onTradeRefund: (giveMat: TradeMaterialKey, giveQty: number) => void;
  onClaimWeeklyReward: (rank: number) => void;
  onUpdateAutoRulesV5: (patch: Partial<NonNullable<PlayerProgress['autoRules']>> & { autoUltimate?: boolean; soundEnabled?: boolean }) => void;
  onNotify: (msg: string) => void;
}

const ALL_HERO_CLASSES: HeroClass[] = ['warrior', 'mage', 'ninja', 'paladin', 'necromancer', 'archer'];
const TRADE_MATS: TradeMaterialKey[] = [
  'ironOre',
  'arcaneDust',
  'shadowLeather',
  'enchantPowder',
  'ancientFragment',
  'corDraconis',
  'biologistExtract',
];

function getMatQty(player: PlayerProgress, key: TradeMaterialKey): number {
  if (key === 'corDraconis') return player.corDraconis ?? 0;
  if (key === 'biologistExtract') return player.biologistExtracts ?? 0;
  return player.materials[key] ?? 0;
}

export const V5HubModal: React.FC<V5HubModalProps> = ({
  open,
  initialTab = 'world',
  player,
  stats,
  onClose,
  onStartExtraction,
  onPushExtraction,
  onCashoutExtraction,
  onBuyBlackMarketV5,
  onRefreshBlackMarketV5,
  onSelectLegacyClass,
  onApplyTransmog,
  onApplyStatPreset,
  onRentShadowMerc,
  onTradeComplete,
  onTradeReserve,
  onTradeRefund,
  onClaimWeeklyReward,
  onUpdateAutoRulesV5,
  onNotify,
}) => {
  const [tab, setTab] = useState<V5HubTab>(initialTab);
  const [nowMs, setNowMs] = useState(Date.now());
  const [weeklyRows, setWeeklyRows] = useState<LeaderboardRow[]>([]);
  const [trades, setTrades] = useState<GuildTradeDoc[]>([]);
  const [mercs, setMercs] = useState<ShadowMercDoc[]>([]);
  const [socialBusy, setSocialBusy] = useState(false);
  const [socialMsg, setSocialMsg] = useState<string | null>(null);
  const [offerMat, setOfferMat] = useState<TradeMaterialKey>('ironOre');
  const [offerQty, setOfferQty] = useState(20);
  const [askMat, setAskMat] = useState<TradeMaterialKey>('enchantPowder');
  const [askQty, setAskQty] = useState(10);
  const [tmSlot, setTmSlot] = useState<EquipSlot>('weapon');
  const cardCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [open]);

  const loadSocial = async () => {
    if (!auth.currentUser) {
      setSocialMsg('Online sıralama, lonca takası ve kiralık gölge için Google ile giriş yapmalısın.');
      return;
    }
    setSocialBusy(true);
    setSocialMsg(null);
    try {
      const [lb, sm, tr] = await Promise.all([
        fetchLeaderboard('weekly'),
        listShadowMercs(),
        player.guildId ? listGuildTrades(player.guildId) : Promise.resolve([]),
      ]);
      const wk = getCurrentIsoWeekKey();
      setWeeklyRows(lb.filter((r) => r.weeklyWeekKey === wk && r.weeklyBestWave > 0));
      setMercs(sm);
      setTrades(tr);
    } catch (e) {
      setSocialMsg(e instanceof Error ? e.message : 'Veriler alınamadı.');
    } finally {
      setSocialBusy(false);
    }
  };

  useEffect(() => {
    if (open && tab === 'social') {
      void loadSocial();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab]);

  // Draw Share Card whenever card tab is active
  useEffect(() => {
    if (!open || tab !== 'card') return;
    const canvas = cardCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const cls = HERO_CLASSES[player.heroClass];
    const power = computeHeroPowerScore(stats);
    const wing = player.equippedWingId ? getCosmeticById(player.equippedWingId) : null;
    const aura = player.equippedAuraId ? getCosmeticById(player.equippedAuraId) : null;
    const titleDef = player.activeTitle ? TITLE_DEFS[player.activeTitle] : null;
    const evt = getActiveWorldEvent(nowMs);

    // Rich dark obsidian gradient backdrop
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0a0e1a');
    bg.addColorStop(0.5, '#131b2e');
    bg.addColorStop(1, '#1a0f24');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Aura glow behind emblem
    const glow = ctx.createRadialGradient(130, 175, 16, 130, 175, 120);
    glow.addColorStop(0, aura ? `${aura.primaryColor}88` : `${evt.color}55`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Gold frame
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    // Stylized wings
    ctx.save();
    ctx.translate(130, 170);
    ctx.fillStyle = wing ? `${wing.primaryColor}88` : 'rgba(245,158,11,0.35)';
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.quadraticCurveTo(-92, -70, -108, -10);
    ctx.quadraticCurveTo(-78, 12, -55, 38);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.quadraticCurveTo(92, -70, 108, -10);
    ctx.quadraticCurveTo(78, 12, 55, 38);
    ctx.closePath();
    ctx.fill();
    // Hero crest circle
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = aura?.primaryColor || '#facc15';
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cls.name.slice(0, 1).toUpperCase(), 0, 2);
    ctx.restore();

    // Header
    ctx.textAlign = 'left';
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('ZİNDAN YÜKSELİŞİ · KAHRAMAN VİTRİNİ', 240, 56);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText((player.playerName || 'Maceracı').slice(0, 18), 240, 96);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '15px sans-serif';
    ctx.fillText(
      `Sv.${player.level} ${cls.name}${titleDef ? ` · ${titleDef.name}` : ''}${player.prestige > 0 ? ` · P${player.prestige}` : ''}`,
      240,
      124
    );

    // Power box
    ctx.fillStyle = 'rgba(250,204,21,0.12)';
    ctx.fillRect(240, 144, 340, 48);
    ctx.strokeStyle = 'rgba(250,204,21,0.4)';
    ctx.strokeRect(240, 144, 340, 48);
    ctx.fillStyle = '#fde68a';
    ctx.font = '13px sans-serif';
    ctx.fillText('TOPLAM GÜÇ SKORU', 256, 165);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(power.toLocaleString('tr-TR'), 564, 175);

    // Stats grid
    ctx.textAlign = 'left';
    const statItems = [
      ['Saldırı', stats.attackPower.toLocaleString('tr-TR'), '#fbbf24'],
      ['Yetenek Gücü', stats.skillPower.toLocaleString('tr-TR'), '#38bdf8'],
      ['Maks Can', stats.maxHp.toLocaleString('tr-TR'), '#34d399'],
      ['Zırh', stats.armor.toLocaleString('tr-TR'), '#94a3b8'],
      ['Kritik', `%${stats.critChance} / %${stats.critDamage}`, '#fb7185'],
      ['Rekor Kat', `Kat ${player.highestFloor} · Kule ${player.highestTowerFloor ?? 0}`, '#c084fc'],
    ];
    statItems.forEach(([label, val, col], idx) => {
      const colIdx = idx % 2;
      const rowIdx = Math.floor(idx / 2);
      const sx = 240 + colIdx * 176;
      const sy = 216 + rowIdx * 42;
      ctx.fillStyle = 'rgba(15,23,42,0.75)';
      ctx.fillRect(sx, sy, 164, 34);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px sans-serif';
      ctx.fillText(label, sx + 10, sy + 13);
      ctx.fillStyle = col;
      ctx.font = 'bold 13px monospace';
      ctx.fillText(val, sx + 10, sy + 28);
    });

    // Footer tags
    ctx.fillStyle = '#64748b';
    ctx.font = '12px sans-serif';
    ctx.fillText(
      `Olay: ${evt.name} · Kanat: ${wing ? wing.name : 'Yok'} · Hâle: ${aura ? aura.name : 'Yok'}`,
      36,
      h - 30
    );
    ctx.textAlign = 'right';
    ctx.fillText(new Date(nowMs).toLocaleDateString('tr-TR'), w - 36, h - 30);
  }, [open, tab, player, stats, nowMs]);

  if (!open) return null;

  const worldEvt = getActiveWorldEvent(nowMs);
  const reactions = detectPossibleReactions(player);
  const market =
    player.blackMarketV5 && player.blackMarketV5.expiresAt > nowMs
      ? player.blackMarketV5
      : generateBlackMarketV5(player, nowMs);
  const marketSecLeft = Math.max(0, Math.floor((market.expiresAt - nowMs) / 1000));
  const marketMinStr = `${Math.floor(marketSecLeft / 60)}:${String(marketSecLeft % 60).padStart(2, '0')}`;

  const ext = player.extractionState;
  const power = computeHeroPowerScore(stats);
  const winChance = ext?.active ? getExtractionRiskWinChance(power, ext.depth) : 90;
  const nextExtLoot = ext?.active ? getExtractionStepLoot(ext.depth, player.highestFloor) : null;

  const myUid = auth.currentUser?.uid;
  const wk = getCurrentIsoWeekKey();
  const myWeeklyRankIdx = myUid ? weeklyRows.findIndex((r) => r.userId === myUid) : -1;
  const myWeeklyRank = myWeeklyRankIdx >= 0 ? myWeeklyRankIdx + 1 : null;
  const mercLabel = getShadowMercBonusLabel(player.activeShadowMerc);
  const ar = player.autoRules;

  const legacyUnlocked = canUnlockLegacySubclass(player);
  const tmList = (player.transmogCollection ?? []).filter((t) => t.slot === tmSlot);
  const equippedTmItem = player.equipment[tmSlot];

  const handleDownloadCard = () => {
    const canvas = cardCanvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `zindan-vitrin-${(player.playerName || 'kahraman').replace(/\s+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onNotify('Karakter vitrin kartı PNG olarak indirildi!');
  };

  const handlePublishMerc = async () => {
    setSocialBusy(true);
    try {
      await publishMyShadowMerc(player, stats);
      onNotify('Karakterin Kiralık Gölge pazarına eklendi!');
      await loadSocial();
    } catch (e) {
      setSocialMsg(e instanceof Error ? e.message : 'Gölge paylaşılamadı.');
    } finally {
      setSocialBusy(false);
    }
  };

  const handleCreateTrade = async () => {
    if (!player.guildId) {
      setSocialMsg('Lonca takası için önce V3 Hub üzerinden bir loncaya katıl.');
      return;
    }
    if (offerMat === askMat) {
      setSocialMsg('Verdiğin ve istediğin malzeme farklı olmalı.');
      return;
    }
    if (getMatQty(player, offerMat) < offerQty) {
      setSocialMsg('Yeterli malzemen yok.');
      return;
    }
    const reserved = onTradeReserve(offerMat, offerQty);
    if (!reserved) return;
    setSocialBusy(true);
    try {
      await createGuildTrade(player.guildId, player.playerName || 'Kahraman', offerMat, offerQty, askMat, askQty);
      onNotify('Lonca takas ilanın açıldı!');
      await loadSocial();
    } catch (e) {
      onTradeRefund(offerMat, offerQty);
      setSocialMsg(e instanceof Error ? e.message : 'İlan açılamadı.');
    } finally {
      setSocialBusy(false);
    }
  };

  const handleClaimTrade = async (t: GuildTradeDoc) => {
    if (getMatQty(player, t.askMat) < t.askQty) {
      setSocialMsg(`Bu takas için ${t.askQty} ${TRADE_MATERIAL_LABELS[t.askMat]} gerekli.`);
      return;
    }
    setSocialBusy(true);
    try {
      await claimGuildTrade(t.tradeId);
      onTradeComplete(t.askMat, t.askQty, t.offerMat, t.offerQty);
      onNotify(`Takas tamamlandı! +${t.offerQty} ${TRADE_MATERIAL_LABELS[t.offerMat]}`);
      await loadSocial();
    } catch (e) {
      setSocialMsg(e instanceof Error ? e.message : 'Takas alınamadı.');
    } finally {
      setSocialBusy(false);
    }
  };

  const handleCancelTrade = async (t: GuildTradeDoc) => {
    setSocialBusy(true);
    try {
      await cancelGuildTrade(t.tradeId);
      onTradeRefund(t.offerMat, t.offerQty);
      onNotify('İlan iptal edildi ve malzemen iade edildi.');
      await loadSocial();
    } catch (e) {
      setSocialMsg(e instanceof Error ? e.message : 'İlan iptal edilemedi.');
    } finally {
      setSocialBusy(false);
    }
  };

  const tabs: Array<{ id: V5HubTab; label: string; icon: React.ReactNode }> = [
    { id: 'world', label: 'Dünya & Baskın', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'social', label: 'Kule & Sosyal', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'build', label: 'Build & Stil', icon: <Palette className="w-3.5 h-3.5" /> },
    { id: 'card', label: 'Vitrin Kartı', icon: <Trophy className="w-3.5 h-3.5" /> },
    { id: 'auto', label: 'Oto-Beyin 2.0', icon: <Bot className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92dvh] bg-[#0f141e] border border-amber-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#141a27]">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-stone-100">V5 Efsanevi Merkez</h2>
              <p className="text-[11px] text-stone-400">
                Dünya Olayları · Baskın · Kara Borsa · Kule · Takas · Gölge · Vitrin
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-stone-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto no-scrollbar gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 border-b border-white/10 bg-[#111622] shrink-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 min-h-[34px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-[#171e2d] text-stone-400 border border-transparent hover:text-stone-200'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-4">
          {tab === 'world' && (
            <>
              {/* Active World Event */}
              <div
                className="rounded-xl p-3.5 border bg-black/30"
                style={{ borderColor: `${worldEvt.color}66` }}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4" style={{ color: worldEvt.color }} />
                    <span className="text-sm font-bold text-stone-100">
                      Haftalık Dünya Olayı: <span style={{ color: worldEvt.color }}>{worldEvt.name}</span>
                    </span>
                  </div>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: `${worldEvt.color}25`, color: worldEvt.color }}
                  >
                    AKTİF ({wk})
                  </span>
                </div>
                <p className="text-xs text-stone-300 mb-2">{worldEvt.desc}</p>
                <div className="flex flex-wrap gap-2 text-[11px] font-mono-tabular">
                  <span className="px-2 py-0.5 rounded bg-white/5 text-amber-300">Altın ×{worldEvt.goldMult}</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 text-sky-300">Drop ×{worldEvt.dropMult}</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 text-emerald-300">EXP ×{worldEvt.expMult}</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 text-orange-300">
                    Cor Şansı +%{Math.round(worldEvt.corBonusChance * 100)}
                  </span>
                </div>
              </div>

              {/* Active Element Reactions */}
              <div className="rounded-xl p-3.5 border border-white/10 bg-[#141b28]">
                <div className="text-xs font-bold text-stone-200 mb-2 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-sky-400" />
                  Aktif Element Tepkimelerin ({reactions.length})
                </div>
                {reactions.length === 0 ? (
                  <p className="text-xs text-stone-400">
                    Tılsım veya Ejderha Taşı takarak <strong>Süperiletken, Erime, Asit Patlaması</strong> gibi tepkimeleri açabilirsin.
                  </p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {reactions.map((r) => (
                      <div key={r.id} className="rounded-lg p-2.5 bg-black/30 border border-white/5">
                        <div className="text-xs font-bold" style={{ color: r.color }}>
                          {r.name} (+%{Math.round(r.bonusDmgMult * 100)} hasar)
                        </div>
                        <div className="text-[11px] text-stone-400">{r.desc}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Extraction Raid */}
              <div className="rounded-xl p-3.5 border border-rose-500/35 bg-[#1b1218]">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Swords className="w-4 h-4 text-rose-400" />
                    <span className="text-sm font-bold text-stone-100">Baskın / Çıkış Modu (Extraction)</span>
                  </div>
                  <span className="text-[11px] font-mono-tabular text-rose-300">
                    Rekor Derinlik: {ext?.bestDepth ?? 0}
                  </span>
                </div>
                {!ext?.active ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-stone-300 max-w-xl">
                      Her derinlik katında ganimetler katlanarak birikir. İstediğin an <strong>Çık ve Kasaya At</strong> diyebilirsin; ancak başarısız olursan o baskının ganimetinin <strong>%50&apos;si</strong> kaybolur!
                    </p>
                    <button
                      onClick={onStartExtraction}
                      className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Baskına Başla
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center font-mono-tabular">
                      <div className="bg-black/40 rounded-lg p-2">
                        <div className="text-[10px] text-stone-400">Derinlik</div>
                        <div className="text-sm font-bold text-rose-300">{ext.depth}</div>
                      </div>
                      <div className="bg-black/40 rounded-lg p-2">
                        <div className="text-[10px] text-stone-400">Altın</div>
                        <div className="text-sm font-bold text-amber-300">{ext.bankedGold.toLocaleString('tr-TR')}</div>
                      </div>
                      <div className="bg-black/40 rounded-lg p-2">
                        <div className="text-[10px] text-stone-400">Toz / Kadim</div>
                        <div className="text-sm font-bold text-sky-300">
                          {ext.bankedPowder} / {ext.bankedFragments}
                        </div>
                      </div>
                      <div className="bg-black/40 rounded-lg p-2">
                        <div className="text-[10px] text-stone-400">Cor / Sandık</div>
                        <div className="text-sm font-bold text-orange-300">
                          {ext.bankedCor} / {ext.bankedChests}
                        </div>
                      </div>
                      <div className="bg-black/40 rounded-lg p-2">
                        <div className="text-[10px] text-stone-400">Kazanma Şansı</div>
                        <div className="text-sm font-bold text-emerald-300">%{winChance}</div>
                      </div>
                    </div>
                    {nextExtLoot && (
                      <p className="text-[11px] text-stone-300">
                        Sıradaki kat ödülü: +{nextExtLoot.gold.toLocaleString('tr-TR')} Altın, +{nextExtLoot.powder} Toz, +{nextExtLoot.fragments} Kadim
                        {nextExtLoot.cor > 0 ? `, +${nextExtLoot.cor} Cor` : ''}
                        {nextExtLoot.chests > 0 ? `, +${nextExtLoot.chests} Sandık` : ''}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={onPushExtraction}
                        className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Devam Et (Kat {ext.depth} · %{winChance})
                      </button>
                      <button
                        onClick={onCashoutExtraction}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Çık ve Kasaya At (Güvenli)
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Black Market V5 */}
              <div className="rounded-xl p-3.5 border border-amber-500/30 bg-[#141923]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Store className="w-4 h-4 text-amber-400" />
                    <span className="text-sm font-bold text-stone-100">Gizemli Kara Borsa Tüccarı</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono-tabular text-amber-300 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded">
                      Yenilenme: {marketMinStr}
                    </span>
                    <button
                      onClick={onRefreshBlackMarketV5}
                      className="text-[11px] px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-stone-200 flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> Yenile
                    </button>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {market.offers.map((offer) => {
                    const canBuy = !offer.sold && player.gold >= offer.costGold;
                    return (
                      <div
                        key={offer.id}
                        className={`rounded-lg p-2.5 border flex flex-col justify-between gap-2 ${
                          offer.sold ? 'bg-black/20 border-white/5 opacity-50' : 'bg-black/35 border-white/10'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold" style={{ color: offer.color }}>
                            {offer.label}
                          </div>
                          <div className="text-[11px] text-stone-400">{offer.desc}</div>
                        </div>
                        <button
                          onClick={() => onBuyBlackMarketV5(offer)}
                          disabled={!canBuy}
                          className="w-full py-1.5 rounded bg-amber-600/80 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-500 text-white text-xs font-mono-tabular font-semibold cursor-pointer"
                        >
                          {offer.sold ? 'Satıldı' : `${offer.costGold.toLocaleString('tr-TR')} Altın`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'social' && (
            <div className="space-y-4">
              {socialMsg && (
                <div className="p-2.5 rounded-lg bg-amber-950/50 border border-amber-500/30 text-xs text-amber-200">
                  {socialMsg}
                </div>
              )}

              {/* Weekly Ranked Tower */}
              <div className="rounded-xl p-3.5 border border-sky-500/30 bg-[#121824]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-sky-400" />
                    <span className="text-sm font-bold text-stone-100">Haftalık Sıralamalı Kule ({wk})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {myWeeklyRank && myWeeklyRank <= 10 && player.weeklyRankClaimedKey !== wk && (
                      <button
                        onClick={() => onClaimWeeklyReward(myWeeklyRank)}
                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Gift className="w-3 h-3" /> İlk 10 Ödülü (#{myWeeklyRank})
                      </button>
                    )}
                    <button
                      onClick={() => void loadSocial()}
                      disabled={socialBusy}
                      className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-stone-200 text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 ${socialBusy ? 'animate-spin' : ''}`} /> Yenile
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-stone-400 mb-2">
                  Senin bu haftaki en iyi dalgan: <strong className="text-sky-300">{player.weeklyWeekKey === wk ? player.weeklyBestWave ?? 0 : 0}</strong>. İlk 10 oyuncuya haftalık özel ödül!
                </p>
                {weeklyRows.length === 0 ? (
                  <p className="text-xs text-stone-500">Bu hafta henüz kayıtlı skor yok veya giriş yapılmadı.</p>
                ) : (
                  <div className="space-y-1 sm:max-h-40 sm:overflow-y-auto">
                    {weeklyRows.slice(0, 10).map((r, i) => (
                      <div
                        key={r.userId}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded bg-black/30 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className={`font-mono-tabular font-bold w-6 ${i < 3 ? 'text-amber-300' : 'text-stone-400'}`}>
                            #{i + 1}
                          </span>
                          <span className="text-stone-100 font-semibold">{r.displayName}</span>
                          <span className="text-[11px] text-stone-400">Sv.{r.level} {HERO_CLASSES[r.heroClass]?.name}</span>
                        </div>
                        <span className="font-mono-tabular text-sky-300 font-bold">Dalga {r.weeklyBestWave}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Shadow Mercenaries */}
              <div className="rounded-xl p-3.5 border border-purple-500/30 bg-[#171222]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-purple-400" />
                    <span className="text-sm font-bold text-stone-100">Kiralık Gölge Yoldaş (30 dk Destek)</span>
                  </div>
                  <button
                    onClick={() => void handlePublishMerc()}
                    disabled={socialBusy}
                    className="px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Kendi Gölgemi Paylaş
                  </button>
                </div>
                {mercLabel && (
                  <div className="mb-2 px-2.5 py-1.5 rounded bg-emerald-950/50 border border-emerald-500/30 text-xs text-emerald-300">
                    Aktif Kiralık Gölge: {mercLabel}
                  </div>
                )}
                {mercs.length === 0 ? (
                  <p className="text-xs text-stone-500">Henüz paylaşılmış gölge yok. İlk sen paylaş!</p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2 sm:max-h-48 sm:overflow-y-auto">
                    {mercs.map((m) => (
                      <div key={m.userId} className="rounded-lg p-2.5 bg-black/35 border border-white/10 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-stone-100 truncate">
                            {m.displayName} <span className="text-purple-300">Sv.{m.level}</span>
                          </div>
                          <div className="text-[11px] text-stone-400 font-mono-tabular">
                            +{m.atkBonusPct}% Hasar · +{m.hpBonusPct}% Can · Güç {m.powerScore.toLocaleString('tr-TR')}
                          </div>
                        </div>
                        <button
                          onClick={() => onRentShadowMerc(m)}
                          disabled={player.gold < m.rentCostGold}
                          className="shrink-0 px-2.5 py-1.5 rounded bg-purple-600/80 hover:bg-purple-500 disabled:opacity-40 text-white text-[11px] font-mono-tabular font-semibold cursor-pointer"
                        >
                          {m.rentCostGold.toLocaleString('tr-TR')}g
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Guild Barter Trades */}
              <div className="rounded-xl p-3.5 border border-emerald-500/30 bg-[#111c19]">
                <div className="flex items-center gap-2 mb-2">
                  <ArrowLeftRight className="w-4 h-4 text-emerald-400" />
                  <span className="text-sm font-bold text-stone-100">
                    Lonca İçi Malzeme Takası {player.guildName ? `(${player.guildName})` : ''}
                  </span>
                </div>
                {!player.guildId ? (
                  <p className="text-xs text-stone-400">Takas yapabilmek için önce V3 Hub &gt; Lonca sekmesinden bir loncaya katıl.</p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-end gap-2 mb-3 bg-black/30 p-2.5 rounded-lg">
                      <div>
                        <label className="block text-[10px] text-stone-400 mb-1">Verilen</label>
                        <select
                          value={offerMat}
                          onChange={(e) => setOfferMat(e.target.value as TradeMaterialKey)}
                          className="bg-[#172220] border border-white/10 rounded px-2 py-1 text-xs text-stone-200"
                        >
                          {TRADE_MATS.map((m) => (
                            <option key={m} value={m}>
                              {TRADE_MATERIAL_LABELS[m]} ({getMatQty(player, m)})
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        value={offerQty}
                        onChange={(e) => setOfferQty(Math.max(1, Number(e.target.value) || 1))}
                        className="w-16 bg-[#172220] border border-white/10 rounded px-2 py-1 text-xs text-stone-200 font-mono-tabular"
                      />
                      <span className="text-stone-400 text-xs pb-1">⇄</span>
                      <div>
                        <label className="block text-[10px] text-stone-400 mb-1">İstenen</label>
                        <select
                          value={askMat}
                          onChange={(e) => setAskMat(e.target.value as TradeMaterialKey)}
                          className="bg-[#172220] border border-white/10 rounded px-2 py-1 text-xs text-stone-200"
                        >
                          {TRADE_MATS.map((m) => (
                            <option key={m} value={m}>
                              {TRADE_MATERIAL_LABELS[m]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        value={askQty}
                        onChange={(e) => setAskQty(Math.max(1, Number(e.target.value) || 1))}
                        className="w-16 bg-[#172220] border border-white/10 rounded px-2 py-1 text-xs text-stone-200 font-mono-tabular"
                      />
                      <button
                        onClick={() => void handleCreateTrade()}
                        disabled={socialBusy}
                        className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        İlan Aç
                      </button>
                    </div>
                    <div className="space-y-1.5 sm:max-h-40 sm:overflow-y-auto">
                      {trades.filter((t) => t.status === 'open').length === 0 ? (
                        <p className="text-xs text-stone-500">Bu loncada açık takas ilanı yok.</p>
                      ) : (
                        trades
                          .filter((t) => t.status === 'open')
                          .map((t) => {
                            const isMine = myUid === t.sellerId;
                            return (
                              <div key={t.tradeId} className="flex items-center justify-between gap-2 px-2.5 py-2 rounded bg-black/35 text-xs">
                                <div>
                                  <span className="font-semibold text-stone-100">{t.sellerName}:</span>{' '}
                                  <span className="text-emerald-300 font-mono-tabular">
                                    {t.offerQty} {TRADE_MATERIAL_LABELS[t.offerMat]}
                                  </span>{' '}
                                  <span className="text-stone-400">karşılığı</span>{' '}
                                  <span className="text-amber-300 font-mono-tabular">
                                    {t.askQty} {TRADE_MATERIAL_LABELS[t.askMat]}
                                  </span>
                                </div>
                                {isMine ? (
                                  <button
                                    onClick={() => void handleCancelTrade(t)}
                                    className="px-2 py-1 rounded bg-rose-900/70 hover:bg-rose-800 text-rose-200 text-[11px] cursor-pointer"
                                  >
                                    İptal
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => void handleClaimTrade(t)}
                                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    Takas Et
                                  </button>
                                )}
                              </div>
                            );
                          })
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {tab === 'build' && (
            <div className="space-y-4">
              {/* Stat Presets */}
              <div className="rounded-xl p-3.5 border border-sky-500/30 bg-[#121926]">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-bold text-stone-100">Hazır Statü Şablonları</div>
                  <span className="text-xs font-mono-tabular text-sky-300">
                    Boş Puan: {player.statPoints}
                  </span>
                </div>
                <div className="grid sm:grid-cols-3 gap-2">
                  {STAT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      disabled={player.statPoints <= 0}
                      onClick={() => onApplyStatPreset(p.id)}
                      className="rounded-lg p-3 border border-white/10 bg-black/30 hover:bg-white/5 disabled:opacity-45 text-left transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-bold mb-1" style={{ color: p.color }}>
                        {p.name}
                      </div>
                      <div className="text-[11px] text-stone-400">{p.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Legacy Subclass Borrowing */}
              <div className="rounded-xl p-3.5 border border-amber-500/30 bg-[#171620]">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-bold text-stone-100">Alt-Sınıf (Miras Yeteneği)</div>
                  <span className={`text-[11px] font-semibold ${legacyUnlocked ? 'text-emerald-300' : 'text-amber-300'}`}>
                    {legacyUnlocked ? 'Açık' : 'Sv.99 veya Prestij 1 gerekli'}
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {ALL_HERO_CLASSES.filter((c) => c !== player.heroClass).map((cls) => {
                    const def = LEGACY_SKILL_DEFS[cls];
                    const active = player.legacyClassId === cls;
                    return (
                      <button
                        key={cls}
                        disabled={!legacyUnlocked}
                        onClick={() => onSelectLegacyClass(active ? null : cls)}
                        className={`rounded-lg p-2.5 border text-left transition-colors cursor-pointer disabled:opacity-45 ${
                          active
                            ? 'bg-amber-500/15 border-amber-400'
                            : 'bg-black/30 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs font-bold flex items-center justify-between">
                          <span style={{ color: def.color }}>{def.name}</span>
                          <span className="text-[10px] text-stone-400">{HERO_CLASSES[cls].name}</span>
                        </div>
                        <div className="text-[11px] text-stone-300 mt-1">{def.shortDesc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Transmog */}
              <div className="rounded-xl p-3.5 border border-fuchsia-500/30 bg-[#181222]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="text-sm font-bold text-stone-100 flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-fuchsia-400" />
                    Görünüm Değiştirme (Transmog)
                  </div>
                  <div className="flex gap-1">
                    {TRANSMOG_SLOTS.map((s) => (
                      <button
                        key={s.slot}
                        onClick={() => setTmSlot(s.slot)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          tmSlot === s.slot ? 'bg-fuchsia-600 text-white' : 'bg-white/5 text-stone-300'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
                {!equippedTmItem ? (
                  <p className="text-xs text-stone-400">Bu slotta takılı eşya yok.</p>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs bg-black/30 rounded-lg p-2">
                      <span className="text-stone-300">
                        Takılı: <strong className="text-stone-100">{equippedTmItem.transmogName || equippedTmItem.name}</strong>
                        {equippedTmItem.transmogName && (
                          <span className="text-stone-500"> (Aslı: {equippedTmItem.name})</span>
                        )}
                      </span>
                      {equippedTmItem.transmogName && (
                        <button
                          onClick={() => onApplyTransmog(tmSlot, null)}
                          className="text-[11px] px-2 py-0.5 rounded bg-stone-700 hover:bg-stone-600 text-stone-100 cursor-pointer"
                        >
                          Sıfırla
                        </button>
                      )}
                    </div>
                    {tmList.length === 0 ? (
                      <p className="text-xs text-stone-500">
                        Yeni eşyalar düştükçe görünümleri otomatik olarak Transmog koleksiyonuna eklenir.
                      </p>
                    ) : (
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:max-h-40 sm:overflow-y-auto">
                        {tmList.map((entry) => (
                          <button
                            key={entry.id}
                            onClick={() => onApplyTransmog(tmSlot, entry)}
                            className={`p-2 rounded-lg border text-left text-xs cursor-pointer ${
                              equippedTmItem.transmogId === entry.id
                                ? 'border-fuchsia-400 bg-fuchsia-500/15'
                                : 'border-white/10 bg-black/30 hover:bg-white/5'
                            }`}
                          >
                            <div className="font-bold truncate" style={{ color: entry.color }}>
                              {entry.name}
                            </div>
                            <div className="text-[10px] text-stone-400 uppercase">{entry.rarity}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'card' && (
            <div className="space-y-3 flex flex-col items-center">
              <div className="w-full max-w-[620px] rounded-xl overflow-hidden border border-amber-500/35 shadow-xl bg-black">
                <canvas ref={cardCanvasRef} width={620} height={380} className="w-full h-auto block" />
              </div>
              <button
                onClick={handleDownloadCard}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" /> PNG Olarak İndir
              </button>
            </div>
          )}

          {tab === 'auto' && (
            <div className="space-y-2.5">
              {[
                {
                  label: 'Otomatik Ultimate Kullan',
                  desc: 'Öfke barı %100 dolunca sınıf bitirici vuruşunu otomatik ateşler.',
                  checked: player.autoUltimate ?? true,
                  onToggle: () => onUpdateAutoRulesV5({ autoUltimate: !(player.autoUltimate ?? true) }),
                },
                {
                  label: 'Ses Efektleri (Kılıç, Kritik, Stagger, Ultimate, Sandık)',
                  desc: 'Oyun içi tüm Web Audio ses efektlerini açar veya kapatır.',
                  checked: player.soundEnabled,
                  onToggle: () => onUpdateAutoRulesV5({ soundEnabled: !player.soundEnabled }),
                  icon: player.soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-stone-500" />,
                },
                {
                  label: 'Otomatik Taş Birleştirme',
                  desc: 'Belirli aralıklarla aynı tür/seviyedeki 3 taşı otomatik birleştirir.',
                  checked: ar?.autoFuseStones ?? false,
                  onToggle: () => onUpdateAutoRulesV5({ autoFuseStones: !(ar?.autoFuseStones ?? false) }),
                },
                {
                  label: 'Otomatik Güvenli Parlatma',
                  desc: 'Yeterli toz/altın birikince takılı eşyaların parlatmasını otomatik dener.',
                  checked: ar?.autoPolishGear ?? false,
                  onToggle: () => onUpdateAutoRulesV5({ autoPolishGear: !(ar?.autoPolishGear ?? false) }),
                },
                {
                  label: "Boss'ta Zorlanırsan Bir Önceki Katta Farm Yap",
                  desc: 'Boss savaşında yenilirsen bir alt kata iner ve güçlenene kadar orada kasılır.',
                  checked: ar?.farmPrevFloorOnBossFail ?? false,
                  onToggle: () =>
                    onUpdateAutoRulesV5({ farmPrevFloorOnBossFail: !(ar?.farmPrevFloorOnBossFail ?? false) }),
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl p-3 border border-white/10 bg-[#141b28] flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-stone-100 flex items-center gap-1.5">
                      {item.icon}
                      {item.label}
                    </div>
                    <div className="text-[11px] text-stone-400">{item.desc}</div>
                  </div>
                  <button
                    onClick={item.onToggle}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer ${
                      item.checked
                        ? 'bg-emerald-600/25 border border-emerald-500/50 text-emerald-300'
                        : 'bg-stone-800 border border-white/10 text-stone-400'
                    }`}
                  >
                    {item.checked ? 'Açık' : 'Kapalı'}
                  </button>
                </div>
              ))}

              <div className="rounded-xl p-3 border border-white/10 bg-[#141b28] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-stone-100">Can Düşünce Güvenli Geri Çekilme</div>
                  <div className="text-[11px] text-stone-400">
                    Canın belirlenen yüzdenin altına düşerse bir alt kata çekilip nefes alır.
                  </div>
                </div>
                <select
                  value={ar?.retreatLowHpPct ?? 0}
                  onChange={(e) => onUpdateAutoRulesV5({ retreatLowHpPct: Number(e.target.value) })}
                  className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-stone-200 font-mono-tabular"
                >
                  <option value={0}>Kapalı</option>
                  <option value={20}>%20 altı</option>
                  <option value={25}>%25 altı</option>
                  <option value={30}>%30 altı</option>
                  <option value={40}>%40 altı</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

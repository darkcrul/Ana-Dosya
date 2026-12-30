import React, { useState } from 'react';
import { arePanelDataPropsEqual } from '../utils/panelMemo';
import { InfoTogglePanel } from './InfoTogglePanel';
import { InfoTopicId } from '../data/gameEncyclopedia';
import { Award, Crown, Infinity as InfinityIcon, Plus, RotateCcw, ShieldAlert, Sparkles } from 'lucide-react';
import { getDifficultyLabel } from '../data/dungeon';
import { getCharacterPrestigeBadge, getPrestigeBadge } from '../data/itemsAndStones';
import { AstralLevels, ComputedStats, PlayerProgress } from '../types/game';
import {
  ASTRAL_UPGRADES_META,
  getAstralUpgradeCost,
  getPrestigeDifficultyTier,
  MAX_LEVEL,
} from '../utils/statsEngine';

import {
  canReawakenWorld,
  computeReawakeningBonuses,
  ensureReawakeningState,
  getBossSlayerCombatBonuses,
  getReawakeningNodeCost,
  getReawakeningPassivePerMin,
  getReawakeningShardGain,
  REAWAKENING_NODES,
  ReawakeningNodeId,
} from '../data/reawakening';
import {
  BOSS_SLAYER_NODES,
  BOSS_SLAYER_SHOP_ITEMS,
  BossSlayerNodeId,
  BossSlayerShopItemId,
  getBossSlayerNodeCost,
} from '../data/bossSlayerShop';
import { formatBigNum } from '../data/v5Systems';

interface PrestigePanelProps {
  player: PlayerProgress;
  stats: ComputedStats;
  floor100Cleared: boolean;
  onTriggerPrestige: () => void;
  onTriggerCharPrestige: () => void;
  onUpgradeAstral: (key: keyof AstralLevels, max?: boolean) => void;
  onReawakenWorld?: () => void;
  onUpgradeReawakeningNode?: (nodeId: ReawakeningNodeId) => void;
  onOpenBossSlayerModal?: () => void;
  onUpgradeBossSlayerNode?: (nodeId: BossSlayerNodeId) => void;
  onBuyBossSlayerShopItem?: (itemId: BossSlayerShopItemId) => void;
}

export const PrestigePanel: React.FC<PrestigePanelProps> = React.memo(({
  player,
  stats,
  floor100Cleared,
  onTriggerPrestige,
  onTriggerCharPrestige,
  onUpgradeAstral,
  onReawakenWorld,
  onUpgradeReawakeningNode,
  onOpenBossSlayerModal,
  onUpgradeBossSlayerNode,
  onBuyBossSlayerShopItem,
}) => {
  const [subTab, setSubTab] = useState<'dungeon' | 'character' | 'astral' | 'reawaken' | 'slayer'>('dungeon');
  const [confirmReset, setConfirmReset] = useState(false);
  const rw = ensureReawakeningState(player);
  const bsLevel = player.bossSlayerLevel ?? 0;
  const bsPoints = player.bossSlayerPoints ?? 0;
  const bsNodes = player.bossSlayerNodes ?? {};
  const bsCombat = getBossSlayerCombatBonuses(bsLevel);
  const rwBonuses = computeReawakeningBonuses(rw, bsLevel);
  const rwPassive = getReawakeningPassivePerMin(rw, bsLevel);
  const rwReady = canReawakenWorld(player);
  const rwGain = getReawakeningShardGain(player);
  const pTier = getPrestigeDifficultyTier(player.prestige, player.charPrestige ?? 0);
  const highestPrestige = Math.max(player.prestige, player.charPrestige ?? 0);
  const nextTierAt = (pTier.tier + 1) * 10;
  const remainingForNextTier = nextTierAt - highestPrestige;
  const astralEssence = player.astralEssence ?? 0;
  const astralLevels = player.astralLevels ?? { damage: 0, hp: 0, critDmg: 0, fortune: 0 };

  const nextPrestige = player.prestige + 1;
  const nextBadge = getPrestigeBadge(nextPrestige);

  const charPrestige = player.charPrestige ?? 0;
  const charBadges = player.charBadges ?? [];
  const nextCharPrestige = charPrestige + 1;
  const nextCharBadge = getCharacterPrestigeBadge(nextCharPrestige);
  const canCharPrestige = player.level >= MAX_LEVEL;

  return (
    <div className="space-y-2.5 sm:space-y-4">
      {/* Prestige Tier Difficulty Banner (Every 10 Prestiges!) */}
      <div className="bg-[#11151d] border border-purple-500/30 rounded-lg px-2.5 sm:px-3.5 py-2 flex flex-wrap items-center justify-between gap-1.5 text-[11px] sm:text-xs">
        <div className="min-w-0">
          <span className="font-semibold text-purple-300">
            Prestij T{pTier.tier}
          </span>
          <span className="text-stone-400 ml-1.5 font-mono-tabular">
            Can x{pTier.hpMult} · Hsr x{pTier.atkMult} · Ödül x{pTier.rewardMult}
          </span>
        </div>
        <span className="text-[10px] sm:text-[11px] font-mono-tabular text-amber-300">
          Sonraki: {nextTierAt} ({remainingForNextTier})
        </span>
      </div>

      {/* Segmented Sub-Tab Switcher — single compact row on mobile */}
      <div className="flex overflow-x-auto no-scrollbar sm:grid sm:grid-cols-5 gap-1 p-1 bg-[#11151d] rounded-lg border border-white/10">
        <button
          onClick={() => setSubTab('dungeon')}
          className={`shrink-0 flex-1 min-w-fit min-h-[34px] px-2.5 rounded-md text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'dungeon'
              ? 'bg-amber-600 text-stone-950'
              : 'text-stone-300 hover:bg-[#1a202d]'
          }`}
        >
          Zindan ({player.prestige})
        </button>
        <button
          onClick={() => setSubTab('character')}
          className={`shrink-0 flex-1 min-w-fit min-h-[34px] px-2.5 rounded-md text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'character'
              ? 'bg-sky-500 text-stone-950'
              : 'text-stone-300 hover:bg-[#1a202d]'
          }`}
        >
          Karakter ({charPrestige})
        </button>
        <button
          onClick={() => setSubTab('astral')}
          className={`shrink-0 flex-1 min-w-fit min-h-[34px] px-2.5 rounded-md text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'astral'
              ? 'bg-purple-500 text-stone-950'
              : 'text-stone-300 hover:bg-[#1a202d]'
          }`}
        >
          Sonsuz ({astralEssence})
        </button>
        <button
          onClick={() => setSubTab('reawaken')}
          className={`shrink-0 flex-1 min-w-fit min-h-[34px] px-2.5 rounded-md text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'reawaken'
              ? 'bg-rose-500 text-stone-950'
              : rwReady
              ? 'text-rose-200 bg-rose-950/35 hover:bg-rose-950/55 border border-rose-500/40'
              : 'text-stone-300 hover:bg-[#1a202d]'
          }`}
        >
          Uyanış ★{rw.level}
        </button>
        <button
          onClick={() => setSubTab('slayer')}
          className={`shrink-0 flex-1 min-w-fit min-h-[34px] px-2.5 rounded-md text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
            subTab === 'slayer'
              ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-stone-950'
              : bsPoints > 0 || player.k150BossDefeated
              ? 'text-amber-200 bg-amber-950/40 hover:bg-amber-950/60 border border-amber-400/50'
              : 'text-stone-300 hover:bg-[#1a202d]'
          }`}
        >
          Katili {bsLevel > 0 ? `(${bsLevel})` : ''}{bsPoints > 0 ? ` · ${bsPoints}P` : ''}
        </button>
      </div>

      {subTab !== 'reawaken' && (
        <InfoTogglePanel
          topicId={
            (
              {
                dungeon: 'prestige_dungeon',
                character: 'prestige_character',
                astral: 'prestige_astral',
              } as Record<string, InfoTopicId>
            )[subTab]
          }
        />
      )}

      {/* TAB 1: Zindan Prestiji (Kat 100) */}
      {subTab === 'dungeon' && (
        <div className="space-y-4">
          <div className="bg-[#11151d] border border-amber-500/35 rounded-xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-amber-400 font-medium">
                  100. Kat Zindan Prestiji · Ekonomi & Güç
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-stone-100 mt-0.5">
                  Zindan Prestiji {player.prestige} · {getDifficultyLabel(player.prestige)}
                </h3>
              </div>
              <div className="text-right font-mono-tabular text-xs">
                <div className="text-stone-400">En Yüksek Kat</div>
                <div className="text-base sm:text-lg font-bold text-amber-400">{player.highestFloor} / 100</div>
              </div>
            </div>

            <p className="text-xs text-stone-300 leading-relaxed">
              100. Kat Bossu <span className="text-amber-300 font-semibold">İmparator Malakor</span>'u yendikten sonra yeni zorluk modunu açarsın. Seviye, kat, altın, ekipman ve yetenekler sıfırlanır; ancak{' '}
              <span className="text-emerald-300 font-semibold">üretim malzemelerin, tüm taşların (ekipmanlara takılı taşlar dahil), Tılsımların, Şebnemlerin</span>, Karakter Prestijin ve kalıcı rozetlerin korunur!
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="bg-[#161b26] border border-white/10 rounded-lg p-3 space-y-1.5 text-xs">
                <div className="font-semibold text-stone-200">Mevcut Zindan Bonusların</div>
                <div className="font-mono-tabular text-emerald-400">
                  +{player.prestige * 30}% Tüm Hasar · +{player.prestige * 25}% Maks. Can
                </div>
                <div className="font-mono-tabular text-purple-300">
                  Taş EXP & Altın Çarpanı: x{stats.prestigeBonusMultiplier.toFixed(1)}
                </div>
                <div className="font-mono-tabular text-amber-300">
                  Başlangıç Statü Bonusu: +{player.prestige * 4} Tüm Statüler
                </div>
              </div>

              <div className="bg-[#161b26] border border-amber-500/30 rounded-lg p-3 space-y-1.5 text-xs">
                <div className="font-semibold text-amber-300">
                  Zindan Prestiji {nextPrestige} ile Açılacaklar
                </div>
                <div className="font-mono-tabular text-stone-200">
                  +{nextPrestige * 30}% Tüm Hasar · +{nextPrestige * 25}% Maks. Can
                </div>
                <div className="font-mono-tabular text-purple-300">
                  Taş EXP & Altın Çarpanı: x{(1 + nextPrestige * 0.5).toFixed(1)}
                </div>
                <div className="text-amber-300">
                  Rozet: {nextBadge.name} · Mod: {getDifficultyLabel(nextPrestige)}
                </div>
              </div>
            </div>

            <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              {!floor100Cleared ? (
                <div className="flex items-center gap-2 text-xs text-stone-400">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    Zindan Prestiji için 100. Kat Bossunu ({100 - player.highestFloor} kat kaldı) yenmelisin.
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-emerald-400">
                  <Crown className="w-4 h-4 shrink-0" />
                  <span>100. Kat fethedildi! Malzemelerin ve taşların korunarak yükseleceksin.</span>
                </div>
              )}

              <button
                onClick={onTriggerPrestige}
                disabled={!floor100Cleared}
                className="w-full sm:w-auto px-5 min-h-[46px] rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Zindan Prestiji {nextPrestige}
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-display text-sm font-bold text-stone-100 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              Zindan Prestij Rozetleri ({player.badges.length})
            </h4>
            {player.badges.length === 0 ? (
              <div className="bg-[#11151d] border border-white/10 rounded-lg p-5 text-center text-xs text-stone-400">
                Henüz Zindan Prestij Rozeti kazanılmadı.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {player.badges.map((badge) => (
                  <div
                    key={badge.level}
                    className="bg-[#11151d] border border-white/10 rounded-lg p-3 flex items-center gap-3"
                  >
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center border border-white/15 bg-[#181e2b] shrink-0"
                      style={{ color: badge.accentColor }}
                    >
                      <Crown className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate" style={{ color: badge.accentColor }}>
                        ZP{badge.level} · {badge.name}
                      </div>
                      <div className="text-[11px] text-stone-300">{badge.title}</div>
                      <div className="text-[10px] text-stone-400 font-mono-tabular mt-0.5 truncate">
                        {badge.bonusSummary}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Karakter Prestiji (Sv. 99) */}
      {subTab === 'character' && (
        <div className="space-y-4">
          <div className="bg-[#11151d] border border-sky-500/35 rounded-xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-sky-400 font-medium">
                  Seviye 99 Karakter Prestiji · Ustalık, Hız & Ganimet
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-stone-100 mt-0.5">
                  Karakter Prestiji {charPrestige}
                </h3>
              </div>
              <div className="text-right font-mono-tabular text-xs">
                <div className="text-stone-400">Karakter Seviyesi</div>
                <div className="text-base sm:text-lg font-bold text-sky-400">
                  {player.level} / {MAX_LEVEL}
                </div>
              </div>
            </div>

            <p className="text-xs text-stone-300 leading-relaxed">
              Karakterin <span className="text-sky-300 font-semibold">Seviye 99</span>'a ulaştığında Zindan Prestijinden tamamen bağımsız olarak yükselirsin. Seviyen 1'e döner; statü ve yetenek puanların sıfırlanır (seviye şartı nedeniyle kuşanılan yüksek eşyalar çantana taşınır).{' '}
              <span className="text-emerald-300 font-semibold">Zindan katın, altının, malzemelerin, taşların ve Zindan Prestijin tamamen korunur.</span>
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="bg-[#161b26] border border-white/10 rounded-lg p-3 space-y-1.5 text-xs">
                <div className="font-semibold text-stone-200">Mevcut Karakter Bonusların</div>
                <div className="font-mono-tabular text-sky-300">
                  +{charPrestige * 10}% Yetenek Hasarı · +{charPrestige * 4}% Saldırı Hızı
                </div>
                <div className="font-mono-tabular text-rose-300">
                  +{(charPrestige * 2.5).toFixed(1)}% Kritik Şansı · +{charPrestige * 12}% Kritik Hasar
                </div>
                <div className="font-mono-tabular text-amber-300">
                  +{charPrestige * 15}% Eşya Düşürme Şansı
                </div>
              </div>

              <div className="bg-[#161b26] border border-sky-500/30 rounded-lg p-3 space-y-1.5 text-xs">
                <div className="font-semibold text-sky-300">
                  Karakter Prestiji {nextCharPrestige} ile Açılacaklar
                </div>
                <div className="font-mono-tabular text-stone-200">
                  +{nextCharPrestige * 10}% Yetenek Hasarı · +{nextCharPrestige * 4}% Saldırı Hızı
                </div>
                <div className="font-mono-tabular text-rose-300">
                  +{(nextCharPrestige * 2.5).toFixed(1)}% Kritik Şansı · +{nextCharPrestige * 12}% Kritik Hasar
                </div>
                <div className="text-sky-300">
                  +{nextCharPrestige * 15}% Eşya Düşürme · Rozet: {nextCharBadge.name}
                </div>
              </div>
            </div>

            <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              {!canCharPrestige ? (
                <div className="flex items-center gap-2 text-xs text-stone-400">
                  <ShieldAlert className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>
                    Karakter Prestiji için Seviye {MAX_LEVEL}'a ulaşman gerekir ({MAX_LEVEL - player.level} seviye kaldı).
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-emerald-400">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Seviye 99 tamamlandı! Karakter Prestiji hazır.</span>
                </div>
              )}

              <button
                onClick={onTriggerCharPrestige}
                disabled={!canCharPrestige}
                className="w-full sm:w-auto px-5 min-h-[46px] rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Karakter Prestiji {nextCharPrestige}
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-display text-sm font-bold text-stone-100 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-sky-400" />
              Karakter Prestij Rozetleri ({charBadges.length})
            </h4>
            {charBadges.length === 0 ? (
              <div className="bg-[#11151d] border border-white/10 rounded-lg p-5 text-center text-xs text-stone-400">
                Henüz Karakter Prestij Rozeti kazanılmadı. Seviye 99'a ulaştığında ilk rozetini alabilirsin.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {charBadges.map((badge) => (
                  <div
                    key={badge.level}
                    className="bg-[#11151d] border border-white/10 rounded-lg p-3 flex items-center gap-3"
                  >
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center border border-white/15 bg-[#181e2b] shrink-0"
                      style={{ color: badge.accentColor }}
                    >
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate" style={{ color: badge.accentColor }}>
                        KP{badge.level} · {badge.name}
                      </div>
                      <div className="text-[11px] text-stone-300">{badge.title}</div>
                      <div className="text-[10px] text-stone-400 font-mono-tabular mt-0.5 truncate">
                        {badge.bonusSummary}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Sonsuz Güç (Infinite Astral Power Scaling) */}
      {subTab === 'astral' && (
        <div className="space-y-4">
          <div className="bg-[#11151d] border border-purple-500/35 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs text-purple-400 font-medium">
                  Sınırsız Büyüme · Her 10 Prestijde Zorluk Arttıkça Güçlen
                </div>
                <h3 className="font-display text-lg font-bold text-stone-100 flex items-center gap-2 mt-0.5">
                  <InfinityIcon className="w-5 h-5 text-purple-400" />
                  Astral Güç Yükseltmeleri
                </h3>
              </div>
              <div className="text-right font-mono-tabular">
                <div className="text-[11px] text-stone-400">Kader Özü</div>
                <div className="text-xl font-bold text-purple-300">{astralEssence}</div>
              </div>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              Her <span className="text-amber-300 font-semibold">Zindan Prestiji (+5 Öz)</span>, her{' '}
              <span className="text-sky-300 font-semibold">Karakter Prestiji (+3 Öz)</span> ve T1+ kademede her Boss zaferi (+1 Öz) ile Kader Özü kazanırsın. Bu yükseltmelerin seviye sınırı yoktur ve prestijlerde asla sıfırlanmaz!
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(Object.keys(ASTRAL_UPGRADES_META) as Array<keyof AstralLevels>).map((key) => {
              const meta = ASTRAL_UPGRADES_META[key];
              const lv = astralLevels[key] ?? 0;
              const cost = getAstralUpgradeCost(key, lv);
              const canBuy = astralEssence >= cost;
              return (
                <div
                  key={key}
                  className="bg-[#11151d] border border-white/10 rounded-lg p-3.5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold" style={{ color: meta.color }}>
                        {meta.label}
                      </span>
                      <span className="text-xs font-mono-tabular text-stone-300">Sv.{lv}</span>
                    </div>
                    <p className="text-[11px] text-stone-400 mt-1 leading-snug">{meta.desc}</p>
                    <div className="text-xs font-mono-tabular text-emerald-400 mt-1.5">
                      +%{lv * meta.stepPct} → +%{(lv + 1) * meta.stepPct}
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => onUpgradeAstral(key)}
                      disabled={!canBuy}
                      className="flex-1 min-h-[40px] rounded-md bg-purple-600/30 hover:bg-purple-600/45 disabled:bg-[#1e2433] disabled:text-stone-500 border border-purple-500/40 text-purple-100 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      +1 ({cost} Öz)
                    </button>
                    <button
                      onClick={() => onUpgradeAstral(key, true)}
                      disabled={!canBuy}
                      className="min-h-[40px] px-3.5 rounded-md bg-purple-600 hover:bg-purple-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-white font-bold text-xs cursor-pointer"
                    >
                      MAKS
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: YENİDEN UYANIŞ (Dünyayı Değiştiren Tam Sıfırlama Sistemi) */}
      {subTab === 'reawaken' && (
        <div className="space-y-4">
          <div className="bg-[#16101b] border border-rose-500/45 rounded-xl p-4 space-y-3">
            {/* Boss Katili (K150 Full Reset) Goal & Status */}
            <div className="rounded-lg bg-gradient-to-r from-rose-950/60 via-[#1a1019] to-amber-950/40 border border-amber-400/35 p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="min-w-0">
                <div className="font-display font-bold text-amber-200 flex items-center gap-1.5">
                  👑 {bsLevel > 0 ? `Boss Katili ${bsLevel}` : 'Hedef: K150 Efsanevi Bossu'}
                </div>
                <div className="text-[11px] text-stone-300 mt-0.5">
                  {bsLevel > 0 ? (
                    <>
                      Dünya Çarpanı <strong className="text-rose-300">{bsCombat.worldMultLabel}</strong> · Tüm Statlar{' '}
                      <strong className="text-emerald-300">×{formatBigNum(Math.round(bsCombat.allStatsMult * 10) / 10)}</strong> · +%
                      {bsCombat.bossDamagePct} Boss Hasarı · +%{bsCombat.expBonusPct} EXP
                    </>
                  ) : (
                    <>
                      <strong className="text-stone-100">K60 Saf Beyaz</strong> (10 efsun · 8 taş · ×5) →{' '}
                      <strong className="text-pink-300">K120 Ezeli</strong> (12 efsun · 10 taş · ×5) →{' '}
                      <strong className="text-amber-300">K150 Boss Katili Sıfırlaması</strong>
                    </>
                  )}
                </div>
              </div>
              {player.k150BossDefeated && onOpenBossSlayerModal && (
                <button
                  onClick={onOpenBossSlayerModal}
                  className="min-h-[36px] px-3 rounded-lg bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-stone-950 font-bold text-[11px] cursor-pointer shrink-0"
                >
                  Boss Katili {bsLevel + 1} Ol!
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-rose-300">
                  Yeniden Uyanış · Dünyayı Yeniden Yarat
                </div>
                <h3 className="font-display text-lg font-bold text-stone-100">
                  Uyanış Seviyesi ★{rw.level}
                </h3>
                <p className="text-[11px] text-stone-400 mt-0.5 max-w-xl">
                  Zindan Prestiji 1 ve Karakter Prestiji 1 olduktan sonra tüm ilerlemeni (prestij seviyelerin dahil) sıfırlayıp
                  <strong className="text-amber-300"> dünyayı kalıcı olarak güçlendirirsin</strong> — tüm bonuslar ve pasif üretim her uyanışta katlanarak büyür!
                </p>
              </div>
              <div className="text-right font-mono-tabular">
                <div className="text-xs text-stone-400">Uyanış Parçası</div>
                <div className="text-xl font-bold text-rose-300">{rw.shards}</div>
              </div>
            </div>

            {/* Active World Bonuses */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono-tabular">
              <div className="rounded-lg bg-black/35 border border-white/10 p-2">
                <div className="text-stone-400 text-[10px]">Tüm Materyaller</div>
                <div className="text-amber-300 font-bold">
                  ×{rwBonuses.matDropMult >= 100 ? formatBigNum(Math.round(rwBonuses.matDropMult)) : rwBonuses.matDropMult.toFixed(2)}
                </div>
              </div>
              <div className="rounded-lg bg-black/35 border border-white/10 p-2">
                <div className="text-stone-400 text-[10px]">Nadirlik Şansı</div>
                <div className="text-fuchsia-300 font-bold">+%{formatBigNum(rwBonuses.rarityShiftPct)}</div>
              </div>
              <div className="rounded-lg bg-black/35 border border-white/10 p-2">
                <div className="text-stone-400 text-[10px]">Doğuştan Eşya Gücü</div>
                <div className="text-sky-300 font-bold">+%{formatBigNum(rwBonuses.itemPowerBonusPct)}</div>
              </div>
              <div className="rounded-lg bg-black/35 border border-white/10 p-2">
                <div className="text-stone-400 text-[10px]">Boss & Metin Çarpanı</div>
                <div className="text-rose-300 font-bold">
                  ×{rwBonuses.bossMetinMult >= 100 ? formatBigNum(Math.round(rwBonuses.bossMetinMult)) : rwBonuses.bossMetinMult.toFixed(2)}
                </div>
              </div>
            </div>

            {/* Unlock checklist & Two-step Reset Button */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular">
              <span
                className={`px-2 py-0.5 rounded border ${
                  player.prestige >= 1
                    ? 'bg-emerald-950/50 border-emerald-400/50 text-emerald-200'
                    : 'bg-black/30 border-white/10 text-stone-400'
                }`}
              >
                Zindan Prestiji: {player.prestige}/1
              </span>
              <span
                className={`px-2 py-0.5 rounded border ${
                  charPrestige >= 1
                    ? 'bg-emerald-950/50 border-emerald-400/50 text-emerald-200'
                    : 'bg-black/30 border-white/10 text-stone-400'
                }`}
              >
                Karakter Prestiji: {charPrestige}/1
              </span>
              {rwReady && (
                <span className="text-amber-300 font-semibold">
                  Kazanılacak: +{rwGain} Uyanış Parçası & +1 Uyanış ★
                </span>
              )}
            </div>

            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                disabled={!rwReady || !onReawakenWorld}
                className="w-full min-h-[46px] rounded-lg bg-rose-600 hover:bg-rose-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {rwReady
                  ? `Yeniden Uyanış Yap (★${rw.level} → ★${rw.level + 1} · +${rwGain} Parça)`
                  : 'Şart: Zindan Prestiji 1 ve Karakter Prestiji 1'}
              </button>
            ) : (
              <div className="rounded-lg bg-rose-950/60 border border-rose-400/60 p-3 space-y-2">
                <div className="text-xs font-bold text-rose-200 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  Dikkat: Seviye, Kat, Eşyalar, Altın, Materyaller, Tılsım/Şebnem, Kuşak, Cor, Zindan Prestiji ve Karakter Prestiji SIFIRLANIR!
                </div>
                <div className="text-[11px] text-emerald-200">
                  Korunanlar: Yeniden Uyanış (★{rw.level + 1}), +{rwGain} Uyanış Parçası, tüm Dünya Düğümleri ve ayarların.
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[40px] rounded-md bg-[#1d2330] hover:bg-[#2a3345] text-stone-200 text-xs font-semibold cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    onClick={() => {
                      setConfirmReset(false);
                      onReawakenWorld?.();
                    }}
                    className="min-h-[40px] rounded-md bg-rose-500 hover:bg-rose-400 text-stone-950 text-xs font-bold cursor-pointer"
                  >
                    Evet, Dünyayı Sıfırla & Uyan!
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Passive Material Flow per Minute */}
          <div className="bg-[#11151d] border border-emerald-500/30 rounded-xl p-3.5 space-y-2">
            <div className="text-xs font-bold text-emerald-300">
              Pasif Dünya Akışı (Dakika Başı Otomatik Üretilen Materyaller)
            </div>
            {rw.level <= 0 && bsLevel <= 0 ? (
              <div className="text-[11px] text-stone-400">
                İlk Yeniden Uyanış&apos;tan itibaren oyun açıkken tüm gerekli materyaller her 10 saniyede bir otomatik olarak hesabına akar.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 font-mono-tabular text-[11px]">
                <span className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-amber-300">+{formatBigNum(rwPassive.gold)} Altın/dk</span>
                <span className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-stone-200">+{formatBigNum(rwPassive.ironOre)} Demir/dk</span>
                <span className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-orange-200">+{formatBigNum(rwPassive.shadowLeather)} Deri/dk</span>
                <span className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-sky-300">+{formatBigNum(rwPassive.arcaneDust)} Öz/dk</span>
                <span className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-amber-200">+{formatBigNum(rwPassive.enchantPowder)} Toz/dk</span>
                <span className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-rose-300">+{formatBigNum(rwPassive.ancientFragment)} Kadim/dk</span>
                <span className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-emerald-300">+{formatBigNum(rwPassive.corDraconis)} Cor/dk</span>
                <span className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-lime-300">+{formatBigNum(rwPassive.bioExtract)} Özüt/dk</span>
                <span className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-orange-300">+{formatBigNum(rwPassive.monsterStones)} MS/dk</span>
                <span className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-purple-300">+{formatBigNum(rwPassive.astralEssence)} Kader/dk</span>
                <span className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-fuchsia-300">+{formatBigNum(rwPassive.soulEssence)} Ruh/dk</span>
              </div>
            )}
          </div>

          {/* 6 Permanent World-Altering Nodes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {REAWAKENING_NODES.map((node) => {
              const lv = rw.nodes[node.id] ?? 0;
              const isMax = lv >= node.maxLevel;
              const cost = getReawakeningNodeCost(node, lv);
              const canBuy = !isMax && rw.shards >= cost;
              return (
                <div
                  key={node.id}
                  className="bg-[#11151d] border border-white/10 rounded-lg p-3 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold" style={{ color: node.color }}>
                        {node.name}
                      </span>
                      <span className="text-[11px] font-mono-tabular text-stone-300">
                        Sv.{lv}/{node.maxLevel}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-400 mt-1">{node.desc}</p>
                    <div className="text-[11px] font-mono-tabular text-emerald-300 mt-1">
                      {node.perLevelText} / sv
                    </div>
                  </div>
                  <button
                    onClick={() => onUpgradeReawakeningNode?.(node.id)}
                    disabled={!canBuy || !onUpgradeReawakeningNode}
                    className="min-h-[36px] rounded-md bg-rose-600/25 hover:bg-rose-600/40 disabled:bg-[#1e2433] disabled:text-stone-500 border border-rose-400/45 text-rose-100 text-xs font-bold cursor-pointer"
                  >
                    {isMax ? 'MAKS' : `Yükselt (${cost} Parça)`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: BOSS KATİLİ — Kalıcı Yıldız Ağacı & Özel Mağaza */}
      {subTab === 'slayer' && (
        <div className="space-y-3 sm:space-y-4">
          <div className="bg-gradient-to-br from-[#1f1018] via-[#13111c] to-[#1a150e] border border-amber-400/45 rounded-xl p-3 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  👑 Boss Katili {bsLevel > 0 ? `Rütbe ${bsLevel}` : '· Kilitli (K150 Bossu)'}
                </div>
                <p className="text-[11px] text-stone-300 mt-0.5 max-w-xl">
                  Her Boss Katili sıfırlamasında kalıcı <strong className="text-amber-300">Katili Puanı</strong> kazanırsın.
                  Bu ağaçtaki ve mağazadaki tüm güçlendirmeler <strong className="text-emerald-300">hiçbir sıfırlamada kaybolmaz!</strong>
                </p>
              </div>
              <div className="text-right font-mono-tabular shrink-0">
                <div className="text-[10px] text-stone-400">Katili Puanı</div>
                <div className="text-xl font-bold text-amber-300">{bsPoints}P</div>
              </div>
            </div>
            {player.k150BossDefeated && onOpenBossSlayerModal && (
              <button
                type="button"
                onClick={onOpenBossSlayerModal}
                className="w-full min-h-[38px] rounded-lg bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
              >
                👑 Boss Katili {bsLevel + 1} Sıfırlamasını Aç (+{2 + bsLevel + 1}P Kazan)
              </button>
            )}
          </div>

          {/* 6 Permanent Star Tree Nodes */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-amber-200 px-0.5">
              Kalıcı Yıldız Ağacı
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BOSS_SLAYER_NODES.map((node) => {
                const lv = bsNodes[node.id] ?? 0;
                const isMax = lv >= node.maxLevel;
                const cost = getBossSlayerNodeCost(node, lv);
                const canBuy = !isMax && bsPoints >= cost;
                return (
                  <div
                    key={node.id}
                    className="bg-[#11151d] border border-white/10 rounded-lg p-2.5 sm:p-3 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold" style={{ color: node.color }}>
                          {node.name}
                        </span>
                        <span className="text-[11px] font-mono-tabular text-stone-300">
                          Sv.{lv}/{node.maxLevel}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-400 mt-1 leading-snug">{node.desc}</p>
                      <div className="text-[10px] font-mono-tabular text-emerald-300 mt-1">
                        {node.perLevelLabel} / sv
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUpgradeBossSlayerNode?.(node.id)}
                      disabled={!canBuy || !onUpgradeBossSlayerNode}
                      className="min-h-[34px] rounded-md bg-amber-500/20 hover:bg-amber-500/35 disabled:bg-[#1e2433] disabled:text-stone-500 border border-amber-400/45 text-amber-100 text-xs font-bold cursor-pointer"
                    >
                      {isMax ? 'MAKS' : `Yükselt (${cost}P)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5 Special Shop Packs */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-rose-200 px-0.5">
              Boss Katili Özel Mağazası
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BOSS_SLAYER_SHOP_ITEMS.map((pack) => {
                const unlocked = bsLevel >= pack.minRank;
                const canBuy = unlocked && bsPoints >= pack.costPoints;
                return (
                  <div
                    key={pack.id}
                    className="bg-[#12131c] border border-white/10 rounded-lg p-2.5 sm:p-3 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold" style={{ color: pack.color }}>
                          {pack.name}
                        </span>
                        <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200">
                          {pack.costPoints}P
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-400 mt-1 leading-snug">{pack.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onBuyBossSlayerShopItem?.(pack.id)}
                      disabled={!canBuy || !onBuyBossSlayerShopItem}
                      className="min-h-[34px] rounded-md bg-rose-500/25 hover:bg-rose-500/40 disabled:bg-[#1e2433] disabled:text-stone-500 border border-rose-400/45 text-rose-100 text-xs font-bold cursor-pointer"
                    >
                      {!unlocked ? `Boss Katili ${pack.minRank} Gerekli` : `Satın Al (${pack.costPoints}P)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}, arePanelDataPropsEqual);

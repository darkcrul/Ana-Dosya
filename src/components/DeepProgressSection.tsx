import React, { useEffect, useState } from 'react';
import { InfoTogglePanel } from './InfoTogglePanel';
import { InfoTopicId } from '../data/gameEncyclopedia';
import {
  BookOpen,
  Crown,
  Flame,
  Lock,
  Plus,
  Skull,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  BESTIARY_BOSS_MILESTONES,
  BESTIARY_NORMAL_MILESTONES,
  computeConstellationBonuses,
  CONSTELLATION_NODES,
  CURSE_DEFS,
  CURSE_ORDER,
  getBestiaryBonuses,
  getBestiaryStars,
  getSubclassesForHero,
  isBestiaryBossName,
  RELIC_DEFS,
  RELIC_ORDER,
  SUBCLASS_DEFS,
  SUBCLASS_SWITCH_GOLD,
  SUBCLASS_UNLOCK_LEVEL,
} from '../data/deepSystems';
import {
  computeTacticMods,
  evaluateTitleUnlocked,
  getMaxActiveTactics,
  TACTIC_DEFS,
  TACTIC_ORDER,
  TITLE_DEFS,
  TITLE_ORDER,
} from '../data/grandSystems';
import {
  ConstellationNodeId,
  CurseId,
  PlayerProgress,
  SubclassId,
  TacticId,
  TitleId,
} from '../types/game';

interface DeepProgressSectionProps {
  player: PlayerProgress;
  onSelectSubclass: (id: SubclassId) => void;
  onUpgradeConstellation: (id: ConstellationNodeId, max?: boolean) => void;
  onToggleCurse: (id: CurseId) => void;
  onToggleTactic: (id: TacticId) => void;
  onSelectTitle: (id: TitleId | null) => void;
  onConvertStarPoints?: (target: 'paragon' | 'soul_essence' | 'astral_essence', count: number) => void;
  nestedNavRequest?: { nonce: number; tab?: string };
}

export const DeepProgressSection: React.FC<DeepProgressSectionProps> = ({
  player,
  onSelectSubclass,
  onUpgradeConstellation,
  onToggleCurse,
  onToggleTactic,
  onSelectTitle,
  onConvertStarPoints,
  nestedNavRequest,
}) => {
  const [tab, setTab] = useState<
    'constellation' | 'subclass' | 'bestiary' | 'relics' | 'curses' | 'tactics' | 'titles'
  >('constellation');

  useEffect(() => {
    const t = nestedNavRequest?.tab;
    if (
      t === 'constellation' ||
      t === 'subclass' ||
      t === 'bestiary' ||
      t === 'relics' ||
      t === 'curses' ||
      t === 'tactics' ||
      t === 'titles'
    ) {
      setTab(t);
    }
  }, [nestedNavRequest?.nonce, nestedNavRequest?.tab]);

  const starPoints = player.starPoints ?? 0;
  const constBonuses = computeConstellationBonuses(player.constellation);
  const bestiaryBonuses = getBestiaryBonuses(player.bestiary);
  const ownedRelics = player.relics ?? [];
  const activeCurses = player.activeCurses ?? [];
  const subclassUnlocked = player.level >= SUBCLASS_UNLOCK_LEVEL || (player.charPrestige ?? 0) >= 1;
  const heroSubclasses = getSubclassesForHero(player.heroClass);

  const bestiaryEntries = Object.entries(player.bestiary ?? {})
    .filter(([, kills]) => kills > 0)
    .sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-3">
      {/* Sub-Navigation */}
      <div className="flex flex-wrap gap-1 p-1 bg-[#0d1017] rounded-lg border border-white/10">
        {[
          { id: 'constellation', label: `Yıldız${starPoints > 0 ? ` (${starPoints})` : ''}` },
          { id: 'subclass', label: 'Uzmanlık' },
          { id: 'bestiary', label: 'Kodeks' },
          { id: 'relics', label: `Yadigâr (${ownedRelics.length})` },
          { id: 'curses', label: `Lanet${activeCurses.length > 0 ? ` (${activeCurses.length})` : ''}` },
          { id: 'tactics', label: 'Taktik' },
          { id: 'titles', label: 'Ünvan' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id as typeof tab)}
            className={`flex-1 min-w-[78px] min-h-[36px] px-2 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === item.id
                ? 'bg-amber-600 text-stone-950'
                : 'text-stone-300 hover:bg-[#1a202d]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <InfoTogglePanel
        topicId={
          (
            {
              constellation: 'deep_constellation',
              subclass: 'deep_subclass',
              bestiary: 'deep_bestiary',
              relics: 'deep_relics',
              curses: 'deep_curses',
              tactics: 'deep_tactics',
              titles: 'deep_titles',
            } as Record<string, InfoTopicId>
          )[tab] ?? 'deep_constellation'
        }
      />

      {/* 1. Constellation Tree */}
      {tab === 'constellation' && (
        <div className="space-y-3">
          <div className="bg-[#11151d] border border-amber-500/30 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <div className="font-bold text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Takımyıldız Ağacı (Kalıcı)
              </div>
              <div className="text-[11px] text-stone-400">
                Her 10 seviyede, büyük boss kilometre taşlarında ve prestijlerde +Yıldız Puanı kazanılır.
              </div>
            </div>
            <span className="text-sm font-mono-tabular font-bold text-amber-300">
              {starPoints} Yıldız Puanı
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono-tabular bg-[#0d1017] border border-white/5 rounded-lg p-2 text-stone-300">
            <span>Hasar +%{constBonuses.damagePct}</span>
            <span>Krit +%{constBonuses.critChance}</span>
            <span>Boss +%{constBonuses.bossDmgPct}</span>
            <span>Can +%{constBonuses.hpPct}</span>
            <span>Zırh +{constBonuses.armorFlat}</span>
            <span>Can Çal +%{constBonuses.lifestealPct}</span>
            <span>EXP +%{constBonuses.expPct}</span>
            <span>Altın +%{constBonuses.goldPct}</span>
            <span>Düşür +%{constBonuses.dropPct}</span>
          </div>

          {onConvertStarPoints && starPoints > 0 && (
            <div className="bg-[#151324] border border-purple-400/40 rounded-lg p-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-purple-200">
                  Yıldız Puanı Dönüşümü (Boşta Kalmasın!)
                </span>
                <span className="text-[10px] font-mono-tabular text-amber-300">
                  {CONSTELLATION_NODES.every((n) => (player.constellation?.[n.id] ?? 0) >= n.maxLevel)
                    ? 'Ağaç %100 Maks! Tüm puanlarını çevir.'
                    : `${starPoints} Yıldız Puanı hazır`}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {([
                  { id: 'paragon' as const, label: 'Paragon Puanı', rate: '1 ⭐ → +3 Paragon', color: '#e879f9' },
                  { id: 'soul_essence' as const, label: 'Ruh Özü', rate: '1 ⭐ → +20 Ruh Özü', color: '#c084fc' },
                  { id: 'astral_essence' as const, label: 'Kader Özü', rate: '1 ⭐ → +2 Kader Özü', color: '#fbbf24' },
                ]).map((ex) => (
                  <div key={ex.id} className="rounded bg-[#0d1017] border border-white/10 p-2 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold" style={{ color: ex.color }}>{ex.label}</span>
                      <span className="text-stone-400 font-mono-tabular">{ex.rate}</span>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => onConvertStarPoints(ex.id, 1)}
                        disabled={starPoints < 1}
                        className="flex-1 min-h-[28px] rounded bg-purple-600/25 hover:bg-purple-600/40 disabled:opacity-35 border border-purple-400/40 text-purple-100 text-[10px] font-bold cursor-pointer"
                      >
                        x1
                      </button>
                      <button
                        onClick={() => onConvertStarPoints(ex.id, 5)}
                        disabled={starPoints < 5}
                        className="flex-1 min-h-[28px] rounded bg-[#1d2330] hover:bg-[#2a3345] disabled:opacity-35 text-stone-200 text-[10px] font-bold cursor-pointer"
                      >
                        x5
                      </button>
                      <button
                        onClick={() => onConvertStarPoints(ex.id, starPoints)}
                        disabled={starPoints < 1}
                        className="flex-1 min-h-[28px] rounded bg-purple-600 hover:bg-purple-500 disabled:opacity-35 text-white text-[10px] font-bold cursor-pointer"
                      >
                        HEPSİ
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(['combat', 'survival', 'fortune'] as const).map((branch) => {
            const branchTitle =
              branch === 'combat'
                ? 'Savaş Dalı'
                : branch === 'survival'
                ? 'Hayatta Kalma Dalı'
                : 'Hazine Dalı';
            const nodes = CONSTELLATION_NODES.filter((n) => n.branch === branch);
            return (
              <div key={branch} className="space-y-1.5">
                <div className="text-xs font-semibold text-stone-200">{branchTitle}</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {nodes.map((node) => {
                    const lv = player.constellation?.[node.id] ?? 0;
                    const isMax = lv >= node.maxLevel;
                    const canUp = !isMax && starPoints > 0;
                    return (
                      <div
                        key={node.id}
                        className="bg-[#11151d] border border-white/10 rounded-lg p-2.5 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold" style={{ color: node.color }}>
                              {node.name}
                            </span>
                            <span className="text-[11px] font-mono-tabular text-stone-300">
                              {lv}/{node.maxLevel}
                            </span>
                          </div>
                          <div className="text-[10px] text-stone-400 mt-0.5">{node.desc}</div>
                          <div className="text-[10px] font-mono-tabular text-emerald-400 mt-1">
                            Her Sv: {node.perLevelText}
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => onUpgradeConstellation(node.id)}
                            disabled={!canUp}
                            className="flex-1 min-h-[34px] rounded bg-amber-600/20 hover:bg-amber-600/35 disabled:opacity-35 border border-amber-500/40 text-amber-200 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            {isMax ? (
                              'Maks.'
                            ) : (
                              <>
                                <Plus className="w-3 h-3" /> +1 (1 P)
                              </>
                            )}
                          </button>
                          {!isMax && (
                            <button
                              onClick={() => onUpgradeConstellation(node.id, true)}
                              disabled={!canUp}
                              className="min-h-[34px] px-2.5 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-stone-950 text-[11px] font-bold cursor-pointer"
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
            );
          })}
        </div>
      )}

      {/* 2. Class Specialization / Subclass */}
      {tab === 'subclass' && (
        <div className="space-y-3">
          <div className="bg-[#11151d] border border-white/10 rounded-lg p-3 space-y-1 text-xs">
            <div className="font-bold text-stone-100 flex items-center gap-1.5">
              <Crown className="w-4 h-4 text-amber-400" />
              Sınıf Uzmanlığı
            </div>
            <div className="text-[11px] text-stone-400">
              {subclassUnlocked
                ? `Aktif: ${
                    player.subclass ? SUBCLASS_DEFS[player.subclass].name : 'Seçilmedi'
                  }. İlk seçim ücretsiz; değişim ${SUBCLASS_SWITCH_GOLD.toLocaleString('tr-TR')} Altın.`
                : `Kilitli — Açmak için Seviye ${SUBCLASS_UNLOCK_LEVEL} veya Karakter Prestiji 1 gerekir.`}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {heroSubclasses.map((sc) => {
              const isSelected = player.subclass === sc.id;
              const switchCost = player.subclass && !isSelected ? SUBCLASS_SWITCH_GOLD : 0;
              const canPick = subclassUnlocked && !isSelected && player.gold >= switchCost;
              return (
                <div
                  key={sc.id}
                  className={`rounded-lg border p-3.5 space-y-2.5 flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#1a2030] border-amber-500/70'
                      : 'bg-[#11151d] border-white/10'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold" style={{ color: sc.color }}>
                        {sc.name}
                      </span>
                      {isSelected && (
                        <span className="text-[10px] font-semibold text-emerald-400">Aktif</span>
                      )}
                    </div>
                    <div className="text-[11px] text-stone-300 font-medium">{sc.tagline}</div>
                    <div className="text-[11px] text-stone-400 leading-relaxed">{sc.desc}</div>
                  </div>
                  <button
                    onClick={() => onSelectSubclass(sc.id)}
                    disabled={!canPick}
                    className="min-h-[38px] w-full rounded bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    {!subclassUnlocked ? (
                      <span className="inline-flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" /> Sv.{SUBCLASS_UNLOCK_LEVEL} Gerekli
                      </span>
                    ) : isSelected ? (
                      'Seçili Uzmanlık'
                    ) : switchCost > 0 ? (
                      `Geç (${switchCost.toLocaleString('tr-TR')} A)`
                    ) : (
                      'Ücretsiz Seç'
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Monster Bestiary */}
      {tab === 'bestiary' && (
        <div className="space-y-3">
          <div className="bg-[#11151d] border border-white/10 rounded-lg p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-stone-100 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-sky-400" />
                Canavar Kodeksi (Kalıcı)
              </span>
              <span className="font-mono-tabular text-amber-300 font-semibold">
                {bestiaryBonuses.totalStars} ★ ({bestiaryBonuses.totalEntries} Tür)
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px] font-mono-tabular text-stone-300">
              <span>Hasar +%{bestiaryBonuses.damagePct}</span>
              <span>Can +%{bestiaryBonuses.hpPct}</span>
              <span>Boss +%{bestiaryBonuses.bossDmgPct}</span>
              <span>Altın +%{bestiaryBonuses.goldPct}</span>
              <span>EXP +%{bestiaryBonuses.expPct}</span>
            </div>
            <div className="text-[10px] text-stone-400">
              Normal: 25 / 100 / 300 av · Boss: 5 / 20 / 50 av. Her yıldız kalıcı bonus verir!
            </div>
          </div>

          {bestiaryEntries.length === 0 ? (
            <div className="bg-[#11151d] border border-white/5 rounded-lg p-6 text-center text-xs text-stone-400">
              Henüz kayıtlı av yok. Zindanda düşman kestikçe kodeks otomatik dolacak.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[320px] overflow-y-auto pr-1">
              {bestiaryEntries.map(([name, kills]) => {
                const isBoss = isBestiaryBossName(name);
                const stars = getBestiaryStars(kills, isBoss);
                const ms = isBoss ? BESTIARY_BOSS_MILESTONES : BESTIARY_NORMAL_MILESTONES;
                const nextTarget = ms[stars] ?? ms[ms.length - 1];
                const pct = Math.min(100, (kills / nextTarget) * 100);
                return (
                  <div
                    key={name}
                    className={`rounded-lg border p-2.5 space-y-1 text-xs ${
                      isBoss
                        ? 'bg-[#1a131a] border-rose-500/35'
                        : 'bg-[#11151d] border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-stone-100 truncate">
                        {isBoss ? '👑 ' : ''}
                        {name}
                      </span>
                      <span className="flex items-center gap-0.5 text-amber-400 shrink-0">
                        {[0, 1, 2].map((i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${
                              i < stars ? 'fill-amber-400 text-amber-400' : 'text-stone-700'
                            }`}
                          />
                        ))}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono-tabular text-stone-400">
                      <span>{kills} av</span>
                      <span>{stars >= 3 ? 'Tamamlandı' : `Sonraki: ${nextTarget}`}</span>
                    </div>
                    <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${isBoss ? 'bg-rose-500' : 'bg-sky-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. Lost Relics Collection Album */}
      {tab === 'relics' && (
        <div className="space-y-3">
          <div className="bg-[#11151d] border border-white/10 rounded-lg p-3 text-xs flex items-center justify-between">
            <div>
              <div className="font-bold text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Kayıp Yadigârlar ({ownedRelics.length}/8)
              </div>
              <div className="text-[11px] text-stone-400">
                Boss, Elit, Hazine Goblini ve Özel Zindanlardan nadiren düşer. Prestijlerde korunur!
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {RELIC_ORDER.map((id) => {
              const def = RELIC_DEFS[id];
              const found = ownedRelics.includes(id);
              return (
                <div
                  key={id}
                  className={`rounded-lg border p-3 space-y-1 text-xs ${
                    found
                      ? 'bg-[#171c28] border-amber-500/45'
                      : 'bg-[#0e1118] border-white/5 opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-bold"
                      style={{ color: found ? def.color : '#78716c' }}
                    >
                      {found ? def.name : '???'}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        found ? 'text-emerald-400' : 'text-stone-500'
                      }`}
                    >
                      {found ? 'Bulundu' : 'Kayıp'}
                    </span>
                  </div>
                  <div className="text-[11px] text-stone-300">{def.desc}</div>
                  <div className="text-[10px] text-stone-500">Kaynak: {def.source}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Cursed Dungeon Pacts */}
      {tab === 'curses' && (
        <div className="space-y-3">
          <div className="bg-[#11151d] border border-rose-500/35 rounded-lg p-3 text-xs space-y-1">
            <div className="font-bold text-rose-300 flex items-center gap-1.5">
              <Skull className="w-4 h-4" />
              Lanetli Zindan Anlaşmaları
            </div>
            <div className="text-[11px] text-stone-400">
              İstediğin laneti açıp kapatarak yüksek riskle dev ödül çarpanları kazanabilirsin.
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {CURSE_ORDER.map((id) => {
              const def = CURSE_DEFS[id];
              const isOn = activeCurses.includes(id);
              return (
                <button
                  key={id}
                  onClick={() => onToggleCurse(id)}
                  className={`rounded-lg border p-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isOn
                      ? 'bg-rose-950/35 border-rose-500/60'
                      : 'bg-[#11151d] border-white/10 hover:bg-[#171c27]'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: def.color }}>
                      <Flame className="w-3.5 h-3.5 shrink-0" />
                      {def.name}
                    </div>
                    <div className="text-[11px] text-rose-300">Ceza: {def.penaltyText}</div>
                    <div className="text-[11px] text-emerald-400">Ödül: {def.rewardText}</div>
                  </div>
                  <span
                    className={`min-h-[30px] px-2.5 rounded text-[11px] font-bold flex items-center shrink-0 ${
                      isOn ? 'bg-rose-600 text-white' : 'bg-[#1e2433] text-stone-400'
                    }`}
                  >
                    {isOn ? 'AKTİF' : 'KAPALI'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. Tactic Wheel (Passive Risk/Reward Runes) */}
      {tab === 'tactics' && (() => {
        const active = player.activeTactics ?? [];
        const maxSlots = getMaxActiveTactics(player.prestige, player.charPrestige ?? 0);
        const mods = computeTacticMods(active);
        return (
          <div className="space-y-3">
            <div className="bg-[#11151d] border border-sky-500/35 rounded-lg p-3 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sky-300">Taktik Çarkı (Pasif Aura)</span>
                <span className="font-mono-tabular text-amber-300 font-semibold">
                  {active.length} / {maxSlots} Yuva
                </span>
              </div>
              <div className="text-[11px] text-stone-400">
                Prestij 1’de 3. taktik yuvası açılır. İstediğin an Farm veya Boss taktiğine geç!
              </div>
              {active.length > 0 && (
                <div className="text-[10px] font-mono-tabular text-emerald-300 pt-0.5">
                  Boss +%{mods.bossDmgPct} · Yetenek +%{mods.skillDmgPct} · Hız {mods.atkSpeedPct >= 0 ? `+${mods.atkSpeedPct}` : mods.atkSpeedPct}% · Can Çal +%{mods.lifestealPct}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TACTIC_ORDER.map((id) => {
                const def = TACTIC_DEFS[id];
                const isOn = active.includes(id);
                const full = !isOn && active.length >= maxSlots;
                return (
                  <button
                    key={id}
                    onClick={() => onToggleTactic(id)}
                    disabled={full}
                    className={`rounded-lg border p-3 text-left space-y-1 transition-colors cursor-pointer disabled:opacity-45 ${
                      isOn
                        ? 'bg-sky-950/35 border-sky-400/60'
                        : 'bg-[#11151d] border-white/10 hover:bg-[#171c27]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold" style={{ color: def.color }}>
                      <span>{def.name}</span>
                      <span className={isOn ? 'text-emerald-400 text-[10px]' : 'text-stone-500 text-[10px]'}>
                        {isOn ? 'AKTİF' : 'Seç'}
                      </span>
                    </div>
                    <div className="text-[11px] text-emerald-400">+ {def.proText}</div>
                    <div className="text-[11px] text-rose-400">− {def.conText}</div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* 7. Titles / Challenge Badges */}
      {tab === 'titles' && (() => {
        const unlocked = new Set(player.unlockedTitles ?? []);
        return (
          <div className="space-y-3">
            <div className="bg-[#11151d] border border-amber-500/35 rounded-lg p-3 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Crown className="w-4 h-4" /> Meydan Okuma Ünvanları
                </span>
                <span className="font-mono-tabular text-stone-300">
                  {unlocked.size}/{TITLE_ORDER.length}
                </span>
              </div>
              <div className="text-[11px] text-stone-400">
                Açılan her ünvan kalıcı pasif bonus verir. **Aktif** seçtiğin ünvan adının altında görünür ve **bonusu 2 katına çıkar**!
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TITLE_ORDER.map((id) => {
                const def = TITLE_DEFS[id];
                const isOpen = unlocked.has(id) || evaluateTitleUnlocked(id, player);
                const isActive = player.activeTitle === id;
                return (
                  <div
                    key={id}
                    className={`rounded-lg border p-3 space-y-1.5 text-xs ${
                      isActive
                        ? 'bg-[#1f1a29] border-amber-400/70'
                        : isOpen
                        ? 'bg-[#151a24] border-white/15'
                        : 'bg-[#0e1118] border-white/5 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold" style={{ color: def.color }}>
                        {def.name}
                      </span>
                      <span className="text-[10px] font-semibold text-stone-400">
                        {isActive ? 'AKTİF (x2)' : isOpen ? 'Açıldı' : 'Kilitli'}
                      </span>
                    </div>
                    <div className="text-[11px] text-emerald-400 font-mono-tabular">{def.bonusText}</div>
                    <div className="text-[10px] text-stone-400">Şart: {def.requirement}</div>
                    {isOpen && (
                      <button
                        onClick={() => onSelectTitle(isActive ? null : id)}
                        className="min-h-[30px] w-full rounded bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/40 text-amber-200 text-[11px] font-semibold cursor-pointer"
                      >
                        {isActive ? 'Kaldır' : 'Ünvanı Tak (2x Bonus)'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
    </div>
  );
};

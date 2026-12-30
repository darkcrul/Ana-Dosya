import React from 'react';
import { Crown, Flame, Gem, Skull, Ticket, X } from 'lucide-react';
import { getTowerPermanentBonus } from '../data/grandSystems';
import {
  MAX_DUNGEON_TICKETS,
  SPECIAL_DUNGEON_DEFS,
  SPECIAL_DUNGEON_ORDER,
} from '../data/petsAndQuests';
import { SpecialDungeonMode } from '../types/game';

import { CHAOS_STONE_KILL_REQ } from '../data/crossoverSystems';
import { InfoTogglePanel } from './InfoTogglePanel';

interface SpecialDungeonModalProps {
  tickets: number;
  activeMode: SpecialDungeonMode | null;
  towerFloor: number;
  highestTowerFloor: number;
  chaosKillCounter: number;
  chaosStoneReady: boolean;
  monsterStones: number;
  bestEndlessBossRushWave?: number;
  totalEndlessBossRushKills?: number;
  onStartMode: (mode: SpecialDungeonMode) => void;
  onBurnMonsterStones?: (count: number) => void;
  onExitMode: () => void;
  onClose: () => void;
}

export const SpecialDungeonModal: React.FC<SpecialDungeonModalProps> = ({
  tickets,
  activeMode,
  towerFloor,
  highestTowerFloor,
  chaosKillCounter,
  chaosStoneReady,
  monsterStones,
  bestEndlessBossRushWave = 0,
  totalEndlessBossRushKills = 0,
  onStartMode,
  onBurnMonsterStones,
  onExitMode,
  onClose,
}) => {
  const towerBonus = getTowerPermanentBonus(highestTowerFloor);
  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col bg-[#151923] border border-amber-500/40 rounded-xl overflow-hidden">
        <div className="px-4 py-3 bg-[#11151d] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Ticket className="w-4 h-4 text-amber-400 shrink-0" />
            <h3 className="font-display text-base font-bold text-stone-100">
              Özel Zindanlar
            </h3>
            <span className="text-xs font-mono-tabular text-amber-300 bg-amber-950/40 border border-amber-500/35 px-2 py-0.5 rounded whitespace-nowrap">
              {tickets}/{MAX_DUNGEON_TICKETS} Bilet
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] text-stone-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 p-3.5 sm:p-4 space-y-3 overflow-y-auto">
          <p className="text-xs text-stone-400">
            Her 15 dakikada +1 bilet otomatik yenilenir. Ayrıca Boss kesimlerinden ve dönen görevlerden de bilet kazanırsın.
          </p>

          <InfoTogglePanel topicId="special_dungeons" />

          {activeMode && (
            <div className="bg-amber-950/30 border border-amber-500/40 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-amber-200 font-semibold min-w-0">
                Şu an aktif:{' '}
                {activeMode === 'endless_tower'
                  ? `Kadim Kule (Kat ${towerFloor})`
                  : SPECIAL_DUNGEON_DEFS[activeMode].name}
              </span>
              <button
                onClick={onExitMode}
                className="px-3 py-1.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer whitespace-nowrap"
              >
                Çık ve Zindana Dön
              </button>
            </div>
          )}

          <div className="space-y-2.5">
            {SPECIAL_DUNGEON_ORDER.map((id) => {
              const def = SPECIAL_DUNGEON_DEFS[id];
              const canEnter = !activeMode && tickets >= def.ticketCost;
              const Icon = id === 'gold_cave' ? Flame : id === 'stone_rift' ? Gem : Skull;
              return (
                <div
                  key={id}
                  className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${def.bg} ${def.border}`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm font-display font-bold flex items-center gap-2" style={{ color: def.color }}>
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{def.name}</span>
                      <span className="text-[11px] font-mono-tabular text-stone-300 font-normal">
                        ({def.waves} Dalga)
                      </span>
                    </div>
                    <div className="text-xs text-stone-300">{def.desc}</div>
                    <div className="text-[11px] font-mono-tabular text-amber-200/90">
                      Ödül: {def.rewardSummary}
                    </div>
                  </div>
                  <button
                    onClick={() => onStartMode(id)}
                    disabled={!canEnter}
                    className="min-h-[42px] px-4 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs whitespace-nowrap cursor-pointer shrink-0"
                  >
                    Gir ({def.ticketCost} Bilet)
                  </button>
                </div>
              );
            })}
            {/* Kadim Kule (Endless Tower) — Free Entry */}
            <div className="rounded-xl border border-purple-500/45 bg-purple-950/25 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="text-sm font-display font-bold flex items-center gap-2 text-purple-300">
                  <Crown className="w-4 h-4 shrink-0" />
                  <span>Kadim Kule (Sonsuz)</span>
                  <span className="text-[11px] font-mono-tabular text-stone-300 font-normal">
                    Rekor: Kat {highestTowerFloor}
                  </span>
                </div>
                <div className="text-xs text-stone-300">
                  Bilet harcamadan sonsuz tırmanış! Her 5 katta bir boss ve kalıcı bonus kazanırsın.
                </div>
                <div className="text-[11px] font-mono-tabular text-emerald-300">
                  Kalıcı Bonus: +%{towerBonus.damagePct} Hasar · +%{towerBonus.hpPct} Can
                </div>
              </div>
              <button
                onClick={() => onStartMode('endless_tower')}
                disabled={Boolean(activeMode)}
                className="min-h-[42px] px-4 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-white font-bold text-xs whitespace-nowrap cursor-pointer shrink-0"
              >
                Kat {towerFloor}’e Gir (Ücretsiz)
              </button>
            </div>

            {/* Sonsuz Boss Rush — Free Entry & Personal Records */}
            <div className="rounded-xl border border-orange-500/45 bg-orange-950/25 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="text-sm font-display font-bold flex items-center gap-2 text-orange-300 flex-wrap">
                  <Skull className="w-4 h-4 shrink-0" />
                  <span>Sonsuz Boss Rush</span>
                  <span className="text-[11px] font-mono-tabular text-amber-200 font-normal">
                    Rekor: Dalga {bestEndlessBossRushWave}
                  </span>
                  <span className="text-[11px] font-mono-tabular text-stone-300 font-normal">
                    · Toplam Av: {totalEndlessBossRushKills}
                  </span>
                </div>
                <div className="text-xs text-stone-300">
                  Bilet harcamadan her dalgada güçlenen bosslarla kapış ve kendi rekorunu kır.
                </div>
                <div className="text-[11px] font-mono-tabular text-amber-200/90">
                  Her 5 Dalga: +2 Kader Özü · +1 Sandık · +3 Cor Draconis · Yüksek Taş
                </div>
              </div>
              <button
                onClick={() => onStartMode('endless_boss_rush')}
                disabled={Boolean(activeMode)}
                className="min-h-[42px] px-4 rounded-lg bg-orange-600 hover:bg-orange-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs whitespace-nowrap cursor-pointer shrink-0"
              >
                Dalga 1 Başla (Ücretsiz)
              </button>
            </div>

            {/* Kaos Taşı (Knight Online Chaos Stone) */}
            <div className="rounded-xl border border-fuchsia-500/45 bg-fuchsia-950/20 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="text-sm font-display font-bold text-fuchsia-300 flex items-center gap-2">
                  <Skull className="w-4 h-4 shrink-0" />
                  <span>Kaos Taşı İstila (KO)</span>
                  <span className="text-[11px] font-mono-tabular text-stone-300 font-normal">
                    {chaosStoneReady ? 'HAZIR!' : `${chaosKillCounter}/${CHAOS_STONE_KILL_REQ} Av`}
                  </span>
                </div>
                <div className="text-xs text-stone-300">
                  Taşı kır → Talos, Yılan Kraliçe ve Felankor Yankısı fırlar! Garanti Old Unique takı.
                </div>
              </div>
              <button
                onClick={() => onStartMode('chaos_stone')}
                disabled={Boolean(activeMode) || !chaosStoneReady}
                className="min-h-[42px] px-4 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-white font-bold text-xs whitespace-nowrap cursor-pointer shrink-0"
              >
                {chaosStoneReady ? 'Kaos Taşına Gir' : 'Doluyor...'}
              </button>
            </div>

            {/* Monster Stone (Knight Online) */}
            <div className="rounded-xl border border-sky-500/45 bg-sky-950/20 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="text-sm font-display font-bold text-sky-300 flex items-center gap-2">
                  <Gem className="w-4 h-4 shrink-0" />
                  <span>Monster Stone (KO)</span>
                  <span className="text-[11px] font-mono-tabular text-amber-300 font-normal">
                    Stok: {monsterStones}
                  </span>
                </div>
                <div className="text-xs text-stone-300">
                  4 dalgalık hızlı özel av zindanı; sonunda garanti Old Unique takı ve Cor Draconis!
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  onClick={() => onStartMode('monster_stone')}
                  disabled={Boolean(activeMode) || monsterStones < 1}
                  className="min-h-[40px] px-3 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-xs whitespace-nowrap cursor-pointer shrink-0"
                >
                  {monsterStones > 0 ? 'Gir (1)' : 'Taş Yok'}
                </button>
                {onBurnMonsterStones && monsterStones >= 10 && (
                  <button
                    type="button"
                    onClick={() => onBurnMonsterStones(10)}
                    className="min-h-[40px] px-2.5 rounded-lg bg-amber-600/30 hover:bg-amber-600/45 border border-amber-500/45 text-amber-200 font-bold text-xs whitespace-nowrap cursor-pointer"
                    title="10 Monster Stone'u anında harcayarak toplu ödül verir"
                  >
                    Hızlı x10
                  </button>
                )}
                {onBurnMonsterStones && monsterStones >= 50 && (
                  <button
                    type="button"
                    onClick={() => onBurnMonsterStones(50)}
                    className="min-h-[40px] px-2.5 rounded-lg bg-purple-600/35 hover:bg-purple-600/55 border border-purple-400/50 text-purple-100 font-bold text-xs whitespace-nowrap cursor-pointer"
                    title="50 Monster Stone'u anında harcayarak toplu ödül verir"
                  >
                    Hızlı x50
                  </button>
                )}
                {onBurnMonsterStones && monsterStones >= 2 && (
                  <button
                    type="button"
                    onClick={() => onBurnMonsterStones(monsterStones)}
                    className="min-h-[40px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs whitespace-nowrap cursor-pointer"
                    title="Stoktaki tüm Monster Stone'ları anında harcar ve ödülleri toplar"
                  >
                    Hepsi ({monsterStones})
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

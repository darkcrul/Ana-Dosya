import React, { useState } from 'react';
import { Play, Shield, Sparkles, Swords, Trash2, User } from 'lucide-react';
import { CLASS_LIST, HERO_CLASSES } from '../data/classes';
import { CustomDifficultyConfig, DifficultyMode, HeroClass } from '../types/game';
import { SaveSlotPreview } from '../utils/saveManager';
import {
  DEFAULT_CUSTOM_DIFFICULTY,
  DIFFICULTY_META,
  DIFFICULTY_ORDER,
  resolveDifficultyMeta,
} from '../utils/statsEngine';
import { CustomDifficultyEditor } from './CustomDifficultyEditor';
import dungeonBgStone from '../assets/images/dungeon_bg_stone_1797573823971.jpg';

interface TitleScreenProps {
  slots: (SaveSlotPreview | null)[];
  onStartNew: (
    heroClass: HeroClass,
    playerName: string,
    difficulty: DifficultyMode,
    targetSlotIndex: number,
    customDifficulty?: CustomDifficultyConfig
  ) => void;
  onLoadSlot: (slotIndex: number) => void;
  onDeleteSlot: (slotIndex: number) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  slots,
  onStartNew,
  onLoadSlot,
  onDeleteSlot,
}) => {
  const [selected, setSelected] = useState<HeroClass>('warrior');
  const [playerName, setPlayerName] = useState<string>('');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('torment');
  const [customConfig, setCustomConfig] = useState<CustomDifficultyConfig>({
    ...DEFAULT_CUSTOM_DIFFICULTY,
  });
  const [confirmDeleteIdx, setConfirmDeleteIdx] = useState<number | null>(null);
  const [overwriteSlotIdx, setOverwriteSlotIdx] = useState<number>(0);

  const firstEmptyIdx = slots.findIndex((s) => s === null);
  const allFull = firstEmptyIdx === -1;
  const occupiedCount = slots.filter(Boolean).length;

  const handleStart = () => {
    const cleanName = playerName.trim() || `${HERO_CLASSES[selected].name} Kahraman`;
    const slotToUse = allFull ? overwriteSlotIdx : firstEmptyIdx;
    onStartNew(
      selected,
      cleanName,
      difficulty,
      slotToUse,
      difficulty === 'custom' ? customConfig : undefined
    );
  };

  return (
    <div className="min-h-screen bg-[#080b12] text-stone-100 flex flex-col justify-center py-4 sm:py-8 px-3 sm:px-8 relative overflow-hidden">
      {/* Atmospheric Dungeon Backdrop */}
      <img
        src={dungeonBgStone}
        alt="Zindan Arka Planı"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-22 pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#080b12]/90 via-[#080b12]/78 to-[#080b12] pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto w-full space-y-3.5 sm:space-y-6">
        {/* Title Hero */}
        <div className="text-center space-y-1.5 sm:space-y-2.5 max-w-2xl mx-auto">
          <div className="text-[11px] sm:text-xs font-medium tracking-wider text-amber-400/90">
            100 Katlı Zindan Tırmanışı · Karanlık Fantezi ARPG
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-amber-100 tracking-tight text-balance">
            Zindan Yükselişi
          </h1>
          <div className="df-divider max-w-[180px] sm:max-w-xs mx-auto" />
          <p className="hidden sm:block text-xs sm:text-sm text-stone-300 leading-relaxed">
            Kullanıcı adını gir, sınıfını ve zorluk seviyeni seç. 5 farklı kayıt slotunda kahramanlarını saklayabilir, her 10 prestijde artan sonsuz zorluğa karşı savaşabilirsin.
          </p>
        </div>

        {/* 5-Slot Saved Games Panel */}
        {occupiedCount > 0 && (
          <div className="bg-[#151923]/95 border border-white/10 rounded-xl p-3 sm:p-4 space-y-2 sm:space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-display font-bold text-amber-400">
                Kayıtlı Oyunlar ({occupiedCount}/5)
              </span>
              <span className="text-[11px] text-stone-400">Devam et veya yeni aç</span>
            </div>
            <div className="flex sm:grid overflow-x-auto no-scrollbar sm:overflow-visible sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-2.5 pb-1 sm:pb-0">
              {slots.map((slot, idx) =>
                slot ? (
                  <div
                    key={idx}
                    className="min-w-[235px] sm:min-w-0 shrink-0 sm:shrink bg-[#11151d] border border-white/10 rounded-lg p-2.5 sm:p-3 flex flex-col justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-amber-400">Slot {idx + 1}</span>
                        <span
                          className="text-[10px] font-semibold"
                          style={{ color: (DIFFICULTY_META[slot.difficulty] ?? DIFFICULTY_META.torment).color }}
                        >
                          {(DIFFICULTY_META[slot.difficulty] ?? DIFFICULTY_META.torment).label}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-stone-100 truncate flex items-center gap-1.5 mt-0.5">
                        <User className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span className="truncate">{slot.playerName}</span>
                      </div>
                      <div className="text-[11px] font-mono-tabular text-stone-400 mt-0.5">
                        {(HERO_CLASSES[slot.heroClass] ?? HERO_CLASSES.warrior).name} · Sv.{slot.level} · Kat {slot.floor}/100 · ZP:{slot.prestige} KP:{slot.charPrestige}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onLoadSlot(idx)}
                        className="flex-1 min-h-[36px] px-2.5 rounded-md bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" /> Devam Et
                      </button>
                      {confirmDeleteIdx === idx ? (
                        <button
                          onClick={() => {
                            onDeleteSlot(idx);
                            setConfirmDeleteIdx(null);
                          }}
                          className="min-h-[36px] px-2.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Sil?
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteIdx(idx)}
                          title="Kayıt Slotunu Sil"
                          className="min-h-[36px] px-2 rounded-md bg-[#1d2330] hover:bg-rose-950/70 border border-white/10 text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ) : null
              )}
            </div>
          </div>
        )}

        {/* 6 Class Selection Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4">
          {CLASS_LIST.map((cls) => {
            const active = selected === cls.id;
            return (
              <button
                key={cls.id}
                onClick={() => setSelected(cls.id)}
                className={`text-left rounded-xl overflow-hidden border transition-all cursor-pointer flex flex-col df-card ${
                  active
                    ? 'border-amber-400 shadow-[0_0_24px_rgba(224,179,92,0.22)]'
                    : 'border-amber-500/18 hover:border-amber-400/50'
                }`}
              >
                <div className="relative h-28 sm:h-64 lg:h-72 w-full bg-[#070a11] overflow-hidden">
                  <img
                    src={cls.portrait}
                    alt={cls.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top transition-transform duration-300"
                    style={active ? { transform: 'scale(1.03)' } : undefined}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d111b] via-[#0d111b]/18 to-transparent" />
                  {active && (
                    <div className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 px-1.5 sm:px-2 py-0.5 rounded bg-amber-500/90 text-[#140f06] text-[9px] sm:text-[10px] font-bold">
                      Seçili
                    </div>
                  )}
                </div>

                <div className="p-2 sm:p-4 flex-1 flex flex-col justify-between space-y-1.5 sm:space-y-3">
                  <div className="space-y-0.5 sm:space-y-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5">
                      <h2 className="font-display text-sm sm:text-lg font-bold text-stone-100 truncate">
                        {cls.name}
                      </h2>
                      <span className="text-[10px] sm:text-xs text-amber-400 font-medium truncate">{cls.title}</span>
                    </div>
                    <p className="hidden sm:block text-xs text-stone-400 leading-relaxed">{cls.description}</p>
                  </div>

                  <div className="pt-1.5 sm:pt-2.5 border-t border-white/10 grid grid-cols-3 gap-1 sm:gap-2 text-[10px] sm:text-xs font-mono-tabular">
                    <div>
                      <div className="text-stone-400 flex items-center gap-0.5 sm:gap-1">
                        <Shield className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-400 shrink-0" />
                        <span className="hidden sm:inline">Can</span>
                      </div>
                      <div className="text-stone-100 font-semibold mt-0.5">{cls.baseStats.hp}</div>
                    </div>
                    <div>
                      <div className="text-stone-400 flex items-center gap-0.5 sm:gap-1">
                        <Swords className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-400 shrink-0" />
                        <span className="hidden sm:inline">Saldırı</span>
                      </div>
                      <div className="text-stone-100 font-semibold mt-0.5">{cls.baseStats.attack}</div>
                    </div>
                    <div>
                      <div className="text-stone-400 flex items-center gap-0.5 sm:gap-1">
                        <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-sky-400 shrink-0" />
                        <span className="hidden sm:inline">Hız</span>
                      </div>
                      <div className="text-stone-100 font-semibold mt-0.5">
                        {cls.baseStats.attackSpeed}/sn
                      </div>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* New Hero Configuration: Username + Difficulty + Start */}
        <div className="df-panel rounded-xl p-3 sm:p-5 space-y-3 sm:space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-start">
            {/* Username Input */}
            <div className="md:col-span-5 space-y-1.5">
              <label className="text-xs font-semibold text-stone-200 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-amber-400" />
                Kullanıcı Adı
              </label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value.slice(0, 20))}
                placeholder={`Örn: DemirYürek (${HERO_CLASSES[selected].name})`}
                className="w-full min-h-[42px] px-3 rounded-lg bg-[#0d1017] border border-white/15 text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Difficulty Selector */}
            <div className="md:col-span-7 space-y-1.5">
              <div className="text-xs font-semibold text-stone-200">
                Başlangıç Zorluğu:{' '}
                <span style={{ color: DIFFICULTY_META[difficulty].color }}>
                  {DIFFICULTY_META[difficulty].label}
                </span>{' '}
                <span className="hidden sm:inline text-stone-400 font-normal">
                  — {DIFFICULTY_META[difficulty].desc}
                </span>
              </div>
              <div className="flex overflow-x-auto no-scrollbar sm:grid sm:grid-cols-4 md:grid-cols-7 gap-1.5 pb-0.5 sm:pb-0">
                {DIFFICULTY_ORDER.map((mode) => {
                  const meta = DIFFICULTY_META[mode];
                  const active = difficulty === mode;
                  return (
                    <button
                      key={mode}
                      onClick={() => setDifficulty(mode)}
                      className={`shrink-0 min-w-[66px] sm:min-w-0 min-h-[38px] px-2 sm:px-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#202736] border-amber-500'
                          : 'bg-[#0d1017] border-white/10 text-stone-400 hover:text-stone-200'
                      }`}
                      style={active ? { color: meta.color } : undefined}
                    >
                      {meta.shortLabel}
                    </button>
                  );
                })}
              </div>
              {(() => {
                const m = resolveDifficultyMeta(difficulty, customConfig);
                return (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2.5 py-2 rounded-lg bg-[#0d1017]/90 border border-white/10 text-[11px] font-mono text-stone-300">
                    <span>
                      Dalga/Kat: <strong className="text-stone-100">{m.killsPerFloor}</strong>
                    </span>
                    <span>
                      EXP: <strong className={m.expMult >= 1 ? 'text-emerald-300' : 'text-rose-300'}>x{m.expMult}</strong>
                    </span>
                    <span>
                      Altın: <strong className="text-amber-300">x{m.goldMult}</strong>
                    </span>
                    <span>
                      Eşya: <strong className="text-sky-300">x{m.dropMult}</strong>
                    </span>
                    <span>
                      Nadirlik: <strong className="text-fuchsia-300">x{m.rarityMult}</strong>
                    </span>
                    <span>
                      Malzeme: <strong className="text-violet-300">x{m.matMult}</strong>
                    </span>
                    <span>
                      Düşman Can/Hasar/Zırh:{' '}
                      <strong className={m.hpMult <= 1 ? 'text-emerald-300' : 'text-rose-300'}>
                        x{m.hpMult} / x{m.atkMult} / x{m.armorMult}
                      </strong>
                    </span>
                    <span>
                      Boss Ekstra:{' '}
                      <strong className="text-orange-300">x{m.bossPowerMult}</strong>
                    </span>
                    <span>
                      Geliştirme Bedeli:{' '}
                      <strong className={m.upgradeCostMult <= 1 ? 'text-emerald-300' : 'text-amber-300'}>
                        x{m.upgradeCostMult}
                      </strong>
                    </span>
                    {m.bossExtraEssence > 0 && (
                      <span className="text-fuchsia-300 font-semibold">
                        +{m.bossExtraEssence} Kader Özü/Boss
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {difficulty === 'custom' && (
            <CustomDifficultyEditor value={customConfig} onChange={setCustomConfig} />
          )}

          {/* Overwrite slot selector when all 5 slots are full */}
          {allFull && (
            <div className="bg-amber-950/35 border border-amber-500/40 rounded-lg p-3 space-y-2">
              <div className="text-xs text-amber-300 font-semibold">
                5 kayıt slotu da dolu! Yeni karakterin hangi slotun üzerine yazılsın?
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5">
                {slots.map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => setOverwriteSlotIdx(idx)}
                    className={`min-h-[38px] px-1.5 rounded-md border text-[11px] font-semibold cursor-pointer truncate ${
                      overwriteSlotIdx === idx
                        ? 'bg-amber-600 text-stone-950 border-amber-500'
                        : 'bg-[#11151d] text-stone-300 border-white/10'
                    }`}
                  >
                    Slot {idx + 1}: {s?.playerName}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-1">
            <span className="text-xs text-stone-400">
              {allFull
                ? `Yeni oyun Slot ${overwriteSlotIdx + 1} üzerine kaydedilecek.`
                : `Yeni oyun otomatik olarak Slot ${firstEmptyIdx + 1}'e kaydedilecek.`}
            </span>
            <button
              onClick={handleStart}
              className="df-btn-gold px-7 py-3 min-h-[46px] rounded-lg font-display font-bold text-sm cursor-pointer whitespace-nowrap"
            >
              {HERO_CLASSES[selected].name} ile Zindana Gir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

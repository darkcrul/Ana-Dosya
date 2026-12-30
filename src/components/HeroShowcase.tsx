import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crown,
  Footprints,
  Gem,
  HardHat,
  Palette,
  PawPrint,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import { HERO_CLASSES } from '../data/classes';
import { SUBCLASS_DEFS } from '../data/deepSystems';
import { TITLE_DEFS } from '../data/grandSystems';
import { RARITY_META, SLOT_LABELS } from '../data/itemsAndStones';
import { PET_DEFS } from '../data/petsAndQuests';
import { SPEC2_BRANCHES } from '../data/spec2System';
import { getCosmeticById, getWeaponGlowColor } from '../data/v3Systems';
import { EquipSlot, Item, PlayerProgress } from '../types/game';
import { MAX_LEVEL } from '../utils/statsEngine';
import { HeroGearCanvas } from './HeroGearCanvas';
import { ItemIcon } from './ItemIcon';

interface HeroShowcaseProps {
  player: PlayerProgress;
  onJumpTo?: (dest: 'spec2' | 'equipment' | 'cosmetics' | 'paragon') => void;
}

const SLOT_ICON: Record<EquipSlot, React.ReactNode> = {
  weapon: <Swords className="w-3.5 h-3.5" />,
  helmet: <HardHat className="w-3.5 h-3.5" />,
  armor: <Shield className="w-3.5 h-3.5" />,
  boots: <Footprints className="w-3.5 h-3.5" />,
  ring1: <Gem className="w-3.5 h-3.5" />,
  ring2: <Gem className="w-3.5 h-3.5" />,
  necklace: <Crown className="w-3.5 h-3.5" />,
};

const LEFT_SLOTS: EquipSlot[] = ['weapon', 'helmet', 'armor', 'boots'];
const RIGHT_SLOTS: EquipSlot[] = ['ring1', 'ring2', 'necklace'];

const CornerFiligree: React.FC<{ pos: 'tl' | 'tr' | 'bl' | 'br'; color: string }> = ({
  pos,
  color,
}) => {
  const cls =
    pos === 'tl'
      ? 'top-0 left-0'
      : pos === 'tr'
      ? 'top-0 right-0 -scale-x-100'
      : pos === 'bl'
      ? 'bottom-0 left-0 -scale-y-100'
      : 'bottom-0 right-0 -scale-x-100 -scale-y-100';
  return (
    <svg
      viewBox="0 0 24 24"
      className={`absolute ${cls} w-5 h-5 pointer-events-none opacity-85`}
      fill="none"
    >
      <path d="M1 14V2a1 1 0 0 1 1-1h12" stroke={color} strokeWidth="1.5" />
      <path d="M1 6h5V1" stroke={color} strokeWidth="1" opacity="0.7" />
    </svg>
  );
};

export const HeroShowcase: React.FC<HeroShowcaseProps> = ({ player, onJumpTo }) => {
  const [expanded, setExpanded] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [imgFailed, setImgFailed] = useState(false);
  const [viewMode, setViewMode] = useState<'live' | 'portrait'>('live');

  const cls = HERO_CLASSES[player.heroClass];
  const subclass = player.subclass ? SUBCLASS_DEFS[player.subclass] : null;
  const titleDef = player.activeTitle ? TITLE_DEFS[player.activeTitle] : null;
  const wing = getCosmeticById(player.equippedWingId);
  const aura = getCosmeticById(player.equippedAuraId);
  const specBranch = player.spec2?.activeBranchId
    ? SPEC2_BRANCHES[player.spec2.activeBranchId]
    : null;
  const specPrestige = player.spec2?.activeBranchId
    ? player.spec2.prestige?.[player.spec2.activeBranchId] ?? 0
    : 0;
  const petDef = player.activePetId ? PET_DEFS[player.activePetId] : null;
  const petLevel = player.activePetId ? player.pets?.[player.activePetId] ?? 0 : 0;
  const weapon = player.equipment.weapon;
  const weaponGlow = weapon
    ? getWeaponGlowColor(weapon.upgradeLevel, weapon.evolutionTier ?? 0)
    : null;
  const transmogCount = player.transmogCollection?.length ?? 0;

  const expPct = Math.min(100, (player.exp / Math.max(1, player.expToNext)) * 100);
  const auraColor = aura?.primaryColor ?? specBranch?.color ?? '#d4a64a';
  const wingColor = wing?.primaryColor ?? '#b8822b';
  const frameColor = specBranch?.color ?? '#d4a64a';

  const renderSlotTile = (slot: EquipSlot) => {
    const item: Item | null = player.equipment[slot];
    const meta = item ? RARITY_META[item.rarity] : null;
    const filledSockets = item ? item.sockets.filter(Boolean).length : 0;
    const hasTransmog = Boolean(item?.transmogName || item?.transmogId);

    return (
      <div
        key={slot}
        className="relative rounded-lg px-2 py-1.5 flex items-center gap-2 bg-[#0a0e17]/90 border transition-colors min-w-0"
        style={{
          borderColor: item
            ? item.transmogColor || `${meta?.color}88`
            : 'rgba(148,163,184,0.16)',
          boxShadow: item ? `inset 0 0 12px ${meta?.color}1c` : undefined,
        }}
        title={
          item
            ? `${item.name} (+${item.upgradeLevel})${item.transmogName ? ` · Stil: ${item.transmogName}` : ''}`
            : `${SLOT_LABELS[slot]}: Boş`
        }
      >
        <ItemIcon
          item={item}
          slot={slot}
          heroClass={player.heroClass}
          size="sm"
          showBadges={false}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] text-stone-400 truncate">{SLOT_LABELS[slot]}</span>
            {item && (
              <span
                className="text-[10px] font-mono-tabular font-bold shrink-0"
                style={{ color: meta?.color }}
              >
                +{item.upgradeLevel}
                {(item.evolutionTier ?? 0) > 0 ? `★${item.evolutionTier}` : ''}
              </span>
            )}
          </div>
          <div className="text-[11px] font-semibold text-stone-100 truncate">
            {item ? item.transmogName || item.name : 'Boş'}
          </div>
          {item && (filledSockets > 0 || hasTransmog) && (
            <div className="flex items-center gap-1.5 text-[9px] text-stone-400 mt-0.5">
              {filledSockets > 0 && (
                <span className="font-mono-tabular text-sky-300">
                  {filledSockets}/{item.maxSockets} Taş
                </span>
              )}
              {hasTransmog && (
                <span className="text-fuchsia-300 flex items-center gap-0.5">
                  <Palette className="w-2.5 h-2.5" /> Stil
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="rounded-xl df-gold-frame overflow-hidden"
      style={{
        background:
          'linear-gradient(180deg, rgba(16, 21, 34, 0.98) 0%, rgba(9, 12, 20, 0.99) 100%)',
      }}
    >
      {/* Compact Header Strip (always visible) */}
      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-amber-500/15 bg-[#0c111c]/80">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="font-display text-sm sm:text-base font-bold text-stone-100 truncate">
              {player.playerName || cls.name}
            </h3>
            <span className="text-[11px] font-mono-tabular text-amber-300 shrink-0">
              Sv.{player.level}/{MAX_LEVEL}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-stone-400 leading-tight mt-0.5">
            <span className="text-stone-200 font-medium">{cls.name}</span>
            {subclass && (
              <>
                <span aria-hidden="true">·</span>
                <span style={{ color: subclass.color }}>{subclass.name}</span>
              </>
            )}
            {specBranch && (
              <>
                <span aria-hidden="true">·</span>
                <span style={{ color: specBranch.color }}>
                  {specBranch.name}
                  {specPrestige > 0 ? ` P${specPrestige}` : ''}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-amber-400/90">
              ZP:{player.prestige} / KP:{player.charPrestige ?? 0}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#161e2e] hover:bg-[#1f293e] border border-amber-500/25 text-[11px] font-medium text-amber-200 flex items-center gap-1 shrink-0 cursor-pointer"
          title={expanded ? 'Vitrini küçült' : 'Vitrini büyüt'}
        >
          <span>{expanded ? 'Gizle' : 'Vitrin'}</span>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* EXP Bar */}
      <div className="px-3.5 py-1.5 bg-[#090d16] border-b border-white/5">
        <div className="flex items-center justify-between text-[10px] font-mono-tabular text-stone-400 mb-1">
          <span>
            {titleDef ? (
              <span style={{ color: titleDef.color }}>«{titleDef.name}»</span>
            ) : player.level >= MAX_LEVEL ? (
              'Maksimum Seviye'
            ) : (
              'Tecrübe (EXP)'
            )}
          </span>
          <span>
            {player.level >= MAX_LEVEL
              ? 'Sv. 99'
              : `${player.exp.toLocaleString('tr-TR')} / ${player.expToNext.toLocaleString('tr-TR')}`}
          </span>
        </div>
        <div className="w-full h-1.5 bg-[#1b2232] rounded-full overflow-hidden">
          <div
            className="h-full transition-[width] duration-200"
            style={{
              width: `${player.level >= MAX_LEVEL ? 100 : expPct}%`,
              background: 'linear-gradient(90deg, #b8822b 0%, #f0c96d 100%)',
            }}
          />
        </div>
      </div>

      {/* Full Visual Showcase */}
      {expanded && (
        <div className="p-3 sm:p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
            {/* Hero Full Portrait with Wing/Aura/Spec2 visual framing */}
            <div className="sm:col-span-6 relative rounded-xl overflow-hidden bg-[#060910] min-h-[260px] sm:min-h-[290px] flex items-center justify-center border border-amber-500/35">
              {/* Background Aura / Wing Radial Glow */}
              <div
                className="absolute inset-0 pointer-events-none df-aura-pulse"
                style={{
                  background: `radial-gradient(circle at 50% 42%, ${auraColor}3d 0%, transparent 66%)`,
                }}
              />

              {/* Subtle Wing Emblem Silhouettes behind portrait when equipped */}
              {wing && (
                <svg
                  viewBox="0 0 260 160"
                  className="absolute inset-x-0 top-6 w-full h-40 pointer-events-none opacity-45"
                  fill="none"
                >
                  <path
                    d="M126 88C98 54 52 28 14 26c16 20 20 38 14 54 22-4 38 6 48 22 18-8 34-8 50-14Z"
                    fill={wingColor}
                    fillOpacity="0.45"
                    stroke={wing.secondaryColor}
                    strokeWidth="1"
                  />
                  <path
                    d="M134 88c28-34 74-60 112-62-16 20-20 38-14 54-22-4-38 6-48 22-18-8-34-8-50-14Z"
                    fill={wingColor}
                    fillOpacity="0.45"
                    stroke={wing.secondaryColor}
                    strokeWidth="1"
                  />
                </svg>
              )}

              {/* Live / Portrait mode toggle */}
              <div className="absolute top-2 right-2 z-20 flex items-center rounded-md border border-white/15 bg-black/70 overflow-hidden text-[9px] font-bold">
                <button
                  type="button"
                  onClick={() => setViewMode('live')}
                  className={`px-2 py-1 cursor-pointer ${
                    viewMode === 'live' ? 'bg-amber-500 text-stone-950' : 'text-stone-300 hover:text-white'
                  }`}
                >
                  Canlı
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('portrait')}
                  className={`px-2 py-1 cursor-pointer ${
                    viewMode === 'portrait' ? 'bg-amber-500 text-stone-950' : 'text-stone-300 hover:text-white'
                  }`}
                >
                  Portre
                </button>
              </div>

              {viewMode === 'live' ? (
                <HeroGearCanvas player={player} height={280} scale={1.18} className="relative z-0" />
              ) : !imgFailed ? (
                <img
                  src={cls.portrait}
                  alt={cls.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-top relative z-0"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-amber-300/70">
                  <Shield className="w-12 h-12" />
                  <span className="font-display text-sm">{cls.name}</span>
                </div>
              )}

              {/* Weapon Enhancement Rim Glow */}
              {weaponGlow && (
                <div
                  className="absolute inset-0 pointer-events-none z-10"
                  style={{
                    boxShadow: `inset 0 0 28px ${weaponGlow.color}${Math.round(
                      weaponGlow.intensity * 60
                    )
                      .toString(16)
                      .padStart(2, '0')}`,
                  }}
                />
              )}

              {/* Measured contrast scrim at bottom */}
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#060910] via-[#060910]/75 to-transparent pointer-events-none z-10" />

              {/* Ornate gold corners */}
              <CornerFiligree pos="tl" color={frameColor} />
              <CornerFiligree pos="tr" color={frameColor} />
              <CornerFiligree pos="bl" color={frameColor} />
              <CornerFiligree pos="br" color={frameColor} />

              {/* Bottom Overlaid Character Visual Summary */}
              <div className="absolute inset-x-0 bottom-0 p-2.5 z-20 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-display font-bold text-amber-200 truncate">
                    {cls.title}
                  </div>
                  <div className="text-[10px] text-stone-300 truncate">
                    {wing ? wing.name : 'Kanat yok'} · {aura ? aura.name : 'Hâle yok'}
                  </div>
                </div>
                {petDef && petLevel > 0 && (
                  <div
                    className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/70 border text-[10px] font-semibold shrink-0"
                    style={{ borderColor: `${petDef.color}66`, color: petDef.color }}
                    title={`Aktif Pet: ${petDef.name} (Sv.${petLevel})`}
                  >
                    <PawPrint className="w-3 h-3" />
                    <span className="font-mono-tabular">Sv.{petLevel}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Live Equipment Paperdoll Grid */}
            <div className="sm:col-span-6 flex flex-col justify-between gap-1.5">
              <div className="grid grid-cols-1 gap-1.5">
                {LEFT_SLOTS.map(renderSlotTile)}
                {RIGHT_SLOTS.map(renderSlotTile)}
              </div>
            </div>
          </div>

          {/* Unboxed Visual Appearance Metadata + Quick Jumps */}
          <div className="pt-2.5 border-t border-white/8 flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-stone-400">
              <span>
                Silah: <strong className="text-stone-200">{weapon ? `+${weapon.upgradeLevel}` : 'Yok'}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Kanat: <strong className="text-stone-200">{wing?.name ?? '—'}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Hâle: <strong className="text-stone-200">{aura?.name ?? '—'}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Transmog: <strong className="text-fuchsia-300 font-mono-tabular">{transmogCount}</strong>
              </span>
              {petDef && petLevel > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Pet: <strong style={{ color: petDef.color }}>{petDef.name} Sv.{petLevel}</strong>
                  </span>
                </>
              )}
            </div>

            {onJumpTo && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => onJumpTo('spec2')}
                  className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#171326] hover:bg-[#221b38] border border-violet-500/40 text-[11px] font-semibold text-violet-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3 h-3" /> Uzmanlık 2.0
                </button>
                <button
                  type="button"
                  onClick={() => onJumpTo('equipment')}
                  className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#151d2b] hover:bg-[#1e293d] border border-amber-500/30 text-[11px] font-semibold text-amber-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Swords className="w-3 h-3" /> Ekipman
                </button>
                <button
                  type="button"
                  onClick={() => onJumpTo('cosmetics')}
                  className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#1f1624] hover:bg-[#2d1f35] border border-fuchsia-500/35 text-[11px] font-semibold text-fuchsia-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Palette className="w-3 h-3" /> Kozmetik
                </button>
                <button
                  type="button"
                  onClick={() => onJumpTo('paragon')}
                  className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#141c2c] hover:bg-[#1c273d] border border-sky-500/30 text-[11px] font-semibold text-sky-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Crown className="w-3 h-3" /> Paragon
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

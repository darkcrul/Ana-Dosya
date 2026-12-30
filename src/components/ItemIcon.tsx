import React from 'react';
import { getItemTierColor } from '../data/activeEndgameSystems';
import { ITEM_SET_META } from '../data/deepSystems';
import { RARITY_META } from '../data/itemsAndStones';
import { EquipSlot, HeroClass, Item } from '../types/game';

export type WeaponArchetype =
  | 'greatsword'
  | 'sword'
  | 'axe'
  | 'hammer'
  | 'staff'
  | 'bow'
  | 'dagger'
  | 'scythe'
  | 'spear';

export function detectWeaponArchetype(
  name?: string | null,
  heroClass?: HeroClass
): WeaponArchetype {
  const n = (name ?? '').toLocaleLowerCase('tr-TR');
  if (n.includes('tırpan') || n.includes('orak') || n.includes('scythe')) return 'scythe';
  if (n.includes('arbalet') || n.includes('yay') || n.includes('bow')) return 'bow';
  if (n.includes('hançer') || n.includes('kama') || n.includes('bıçak') || n.includes('pençe') || n.includes('shuriken') || n.includes('dagger')) return 'dagger';
  if (n.includes('asa') || n.includes('değnek') || n.includes('sopa') || n.includes('kitap') || n.includes('küre') || n.includes('staff') || n.includes('wand')) return 'staff';
  if (n.includes('çekiç') || n.includes('gürz') || n.includes('topuz') || n.includes('hammer') || n.includes('mace')) return 'hammer';
  if (n.includes('balta') || n.includes('axe')) return 'axe';
  if (n.includes('mızrak') || n.includes('kargı') || n.includes('spear') || n.includes('halberd')) return 'spear';
  if (n.includes('büyük kılıç') || n.includes('dev kılıç') || n.includes('ejderha') || n.includes('titan') || n.includes('cellat') || n.includes('greatsword')) return 'greatsword';
  if (n.includes('kılıç') || n.includes('katana') || n.includes('pala') || n.includes('sword')) return 'sword';

  switch (heroClass) {
    case 'mage':
      return 'staff';
    case 'necromancer':
      return 'scythe';
    case 'archer':
      return 'bow';
    case 'ninja':
      return 'dagger';
    case 'paladin':
      return 'hammer';
    case 'warrior':
    default:
      return 'greatsword';
  }
}

interface ItemIconProps {
  item?: Item | null;
  slot?: EquipSlot;
  heroClass?: HeroClass;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showBadges?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ItemIconProps['size']>, string> = {
  xs: 'w-7 h-7 rounded-md',
  sm: 'w-9 h-9 rounded-lg',
  md: 'w-11 h-11 rounded-lg',
  lg: 'w-14 h-14 rounded-xl',
};

const SVG_CLASSES: Record<NonNullable<ItemIconProps['size']>, string> = {
  xs: 'w-5 h-5',
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
};

function renderSlotSvg(
  slot: EquipSlot,
  archetype: WeaponArchetype,
  accent: string,
  secondary: string,
  glowId: string
) {
  switch (slot) {
    case 'weapon':
      if (archetype === 'bow') {
        return (
          <>
            <path d="M10 6C21 10 21 22 10 26" stroke={accent} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <line x1="10" y1="6.5" x2="10" y2="25.5" stroke="#e2e8f0" strokeWidth="1.2" opacity="0.85" />
            <line x1="6" y1="16" x2="25" y2="16" stroke={secondary} strokeWidth="2" strokeLinecap="round" />
            <path d="M23 13l4 3-4 3v-6z" fill={accent} />
          </>
        );
      }
      if (archetype === 'staff') {
        return (
          <>
            <line x1="8" y1="26" x2="20" y2="10" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="22" cy="8.5" r="5" fill={`url(#${glowId})`} stroke={accent} strokeWidth="1.6" />
            <circle cx="22" cy="8.5" r="2.2" fill="#f8fafc" />
            <path d="M16 11l3 1.5M23 15l1.5 2.5" stroke={secondary} strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
          </>
        );
      }
      if (archetype === 'scythe') {
        return (
          <>
            <line x1="7" y1="27" x2="22" y2="8" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M21 7C14 5 8 7 5 13c5-1.8 10.5-1.5 16 1.5L23.5 9z" fill={`url(#${glowId})`} stroke={accent} strokeWidth="1.2" />
            <path d="M7.5 11.5c3.5-2.5 8-2.8 13-1" stroke="#f8fafc" strokeWidth="0.9" opacity="0.65" fill="none" />
          </>
        );
      }
      if (archetype === 'axe') {
        return (
          <>
            <line x1="7" y1="26" x2="23" y2="7" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M15 8c4-3 9-1.5 11 2.5-1.2 4.5-4.5 7.5-9 7.8 0-3.2-.5-6.2-2-10.3z" fill={`url(#${glowId})`} stroke={accent} strokeWidth="1.3" />
            <path d="M19 6.8c2.8-.2 4.8 1.2 5.7 3.8" stroke="#f8fafc" strokeWidth="1" opacity="0.7" fill="none" />
          </>
        );
      }
      if (archetype === 'hammer') {
        return (
          <>
            <line x1="8" y1="26" x2="21" y2="11" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" />
            <rect x="14" y="5" width="12.5" height="8" rx="1.8" transform="rotate(38 20 9)" fill={`url(#${glowId})`} stroke={accent} strokeWidth="1.3" />
            <line x1="17.5" y1="6.5" x2="22.5" y2="11.5" stroke="#f8fafc" strokeWidth="1" opacity="0.65" />
          </>
        );
      }
      if (archetype === 'dagger') {
        return (
          <>
            <path d="M24 6L12 18l2.5 2.5L26 8l-2-2z" fill={`url(#${glowId})`} stroke={accent} strokeWidth="1.1" />
            <path d="M10.5 16.5l5 5" stroke={secondary} strokeWidth="2.4" strokeLinecap="round" />
            <line x1="12" y1="20" x2="7.5" y2="24.5" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="6.5" cy="25.5" r="1.6" fill={accent} />
          </>
        );
      }
      if (archetype === 'spear') {
        return (
          <>
            <line x1="6" y1="26" x2="21" y2="11" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M26 6l-7.5 3.2 4.3 4.3L26 6z" fill={`url(#${glowId})`} stroke={accent} strokeWidth="1.2" />
            <path d="M17.8 11.2l3 3" stroke={secondary} strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      }
      // sword / greatsword
      return (
        <>
          <path
            d={
              archetype === 'greatsword'
                ? 'M26 5l-3.5 1L10.5 18l3.5 3.5L26 9.5 26 5z'
                : 'M25 6l-2.8.8L11.5 17.5l3 3L25 9.8V6z'
            }
            fill={`url(#${glowId})`}
            stroke={accent}
            strokeWidth="1.2"
          />
          <path d="M12.5 18.5L23.5 7.5" stroke="#f8fafc" strokeWidth="1" opacity="0.65" />
          <path d="M9 16.5l6.5 6.5" stroke={secondary} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="11.5" y1="20.5" x2="6.8" y2="25.2" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="6" cy="26" r="1.9" fill={accent} />
        </>
      );

    case 'helmet':
      return (
        <>
          <path
            d="M16 5l4 3 4-1.5-1.5 7.5C24.5 15 25 18 24 22l-4 3-4-2-4 2-4-3c-1-4-.5-7 1.5-8L8 6.5 12 8l4-3z"
            fill={`url(#${glowId})`}
            stroke={accent}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M11 16h10l-2 4.5-3-1.5-3 1.5L11 16z" fill="#090d16" opacity="0.88" />
          <path d="M16 8.5l2 3-2 2-2-2 2-3z" fill={secondary} opacity="0.9" />
        </>
      );

    case 'armor':
      return (
        <>
          <path
            d="M10 6l6 2 6-2 5 4-2.5 5.5-2.5-1.2V25l-6 2.5L10 25V14.3l-2.5 1.2L5 10l5-4z"
            fill={`url(#${glowId})`}
            stroke={accent}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M16 9v17.5M10.5 14.5l5.5 2.5 5.5-2.5" stroke={secondary} strokeWidth="1.2" opacity="0.85" />
          <circle cx="16" cy="14.5" r="2.1" fill="#f8fafc" opacity="0.8" />
        </>
      );

    case 'boots':
      return (
        <>
          <path
            d="M11 6h7.5v9.5c0 2 .8 3.5 3.2 4.6l2.8 1.2c1 .5 1.5 1.5 1.5 2.7v1.5H7.5v-4.2c0-2 1-3.2 2.2-4.6L11 14V6z"
            fill={`url(#${glowId})`}
            stroke={accent}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M11 10.5h7.5M8 22.8h17.5" stroke={secondary} strokeWidth="1.2" opacity="0.85" />
        </>
      );

    case 'ring1':
    case 'ring2':
      return (
        <>
          <circle cx="16" cy="18.5" r="8" fill="none" stroke={accent} strokeWidth="3.2" />
          <circle cx="16" cy="18.5" r="8" fill="none" stroke={secondary} strokeWidth="1" opacity="0.7" />
          <path d="M16 5.5l4.2 4.5-4.2 4.2L11.8 10 16 5.5z" fill={`url(#${glowId})`} stroke="#f8fafc" strokeWidth="1" />
        </>
      );

    case 'necklace':
      return (
        <>
          <path d="M7 7.5c1.5 7 5 11 9 11s7.5-4 9-11" fill="none" stroke="#e2e8f0" strokeWidth="1.8" opacity="0.85" />
          <path d="M16 15.5l4.8 5.2L16 26.5l-4.8-5.8L16 15.5z" fill={`url(#${glowId})`} stroke={accent} strokeWidth="1.4" />
          <circle cx="16" cy="20.8" r="2" fill="#f8fafc" opacity="0.85" />
        </>
      );
  }
}

export const ItemIcon: React.FC<ItemIconProps> = ({
  item,
  slot: slotProp,
  heroClass,
  size = 'sm',
  showBadges = true,
  className = '',
}) => {
  const slot: EquipSlot = item?.slot ?? slotProp ?? 'weapon';
  const rMeta = item ? RARITY_META[item.rarity] : null;
  const setColor = item?.setId ? ITEM_SET_META[item.setId]?.color : undefined;
  const accent = item?.transmogColor || rMeta?.color || '#64748b';
  const secondary = setColor || (item && (item.evolutionTier ?? 0) > 0 ? '#fde68a' : '#e2e8f0');
  const displayName = item ? item.transmogName || item.name : '';
  const archetype = detectWeaponArchetype(displayName, heroClass);
  const glowId = `ii_${slot}_${(item?.rarity ?? 'none')}_${accent.replace('#', '')}`;
  const isHighTier = Boolean(item && (item.rarity === 'mythic' || item.rarity === 'legendary' || (item.itemTier ?? 0) >= 20));
  const tierColor = item && (item.itemTier ?? 0) > 0 ? getItemTierColor(item.itemTier) : undefined;
  const gaCount = item ? item.affixes.filter((a) => a.isGreater).length : 0;

  const evoTier = item?.evolutionTier ?? 0;
  const upgLv = item?.upgradeLevel ?? 0;
  const itemTierVal = item?.itemTier ?? 0;
  const transcendColor =
    itemTierVal >= 120
      ? '#ff4d94'
      : itemTierVal >= 60
      ? '#ffffff'
      : evoTier >= 12 || upgLv >= 26
      ? '#67e8f9'
      : evoTier >= 9 || upgLv >= 21
      ? '#e879f9'
      : evoTier >= 6 || upgLv >= 16
      ? '#fbbf24'
      : undefined;
  const frameBorder = item ? `${transcendColor ?? accent}cc` : 'rgba(148,163,184,0.18)';
  const frameShadow =
    itemTierVal >= 120
      ? 'inset 0 0 16px rgba(255,77,148,0.45), 0 0 14px rgba(255,77,148,0.6), 0 0 4px rgba(253,224,71,0.55)'
      : itemTierVal >= 60
      ? 'inset 0 0 15px rgba(255,255,255,0.45), 0 0 12px rgba(255,255,255,0.65)'
      : transcendColor
      ? `inset 0 0 14px ${transcendColor}44, 0 0 12px ${transcendColor}48`
      : isHighTier
      ? `inset 0 0 12px ${accent}33, 0 0 10px ${accent}24`
      : undefined;

  return (
    <div
      className={`relative shrink-0 flex items-center justify-center border overflow-hidden ${SIZE_CLASSES[size]} ${className}`}
      style={{
        borderColor: frameBorder,
        background: item
          ? `radial-gradient(circle at 50% 35%, ${(transcendColor ?? accent)}38 0%, #0b0f18 82%)`
          : 'rgba(15,20,32,0.75)',
        boxShadow: frameShadow,
      }}
    >
      <svg viewBox="0 0 32 32" className={`${SVG_CLASSES[size]} relative z-10`} fill="none">
        <defs>
          <linearGradient id={glowId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8fafc" stopOpacity="0.92" />
            <stop offset="45%" stopColor={accent} stopOpacity="0.95" />
            <stop offset="100%" stopColor={transcendColor ?? secondary} stopOpacity="0.9" />
          </linearGradient>
        </defs>
        {renderSlotSvg(slot, archetype, accent, transcendColor ?? secondary, glowId)}
      </svg>

      {/* Corner set dot */}
      {showBadges && setColor && (
        <span
          className="absolute top-0.5 left-0.5 w-1.5 h-1.5 rounded-full z-20"
          style={{ backgroundColor: setColor, boxShadow: `0 0 5px ${setColor}` }}
          title="Set Parçası"
        />
      )}

      {/* Top-right Greater Affix star or K-tier mark */}
      {showBadges && item && (tierColor || gaCount > 0) && size !== 'xs' && (
        <span
          className="absolute top-0.5 right-0.5 text-[7px] font-bold leading-none z-20"
          style={{ color: tierColor ?? '#fbbf24' }}
        >
          {tierColor ? '◆' : '★'}
        </span>
      )}

      {/* Bottom-left high evolution star */}
      {showBadges && item && evoTier >= 6 && size !== 'xs' && (
        <span
          className="absolute bottom-0 left-0 px-0.5 text-[7px] font-mono-tabular font-bold leading-tight rounded-tr bg-black/80 z-20"
          style={{ color: transcendColor ?? '#fbbf24' }}
        >
          ★{evoTier}
        </span>
      )}

      {/* Bottom upgrade level */}
      {showBadges && item && item.upgradeLevel > 0 && size !== 'xs' && (
        <span
          className="absolute bottom-0 right-0 px-0.5 text-[8px] font-mono-tabular font-bold leading-tight rounded-tl bg-black/80 z-20"
          style={{ color: transcendColor ?? (item.upgradeLevel >= 15 ? '#fde047' : '#e2e8f0') }}
        >
          +{item.upgradeLevel}
        </span>
      )}
    </div>
  );
};

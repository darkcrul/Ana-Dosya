import { EnemyEntity, HeroClass, PetId, PlayerProgress } from '../types/game';
import { getCosmeticById } from '../data/v3Systems';
import { getActiveStanceDef } from '../data/combatStances';
import { ITEM_SET_META } from '../data/deepSystems';
import { RARITY_META } from '../data/itemsAndStones';
import { detectWeaponArchetype, WeaponArchetype } from '../components/ItemIcon';
import {
  ensureLegendaryState,
  getRelicStageDef,
  PET_EVO_DEFS,
  PET_ROLE_DEFS,
  PetRoleId,
} from '../data/legendarySystems';
import warriorSpriteUrl from '../assets/sprites/warrior.png';
import mageSpriteUrl from '../assets/sprites/mage.png';
import ninjaSpriteUrl from '../assets/sprites/ninja.png';
import paladinSpriteUrl from '../assets/sprites/paladin.png';
import necromancerSpriteUrl from '../assets/sprites/necromancer.png';
import archerSpriteUrl from '../assets/sprites/archer.png';
import goblinEnemyUrl from '../assets/sprites/enemies/goblin.png';
import skeletonEnemyUrl from '../assets/sprites/enemies/skeleton.png';
import orcEnemyUrl from '../assets/sprites/enemies/orc.png';
import wraithEnemyUrl from '../assets/sprites/enemies/wraith.png';
import golemEnemyUrl from '../assets/sprites/enemies/golem.png';
import demonEnemyUrl from '../assets/sprites/enemies/demon.png';
import dragonEnemyUrl from '../assets/sprites/enemies/dragon.png';
import bossEnemyUrl from '../assets/sprites/enemies/boss.png';
import foxPetUrl from '../assets/sprites/pets/fox.png';
import owlPetUrl from '../assets/sprites/pets/owl.png';
import dragonPetUrl from '../assets/sprites/pets/dragon.png';
import catPetUrl from '../assets/sprites/pets/cat.png';

const HERO_SPRITE_URLS: Record<HeroClass, string> = {
  warrior: warriorSpriteUrl,
  mage: mageSpriteUrl,
  ninja: ninjaSpriteUrl,
  paladin: paladinSpriteUrl,
  necromancer: necromancerSpriteUrl,
  archer: archerSpriteUrl,
};

// Target rendered height in arena canvas coordinates (860x340 base)
const HERO_SPRITE_HEIGHT: Record<HeroClass, number> = {
  warrior: 132,
  paladin: 136,
  mage: 134,
  necromancer: 134,
  archer: 130,
  ninja: 124,
};

const HERO_SPRITE_CACHE: Partial<Record<HeroClass, HTMLImageElement>> = {};
function getHeroSprite(cls: HeroClass): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = HERO_SPRITE_CACHE[cls];
  if (!img) {
    img = new Image();
    img.src = HERO_SPRITE_URLS[cls];
    HERO_SPRITE_CACHE[cls] = img;
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

type EnemyKindKey = EnemyEntity['kind'];

const ENEMY_SPRITE_URLS: Record<EnemyKindKey, string> = {
  goblin: goblinEnemyUrl,
  skeleton: skeletonEnemyUrl,
  orc: orcEnemyUrl,
  wraith: wraithEnemyUrl,
  golem: golemEnemyUrl,
  demon: demonEnemyUrl,
  dragon: dragonEnemyUrl,
  boss: bossEnemyUrl,
};

const ENEMY_SPRITE_HEIGHT: Record<EnemyKindKey, number> = {
  goblin: 112,
  skeleton: 136,
  orc: 148,
  wraith: 146,
  golem: 154,
  demon: 154,
  dragon: 148,
  boss: 178,
};

const ENEMY_SPRITE_CACHE: Partial<Record<EnemyKindKey, HTMLImageElement>> = {};
function getEnemySprite(kind: EnemyKindKey): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = ENEMY_SPRITE_CACHE[kind];
  if (!img) {
    img = new Image();
    img.src = ENEMY_SPRITE_URLS[kind];
    ENEMY_SPRITE_CACHE[kind] = img;
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

const PET_SPRITE_URLS: Record<PetId, string> = {
  fox: foxPetUrl,
  owl: owlPetUrl,
  dragon: dragonPetUrl,
  cat: catPetUrl,
};

const PET_SPRITE_HEIGHT: Record<PetId, number> = {
  fox: 56,
  owl: 58,
  dragon: 56,
  cat: 52,
};

const PET_SPRITE_CACHE: Partial<Record<PetId, HTMLImageElement>> = {};
function getPetSprite(petId: PetId): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = PET_SPRITE_CACHE[petId];
  if (!img) {
    img = new Image();
    img.src = PET_SPRITE_URLS[petId];
    PET_SPRITE_CACHE[petId] = img;
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

// Pre-warm all hero, enemy & pet sprites immediately on client load
if (typeof Image !== 'undefined') {
  (Object.keys(HERO_SPRITE_URLS) as HeroClass[]).forEach((cls) => {
    getHeroSprite(cls);
  });
  (Object.keys(ENEMY_SPRITE_URLS) as EnemyKindKey[]).forEach((kind) => {
    getEnemySprite(kind);
  });
  (Object.keys(PET_SPRITE_URLS) as PetId[]).forEach((petId) => {
    getPetSprite(petId);
  });
}

export interface ArenaParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'spark' | 'ember' | 'frost' | 'ring' | 'smoke' | 'coin' | 'feather' | 'void';
  gravity?: number;
}

export interface HeroGearVisuals {
  weaponArchetype?: WeaponArchetype;
  weaponColor?: string | null;
  weaponTier?: number;
  weaponUpgrade?: number;
  weaponEvo?: number;
  armorColor?: string | null;
  armorTier?: number;
  armorSetColor?: string | null;
  helmetColor?: string | null;
  helmetTier?: number;
  helmetRarityRank?: number;
  bootsColor?: string | null;
  bootsTier?: number;
  sashColor?: string | null;
  sashGrade?: number;
  stanceColor?: string | null;
  setMoteColor?: string | null;
  setMoteCount?: number;
  relicStage?: number;
  relicColor?: string | null;
}

export interface HeroVisualCosmetics {
  wingId?: string | null;
  auraId?: string | null;
  weaponGlow?: { color: string; intensity: number } | null;
  spec2AccentColor?: string | null;
  title?: string | null;
  gear?: HeroGearVisuals | null;
}

const RARITY_RANK_MAP: Record<string, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  mythic: 5,
};

const SASH_GRADE_COLORS = ['#92400e', '#10b981', '#a855f7', '#f59e0b', '#f43f5e'];

export function buildHeroGearVisuals(player: PlayerProgress): HeroGearVisuals {
  const eq = player.equipment;
  const w = eq.weapon;
  const a = eq.armor;
  const h = eq.helmet;
  const b = eq.boots;
  const sash = player.sash;
  const stanceDef = getActiveStanceDef(player.heroClass, player.activeStance);

  // Detect strongest active set color (count >= 2)
  const setCounts = new Map<string, number>();
  for (const it of [w, a, h, b, eq.ring1, eq.ring2, eq.necklace]) {
    if (it?.setId) setCounts.set(it.setId, (setCounts.get(it.setId) ?? 0) + 1);
  }
  let topSetId: string | null = null;
  let topSetCount = 0;
  for (const [id, cnt] of setCounts.entries()) {
    if (cnt >= 2 && cnt > topSetCount) {
      topSetId = id;
      topSetCount = cnt;
    }
  }
  const topSetColor = topSetId ? ITEM_SET_META[topSetId as keyof typeof ITEM_SET_META]?.color ?? null : null;

  const leg = ensureLegendaryState(player);
  const relicDef = leg.relicStage > 0 && leg.relicActiveGlow ? getRelicStageDef(leg.relicStage) : null;

  return {
    weaponArchetype: w ? detectWeaponArchetype(w.transmogName || w.name, player.heroClass) : undefined,
    weaponColor: relicDef ? relicDef.color : w ? w.transmogColor || RARITY_META[w.rarity].color : null,
    weaponTier: w?.itemTier ?? 0,
    weaponUpgrade: w?.upgradeLevel ?? 0,
    weaponEvo: w?.evolutionTier ?? 0,
    armorColor: a ? a.transmogColor || RARITY_META[a.rarity].color : null,
    armorTier: a?.itemTier ?? 0,
    armorSetColor: a?.setId ? ITEM_SET_META[a.setId]?.color ?? null : null,
    helmetColor: h ? h.transmogColor || RARITY_META[h.rarity].color : null,
    helmetTier: h?.itemTier ?? 0,
    helmetRarityRank: h ? RARITY_RANK_MAP[h.rarity] ?? 0 : 0,
    bootsColor: b ? b.transmogColor || RARITY_META[b.rarity].color : null,
    bootsTier: b?.itemTier ?? 0,
    sashColor:
      sash && (sash.grade > 0 || sash.absorbedItem)
        ? SASH_GRADE_COLORS[Math.min(SASH_GRADE_COLORS.length - 1, Math.max(0, sash.grade))]
        : null,
    sashGrade: sash?.grade ?? 0,
    stanceColor: stanceDef.color,
    setMoteColor: topSetColor,
    setMoteCount: topSetCount >= 4 ? 3 : topSetCount >= 2 ? 2 : 0,
    relicStage: leg.relicActiveGlow ? leg.relicStage : 0,
    relicColor: relicDef?.color ?? null,
  };
}

function drawEquippedWeaponOverlay(
  c: CanvasRenderingContext2D,
  archetype: WeaponArchetype,
  color: string,
  tier: number,
  upgrade: number,
  evo: number,
  t: number,
  attacking: boolean,
  strikeCurve: number
) {
  c.save();
  const swingAngle = attacking ? -0.35 + strikeCurve * 1.45 : -0.45 + Math.sin(t * 0.004) * 0.08;
  c.rotate(swingAngle);
  c.lineCap = 'round';
  c.lineJoin = 'round';

  const glowStrength = Math.min(24, 6 + upgrade * 0.65 + evo * 2 + (tier >= 20 ? 6 : 0));
  c.shadowColor = color;
  c.shadowBlur = glowStrength;

  if (archetype === 'staff') {
    c.strokeStyle = '#94a3b8';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(0, 18);
    c.lineTo(0, -46);
    c.stroke();
    c.fillStyle = color;
    c.beginPath();
    c.arc(0, -52, 8.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#f8fafc';
    c.beginPath();
    c.arc(0, -52, 3.8, 0, Math.PI * 2);
    c.fill();
  } else if (archetype === 'bow') {
    c.strokeStyle = color;
    c.lineWidth = 3.4;
    c.beginPath();
    c.arc(-8, -14, 28, -1.05, 1.05);
    c.stroke();
    c.strokeStyle = 'rgba(248,250,252,0.85)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(6, -38);
    c.lineTo(6, 10);
    c.stroke();
  } else if (archetype === 'scythe') {
    c.strokeStyle = '#64748b';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 18);
    c.lineTo(0, -48);
    c.stroke();
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -48);
    c.quadraticCurveTo(28, -56, 36, -28);
    c.quadraticCurveTo(20, -40, 0, -34);
    c.closePath();
    c.fill();
    c.strokeStyle = '#f8fafc';
    c.lineWidth = 1.2;
    c.stroke();
  } else if (archetype === 'axe') {
    c.strokeStyle = '#94a3b8';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(0, 16);
    c.lineTo(0, -42);
    c.stroke();
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -40);
    c.quadraticCurveTo(20, -48, 22, -26);
    c.quadraticCurveTo(10, -20, 0, -26);
    c.closePath();
    c.fill();
    c.strokeStyle = '#f8fafc';
    c.lineWidth = 1.1;
    c.stroke();
  } else if (archetype === 'hammer') {
    c.strokeStyle = '#94a3b8';
    c.lineWidth = 3.6;
    c.beginPath();
    c.moveTo(0, 16);
    c.lineTo(0, -40);
    c.stroke();
    c.fillStyle = color;
    c.fillRect(-13, -50, 26, 15);
    c.strokeStyle = '#f8fafc';
    c.lineWidth = 1.3;
    c.strokeRect(-13, -50, 26, 15);
  } else if (archetype === 'dagger') {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-2, 0);
    c.lineTo(0, -28);
    c.lineTo(5, 0);
    c.closePath();
    c.fill();
    c.strokeStyle = '#fde68a';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-6, 0);
    c.lineTo(9, 0);
    c.stroke();
  } else if (archetype === 'spear') {
    c.strokeStyle = '#94a3b8';
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(0, 18);
    c.lineTo(0, -46);
    c.stroke();
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -64);
    c.lineTo(7, -43);
    c.lineTo(-7, -43);
    c.closePath();
    c.fill();
  } else {
    // sword / greatsword
    const bw = archetype === 'greatsword' ? 5.6 : 3.8;
    const bh = archetype === 'greatsword' ? 58 : 48;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-bw, 0);
    c.lineTo(-bw * 0.65, -bh + 10);
    c.lineTo(0, -bh);
    c.lineTo(bw * 0.65, -bh + 10);
    c.lineTo(bw, 0);
    c.closePath();
    c.fill();
    c.strokeStyle = '#f8fafc';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(0, -2);
    c.lineTo(0, -bh + 5);
    c.stroke();
    c.strokeStyle = tier >= 20 ? '#fde047' : '#e2e8f0';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(-10, 0);
    c.lineTo(10, 0);
    c.stroke();
    c.strokeStyle = '#64748b';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 1);
    c.lineTo(0, 11);
    c.stroke();
  }

  c.restore();
}

export function spawnParticles(
  pool: ArenaParticle[],
  x: number,
  y: number,
  count: number,
  opts: {
    color: string;
    kind?: ArenaParticle['kind'];
    speed?: number;
    size?: number;
    life?: number;
    spreadY?: number;
    gravity?: number;
    upward?: number;
  }
) {
  if (pool.length > 200) pool.splice(0, pool.length - 150);
  const kind = opts.kind ?? 'spark';
  const speed = opts.speed ?? 120;
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = speed * (0.35 + Math.random() * 0.85);
    pool.push({
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * (opts.spreadY ?? 18),
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - (opts.upward ?? 40),
      life: 0,
      maxLife: (opts.life ?? 0.5) * (0.65 + Math.random() * 0.55),
      size: (opts.size ?? 3.5) * (0.6 + Math.random() * 0.7),
      color: opts.color,
      kind,
      gravity: opts.gravity ?? (kind === 'ember' || kind === 'smoke' || kind === 'void' ? -30 : 210),
    });
  }
}

export function spawnShockwave(pool: ArenaParticle[], x: number, y: number, color: string, size = 56) {
  if (pool.length > 220) return;
  pool.push({
    x,
    y,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 0.36,
    size,
    color,
    kind: 'ring',
    gravity: 0,
  });
}

export function updateAndDrawParticles(c: CanvasRenderingContext2D, pool: ArenaParticle[], dt: number) {
  for (let i = pool.length - 1; i >= 0; i--) {
    const pt = pool[i];
    pt.life += dt;
    if (pt.life >= pt.maxLife) {
      pool.splice(i, 1);
      continue;
    }
    const p = pt.life / pt.maxLife;
    const alpha = 1 - p;

    if (pt.kind === 'ring') {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = alpha * 0.8;
      c.strokeStyle = pt.color;
      c.lineWidth = Math.max(1, 5 * (1 - p));
      c.beginPath();
      c.ellipse(pt.x, pt.y, pt.size * (0.25 + p * 1.15), pt.size * (0.15 + p * 0.52), 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
      continue;
    }

    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += (pt.gravity ?? 0) * dt;
    pt.vx *= 0.96;

    c.save();
    if (pt.kind !== 'smoke') {
      c.globalCompositeOperation = 'lighter';
    }
    c.globalAlpha = pt.kind === 'smoke' ? alpha * 0.35 : alpha * 0.92;
    c.fillStyle = pt.color;

    if (pt.kind === 'spark') {
      const len = Math.max(4, Math.hypot(pt.vx, pt.vy) * 0.032);
      const ang = Math.atan2(pt.vy, pt.vx);
      c.translate(pt.x, pt.y);
      c.rotate(ang);
      c.beginPath();
      c.ellipse(0, 0, len, pt.size * 0.45 * (1 - p * 0.5), 0, 0, Math.PI * 2);
      c.fill();
    } else if (pt.kind === 'coin') {
      c.fillStyle = '#fde047';
      c.strokeStyle = '#b45309';
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(pt.x, pt.y, pt.size, pt.size * 0.72, p * 4, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else if (pt.kind === 'feather') {
      c.translate(pt.x, pt.y);
      c.rotate(p * 3);
      c.beginPath();
      c.ellipse(0, 0, pt.size * 1.6, pt.size * 0.48, 0, 0, Math.PI * 2);
      c.fill();
    } else {
      c.beginPath();
      c.arc(pt.x, pt.y, pt.size * (pt.kind === 'smoke' ? 1 + p * 1.4 : 1 - p * 0.5), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
}

// ============================================================
// HIGH-CRAFT MULTI-LAYERED HERO RENDERER (6 CLASSES)
// ============================================================
const CLASS_PALETTE: Record<
  HeroClass,
  {
    primary: string;
    primaryDark: string;
    primaryLight: string;
    accent: string;
    cloak: string;
    cloakDark: string;
    eye: string;
    glow: string;
  }
> = {
  warrior: {
    primary: '#64748b',
    primaryDark: '#334155',
    primaryLight: '#cbd5e1',
    accent: '#f59e0b',
    cloak: '#b91c1c',
    cloakDark: '#450a0a',
    eye: '#fde68a',
    glow: '#f59e0b',
  },
  paladin: {
    primary: '#e2e8f0',
    primaryDark: '#64748b',
    primaryLight: '#ffffff',
    accent: '#fbbf24',
    cloak: '#1d4ed8',
    cloakDark: '#172554',
    eye: '#fef08a',
    glow: '#facc15',
  },
  mage: {
    primary: '#4338ca',
    primaryDark: '#1e1b4b',
    primaryLight: '#818cf8',
    accent: '#f59e0b',
    cloak: '#312e81',
    cloakDark: '#0f172a',
    eye: '#38bdf8',
    glow: '#818cf8',
  },
  necromancer: {
    primary: '#3b0764',
    primaryDark: '#1a0b2e',
    primaryLight: '#7e22ce',
    accent: '#10b981',
    cloak: '#2e1065',
    cloakDark: '#09070f',
    eye: '#34d399',
    glow: '#10b981',
  },
  archer: {
    primary: '#166534',
    primaryDark: '#052e16',
    primaryLight: '#4ade80',
    accent: '#d97706',
    cloak: '#15803d',
    cloakDark: '#052e16',
    eye: '#86efac',
    glow: '#4ade80',
  },
  ninja: {
    primary: '#27272a',
    primaryDark: '#09090b',
    primaryLight: '#52525b',
    accent: '#f43f5e',
    cloak: '#be123c',
    cloakDark: '#4c0519',
    eye: '#fb7185',
    glow: '#f43f5e',
  },
};

function drawRuneGroundAura(c: CanvasRenderingContext2D, x: number, y: number, t: number, pCol: string, sCol: string) {
  c.save();
  c.translate(x, y);
  c.scale(1, 0.3);
  c.globalCompositeOperation = 'lighter';

  // Outer glow pool
  const pool = c.createRadialGradient(0, 0, 8, 0, 0, 62);
  pool.addColorStop(0, pCol + '55');
  pool.addColorStop(1, pCol + '00');
  c.fillStyle = pool;
  c.beginPath();
  c.arc(0, 0, 62, 0, Math.PI * 2);
  c.fill();

  const rot = t * 0.0022;
  c.strokeStyle = pCol;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, 42, 0, Math.PI * 2);
  c.stroke();

  c.strokeStyle = sCol;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, 50, rot, rot + Math.PI * 0.65);
  c.stroke();
  c.beginPath();
  c.arc(0, 0, 50, rot + Math.PI, rot + Math.PI * 1.65);
  c.stroke();

  // Spinning rune diamond glyphs
  c.fillStyle = sCol;
  for (let i = 0; i < 6; i++) {
    const a = rot * 1.3 + (i * Math.PI * 2) / 6;
    const gx = Math.cos(a) * 42;
    const gy = Math.sin(a) * 42;
    c.beginPath();
    c.arc(gx, gy, 3.2, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawLayeredWings(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  primary: string,
  secondary: string
) {
  const flap = Math.sin(t * 0.0068) * 10;
  c.save();
  c.translate(x - 6, y - 10);
  c.shadowColor = primary;
  c.shadowBlur = 18;

  // Back right wing (smaller, perspective)
  c.save();
  c.globalAlpha = 0.62;
  c.fillStyle = primary;
  c.beginPath();
  c.moveTo(8, 2);
  c.quadraticCurveTo(28, -34 - flap * 0.45, 42, -22 - flap * 0.35);
  c.quadraticCurveTo(30, -4, 34, 8 - flap * 0.25);
  c.quadraticCurveTo(18, 8, 8, 12);
  c.closePath();
  c.fill();
  c.restore();

  // Primary sweeping left wing (3 feather tiers)
  for (let tier = 0; tier < 3; tier++) {
    const len = 62 - tier * 13;
    const lift = -26 + tier * 13 + flap * (1 - tier * 0.18);
    const g = c.createLinearGradient(0, 0, -len, lift);
    g.addColorStop(0, secondary);
    g.addColorStop(0.55, primary);
    g.addColorStop(1, primary + 'bb');
    c.fillStyle = g;
    c.globalAlpha = 0.9 - tier * 0.12;
    c.beginPath();
    c.moveTo(0, tier * 4);
    c.quadraticCurveTo(-len * 0.58, lift - 18, -len, lift);
    c.quadraticCurveTo(-len * 0.72, lift + 18, -len * 0.38, lift + 26);
    c.quadraticCurveTo(-14, 14 + tier * 3, 0, 10 + tier * 3);
    c.closePath();
    c.fill();
  }

  // Spine highlight vein
  c.strokeStyle = secondary;
  c.lineWidth = 2;
  c.globalAlpha = 0.85;
  c.beginPath();
  c.moveTo(0, 2);
  c.quadraticCurveTo(-30, -24 + flap, -58, -22 + flap);
  c.stroke();

  c.restore();
}

export function drawRichHero(
  c: CanvasRenderingContext2D,
  heroClass: HeroClass,
  x: number,
  y: number,
  t: number,
  attackAgeMs: number,
  cosmetic?: HeroVisualCosmetics
) {
  const pal = CLASS_PALETTE[heroClass];
  const attacking = attackAgeMs < 260;
  const atkP = attacking ? attackAgeMs / 260 : 0;
  const strikeCurve = attacking ? Math.sin(atkP * Math.PI) : 0;
  const lunge = strikeCurve * 34;
  const bob = Math.sin(t * 0.0052) * 2.5;
  const breathe = Math.sin(t * 0.0044) * 0.018;
  const tilt = strikeCurve * 0.11 + Math.sin(t * 0.0028) * 0.012;
  const hx = x + lunge;
  const footY = y + 48;

  c.save();

  // Dynamic ambient light pool on ground beneath hero (reflects Uzmanlık 2.0 branch!)
  const poolColor = cosmetic?.spec2AccentColor ?? pal.glow;
  const pool = c.createRadialGradient(hx, footY, 6, hx, footY, 64);
  pool.addColorStop(0, poolColor + '44');
  pool.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = pool;
  c.beginPath();
  c.ellipse(hx, footY, 64, 18, 0, 0, Math.PI * 2);
  c.fill();

  // Ground Aura (V3)
  const auraDef = getCosmeticById(cosmetic?.auraId);
  if (auraDef) {
    drawRuneGroundAura(c, hx, footY - 2, t, auraDef.primaryColor, auraDef.secondaryColor);
  }

  // Active Combat Stance Ground Ring
  const gear = cosmetic?.gear;
  if (gear?.stanceColor) {
    c.save();
    c.strokeStyle = gear.stanceColor;
    c.globalAlpha = 0.36 + Math.sin(t * 0.0065) * 0.14;
    c.lineWidth = 2.2;
    c.setLineDash([10, 7]);
    c.lineDashOffset = -t * 0.025;
    c.beginPath();
    c.ellipse(hx, footY - 1, 52, 13.5, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  // Contact shadow grounded under boots
  c.fillStyle = 'rgba(0,0,0,0.62)';
  c.beginPath();
  c.ellipse(hx, footY, 34, 9.5, 0, 0, Math.PI * 2);
  c.fill();

  // Equipped Boots ember glow at ground level
  if (gear?.bootsColor && ((gear.bootsTier ?? 0) > 0 || gear.bootsColor !== '#9ca3af')) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    const bGrad = c.createRadialGradient(hx, footY - 2, 2, hx, footY - 2, 30);
    bGrad.addColorStop(0, gear.bootsColor + '66');
    bGrad.addColorStop(1, gear.bootsColor + '00');
    c.fillStyle = bGrad;
    c.beginPath();
    c.ellipse(hx, footY - 2, 30, 8, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // Cosmetic Wings behind painted hero
  const wingDef = getCosmeticById(cosmetic?.wingId);
  if (wingDef) {
    drawLayeredWings(c, hx - 8, y - 6 + bob, t, wingDef.primaryColor, wingDef.secondaryColor);
  }

  // Equipped Omuz Kuşağı (Sash) fluttering scarf behind hero shoulder
  if (gear?.sashColor) {
    const sway = Math.sin(t * 0.0065) * 7 + lunge * 0.18;
    const sway2 = Math.cos(t * 0.0052) * 5;
    c.save();
    c.translate(hx - 14, footY - 76 + bob);
    c.shadowColor = gear.sashColor;
    c.shadowBlur = 10 + (gear.sashGrade ?? 0) * 3;
    c.fillStyle = gear.sashColor;
    c.globalAlpha = 0.88;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(-24 - sway * 0.4, 14 + sway2, -40 - sway, 40 + sway2);
    c.lineTo(-28 - sway, 48 + sway2);
    c.quadraticCurveTo(-12 - sway * 0.3, 22, 6, 8);
    c.closePath();
    c.fill();
    c.strokeStyle = '#fde68a';
    c.lineWidth = 1.1;
    c.stroke();
    c.restore();
  }

  const sprite = getHeroSprite(heroClass);
  const targetH = HERO_SPRITE_HEIGHT[heroClass];

  // Armor rarity/set rim aura behind hero torso
  if (gear?.armorColor) {
    c.save();
    c.translate(hx, footY - targetH * 0.48 + bob);
    c.globalCompositeOperation = 'lighter';
    const aCol = gear.armorSetColor ?? gear.armorColor;
    const aGrad = c.createRadialGradient(0, 0, 6, 0, 0, targetH * 0.34);
    aGrad.addColorStop(0, aCol + '36');
    aGrad.addColorStop(1, aCol + '00');
    c.fillStyle = aGrad;
    c.beginPath();
    c.arc(0, 0, targetH * 0.34, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  if (sprite) {
    const aspect = sprite.naturalWidth / Math.max(1, sprite.naturalHeight);
    const drawH = targetH;
    const drawW = drawH * aspect;

    // Motion afterimage ghost behind hero during attack swing
    if (attacking && strikeCurve > 0.15) {
      c.save();
      c.translate(hx - 18 * strikeCurve, footY + bob);
      c.rotate(tilt * 0.6);
      c.scale(1 - breathe * 0.5, 1 + breathe);
      c.globalAlpha = 0.24 * strikeCurve;
      c.drawImage(sprite, -drawW * 0.46, -drawH + 4, drawW, drawH);
      c.restore();
    }

    // Main painted hero sprite anchored firmly at boots
    c.save();
    c.translate(hx, footY + bob);
    c.rotate(tilt);
    c.scale(1 - breathe * 0.45, 1 + breathe);

    if (cosmetic?.weaponGlow) {
      c.shadowColor = cosmetic.weaponGlow.color;
      c.shadowBlur = 12 + cosmetic.weaponGlow.intensity * 16 + Math.sin(t * 0.012) * 4;
    } else if (gear?.armorColor) {
      c.shadowColor = gear.armorColor;
      c.shadowBlur = 10 + ((gear.armorTier ?? 0) >= 20 ? 8 : 0);
    } else {
      c.shadowColor = 'rgba(0,0,0,0.68)';
      c.shadowBlur = 12;
      c.shadowOffsetY = 2;
    }

    c.drawImage(sprite, -drawW * 0.46, -drawH + 4, drawW, drawH);
    c.restore();
  } else {
    // Lightweight dark silhouette fallback while PNG finishes decoding
    c.save();
    c.translate(hx, footY + bob);
    c.fillStyle = pal.primaryDark;
    c.globalAlpha = 0.65;
    c.beginPath();
    c.ellipse(0, -targetH * 0.45, 22, targetH * 0.42, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // Equipped Shoulder Pauldron Accent Badges on Hero silhouette
  if (gear?.armorColor) {
    c.save();
    c.translate(hx, footY - targetH * 0.58 + bob);
    c.fillStyle = gear.armorColor;
    c.strokeStyle = gear.armorSetColor ?? '#fde68a';
    c.lineWidth = 1.1;
    c.globalAlpha = 0.85;
    c.shadowColor = gear.armorColor;
    c.shadowBlur = 8;
    // Left pauldron glint
    c.beginPath();
    c.moveTo(-19, 2);
    c.quadraticCurveTo(-15, -8, -7, -2);
    c.quadraticCurveTo(-14, 5, -19, 2);
    c.fill();
    c.stroke();
    // Chest gem / rune emblem
    c.fillStyle = gear.armorSetColor ?? '#f8fafc';
    c.beginPath();
    c.moveTo(2, 4);
    c.lineTo(6, 9);
    c.lineTo(2, 14);
    c.lineTo(-2, 9);
    c.closePath();
    c.fill();
    c.restore();
  }

  // Equipped Helmet Crown / Crest above hero head
  if (gear?.helmetColor && ((gear.helmetRarityRank ?? 0) >= 2 || (gear.helmetTier ?? 0) > 0)) {
    const isCrown = (gear.helmetRarityRank ?? 0) >= 5 || (gear.helmetTier ?? 0) >= 20;
    const isHorned = (gear.helmetRarityRank ?? 0) >= 4;
    c.save();
    c.translate(hx, footY - targetH + 4 + bob + Math.sin(t * 0.006) * 2);
    c.shadowColor = gear.helmetColor;
    c.shadowBlur = isCrown ? 14 : 8;
    c.fillStyle = gear.helmetColor;
    c.strokeStyle = '#fef3c7';
    c.lineWidth = 1;
    if (isCrown) {
      c.beginPath();
      c.moveTo(-11, 2);
      c.lineTo(-13, -9);
      c.lineTo(-5, -3);
      c.lineTo(0, -13);
      c.lineTo(5, -3);
      c.lineTo(13, -9);
      c.lineTo(11, 2);
      c.closePath();
      c.fill();
      c.stroke();
    } else if (isHorned) {
      c.beginPath();
      c.moveTo(-9, 2);
      c.quadraticCurveTo(-16, -7, -11, -12);
      c.quadraticCurveTo(-8, -3, -4, 1);
      c.moveTo(9, 2);
      c.quadraticCurveTo(16, -7, 11, -12);
      c.quadraticCurveTo(8, -3, 4, 1);
      c.fill();
      c.stroke();
    } else {
      c.beginPath();
      c.moveTo(0, -8);
      c.lineTo(5, -2);
      c.lineTo(0, 3);
      c.lineTo(-5, -2);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  // Equipped Weapon Floating/Held Silhouette (with evolving Relic Weapon energy rings!)
  if (gear?.weaponArchetype && gear.weaponColor) {
    c.save();
    c.translate(hx + 25, footY - targetH * 0.43 + bob);
    if ((gear.relicStage ?? 0) > 0 && gear.relicColor) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      const rStage = gear.relicStage ?? 1;
      const rRad = 18 + rStage * 4;
      c.strokeStyle = gear.relicColor;
      c.globalAlpha = 0.35 + Math.sin(t * 0.008) * 0.14;
      c.lineWidth = 1.6 + rStage * 0.25;
      c.beginPath();
      c.arc(2, -18, rRad, t * 0.003, t * 0.003 + Math.PI * 1.45);
      c.stroke();
      if (rStage >= 3) {
        c.beginPath();
        c.arc(2, -18, rRad + 7, -t * 0.004, -t * 0.004 + Math.PI * 1.25);
        c.stroke();
      }
      c.restore();
    }
    drawEquippedWeaponOverlay(
      c,
      gear.weaponArchetype,
      gear.weaponColor,
      gear.weaponTier ?? 0,
      gear.weaponUpgrade ?? 0,
      gear.weaponEvo ?? 0,
      t,
      attacking,
      strikeCurve
    );
    c.restore();
  }

  // Orbiting Set Resonance Motes (2pc = 2 motes, 4pc = 3 motes)
  if (gear?.setMoteColor && (gear.setMoteCount ?? 0) > 0) {
    c.save();
    c.translate(hx, footY - targetH * 0.48 + bob);
    c.globalCompositeOperation = 'lighter';
    const mc = gear.setMoteCount ?? 2;
    for (let i = 0; i < mc; i++) {
      const ang = t * 0.0028 + (i * Math.PI * 2) / mc;
      const mx = Math.cos(ang) * 44;
      const my = Math.sin(ang) * 16;
      c.fillStyle = gear.setMoteColor;
      c.shadowColor = gear.setMoteColor;
      c.shadowBlur = 10;
      c.beginPath();
      c.arc(mx, my, 3.2, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  // Additive slash crescent arc VFX in front of hero on attack
  if (attacking) {
    c.save();
    c.translate(hx + 34, footY - targetH * 0.48 + bob);
    c.globalCompositeOperation = 'lighter';
    const smColor = cosmetic?.weaponGlow?.color ?? cosmetic?.spec2AccentColor ?? pal.glow;
    const arcEnd = -0.85 + Math.sin(atkP * Math.PI) * 2.1;

    c.globalAlpha = (1 - atkP) * 0.78;
    c.strokeStyle = smColor;
    c.lineWidth = 14 * (1 - atkP * 0.52);
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 0, 50, arcEnd - 1.15, arcEnd);
    c.stroke();

    c.strokeStyle = '#ffffff';
    c.lineWidth = 4 * (1 - atkP * 0.52);
    c.beginPath();
    c.arc(0, 0, 52, arcEnd - 0.82, arcEnd);
    c.stroke();
    c.restore();
  }

  c.restore();
}

// ============================================================
// HIGH-CRAFT DISTINCT ENEMY & BOSS ARCHETYPES
// ============================================================
export function drawRichEnemy(
  c: CanvasRenderingContext2D,
  e: EnemyEntity,
  x: number,
  y: number,
  t: number,
  enemyAttackAgeMs = 9999
) {
  const spriteKey: EnemyKindKey = e.kind in ENEMY_SPRITE_URLS ? e.kind : e.isBoss ? 'boss' : 'skeleton';
  const isFloat = spriteKey === 'wraith';
  const isWide = spriteKey === 'dragon' || spriteKey === 'golem' || spriteKey === 'demon';
  const baseH = ENEMY_SPRITE_HEIGHT[spriteKey];
  const targetH = e.isBoss && spriteKey !== 'boss' ? Math.min(182, Math.round(baseH * 1.18)) : baseH;
  const flash = e.hitFlash > 0;
  const frozen = e.frozenTimer > 0;
  const attacking = enemyAttackAgeMs < 290;
  const atkP = attacking ? enemyAttackAgeMs / 290 : 0;
  const atkLunge = attacking ? -Math.sin(atkP * Math.PI) * (e.isBoss ? 44 : 30) : 0;
  const atkTilt = attacking ? -Math.sin(atkP * Math.PI) * 0.12 : 0;
  const bob = isFloat
    ? Math.sin(t * 0.0052 + 1.1) * 7 - 10
    : Math.sin(t * 0.0042 + 1.5) * 1.8;
  const breathe = Math.sin(t * 0.0046 + 0.9) * (spriteKey === 'dragon' ? 0.022 : 0.017);
  const hitRecoil = flash ? 6 : 0;
  const ex = x + hitRecoil + atkLunge;
  const footY = y + 48;

  c.save();

  // Dynamic ground ambient pool for Boss / Goblin / Elite / Dragon
  if (e.isBoss || e.variant === 'goblin' || e.variant === 'elite' || frozen) {
    const gc = frozen
      ? '#38bdf8'
      : e.bossPhase2
        ? '#a855f7'
        : e.isBoss
          ? '#f59e0b'
          : e.variant === 'goblin'
            ? '#facc15'
            : '#c084fc';
    const poolR = e.isBoss ? 92 : isWide ? 68 : 54;
    const pool = c.createRadialGradient(ex, footY, 6, ex, footY, poolR);
    pool.addColorStop(0, gc + '55');
    pool.addColorStop(1, gc + '00');
    c.fillStyle = pool;
    c.beginPath();
    c.ellipse(ex, footY, poolR, e.isBoss ? 22 : 16, 0, 0, Math.PI * 2);
    c.fill();
  }

  // Contact shadow grounded under feet/claws
  const shadowRx = e.isBoss ? 56 : spriteKey === 'dragon' ? 62 : isWide ? 48 : 34;
  c.fillStyle = 'rgba(0,0,0,0.62)';
  c.beginPath();
  c.ellipse(ex, footY, shadowRx, e.isBoss ? 12 : 9.5, 0, 0, Math.PI * 2);
  c.fill();

  // Boss Rune Halo / Spiked Crown Ring behind sprite
  if (e.isBoss) {
    c.save();
    c.translate(ex, footY - targetH * 0.52 + bob);
    c.globalCompositeOperation = 'lighter';
    const fast = e.chargingSpecial;
    const pCol = e.bossPhase2 ? '#a855f7' : fast ? '#ef4444' : '#f59e0b';
    const pulse = fast ? 0.68 + Math.sin(t * 0.025) * 0.28 : 0.36 + Math.sin(t * 0.006) * 0.14;
    const ringR = targetH * 0.43 + Math.sin(t * 0.014) * 4;
    c.strokeStyle = pCol;
    c.globalAlpha = pulse;
    c.lineWidth = fast ? 4.5 : 2.8;
    c.beginPath();
    c.arc(0, 0, ringR, 0, Math.PI * 2);
    c.stroke();

    const rot = t * 0.0018;
    c.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = rot + (i * Math.PI * 2) / 8;
      c.beginPath();
      c.moveTo(Math.cos(a) * (ringR - 4), Math.sin(a) * (ringR - 4));
      c.lineTo(Math.cos(a) * (ringR + 12), Math.sin(a) * (ringR + 12));
      c.stroke();
    }
    c.restore();
  }

  // Soft golden flash halo behind sprite on hit (keeps art crisp instead of white box!)
  if (flash) {
    c.save();
    c.translate(ex, footY - targetH * 0.46 + bob);
    c.globalCompositeOperation = 'lighter';
    const fg = c.createRadialGradient(0, 0, 4, 0, 0, targetH * 0.52);
    fg.addColorStop(0, 'rgba(254, 240, 138, 0.5)');
    fg.addColorStop(1, 'rgba(254, 240, 138, 0)');
    c.fillStyle = fg;
    c.beginPath();
    c.arc(0, 0, targetH * 0.52, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  const sprite = getEnemySprite(spriteKey);
  if (sprite) {
    const aspect = sprite.naturalWidth / Math.max(1, sprite.naturalHeight);
    const drawH = targetH;
    const drawW = drawH * aspect;

    c.save();
    c.translate(ex, footY + bob);
    const tilt = flash ? 0.07 : attacking ? atkTilt : e.chargingSpecial ? -0.05 : Math.sin(t * 0.003 + 2.1) * 0.012;
    c.rotate(tilt);
    c.scale(1 - breathe * 0.42, 1 + breathe);

    if (flash) {
      c.shadowColor = '#fde68a';
      c.shadowBlur = 18;
    } else if (frozen) {
      c.shadowColor = '#38bdf8';
      c.shadowBlur = 20;
    } else if (e.k150Phase !== undefined) {
      const mTier = e.milestoneTier ?? 150;
      const tierCol =
        mTier >= 1000
          ? e.k150Phase === 4
            ? '#fde047'
            : '#f43f5e'
          : mTier >= 500
          ? '#c084fc'
          : mTier >= 300
          ? '#facc15'
          : mTier >= 200
          ? '#22d3ee'
          : '#fb7185';
      c.shadowColor = tierCol;
      c.shadowBlur = 18 + e.k150Phase * 5;
    } else if (e.bossPhase2) {
      c.shadowColor = '#a855f7';
      c.shadowBlur = 18;
    } else if (e.chargingSpecial) {
      c.shadowColor = '#ef4444';
      c.shadowBlur = 20;
    } else if (e.isBoss) {
      c.shadowColor = '#f59e0b';
      c.shadowBlur = 14;
    } else if (e.variant === 'elite') {
      c.shadowColor = '#c084fc';
      c.shadowBlur = 14;
    } else {
      c.shadowColor = 'rgba(0,0,0,0.72)';
      c.shadowBlur = 12;
      c.shadowOffsetY = 2;
    }

    c.drawImage(sprite, -drawW * 0.5, -drawH + 4, drawW, drawH);
    c.restore();
  } else {
    // Lightweight dark silhouette fallback while PNG finishes decoding
    c.save();
    c.translate(ex, footY + bob);
    c.fillStyle = '#1e293b';
    c.globalAlpha = 0.65;
    c.beginPath();
    c.ellipse(0, -targetH * 0.45, 28, targetH * 0.42, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // Orbiting frost crystal shards when frozen
  if (frozen) {
    c.save();
    c.translate(ex, footY - targetH * 0.46 + bob);
    c.fillStyle = '#bae6fd';
    c.strokeStyle = '#0284c7';
    c.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      const a = t * 0.004 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(a) * (targetH * 0.34);
      const sy = Math.sin(a) * 14;
      c.beginPath();
      c.moveTo(sx, sy - 8);
      c.lineTo(sx + 5, sy);
      c.lineTo(sx, sy + 8);
      c.lineTo(sx - 5, sy);
      c.closePath();
      c.fill();
      c.stroke();
    }
    c.restore();
  }

  // K150/K200/K300/K500/K1000 Milestone Boss Phase Rings & Elemental Arcs
  if (e.isBoss && e.k150Phase !== undefined && e.k150Phase >= 2) {
    c.save();
    c.translate(ex, footY - targetH * 0.5 + bob);
    c.globalCompositeOperation = 'lighter';
    const ph = e.k150Phase;
    const mTier = e.milestoneTier ?? 150;
    const isP3Plus = ph >= 3;
    const isP4 = ph === 4;
    const ringR = targetH * (isP4 ? 0.56 : isP3Plus ? 0.5 : 0.44) + Math.sin(t * 0.008) * 4;
    const ringColor =
      mTier >= 1000
        ? isP4
          ? 'rgba(253,224,71,0.78)'
          : 'rgba(244,63,94,0.7)'
        : mTier >= 500
        ? 'rgba(192,132,252,0.7)'
        : mTier >= 300
        ? 'rgba(250,204,21,0.68)'
        : mTier >= 200
        ? 'rgba(34,211,238,0.68)'
        : isP3Plus
        ? 'rgba(244,63,94,0.68)'
        : 'rgba(217,70,239,0.58)';
    c.strokeStyle = ringColor;
    c.lineWidth = isP4 ? 3 : isP3Plus ? 2.5 : 1.8;
    c.beginPath();
    c.arc(0, 0, ringR, 0, Math.PI * 2);
    c.stroke();

    const arcCount = isP4 ? 6 : isP3Plus ? 4 : 2;
    for (let i = 0; i < arcCount; i++) {
      const a0 = t * (isP4 ? 0.022 : isP3Plus ? 0.016 : 0.01) + (i * Math.PI * 2) / arcCount;
      const sx = Math.cos(a0) * ringR;
      const sy = Math.sin(a0) * ringR;
      c.strokeStyle =
        mTier >= 1000
          ? i % 3 === 0
            ? '#f43f5e'
            : i % 3 === 1
            ? '#22d3ee'
            : '#fde047'
          : mTier >= 500
          ? i % 2 === 0
            ? '#c084fc'
            : '#f0abfc'
          : mTier >= 300
          ? i % 2 === 0
            ? '#fde047'
            : '#ffffff'
          : mTier >= 200
          ? i % 2 === 0
            ? '#22d3ee'
            : '#a5f3fc'
          : isP3Plus
          ? i % 2 === 0
            ? '#fb7185'
            : '#fbbf24'
          : '#f0abfc';
      c.lineWidth = isP4 ? 2.8 : isP3Plus ? 2.2 : 1.6;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(sx * 0.65 + (Math.random() - 0.5) * 18, sy * 0.65 + (Math.random() - 0.5) * 18);
      c.lineTo(sx * 0.35 + (Math.random() - 0.5) * 26, sy * 0.35 + (Math.random() - 0.5) * 26);
      c.stroke();
    }
    c.restore();
  }

  // Milestone Boss Special Attack Telegraph Warning (pulsing ground ring + radial countdown arc)
  if (
    e.isBoss &&
    e.k150Phase !== undefined &&
    e.k150SpecialTimer !== undefined &&
    e.k150SpecialTimer > 0 &&
    e.k150SpecialTimer <= 1.9 &&
    (e.staggeredUntil ?? 0) <= Date.now()
  ) {
    const progress = Math.max(0, Math.min(1, 1 - e.k150SpecialTimer / 1.9));
    const pulse = 0.55 + Math.sin(t * 0.028) * 0.35;
    const mTier = e.milestoneTier ?? 150;
    const warnColor =
      mTier >= 1000
        ? 'rgba(253,224,71,'
        : mTier >= 500
        ? 'rgba(192,132,252,'
        : mTier >= 300
        ? 'rgba(250,204,21,'
        : mTier >= 200
        ? 'rgba(34,211,238,'
        : 'rgba(244,63,94,';
    c.save();
    c.translate(ex, footY + 4);
    c.scale(1, 0.36);
    const outerR = targetH * (0.62 + progress * 0.14);
    c.strokeStyle = `${warnColor}${(0.35 + progress * 0.5 * pulse).toFixed(2)})`;
    c.lineWidth = 4 + progress * 4;
    c.beginPath();
    c.arc(0, 0, outerR, 0, Math.PI * 2);
    c.stroke();

    // Expanding inner danger fill
    c.fillStyle = `${warnColor}${(0.08 + progress * 0.22 * pulse).toFixed(2)})`;
    c.beginPath();
    c.arc(0, 0, outerR * progress, 0, Math.PI * 2);
    c.fill();

    // Sweeping radial charge arc
    c.strokeStyle = `rgba(255,255,255,${(0.65 + pulse * 0.3).toFixed(2)})`;
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, 0, outerR + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    c.stroke();
    c.restore();
  }

  // Boss Phase 2 crackling lightning arcs!
  if (e.isBoss && e.bossPhase2) {
    c.save();
    c.translate(ex, footY - targetH * 0.52 + bob);
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = Math.random() > 0.45 ? '#e879f9' : '#f43f5e';
    c.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const a0 = t * 0.01 + i * 3.1;
      const sx = Math.cos(a0) * 34;
      const sy = Math.sin(a0) * 34;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(sx + (Math.random() - 0.5) * 28, sy + (Math.random() - 0.5) * 28);
      c.lineTo(sx + (Math.random() - 0.5) * 42, sy + (Math.random() - 0.5) * 42);
      c.stroke();
    }
    c.restore();
  }

  c.restore();
}

// ============================================================
// EXPRESSIVE MINIATURE PET RENDERER
// ============================================================
export function drawRichPet(
  c: CanvasRenderingContext2D,
  petId: PetId,
  color: string,
  x: number,
  y: number,
  t: number,
  role?: PetRoleId,
  evoTier = 0
) {
  c.save();
  c.translate(x, y);

  const evo = PET_EVO_DEFS[Math.max(0, Math.min(2, evoTier))] ?? PET_EVO_DEFS[0];
  const roleColor = role ? PET_ROLE_DEFS[role].color : color;
  const glowR = 34 * evo.scaleMult;

  // Soft ambient companion halo tinted by active Pet Role
  const glow = c.createRadialGradient(0, 0, 4, 0, 0, glowR);
  glow.addColorStop(0, roleColor + (evoTier >= 2 ? '72' : evoTier === 1 ? '58' : '44'));
  glow.addColorStop(1, roleColor + '00');
  c.fillStyle = glow;
  c.beginPath();
  c.arc(0, 0, glowR, 0, Math.PI * 2);
  c.fill();

  // Evolving Pet Role ring (visible on Usta & Kadim evolutions!)
  if (evoTier >= 1) {
    c.save();
    c.strokeStyle = roleColor;
    c.globalAlpha = 0.55 + Math.sin(t * 0.008) * 0.2;
    c.lineWidth = evoTier >= 2 ? 2.4 : 1.6;
    c.setLineDash(evoTier >= 2 ? [8, 4] : [5, 5]);
    c.lineDashOffset = -t * 0.025;
    c.beginPath();
    c.arc(0, 0, 26 * evo.scaleMult, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  const sprite = getPetSprite(petId);
  const targetH = (PET_SPRITE_HEIGHT[petId] ?? 54) * evo.scaleMult;
  if (sprite) {
    const aspect = sprite.naturalWidth / Math.max(1, sprite.naturalHeight);
    const drawH = targetH;
    const drawW = drawH * aspect;
    const breathe = Math.sin(t * 0.0072) * 0.03;
    const tilt = Math.sin(t * 0.0046) * 0.04;
    c.rotate(tilt);
    c.scale(1 - breathe * 0.4, 1 + breathe);
    c.shadowColor = evoTier >= 1 ? roleColor : 'rgba(0,0,0,0.65)';
    c.shadowBlur = evoTier >= 2 ? 18 : evoTier === 1 ? 12 : 10;
    c.shadowOffsetY = 2;
    c.drawImage(sprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
  } else {
    c.fillStyle = color;
    c.globalAlpha = 0.65;
    c.beginPath();
    c.arc(0, 0, 12 * evo.scaleMult, 0, Math.PI * 2);
    c.fill();
  }

  c.restore();
}

// ============================================================
// HIGH-IMPACT VFX RENDERER (RIBBONS, COMETS, FORKED LIGHTNING)
// ============================================================
export function drawRichVfx(
  c: CanvasRenderingContext2D,
  vfxType: 'slash' | 'fireball' | 'frost' | 'meteor' | 'shuriken' | 'lightning' | 'lifesteal' | 'bossHit',
  color: string,
  p: number,
  heroX: number,
  heroY: number,
  ex: number,
  ey: number,
  w: number,
  h: number
) {
  c.save();
  const alpha = 1 - p;
  c.globalCompositeOperation = 'lighter';

  if (vfxType === 'slash') {
    const r = 40 + p * 26;
    c.globalAlpha = alpha;
    // Outer glow arc
    c.strokeStyle = color;
    c.lineWidth = 16 * (1 - p) + 2;
    c.beginPath();
    c.arc(ex - 12, ey, r, -Math.PI * 0.58, Math.PI * 0.42);
    c.stroke();
    // White hot core
    c.strokeStyle = '#ffffff';
    c.lineWidth = 5 * (1 - p) + 1;
    c.beginPath();
    c.arc(ex - 12, ey, r + 2, -Math.PI * 0.5, Math.PI * 0.36);
    c.stroke();
    // Impact starburst
    if (p < 0.35) {
      const sp = 1 - p / 0.35;
      c.strokeStyle = '#fef08a';
      c.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + 0.3;
        c.beginPath();
        c.moveTo(ex, ey);
        c.lineTo(ex + Math.cos(a) * 38 * sp, ey + Math.sin(a) * 38 * sp);
        c.stroke();
      }
    }
  } else if (vfxType === 'fireball' || vfxType === 'frost') {
    const px = heroX + 26 + (ex - heroX - 26) * Math.min(1, p * 1.35);
    const py = ey + Math.sin(p * 10) * 6;
    // Tapered comet trail
    const trailGrad = c.createLinearGradient(px - 68, py, px + 14, py);
    trailGrad.addColorStop(0, 'rgba(0,0,0,0)');
    trailGrad.addColorStop(0.65, color);
    trailGrad.addColorStop(1, '#ffffff');
    c.globalAlpha = alpha * 0.9;
    c.fillStyle = trailGrad;
    c.beginPath();
    c.moveTo(px - 70, py);
    c.lineTo(px + 6, py - 14);
    c.lineTo(px + 18, py);
    c.lineTo(px + 6, py + 14);
    c.closePath();
    c.fill();
    // Core
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(px + 4, py, 8, 0, Math.PI * 2);
    c.fill();
  } else if (vfxType === 'shuriken') {
    const px = heroX + 26 + (ex - heroX - 26) * Math.min(1, p * 1.45);
    const py = ey + Math.sin(p * 8) * 4;
    c.save();
    c.translate(px, py);
    c.rotate(p * 22);
    c.globalAlpha = alpha;
    c.fillStyle = color;
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.beginPath();
      c.moveTo(0, -3);
      c.lineTo(18, 0);
      c.lineTo(0, 3);
      c.closePath();
      c.fill();
    }
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(0, 0, 4, 0, Math.PI * 2);
    c.fill();
    c.restore();
  } else if (vfxType === 'meteor') {
    const progress = Math.min(1, p * 1.3);
    const mx = ex + 80 * (1 - progress);
    const my = -40 + (ey + 40) * progress;
    // Blazing cone
    const cone = c.createLinearGradient(mx + 60, my - 80, mx, my);
    cone.addColorStop(0, 'rgba(249,115,22,0)');
    cone.addColorStop(1, 'rgba(251,146,60,0.85)');
    c.fillStyle = cone;
    c.beginPath();
    c.moveTo(mx + 68, my - 88);
    c.lineTo(mx - 22, my - 10);
    c.lineTo(mx + 22, my + 12);
    c.closePath();
    c.fill();
    c.fillStyle = '#fef08a';
    c.shadowColor = '#f97316';
    c.shadowBlur = 28;
    c.beginPath();
    c.arc(mx, my, 24, 0, Math.PI * 2);
    c.fill();
    // Impact shockwave
    if (p > 0.65) {
      const sp = (p - 0.65) / 0.35;
      c.strokeStyle = '#fb923c';
      c.lineWidth = 8 * (1 - sp);
      c.globalAlpha = 1 - sp;
      c.beginPath();
      c.ellipse(ex, ey + 38, 120 * sp, 32 * sp, 0, 0, Math.PI * 2);
      c.stroke();
    }
  } else if (vfxType === 'lightning') {
    // Brief sky flash
    if (p < 0.25) {
      c.fillStyle = `rgba(56, 189, 248, ${(1 - p / 0.25) * 0.22})`;
      c.fillRect(0, 0, w, h);
    }
    const drawBolt = (width: number, col: string) => {
      c.strokeStyle = col;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(ex - 20, 0);
      c.lineTo(ex + 16, ey * 0.32);
      c.lineTo(ex - 18, ey * 0.62);
      c.lineTo(ex + 8, ey * 0.82);
      c.lineTo(ex, ey + 10);
      c.stroke();
      // Fork branches
      c.beginPath();
      c.moveTo(ex + 16, ey * 0.32);
      c.lineTo(ex + 44, ey * 0.52);
      c.moveTo(ex - 18, ey * 0.62);
      c.lineTo(ex - 46, ey * 0.85);
      c.stroke();
    };
    c.globalAlpha = alpha;
    drawBolt(10, '#38bdf8');
    drawBolt(3.5, '#ffffff');
  } else if (vfxType === 'lifesteal') {
    c.globalAlpha = alpha;
    c.strokeStyle = '#34d399';
    c.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(heroX, heroY - p * 34 + i * 10, 18 + p * 18, p * 4, p * 4 + Math.PI * 1.1);
      c.stroke();
    }
  } else if (vfxType === 'bossHit') {
    c.globalCompositeOperation = 'source-over';
    const vig = c.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, w * 0.62);
    vig.addColorStop(0, 'rgba(239, 68, 68, 0)');
    vig.addColorStop(1, `rgba(220, 38, 38, ${alpha * 0.55})`);
    c.fillStyle = vig;
    c.fillRect(0, 0, w, h);
  }

  c.restore();
}

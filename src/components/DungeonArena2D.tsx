import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Crown,
  Flame,
  FlaskConical,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Skull,
  Sliders,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { HERO_CLASSES } from '../data/classes';
import {
  CombatStanceId,
  getActiveStanceDef,
  getClassStances,
} from '../data/combatStances';
import { getDifficultyLabel, getZoneForFloor, isBossFloor } from '../data/dungeon';
import { BOSS_MECHANIC_META } from '../data/activeEndgameSystems';
import {
  CombatText,
  ComputedStats,
  EnemyEntity,
  HeroClass,
  PauseReason,
  PlayerProgress,
  SkillNode,
  SpecialDungeonMode,
} from '../types/game';
import {
  ELITE_AFFIX_META,
  MAX_DUNGEON_TICKETS,
  PET_DEFS,
  SPECIAL_DUNGEON_DEFS,
} from '../data/petsAndQuests';
import {
  DIFFICULTY_META,
  getPotionCooldown,
  getPotionHealPct,
  getPotionUpgradeCost,
  getPrestigeDifficultyTier,
  POTION_MAX_LEVEL,
  SKILL_MASTERY_META,
} from '../utils/statsEngine';
import { getCosmeticById, getWeaponGlowColor } from '../data/v3Systems';
import { formatCompactMult, formatDamageNum, getActiveWorldEvent, getDungeonTierMults, getMilestoneBossMeta, getShadowMercBonusLabel, MAX_DUNGEON_TIER, ULTIMATE_DEFS } from '../data/v5Systems';
import { TITLE_DEFS } from '../data/grandSystems';
import { SPEC2_BRANCHES } from '../data/spec2System';
import { ensureSpec2State } from '../utils/spec2Engine';
import { getElementSynergyMult, getZoneThemeForFloor } from '../utils/zoneThemes';
import {
  classifyCombatTextBucket,
  CombatMeterSnapshot,
  createEmptyMeter,
  parseDamageAmount,
  recordDamageIntoMeter,
} from '../utils/combatMeter';
import { CombatMeterStrip } from './CombatMeterStrip';
import {
  ArenaParticle,
  buildHeroGearVisuals,
  drawRichEnemy,
  drawRichHero,
  drawRichPet,
  drawRichVfx,
  spawnParticles,
  spawnShockwave,
  updateAndDrawParticles,
} from '../game/arenaRenderer';
import dungeonBgStone from '../assets/images/dungeon_bg_stone_1797573823971.jpg';
import bgAct2Frost from '../assets/images/bg_act2_frost_citadel_1798112975850.jpg';
import bgAct3Desert from '../assets/images/bg_act3_crimson_desert_1798112976812.jpg';
import bgAct4Sky from '../assets/images/bg_act4_sky_ruins_1798112979501.jpg';
import bgAct5Void from '../assets/images/bg_act5_void_throne_1798112976201.jpg';
import bossVoidLord from '../assets/images/boss_void_lord_1797573827122.jpg';
import bossFrostTyrant from '../assets/images/boss_frost_tyrant_1798112978594.jpg';
import bossK200Astral from '../assets/images/boss_k200_astral_1798654202399.jpg';
import bossK300Divine from '../assets/images/boss_k300_divine_1798654202452.jpg';
import bossK500Infinity from '../assets/images/boss_k500_infinity_1798654203485.jpg';
import bossK1000Absolute from '../assets/images/boss_k1000_absolute_1798654202862.jpg';
import heroWarrior from '../assets/images/hero_warrior_v2_1798299596639.jpg';
import heroMage from '../assets/images/hero_mage_v2_1798299596481.jpg';
import heroNinja from '../assets/images/hero_ninja_v2_1798299595629.jpg';
import heroPaladin from '../assets/images/hero_paladin_v2_1798299596715.jpg';
import heroNecromancer from '../assets/images/hero_necromancer_v2_1798299597761.jpg';
import heroArcher from '../assets/images/hero_archer_v2_1798299596916.jpg';

const BIOME_BACKGROUNDS = [
  dungeonBgStone,
  bgAct2Frost,
  bgAct3Desert,
  bgAct4Sky,
  bgAct5Void,
];

const BIOME_AMBIENT_SCRIM = [
  'linear-gradient(to top, rgba(11,14,20,0.88) 0%, rgba(16,12,8,0.16) 52%, rgba(11,14,20,0.44) 100%)',
  'linear-gradient(to top, rgba(8,14,24,0.88) 0%, rgba(12,26,44,0.16) 52%, rgba(8,14,24,0.44) 100%)',
  'linear-gradient(to top, rgba(18,10,12,0.88) 0%, rgba(44,16,12,0.16) 52%, rgba(18,10,12,0.44) 100%)',
  'linear-gradient(to top, rgba(10,14,24,0.88) 0%, rgba(20,30,52,0.14) 52%, rgba(10,14,24,0.40) 100%)',
  'linear-gradient(to top, rgba(12,8,20,0.90) 0%, rgba(28,10,38,0.18) 52%, rgba(12,8,20,0.48) 100%)',
];

const HERO_PORTRAITS: Record<HeroClass, string> = {
  warrior: heroWarrior,
  paladin: heroPaladin,
  mage: heroMage,
  necromancer: heroNecromancer,
  archer: heroArcher,
  ninja: heroNinja,
};

const HERO_BORDER_CLASS: Record<HeroClass, string> = {
  warrior: 'border-amber-500/60',
  paladin: 'border-yellow-400/65',
  mage: 'border-indigo-400/65',
  necromancer: 'border-emerald-400/65',
  archer: 'border-green-400/65',
  ninja: 'border-rose-400/65',
};

export interface ArenaVfxEvent {
  id: string;
  type: 'slash' | 'fireball' | 'frost' | 'meteor' | 'shuriken' | 'lightning' | 'lifesteal' | 'bossHit';
  color: string;
  createdAt: number;
}

interface DungeonArena2DProps {
  player: PlayerProgress;
  stats: ComputedStats;
  heroHp: number;
  heroMp: number;
  enemy: EnemyEntity | null;
  combatTexts: CombatText[];
  vfxEvents: ArenaVfxEvent[];
  skillCooldowns: Record<string, number>;
  heroAttackAnim: number; // timestamp of last attack
  combatPaused: boolean;
  pauseReason: PauseReason;
  lastClearedBossFloor: number | null;
  battleLog: string[];
  onCastSkill: (skill: SkillNode) => void;
  onChangeFloor: (floor: number) => void;
  onTogglePause: () => void;
  onTogglePauseAfterBoss: () => void;
  onAdvanceAfterBoss: () => void;
  onFarmFloor: (floor: number) => void;
  onToggleAutoAdvance: () => void;
  onToggleAutoSkill: () => void;
  potionCooldown: number;
  onUsePotion: () => void;
  onUpgradePotion: () => void;
  onToggleAutoPotion: () => void;
  partyHpMap: Record<string, number>;
  partyMaxHpMap: Record<string, number>;
  partyAttackAnims: Record<string, number>;
  heroShield: number;
  specialMode: SpecialDungeonMode | null;
  specialWave: number;
  lootFlashRarity: 'legendary' | 'mythic' | null;
  onCycleSpeed: () => void;
  onOpenSpecialDungeon: () => void;
  onEditCustomDifficulty?: () => void;
  // V2 props
  liveDps?: number;
  onOpenDps?: () => void;
  onInterruptBoss?: () => void;
  worldBossTimeLeft?: number;
  worldBossDamage?: number;
  hasEventRoom?: boolean;
  onOpenEventRoom?: () => void;
  lootDropLabel?: string | null;
  // V5 props
  ultimateCharge?: number;
  onCastUltimate?: () => void;
  comboCharge?: number;
  onTriggerCombo?: () => void;
  onSwitchStance?: (stance: CombatStanceId) => void;
  onChangeDungeonTier?: (tier: number) => void;
  onToggleAutoTierPush?: () => void;
  ultraPerfMode?: boolean;
  onToggleUltraPerf?: () => void;
}

export const DungeonArena2D: React.FC<DungeonArena2DProps> = ({
  player,
  stats,
  heroHp,
  heroMp,
  enemy,
  combatTexts,
  vfxEvents,
  skillCooldowns,
  heroAttackAnim,
  combatPaused,
  pauseReason,
  lastClearedBossFloor,
  battleLog,
  onCastSkill,
  onChangeFloor,
  onTogglePause,
  onTogglePauseAfterBoss,
  onAdvanceAfterBoss,
  onFarmFloor,
  onToggleAutoAdvance,
  onToggleAutoSkill,
  potionCooldown,
  onUsePotion,
  onUpgradePotion,
  onToggleAutoPotion,
  partyHpMap,
  partyMaxHpMap,
  partyAttackAnims,
  heroShield,
  specialMode,
  specialWave,
  lootFlashRarity,
  onCycleSpeed,
  onOpenSpecialDungeon,
  onEditCustomDifficulty,
  liveDps = 0,
  onOpenDps,
  onInterruptBoss,
  worldBossTimeLeft,
  worldBossDamage,
  hasEventRoom,
  onOpenEventRoom,
  lootDropLabel,
  ultimateCharge = 0,
  onCastUltimate,
  comboCharge = 0,
  onTriggerCombo,
  onSwitchStance,
  onChangeDungeonTier,
  onToggleAutoTierPush,
  ultraPerfMode,
  onToggleUltraPerf,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const meterRef = useRef<CombatMeterSnapshot>(createEmptyMeter());
  const seenTextIdsRef = useRef<Set<string>>(new Set());
  const lastMeterSyncRef = useRef<number>(0);
  const [meterSnap, setMeterSnap] = useState<CombatMeterSnapshot>(() => createEmptyMeter());

  const handleResetMeter = useCallback(() => {
    const fresh = createEmptyMeter();
    meterRef.current = fresh;
    seenTextIdsRef.current.clear();
    lastMeterSyncRef.current = 0;
    setMeterSnap(fresh);
  }, []);

  // Feed new floating combat texts into the rolling DPS breakdown meter (throttled state update)
  useEffect(() => {
    const seen = seenTextIdsRef.current;
    let changed = false;
    for (const ct of combatTexts) {
      if (seen.has(ct.id)) continue;
      seen.add(ct.id);
      const bucket = classifyCombatTextBucket(ct.text, Boolean(ct.isCrit));
      if (!bucket) continue;
      const amt = parseDamageAmount(ct.text);
      if (amt > 0 && Number.isFinite(amt)) {
        recordDamageIntoMeter(meterRef.current, bucket, amt);
        changed = true;
      }
    }
    if (seen.size > 240) {
      const keep = new Set(combatTexts.map((c) => c.id));
      seenTextIdsRef.current = keep;
    }
    const nowMs = performance.now();
    if (changed && nowMs - lastMeterSyncRef.current >= 260) {
      lastMeterSyncRef.current = nowMs;
      const m = meterRef.current;
      setMeterSnap({
        startedAt: m.startedAt,
        totalDamage: m.totalDamage,
        hits: m.hits,
        critHits: m.critHits,
        maxHit: m.maxHit,
        buckets: { ...m.buckets },
      });
    }
  }, [combatTexts]);

  const spec2Active = ensureSpec2State(player).activeBranchId;
  const ascTotals = stats.ascensionTotals;
  const spec2AccentColor =
    (ascTotals?.egoBurstActive ? ascTotals.egoColor : null) ??
    (spec2Active ? SPEC2_BRANCHES[spec2Active]?.color ?? null : null);

  const highestGearTier = Math.max(
    player.equipment.weapon?.itemTier ?? 0,
    player.equipment.armor?.itemTier ?? 0
  );
  const milestoneMeta = enemy?.isBoss ? getMilestoneBossMeta(player.dungeonTier ?? 0) : null;
  const isK150Boss = Boolean(milestoneMeta);
  const perfMode = Boolean(ultraPerfMode ?? player.autoRules?.ultraPerfMode);

  const stateRef = useRef({
    heroClass: player.heroClass,
    heroHp,
    maxHp: stats.maxHp,
    enemy,
    combatTexts,
    vfxEvents,
    heroAttackAnim,
    floor: player.currentFloor,
    combatPaused,
    party: player.party ?? [],
    partyHpMap,
    partyMaxHpMap,
    partyAttackAnims,
    activePetId: player.activePetId ?? null,
    activePetLv: player.activePetId ? player.pets?.[player.activePetId] ?? 0 : 0,
    petRole: player.legendary?.petRole ?? 'dps',
    petEvoTier: player.legendary?.petEvoTier ?? 0,
    lootFlashRarity,
    lootDropLabel: lootDropLabel ?? null,
    equippedWingId: player.equippedWingId ?? null,
    equippedAuraId: player.equippedAuraId ?? null,
    spec2AccentColor,
    weaponGlow: getWeaponGlowColor(
      player.equipment.weapon?.upgradeLevel ?? 0,
      player.equipment.weapon?.evolutionTier ?? 0
    ),
    heroTitle: player.activeTitle ? TITLE_DEFS[player.activeTitle]?.name ?? null : null,
    heroGear: buildHeroGearVisuals(player),
    highestGearTier,
    isK150Boss,
    perfMode,
  });

  stateRef.current = {
    heroClass: player.heroClass,
    heroHp,
    maxHp: stats.maxHp,
    enemy,
    combatTexts,
    vfxEvents,
    heroAttackAnim,
    floor: player.currentFloor,
    combatPaused,
    party: player.party ?? [],
    partyHpMap,
    partyMaxHpMap,
    partyAttackAnims,
    activePetId: player.activePetId ?? null,
    activePetLv: player.activePetId ? player.pets?.[player.activePetId] ?? 0 : 0,
    petRole: player.legendary?.petRole ?? 'dps',
    petEvoTier: player.legendary?.petEvoTier ?? 0,
    lootFlashRarity,
    lootDropLabel: lootDropLabel ?? null,
    equippedWingId: player.equippedWingId ?? null,
    equippedAuraId: player.equippedAuraId ?? null,
    spec2AccentColor,
    weaponGlow: getWeaponGlowColor(
      player.equipment.weapon?.upgradeLevel ?? 0,
      player.equipment.weapon?.evolutionTier ?? 0
    ),
    heroTitle: player.activeTitle ? TITLE_DEFS[player.activeTitle]?.name ?? null : null,
    heroGear: buildHeroGearVisuals(player),
    highestGearTier,
    isK150Boss,
    perfMode,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const particles: ArenaParticle[] = [];
    const seenVfx = new Set<string>();
    let lastNow = performance.now();
    let ambientTimer = 0;
    let lastEnemyHitFlash = 0;
    let prevHeroHp = stateRef.current.heroHp;
    let enemyAttackAnimAt = -9999;
    let heroHurtFlashAt = -9999;

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      ambientTimer += dt;

      const w = canvas.width;
      const h = canvas.height;
      const st = stateRef.current;

      ctx.clearRect(0, 0, w, h);

      // Screen shake on heavy VFX / boss hits / meteor / mythic drop (disabled in Ultra Perf Mode)
      let shakeAmt = 0;
      if (!st.perfMode) {
        for (const v of st.vfxEvents) {
          const age = now - v.createdAt;
          if (age < 240 && (v.type === 'bossHit' || v.type === 'meteor' || v.type === 'lightning')) {
            shakeAmt = Math.max(
              shakeAmt,
              (1 - age / 240) * (v.type === 'bossHit' ? 8.5 : v.type === 'meteor' ? 6.5 : 5)
            );
          }
        }
        if (st.lootFlashRarity === 'mythic') shakeAmt = Math.max(shakeAmt, 3.8);
      }
      ctx.save();
      if (shakeAmt > 0.2) {
        ctx.translate((Math.random() - 0.5) * shakeAmt * 2, (Math.random() - 0.5) * shakeAmt * 2);
      }

      const zoneTheme = getZoneThemeForFloor(st.floor);
      const biomeIdx = zoneTheme.biomeIndex;
      const groundY = h - 46;
      const heroX = st.party.length > 0 ? w * 0.34 : w * 0.25;
      const heroY = groundY - 48;

      // Detect enemy attacks cleanly when hero HP drops or bossHit VFX triggers
      if (st.heroHp < prevHeroHp - 0.5 && st.enemy) {
        enemyAttackAnimAt = now;
        heroHurtFlashAt = now;
      }
      prevHeroHp = st.heroHp;
      for (const v of st.vfxEvents) {
        if (v.type === 'bossHit' && now - v.createdAt < 120) {
          enemyAttackAnimAt = v.createdAt;
        }
      }
      const enemyX = st.enemy ? (st.enemy.x / 100) * w : w * 0.72;
      const enemyY = groundY - 48;
      const attackAge = now - st.heroAttackAnim;

      // Enhanced biome weather & atmospheric motes (skipped in Ultra Perf Mode)
      if (!st.perfMode) {
        ctx.save();
        if (biomeIdx === 1) {
        // Act 2: Crisp drifting snowflakes
        for (let i = 0; i < 34; i++) {
          const sx = ((i * 57.3 - now * 0.022 * (0.7 + (i % 4) * 0.25)) % (w + 60) + (w + 60)) % (w + 60) - 30;
          const sy = (i * 31.1 + now * 0.036 * (0.7 + (i % 3) * 0.3)) % (groundY - 4);
          ctx.globalAlpha = 0.28 + 0.32 * Math.sin(now * 0.004 + i);
          ctx.fillStyle = i % 3 === 0 ? '#e0f2fe' : '#bae6fd';
          ctx.beginPath();
          ctx.arc(sx, sy, 1.3 + (i % 3) * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (biomeIdx === 2) {
        // Act 3: Rising crimson desert embers & heat sparks
        for (let i = 0; i < 28; i++) {
          const ex = ((i * 63.7 + Math.sin(now * 0.0022 + i) * 26 + now * 0.014) % (w + 40)) - 20;
          const ey = groundY - ((i * 39.2 + now * 0.045 * (0.65 + (i % 3) * 0.3)) % (groundY + 10));
          ctx.globalAlpha = 0.28 + 0.45 * Math.sin(now * 0.006 + i * 1.7);
          ctx.fillStyle = i % 2 === 0 ? '#fb923c' : '#fde047';
          ctx.beginPath();
          ctx.arc(ex, ey, 1.2 + (i % 3) * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (biomeIdx === 3) {
        // Act 4: Floating sky-ruin electric motes & drifting cloud wisps
        for (let i = 0; i < 26; i++) {
          const cx = ((i * 68.1 + now * 0.02 * (0.6 + (i % 3) * 0.25)) % (w + 40)) - 20;
          const cy = (i * 29.5 + Math.sin(now * 0.0028 + i) * 20) % (groundY - 12);
          ctx.globalAlpha = 0.24 + 0.36 * Math.sin(now * 0.005 + i * 2.1);
          ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#7dd3fc';
          ctx.beginPath();
          ctx.arc(cx, cy, 1.4 + (i % 3) * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (biomeIdx === 4) {
        // Act 5: Void Throne swirling crimson/violet shards
        for (let i = 0; i < 32; i++) {
          const vx = ((i * 59.3 + Math.sin(now * 0.0018 + i) * 34) % w + w) % w;
          const vy = groundY - ((i * 37.9 + now * 0.028 * (0.6 + (i % 3) * 0.25)) % (groundY + 16));
          ctx.globalAlpha = 0.26 + 0.4 * Math.sin(now * 0.005 + i);
          ctx.fillStyle = i % 3 === 0 ? '#f43f5e' : '#c084fc';
          ctx.save();
          ctx.translate(vx, vy);
          ctx.rotate(now * 0.002 + i);
          ctx.fillRect(-1.8, -1.8, 3.6, 3.6);
          ctx.restore();
        }
      } else {
        // Act 1: Warm torchlit golden dust motes
        for (let i = 0; i < 24; i++) {
          const mx = ((i * 73.1 + now * 0.015 * (0.6 + (i % 3) * 0.25)) % (w + 40)) - 20;
          const my = (i * 41.7 + Math.sin(now * 0.0018 + i) * 18 + h * 0.08) % (groundY - 12);
          ctx.globalAlpha = 0.18 + 0.24 * Math.sin(now * 0.003 + i * 2);
          ctx.fillStyle = i % 3 === 0 ? '#fde68a' : '#f59e0b';
          ctx.beginPath();
          ctx.arc(mx, my, 1.4 + (i % 3) * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      }

      // Floor stone platform (layered depth + rim glow)
      const grad = ctx.createLinearGradient(0, groundY - 6, 0, h);
      const rimColors = [
        'rgba(245, 158, 11, 0.34)',
        'rgba(125, 211, 252, 0.38)',
        'rgba(249, 115, 22, 0.36)',
        'rgba(147, 197, 253, 0.36)',
        'rgba(192, 132, 252, 0.42)',
      ];
      grad.addColorStop(0, 'rgba(16, 20, 29, 0.88)');
      grad.addColorStop(0.45, 'rgba(11, 14, 21, 0.96)');
      grad.addColorStop(1, 'rgba(6, 8, 12, 1)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, groundY, w, h - groundY);

      ctx.strokeStyle = rimColors[biomeIdx];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      // Scrolling flagstones
      const scroll = st.combatPaused ? 0 : (now * 0.042) % 68;
      ctx.strokeStyle = 'rgba(255,255,255,0.065)';
      ctx.lineWidth = 1;
      for (let sx = -scroll; sx < w + 68; sx += 68) {
        ctx.beginPath();
        ctx.moveTo(sx, groundY);
        ctx.lineTo(sx - 22, h);
        ctx.stroke();
      }

      // Dynamic ground light pools beneath hero and enemy (skipped in Ultra Perf Mode)
      if (!st.perfMode) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const isK120Aura = st.highestGearTier >= 120;
      const isK60Aura = !isK120Aura && st.highestGearTier >= 60;
      const rawHeroPoolCol = isK120Aura
        ? '#ff4d94'
        : isK60Aura
        ? '#ffffff'
        : st.weaponGlow?.color ?? st.spec2AccentColor ?? zoneTheme.accentColor;
      const heroPoolCol = /^#[0-9a-fA-F]{6}$/.test(rawHeroPoolCol) ? rawHeroPoolCol : '#fbbf24';
      const poolRadius = isK120Aura ? 94 : isK60Aura ? 84 : 72;
      const heroGlow = ctx.createRadialGradient(heroX, groundY + 2, 4, heroX, groundY + 2, poolRadius);
      heroGlow.addColorStop(0, heroPoolCol + (isK120Aura ? '78' : isK60Aura ? '66' : '40'));
      if (isK120Aura) {
        heroGlow.addColorStop(0.55, '#fde04744');
      }
      heroGlow.addColorStop(1, heroPoolCol + '00');
      ctx.fillStyle = heroGlow;
      ctx.beginPath();
      ctx.ellipse(heroX, groundY + 2, poolRadius, isK120Aura ? 24 : 20, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isK60Aura || isK120Aura) {
        const pulse = 0.65 + 0.35 * Math.sin(now * 0.005);
        ctx.strokeStyle = isK120Aura
          ? `rgba(255, 77, 148, ${(0.55 * pulse).toFixed(2)})`
          : `rgba(255, 255, 255, ${(0.5 * pulse).toFixed(2)})`;
        ctx.lineWidth = isK120Aura ? 2.4 : 1.8;
        ctx.beginPath();
        ctx.ellipse(heroX, groundY + 2, isK120Aura ? 58 + pulse * 10 : 50 + pulse * 7, isK120Aura ? 15 : 12, 0, 0, Math.PI * 2);
        ctx.stroke();

        if (isK120Aura) {
          ctx.strokeStyle = `rgba(253, 224, 71, ${(0.4 * pulse).toFixed(2)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(heroX, groundY + 2, 74 + pulse * 8, 19, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (st.enemy) {
        const eCol = st.enemy.isBoss ? '#f43f5e' : st.enemy.variant === 'goblin' ? '#facc15' : st.enemy.color;
        const eGlow = ctx.createRadialGradient(enemyX, groundY + 2, 4, enemyX, groundY + 2, st.enemy.isBoss ? 92 : 58);
        eGlow.addColorStop(0, eCol + '48');
        eGlow.addColorStop(1, eCol + '00');
        ctx.fillStyle = eGlow;
        ctx.beginPath();
        ctx.ellipse(enemyX, groundY + 2, st.enemy.isBoss ? 92 : 58, 20, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      }

      // Spawn burst particles & shockwaves ONCE per new VFX event (skipped in Ultra Perf Mode)
      if (st.perfMode) {
        if (particles.length > 0) particles.length = 0;
        for (const vfx of st.vfxEvents) seenVfx.add(vfx.id);
      } else for (const vfx of st.vfxEvents) {
        if (seenVfx.has(vfx.id)) continue;
        seenVfx.add(vfx.id);
        if (now - vfx.createdAt > 360) continue;
        const hitY = groundY - 58;
        if (vfx.type === 'slash') {
          spawnParticles(particles, enemyX - 6, hitY, 12, {
            color: vfx.color,
            kind: 'spark',
            speed: 195,
            size: 3.8,
            life: 0.34,
          });
          spawnShockwave(particles, enemyX - 4, hitY, vfx.color, 44);
        } else if (vfx.type === 'fireball') {
          spawnParticles(particles, enemyX, hitY, 14, {
            color: '#fb923c',
            kind: 'ember',
            speed: 165,
            size: 4.2,
            life: 0.48,
            upward: 65,
          });
          spawnShockwave(particles, enemyX, hitY, '#f97316', 54);
        } else if (vfx.type === 'frost') {
          spawnParticles(particles, enemyX, hitY, 14, {
            color: '#7dd3fc',
            kind: 'frost',
            speed: 150,
            size: 4,
            life: 0.5,
          });
          spawnShockwave(particles, enemyX, hitY, '#38bdf8', 54);
        } else if (vfx.type === 'shuriken') {
          spawnParticles(particles, enemyX, hitY, 10, {
            color: '#f8fafc',
            kind: 'spark',
            speed: 220,
            size: 3.2,
            life: 0.28,
          });
        } else if (vfx.type === 'meteor') {
          spawnParticles(particles, enemyX, groundY - 18, 26, {
            color: '#fb923c',
            kind: 'ember',
            speed: 260,
            size: 5,
            life: 0.65,
            upward: 120,
          });
          spawnParticles(particles, enemyX, groundY - 10, 12, {
            color: '#78716c',
            kind: 'smoke',
            speed: 110,
            size: 8,
            life: 0.72,
            upward: 70,
          });
          spawnShockwave(particles, enemyX, groundY - 8, '#f59e0b', 96);
        } else if (vfx.type === 'lightning') {
          spawnParticles(particles, enemyX, hitY, 18, {
            color: '#7dd3fc',
            kind: 'spark',
            speed: 260,
            size: 4.2,
            life: 0.36,
          });
          spawnShockwave(particles, enemyX, hitY + 12, '#38bdf8', 76);
        } else if (vfx.type === 'lifesteal') {
          spawnParticles(particles, heroX, heroY + 6, 10, {
            color: '#34d399',
            kind: 'ember',
            speed: 75,
            size: 3.6,
            life: 0.55,
            upward: 85,
            gravity: -45,
          });
        } else if (vfx.type === 'bossHit') {
          spawnParticles(particles, heroX, heroY, 18, {
            color: '#f43f5e',
            kind: 'spark',
            speed: 210,
            size: 4,
            life: 0.4,
          });
          spawnShockwave(particles, heroX, heroY + 12, '#ef4444', 64);
        }
      }
      if (seenVfx.size > 120) {
        const activeIds = new Set(st.vfxEvents.map((v) => v.id));
        for (const id of seenVfx) {
          if (!activeIds.has(id)) seenVfx.delete(id);
        }
      }

      // Micro hit sparks when enemy takes regular auto-attack flash
      const curFlash = st.enemy?.hitFlash ?? 0;
      if (curFlash > lastEnemyHitFlash && st.enemy) {
        spawnParticles(particles, enemyX - 8, groundY - 56, 6, {
          color: '#fde68a',
          kind: 'spark',
          speed: 145,
          size: 2.8,
          life: 0.25,
        });
      }
      lastEnemyHitFlash = curFlash;

      // Ambient cosmetic drips (wings, weapon glow, boss phase 2, goblin coins)
      if (!st.perfMode && ambientTimer > 0.14) {
        ambientTimer = 0;
        const wingDef = getCosmeticById(st.equippedWingId);
        if (wingDef) {
          spawnParticles(particles, heroX - 18, heroY - 6, 1, {
            color: wingDef.secondaryColor,
            kind: 'feather',
            speed: 35,
            size: 3,
            life: 0.75,
            gravity: 38,
            upward: 10,
          });
        }
        if (st.weaponGlow && st.weaponGlow.intensity >= 0.4) {
          spawnParticles(particles, heroX + 18, heroY - 22, 1, {
            color: st.weaponGlow.color,
            kind: 'spark',
            speed: 45,
            size: 2.4,
            life: 0.36,
            gravity: -20,
            upward: 32,
          });
        }
        if (st.enemy?.isBoss && st.enemy.bossPhase2) {
          spawnParticles(particles, enemyX, enemyY - 12, 2, {
            color: '#c084fc',
            kind: 'void',
            speed: 75,
            size: 3.4,
            life: 0.58,
            upward: 45,
          });
        }
        if (st.enemy?.variant === 'goblin') {
          spawnParticles(particles, enemyX + 12, enemyY + 2, 1, {
            color: '#facc15',
            kind: 'coin',
            speed: 58,
            size: 3,
            life: 0.55,
            gravity: 165,
            upward: 75,
          });
        }
      }

      // Draw recruited party companions in Front / Back formation
      if (st.party.length > 0) {
        const frontList = st.party.filter((m) =>
          m.formation ? m.formation === 'front' : m.heroClass === 'warrior' || m.heroClass === 'paladin'
        );
        const backList = st.party.filter((m) =>
          m.formation ? m.formation === 'back' : m.heroClass !== 'warrior' && m.heroClass !== 'paladin'
        );
        const drawCompanion = (m: (typeof st.party)[number], cx: number, cy: number, seed: number) => {
          const mHp = st.partyHpMap[m.id] ?? 1;
          const mMaxHp = Math.max(1, st.partyMaxHpMap[m.id] ?? 1);
          const isDead = mHp <= 0;
          const mAtkAge = now - (st.partyAttackAnims[m.id] ?? 0);

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(0.68, 0.68);
          ctx.globalAlpha = isDead ? 0.28 : 0.96;
          drawRichHero(ctx, m.heroClass, 0, 0, now + seed, isDead ? 999 : mAtkAge);
          ctx.restore();

          if (!isDead && mHp < mMaxHp) {
            const bw = 30;
            ctx.fillStyle = 'rgba(0,0,0,0.72)';
            ctx.fillRect(cx - bw / 2, cy - 42, bw, 4);
            ctx.fillStyle = '#10b981';
            ctx.fillRect(cx - bw / 2, cy - 42, bw * Math.max(0, Math.min(1, mHp / mMaxHp)), 4);
          }
        };

        backList.forEach((m, idx) => {
          const cx = Math.max(24, heroX - 104 - (idx % 3) * 32);
          const cy = heroY + 4 + (idx % 2 === 0 ? -8 : 10);
          drawCompanion(m, cx, cy, idx * 210);
        });
        frontList.forEach((m, idx) => {
          const cx = Math.max(36, heroX - 36 + (idx % 2) * 52);
          const cy = heroY + 8 + (idx % 2 === 0 ? 4 : -4);
          drawCompanion(m, cx, cy, 700 + idx * 190);
        });
      }

      // Boss Phase 2 dramatic atmosphere shift
      if (st.enemy?.isBoss && st.enemy.bossPhase2) {
        const pulseA = 0.16 + Math.sin(now * 0.007) * 0.06;
        const p2Vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.14, w / 2, h / 2, w * 0.62);
        p2Vig.addColorStop(0, 'rgba(139, 92, 246, 0)');
        p2Vig.addColorStop(0.65, `rgba(185, 28, 28, ${pulseA * 0.75})`);
        p2Vig.addColorStop(1, `rgba(126, 34, 206, ${pulseA * 1.55})`);
        ctx.save();
        ctx.fillStyle = p2Vig;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Subtle crimson screen-edge hurt pulse when hero takes damage
      if (now - heroHurtFlashAt < 260) {
        const hpA = (1 - (now - heroHurtFlashAt) / 260) * 0.28;
        const hurtVig = ctx.createRadialGradient(w / 2, h / 2, w * 0.26, w / 2, h / 2, w * 0.56);
        hurtVig.addColorStop(0, 'rgba(220,38,38,0)');
        hurtVig.addColorStop(1, `rgba(220,38,38,${hpA.toFixed(3)})`);
        ctx.save();
        ctx.fillStyle = hurtVig;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Main Hero
      drawRichHero(ctx, st.heroClass, heroX, heroY, now, attackAge, {
        wingId: st.equippedWingId,
        auraId: st.equippedAuraId,
        weaponGlow: st.weaponGlow,
        spec2AccentColor: st.spec2AccentColor,
        title: st.heroTitle,
        gear: st.heroGear,
      });

      // Floating active Title above taller painted hero sprite
      if (st.heroTitle) {
        ctx.save();
        ctx.font = 'bold 10px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tx = heroX;
        const ty = Math.max(88, heroY - 94 + Math.sin(now * 0.005) * 2);
        const tw = Math.min(138, ctx.measureText(st.heroTitle).width + 14);
        ctx.fillStyle = 'rgba(10, 14, 24, 0.88)';
        ctx.strokeStyle = 'rgba(224, 179, 92, 0.65)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(tx - tw / 2, ty - 8, tw, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.fillText(st.heroTitle, tx, ty, tw - 8);
        ctx.restore();
      }

      // Expressive painted miniature Pet beside hero
      if (st.activePetId && st.activePetLv > 0) {
        const petDef = PET_DEFS[st.activePetId];
        if (petDef) {
          const px = heroX - 66 + Math.sin(now * 0.004) * 5;
          const py = heroY - 58 + Math.cos(now * 0.006) * 7;
          drawRichPet(ctx, st.activePetId, petDef.color, px, py, now, st.petRole, st.petEvoTier);
        }
      }

      // Distinct painted archetype Enemy / Boss with forward attack lunge
      if (st.enemy) {
        drawRichEnemy(ctx, st.enemy, enemyX, enemyY, now, now - enemyAttackAnimAt);
      }

      // Glowing vertical loot light pillar + floating item name label
      if (st.lootFlashRarity) {
        const lx = w * 0.72;
        const isMythic = st.lootFlashRarity === 'mythic';
        const pCol = isMythic ? '232, 121, 249' : '251, 191, 36';
        const beamGrad = ctx.createLinearGradient(lx, groundY, lx, 0);
        beamGrad.addColorStop(0, `rgba(${pCol}, 0.72)`);
        beamGrad.addColorStop(0.55, `rgba(${pCol}, 0.25)`);
        beamGrad.addColorStop(1, `rgba(${pCol}, 0)`);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = beamGrad;
        ctx.fillRect(lx - 30, 0, 60, groundY);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(lx - 3, 0, 6, groundY);
        ctx.restore();

        if (st.lootDropLabel) {
          const label = `★ ${st.lootDropLabel}`;
          ctx.save();
          ctx.font = 'bold 12px Inter, system-ui, sans-serif';
          const tw = Math.min(260, ctx.measureText(label).width + 20);
          const bx = Math.max(12, Math.min(w - tw - 12, lx - tw / 2));
          const by = Math.max(24, groundY - 134 + Math.sin(now * 0.008) * 4);
          ctx.fillStyle = 'rgba(10, 14, 24, 0.92)';
          ctx.strokeStyle = isMythic ? '#e879f9' : '#fbbf24';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(bx, by, tw, 24, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isMythic ? '#f5d0fe' : '#fef08a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, bx + tw / 2, by + 12, tw - 12);
          ctx.restore();
        }
      }

      // High-impact skill VFX (ribbons, comets, shuriken, meteor cone, forked lightning)
      const vfxStart = Math.max(0, st.vfxEvents.length - 10);
      for (let i = vfxStart; i < st.vfxEvents.length; i++) {
        const vfx = st.vfxEvents[i];
        const age = now - vfx.createdAt;
        if (age > 480) continue;
        const p = age / 480;
        const ex = st.enemy ? (st.enemy.x / 100) * w : w * 0.68;
        const ey = groundY - 62;
        drawRichVfx(ctx, vfx.type, vfx.color, p, heroX, heroY, ex, ey, w, h);
      }

      // Persistent particles & shockwaves
      if (!st.perfMode) {
        updateAndDrawParticles(ctx, particles, dt);
      }

      // High-Impact Non-Overlapping Floating Combat Texts (capped for smooth FPS)
      const textCap = st.perfMode ? 8 : 16;
      const visibleTexts = st.combatTexts.filter((ct) => now - ct.createdAt <= 1150).slice(-textCap);
      for (let i = 0; i < visibleTexts.length; i++) {
        const ct = visibleTexts[i];
        const age = now - ct.createdAt;
        const p = age / 1150;
        const easeOut = 1 - Math.pow(1 - p, 2.5);
        // Deterministic spread lane based on id so fast hits never stack on the same pixel
        let hash = 0;
        for (let k = 0; k < ct.id.length; k++) {
          hash = (hash * 31 + ct.id.charCodeAt(k)) | 0;
        }
        const lane = Math.abs(hash) % 5; // 0..4
        const laneOffsetX = (lane - 2) * 26;
        const laneOffsetY = (lane % 3) * -14;
        const isHeroSide = ct.x < 45;
        const baseCx = (ct.x / 100) * w + (isHeroSide ? 0 : laneOffsetX);
        const cx = Math.max(54, Math.min(w - 54, baseCx));
        const cy = Math.max(100, (ct.y / 100) * h + laneOffsetY - easeOut * 58);

        const basePx =
          ct.size === 'xl'
            ? 28
            : ct.size === 'lg'
            ? 23
            : ct.size === 'sm'
            ? 14
            : ct.isCrit
            ? 26
            : 19;

        const punch =
          age < 120
            ? 1.46 - (age / 120) * 0.32
            : age < 220
            ? 1.14 - ((age - 120) / 100) * 0.14
            : 1;

        ctx.save();
        ctx.globalAlpha = p > 0.7 ? Math.max(0, (1 - p) / 0.3) : 1;
        ctx.translate(cx, cy);
        ctx.scale(punch, punch);
        ctx.font = `800 ${basePx}px "JetBrains Mono", ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.lineWidth = ct.isCrit || ct.size === 'xl' ? 6 : 4.5;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.94)';
        ctx.strokeText(ct.text, 0, 0);
        ctx.fillStyle = ct.color;
        ctx.fillText(ct.text, 0, 0);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const zone = getZoneForFloor(player.currentFloor);
  const bossRoom = isBossFloor(player.currentFloor);
  const classDef = HERO_CLASSES[player.heroClass];
  const activeSkills = classDef.skills.filter((s) => s.type === 'active');

  const hpPct = Math.max(0, Math.min(100, (heroHp / Math.max(1, stats.maxHp)) * 100));
  const mpPct = Math.max(0, Math.min(100, (heroMp / Math.max(1, stats.maxMp)) * 100));
  const enemyHpPct = enemy ? Math.max(0, Math.min(100, (enemy.hp / Math.max(1, enemy.maxHp)) * 100)) : 0;
  const zoneTheme = getZoneThemeForFloor(player.currentFloor);
  const elSynergy = getElementSynergyMult(player.heroClass, player.currentFloor);
  const biomeIdx = zoneTheme.biomeIndex;
  const activeBg = BIOME_BACKGROUNDS[biomeIdx];
  const activeScrim = BIOME_AMBIENT_SCRIM[biomeIdx];
  const isFrostBoss = Boolean(
    enemy && (zoneTheme.bossPortraitKey === 'frost' || /ayaz|buz|don|frost/i.test(enemy.name))
  );

  return (
    <section className="bg-[#151923] border border-white/10 rounded-xl overflow-hidden flex flex-col">
      {/* Arena Header Strip */}
      <div className="px-2.5 sm:px-4 py-2.5 sm:py-3 border-b border-white/10 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 bg-[#11151d] min-w-0">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3 min-w-0 w-full sm:w-auto">
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => onChangeFloor(Math.max(1, player.currentFloor - 1))}
              disabled={player.currentFloor <= 1}
              title="Önceki Kat"
              className="min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center rounded-lg bg-[#1d2330] hover:bg-[#272f40] disabled:opacity-35 text-stone-200 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="text-center min-w-[78px] sm:min-w-[100px]">
              <div className="font-display text-sm font-bold text-amber-400 tracking-wide">
                {specialMode === 'endless_tower'
                  ? 'Kadim Kule'
                  : specialMode === 'chaos_stone'
                  ? 'Kaos Taşı İstila'
                  : specialMode === 'monster_stone'
                  ? 'Monster Stone'
                  : specialMode === 'weekly_rift'
                  ? 'Haftalık Yarık'
                  : specialMode === 'world_boss'
                  ? 'Dünya Bossu'
                  : specialMode
                  ? SPECIAL_DUNGEON_DEFS[specialMode].name
                  : `Kat ${player.currentFloor} / 100`}
              </div>
              <div className="text-[11px] text-stone-400 font-mono-tabular">
                {specialMode === 'endless_tower'
                  ? `Kule Katı ${specialWave} (Rekor: ${player.highestTowerFloor ?? 0})`
                  : specialMode === 'endless_boss_rush'
                  ? `Dalga ${specialWave} (Rekor: ${player.records?.bestEndlessBossRushWave ?? 0})`
                  : specialMode === 'world_boss'
                  ? `Kalan: ${Math.max(0, Math.ceil(worldBossTimeLeft ?? 0))}sn · ${formatDamageNum(worldBossDamage ?? 0)}`
                  : specialMode === 'weekly_rift'
                  ? `Dalga ${specialWave} (Haftalık)`
                  : specialMode
                  ? `Dalga ${specialWave} / ${SPECIAL_DUNGEON_DEFS[specialMode].waves}`
                  : bossRoom
                  ? 'Boss Odası'
                  : `Dalga ${Math.min(player.floorKillCount + 1, player.floorTargetKills)} / ${player.floorTargetKills}`}
              </div>
            </div>
            <button
              onClick={() => onChangeFloor(Math.min(player.highestFloor, player.currentFloor + 1))}
              disabled={player.currentFloor >= player.highestFloor}
              title="Sonraki Açık Kat"
              className="min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center rounded-lg bg-[#1d2330] hover:bg-[#272f40] disabled:opacity-35 text-stone-200 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {onChangeDungeonTier && !specialMode && (() => {
            const dMult = getDungeonTierMults(player.dungeonTier);
            const t = dMult.tier;
            return (
              <div
                className="flex flex-wrap items-center justify-center gap-1 px-1.5 py-1 rounded-lg border border-white/10 bg-[#171c28] max-w-full"
                title={
                  t === 0
                    ? 'Sınırsız Zindan Kademesi: artırarak düşmanları katla ve çok daha fazla Altın/EXP/Malzeme/Rün Özü kazan'
                    : `Kademe ${t} (∞): Düşman Can ×${formatCompactMult(dMult.hpMult)} · Altın ×${formatCompactMult(dMult.goldMult)} · EXP ×${formatCompactMult(dMult.expMult)} · Drop +%${dMult.dropBonusPct}`
                }
              >
                <button
                  onClick={() => onChangeDungeonTier(Math.max(0, t - 1))}
                  disabled={t <= 0}
                  className="w-6 h-6 rounded bg-[#232b3b] hover:bg-[#2d374c] disabled:opacity-35 text-xs font-bold text-stone-200 cursor-pointer"
                  title="Zindan Kademesini Düşür"
                >
                  −
                </button>
                <div className="px-1 text-center leading-tight min-w-[54px]">
                  <div className={`text-[10px] font-bold ${t >= 20 ? 'text-fuchsia-300' : t >= 10 ? 'text-rose-300' : t >= 1 ? 'text-amber-300' : 'text-stone-400'}`}>
                    Kademe {t}
                  </div>
                  <div className="text-[9px] font-mono-tabular text-stone-400">
                    {t === 0 ? 'Sınırsız ∞' : `Ödül ×${formatCompactMult(dMult.goldMult)}`}
                  </div>
                </div>
                <button
                  onClick={() => onChangeDungeonTier(Math.min(MAX_DUNGEON_TIER, t + 1))}
                  className="w-6 h-6 rounded bg-[#232b3b] hover:bg-[#2d374c] text-xs font-bold text-amber-300 cursor-pointer"
                  title="Zindan Kademesini +1 Yükselt"
                >
                  +
                </button>
                <button
                  onClick={() => onChangeDungeonTier(Math.min(MAX_DUNGEON_TIER, t + 5))}
                  className="px-1 h-6 rounded bg-amber-950/60 hover:bg-amber-900/70 border border-amber-500/30 text-[10px] font-bold text-amber-200 cursor-pointer"
                  title="Zindan Kademesini +5 Yükselt"
                >
                  +5
                </button>
                {onToggleAutoTierPush && (
                  <button
                    onClick={onToggleAutoTierPush}
                    className={`px-1.5 h-6 rounded border text-[10px] font-bold cursor-pointer ${
                      player.autoTierPush
                        ? 'bg-emerald-600/30 border-emerald-400/60 text-emerald-200'
                        : 'bg-[#232b3b] border-white/10 text-stone-400 hover:text-stone-200'
                    }`}
                    title="Akıllı Kademe Tırmanış: 5 yaratığı hızlı kesersen otomatik +1 kademe, can %25 altına inerse -1 kademe"
                  >
                    Oto
                  </button>
                )}
              </div>
            );
          })()}

          <div className="hidden sm:block h-6 w-px bg-white/10" />

          <div className="min-w-0 text-center sm:text-left w-full sm:w-auto">
            <div className="text-xs sm:text-sm font-semibold text-stone-100 truncate flex items-center justify-center sm:justify-start gap-1.5 flex-wrap">
              {bossRoom && <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />}
              <span className="truncate">{zone.name}</span>
              <span
                className="text-[10px] font-bold px-1.5 py-0.5 rounded border border-white/10 bg-[#0d111a]"
                style={{ color: zoneTheme.weaknessColor }}
                title={`Bölge Elementi: ${zoneTheme.elementLabel} · Zayıflık: ${zoneTheme.weaknessLabel} (+%15)`}
              >
                Zayıf: {zoneTheme.weaknessLabel}
                {elSynergy.mult > 1 ? ' ✓' : ''}
              </span>
            </div>
            <div className="text-[11px] sm:text-xs text-stone-400 truncate flex items-center justify-end sm:justify-start gap-1 flex-wrap">
              {player.difficulty === 'custom' && onEditCustomDifficulty ? (
                <button
                  type="button"
                  onClick={onEditCustomDifficulty}
                  className="inline-flex items-center gap-1 font-semibold underline decoration-dotted hover:opacity-85 cursor-pointer"
                  style={{ color: DIFFICULTY_META.custom.color }}
                  title="Özel Zorluk Ayarlarını Düzenle"
                >
                  <Sliders className="w-3 h-3" />
                  {DIFFICULTY_META.custom.label}
                </button>
              ) : (
                <span style={{ color: (DIFFICULTY_META[player.difficulty ?? 'torment'] ?? DIFFICULTY_META.torment).color }}>
                  {(DIFFICULTY_META[player.difficulty ?? 'torment'] ?? DIFFICULTY_META.torment).label}
                </span>
              )}
              {' · '}
              {getDifficultyLabel(player.prestige)}
              {getPrestigeDifficultyTier(player.prestige, player.charPrestige ?? 0).tier > 0
                ? ` T${getPrestigeDifficultyTier(player.prestige, player.charPrestige ?? 0).tier}`
                : ''}
              {' · En Yüksek: '}{player.highestFloor}
              {(player.party?.length ?? 0) > 0 ? ` · Grup: ${1 + (player.party?.length ?? 0)}/10` : ''}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto shrink-0">
          <button
            onClick={onTogglePause}
            className={`min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5 ${
              combatPaused
                ? 'bg-emerald-600 hover:bg-emerald-500 text-stone-950'
                : 'bg-[#1d2330] hover:bg-[#272f40] text-stone-100 border border-white/10'
            }`}
          >
            {combatPaused ? (
              <>
                <Play className="w-3.5 h-3.5" /> Devam Et
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" /> Duraklat
              </>
            )}
          </button>

          <button
            onClick={onTogglePauseAfterBoss}
            title="Her 10 katta Boss yenildikten sonra gelişim için otomatik duraklatır"
            className={`min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              (player.pauseAfterBoss ?? true)
                ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40'
                : 'bg-[#1d2330] text-stone-400 border border-white/10 hover:text-stone-200'
            }`}
          >
            {(player.pauseAfterBoss ?? true) ? 'Boss Molası: Açık' : 'Boss Molası: Kapalı'}
          </button>

          <button
            onClick={onToggleAutoAdvance}
            className={`min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              player.autoAdvance
                ? 'bg-amber-600/20 text-amber-300 border border-amber-500/40'
                : 'bg-[#1d2330] text-stone-400 border border-white/10 hover:text-stone-200'
            }`}
          >
            {player.autoAdvance ? 'Oto İlerle: Açık' : 'Katta Kal (Farm)'}
          </button>
          <button
            onClick={onCycleSpeed}
            title="Savaş Hızını Değiştir"
            className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-mono-tabular font-bold bg-[#1d2330] hover:bg-[#272f40] text-amber-300 border border-amber-500/35 transition-colors whitespace-nowrap cursor-pointer"
          >
            Hız: {player.combatSpeed ?? 1}x
          </button>

          <button
            onClick={onOpenSpecialDungeon}
            title="Özel Biletli Zindanlar"
            className={`min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              specialMode
                ? 'bg-rose-600/25 text-rose-200 border border-rose-500/50'
                : 'bg-[#1d2330] hover:bg-[#272f40] text-fuchsia-300 border border-fuchsia-500/35'
            }`}
          >
            Özel ({player.dungeonTickets ?? 0}/{MAX_DUNGEON_TICKETS})
          </button>

          <button
            onClick={onToggleAutoSkill}
            className={`min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              player.autoSkill
                ? 'bg-sky-600/20 text-sky-300 border border-sky-500/40'
                : 'bg-[#1d2330] text-stone-400 border border-white/10 hover:text-stone-200'
            }`}
          >
            {player.autoSkill ? 'Oto Yetenek: Açık' : 'Oto Yetenek: Kapalı'}
          </button>

          {onToggleUltraPerf && (
            <button
              onClick={onToggleUltraPerf}
              title="Ultra Performans Modu: Parçacık ve efektleri kapatıp 60 FPS kilitler"
              className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                perfMode
                  ? 'bg-fuchsia-600/25 text-fuchsia-200 border border-fuchsia-400/50'
                  : 'bg-[#1d2330] text-stone-400 border border-white/10 hover:text-stone-200'
              }`}
            >
              {perfMode ? 'Perf: Ultra' : 'Perf: Normal'}
            </button>
          )}
        </div>
      </div>

      {/* 2D Side-View Dungeon Viewport */}
      <div
        className={`relative w-full h-[275px] sm:h-[365px] bg-[#0b0e14] overflow-hidden select-none transition-shadow duration-500 ${
          isK150Boss
            ? 'ring-2 ring-inset ring-rose-500/80 shadow-[inset_0_0_65px_rgba(225,29,72,0.55),0_0_30px_rgba(244,63,94,0.35)]'
            : ''
        }`}
      >
            <img
              src={activeBg}
              alt={`${zone.name} Arena`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-80 transition-opacity duration-500 scale-[1.01]"
            />
            {/* Biome Atmospheric Scrim */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: activeScrim }}
            />

            {/* Milestone Boss (K150–K1000) Special Arena Atmosphere */}
            {isK150Boss && milestoneMeta && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    milestoneMeta.rankTier === 1000
                      ? 'radial-gradient(ellipse at 50% 42%, rgba(253,224,71,0.08) 22%, rgba(190,18,60,0.48) 68%, rgba(8,2,12,0.9) 100%)'
                      : milestoneMeta.rankTier === 500
                      ? 'radial-gradient(ellipse at 50% 42%, rgba(192,132,252,0.08) 24%, rgba(88,28,135,0.5) 70%, rgba(10,4,18,0.88) 100%)'
                      : milestoneMeta.rankTier === 300
                      ? 'radial-gradient(ellipse at 50% 42%, rgba(250,204,21,0.09) 24%, rgba(133,77,14,0.45) 70%, rgba(12,8,2,0.88) 100%)'
                      : milestoneMeta.rankTier === 200
                      ? 'radial-gradient(ellipse at 50% 42%, rgba(34,211,238,0.08) 24%, rgba(14,116,144,0.45) 70%, rgba(2,10,18,0.88) 100%)'
                      : 'radial-gradient(ellipse at 50% 42%, rgba(244,63,94,0.06) 28%, rgba(127,29,29,0.52) 72%, rgba(10,2,8,0.88) 100%)',
                }}
              />
            )}

            {/* Boss Room Header Overlay */}
            {enemy?.isBoss && (() => {
              const bossPortrait =
                milestoneMeta?.rankTier === 1000
                  ? bossK1000Absolute
                  : milestoneMeta?.rankTier === 500
                  ? bossK500Infinity
                  : milestoneMeta?.rankTier === 300
                  ? bossK300Divine
                  : milestoneMeta?.rankTier === 200
                  ? bossK200Astral
                  : isFrostBoss
                  ? bossFrostTyrant
                  : bossVoidLord;
              const bossColor = milestoneMeta?.themeColor ?? '#f59e0b';
              const telegraphActive =
                isK150Boss &&
                enemy.k150SpecialTimer !== undefined &&
                enemy.k150SpecialTimer > 0 &&
                enemy.k150SpecialTimer <= 1.9 &&
                (enemy.staggeredUntil ?? 0) <= Date.now();
              return (
              <>
                {telegraphActive && (
                  <div
                    className="sm:hidden absolute top-[4.65rem] left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full bg-black/90 border text-[10px] font-bold tracking-wide whitespace-nowrap animate-pulse shadow-lg"
                    style={{
                      borderColor: bossColor,
                      color: bossColor,
                      boxShadow: `0 0 14px ${milestoneMeta?.glowRgba ?? 'rgba(244,63,94,0.65)'}`,
                    }}
                  >
                    ⚠ {enemy.k150SpecialName ?? 'Özel Saldırı'} · {enemy.k150SpecialTimer!.toFixed(1)}sn
                  </div>
                )}
                <div
                  className="hidden sm:flex absolute top-3 left-1/2 -translate-x-1/2 z-10 items-center gap-2.5 px-3.5 py-1.5 rounded-lg bg-black/85 border"
                  style={{
                    borderColor: telegraphActive ? '#fde047' : isK150Boss ? bossColor : 'rgba(245,158,11,0.5)',
                    boxShadow: telegraphActive
                      ? `0 0 32px ${milestoneMeta?.glowRgba ?? 'rgba(244,63,94,0.85)'}`
                      : isK150Boss
                      ? `0 0 28px ${milestoneMeta?.glowRgba ?? 'rgba(244,63,94,0.55)'}`
                      : '0 0 20px rgba(245,158,11,0.22)',
                  }}
                >
                  <img
                    src={bossPortrait}
                    alt={enemy.name}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded object-cover border shrink-0"
                    style={{ borderColor: telegraphActive ? '#fde047' : bossColor }}
                  />
                  <div className="text-left">
                    <div
                      className="text-xs font-display font-bold leading-tight flex items-center gap-2"
                      style={{ color: isK150Boss ? bossColor : '#fbbf24' }}
                    >
                      <span>
                        {isK150Boss && milestoneMeta
                          ? `${milestoneMeta.title} · Faz ${enemy.k150Phase ?? 1}/${milestoneMeta.maxPhases}`
                          : enemy.name}
                      </span>
                      {telegraphActive && (
                        <span className="px-1.5 py-px rounded bg-rose-600/90 text-amber-100 text-[9px] font-mono-tabular animate-pulse">
                          ⚠ {enemy.k150SpecialTimer!.toFixed(1)}sn
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-stone-300 leading-tight">
                      {telegraphActive
                        ? `HAZIRLIK: ${enemy.k150SpecialName ?? 'Özel Darbe'} geliyor!`
                        : isK150Boss && milestoneMeta
                        ? `${milestoneMeta.mechanicLabel}${enemy.k150SpecialName ? ` · ${enemy.k150SpecialName}` : ''}`
                        : enemy.title}
                    </div>
                  </div>
                </div>
              </>
              );
            })()}

            {/* Hero & Enemy HUD Bars inside Arena */}
            <div className="absolute top-2.5 left-2.5 right-2.5 sm:top-3 sm:left-3 sm:right-3 z-10 flex items-start justify-between gap-2 sm:gap-4 pointer-events-none">
              {/* Hero Bar with Framed Portrait */}
              <div className="w-[48%] sm:w-64 bg-black/80 border border-white/15 rounded-lg p-2 sm:p-2.5 flex items-center gap-2">
                <img
                  src={HERO_PORTRAITS[player.heroClass]}
                  alt={classDef.name}
                  referrerPolicy="no-referrer"
                  className={`hidden sm:block w-11 h-11 rounded-md object-cover border-2 shrink-0 ${HERO_BORDER_CLASS[player.heroClass]}`}
                />
                <div className="flex-1 min-w-0">
                  {(player.bossSlayerLevel ?? 0) > 0 && (
                    <div className="flex items-center mb-0.5">
                      <span className="inline-flex items-center gap-1 px-1.5 py-px rounded bg-gradient-to-r from-rose-700/90 to-amber-600/90 border border-amber-300/60 text-[9px] font-bold tracking-wide text-amber-100 leading-tight shadow-[0_0_8px_rgba(244,63,94,0.45)]">
                        👑 Boss Katili {player.bossSlayerLevel}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[11px] sm:text-xs mb-1 gap-1">
                    <span className="font-semibold text-stone-100 truncate">
                      {player.playerName ? `${player.playerName}` : classDef.name} · Sv.{player.level}
                    </span>
                    <span className="font-mono-tabular text-emerald-400 shrink-0">
                      {formatDamageNum(Math.max(0, heroHp))}/{formatDamageNum(stats.maxHp)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-stone-800 rounded-full overflow-hidden mb-1.5 relative">
                    <div
                      className="h-full bg-emerald-500 transition-[width] duration-150"
                      style={{ width: `${hpPct}%` }}
                    />
                    {heroShield > 0 && (
                      <div
                        className="absolute inset-y-0 left-0 bg-sky-400/70 transition-[width] duration-150"
                        style={{ width: `${Math.min(100, (heroShield / Math.max(1, stats.maxHp)) * 100)}%` }}
                      />
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-stone-300 mb-1">
                    <span>Mana{heroShield > 0 ? ` · Kalkan ${formatDamageNum(heroShield)}` : ''}</span>
                    <span className="font-mono-tabular text-sky-400">
                      {formatDamageNum(heroMp)}/{formatDamageNum(stats.maxMp)}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-500 transition-[width] duration-150"
                      style={{ width: `${mpPct}%` }}
                    />
                  </div>
                </div>
              </div>

          {/* Enemy Bar */}
          {enemy && (
            <div
              className={`w-[48%] sm:w-56 bg-black/75 border rounded-lg p-2 sm:p-2.5 text-right ${
                isK150Boss
                  ? 'border-rose-400/90 shadow-[0_0_20px_rgba(244,63,94,0.5)]'
                  : enemy.bossEnraged
                  ? 'border-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.45)]'
                  : enemy.variant === 'goblin'
                  ? 'border-amber-400/80'
                  : enemy.variant === 'elite'
                  ? 'border-purple-400/70'
                  : 'border-white/10'
              }`}
            >
              {isK150Boss && (
                <div className="flex justify-end gap-1 mb-0.5 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-px rounded border text-[9px] font-bold leading-tight ${
                      enemy.k150Phase === 3
                        ? 'bg-rose-700/95 border-amber-300/80 text-amber-100'
                        : enemy.k150Phase === 2
                        ? 'bg-fuchsia-900/95 border-fuchsia-300/70 text-fuchsia-100'
                        : 'bg-gradient-to-r from-rose-900/95 to-amber-700/90 border-rose-300/60 text-rose-100'
                    }`}
                  >
                    K{milestoneMeta?.tier ?? 150} · Faz {enemy.k150Phase ?? 1}/{milestoneMeta?.maxPhases ?? 3}
                    {enemy.k150Phase === 4
                      ? ' · Evren Yarılması'
                      : enemy.k150Phase === 3
                      ? ' · Kıyamet'
                      : enemy.k150Phase === 2
                      ? ' · Tutulma'
                      : ''}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-[11px] sm:text-xs mb-1 gap-1">
                <span className="font-mono-tabular text-rose-400 shrink-0">
                  {formatDamageNum(Math.max(0, enemy.hp))}
                </span>
                <span className="font-semibold text-stone-100 truncate flex items-center justify-end gap-1">
                  {enemy.isBoss && <Skull className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                  {enemy.adaptiveMult && enemy.adaptiveMult > 1.05 && (
                    <span className="text-[9px] font-mono-tabular px-1 py-0.5 rounded bg-fuchsia-950/80 border border-fuchsia-400/50 text-fuchsia-200 shrink-0">
                      Uyum ×{enemy.adaptiveMult.toFixed(1)}
                    </span>
                  )}
                  <span className="truncate">{enemy.name}</span>
                </span>
              </div>
              <div className="w-full h-2 bg-stone-800 rounded-full overflow-hidden mb-1 relative">
                <div
                  className={`h-full transition-[width] duration-150 ${
                    enemy.bossEnraged
                      ? 'bg-rose-500'
                      : enemy.variant === 'goblin'
                      ? 'bg-amber-400'
                      : enemy.isBoss
                      ? 'bg-amber-500'
                      : enemy.variant === 'elite'
                      ? 'bg-purple-500'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${enemyHpPct}%` }}
                />
                {(enemy.shield ?? 0) > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-sky-400/75 transition-[width] duration-150"
                    style={{
                      width: `${Math.min(100, ((enemy.shield ?? 0) / Math.max(1, enemy.maxHp)) * 100)}%`,
                    }}
                  />
                )}
              </div>
              {enemy.isBoss && (enemy.maxStagger ?? 0) > 0 && (() => {
                const isStaggered = (enemy.staggeredUntil ?? 0) > Date.now();
                const stPct = isStaggered
                  ? 0
                  : Math.max(0, Math.min(100, ((enemy.stagger ?? 0) / Math.max(1, enemy.maxStagger ?? 1)) * 100));
                return (
                  <div className="mb-1">
                    <div className="w-full h-1.5 bg-stone-900 rounded-full overflow-hidden border border-amber-500/20">
                      <div
                        className={`h-full transition-[width] duration-150 ${
                          isStaggered ? 'bg-cyan-400 animate-pulse w-full' : 'bg-gradient-to-r from-amber-500 to-yellow-300'
                        }`}
                        style={isStaggered ? undefined : { width: `${stPct}%` }}
                      />
                    </div>
                    <div className={`text-[9px] font-bold tracking-wide mt-0.5 ${isStaggered ? 'text-cyan-300 animate-pulse' : 'text-amber-300/80'}`}>
                      {isStaggered ? 'KIRILDI! SERSEMLEDİ (×2 HASAR)' : `Kalkan Kırımı: %${Math.round(stPct)}`}
                    </div>
                  </div>
                );
              })()}
              {enemy.isBoss && enemy.bossMechanic && (() => {
                const mMeta = BOSS_MECHANIC_META[enemy.bossMechanic];
                const remMs = (enemy.mechanicDisabledUntil ?? 0) - Date.now();
                const isBroken = remMs > 0;
                const prog = enemy.mechanicProgress ?? 0;
                return (
                  <div
                    className="mb-1 px-1.5 py-0.5 rounded border text-[9px] font-bold flex items-center justify-between gap-2"
                    style={{
                      borderColor: isBroken ? '#22d3ee88' : `${mMeta.color}88`,
                      backgroundColor: isBroken ? 'rgba(8,51,68,0.65)' : 'rgba(15,23,42,0.75)',
                      color: isBroken ? '#67e8f9' : mMeta.color,
                    }}
                    title={mMeta.counterHint}
                  >
                    <span className="truncate">
                      {isBroken
                        ? `${mMeta.name}: KIRILDI (${Math.ceil(remMs / 1000)}sn)`
                        : `${mMeta.name}${
                            enemy.bossMechanic === 'iron_carapace'
                              ? ` (${prog}/${mMeta.maxCharges})`
                              : ''
                          }`}
                      {enemy.cursedBoss ? ' · LANETLİ' : ''}
                    </span>
                    {!isBroken && (
                      <span className="text-[8px] text-stone-300 font-normal hidden sm:inline truncate">
                        {mMeta.counterHint}
                      </span>
                    )}
                  </div>
                );
              })()}
              <div className="text-[11px] text-stone-400 font-mono-tabular truncate">
                Saldırı: {enemy.attack} · Zırh: {enemy.armor}
                {enemy.eliteAffix && (
                  <span style={{ color: ELITE_AFFIX_META[enemy.eliteAffix].color }}>
                    {' '}· {ELITE_AFFIX_META[enemy.eliteAffix].label}
                  </span>
                )}
                {enemy.bossEnraged ? ' · ÖFKELİ!' : ''}
                {enemy.variant === 'goblin' && enemy.fleeTimer !== undefined
                  ? ` · Kaçıyor: ${Math.ceil(enemy.fleeTimer)}sn`
                  : ''}
                {enemy.frozenTimer > 0 ? ' · Donmuş' : ''}
                {enemy.bleedStacks > 0 ? ` · Zehir x${enemy.bleedStacks}` : ''}
              </div>
            </div>
          )}
        </div>

        {/* Legendary / Mythic Loot Drop Flash Overlay */}
        {lootFlashRarity && (
          <div
            className={`absolute inset-0 z-10 pointer-events-none border-4 animate-pulse ${
              lootFlashRarity === 'mythic'
                ? 'border-fuchsia-400/80 shadow-[inset_0_0_50px_rgba(232,121,249,0.45)]'
                : 'border-amber-400/80 shadow-[inset_0_0_45px_rgba(251,191,36,0.4)]'
            }`}
          />
        )}

        <canvas
          ref={canvasRef}
          width={860}
          height={340}
          className="relative z-0 w-full h-full block"
        />

        {/* V2: Compact Live DPS + Event Room pills */}
        <div className="absolute bottom-2 left-2.5 z-10 flex flex-wrap items-center gap-1.5">
          {onOpenDps && (
            <button
              type="button"
              onClick={onOpenDps}
              className="px-2 py-1 rounded-md bg-black/70 hover:bg-black/85 border border-sky-500/40 text-[10px] font-mono-tabular font-bold text-sky-300 cursor-pointer"
              title="Canlı DPS Ölçer & Hasar Kırılımını Aç"
            >
              DPS: {formatDamageNum(liveDps)}/sn
            </button>
          )}
          {hasEventRoom && onOpenEventRoom && (
            <button
              type="button"
              onClick={onOpenEventRoom}
              className="px-2.5 py-1 rounded-md bg-fuchsia-950/90 hover:bg-fuchsia-900 border border-fuchsia-400/70 text-[10px] font-bold text-fuchsia-200 animate-pulse cursor-pointer flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              Olay Odası Hazır!
            </button>
          )}
        </div>

        {/* V2: Interactive Boss Heavy Attack Telegraph / Interrupt Button */}
        {enemy?.isBoss && enemy.chargingSpecial && !combatPaused && (
          <button
            type="button"
            onClick={onInterruptBoss}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-lg bg-rose-700 hover:bg-rose-600 border-2 border-amber-300 text-white text-xs font-bold flex items-center gap-2 animate-pulse cursor-pointer shadow-lg whitespace-nowrap"
          >
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
            SALDIRIYI BOZ · KIRILMA ÖDÜLÜ!
          </button>
        )}

        {/* Pause / Post-Boss Checkpoint / Defeat Action Overlay */}
        {combatPaused && (
          <div className="absolute inset-x-3 bottom-3 z-20 bg-[#11151d]/95 border border-amber-500/40 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="font-display text-sm font-bold text-amber-400">
                {pauseReason === 'POST_BOSS'
                  ? `Kat ${lastClearedBossFloor ?? player.currentFloor} Bossu Yenildi — Gelişim Molası`
                  : pauseReason === 'DEATH'
                  ? `Kat ${player.currentFloor}'da Yenildin`
                  : 'Savaş Duraklatıldı'}
              </div>
              <div className="text-xs text-stone-300">
                {pauseReason === 'POST_BOSS'
                  ? 'Sandığını aç, ekipmanlarına efsun/taş bas ve hazır olduğunda sonraki bölgeye geç.'
                  : pauseReason === 'DEATH'
                  ? 'Sağ panelden ekipman, efsun ve taşlarını güçlendir; ardından önceki katta farm yap veya tekrar dene.'
                  : 'Savaş durdu. Sağ panelden karakterini ve ekipmanlarını dilediğin gibi düzenleyebilirsin.'}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {pauseReason === 'POST_BOSS' && (
                <>
                  {(lastClearedBossFloor ?? player.currentFloor) < 100 && (
                    <button
                      onClick={onAdvanceAfterBoss}
                      className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Kat {(lastClearedBossFloor ?? player.currentFloor) + 1}'e İlerle
                    </button>
                  )}
                  <button
                    onClick={() =>
                      onFarmFloor(Math.max(1, (lastClearedBossFloor ?? player.currentFloor) - 1))
                    }
                    className="px-3.5 py-2 rounded-lg bg-[#1d2330] hover:bg-[#283142] text-stone-200 border border-white/10 font-medium text-xs cursor-pointer"
                  >
                    Kat {Math.max(1, (lastClearedBossFloor ?? player.currentFloor) - 1)}'de Farm Yap
                  </button>
                </>
              )}

              {pauseReason === 'DEATH' && (
                <>
                  <button
                    onClick={() => onFarmFloor(Math.max(1, player.currentFloor - 1))}
                    className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs cursor-pointer"
                  >
                    Önceki Katta Farm Yap (Kat {Math.max(1, player.currentFloor - 1)})
                  </button>
                  <button
                    onClick={() => onChangeFloor(player.currentFloor)}
                    className="px-3.5 py-2 rounded-lg bg-[#1d2330] hover:bg-[#283142] text-stone-200 border border-white/10 font-medium text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Aynı Katı Tekrar Dene
                  </button>
                </>
              )}

              {pauseReason === 'MANUAL' && (
                <button
                  onClick={onTogglePause}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Savaşa Devam Et
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Active Skills & Battle Telemetry Bar */}
      <div className="p-3 sm:p-3.5 border-t border-white/10 bg-[#121620] flex flex-col gap-2.5 sm:gap-3">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5">
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            {activeSkills.map((sk) => {
              const rank = player.skillRanks[sk.id] || 0;
              const mastery = Math.min(3, Math.max(0, (player.skillMastery ?? {})[sk.id] || 0)) as 0 | 1 | 2 | 3;
              const mMeta = SKILL_MASTERY_META[mastery];
              const unlocked = rank > 0;
              const cd = skillCooldowns[sk.id] || 0;
              const ready = unlocked && cd <= 0 && heroMp >= (sk.manaCost || 0);

              return (
                <button
                  key={sk.id}
                  onClick={() => ready && onCastSkill(sk)}
                  disabled={!unlocked || !ready}
                  title={sk.description}
                  className={`relative min-h-[48px] px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg border text-left transition-all cursor-pointer sm:min-w-[140px] ${
                    !unlocked
                      ? 'bg-[#181d28] border-white/5 opacity-45 cursor-not-allowed'
                      : ready
                      ? 'bg-[#1e2534] border-amber-500/40 hover:border-amber-400 text-stone-100'
                      : 'bg-[#171c27] border-white/10 text-stone-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold">
                    <span className="flex items-center gap-1 truncate">
                      {sk.tier === 4 ? (
                        <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 shrink-0" />
                      ) : (
                        <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-sky-400 shrink-0" />
                      )}
                      <span className="truncate">{sk.name}</span>
                    </span>
                    {mastery > 0 && (
                      <span
                        className="text-[10px] font-mono-tabular font-bold shrink-0"
                        style={{ color: mMeta.color }}
                      >
                        {mMeta.code}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px] sm:text-[11px] text-stone-400 font-mono-tabular">
                    <span>{unlocked ? `${sk.manaCost} MP` : `Sv.${sk.requiredLevel}`}</span>
                    <span>
                      {unlocked
                        ? cd > 0
                          ? `${cd.toFixed(1)}s`
                          : 'Hazır'
                        : 'Kilitli'}
                    </span>
                  </div>
                </button>
              );
            })}
            {/* V5 Class Ultimate Trigger */}
            {onCastUltimate && (() => {
              const ultDef = ULTIMATE_DEFS[player.heroClass];
              const pct = Math.max(0, Math.min(100, Math.round(ultimateCharge)));
              const ready = pct >= 100;
              return (
                <button
                  onClick={() => ready && onCastUltimate()}
                  disabled={!ready}
                  title={`${ultDef.name}: ${ultDef.subtitle}`}
                  className={`relative min-h-[48px] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border text-left transition-all cursor-pointer sm:min-w-[148px] overflow-hidden ${
                    ready
                      ? 'border-amber-400 text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.45)] animate-pulse'
                      : 'bg-[#171c27] border-white/10 text-stone-400'
                  }`}
                  style={ready ? { background: `linear-gradient(135deg, ${ultDef.color}33, rgba(15,23,42,0.92))` } : undefined}
                >
                  <div
                    className="absolute bottom-0 left-0 h-1 transition-[width] duration-150"
                    style={{ width: `${pct}%`, backgroundColor: ultDef.color }}
                  />
                  <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-bold">
                    <span className="truncate" style={{ color: ready ? ultDef.color : undefined }}>
                      {ultDef.name}
                    </span>
                    <span className="text-[9px] uppercase opacity-80">ULT</span>
                  </div>
                  <div className="mt-0.5 text-[10px] font-mono-tabular flex items-center justify-between">
                    <span>{ready ? 'HAZIR!' : `Öfke %${pct}`}</span>
                    <span>{player.autoUltimate !== false ? 'Oto' : 'Manuel'}</span>
                  </div>
                </button>
              );
            })()}

            {onTriggerCombo && (() => {
              const activeStance = getActiveStanceDef(player.heroClass, player.activeStance);
              const cPct = Math.max(0, Math.min(100, Math.round(comboCharge)));
              const cReady = cPct >= 100;
              return (
                <button
                  onClick={() => cReady && onTriggerCombo()}
                  disabled={!cReady}
                  title={`${activeStance.comboName} (${activeStance.name}): ${activeStance.desc}`}
                  className={`relative min-h-[48px] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg border text-left transition-all cursor-pointer sm:min-w-[144px] overflow-hidden ${
                    cReady
                      ? 'border-emerald-300 text-emerald-50 shadow-[0_0_16px_rgba(52,211,153,0.45)] animate-pulse'
                      : 'bg-[#171c27] border-white/10 text-stone-400'
                  }`}
                  style={
                    cReady
                      ? { background: `linear-gradient(135deg, ${activeStance.color}40, rgba(15,23,42,0.92))` }
                      : undefined
                  }
                >
                  <div
                    className="absolute bottom-0 left-0 h-1 transition-[width] duration-150"
                    style={{ width: `${cPct}%`, backgroundColor: activeStance.color }}
                  />
                  <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-bold">
                    <span className="truncate" style={{ color: cReady ? activeStance.color : undefined }}>
                      {activeStance.comboName}
                    </span>
                    <span className="text-[9px] uppercase opacity-80">KMB</span>
                  </div>
                  <div className="mt-0.5 text-[10px] font-mono-tabular flex items-center justify-between">
                    <span>{cReady ? 'PATLAT!' : `Kombo %${cPct}`}</span>
                    <span>Aktif</span>
                  </div>
                </button>
              );
            })()}
          </div>

          {onSwitchStance && (() => {
            const stances = getClassStances(player.heroClass);
            const curStanceId: CombatStanceId = player.activeStance ?? 'balanced';
            return (
              <div className="flex items-center gap-1 w-full sm:w-auto" role="group" aria-label="Savaş Duruşu">
                {stances.map((st) => {
                  const active = st.id === curStanceId;
                  return (
                    <button
                      key={st.id}
                      onClick={() => onSwitchStance(st.id)}
                      title={`${st.name}: ${st.desc} | Kombo: ${st.comboName}`}
                      className={`min-h-[38px] flex-1 sm:flex-initial px-2 py-1 rounded-lg border text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'text-stone-100'
                          : 'bg-[#171c27] border-white/10 text-stone-400 hover:text-stone-200 hover:bg-[#1e2534]'
                      }`}
                      style={
                        active
                          ? {
                              borderColor: st.color,
                              backgroundColor: `${st.color}26`,
                              color: st.color,
                            }
                          : undefined
                      }
                    >
                      {st.shortName}
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {/* World Event & Shadow Merc compact readouts */}
          {(() => {
            const we = getActiveWorldEvent();
            const merc = getShadowMercBonusLabel(player.activeShadowMerc);
            return (
              <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded border"
                  style={{ color: we.color, borderColor: `${we.color}55`, backgroundColor: `${we.color}18` }}
                  title={we.desc}
                >
                  {we.badge}
                </span>
                {merc && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded border border-purple-500/40 bg-purple-950/50 text-purple-200 truncate max-w-[200px]">
                    Gölge: {merc}
                  </span>
                )}
              </div>
            );
          })()}

          {/* Healing Potion Bar */}
          {(() => {
            const pLv = player.potionLevel ?? 1;
            const autoPot = player.autoPotion ?? true;
            const healPct = Math.round(getPotionHealPct(pLv) * 100);
            const potMaxCd = getPotionCooldown(pLv);
            const upgCost = getPotionUpgradeCost(pLv);
            const isMax = pLv >= POTION_MAX_LEVEL;
            const canUse = potionCooldown <= 0 && heroHp > 0 && heroHp < stats.maxHp;
            const canUpg = !isMax && player.gold >= upgCost;

            return (
              <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                <button
                  onClick={onUsePotion}
                  disabled={!canUse}
                  title={`Anında maksimum canın %${healPct} kadarını yeniler (Bekleme: ${potMaxCd}s)`}
                  className={`min-h-[44px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    canUse
                      ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300 hover:bg-emerald-900/70'
                      : 'bg-[#171c27] border-white/10 text-stone-400 opacity-75'
                  }`}
                >
                  <FlaskConical className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    İksir Sv.{pLv} (+%{healPct})
                  </span>
                  <span className="font-mono-tabular text-[11px] opacity-85">
                    {potionCooldown > 0 ? `${potionCooldown.toFixed(1)}s` : 'Hazır'}
                  </span>
                </button>

                <button
                  onClick={onToggleAutoPotion}
                  title="Can %35 altına indiğinde otomatik şifa iksiri içer"
                  className={`min-h-[44px] px-2 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                    autoPot
                      ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#171c27] border-white/10 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {autoPot ? 'Oto: Açık' : 'Oto: Kapalı'}
                </button>

                <button
                  onClick={onUpgradePotion}
                  disabled={!canUpg}
                  title={isMax ? 'Maksimum seviye' : `İksiri güçlendir (${upgCost} Altın)`}
                  className="min-h-[44px] px-2 py-1.5 rounded-lg border border-white/10 bg-[#1d2330] hover:bg-[#272f40] disabled:opacity-40 text-amber-300 text-[11px] font-mono-tabular flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  {isMax ? 'MAKS' : `${upgCost.toLocaleString('tr-TR')}`}
                </button>
              </div>
            );
          })()}

          {/* Quick Combat Readout */}
          <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-4 text-xs text-stone-300 font-mono-tabular">
            <span className="flex items-center gap-1">
              <Swords className="w-3.5 h-3.5 text-amber-400" />
              {stats.attackPower}
            </span>
            <span className="flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              {stats.skillPower}
            </span>
            <span className="flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-stone-400" />
              {stats.armor} Zırh
            </span>
          </div>
        </div>

        {/* Active Yükseliş 3.0 Combat Status Ribbon */}
        {ascTotals &&
          (ascTotals.activeReactionName || ascTotals.activeMountName || ascTotals.egoBurstActive) && (
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold px-1">
              {ascTotals.egoBurstActive && (
                <span style={{ color: ascTotals.egoColor }}>
                  ✦ Silah Ruhu Patlaması ({ascTotals.egoBurstRemainingSec}sn)
                </span>
              )}
              {ascTotals.activeReactionName && (
                <span style={{ color: ascTotals.activeReactionColor ?? '#f97316' }}>
                  ⚡ Reaksiyon: {ascTotals.activeReactionName}
                </span>
              )}
              {ascTotals.activeMountName && (
                <span style={{ color: ascTotals.activeMountColor ?? '#38bdf8' }}>
                  ◈ Binek: {ascTotals.activeMountName}
                </span>
              )}
            </div>
          )}

        {/* Collapsible Live DPS Breakdown Meter */}
        <CombatMeterStrip meter={meterSnap} onReset={handleResetMeter} />

        {/* Compact 3-line Battle & Loot Feed */}
        <div className="bg-[#0d1017] border border-white/5 rounded-lg px-3 py-2 text-xs text-stone-400 space-y-1 max-h-[68px] overflow-y-auto">
          {battleLog.slice(0, 4).map((line, idx) => (
            <div key={idx} className={idx === 0 ? 'text-stone-200' : 'text-stone-400'}>
              {line}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

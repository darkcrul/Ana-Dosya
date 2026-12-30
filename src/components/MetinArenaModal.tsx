import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Pause, Play, RefreshCw, Shield, Sparkles, Swords, X } from 'lucide-react';
import { ComputedStats, PlayerProgress } from '../types/game';
import {
  computeMetinRewards,
  ensureMetinArenaState,
  getMetinStoneDef,
  getStackedMetinHp,
  METIN_FOCUS_DEFS,
  METIN_MAX_LEVEL,
  METIN_MIN_LEVEL,
  METIN_MULTIPLIERS,
  METIN_STONE_DEFS,
  MetinArenaState,
  MetinLootFocus,
  MetinRewardBundle,
  MetinStoneDef,
  MetinStoneId,
} from '../data/metinArena';
import { formatBigNum } from '../data/v5Systems';
import { getWeaponGlowColor } from '../data/v3Systems';
import { buildHeroGearVisuals, drawRichHero } from '../game/arenaRenderer';

interface MetinArenaModalProps {
  open: boolean;
  player: PlayerProgress;
  stats: ComputedStats;
  onClose: () => void;
  onConfigChange: (patch: Partial<MetinArenaState>) => void;
  onShatter: (
    stone: MetinStoneDef,
    level: number,
    multiplier: number,
    rewards: MetinRewardBundle,
    dps: number
  ) => void;
}

interface FloatingDmg {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  big: boolean;
}

interface ShardParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

const EMPTY_BUNDLE: MetinRewardBundle = {
  gold: 0,
  ironOre: 0,
  shadowLeather: 0,
  arcaneDust: 0,
  enchantPowder: 0,
  ancientFragment: 0,
  corDraconis: 0,
  bioExtract: 0,
  monsterStones: 0,
  astralEssence: 0,
  soulEssence: 0,
};

function addBundles(a: MetinRewardBundle, b: MetinRewardBundle): MetinRewardBundle {
  return {
    gold: a.gold + b.gold,
    ironOre: a.ironOre + b.ironOre,
    shadowLeather: a.shadowLeather + b.shadowLeather,
    arcaneDust: a.arcaneDust + b.arcaneDust,
    enchantPowder: a.enchantPowder + b.enchantPowder,
    ancientFragment: a.ancientFragment + b.ancientFragment,
    corDraconis: a.corDraconis + b.corDraconis,
    bioExtract: a.bioExtract + b.bioExtract,
    monsterStones: a.monsterStones + b.monsterStones,
    astralEssence: a.astralEssence + b.astralEssence,
    soulEssence: a.soulEssence + b.soulEssence,
  };
}

function drawMetinMonolith(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  stone: MetinStoneDef,
  hpRatio: number,
  multiplier: number,
  hitShake: number,
  hitFlash: number,
  shatterTimer: number
) {
  const stackBoost = Math.min(0.36, Math.log10(Math.max(1, multiplier)) * 0.18);
  const scale = 1 + stackBoost;
  const shakeX = hitShake > 0 ? Math.sin(t * 0.14) * hitShake * 7 : 0;
  const shakeY = hitShake > 0 ? Math.cos(t * 0.19) * hitShake * 4 : 0;
  const floatY = Math.sin(t * 0.0028) * 5;
  const auraIntensity = Math.min(1, 0.35 + multiplier / 120);

  ctx.save();
  ctx.translate(x + shakeX, y + floatY + shakeY);

  // Ground cracked rune circle
  ctx.save();
  ctx.translate(0, 62 - floatY);
  ctx.scale(1, 0.34);
  const ringR = 54 * scale;
  const grd = ctx.createRadialGradient(0, 0, ringR * 0.1, 0, 0, ringR * 1.45);
  grd.addColorStop(0, `${stone.glowColor}${Math.round(auraIntensity * 145).toString(16).padStart(2, '0')}`);
  grd.addColorStop(0.55, `${stone.primaryColor}66`);
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.arc(0, 0, ringR * 1.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = stone.glowColor;
  ctx.lineWidth = 2.4;
  ctx.globalAlpha = 0.5 + Math.sin(t * 0.004) * 0.2;
  ctx.beginPath();
  ctx.arc(0, 0, ringR, 0, Math.PI * 2);
  ctx.stroke();

  if (multiplier >= 25) {
    ctx.setLineDash([12, 8]);
    ctx.rotate(t * 0.0012);
    ctx.lineWidth = 2;
    ctx.strokeStyle = stone.coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, ringR * 1.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  if (shatterTimer > 0) {
    ctx.restore();
    return;
  }

  // Vertical pillar glow behind stone
  const pillarGrad = ctx.createRadialGradient(0, -4, 6, 0, -4, 78 * scale);
  pillarGrad.addColorStop(0, `${stone.coreColor}77`);
  pillarGrad.addColorStop(0.45, `${stone.glowColor}44`);
  pillarGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pillarGrad;
  ctx.beginPath();
  ctx.arc(0, -4, 78 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Orbiting mini rock shards (more ferocious for higher multipliers)
  const shardCount = multiplier >= 80 ? 8 : multiplier >= 40 ? 6 : multiplier >= 15 ? 4 : 3;
  for (let i = 0; i < shardCount; i++) {
    const ang = t * (0.0015 + (multiplier >= 50 ? 0.0008 : 0)) + (i * Math.PI * 2) / shardCount;
    const rx = Math.cos(ang) * (44 * scale + Math.sin(t * 0.003 + i) * 4);
    const ry = Math.sin(ang) * (16 * scale) - 10 + Math.cos(ang * 2) * 12;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(ang * 1.6);
    ctx.fillStyle = i % 2 === 0 ? stone.primaryColor : '#1e1b26';
    ctx.strokeStyle = stone.glowColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 1);
    ctx.lineTo(-1, 6);
    ctx.lineTo(-4.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Main jagged obsidian Metin monolith
  ctx.save();
  ctx.scale(scale, scale);

  const bodyGrad = ctx.createLinearGradient(-32, -62, 34, 52);
  bodyGrad.addColorStop(0, hitFlash > 0 ? '#ffffff' : stone.glowColor);
  bodyGrad.addColorStop(0.28, hitFlash > 0 ? '#fef3c7' : stone.primaryColor);
  bodyGrad.addColorStop(0.7, hitFlash > 0 ? '#ffffff' : '#16131c');
  bodyGrad.addColorStop(1, '#09070d');

  ctx.beginPath();
  ctx.moveTo(0, -62);
  ctx.lineTo(22, -40);
  ctx.lineTo(31, -8);
  ctx.lineTo(26, 28);
  ctx.lineTo(14, 52);
  ctx.lineTo(0, 56);
  ctx.lineTo(-16, 50);
  ctx.lineTo(-28, 24);
  ctx.lineTo(-32, -12);
  ctx.lineTo(-20, -44);
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.strokeStyle = hitFlash > 0 ? '#ffffff' : stone.glowColor;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Faceted rock ridges
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, -62);
  ctx.lineTo(-4, -10);
  ctx.lineTo(2, 54);
  ctx.moveTo(-4, -10);
  ctx.lineTo(31, -8);
  ctx.moveTo(-4, -10);
  ctx.lineTo(-32, -12);
  ctx.stroke();

  // Glowing internal core & progressive cracks as HP drops
  const damageStage = 1 - hpRatio;
  ctx.strokeStyle = stone.coreColor;
  ctx.shadowColor = stone.glowColor;
  ctx.shadowBlur = 10 + damageStage * 16;
  ctx.lineWidth = 1.8 + damageStage * 2;
  ctx.globalAlpha = 0.65 + damageStage * 0.35;

  // Core rune fissure (always visible)
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(6, -12);
  ctx.lineTo(-5, 8);
  ctx.lineTo(3, 30);
  ctx.stroke();

  if (hpRatio <= 0.75) {
    ctx.beginPath();
    ctx.moveTo(6, -12);
    ctx.lineTo(20, -18);
    ctx.lineTo(25, -4);
    ctx.moveTo(-5, 8);
    ctx.lineTo(-22, 14);
    ctx.stroke();
  }
  if (hpRatio <= 0.5) {
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(-14, -28);
    ctx.lineTo(-26, -18);
    ctx.moveTo(3, 30);
    ctx.lineTo(18, 22);
    ctx.moveTo(3, 30);
    ctx.lineTo(-12, 38);
    ctx.stroke();
  }
  if (hpRatio <= 0.25) {
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(6, -12);
    ctx.lineTo(26, 12);
    ctx.moveTo(-5, 8);
    ctx.lineTo(-28, -2);
    ctx.moveTo(-4, -10);
    ctx.lineTo(14, -44);
    ctx.stroke();

    // Glowing heart orb peeking through cracks
    ctx.fillStyle = stone.coreColor;
    ctx.beginPath();
    ctx.arc(0, -2, 8 + Math.sin(t * 0.02) * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  ctx.restore();

  // Multiplier crown badge hovering above the stacked stone
  if (multiplier > 1) {
    ctx.save();
    ctx.font = 'bold 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    const label = `×${multiplier} YIĞIN`;
    const w = ctx.measureText(label).width + 14;
    ctx.fillStyle = 'rgba(10,12,18,0.88)';
    ctx.strokeStyle = stone.glowColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -92 * scale, w, 21, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = stone.coreColor;
    ctx.fillText(label, 0, -92 * scale + 14.5);
    ctx.restore();
  }

  ctx.restore();
}

export const MetinArenaModal: React.FC<MetinArenaModalProps> = ({
  open,
  player,
  stats,
  onClose,
  onConfigChange,
  onShatter,
}) => {
  const cfg = useMemo(() => ensureMetinArenaState(player), [player]);
  const stone = useMemo(() => getMetinStoneDef(cfg.stoneId), [cfg.stoneId]);
  const maxHp = useMemo(() => getStackedMetinHp(stone, cfg.level, cfg.multiplier), [stone, cfg.level, cfg.multiplier]);
  const expectedRewards = useMemo(
    () => computeMetinRewards(stone, cfg.level, cfg.multiplier, cfg.focus),
    [stone, cfg.level, cfg.multiplier, cfg.focus]
  );

  const [running, setRunning] = useState(true);
  const [autoRepeat, setAutoRepeat] = useState(true);
  const [hp, setHp] = useState(maxHp);
  const [dps, setDps] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [sessionLoot, setSessionLoot] = useState<MetinRewardBundle>(EMPTY_BUNDLE);
  const [lastLoot, setLastLoot] = useState<{ label: string; rewards: MetinRewardBundle } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef({
    hp: maxHp,
    maxHp,
    running: true,
    autoRepeat: true,
    attackTimerMs: 0,
    attackAgeMs: 999,
    hitShake: 0,
    hitFlash: 0,
    shatterTimer: 0,
    dmgHistory: [] as Array<{ t: number; dmg: number }>,
    floats: [] as FloatingDmg[],
    shards: [] as ShardParticle[],
    lastTs: 0,
  });

  // Refs for fresh data inside animation loop without re-subscribing
  const liveRef = useRef({ player, stats, stone, cfg, expectedRewards, onShatter });
  liveRef.current = { player, stats, stone, cfg, expectedRewards, onShatter };

  useEffect(() => {
    simRef.current.running = running;
  }, [running]);

  useEffect(() => {
    simRef.current.autoRepeat = autoRepeat;
  }, [autoRepeat]);

  const respawnStone = (newMaxHp = maxHp) => {
    simRef.current.maxHp = newMaxHp;
    simRef.current.hp = newMaxHp;
    simRef.current.shatterTimer = 0;
    simRef.current.hitShake = 0;
    simRef.current.hitFlash = 0;
    simRef.current.dmgHistory = [];
    setHp(newMaxHp);
  };

  useEffect(() => {
    if (!open) return;
    respawnStone(maxHp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cfg.stoneId, cfg.level, cfg.multiplier]);

  const applyHit = (isManual = false) => {
    const sim = simRef.current;
    if (sim.shatterTimer > 0) return;
    const { stats: st, stone: curStone, cfg: curCfg, expectedRewards: curRewards, onShatter: shatterCb } = liveRef.current;

    const now = performance.now();
    const isCrit = Math.random() * 100 < st.critChance;
    const skillMult = 1 + (st.skillDamagePct ?? 0) / 140;
    const bossMult = 1 + (st.bossDamagePct ?? 0) / 120;
    const baseHit = Math.max(10, st.attackPower * (0.94 + Math.random() * 0.14) * skillMult * bossMult);
    const dmg = Math.max(1, Math.round(baseHit * (isCrit ? st.critDamage / 100 : 1) * (isManual ? 1.45 : 1)));

    sim.hp = Math.max(0, sim.hp - dmg);
    sim.attackAgeMs = 0;
    sim.hitShake = isCrit || isManual ? 1.0 : 0.55;
    sim.hitFlash = isCrit || isManual ? 1.0 : 0.45;
    sim.dmgHistory.push({ t: now, dmg });

    const canvas = canvasRef.current;
    const stoneX = canvas ? canvas.clientWidth * 0.67 : 320;
    const stoneY = canvas ? canvas.clientHeight * 0.54 : 130;

    sim.floats.push({
      x: stoneX + (Math.random() - 0.5) * 44,
      y: stoneY - 40 + (Math.random() - 0.5) * 24,
      vy: isCrit ? -68 : -48,
      text: `${isCrit ? 'KRİTİK! ' : ''}-${formatBigNum(dmg)}`,
      color: isCrit ? '#fde047' : isManual ? '#67e8f9' : '#f8fafc',
      life: 0,
      maxLife: isCrit ? 900 : 720,
      big: isCrit || isManual,
    });
    if (sim.floats.length > 26) sim.floats.shift();

    const pCount = isCrit ? 10 : 5;
    for (let i = 0; i < pCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 110;
      sim.shards.push({
        x: stoneX + (Math.random() - 0.5) * 28,
        y: stoneY + (Math.random() - 0.5) * 32,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 2.5 + Math.random() * 3.5,
        color: i % 2 === 0 ? curStone.glowColor : curStone.coreColor,
        life: 0,
        maxLife: 380 + Math.random() * 260,
      });
    }

    if (sim.hp <= 0) {
      // Shatter burst!
      for (let i = 0; i < 38; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 220;
        sim.shards.push({
          x: stoneX,
          y: stoneY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 70,
          size: 4 + Math.random() * 6,
          color: i % 3 === 0 ? '#1e1b26' : i % 3 === 1 ? curStone.glowColor : curStone.coreColor,
          life: 0,
          maxLife: 650 + Math.random() * 400,
        });
      }
      sim.shatterTimer = 600;
      const cutoff = now - 3500;
      const recent = sim.dmgHistory.filter((d) => d.t >= cutoff);
      const recentDps = recent.length > 0 ? Math.round(recent.reduce((s, d) => s + d.dmg, 0) / 3.5) : dmg;

      shatterCb(curStone, curCfg.level, curCfg.multiplier, curRewards, recentDps);
      setSessionCount((c) => c + curCfg.multiplier);
      setSessionLoot((prev) => addBundles(prev, curRewards));
      setLastLoot({
        label: `${curStone.name} Sv.${curCfg.level} ×${curCfg.multiplier}`,
        rewards: curRewards,
      });
    }
    setHp(sim.hp);
  };

  useEffect(() => {
    if (!open) return;
    let rafId = 0;
    let lastUiSync = 0;
    simRef.current.lastTs = performance.now();

    const loop = (now: number) => {
      const sim = simRef.current;
      const dt = Math.min(80, Math.max(1, now - sim.lastTs));
      sim.lastTs = now;

      sim.attackAgeMs = Math.min(999, sim.attackAgeMs + dt);
      sim.hitShake = Math.max(0, sim.hitShake - dt * 0.0045);
      sim.hitFlash = Math.max(0, sim.hitFlash - dt * 0.0085);

      if (sim.shatterTimer > 0) {
        sim.shatterTimer = Math.max(0, sim.shatterTimer - dt);
        if (sim.shatterTimer <= 0 && sim.autoRepeat) {
          sim.hp = sim.maxHp;
          setHp(sim.maxHp);
        }
      } else if (sim.running) {
        const atkInterval = Math.max(180, 1000 / Math.max(0.4, liveRef.current.stats.attackSpeed || 1.2));
        sim.attackTimerMs += dt;
        if (sim.attackTimerMs >= atkInterval) {
          sim.attackTimerMs = 0;
          applyHit(false);
        }
      }

      // Update floating texts and shard particles
      sim.floats = sim.floats.filter((f) => {
        f.life += dt;
        f.y += (f.vy * dt) / 1000;
        f.vy *= 0.96;
        return f.life < f.maxLife;
      });
      sim.shards = sim.shards.filter((s) => {
        s.life += dt;
        s.x += (s.vx * dt) / 1000;
        s.y += (s.vy * dt) / 1000;
        s.vy += 260 * (dt / 1000);
        return s.life < s.maxLife;
      });

      // DPS sync every 250ms
      if (now - lastUiSync > 250) {
        lastUiSync = now;
        const cutoff = now - 3500;
        sim.dmgHistory = sim.dmgHistory.filter((d) => d.t >= cutoff);
        const total = sim.dmgHistory.reduce((acc, d) => acc + d.dmg, 0);
        setDps(Math.round(total / 3.5));
      }

      // Draw scene
      const canvas = canvasRef.current;
      if (canvas) {
        const w = canvas.clientWidth || 560;
        const h = canvas.clientHeight || 220;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const { player: p, stone: curStone, cfg: curCfg } = liveRef.current;

          // Atmospheric Dark Fantasy Metin valley background
          const bg = ctx.createLinearGradient(0, 0, 0, h);
          bg.addColorStop(0, '#090b12');
          bg.addColorStop(0.58, '#14111c');
          bg.addColorStop(1, '#09080c');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          // Distant glow behind stone
          const fog = ctx.createRadialGradient(w * 0.67, h * 0.56, 12, w * 0.67, h * 0.56, w * 0.42);
          fog.addColorStop(0, `${curStone.glowColor}2c`);
          fog.addColorStop(0.55, `${curStone.primaryColor}1a`);
          fog.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = fog;
          ctx.fillRect(0, 0, w, h);

          // Ground line
          const groundY = h * 0.78;
          ctx.fillStyle = 'rgba(10, 9, 14, 0.85)';
          ctx.fillRect(0, groundY, w, h - groundY);
          ctx.strokeStyle = `${curStone.glowColor}44`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, groundY);
          ctx.lineTo(w, groundY);
          ctx.stroke();

          // Hero on the left using real equipped weapon/armor visuals
          const heroGear = buildHeroGearVisuals(p);
          const weaponGlow = getWeaponGlowColor(
            p.equipment.weapon?.upgradeLevel ?? 0,
            p.equipment.weapon?.evolutionTier ?? 0
          );
          drawRichHero(ctx, p.heroClass, w * 0.25, groundY - 48, now, sim.attackAgeMs, {
            weaponGlow,
            gear: heroGear,
          });

          // Metin Stone on the right
          const ratio = sim.maxHp > 0 ? Math.max(0, sim.hp / sim.maxHp) : 0;
          drawMetinMonolith(
            ctx,
            w * 0.67,
            groundY - 62,
            now,
            curStone,
            ratio,
            curCfg.multiplier,
            sim.hitShake,
            sim.hitFlash,
            sim.shatterTimer
          );

          // Shard particles
          for (const s of sim.shards) {
            const alpha = Math.max(0, 1 - s.life / s.maxLife);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = s.color;
            ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
          }
          ctx.globalAlpha = 1;

          // Floating damage numbers
          for (const f of sim.floats) {
            const alpha = Math.max(0, 1 - f.life / f.maxLife);
            ctx.globalAlpha = alpha;
            ctx.font = `${f.big ? 'bold 15px' : 'bold 12px'} ui-monospace, SFMono-Regular, Menlo, monospace`;
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(0,0,0,0.85)';
            ctx.lineWidth = 3;
            ctx.strokeText(f.text, f.x, f.y);
            ctx.fillStyle = f.color;
            ctx.fillText(f.text, f.x, f.y);
          }
          ctx.globalAlpha = 1;
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const hpPct = maxHp > 0 ? Math.max(0, Math.min(100, (hp / maxHp) * 100)) : 0;
  const estSeconds = dps > 0 ? Math.max(1, Math.ceil(hp / dps)) : null;

  const rewardChips: Array<{ label: string; value: number; color: string }> = [
    { label: 'Altın', value: expectedRewards.gold, color: '#fbbf24' },
    { label: 'Demir', value: expectedRewards.ironOre, color: '#cbd5e1' },
    { label: 'Deri', value: expectedRewards.shadowLeather, color: '#d6a27b' },
    { label: 'Büyü Özü', value: expectedRewards.arcaneDust, color: '#38bdf8' },
    { label: 'Efsun Tozu', value: expectedRewards.enchantPowder, color: '#f59e0b' },
    { label: 'Kadim Parça', value: expectedRewards.ancientFragment, color: '#fb7185' },
    { label: 'Cor Draconis', value: expectedRewards.corDraconis, color: '#34d399' },
    { label: 'Biyolog Özütü', value: expectedRewards.bioExtract, color: '#4ade80' },
    { label: 'Monster Stone', value: expectedRewards.monsterStones, color: '#f97316' },
    { label: 'Kader Özü', value: expectedRewards.astralEssence, color: '#c084fc' },
    { label: 'Ruh Özü', value: expectedRewards.soulEssence, color: '#e879f9' },
  ].filter((c) => c.value > 0);

  const sessionChips = [
    { label: 'Altın', value: sessionLoot.gold, color: '#fbbf24' },
    { label: 'Demir', value: sessionLoot.ironOre, color: '#cbd5e1' },
    { label: 'Deri', value: sessionLoot.shadowLeather, color: '#d6a27b' },
    { label: 'Büyü Özü', value: sessionLoot.arcaneDust, color: '#38bdf8' },
    { label: 'Toz', value: sessionLoot.enchantPowder, color: '#f59e0b' },
    { label: 'Kadim', value: sessionLoot.ancientFragment, color: '#fb7185' },
    { label: 'Cor', value: sessionLoot.corDraconis, color: '#34d399' },
    { label: 'Biyolog', value: sessionLoot.bioExtract, color: '#4ade80' },
    { label: 'MS', value: sessionLoot.monsterStones, color: '#f97316' },
    { label: 'Kader', value: sessionLoot.astralEssence, color: '#c084fc' },
    { label: 'Ruh', value: sessionLoot.soulEssence, color: '#e879f9' },
  ].filter((c) => c.value > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-4xl bg-[#0e121b] border border-amber-500/35 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 sm:py-3 border-b border-white/10 bg-[#141925]">
          <div className="flex items-center gap-2 min-w-0">
            <Flame className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-amber-200 truncate">
                Metin Arenası
              </h2>
              <p className="text-[10px] sm:text-[11px] text-stone-400 truncate">
                ×{cfg.multiplier} Metin canı &amp; malzeme · Toplam: {cfg.totalShattered.toLocaleString('tr-TR')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#1b2232] hover:bg-[#263046] text-stone-300 hover:text-white cursor-pointer shrink-0"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-2.5 sm:p-4 space-y-2.5 sm:space-y-3 overflow-y-auto overscroll-contain">
          {/* Stone HP Bar + Live Metrics */}
          <div className="bg-[#121724] border border-white/10 rounded-lg p-2.5 sm:p-3 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: stone.glowColor, boxShadow: `0 0 8px ${stone.glowColor}` }}
                />
                <span className="font-bold text-stone-100 truncate">
                  {stone.name} · Sv.{cfg.level}
                </span>
                <span
                  className="px-1.5 py-0.5 rounded font-mono-tabular text-[10px] font-bold border"
                  style={{
                    color: stone.coreColor,
                    borderColor: `${stone.glowColor}80`,
                    backgroundColor: `${stone.primaryColor}66`,
                  }}
                >
                  ×{cfg.multiplier} Yığın
                </span>
              </div>
              <div className="flex items-center gap-3 font-mono-tabular text-[11px] text-stone-300">
                <span>
                  DPS: <strong className="text-amber-300">{formatBigNum(dps)}</strong>
                </span>
                {estSeconds !== null && (
                  <span>
                    Tahmini: <strong className="text-sky-300">{estSeconds} sn</strong>
                  </span>
                )}
              </div>
            </div>

            <div className="relative h-5 rounded-md bg-black/70 border border-white/15 overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${hpPct}%`,
                  background: `linear-gradient(90deg, ${stone.primaryColor}, ${stone.glowColor})`,
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center text-[11px] font-mono-tabular font-bold text-white drop-shadow">
                {formatBigNum(hp)} / {formatBigNum(maxHp)} (%{hpPct.toFixed(1)})
              </div>
            </div>
          </div>

          {/* Interactive Metin Arena Canvas */}
          <div className="relative rounded-lg overflow-hidden border border-white/15 bg-[#090b12]">
            <canvas
              ref={canvasRef}
              onClick={() => applyHit(true)}
              className="w-full h-[210px] sm:h-[250px] block cursor-pointer select-none"
              title="Bonus vuruş için Metin taşına tıkla!"
            />
            <div className="absolute bottom-2 left-2 right-2 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <span className="px-2 py-0.5 rounded bg-black/70 border border-white/10 text-[10px] text-stone-300">
                Ek vuruş için taşa tıkla! (×1.45)
              </span>
              {lastLoot && (
                <span className="px-2 py-0.5 rounded bg-emerald-950/85 border border-emerald-400/50 text-[10px] text-emerald-200 font-semibold">
                  Kırıldı: {lastLoot.label} → +{formatBigNum(lastLoot.rewards.gold)} Altın!
                </span>
              )}
            </div>
          </div>

          {/* Action Bar */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setRunning((r) => !r)}
              className={`min-h-[40px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border cursor-pointer ${
                running
                  ? 'bg-amber-600/20 border-amber-400/50 text-amber-200 hover:bg-amber-600/30'
                  : 'bg-emerald-600 border-emerald-400 text-stone-950 hover:bg-emerald-500'
              }`}
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {running ? 'Duraklat' : 'Saldır'}
            </button>
            <button
              onClick={() => setAutoRepeat((a) => !a)}
              className={`min-h-[40px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border cursor-pointer ${
                autoRepeat
                  ? 'bg-sky-600/25 border-sky-400/55 text-sky-200'
                  : 'bg-[#171d2a] border-white/10 text-stone-400'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Oto-Tekrar: {autoRepeat ? 'AÇIK' : 'KAPALI'}
            </button>
            <button
              onClick={() => respawnStone(maxHp)}
              className="min-h-[40px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border border-white/10 bg-[#171d2a] hover:bg-[#222b3f] text-stone-200 cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5 text-rose-300" />
              Yeni Taş Çağır
            </button>
          </div>

          {/* Controls Grid: Multiplier + Level */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Multiplier (1, 5, 10 ... 100) */}
            <div className="bg-[#121724] border border-white/10 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-amber-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  Taş Adedi / Yığın (1 → 100)
                </span>
                <span className="font-mono-tabular font-bold text-cyan-300">
                  ×{cfg.multiplier} Metin Canı
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={METIN_MULTIPLIERS.length - 1}
                step={1}
                value={Math.max(0, METIN_MULTIPLIERS.indexOf(cfg.multiplier))}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  onConfigChange({ multiplier: METIN_MULTIPLIERS[idx] ?? 1 });
                }}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <div className="flex flex-wrap gap-1">
                {[1, 5, 10, 20, 35, 50, 75, 100].map((m) => (
                  <button
                    key={m}
                    onClick={() => onConfigChange({ multiplier: m })}
                    className={`px-2 py-1 rounded text-[11px] font-mono-tabular font-bold border cursor-pointer ${
                      cfg.multiplier === m
                        ? 'bg-amber-500 text-stone-950 border-amber-300'
                        : 'bg-[#181f2e] text-stone-300 border-white/10 hover:border-amber-400/40'
                    }`}
                  >
                    ×{m}
                  </button>
                ))}
              </div>
              <div className="text-[10px] text-stone-400">
                Her zaman <strong>tek taş</strong> doğar; ×{cfg.multiplier} seçildiğinde canı ve ödülü {cfg.multiplier} kat olur.
              </div>
            </div>

            {/* Level Selector + Loot Focus */}
            <div className="bg-[#121724] border border-white/10 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-sky-200 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-sky-300" />
                  Metin Seviyesi (Sv.{METIN_MIN_LEVEL} → {METIN_MAX_LEVEL})
                </span>
                <span className="font-mono-tabular font-bold text-sky-300">Sv.{cfg.level}</span>
              </div>
              <input
                type="range"
                min={METIN_MIN_LEVEL}
                max={METIN_MAX_LEVEL}
                step={5}
                value={cfg.level}
                onChange={(e) => onConfigChange({ level: Number(e.target.value) })}
                className="w-full accent-sky-400 cursor-pointer"
              />
              <div className="pt-1 flex flex-wrap gap-1">
                {METIN_FOCUS_DEFS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => onConfigChange({ focus: f.id as MetinLootFocus })}
                    title={f.desc}
                    className={`flex-1 min-w-[70px] px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                      cfg.focus === f.id
                        ? 'text-stone-950 border-white/60'
                        : 'bg-[#181f2e] text-stone-300 border-white/10 hover:border-white/30'
                    }`}
                    style={cfg.focus === f.id ? { backgroundColor: f.color } : undefined}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="text-[10px] text-stone-400">
                {METIN_FOCUS_DEFS.find((f) => f.id === cfg.focus)?.desc}
              </div>
            </div>
          </div>

          {/* 10 Iconic Metin Stone Presets */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-stone-300">Metin Taşı Türleri</div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {METIN_STONE_DEFS.map((def) => {
                const active = def.id === cfg.stoneId;
                return (
                  <button
                    key={def.id}
                    onClick={() =>
                      onConfigChange({ stoneId: def.id as MetinStoneId, level: def.defaultLevel })
                    }
                    className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1c2233] border-amber-400/70'
                        : 'bg-[#111520] border-white/10 hover:bg-[#181f2e]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: def.glowColor }}
                      />
                      <span className="text-[11px] font-bold text-stone-100 truncate">
                        {def.name.replace(' Metini', '')}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono-tabular text-stone-400 mt-0.5 truncate">
                      Sv.{def.defaultLevel} · {def.specialty}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Drop Preview & Session Totals */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-[#111622] border border-emerald-500/25 rounded-lg p-3 space-y-2">
              <div className="text-xs font-bold text-emerald-300">
                Bu Taş Kırılınca Düşecek (×{cfg.multiplier})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {rewardChips.map((c) => (
                  <span
                    key={c.label}
                    className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-[11px] font-mono-tabular"
                    style={{ color: c.color }}
                  >
                    +{formatBigNum(c.value)} {c.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-[#111622] border border-amber-500/25 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                <span>Bu Oturumda Toplanan</span>
                <span className="font-mono-tabular text-[11px] text-stone-300">
                  {sessionCount} taş kırıldı
                </span>
              </div>
              {sessionChips.length === 0 ? (
                <div className="text-[11px] text-stone-500">
                  İlk Metin taşını kırdığında kazandığın tüm materyaller burada birikir.
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {sessionChips.map((c) => (
                    <span
                      key={c.label}
                      className="px-2 py-0.5 rounded bg-black/45 border border-white/10 text-[11px] font-mono-tabular"
                      style={{ color: c.color }}
                    >
                      +{formatBigNum(c.value)} {c.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

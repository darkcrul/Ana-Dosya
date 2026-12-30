import React, { useEffect, useRef } from 'react';
import { SPEC2_BRANCHES } from '../data/spec2System';
import { getWeaponGlowColor } from '../data/v3Systems';
import { buildHeroGearVisuals, drawRichHero } from '../game/arenaRenderer';
import { PlayerProgress } from '../types/game';

interface HeroGearCanvasProps {
  player: PlayerProgress;
  height?: number;
  scale?: number;
  className?: string;
}

export const HeroGearCanvas: React.FC<HeroGearCanvasProps> = ({
  player,
  height = 240,
  scale = 1.25,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const attackAtRef = useRef<number>(0);
  const playerRef = useRef(player);
  playerRef.current = player;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const render = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(120, Math.round(rect.width));
      const h = Math.max(120, Math.round(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const p = playerRef.current;
      const specAccent = p.spec2?.activeBranchId
        ? SPEC2_BRANCHES[p.spec2.activeBranchId]?.color ?? null
        : null;
      const gear = buildHeroGearVisuals(p);
      const weaponGlow = p.equipment.weapon
        ? getWeaponGlowColor(
            p.equipment.weapon.upgradeLevel,
            p.equipment.weapon.evolutionTier ?? 0
          )
        : null;

      // Subtle atmospheric backdrop pedestal
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.55, 8, w * 0.5, h * 0.55, Math.max(w, h) * 0.65);
      const halo = gear.armorSetColor ?? gear.weaponColor ?? specAccent ?? '#d4a64a';
      bg.addColorStop(0, `${halo}24`);
      bg.addColorStop(0.55, 'rgba(10,14,24,0.65)');
      bg.addColorStop(1, 'rgba(6,9,16,0.96)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Stone pedestal ellipse
      const baseY = h * 0.79;
      ctx.fillStyle = 'rgba(20, 26, 40, 0.85)';
      ctx.strokeStyle = `${halo}55`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, baseY, 72, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const attackAge = now - attackAtRef.current;
      ctx.save();
      ctx.translate(w * 0.5, baseY - 48 * scale);
      ctx.scale(scale, scale);
      drawRichHero(ctx, p.heroClass, 0, 0, now, attackAge, {
        wingId: p.equippedWingId ?? null,
        auraId: p.equippedAuraId ?? null,
        weaponGlow,
        spec2AccentColor: specAccent,
        gear,
      });
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [scale]);

  return (
    <canvas
      ref={canvasRef}
      onClick={() => {
        attackAtRef.current = performance.now();
      }}
      title="Saldırı animasyonunu denemek için tıkla"
      className={`w-full block cursor-pointer select-none ${className}`}
      style={{ height }}
    />
  );
};

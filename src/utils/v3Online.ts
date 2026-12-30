import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { ComputedStats, PlayerProgress } from '../types/game';
import { getCurrentIsoWeekKey } from '../data/v2Systems';
import { PvpFighterStats } from '../data/v3Systems';

// ============================================================
// ONLINE GUILDS (LONCA & HAFTALIK ORTAK BOSS)
// ============================================================
export interface GuildDoc {
  guildId: string;
  name: string;
  tag: string;
  leaderId: string;
  memberIds: string[];
  xp: number;
  raidWeekKey: string;
  raidBossHp: number;
  raidBossMaxHp: number;
  raidTotalDmg: number;
}

export const GUILD_RAID_MAX_HP = 5_000_000;

export function getGuildRaidMaxHp(dungeonTier = 0, prestige = 0): number {
  const safeTier = Math.max(0, Math.min(1000, Math.floor(dungeonTier)));
  const safeP = Math.max(0, Math.min(200, Math.floor(prestige)));
  const mult = Math.pow(1.45, Math.min(safeTier, 60)) * (1 + safeP * 0.25);
  return Math.min(1e24, Math.round(GUILD_RAID_MAX_HP * Math.max(1, mult)));
}

export function getGuildLevelFromXp(xp: number) {
  return Math.max(1, 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 500)));
}

export async function createOnlineGuild(name: string, tag: string, scaledMaxHp?: number): Promise<GuildDoc> {
  const user = auth.currentUser;
  if (!user) throw new Error('Lonca kurmak için önce Google ile giriş yapmalısın.');
  const cleanName = name.trim().slice(0, 28);
  const cleanTag = tag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (cleanName.length < 2) throw new Error('Lonca adı en az 2 karakter olmalı.');
  if (cleanTag.length < 2) throw new Error('Lonca etiketi en az 2 karakter (harf/rakam) olmalı.');

  const maxHp = Math.max(GUILD_RAID_MAX_HP, Math.round(scaledMaxHp ?? GUILD_RAID_MAX_HP));
  const guildId = `g_${Date.now()}_${user.uid.slice(0, 6)}`;
  const weekKey = getCurrentIsoWeekKey();
  const path = `guilds/${guildId}`;
  try {
    await setDoc(doc(db, 'guilds', guildId), {
      guildId,
      isPublic: true,
      name: cleanName,
      tag: cleanTag,
      leaderId: user.uid,
      memberIds: [user.uid],
      xp: 0,
      raidWeekKey: weekKey,
      raidBossHp: maxHp,
      raidBossMaxHp: maxHp,
      raidTotalDmg: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      guildId,
      name: cleanName,
      tag: cleanTag,
      leaderId: user.uid,
      memberIds: [user.uid],
      xp: 0,
      raidWeekKey: weekKey,
      raidBossHp: maxHp,
      raidBossMaxHp: maxHp,
      raidTotalDmg: 0,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function listOnlineGuilds(): Promise<GuildDoc[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(
      collection(db, 'guilds'),
      where('isPublic', '==', true),
      orderBy('xp', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const x = d.data();
      return {
        guildId: String(x.guildId ?? d.id),
        name: String(x.name ?? 'Lonca'),
        tag: String(x.tag ?? 'LN'),
        leaderId: String(x.leaderId ?? ''),
        memberIds: Array.isArray(x.memberIds) ? x.memberIds.map(String) : [],
        xp: Number(x.xp ?? 0),
        raidWeekKey: String(x.raidWeekKey ?? getCurrentIsoWeekKey()),
        raidBossHp: Number(x.raidBossHp ?? GUILD_RAID_MAX_HP),
        raidBossMaxHp: Number(x.raidBossMaxHp ?? GUILD_RAID_MAX_HP),
        raidTotalDmg: Number(x.raidTotalDmg ?? 0),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'guilds');
  }
}

export async function fetchOnlineGuild(guildId: string): Promise<GuildDoc | null> {
  if (!auth.currentUser || !guildId) return null;
  try {
    const snap = await getDoc(doc(db, 'guilds', guildId));
    if (!snap.exists()) return null;
    const x = snap.data();
    return {
      guildId: String(x.guildId ?? snap.id),
      name: String(x.name ?? 'Lonca'),
      tag: String(x.tag ?? 'LN'),
      leaderId: String(x.leaderId ?? ''),
      memberIds: Array.isArray(x.memberIds) ? x.memberIds.map(String) : [],
      xp: Number(x.xp ?? 0),
      raidWeekKey: String(x.raidWeekKey ?? getCurrentIsoWeekKey()),
      raidBossHp: Number(x.raidBossHp ?? GUILD_RAID_MAX_HP),
      raidBossMaxHp: Number(x.raidBossMaxHp ?? GUILD_RAID_MAX_HP),
      raidTotalDmg: Number(x.raidTotalDmg ?? 0),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `guilds/${guildId}`);
  }
}

export async function joinOnlineGuild(guildId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Önce Google ile giriş yapmalısın.');
  try {
    await updateDoc(doc(db, 'guilds', guildId), {
      memberIds: arrayUnion(user.uid),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `guilds/${guildId}`);
  }
}

export async function leaveOnlineGuild(guildId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await updateDoc(doc(db, 'guilds', guildId), {
      memberIds: arrayRemove(user.uid),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `guilds/${guildId}`);
  }
}

export async function strikeGuildRaidBoss(
  guildId: string,
  damage: number,
  scaledMaxHp?: number
): Promise<{ nextHp: number; defeated: boolean; weekKey: string }> {
  const user = auth.currentUser;
  if (!user) throw new Error('Önce Google ile giriş yapmalısın.');
  const safeDmg = Math.max(1000, Math.round(damage));
  const weekKey = getCurrentIsoWeekKey();
  const ref = doc(db, 'guilds', guildId);
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('Lonca bulunamadı.');
      const data = snap.data();
      const isNewWeek = data.raidWeekKey !== weekKey;
      const existingMax = Number(data.raidBossMaxHp ?? GUILD_RAID_MAX_HP);
      const maxHp = isNewWeek
        ? Math.max(existingMax, Math.round(scaledMaxHp ?? GUILD_RAID_MAX_HP))
        : existingMax;
      const curHp = isNewWeek ? maxHp : Number(data.raidBossHp ?? maxHp);
      const curTotal = isNewWeek ? 0 : Number(data.raidTotalDmg ?? 0);
      const nextHp = Math.max(0, curHp - safeDmg);
      const nextXp = Number(data.xp ?? 0) + Math.min(500, Math.max(25, Math.round(safeDmg / 1500)));
      tx.update(ref, {
        xp: nextXp,
        raidWeekKey: weekKey,
        raidBossHp: nextHp,
        raidBossMaxHp: maxHp,
        raidTotalDmg: curTotal + safeDmg,
        updatedAt: serverTimestamp(),
      });
      return { nextHp, defeated: nextHp <= 0, weekKey };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `guilds/${guildId}`);
  }
}

// ============================================================
// ASYNC PVP ARENA (PII-FREE FIGHTERS + ELO)
// ============================================================
export function buildMyPvpFighter(
  userId: string,
  player: PlayerProgress,
  stats: ComputedStats
): PvpFighterStats {
  const displayName = (player.playerName || 'Kahraman').trim().slice(0, 24) || 'Kahraman';
  return {
    userId,
    displayName,
    heroClass: player.heroClass,
    level: Math.max(1, Math.min(999, Math.round(player.level))),
    prestige: Math.max(0, Math.min(99999, Math.round(player.prestige))),
    rating: Math.max(0, Math.min(9999, Math.round(player.pvp?.rating ?? 1000))),
    wins: Math.max(0, Math.round(player.pvp?.wins ?? 0)),
    losses: Math.max(0, Math.round(player.pvp?.losses ?? 0)),
    maxHp: Math.max(1, Math.round(stats.maxHp)),
    attackPower: Math.max(1, Math.round(stats.attackPower)),
    skillPower: Math.max(1, Math.round(stats.skillPower)),
    armor: Math.max(0, Math.round(stats.armor)),
    critChance: Math.max(0, Math.min(100, Number(stats.critChance.toFixed(1)))),
    critDamage: Math.max(100, Math.round(stats.critDamage)),
    attackSpeed: Math.max(0.1, Number(stats.attackSpeed.toFixed(2))),
    lifestealPct: Math.max(0, Number(stats.lifestealPct.toFixed(1))),
    dodgePct: Math.max(0, Math.min(95, Number(stats.dodgePct.toFixed(1)))),
    activeTitle: player.activeTitle ?? null,
    equippedWingId: player.equippedWingId ?? null,
    equippedAuraId: player.equippedAuraId ?? null,
  };
}

export async function publishMyPvpFighter(player: PlayerProgress, stats: ComputedStats): Promise<PvpFighterStats> {
  const user = auth.currentUser;
  if (!user) throw new Error('Arenaya kaydolmak için önce Google ile giriş yapmalısın.');
  const fighter = buildMyPvpFighter(user.uid, player, stats);
  const path = `pvp_fighters/${user.uid}`;
  const ref = doc(db, 'pvp_fighters', user.uid);
  try {
    const existing = await getDoc(ref);
    await setDoc(ref, {
      ...fighter,
      isPublic: true,
      createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return fighter;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function listPvpFighters(): Promise<PvpFighterStats[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(
      collection(db, 'pvp_fighters'),
      where('isPublic', '==', true),
      orderBy('rating', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const x = d.data();
      return {
        userId: String(x.userId ?? d.id),
        displayName: String(x.displayName ?? 'Kahraman'),
        heroClass: String(x.heroClass ?? 'warrior'),
        level: Number(x.level ?? 1),
        prestige: Number(x.prestige ?? 0),
        rating: Number(x.rating ?? 1000),
        wins: Number(x.wins ?? 0),
        losses: Number(x.losses ?? 0),
        maxHp: Number(x.maxHp ?? 200),
        attackPower: Number(x.attackPower ?? 30),
        skillPower: Number(x.skillPower ?? 30),
        armor: Number(x.armor ?? 10),
        critChance: Number(x.critChance ?? 10),
        critDamage: Number(x.critDamage ?? 150),
        attackSpeed: Number(x.attackSpeed ?? 1),
        lifestealPct: Number(x.lifestealPct ?? 0),
        dodgePct: Number(x.dodgePct ?? 0),
        activeTitle: x.activeTitle ? String(x.activeTitle) : null,
        equippedWingId: x.equippedWingId ? String(x.equippedWingId) : null,
        equippedAuraId: x.equippedAuraId ? String(x.equippedAuraId) : null,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'pvp_fighters');
  }
}

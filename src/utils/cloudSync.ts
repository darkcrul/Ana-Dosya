import { signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { HeroClass, PlayerProgress } from '../types/game';
import { getCurrentIsoWeekKey } from '../data/v2Systems';

export interface CloudSaveMeta {
  slotId: string;
  slotIndex: number;
  heroName: string;
  heroClass: HeroClass;
  level: number;
  floor: number;
  prestige: number;
  updatedAtMs: number;
}

export interface LeaderboardRow {
  userId: string;
  displayName: string;
  heroClass: HeroClass;
  level: number;
  highestFloor: number;
  highestTowerFloor: number;
  worldBossBestDmg: number;
  weeklyWeekKey: string;
  weeklyBestWave: number;
  prestige: number;
  charPrestige: number;
}

export type LeaderboardCategory = 'worldBoss' | 'tower' | 'floor' | 'weekly';

// Strip undefined values so Firestore native Maps accept payloads cleanly
function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

export async function signInGoogle() {
  const res = await signInWithPopup(auth, googleProvider);
  const user = res.user;
  await ensureUserProfile(user.uid, user.displayName || 'Maceracı', user.email || '');
  return user;
}

export async function signOutGoogle() {
  await signOut(auth);
}

export async function ensureUserProfile(uid: string, displayName: string, email: string) {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    const safeName = (displayName || 'Maceracı').trim().slice(0, 40) || 'Maceracı';
    const safeEmail = (email || '').trim().slice(0, 120);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        displayName: safeName,
        email: safeEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          ownerId: uid,
          displayName: safeName,
          email: safeEmail,
          createdAt: snap.data().createdAt,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function uploadCloudSave(slotIndex: number, player: PlayerProgress): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Bulut kayıt için önce Google ile giriş yapmalısın.');
  const safeSlot = Math.max(0, Math.min(3, Math.floor(slotIndex)));
  const slotId = `slot_${safeSlot}`;
  const path = `users/${user.uid}/saves/${slotId}`;

  await ensureUserProfile(user.uid, user.displayName || 'Maceracı', user.email || '');

  const ref = doc(db, 'users', user.uid, 'saves', slotId);
  try {
    const existing = await getDoc(ref);
    const heroName = (player.playerName || 'Kahraman').trim().slice(0, 32) || 'Kahraman';
    const cleanSaveData = stripUndefinedDeep(player);
    await setDoc(ref, {
      ownerId: user.uid,
      slotIndex: safeSlot,
      heroName,
      heroClass: player.heroClass,
      level: Math.max(1, Math.min(999, Math.round(player.level))),
      floor: Math.max(1, Math.min(999, Math.round(player.currentFloor))),
      prestige: Math.max(0, Math.min(99999, Math.round(player.prestige))),
      saveData: cleanSaveData,
      createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listCloudSaves(): Promise<CloudSaveMeta[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const path = `users/${user.uid}/saves`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'saves'),
      where('ownerId', '==', user.uid),
      limit(4)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const upd = data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now();
        return {
          slotId: d.id,
          slotIndex: Number(data.slotIndex ?? 0),
          heroName: String(data.heroName ?? 'Kahraman'),
          heroClass: data.heroClass as HeroClass,
          level: Number(data.level ?? 1),
          floor: Number(data.floor ?? 1),
          prestige: Number(data.prestige ?? 0),
          updatedAtMs: upd,
        };
      })
      .sort((a, b) => a.slotIndex - b.slotIndex);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function downloadCloudSave(slotIndex: number): Promise<PlayerProgress | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const safeSlot = Math.max(0, Math.min(3, Math.floor(slotIndex)));
  const slotId = `slot_${safeSlot}`;
  const path = `users/${user.uid}/saves/${slotId}`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid, 'saves', slotId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return (data.saveData ?? null) as PlayerProgress | null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function publishLeaderboardScore(player: PlayerProgress): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sıralamaya katılmak için önce Google ile giriş yapmalısın.');
  const path = `leaderboards/${user.uid}`;
  const ref = doc(db, 'leaderboards', user.uid);
  const weekKey = getCurrentIsoWeekKey();
  const safeWeeklyBest = player.weeklyWeekKey === weekKey ? player.weeklyBestWave ?? 0 : 0;
  const displayName = (player.playerName || user.displayName || 'Kahraman').trim().slice(0, 24) || 'Kahraman';

  try {
    const existing = await getDoc(ref);
    await setDoc(ref, {
      userId: user.uid,
      isPublic: true,
      displayName,
      heroClass: player.heroClass,
      level: Math.max(1, Math.min(999, Math.round(player.level))),
      highestFloor: Math.max(1, Math.min(999, Math.round(player.highestFloor))),
      highestTowerFloor: Math.max(0, Math.min(999999, Math.round(player.highestTowerFloor ?? 0))),
      worldBossBestDmg: Math.max(0, Math.round(player.worldBossBestDmg ?? 0)),
      weeklyWeekKey: weekKey.slice(0, 12),
      weeklyBestWave: Math.max(0, Math.min(999999, Math.round(safeWeeklyBest))),
      prestige: Math.max(0, Math.min(99999, Math.round(player.prestige))),
      charPrestige: Math.max(0, Math.min(99999, Math.round(player.charPrestige ?? 0))),
      createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchLeaderboard(category: LeaderboardCategory): Promise<LeaderboardRow[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const path = 'leaderboards';
  const orderField =
    category === 'worldBoss'
      ? 'worldBossBestDmg'
      : category === 'tower'
      ? 'highestTowerFloor'
      : category === 'weekly'
      ? 'weeklyBestWave'
      : 'highestFloor';
  try {
    const q = query(
      collection(db, 'leaderboards'),
      where('isPublic', '==', true),
      orderBy(orderField, 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        userId: String(data.userId ?? d.id),
        displayName: String(data.displayName ?? 'Kahraman'),
        heroClass: data.heroClass as HeroClass,
        level: Number(data.level ?? 1),
        highestFloor: Number(data.highestFloor ?? 1),
        highestTowerFloor: Number(data.highestTowerFloor ?? 0),
        worldBossBestDmg: Number(data.worldBossBestDmg ?? 0),
        weeklyWeekKey: String(data.weeklyWeekKey ?? ''),
        weeklyBestWave: Number(data.weeklyBestWave ?? 0),
        prestige: Number(data.prestige ?? 0),
        charPrestige: Number(data.charPrestige ?? 0),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { ComputedStats, HeroClass, MaterialId, PlayerProgress } from '../types/game';

// ============================================================
// LONCA İÇİ TAKAS (guild_trades — PII-free)
// ============================================================
export type TradeMaterialKey = MaterialId | 'corDraconis' | 'biologistExtract';

export interface GuildTradeDoc {
  tradeId: string;
  guildId: string;
  sellerId: string;
  sellerName: string;
  offerMat: TradeMaterialKey;
  offerQty: number;
  askMat: TradeMaterialKey;
  askQty: number;
  status: 'open' | 'claimed';
  buyerId: string | null;
}

export const TRADE_MATERIAL_LABELS: Record<TradeMaterialKey, string> = {
  ironOre: 'Demir Külçesi',
  arcaneDust: 'Büyü Özü',
  shadowLeather: 'Gölge Derisi',
  enchantPowder: 'Efsun Tozu',
  ancientFragment: 'Kadim Parça',
  corDraconis: 'Cor Draconis',
  biologistExtract: 'Biyolog Özütü',
};

export async function createGuildTrade(
  guildId: string,
  sellerName: string,
  offerMat: TradeMaterialKey,
  offerQty: number,
  askMat: TradeMaterialKey,
  askQty: number
): Promise<GuildTradeDoc> {
  const user = auth.currentUser;
  if (!user) throw new Error('Takas ilanı açmak için Google ile giriş yapmalısın.');
  const tradeId = `tr_${Date.now()}_${user.uid.slice(0, 6)}`;
  const cleanName = (sellerName || 'Kahraman').trim().slice(0, 24) || 'Kahraman';
  const safeOfferQty = Math.max(1, Math.min(10000, Math.round(offerQty)));
  const safeAskQty = Math.max(1, Math.min(10000, Math.round(askQty)));
  const path = `guild_trades/${tradeId}`;
  try {
    await setDoc(doc(db, 'guild_trades', tradeId), {
      tradeId,
      guildId,
      isPublic: true,
      sellerId: user.uid,
      sellerName: cleanName,
      offerMat,
      offerQty: safeOfferQty,
      askMat,
      askQty: safeAskQty,
      status: 'open',
      buyerId: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      tradeId,
      guildId,
      sellerId: user.uid,
      sellerName: cleanName,
      offerMat,
      offerQty: safeOfferQty,
      askMat,
      askQty: safeAskQty,
      status: 'open',
      buyerId: null,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function listGuildTrades(guildId: string): Promise<GuildTradeDoc[]> {
  if (!auth.currentUser || !guildId) return [];
  try {
    const q = query(
      collection(db, 'guild_trades'),
      where('isPublic', '==', true),
      where('guildId', '==', guildId),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const x = d.data();
      return {
        tradeId: String(x.tradeId ?? d.id),
        guildId: String(x.guildId ?? guildId),
        sellerId: String(x.sellerId ?? ''),
        sellerName: String(x.sellerName ?? 'Kahraman'),
        offerMat: String(x.offerMat ?? 'ironOre') as TradeMaterialKey,
        offerQty: Number(x.offerQty ?? 1),
        askMat: String(x.askMat ?? 'enchantPowder') as TradeMaterialKey,
        askQty: Number(x.askQty ?? 1),
        status: x.status === 'claimed' ? 'claimed' : 'open',
        buyerId: x.buyerId ? String(x.buyerId) : null,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'guild_trades');
  }
}

export async function claimGuildTrade(tradeId: string): Promise<GuildTradeDoc> {
  const user = auth.currentUser;
  if (!user) throw new Error('Takas için Google ile giriş yapmalısın.');
  const ref = doc(db, 'guild_trades', tradeId);
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('Takas ilanı bulunamadı.');
      const x = snap.data();
      if (x.status !== 'open') throw new Error('Bu takas zaten alınmış.');
      if (x.sellerId === user.uid) throw new Error('Kendi ilanını alamazsın.');
      tx.update(ref, {
        status: 'claimed',
        buyerId: user.uid,
        updatedAt: serverTimestamp(),
      });
      return {
        tradeId: String(x.tradeId ?? snap.id),
        guildId: String(x.guildId ?? ''),
        sellerId: String(x.sellerId ?? ''),
        sellerName: String(x.sellerName ?? 'Kahraman'),
        offerMat: String(x.offerMat ?? 'ironOre') as TradeMaterialKey,
        offerQty: Number(x.offerQty ?? 1),
        askMat: String(x.askMat ?? 'enchantPowder') as TradeMaterialKey,
        askQty: Number(x.askQty ?? 1),
        status: 'claimed',
        buyerId: user.uid,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `guild_trades/${tradeId}`);
  }
}

export async function cancelGuildTrade(tradeId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await deleteDoc(doc(db, 'guild_trades', tradeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `guild_trades/${tradeId}`);
  }
}

// ============================================================
// KİRALIK GÖLGE YOLDAŞ (shadow_mercs — PII-free)
// ============================================================
export interface ShadowMercDoc {
  userId: string;
  displayName: string;
  heroClass: HeroClass;
  level: number;
  powerScore: number;
  atkBonusPct: number;
  hpBonusPct: number;
  rentCostGold: number;
  activeTitle: string | null;
}

export function computeHeroPowerScore(stats: ComputedStats): number {
  return Math.max(
    100,
    Math.round(stats.attackPower * 1.6 + stats.skillPower * 1.2 + stats.maxHp * 0.25 + stats.armor * 1.1)
  );
}

export async function publishMyShadowMerc(
  player: PlayerProgress,
  stats: ComputedStats
): Promise<ShadowMercDoc> {
  const user = auth.currentUser;
  if (!user) throw new Error('Gölge paylaşmak için Google ile giriş yapmalısın.');
  const displayName = (player.playerName || 'Kahraman').trim().slice(0, 24) || 'Kahraman';
  const powerScore = computeHeroPowerScore(stats);
  const atkBonusPct = Math.max(6, Math.min(35, Math.round(6 + Math.log10(powerScore + 10) * 5)));
  const hpBonusPct = Math.max(5, Math.min(25, Math.round(5 + Math.log10(powerScore + 10) * 3.5)));
  const rentCostGold = Math.max(5000, Math.min(500000, Math.round(powerScore * 1.8)));
  const ref = doc(db, 'shadow_mercs', user.uid);
  const path = `shadow_mercs/${user.uid}`;
  try {
    const existing = await getDoc(ref);
    await setDoc(ref, {
      userId: user.uid,
      isPublic: true,
      displayName,
      heroClass: player.heroClass,
      level: Math.max(1, Math.min(999, Math.round(player.level))),
      powerScore,
      atkBonusPct,
      hpBonusPct,
      rentCostGold,
      activeTitle: player.activeTitle ? String(player.activeTitle).slice(0, 40) : null,
      createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      userId: user.uid,
      displayName,
      heroClass: player.heroClass,
      level: Math.max(1, Math.min(999, Math.round(player.level))),
      powerScore,
      atkBonusPct,
      hpBonusPct,
      rentCostGold,
      activeTitle: player.activeTitle ?? null,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function listShadowMercs(): Promise<ShadowMercDoc[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(
      collection(db, 'shadow_mercs'),
      where('isPublic', '==', true),
      orderBy('powerScore', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const x = d.data();
      return {
        userId: String(x.userId ?? d.id),
        displayName: String(x.displayName ?? 'Gölge'),
        heroClass: String(x.heroClass ?? 'warrior') as HeroClass,
        level: Number(x.level ?? 1),
        powerScore: Number(x.powerScore ?? 100),
        atkBonusPct: Number(x.atkBonusPct ?? 8),
        hpBonusPct: Number(x.hpBonusPct ?? 6),
        rentCostGold: Number(x.rentCostGold ?? 5000),
        activeTitle: x.activeTitle ? String(x.activeTitle) : null,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'shadow_mercs');
  }
}

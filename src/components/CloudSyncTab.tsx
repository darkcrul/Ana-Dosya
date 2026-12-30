import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  LogIn,
  LogOut,
  RefreshCw,
  Trophy,
  Upload,
} from 'lucide-react';
import { auth } from '../firebase';
import { HERO_CLASSES } from '../data/classes';
import { getCurrentIsoWeekKey } from '../data/v2Systems';
import { PlayerProgress } from '../types/game';
import {
  CloudSaveMeta,
  downloadCloudSave,
  fetchLeaderboard,
  LeaderboardCategory,
  LeaderboardRow,
  listCloudSaves,
  publishLeaderboardScore,
  signInGoogle,
  signOutGoogle,
  uploadCloudSave,
} from '../utils/cloudSync';

interface CloudSyncTabProps {
  player: PlayerProgress;
  onRestoreCloudSave: (data: PlayerProgress) => void;
}

export const CloudSyncTab: React.FC<CloudSyncTabProps> = ({ player, onRestoreCloudSave }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [cloudSaves, setCloudSaves] = useState<CloudSaveMeta[]>([]);
  const [lbCategory, setLbCategory] = useState<LeaderboardCategory>('worldBoss');
  const [lbRows, setLbRows] = useState<LeaderboardRow[]>([]);
  const [lbLoading, setLbLoading] = useState(false);

  const refreshCloudSaves = useCallback(async () => {
    try {
      const list = await listCloudSaves();
      setCloudSaves(list);
    } catch {
      setStatusMsg({ kind: 'err', text: 'Bulut kayıtları alınamadı. Lütfen tekrar dene.' });
    }
  }, []);

  const refreshLeaderboard = useCallback(async (cat: LeaderboardCategory) => {
    if (!auth.currentUser) return;
    setLbLoading(true);
    try {
      const rows = await fetchLeaderboard(cat);
      setLbRows(rows);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('index')) {
        setStatusMsg({
          kind: 'err',
          text: 'Sıralama indeksi henüz oluşturuluyor. Birkaç dakika içinde tekrar dene.',
        });
      } else {
        setStatusMsg({ kind: 'err', text: 'Sıralama tablosu yüklenemedi.' });
      }
    } finally {
      setLbLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        refreshCloudSaves();
        refreshLeaderboard(lbCategory);
      } else {
        setCloudSaves([]);
        setLbRows([]);
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user && authReady) {
      refreshLeaderboard(lbCategory);
    }
  }, [lbCategory, user, authReady, refreshLeaderboard]);

  const handleSignIn = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await signInGoogle();
      setStatusMsg({ kind: 'ok', text: 'Google hesabınla giriş yapıldı!' });
    } catch {
      setStatusMsg({ kind: 'err', text: 'Giriş penceresi kapatıldı veya başarısız oldu.' });
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await signOutGoogle();
      setStatusMsg({ kind: 'ok', text: 'Çıkış yapıldı.' });
    } catch {
      setStatusMsg({ kind: 'err', text: 'Çıkış yapılırken sorun oluştu.' });
    } finally {
      setBusy(false);
    }
  };

  const handleUpload = async (slotIndex: number) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await uploadCloudSave(slotIndex, player);
      await refreshCloudSaves();
      setStatusMsg({ kind: 'ok', text: `Slot ${slotIndex + 1} buluta yedeklendi!` });
    } catch {
      setStatusMsg({ kind: 'err', text: 'Buluta yükleme başarısız oldu.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async (slotIndex: number) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const data = await downloadCloudSave(slotIndex);
      if (!data) {
        setStatusMsg({ kind: 'err', text: 'Bu slotta bulut kaydı bulunamadı.' });
      } else {
        onRestoreCloudSave(data);
        setStatusMsg({ kind: 'ok', text: `Slot ${slotIndex + 1} buluttan geri yüklendi!` });
      }
    } catch {
      setStatusMsg({ kind: 'err', text: 'Bulut kaydı indirilemedi.' });
    } finally {
      setBusy(false);
    }
  };

  const handlePublishScore = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await publishLeaderboardScore(player);
      await refreshLeaderboard(lbCategory);
      setStatusMsg({ kind: 'ok', text: 'Skorun canlı sıralamaya gönderildi!' });
    } catch {
      setStatusMsg({ kind: 'err', text: 'Skor gönderilemedi. Lütfen tekrar dene.' });
    } finally {
      setBusy(false);
    }
  };

  const weekKey = getCurrentIsoWeekKey();
  const catMeta: Array<{ id: LeaderboardCategory; label: string }> = [
    { id: 'worldBoss', label: 'Dünya Bossu' },
    { id: 'tower', label: 'Kadim Kule' },
    { id: 'floor', label: 'En Yüksek Kat' },
    { id: 'weekly', label: `Haftalık (${weekKey})` },
  ];

  const getScoreValue = (row: LeaderboardRow) => {
    if (lbCategory === 'worldBoss') return `${row.worldBossBestDmg.toLocaleString('tr-TR')} Hasar`;
    if (lbCategory === 'tower') return `Kat ${row.highestTowerFloor}`;
    if (lbCategory === 'weekly') return `Dalga ${row.weeklyBestWave}`;
    return `Kat ${row.highestFloor}`;
  };

  if (!authReady) {
    return (
      <div className="rounded-xl bg-[#0d1017] border border-white/10 p-6 text-center text-stone-400">
        Bulut bağlantısı hazırlanıyor...
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Auth header */}
      <div className="rounded-xl bg-[#0e121a] border border-sky-500/35 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="font-display text-sm font-bold text-sky-300 flex items-center gap-1.5">
            <Cloud className="w-4 h-4" />
            {user ? `Bağlı: ${user.displayName || 'Maceracı'}` : 'Bulut Kayıt & Canlı Sıralama'}
          </div>
          <p className="text-[11px] text-stone-400">
            {user
              ? 'Karakterini bulutta güvenle yedekle ve skorunu çevrimiçi tabloda paylaş.'
              : 'Google hesabınla giriş yaparak cihazlar arası yedekleme ve canlı sıralama aç.'}
          </p>
        </div>

        {user ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleSignOut}
            className="min-h-[36px] px-3 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] border border-white/10 text-stone-200 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Çıkış Yap
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={handleSignIn}
            className="min-h-[38px] px-4 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-stone-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Google ile Giriş Yap
          </button>
        )}
      </div>

      {statusMsg && (
        <div
          className={`rounded-lg border px-3 py-2 text-[11px] font-medium ${
            statusMsg.kind === 'ok'
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {user && (
        <>
          {/* Cloud Save Slots */}
          <div className="rounded-xl bg-[#0d1017] border border-white/10 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="font-semibold text-stone-200">Bulut Kayıt Yuvaları (4 Slot)</div>
              <button
                type="button"
                disabled={busy}
                onClick={refreshCloudSaves}
                className="text-[11px] text-sky-300 hover:text-sky-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Yenile
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[0, 1, 2, 3].map((idx) => {
                const meta = cloudSaves.find((s) => s.slotIndex === idx);
                return (
                  <div
                    key={idx}
                    className="rounded-lg bg-[#141924] border border-white/10 p-2.5 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="text-[11px] font-bold text-stone-100">
                        Bulut Slot {idx + 1}{' '}
                        {meta ? (
                          <span className="text-amber-300 font-semibold">— {meta.heroName}</span>
                        ) : (
                          <span className="text-stone-500 font-normal">(Boş)</span>
                        )}
                      </div>
                      {meta && (
                        <div className="text-[10px] text-stone-400 font-mono-tabular">
                          {HERO_CLASSES[meta.heroClass]?.name ?? meta.heroClass} · Sv.{meta.level} · Kat {meta.floor} · P{meta.prestige}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleUpload(idx)}
                        className="flex-1 min-h-[32px] px-2 rounded-md bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CloudUpload className="w-3 h-3" /> Yedekle
                      </button>
                      {meta && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDownload(idx)}
                          className="flex-1 min-h-[32px] px-2 rounded-md bg-sky-600/25 hover:bg-sky-600/40 border border-sky-500/40 text-sky-200 text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <CloudDownload className="w-3 h-3" /> Geri Yükle
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Online Leaderboard */}
          <div className="rounded-xl bg-[#0d1017] border border-amber-500/30 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                <Trophy className="w-4 h-4" />
                Canlı Sıralama Tablosu (İlk 25)
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handlePublishScore}
                className="min-h-[32px] px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
              >
                <Upload className="w-3 h-3" /> Skorumu Gönder
              </button>
            </div>

            <div className="flex flex-wrap gap-1">
              {catMeta.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setLbCategory(c.id)}
                  className={`px-2.5 py-1.5 rounded-md text-[10px] font-bold border cursor-pointer ${
                    lbCategory === c.id
                      ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                      : 'bg-[#141924] border-white/10 text-stone-300 hover:bg-[#1c2333]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {lbLoading ? (
              <div className="text-center py-4 text-stone-400 text-[11px]">Sıralama yükleniyor...</div>
            ) : lbRows.length === 0 ? (
              <div className="text-center py-4 text-stone-500 text-[11px]">
                Henüz kayıtlı skor yok. İlk skoru sen gönder!
              </div>
            ) : (
              <div className="space-y-1 max-h-[220px] overflow-y-auto pr-1">
                {lbRows.map((row, i) => {
                  const isMe = row.userId === user.uid;
                  return (
                    <div
                      key={row.userId}
                      className={`rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] border ${
                        isMe
                          ? 'bg-amber-950/35 border-amber-500/50'
                          : 'bg-[#141924] border-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`font-mono-tabular font-bold w-6 text-center shrink-0 ${
                            i === 0
                              ? 'text-yellow-300'
                              : i === 1
                              ? 'text-slate-300'
                              : i === 2
                              ? 'text-amber-500'
                              : 'text-stone-400'
                          }`}
                        >
                          #{i + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-stone-100 truncate">
                            {row.displayName} {isMe ? '(Sen)' : ''}
                          </div>
                          <div className="text-[10px] text-stone-400">
                            {HERO_CLASSES[row.heroClass]?.name ?? row.heroClass} · Sv.{row.level} · P{row.prestige}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-tabular font-bold text-amber-300 shrink-0">
                        {getScoreValue(row)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

import React from 'react';
import { Clock, Coins, Package, Shield, Sparkles, Swords } from 'lucide-react';
import { OfflineRewardSummary } from '../types/game';

interface OfflineRewardModalProps {
  reward: OfflineRewardSummary;
  onClaim: () => void;
}

export const OfflineRewardModal: React.FC<OfflineRewardModalProps> = ({ reward, onClaim }) => {
  const hrs = Math.floor(reward.elapsedSec / 3600);
  const mins = Math.floor((reward.elapsedSec % 3600) / 60);
  const timeText = hrs > 0 ? `${hrs} saat ${mins} dk` : `${mins} dk`;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#151923] border border-amber-500/50 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <Clock className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <h3 className="font-display text-base font-bold text-amber-300">
              Hoş Geldin! Detaylı Çevrimdışı Rapor
            </h3>
            <p className="text-xs text-stone-400">
              Sen yokken kahramanın {timeText} savaştı
              {reward.offlineCapHours ? ` (Sınır: ${reward.offlineCapHours} sa)` : ''}.
            </p>
          </div>
        </div>

        {(reward.estimatedKills || reward.estimatedBosses) ? (
          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-tabular">
            <div className="bg-emerald-950/25 border border-emerald-500/35 rounded-lg px-3 py-2 flex items-center justify-between">
              <span className="text-emerald-200 flex items-center gap-1">
                <Swords className="w-3.5 h-3.5" /> Canavar
              </span>
              <span className="text-emerald-300 font-bold">~{reward.estimatedKills ?? 0}</span>
            </div>
            <div className="bg-rose-950/25 border border-rose-500/35 rounded-lg px-3 py-2 flex items-center justify-between">
              <span className="text-rose-200 flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" /> Boss
              </span>
              <span className="text-rose-300 font-bold">~{reward.estimatedBosses ?? 0}</span>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2 text-xs font-mono-tabular">
          <div className="bg-[#11151d] border border-white/10 rounded-lg p-3 flex items-center justify-between">
            <span className="text-stone-400 flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-amber-400" /> Altın
            </span>
            <span className="text-amber-300 font-bold">
              +{reward.gold.toLocaleString('tr-TR')}
            </span>
          </div>
          <div className="bg-[#11151d] border border-white/10 rounded-lg p-3 flex items-center justify-between">
            <span className="text-stone-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" /> EXP
            </span>
            <span className="text-purple-300 font-bold">
              +{reward.exp.toLocaleString('tr-TR')}
            </span>
          </div>
          <div className="bg-[#11151d] border border-white/10 rounded-lg p-3 flex items-center justify-between">
            <span className="text-stone-400 flex items-center gap-1">
              <Package className="w-3.5 h-3.5 text-slate-300" /> Demir
            </span>
            <span className="text-stone-100 font-bold">+{reward.ironOre}</span>
          </div>
          <div className="bg-[#11151d] border border-white/10 rounded-lg p-3 flex items-center justify-between">
            <span className="text-stone-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Efsun Tozu
            </span>
            <span className="text-amber-200 font-bold">+{reward.enchantPowder}</span>
          </div>
          {(reward.arcaneDust ?? 0) > 0 && (
            <div className="bg-[#11151d] border border-sky-500/30 rounded-lg p-2.5 flex items-center justify-between">
              <span className="text-sky-200">Büyü Özü</span>
              <span className="text-sky-300 font-bold">+{reward.arcaneDust}</span>
            </div>
          )}
          {(reward.corDraconis ?? 0) > 0 && (
            <div className="bg-[#11151d] border border-cyan-500/30 rounded-lg p-2.5 flex items-center justify-between">
              <span className="text-cyan-200">Cor Draconis</span>
              <span className="text-cyan-300 font-bold">+{reward.corDraconis}</span>
            </div>
          )}
          {(reward.runeShards ?? 0) > 0 && (
            <div className="bg-[#11151d] border border-fuchsia-500/35 rounded-lg p-2.5 flex items-center justify-between">
              <span className="text-fuchsia-200">Rün Özü</span>
              <span className="text-fuchsia-300 font-bold">+{reward.runeShards}</span>
            </div>
          )}
          {reward.ancientFragment > 0 && (
            <div className="col-span-2 bg-rose-950/25 border border-rose-500/40 rounded-lg p-3 flex items-center justify-between">
              <span className="text-rose-200">Kadim Parça</span>
              <span className="text-rose-300 font-bold">+{reward.ancientFragment}</span>
            </div>
          )}
          {(reward.caravanReadyCount ?? 0) > 0 && (
            <div className="col-span-2 bg-amber-950/30 border border-amber-500/40 rounded-lg px-3 py-2 text-[11px] text-amber-200">
              🐪 {reward.caravanReadyCount} Kervan seferi tamamlandı! V4 → Kasaba sekmesinden topla.
            </div>
          )}
          {(reward.reserveExpGained ?? 0) > 0 && (
            <div className="col-span-2 bg-emerald-950/30 border border-emerald-500/35 rounded-lg px-3 py-2 text-[11px] text-emerald-200">
              🎓 Eğitim Alanı: Yedek grup üyeleri +{reward.reserveExpGained?.toLocaleString('tr-TR')} pasif EXP kazandı.
            </div>
          )}
        </div>

        <button
          onClick={onClaim}
          className="w-full min-h-[44px] rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm cursor-pointer transition-colors"
        >
          Ganimeti Topla
        </button>
      </div>
    </div>
  );
};

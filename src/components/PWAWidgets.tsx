import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-2 min-h-[38px] sm:min-h-[40px] rounded-lg bg-teal-600/25 hover:bg-teal-600/40 text-[11px] sm:text-xs font-semibold text-teal-200 border border-teal-400/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title="Oyunu cihaza kur ve internetsiz oyna"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden md:inline">Yükle</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1 px-2 py-2 min-h-[38px] sm:min-h-[40px] rounded-lg bg-teal-600/20 hover:bg-teal-600/35 text-[11px] font-semibold text-teal-200 border border-teal-400/40 whitespace-nowrap shrink-0 cursor-pointer"
          title="iPhone / iPad Ana Ekrana Ekle"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden md:inline">Yükle</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-xl bg-[#151923] border border-teal-500/40 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-teal-300">
                  iPhone / iPad’e Kurulum
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg bg-[#1d2330] text-stone-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-stone-300 leading-relaxed">
                1. Safari araç çubuğundaki <strong className="text-stone-100">Paylaş</strong> simgesine dokun.<br />
                2. Aşağı kaydırıp <strong className="text-teal-300">Ana Ekrana Ekle</strong> seçeneğine bas.<br />
                3. Artık oyunu internetsiz tam ekran uygulama olarak açabilirsin!
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[38px] rounded-lg bg-teal-600 hover:bg-teal-500 text-stone-950 font-bold text-xs cursor-pointer"
              >
                Anladım
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-[75] flex items-center gap-2 rounded-lg bg-amber-600/95 border border-amber-300/60 px-3 py-1.5 text-[11px] font-bold text-stone-950 shadow-xl">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Çevrimdışı Mod — Önbellekli oyun aktif</span>
    </div>
  );
};

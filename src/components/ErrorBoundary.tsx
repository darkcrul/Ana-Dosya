import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  clearingCache: boolean;
}

async function clearAppCacheAndReload() {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
    }
  } catch {
    // ignore cache cleanup errors
  }
  window.location.reload();
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', clearingCache: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Beklenmeyen bir hata oluştu.',
      clearingCache: false,
    };
  }

  componentDidCatch(error: Error) {
    console.error('[Zindan Yükselişi ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0e1116] text-stone-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#151923] border border-rose-500/40 rounded-xl p-5 space-y-4 text-center">
            <h1 className="font-display text-xl font-bold text-rose-400">
              Oyun Yüklenemedi
            </h1>
            <p className="text-xs text-stone-300 leading-relaxed break-words">
              {this.state.message}
            </p>
            <div className="flex flex-col gap-2 justify-center">
              <button
                onClick={() => {
                  this.setState({ clearingCache: true });
                  void clearAppCacheAndReload();
                }}
                disabled={this.state.clearingCache}
                className="px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-60 text-stone-950 font-bold text-xs cursor-pointer"
              >
                {this.state.clearingCache
                  ? 'Önbellek Temizleniyor...'
                  : 'Önbelleği Temizle ve Yenile (Kayıt Korunur)'}
              </button>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-lg bg-[#1d2330] hover:bg-[#283142] border border-white/10 text-stone-200 font-semibold text-xs cursor-pointer"
              >
                Sayfayı Yenile
              </button>
              <button
                onClick={() => {
                  try {
                    localStorage.removeItem('zindan_yukselisi_slots_v2');
                  } catch {
                    // ignore
                  }
                  void clearAppCacheAndReload();
                }}
                className="px-4 py-2 rounded-lg bg-[#1d2330] hover:bg-rose-950/60 border border-white/10 text-rose-300 font-semibold text-xs cursor-pointer"
              >
                Kayıtları Sıfırla ve Yenile
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

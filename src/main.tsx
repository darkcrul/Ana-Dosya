import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Guard against stale chunk hashes after app updates (single reload per session)
const RELOAD_GUARD_KEY = 'zindan_preload_reload_once';

function showBootFallback(message: string) {
  const rootEl = document.getElementById('root');
  if (!rootEl) return;
  rootEl.textContent = '';
  const wrap = document.createElement('div');
  wrap.style.cssText =
    'min-height:100vh;display:flex;align-items:center;justify-content:center;background:#080b12;color:#f5f5f4;padding:24px;font-family:system-ui,-apple-system,sans-serif;';
  const card = document.createElement('div');
  card.style.cssText =
    'max-width:420px;width:100%;background:#151923;border:1px solid rgba(244,63,94,0.45);border-radius:12px;padding:20px;text-align:center;';
  const title = document.createElement('h1');
  title.textContent = 'Oyun Açılamadı';
  title.style.cssText = 'color:#fb7185;font-size:18px;font-weight:700;margin:0 0 8px;';
  const desc = document.createElement('p');
  desc.textContent = message || 'Beklenmeyen bir açılış hatası oluştu.';
  desc.style.cssText = 'color:#d6d3d1;font-size:12px;line-height:1.5;margin:0 0 16px;word-break:break-word;';
  const btn = document.createElement('button');
  btn.textContent = 'Önbelleği Temizle ve Yenile';
  btn.style.cssText =
    'background:#d97706;color:#0c0a09;border:none;border-radius:8px;padding:10px 16px;font-size:12px;font-weight:700;cursor:pointer;';
  btn.onclick = async () => {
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
      // ignore
    }
    window.location.reload();
  };
  card.appendChild(title);
  card.appendChild(desc);
  card.appendChild(btn);
  wrap.appendChild(card);
  rootEl.appendChild(wrap);
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    try {
      if (!sessionStorage.getItem(RELOAD_GUARD_KEY)) {
        sessionStorage.setItem(RELOAD_GUARD_KEY, '1');
        event.preventDefault();
        window.location.reload();
      }
    } catch {
      // ignore storage errors
    }
  });

  // In dev preview, clear any leftover Service Worker / Workbox cache from older sessions
  if (import.meta.env.DEV && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        for (const reg of regs) {
          reg.unregister().catch(() => {});
        }
      })
      .catch(() => {});
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => {
          for (const key of keys) {
            if (key.includes('workbox') || key.includes('precache') || key.includes('zy-')) {
              caches.delete(key).catch(() => {});
            }
          }
        })
        .catch(() => {});
    }
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  try {
    createRoot(rootEl).render(
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    );
    try {
      sessionStorage.removeItem(RELOAD_GUARD_KEY);
    } catch {
      // ignore storage errors
    }
  } catch (err) {
    console.error('[Zindan Yükselişi Boot Error]', err);
    showBootFallback(err instanceof Error ? err.message : String(err));
  }
}

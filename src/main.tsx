import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress benign Vite HMR WebSocket rejection in AI Studio preview where HMR is disabled
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const msg = event?.reason?.message || String(event?.reason || '');
    if (msg.includes('WebSocket closed without opened') || msg.includes('vite')) {
      event.preventDefault();
    }
  });

  // Non-disruptive background SW update check (never force-reloads an active session mid-work;
  // downloaded updates apply cleanly on the user's next normal app open)
  if (
    'serviceWorker' in navigator &&
    window.location.hostname.indexOf('ais-dev-') === -1 &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    let lastUpdateCheckAt = 0;
    const MIN_UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000; // at most once every 30 minutes

    const triggerGentleUpdateCheck = () => {
      const now = Date.now();
      if (now - lastUpdateCheckAt < MIN_UPDATE_CHECK_INTERVAL_MS) return;
      lastUpdateCheckAt = now;
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          regs.forEach((reg) => {
            reg.update().catch(() => {});
          });
        })
        .catch(() => {});
    };

    window.addEventListener('load', () => {
      setTimeout(triggerGentleUpdateCheck, 15000);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        triggerGentleUpdateCheck();
      }
    });
  }
}

createRoot(document.getElementById('root')!).render(<App />);

import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {ErrorBoundary} from './components/common/UIPrimitives.tsx';
import {restoreCachedDynamicAppIcon} from './lib/dynamicAppIcon.ts';
import './index.css';

restoreCachedDynamicAppIcon();

if (import.meta.env.DEV) {
  if ('serviceWorker' in navigator) {
    void navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((reg) => {
        void reg.unregister();
      });
    });
  }
  if ('caches' in window) {
    void caches.keys().then((keys) => {
      keys.forEach((k) => {
        void caches.delete(k);
      });
    });
  }
} else {
  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        void registration.update();
      }
    },
    onNeedRefresh() {
      void updateSW(true);
    },
  });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);

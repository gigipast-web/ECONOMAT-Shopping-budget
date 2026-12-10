import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerSW } from 'virtual:pwa-register';

// Register PWA Service Worker for offline capabilities & auto-update
registerSW({
  immediate: true,
  onNeedRefresh() {
    console.log('[PWA] Nouvelle version prête.');
  },
  onOfflineReady() {
    console.log('[PWA] Économat est prêt pour une utilisation hors-ligne.');
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

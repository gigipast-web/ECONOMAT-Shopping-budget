import React, { useState, useEffect, useRef } from 'react';
import { WifiOff, Wifi, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [dismissed, setDismissed] = useState(false);
  const [justReconnected, setJustReconnected] = useState(false);
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    if (!isOnline) {
      wasOfflineRef.current = true;
      setDismissed(false);
      setJustReconnected(false);
    } else if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      setJustReconnected(true);
      const timer = setTimeout(() => {
        setJustReconnected(false);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [isOnline]);

  if (dismissed && !justReconnected) return null;

  if (justReconnected) {
    return (
      <aside
        aria-label="Statut réseau"
        className="fixed bottom-20 right-4 lg:bottom-5 lg:right-5 z-50 flex items-center gap-3 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-xl animate-bounce"
      >
        <Wifi className="w-5 h-5" />
        <span>Connexion rétablie — Synchronisation active.</span>
      </aside>
    );
  }

  if (!isOnline) {
    return (
      <aside
        aria-label="Statut réseau hors-ligne"
        className="fixed bottom-20 left-4 right-4 lg:bottom-5 lg:left-auto lg:right-5 z-50 flex items-center justify-between gap-3 rounded-xl bg-amber-600 px-4 py-3 text-sm font-medium text-white shadow-2xl max-w-md border border-amber-500"
      >
        <div className="flex items-center gap-2.5">
          <WifiOff className="w-5 h-5 shrink-0 text-amber-200 animate-pulse" />
          <div>
            <p className="font-semibold text-white">Mode Hors-Ligne</p>
            <p className="text-xs text-amber-100">
              L'application continue de fonctionner avec les données en cache.
            </p>
          </div>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="rounded-lg p-1 text-amber-200 hover:bg-amber-700/50 hover:text-white transition"
          aria-label="Fermer le message"
        >
          <X className="w-4 h-4" />
        </button>
      </aside>
    );
  }

  return null;
};

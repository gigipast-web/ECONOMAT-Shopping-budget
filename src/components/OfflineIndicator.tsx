import React, { useState, useEffect, useRef } from 'react';
import { WifiOff, Wifi, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useI18n } from '../i18n/I18nContext';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useI18n();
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
        aria-label={t('offline.ariaStatus')}
        className="fixed bottom-20 right-4 lg:bottom-5 lg:right-5 z-50 flex items-center gap-3 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-xl animate-bounce"
      >
        <Wifi className="w-5 h-5" />
        <span>{t('offline.reconnected')}</span>
      </aside>
    );
  }

  if (!isOnline) {
    return (
      <aside
        aria-label={t('offline.ariaOffline')}
        className="fixed bottom-20 left-4 right-4 lg:bottom-5 lg:left-auto lg:right-5 z-50 flex items-center justify-between gap-3 rounded-xl bg-amber-600 px-4 py-3 text-sm font-medium text-white shadow-2xl max-w-md border border-amber-500"
      >
        <div className="flex items-center gap-2.5">
          <WifiOff className="w-5 h-5 shrink-0 text-amber-200 animate-pulse" />
          <div>
            <p className="font-semibold text-white">{t('offline.title')}</p>
            <p className="text-xs text-amber-100">
              {t('offline.body')}
            </p>
          </div>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="rounded-lg p-1 text-amber-200 hover:bg-amber-700/50 hover:text-white transition"
          aria-label={t('offline.dismiss')}
        >
          <X className="w-4 h-4" />
        </button>
      </aside>
    );
  }

  return null;
};

import React, { useState } from 'react';
import { X, Download, Check, Image as ImageIcon, Smartphone } from 'lucide-react';
import originalLogoJpg from '../assets/images/economat_logo_1796326831695.jpg';
import { useI18n } from '../i18n/I18nContext';

interface LogoDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface LogoAssetOption {
  id: string;
  labelKey: 'logo.optPngLabel' | 'logo.optStoreLabel' | 'logo.optHdLabel';
  descKey: 'logo.optPngDesc' | 'logo.optStoreDesc' | 'logo.optHdDesc';
  url: string;
  filename: string;
  previewUrl: string;
  icon: 'png' | 'store' | 'hd';
}

const LOGO_OPTIONS: LogoAssetOption[] = [
  {
    id: 'png-512',
    labelKey: 'logo.optPngLabel',
    descKey: 'logo.optPngDesc',
    url: '/pwa-512x512.png',
    filename: 'economat-logo-512x512.png',
    previewUrl: '/pwa-512x512.png',
    icon: 'png',
  },
  {
    id: 'store-512',
    labelKey: 'logo.optStoreLabel',
    descKey: 'logo.optStoreDesc',
    url: '/pwa-maskable-512x512.png',
    filename: 'economat-play-store-512x512.png',
    previewUrl: '/pwa-maskable-512x512.png',
    icon: 'store',
  },
  {
    id: 'hd-jpg',
    labelKey: 'logo.optHdLabel',
    descKey: 'logo.optHdDesc',
    url: originalLogoJpg,
    filename: 'economat-logo-hd.jpg',
    previewUrl: originalLogoJpg,
    icon: 'hd',
  },
];

export const LogoDownloadModal: React.FC<LogoDownloadModalProps> = ({ isOpen, onClose }) => {
  const { t } = useI18n();
  const [downloadedId, setDownloadedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDownload = async (option: LogoAssetOption) => {
    setDownloadingId(option.id);
    try {
      const response = await fetch(option.url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = option.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
      setDownloadedId(option.id);
      setTimeout(() => {
        setDownloadedId((prev) => (prev === option.id ? null : prev));
      }, 2500);
    } catch {
      // Fallback direct link trigger
      const link = document.createElement('a');
      link.href = option.url;
      link.download = option.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-stone-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-emerald-700 to-emerald-800 px-5 py-4 text-white flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold tracking-tight">{t('logo.title')}</h2>
            <p className="text-xs text-emerald-100">{t('logo.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Preview */}
          <div className="flex flex-col items-center justify-center bg-amber-50/70 border border-amber-200/70 rounded-xl p-5">
            <img
              src="/pwa-512x512.png"
              alt={t('logo.official')}
              referrerPolicy="no-referrer"
              className="w-28 h-28 rounded-2xl object-cover shadow-md border border-emerald-700/15"
            />
            <span className="mt-2.5 text-xs font-semibold text-stone-600">
              {t('logo.official')}
            </span>
          </div>

          {/* Download options */}
          <div className="space-y-2.5">
            {LOGO_OPTIONS.map((option) => {
              const isDone = downloadedId === option.id;
              const isBusy = downloadingId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleDownload(option)}
                  disabled={isBusy}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-stone-200 hover:border-emerald-500 hover:bg-emerald-50/50 transition text-left group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-stone-100 flex items-center justify-center shrink-0 overflow-hidden border border-stone-200">
                      {option.icon === 'store' ? (
                        <Smartphone className="w-5 h-5 text-emerald-700" />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-emerald-700" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-stone-900 truncate">
                        {t(option.labelKey)}
                      </div>
                      <div className="text-[11px] text-stone-500 truncate">
                        {t(option.descKey)}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                      isDone
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-emerald-600 text-white group-hover:bg-emerald-700'
                    }`}
                  >
                    {isDone ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        {t('logo.downloaded')}
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        {isBusy ? '...' : t('logo.download')}
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

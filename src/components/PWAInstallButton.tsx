import React, { useState } from 'react';
import { Download, Share, PlusSquare, X, CheckCircle2, Smartphone, ShieldCheck } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useI18n } from '../i18n/I18nContext';

interface PWAInstallButtonProps {
  variant?: 'header' | 'banner' | 'badge';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  className = '',
}) => {
  const { t } = useI18n();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [installSuccess, setInstallSuccess] = useState(false);

  // If already installed and running standalone, do not show install prompt
  if (isInstalled) {
    if (variant === 'badge') {
      return (
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{t('pwa.installed')}</span>
        </div>
      );
    }
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const success = await install();
      if (success) {
        setInstallSuccess(true);
        setTimeout(() => setInstallSuccess(false), 4000);
      }
    } else {
      setShowGuideModal(true);
    }
  };

  // Header compact button
  if (variant === 'header') {
    return (
      <>
        <button
          onClick={handleInstallClick}
          className={`group flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:from-emerald-700 hover:to-teal-700 hover:shadow-md transition active:scale-95 ${className}`}
          title={t('pwa.installTitle')}
          aria-label={t('pwa.installTitle')}
        >
          <Download className="w-3.5 h-3.5 group-hover:animate-bounce" />
          <span className="hidden sm:inline">{t('pwa.installApp')}</span>
          <span className="sm:hidden">{t('pwa.installShort')}</span>
        </button>

        {showGuideModal && <InstallModal onClose={() => setShowGuideModal(false)} isIOS={isIOS} />}
      </>
    );
  }

  // Banner variant (ideal for Club or Home dashboard)
  if (variant === 'banner') {
    return (
      <>
        <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-800 via-emerald-900 to-stone-900 text-white p-6 shadow-xl border border-emerald-700/40 ${className}`}>
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-400/30">
                <Smartphone className="w-3.5 h-3.5" />
                <span>{t('pwa.badge')}</span>
              </div>
              <h3 className="text-xl font-extrabold tracking-tight text-white">
                {t('pwa.bannerTitle')}
              </h3>
              <p className="text-sm text-emerald-100/90 leading-relaxed">
                {t('pwa.bannerDesc')}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
              <button
                onClick={handleInstallClick}
                className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-emerald-400 text-emerald-950 font-bold text-sm shadow-lg hover:bg-emerald-300 active:scale-95 transition"
              >
                <Download className="w-4 h-4" />
                <span>{isInstallable ? t('pwa.installOneClick') : t('pwa.howToInstall')}</span>
              </button>
              <button
                onClick={() => setShowGuideModal(true)}
                className="w-full sm:w-auto px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold backdrop-blur-sm transition text-center"
              >
                {t('pwa.learnMore')}
              </button>
            </div>
          </div>
        </div>

        {showGuideModal && <InstallModal onClose={() => setShowGuideModal(false)} isIOS={isIOS} />}
      </>
    );
  }

  return (
    <>
      <button
        onClick={handleInstallClick}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-semibold transition ${className}`}
      >
        <Download className="w-3.5 h-3.5" />
        <span>{t('pwa.installApp')}</span>
      </button>
      {showGuideModal && <InstallModal onClose={() => setShowGuideModal(false)} isIOS={isIOS} />}
    </>
  );
};

interface InstallModalProps {
  onClose: () => void;
  isIOS: boolean;
}

const InstallModal: React.FC<InstallModalProps> = ({ onClose, isIOS }) => {
  const { t } = useI18n();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl text-stone-900 border border-stone-200">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-stone-900">{t('pwa.modalTitle')}</h4>
              <p className="text-xs text-stone-500">{t('pwa.modalSubtitle')}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition"
            aria-label={t('common.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="my-5 space-y-4">
          {isIOS ? (
            <div className="space-y-3 rounded-xl bg-stone-50 p-4 border border-stone-200/80 text-sm">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  1
                </div>
                <p className="text-stone-700">
                  {t('pwa.ios1')} <Share className="inline w-4 h-4 text-emerald-600 mx-1" />
                </p>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  2
                </div>
                <p className="text-stone-700">
                  {t('pwa.ios2')} <PlusSquare className="inline w-4 h-4 text-emerald-600 mx-1" />
                </p>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  3
                </div>
                <p className="text-stone-700">
                  {t('pwa.ios3')}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl bg-stone-50 p-4 border border-stone-200/80 text-sm">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  1
                </div>
                <p className="text-stone-700">{t('pwa.other1')}</p>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  2
                </div>
                <p className="text-stone-700">{t('pwa.other2')}</p>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  3
                </div>
                <p className="text-stone-700">{t('pwa.other3')}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 text-xs text-stone-600 pt-1">
            <div className="flex items-center gap-1.5 p-2 rounded-lg bg-emerald-50 text-emerald-900">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t('pwa.zeroHeavy')}</span>
            </div>
            <div className="flex items-center gap-1.5 p-2 rounded-lg bg-emerald-50 text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t('pwa.autoUpdates')}</span>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full rounded-xl bg-stone-900 py-3 text-sm font-semibold text-white hover:bg-stone-800 transition"
        >
          {t('pwa.gotIt')}
        </button>
      </div>
    </div>
  );
};

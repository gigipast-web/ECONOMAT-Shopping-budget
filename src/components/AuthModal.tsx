import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Cloud,
  Trash2,
  Lock,
} from 'lucide-react';
import { UserProfile, SubscriptionTier } from '../types';
import { signInWithGoogle } from '../firebase';
import { ensureUserProfileDoc, HydratedUserData } from '../services/firestoreSync';
import { useI18n } from '../i18n/I18nContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'register' | 'login';
  onAuthSuccess: (user: UserProfile, message?: string, hydrated?: HydratedUserData) => void;
  initialSelectedTier?: SubscriptionTier;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
  onAuthSuccess,
}) => {
  const { t } = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setIsLoading(true);
    try {
      const firebaseUser = await signInWithGoogle();
      const hydrated = await ensureUserProfileDoc(firebaseUser);
      onAuthSuccess(
        hydrated.profile,
        t('auth.welcomeAccount', { name: hydrated.profile.firstName }),
        hydrated
      );
      onClose();
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMessage(t('auth.errGoogleCancelled'));
      } else if (code === 'auth/popup-blocked') {
        setErrorMessage(t('auth.errPopupBlocked'));
      } else {
        setErrorMessage(err?.message || t('auth.errLogin'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl border border-stone-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-700 via-emerald-800 to-teal-800 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Logo Économat"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-xl object-cover shadow-md border border-white/25 shrink-0"
            />
            <div>
              <h2 className="text-lg font-black tracking-tight">
                {initialMode === 'register' ? t('auth.createTitle') : t('auth.loginTitle')}
              </h2>
              <p className="text-xs text-emerald-100">
                {initialMode === 'register' ? t('auth.createSub') : t('auth.loginSub')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
            aria-label={t('common.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            {t('auth.googleDesc')}
          </p>

          <div className="space-y-2.5 p-4 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-700">
            <div className="flex items-center gap-2.5">
              <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t('auth.syncFeature1')}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t('auth.syncFeature2')}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Trash2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t('auth.syncFeature3')}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={handleGoogleSignIn}
            className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-stone-50 active:scale-[0.99] text-stone-900 border-2 border-stone-200 hover:border-emerald-500 font-bold text-sm shadow-sm transition flex items-center justify-center gap-3 disabled:opacity-60"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>{isLoading ? t('auth.googleConnecting') : t('auth.googleBtn')}</span>
          </button>

          <div className="flex items-center justify-center gap-3 text-[11px] text-stone-500 pt-1 flex-wrap">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              {t('auth.gdpr')}
            </span>
            <span>•</span>
            <a
              href="/privacy-policy.html"
              className="underline hover:text-emerald-700 transition flex items-center gap-1"
            >
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>{t('auth.privacyLink')}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

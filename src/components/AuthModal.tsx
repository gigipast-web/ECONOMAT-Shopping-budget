import React, { useState } from 'react';
import {
  X,
  User,
  Lock,
  Mail,
  MapPin,
  Users,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  ArrowRight,
  Star,
} from 'lucide-react';
import { UserProfile, StoreBrand, SubscriptionTier } from '../types';
import { SUBSCRIPTION_PLANS, INITIAL_DEMO_USER, DEMO_FREE_USER } from '../data/subscriptionData';
import { getCountryConfig } from '../data/countries';
import { useI18n } from '../i18n/I18nContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'register' | 'login';
  onAuthSuccess: (user: UserProfile, message?: string) => void;
  initialSelectedTier?: SubscriptionTier;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'register',
  onAuthSuccess,
  initialSelectedTier = 'club_premium',
}) => {
  const { countryCode, t, formatFromEur } = useI18n();
  const availableStores: StoreBrand[] = getCountryConfig(countryCode).popularChains.slice(0, 5);
  const [mode, setMode] = useState<'register' | 'login'>(initialMode);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [householdSize, setHouseholdSize] = useState<number>(3);
  const [selectedStores, setSelectedStores] = useState<StoreBrand[]>(() => availableStores.slice(0, 2));
  const [chosenTier, setChosenTier] = useState<SubscriptionTier>(initialSelectedTier);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');

  if (!isOpen) return null;

  const handlePostalChange = async (value: string) => {
    setPostalCode(value);
    const trimmed = value.trim();
    if (trimmed.length >= 4 && !city.trim()) {
      try {
        const res = await fetch(
          `/api/geo/postal?codePostal=${encodeURIComponent(trimmed)}&country=${encodeURIComponent(countryCode)}`
        );
        if (res.ok) {
          const data = await res.json();
          if (data?.city) {
            setCity(data.city);
          }
        }
      } catch {
        // Non-blocking
      }
    }
  };

  const toggleStore = (store: StoreBrand) => {
    setSelectedStores((prev) =>
      prev.includes(store) ? prev.filter((s) => s !== store) : [...prev, store]
    );
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email || !email.includes('@')) {
      setErrorMessage(t('auth.errEmail'));
      return;
    }
    if (!firstName.trim()) {
      setErrorMessage(t('auth.errFirstName'));
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password: password || 'default123',
          firstName,
          lastName,
          city: city.trim(),
          postalCode: postalCode.trim(),
          householdSize,
          favoriteStores: selectedStores,
          weeklyBudgetGoal: 60,
          chosenTier,
          billingCycle,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || t('auth.errRegister'));
      }

      onAuthSuccess(data.user, data.message);
      onClose();
    } catch (err: any) {
      // Fallback local registration if network fails
      const fallbackUser: UserProfile = {
        id: `usr_${Date.now()}`,
        email,
        firstName,
        lastName,
        city: city.trim(),
        postalCode: postalCode.trim(),
        householdSize,
        favoriteStores: selectedStores,
        weeklyBudgetGoal: 60,
        subscription: {
          tier: chosenTier,
          billingCycle,
          status: 'active',
          startDate: new Date().toISOString().split('T')[0],
          renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
          pricePaid: chosenTier === 'free' ? 0 : billingCycle === 'annual' ? 39 : 4.99,
          autoRenew: chosenTier !== 'free',
        },
        createdAt: new Date().toISOString(),
      };
      onAuthSuccess(fallbackUser, t('auth.welcomeAccount', { name: firstName }));
      onClose();
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email) {
      setErrorMessage(t('auth.errEnterEmail'));
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || t('auth.errLogin'));
      }

      onAuthSuccess(data.user, data.message);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || t('auth.errLogin'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoSignIn = (user: UserProfile) => {
    onAuthSuccess(
      user,
      t('auth.signedInAs', {
        name: user.firstName,
        tier: user.subscription.tier === 'free' ? t('auth.freeTitle') : t('auth.memberClubBadge'),
      })
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="relative bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-stone-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header decoration */}
        <div className="bg-gradient-to-r from-emerald-700 via-emerald-800 to-teal-800 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Logo Économat"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-xl object-cover shadow-md border border-white/25 shrink-0"
            />
            <div>
              <h2 className="text-lg font-black tracking-tight flex items-center gap-2">
                {mode === 'register' ? t('auth.createTitle') : t('auth.loginTitle')}
              </h2>
              <p className="text-xs text-emerald-100">
                {mode === 'register' ? t('auth.createSub') : t('auth.loginSub')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
            aria-label={t('common.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-stone-200 bg-stone-50">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMessage(null);
            }}
            className={`flex-1 py-3 text-xs sm:text-sm font-bold text-center border-b-2 transition ${
              mode === 'register'
                ? 'border-emerald-600 text-emerald-800 bg-white'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            {t('auth.tabRegister')}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMessage(null);
            }}
            className={`flex-1 py-3 text-xs sm:text-sm font-bold text-center border-b-2 transition ${
              mode === 'login'
                ? 'border-emerald-600 text-emerald-800 bg-white'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            {t('auth.tabLogin')}
          </button>
        </div>

        {/* Quick Demo Access Bar */}
        <div className="px-6 pt-4 pb-1 flex flex-wrap items-center justify-between gap-2 text-xs bg-amber-50/70 border-b border-amber-200/60 text-amber-950">
          <span className="font-semibold flex items-center gap-1.5 text-[11px]">
            <Star className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
            {t('auth.demoAccess')}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleDemoSignIn(INITIAL_DEMO_USER)}
              className="px-2.5 py-1 rounded-md bg-white border border-amber-300 hover:bg-amber-100 font-bold text-amber-900 shadow-2xs transition text-[11px]"
            >
              Géraldine (Club ⭐)
            </button>
            <button
              type="button"
              onClick={() => handleDemoSignIn(DEMO_FREE_USER)}
              className="px-2.5 py-1 rounded-md bg-white border border-stone-300 hover:bg-stone-100 font-medium text-stone-700 shadow-2xs transition text-[11px]"
            >
              {t('auth.demoFree')}
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="p-6 max-h-[72vh] overflow-y-auto">
          {mode === 'register' ? (
            /* INSCRIPTION FORM */
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {t('profile.firstName')} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Camille"
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {t('profile.lastName')}
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Martin"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {t('auth.email')} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="camille.martin@email.com"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {t('auth.password')}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50"
                  />
                </div>
              </div>

              {/* Foyer & Zone géographique */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    {t('profile.city')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Lyon, London..."
                    className="w-full px-3 py-2 text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    {t('profile.postalCode')}
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    value={postalCode}
                    onChange={(e) => handlePostalChange(e.target.value)}
                    placeholder="75001 / 10001"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    {t('profile.household')}
                  </label>
                  <select
                    value={householdSize}
                    onChange={(e) => setHouseholdSize(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value={1}>{t('profile.hh1')}</option>
                    <option value={2}>{t('profile.hh2')}</option>
                    <option value={3}>{t('profile.hh3')}</option>
                    <option value={4}>{t('profile.hh4')}</option>
                    <option value={5}>{t('profile.hh5')}</option>
                  </select>
                </div>
              </div>

              {/* Enseignes favorites */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  {t('auth.regularStores')}
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableStores.map((s) => {
                    const isSelected = selectedStores.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleStore(s)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 border ${
                          isSelected
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                            : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100'
                        }`}
                      >
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                        <span>{s}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Choix de la formule dès l'inscription */}
              <div className="pt-2 border-t border-stone-200">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-black text-stone-900">
                    {t('auth.planLabel')}
                  </label>
                  <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    {t('auth.trialBadge')}
                  </span>
                </div>

                <div className="space-y-2">
                  {/* Option Club Premium */}
                  <div
                    onClick={() => setChosenTier('club_premium')}
                    className={`cursor-pointer p-3 rounded-xl border transition relative flex items-start justify-between ${
                      chosenTier === 'club_premium'
                        ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20'
                        : 'bg-stone-50 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5">
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            chosenTier === 'club_premium'
                              ? 'border-emerald-600 bg-emerald-600'
                              : 'border-stone-400 bg-white'
                          }`}
                        >
                          {chosenTier === 'club_premium' && (
                            <div className="w-1.5 h-1.5 rounded-full bg-white" />
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-xs text-stone-900">
                            Économat Club Premium
                          </span>
                          <span className="text-[10px] bg-emerald-600 text-white font-bold px-1.5 py-0.2 rounded">
                            {t('auth.recommended')}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-600 mt-0.5">
                          {t('auth.clubDesc')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <div className="text-xs font-black text-emerald-800">
                        {billingCycle === 'annual' ? formatFromEur(3.25) : formatFromEur(4.99)}/{t('profile.month')}
                      </div>
                      <div className="text-[10px] text-stone-500">
                        {billingCycle === 'annual' ? `${formatFromEur(39)} / ${t('profile.year')}` : t('auth.noCommitment')}
                      </div>
                    </div>
                  </div>

                  {/* Option Découverte Gratuite */}
                  <div
                    onClick={() => setChosenTier('free')}
                    className={`cursor-pointer p-3 rounded-xl border transition flex items-start justify-between ${
                      chosenTier === 'free'
                        ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20'
                        : 'bg-stone-50 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5">
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            chosenTier === 'free'
                              ? 'border-emerald-600 bg-emerald-600'
                              : 'border-stone-400 bg-white'
                          }`}
                        >
                          {chosenTier === 'free' && (
                            <div className="w-1.5 h-1.5 rounded-full bg-white" />
                          )}
                        </div>
                      </div>
                      <div>
                        <span className="font-bold text-xs text-stone-900">
                          {t('auth.freeTitle')}
                        </span>
                        <p className="text-[11px] text-stone-600 mt-0.5">
                          {t('auth.freeDesc')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-black text-stone-900">{formatFromEur(0)}</div>
                      <div className="text-[10px] text-stone-500">{t('auth.lifetime')}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-md transition flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    t('auth.creating')
                  ) : chosenTier === 'club_premium' ? (
                    <>
                      <span>{t('auth.ctaClub')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <span>{t('auth.ctaFree')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-center gap-4 text-[11px] text-stone-500 pt-1 flex-wrap">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {t('auth.noCommitment')}
                </span>
                <span>•</span>
                <span>{t('auth.cancelAnytime')}</span>
                <span>•</span>
                <span>{t('auth.gdpr')}</span>
              </div>
            </form>
          ) : (
            /* CONNEXION FORM */
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {t('auth.email')}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {t('auth.password')}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-stone-50/50"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-md transition flex items-center justify-center gap-2"
                >
                  {isLoading ? t('auth.loggingIn') : t('auth.submitLogin')}
                </button>
              </div>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMessage(null);
                  }}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline"
                >
                  {t('auth.noAccount')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

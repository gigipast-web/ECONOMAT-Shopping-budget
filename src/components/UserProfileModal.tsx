import React, { useState } from 'react';
import {
  X,
  User,
  Mail,
  MapPin,
  Users,
  CreditCard,
  LogOut,
  Save,
  CheckCircle2,
  Sparkles,
  ShoppingBag,
} from 'lucide-react';
import { UserProfile, StoreBrand } from '../types';
import { SUBSCRIPTION_PLANS } from '../data/subscriptionData';
import { getCountryConfig } from '../data/countries';
import { useI18n } from '../i18n/I18nContext';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onUpdateProfile: (updated: Partial<UserProfile>) => Promise<void>;
  onLogout: () => void;
  onNavigateToClub: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  onUpdateProfile,
  onLogout,
  onNavigateToClub,
}) => {
  const { countryCode, t, formatFromEur } = useI18n();
  const availableStores: StoreBrand[] = getCountryConfig(countryCode).popularChains.slice(0, 5);
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [city, setCity] = useState(user.city || '');
  const [postalCode, setPostalCode] = useState(user.postalCode || '');
  const [householdSize, setHouseholdSize] = useState(user.householdSize);
  const [favoriteStores, setFavoriteStores] = useState<StoreBrand[]>(
    user.favoriteStores || availableStores.slice(0, 2)
  );
  const [weeklyBudgetGoal, setWeeklyBudgetGoal] = useState(user.weeklyBudgetGoal || 60);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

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

  const currentPlan = SUBSCRIPTION_PLANS.find((p) => p.id === user.subscription.tier) || SUBSCRIPTION_PLANS[0];
  const isSubscribed = user.subscription.tier !== 'free';

  const toggleStore = (store: StoreBrand) => {
    setFavoriteStores((prev) =>
      prev.includes(store) ? prev.filter((s) => s !== store) : [...prev, store]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      await onUpdateProfile({
        firstName,
        lastName,
        city: city.trim(),
        postalCode: postalCode.trim(),
        householdSize,
        favoriteStores,
        weeklyBudgetGoal,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="relative bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-stone-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-stone-900 text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-600 flex items-center justify-center font-black text-xl text-white shadow-sm">
              {user.firstName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black tracking-tight">
                  {user.firstName} {user.lastName}
                </h2>
                {isSubscribed ? (
                  <span className="text-[10px] bg-yellow-400 text-stone-900 font-extrabold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Sparkles className="w-3 h-3 fill-stone-900" />
                    {t('profile.clubMember')}
                  </span>
                ) : (
                  <span className="text-[10px] bg-stone-700 text-stone-300 font-bold px-2 py-0.5 rounded-full">
                    {t('profile.freePlan')}
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-400">{user.email}</p>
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

        {/* Subscription summary card */}
        <div className="p-6 bg-stone-50 border-b border-stone-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                {t('profile.subStatus')}
              </div>
              <div className="text-base font-black text-stone-900 mt-0.5 flex items-center gap-2">
                <span>{currentPlan.name}</span>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.2 rounded-md">
                  {user.subscription.status === 'active' ? t('profile.active') : t('profile.cancelled')}
                </span>
              </div>
              {isSubscribed ? (
                <div className="text-xs text-stone-500 mt-1">
                  {t('profile.renewal')} <strong>{user.subscription.renewalDate}</strong> ({formatFromEur(user.subscription.pricePaid)} /{' '}
                  {user.subscription.billingCycle === 'annual' ? t('profile.year') : t('profile.month')})
                </div>
              ) : (
                <div className="text-xs text-stone-500 mt-1">
                  {t('profile.upgradeHint')}
                </div>
              )}
            </div>

            <button
              onClick={() => {
                onClose();
                onNavigateToClub();
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
            >
              {isSubscribed ? t('profile.manageClub') : t('profile.joinClub')}
            </button>
          </div>
        </div>

        {/* Profile Edit Form */}
        <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
          {saveSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{t('profile.saved')}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">{t('profile.firstName')}</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 bg-stone-50/40"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">{t('profile.lastName')}</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 bg-stone-50/40"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                {t('profile.city')}
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Ex : Lyon, Tokyo..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 bg-stone-50/40"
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
                placeholder="10001 / 75001"
                className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 bg-stone-50/40"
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
                className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 bg-white"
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
              {t('profile.favStores')}
            </label>
            <div className="flex flex-wrap gap-2">
              {availableStores.map((s) => {
                const isSelected = favoriteStores.includes(s);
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

          <div className="pt-4 border-t border-stone-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="flex items-center gap-1.5 text-xs text-red-600 hover:text-red-800 font-bold px-3 py-2 rounded-xl hover:bg-red-50 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>{t('profile.logout')}</span>
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-black text-white text-xs font-bold shadow-md transition"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? t('profile.saving') : t('profile.save')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

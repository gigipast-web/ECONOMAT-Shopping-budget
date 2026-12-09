import React, { useState } from 'react';
import {
  ShoppingBag,
  Flame,
  ChefHat,
  Package,
  MapPin,
  Sparkles,
  Sliders,
  CheckCircle2,
  User,
  Crown,
  LogIn,
  Languages,
} from 'lucide-react';
import { ActiveTab, UserProfile } from '../types';
import { CountryCode, getCountryConfig } from '../data/countries';
import { useI18n } from '../i18n/I18nContext';
import { AppLanguage, SUPPORTED_LANGUAGES } from '../i18n/translations';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  countryCode?: CountryCode;
  postalCode: string;
  detectedCity?: string;
  onOpenLocationModal: () => void;
  weeklyBudget: number;
  currentSpent: number;
  onUpdateBudget: (newBudget: number) => void;
  selectedRecipesCount: number;
  currentUser: UserProfile | null;
  onOpenAuthModal: (mode?: 'register' | 'login') => void;
  onOpenProfileModal: () => void;
  onOpenLogoModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  countryCode = 'FR',
  postalCode,
  detectedCity,
  onOpenLocationModal,
  weeklyBudget,
  currentSpent,
  onUpdateBudget,
  selectedRecipesCount,
  currentUser,
  onOpenAuthModal,
  onOpenProfileModal,
  onOpenLogoModal,
}) => {
  const countryCfg = getCountryConfig(countryCode);
  const { language, setLanguage, t, formatRawAmount } = useI18n();
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(weeklyBudget.toString());

  const handleBudgetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(budgetInput);
    if (!isNaN(val) && val > 0) {
      onUpdateBudget(val);
    }
    setIsEditingBudget(false);
  };

  const budgetRatio = Math.min(100, Math.round((currentSpent / weeklyBudget) * 100));
  const isClubMember = currentUser && currentUser.subscription.tier !== 'free';

  return (
    <header className="sticky top-0 z-30 bg-amber-50/80 backdrop-blur-md border-b border-amber-200/70 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-3 gap-3 border-b border-amber-200/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onOpenLogoModal}
                title="Voir et télécharger le logo Économat"
                className="rounded-xl hover:scale-105 transition focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer shrink-0"
              >
                <img
                  src="/pwa-192x192.png"
                  alt="Logo Économat"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-xl object-cover shadow-sm border border-emerald-700/20"
                />
              </button>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-extrabold text-xl tracking-tight text-stone-900">
                    ÉCONOMAT
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                    {t('brand.subtitle')}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold border border-amber-200/80">
                    {t('brand.byline')}
                  </span>
                </div>
                <p className="text-xs text-stone-500 hidden sm:block">
                  {t('brand.tagline')}
                </p>
              </div>
            </div>

            {/* Mobile Actions (Location + Language + PWA + Auth) */}
            <div className="md:hidden flex items-center gap-1.5">
              <PWAInstallButton variant="header" />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                aria-label={t('header.changeLanguage')}
                className="text-xs bg-stone-100 hover:bg-stone-200 px-1.5 py-1.5 rounded-lg text-stone-700 font-bold border border-stone-200"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag} {l.code.toUpperCase()}
                  </option>
                ))}
              </select>
              <button
                onClick={onOpenLocationModal}
                className="flex items-center gap-1 text-xs bg-stone-100 hover:bg-stone-200 px-2 py-1.5 rounded-lg text-stone-700 font-medium"
              >
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                <span>{countryCfg.flag} {detectedCity || postalCode || t('header.zone')}</span>
              </button>

              {currentUser ? (
                <button
                  onClick={onOpenProfileModal}
                  className="flex items-center gap-1.5 p-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-900"
                >
                  <div className="w-7 h-7 rounded-md bg-emerald-600 text-white font-black text-xs flex items-center justify-center">
                    {currentUser.firstName.charAt(0)}
                  </div>
                </button>
              ) : (
                <button
                  onClick={() => onOpenAuthModal('register')}
                  className="px-2.5 py-1 text-xs font-bold bg-emerald-600 text-white rounded-lg"
                >
                  {t('header.register')}
                </button>
              )}
            </div>
          </div>

          {/* Location & Language & Weekly Budget Widget + User & Subscription Controls */}
          <div className="flex items-center gap-2.5 justify-between md:justify-end flex-wrap">
            {/* Desktop Language Switcher */}
            <div
              className="hidden md:flex items-center gap-1 bg-stone-100 hover:bg-stone-200/80 transition px-2.5 py-1.5 rounded-lg border border-stone-200"
              title={t('header.changeLanguage')}
            >
              <Languages className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                aria-label={t('header.changeLanguage')}
                className="bg-transparent text-xs font-bold text-stone-800 focus:outline-none cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag} {l.nativeName}
                  </option>
                ))}
              </select>
            </div>

            {/* Desktop Location Badge */}
            <button
              onClick={onOpenLocationModal}
              id="header-location-btn"
              className="hidden md:flex items-center gap-2 text-xs bg-stone-100 hover:bg-stone-200 transition px-3 py-1.5 rounded-lg text-stone-700 border border-stone-200"
              title={t('header.changeLocation')}
            >
              <MapPin className="w-4 h-4 text-emerald-600" />
              <div>
                <div className="font-semibold text-stone-900 leading-tight">
                  {countryCfg.flag}{' '}
                  {detectedCity
                    ? postalCode
                      ? `${detectedCity} (${postalCode})`
                      : detectedCity
                    : postalCode
                    ? `${t('header.zone')} : ${postalCode}`
                    : t('header.zone')}
                </div>
                <div className="text-[11px] text-stone-500">
                  {countryCfg.popularChains.slice(0, 3).join(' • ')}…
                </div>
              </div>
              <Sliders className="w-3.5 h-3.5 text-stone-400 ml-1" />
            </button>

            {/* Weekly Budget Pill with quick edit */}
            <div className="bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 flex items-center gap-3">
              <div className="text-right">
                <div className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">
                  {t('header.weeklyBudget')}
                </div>
                {isEditingBudget ? (
                  <form onSubmit={handleBudgetSubmit} className="flex items-center gap-1">
                    <input
                      type="number"
                      value={budgetInput}
                      onChange={(e) => setBudgetInput(e.target.value)}
                      className="w-16 px-1 py-0.5 text-xs font-bold border border-emerald-500 rounded bg-white"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="text-emerald-700 hover:text-emerald-800 p-0.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  </form>
                ) : (
                  <div
                    onClick={() => setIsEditingBudget(true)}
                    className="cursor-pointer group flex items-center justify-end gap-1"
                    title="Cliquer pour modifier le budget hebdomadaire"
                  >
                    <span className="font-bold text-sm text-stone-900">
                      {currentSpent.toFixed(2)} {countryCfg.currencySymbol}
                    </span>
                    <span className="text-xs text-stone-500 group-hover:text-emerald-600">
                      / {weeklyBudget.toFixed(2)} {countryCfg.currencySymbol}
                    </span>
                  </div>
                )}
              </div>
              <div className="w-12 bg-stone-200 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    budgetRatio > 90 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${budgetRatio}%` }}
                />
              </div>
            </div>

            {/* USER & CLUB SUBSCRIPTION CONTROLS + PWA INSTALL */}
            <div className="hidden md:flex items-center gap-2">
              <PWAInstallButton variant="header" />
              {currentUser ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab('club')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                      isClubMember
                        ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 shadow-2xs'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                    }`}
                  >
                    <Crown className={`w-3.5 h-3.5 ${isClubMember ? 'text-amber-600 fill-amber-500' : 'text-emerald-600'}`} />
                    <span>{isClubMember ? t('header.clubActive') : t('header.joinClub')}</span>
                  </button>

                  <button
                    onClick={onOpenProfileModal}
                    id="header-user-profile-btn"
                    className="flex items-center gap-2 p-1.5 pr-3 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-200 transition text-stone-900"
                    title="Mon compte Économat"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-black text-xs flex items-center justify-center shadow-2xs">
                      {currentUser.firstName.charAt(0).toUpperCase()}
                    </div>
                    <div className="text-left">
                      <div className="text-xs font-bold leading-tight flex items-center gap-1">
                        <span>{currentUser.firstName}</span>
                      </div>
                      <div className="text-[10px] text-stone-500 leading-tight">
                        {isClubMember ? t('header.memberClub') : t('header.freeAccount')}
                      </div>
                    </div>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onOpenAuthModal('login')}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-stone-700 hover:text-stone-900 hover:bg-stone-100 transition flex items-center gap-1.5"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>{t('header.login')}</span>
                  </button>

                  <button
                    onClick={() => onOpenAuthModal('register')}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                    <span>{t('header.register')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Primary Navigation Tabs */}
        <nav className="flex space-x-1 sm:space-x-2 py-2 overflow-x-auto no-scrollbar items-center">
          <button
            id="tab-home"
            onClick={() => setActiveTab('home')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
              activeTab === 'home'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{t('nav.home')}</span>
          </button>

          <button
            id="tab-planner"
            onClick={() => setActiveTab('planner')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
              activeTab === 'planner'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <ChefHat className="w-4 h-4" />
            <span>{t('nav.planner', { amount: formatRawAmount(50) })}</span>
          </button>

          <button
            id="tab-comparator"
            onClick={() => setActiveTab('comparator')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition relative ${
              activeTab === 'comparator'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t('nav.comparator')}</span>
            {selectedRecipesCount > 0 && (
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  activeTab === 'comparator'
                    ? 'bg-white text-emerald-800'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {selectedRecipesCount}
              </span>
            )}
          </button>

          <button
            id="tab-stores-map"
            onClick={() => setActiveTab('stores_map')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
              activeTab === 'stores_map'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>{t('nav.storesMap')}</span>
          </button>

          <button
            id="tab-recipes"
            onClick={() => setActiveTab('recipes')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
              activeTab === 'recipes'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <ChefHat className="w-4 h-4" />
            <span>{t('nav.recipes')}</span>
          </button>

          <button
            id="tab-energy"
            onClick={() => setActiveTab('energy_cooking')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
              activeTab === 'energy_cooking'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>{t('nav.energy')}</span>
          </button>

          <button
            id="tab-pantry"
            onClick={() => setActiveTab('pantry')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
              activeTab === 'pantry'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>{t('nav.pantry')}</span>
          </button>

          {/* DEDICATED CLUB & ABONNEMENTS TAB */}
          <button
            id="tab-club"
            onClick={() => setActiveTab('club')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition ${
              activeTab === 'club'
                ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-stone-950 shadow-sm'
                : 'text-amber-700 hover:text-amber-900 hover:bg-amber-50'
            }`}
          >
            <Crown className="w-4 h-4 fill-amber-500 text-amber-700" />
            <span>{t('nav.club')}</span>
            {!isClubMember && (
              <span className="text-[10px] bg-yellow-300 text-stone-900 px-1.5 py-0.2 rounded font-extrabold">
                -35%
              </span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
};

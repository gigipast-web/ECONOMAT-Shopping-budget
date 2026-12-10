import React, { useState } from 'react';
import {
  ShoppingBag,
  Flame,
  ChefHat,
  Package,
  MapPin,
  Sliders,
  CheckCircle2,
  Crown,
  LogIn,
  Languages,
  Home,
  UtensilsCrossed,
  LayoutGrid,
  X,
  Shield,
  Download,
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
  const { language, setLanguage, t, formatRawAmount, rateFromEur } = useI18n();
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(weeklyBudget.toString());
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  const handleBudgetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(budgetInput);
    if (!isNaN(val) && val > 0) {
      onUpdateBudget(val);
    }
    setIsEditingBudget(false);
  };

  const convertedSpent = currentSpent * rateFromEur;
  const budgetRatio = Math.min(100, Math.round((convertedSpent / weeklyBudget) * 100));
  const isClubMember = currentUser && currentUser.subscription.tier !== 'free';

  const activeScreenTitle: Record<ActiveTab, string> = {
    home: 'Économat',
    planner: t('nav.planner', { amount: formatRawAmount(50) }),
    comparator: t('nav.comparator'),
    stores_map: t('nav.storesMap'),
    recipes: t('nav.recipes'),
    energy_cooking: t('nav.energy'),
    pantry: t('nav.pantry'),
    club: t('nav.club'),
  };

  const navItems: Array<{
    id: ActiveTab;
    domId: string;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
    isClub?: boolean;
  }> = [
    {
      id: 'home',
      domId: 'tab-home',
      label: t('nav.home'),
      icon: <Home className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'planner',
      domId: 'tab-planner',
      label: t('nav.planner', { amount: formatRawAmount(50) }),
      icon: <ChefHat className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'comparator',
      domId: 'tab-comparator',
      label: t('nav.comparator'),
      icon: <ShoppingBag className="w-4 h-4 shrink-0" />,
      badge: selectedRecipesCount > 0 ? selectedRecipesCount : undefined,
    },
    {
      id: 'stores_map',
      domId: 'tab-stores-map',
      label: t('nav.storesMap'),
      icon: <MapPin className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'recipes',
      domId: 'tab-recipes',
      label: t('nav.recipes'),
      icon: <UtensilsCrossed className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'energy_cooking',
      domId: 'tab-energy',
      label: t('nav.energy'),
      icon: <Flame className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'pantry',
      domId: 'tab-pantry',
      label: t('nav.pantry'),
      icon: <Package className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'club',
      domId: 'tab-club',
      label: t('nav.club'),
      icon: <Crown className="w-4 h-4 shrink-0 text-amber-500" />,
      badge: !isClubMember ? '-35%' : undefined,
      isClub: true,
    },
  ];

  const isSecondaryMobileTabActive =
    activeTab === 'recipes' ||
    activeTab === 'energy_cooking' ||
    activeTab === 'pantry' ||
    activeTab === 'club';

  const zoneLabel = detectedCity
    ? postalCode
      ? `${detectedCity} (${postalCode})`
      : detectedCity
    : postalCode || t('header.zone');

  const navigateTo = (tab: ActiveTab) => {
    setActiveTab(tab);
    setIsMobileDrawerOpen(false);
  };

  return (
    <>
      {/* DESKTOP APP SIDEBAR (replaces website top navbar on >= lg) */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 bg-white/95 backdrop-blur-xl border-r border-amber-200/70 z-30 shadow-xs">
        {/* App Brand Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-stone-100 shrink-0">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex items-center gap-2.5 text-left focus:outline-none group"
          >
            <img
              src="/pwa-192x192.png"
              alt="Logo Économat"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover shadow-2xs border border-emerald-700/20 shrink-0"
            />
            <div className="leading-none">
              <span className="font-extrabold text-base tracking-tight text-stone-900 block">
                Économat
              </span>
              <span className="text-[11px] text-stone-500 font-medium">
                {t('brand.subtitle')}
              </span>
            </div>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={item.domId}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition ${
                  isActive
                    ? item.isClub
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-stone-950 shadow-xs font-bold'
                      : 'bg-emerald-600 text-white shadow-xs'
                    : item.isClub
                    ? 'text-amber-800 hover:bg-amber-50'
                    : 'text-stone-700 hover:text-stone-950 hover:bg-stone-100/90'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md font-extrabold tabular-nums shrink-0 ${
                      isActive
                        ? 'bg-white/90 text-emerald-900'
                        : item.isClub
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom App Controls (Install, Account, Language, Privacy) */}
        <div className="p-3 border-t border-stone-100 bg-stone-50/70 space-y-2.5 shrink-0">
          <PWAInstallButton variant="header" className="w-full justify-center" />

          {currentUser ? (
            <button
              type="button"
              onClick={onOpenProfileModal}
              id="header-user-profile-btn"
              className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-white hover:bg-stone-100 border border-stone-200/80 transition text-left"
              title="Mon compte Économat"
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                {currentUser.firstName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-stone-900 truncate">
                  {currentUser.firstName}
                </div>
                <div className="text-[11px] text-stone-500 truncate">
                  {isClubMember ? t('header.memberClub') : t('header.freeAccount')}
                </div>
              </div>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onOpenAuthModal('login')}
                className="px-2.5 py-2 rounded-xl text-xs font-bold text-stone-700 bg-white border border-stone-200 hover:bg-stone-100 transition flex items-center justify-center gap-1"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t('header.login')}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAuthModal('register')}
                className="px-2.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition text-center"
              >
                {t('header.register')}
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-stone-500">
            <div className="flex items-center gap-1">
              <Languages className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                aria-label={t('header.changeLanguage')}
                className="bg-transparent font-semibold text-stone-700 focus:outline-none cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag} {l.code.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              {onOpenLogoModal && (
                <button
                  type="button"
                  onClick={onOpenLogoModal}
                  className="hover:text-emerald-700 transition"
                >
                  Logo
                </button>
              )}
              <a href="/privacy-policy" className="hover:text-emerald-700 transition">
                {t('footer.privacy')}
              </a>
            </div>
          </div>
        </div>
      </aside>

      {/* COMPACT APP TOP BAR (Single 56px bar — zero website marketing banner) */}
      <header className="sticky top-0 z-20 lg:pl-64 bg-white/85 backdrop-blur-md border-b border-amber-200/60">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2">
          {/* Left: App icon on mobile + active view title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="lg:hidden rounded-lg focus:outline-none shrink-0"
              aria-label="Accueil Économat"
            >
              <img
                src="/pwa-192x192.png"
                alt="Économat"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-lg object-cover border border-emerald-700/20"
              />
            </button>
            <h1 className="font-extrabold text-sm sm:text-base text-stone-900 truncate">
              {activeScreenTitle[activeTab]}
            </h1>
          </div>

          {/* Right: Compact native app utility controls (Zone, Budget, Mobile Account) */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenLocationModal}
              id="header-location-btn"
              className="flex items-center gap-1.5 text-xs bg-stone-100 hover:bg-stone-200/90 transition px-2.5 py-1.5 rounded-lg text-stone-800 border border-stone-200/80 font-semibold max-w-[165px] sm:max-w-none"
              title={t('header.changeLocation')}
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">
                {countryCfg.flag} {zoneLabel}
              </span>
              <Sliders className="w-3 h-3 text-stone-400 hidden sm:inline shrink-0" />
            </button>

            {/* Compact Weekly Budget Widget */}
            <div className="hidden sm:flex items-center gap-2 bg-stone-100/80 border border-stone-200/80 rounded-lg px-2.5 py-1">
              {isEditingBudget ? (
                <form onSubmit={handleBudgetSubmit} className="flex items-center gap-1">
                  <input
                    type="number"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    className="w-14 px-1.5 py-0.5 text-xs font-bold border border-emerald-500 rounded bg-white"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="text-emerald-700 hover:text-emerald-800"
                    aria-label="Valider budget"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setBudgetInput(weeklyBudget.toString());
                    setIsEditingBudget(true);
                  }}
                  className="flex items-center gap-1.5 text-xs tabular-nums"
                  title="Modifier le budget hebdomadaire"
                >
                  <span className="font-bold text-stone-900">
                    {formatRawAmount(Math.round(convertedSpent))} / {formatRawAmount(weeklyBudget)}
                  </span>
                  <span className="w-8 bg-stone-200 h-1.5 rounded-full overflow-hidden hidden md:inline-block">
                    <span
                      className={`block h-full ${
                        budgetRatio > 90 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${budgetRatio}%` }}
                    />
                  </span>
                </button>
              )}
            </div>

            {/* Mobile User Button */}
            <div className="lg:hidden flex items-center">
              {currentUser ? (
                <button
                  type="button"
                  onClick={onOpenProfileModal}
                  className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-black text-xs flex items-center justify-center shadow-2xs"
                  aria-label="Mon compte"
                >
                  {currentUser.firstName.charAt(0).toUpperCase()}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenAuthModal('register')}
                  className="px-2.5 py-1.5 text-xs font-bold bg-emerald-600 text-white rounded-lg"
                >
                  {t('header.register')}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* MOBILE NATIVE BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Navigation principale"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-stone-200/90 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
              activeTab === 'home' && !isMobileDrawerOpen
                ? 'text-emerald-700'
                : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>{t('nav.mobileHome')}</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('planner')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
              activeTab === 'planner' && !isMobileDrawerOpen
                ? 'text-emerald-700'
                : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            <ChefHat className="w-5 h-5" />
            <span>{t('nav.mobileMenus')}</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('comparator')}
            className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
              activeTab === 'comparator' && !isMobileDrawerOpen
                ? 'text-emerald-700'
                : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5" />
              {selectedRecipesCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {selectedRecipesCount}
                </span>
              )}
            </div>
            <span>{t('nav.mobileShopping')}</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('stores_map')}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
              activeTab === 'stores_map' && !isMobileDrawerOpen
                ? 'text-emerald-700'
                : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            <MapPin className="w-5 h-5" />
            <span>{t('nav.mobileStores')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsMobileDrawerOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
              isMobileDrawerOpen || isSecondaryMobileTabActive
                ? 'text-emerald-700'
                : 'text-stone-500 hover:text-stone-900'
            }`}
          >
            <LayoutGrid className="w-5 h-5" />
            <span>{t('nav.mobileMore')}</span>
          </button>
        </div>
      </nav>

      {/* MOBILE "PLUS" APP SHEET */}
      {isMobileDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-30 bg-stone-900/40 backdrop-blur-xs"
          onClick={() => setIsMobileDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-16 inset-x-0 bg-white rounded-t-3xl border-t border-stone-200 shadow-2xl p-5 space-y-4 max-h-[80vh] overflow-y-auto pb-6"
          >
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <span className="font-extrabold text-sm text-stone-900">
                {t('nav.toolsAndSettings')}
              </span>
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                className="p-1.5 rounded-lg bg-stone-100 text-stone-600"
                aria-label={t('common.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => navigateTo('recipes')}
                className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 text-xs font-bold transition ${
                  activeTab === 'recipes'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                    : 'bg-stone-50 border-stone-200 text-stone-800'
                }`}
              >
                <UtensilsCrossed className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{t('nav.recipes')}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('pantry')}
                className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 text-xs font-bold transition ${
                  activeTab === 'pantry'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                    : 'bg-stone-50 border-stone-200 text-stone-800'
                }`}
              >
                <Package className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{t('nav.pantry')}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('energy_cooking')}
                className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 text-xs font-bold transition ${
                  activeTab === 'energy_cooking'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                    : 'bg-stone-50 border-stone-200 text-stone-800'
                }`}
              >
                <Flame className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{t('nav.energy')}</span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('club')}
                className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 text-xs font-bold transition ${
                  activeTab === 'club'
                    ? 'bg-amber-100 border-amber-400 text-stone-900'
                    : 'bg-amber-50/70 border-amber-200 text-amber-900'
                }`}
              >
                <Crown className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{t('nav.club')}</span>
              </button>
            </div>

            <div className="pt-2 border-t border-stone-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-stone-700 flex items-center gap-1.5">
                  <Languages className="w-4 h-4 text-emerald-600" />
                  {t('nav.languageLabel')}
                </span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                  aria-label={t('header.changeLanguage')}
                  className="bg-stone-100 border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-stone-800"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.flag} {l.nativeName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <PWAInstallButton variant="header" />
                <div className="flex items-center gap-3 text-xs text-stone-500">
                  {onOpenLogoModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileDrawerOpen(false);
                        onOpenLogoModal();
                      }}
                      className="flex items-center gap-1 hover:text-emerald-700 font-medium"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Logo
                    </button>
                  )}
                  <a
                    href="/privacy-policy"
                    className="flex items-center gap-1 hover:text-emerald-700 font-medium"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    {t('footer.privacy')}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

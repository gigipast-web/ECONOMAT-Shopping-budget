import React from 'react';
import {
  Sparkles,
  ShoppingBag,
  ChefHat,
  Flame,
  Package,
  ArrowRight,
  TrendingDown,
  ShieldCheck,
  Zap,
  Store,
  Layers,
  Crown,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { ActiveTab, PantryItem, Recipe, UserEnergySettings, UserProfile } from '../types';
import { useI18n } from '../i18n/I18nContext';
import { PWAInstallButton } from './PWAInstallButton';
import heroBotanicalVeggies from '../assets/images/hero_botanical_veggies_1796327249719.jpg';

interface HomeDashboardProps {
  onNavigate: (tab: ActiveTab) => void;
  recipes: Recipe[];
  pantryItems: PantryItem[];
  postalCode: string;
  weeklyBudget: number;
  energySettings: UserEnergySettings;
  onSelectRecipeForDetail: (recipe: Recipe) => void;
  onToggleBasket: (recipeId: string) => void;
  selectedRecipeIds: string[];
  currentUser?: UserProfile | null;
  onOpenAuthModal?: (mode: 'register' | 'login') => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  onNavigate,
  recipes,
  pantryItems,
  postalCode,
  weeklyBudget,
  onSelectRecipeForDetail,
  onToggleBasket,
  selectedRecipeIds,
  currentUser,
}) => {
  const { t, formatRawAmount, formatFromEur } = useI18n();
  const isClubMember = currentUser && currentUser.subscription.tier !== 'free';
  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <div className="relative overflow-hidden bg-emerald-950 text-white rounded-3xl p-6 sm:p-10 shadow-xl border border-emerald-700/40">
        {/* Botanical flowers & fresh market vegetables artwork */}
        <img
          src={heroBotanicalVeggies}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-emerald-950/90 via-emerald-950/75 to-emerald-950/55 sm:bg-gradient-to-r sm:from-emerald-950/95 sm:via-emerald-900/75 sm:to-emerald-950/15 pointer-events-none"
        />

        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-100 text-xs font-semibold backdrop-blur-xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            {t('home.heroBadge')}
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight drop-shadow-xs">
            {t('home.heroTitle1')}{' '}
            <span className="text-amber-300">{t('home.heroTitle2')}</span>
          </h1>

          <p className="text-sm sm:text-base text-emerald-50/95 leading-relaxed max-w-xl drop-shadow-2xs">
            {t('home.heroDesc')}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => onNavigate('planner')}
              className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-extrabold text-xs sm:text-sm shadow-sm flex items-center gap-2 transition"
            >
              <ChefHat className="w-4 h-4" />
              {t('home.ctaPlanner', { amount: formatRawAmount(50) })}
            </button>

            <button
              onClick={() => onNavigate('comparator')}
              className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm border border-white/30 flex items-center gap-2 transition backdrop-blur-xs"
            >
              <ShoppingBag className="w-4 h-4" />
              {t('home.ctaComparator')}
            </button>

            <button
              onClick={() => onNavigate('stores_map')}
              className="px-5 py-3 rounded-xl bg-emerald-950/60 hover:bg-emerald-950/80 text-amber-200 font-bold text-xs sm:text-sm border border-amber-300/35 flex items-center gap-2 transition backdrop-blur-xs"
            >
              <MapPin className="w-4 h-4 text-amber-300" />
              {t('home.ctaMap', { postalCode: currentUser?.city || postalCode || 'ma zone' })}
            </button>
          </div>
        </div>
      </div>

      {/* 3 Core Value Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Pillar 1 */}
        <div
          onClick={() => onNavigate('planner')}
          className="cursor-pointer bg-white/90 backdrop-blur-sm rounded-2xl p-6 border border-amber-200/70 hover:border-emerald-400 hover:shadow-md transition space-y-3 group shadow-xs"
        >
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:scale-110 transition">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="font-extrabold text-base text-stone-900 group-hover:text-emerald-700 transition">
            {t('home.pillar1Title')}
          </h3>
          <p className="text-xs text-stone-500 leading-relaxed">
            {t('home.pillar1Desc')}
          </p>
          <div className="text-xs font-bold text-emerald-700 flex items-center gap-1 pt-1">
            {t('home.pillar1Cta')} <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Pillar 2 */}
        <div
          onClick={() => onNavigate('comparator')}
          className="cursor-pointer bg-white/90 backdrop-blur-sm rounded-2xl p-6 border border-amber-200/70 hover:border-amber-400 hover:shadow-md transition space-y-3 group shadow-xs"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center group-hover:scale-110 transition">
            <Store className="w-6 h-6" />
          </div>
          <h3 className="font-extrabold text-base text-stone-900 group-hover:text-emerald-700 transition">
            {t('home.pillar2Title')}
          </h3>
          <p className="text-xs text-stone-500 leading-relaxed">
            {t('home.pillar2Desc')}
          </p>
          <div className="text-xs font-bold text-emerald-700 flex items-center gap-1 pt-1">
            {t('home.pillar2Cta', { postalCode: currentUser?.city || postalCode || 'ma zone' })} <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Pillar 3 */}
        <div
          onClick={() => onNavigate('energy_cooking')}
          className="cursor-pointer bg-white/90 backdrop-blur-sm rounded-2xl p-6 border border-amber-200/70 hover:border-orange-400 hover:shadow-md transition space-y-3 group shadow-xs"
        >
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-700 flex items-center justify-center group-hover:scale-110 transition">
            <Flame className="w-6 h-6" />
          </div>
          <h3 className="font-extrabold text-base text-stone-900 group-hover:text-emerald-700 transition">
            {t('home.pillar3Title')}
          </h3>
          <p className="text-xs text-stone-500 leading-relaxed">
            {t('home.pillar3Desc')}
          </p>
          <div className="text-xs font-bold text-emerald-700 flex items-center gap-1 pt-1">
            {t('home.pillar3Cta')} <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* Snapshot widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white/85 backdrop-blur-sm border border-amber-200/70 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-700">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl font-black text-stone-900">
              {t('home.pantryCount', { count: pantryItems.length })}
            </div>
            <div className="text-xs text-stone-500">
              {t('home.pantrySub')}
            </div>
          </div>
        </div>

        <div className="bg-white/85 backdrop-blur-sm border border-amber-200/70 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200/70 flex items-center justify-center text-amber-600">
            <TrendingDown className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl font-black text-stone-900">
              {t('home.savingsStat')}
            </div>
            <div className="text-xs text-stone-500">
              {t('home.savingsSub')}
            </div>
          </div>
        </div>

        <div className="bg-white/85 backdrop-blur-sm border border-amber-200/70 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-200/70 flex items-center justify-center text-orange-600">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xl font-black text-stone-900">
              {t('home.openDataTitle')}
            </div>
            <div className="text-xs text-stone-500">
              {t('home.openDataSub')}
            </div>
          </div>
        </div>
      </div>

      {/* Club Économat Membership Feature Card */}
      <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-amber-50 via-yellow-50/70 to-emerald-50 border-2 border-amber-300 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-950 font-black text-[11px] uppercase tracking-wider flex items-center gap-1">
              <Crown className="w-3.5 h-3.5 text-amber-700 fill-amber-600" />
              {t('nav.club')}
            </span>
            <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
              {t('home.clubTrial')}
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl font-black text-stone-900">
            {isClubMember
              ? t('home.clubWelcome', { name: currentUser?.firstName || '' })
              : t('home.clubHeadline', { amount: formatFromEur(85) })}
          </h3>

          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            {isClubMember ? t('home.clubDescMember') : t('home.clubDescFree')}
          </p>

          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-stone-700 pt-1">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {t('home.clubBenefit1')}
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {t('home.clubBenefit2')}
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {t('home.clubBenefit3', { amount: formatFromEur(3.25) })}
            </span>
          </div>
        </div>

        <div className="shrink-0 w-full md:w-auto flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => onNavigate('club')}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-black text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2"
          >
            <span>{isClubMember ? t('home.clubBtnManage') : t('home.clubBtnDiscover')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* PWA Install Banner */}
      <PWAInstallButton variant="banner" />

      {/* Featured Starter Recipes */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-stone-900">
              {t('home.featuredTitle')}
            </h2>
          </div>
          <button
            onClick={() => onNavigate('recipes')}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
          >
            {t('home.featuredViewAll')} ({recipes.length}) →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {recipes.slice(0, 3).map((recipe) => {
            const isSelected = selectedRecipeIds.includes(recipe.id);

            return (
              <div
                key={recipe.id}
                className="bg-white/95 rounded-2xl border border-amber-200/70 overflow-hidden hover:border-emerald-400 hover:shadow-md transition flex flex-col justify-between shadow-xs group"
              >
                <div
                  onClick={() => onSelectRecipeForDetail(recipe)}
                  className="cursor-pointer"
                >
                  <div className="relative h-48 overflow-hidden bg-stone-100">
                    <img
                      src={recipe.imageUrl}
                      alt={recipe.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                    <span className="absolute top-3 left-3 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-xs text-stone-900 shadow-xs">
                      {recipe.category}
                    </span>
                  </div>
                  <div className="p-4 space-y-1">
                    <h3 className="font-bold text-sm text-stone-900 group-hover:text-emerald-700 transition line-clamp-1">
                      {recipe.title}
                    </h3>
                    <p className="text-xs text-stone-500 line-clamp-2">
                      {recipe.description}
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-0 flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-700">
                    {recipe.servings} pers • {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min
                  </span>

                  <button
                    onClick={() => onToggleBasket(recipe.id)}
                    className={`text-xs px-3 py-1.5 rounded-xl font-bold transition ${
                      isSelected
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-stone-900 hover:bg-stone-800 text-white'
                    }`}
                  >
                    {isSelected ? t('recipes.inBasket') : `+ ${t('recipes.addToBasket')}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

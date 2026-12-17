import React, { useState, useEffect } from 'react';
import {
  ActiveTab,
  PantryItem,
  Recipe,
  StoreInfo,
  UserEnergySettings,
  PantryDeductionSummary,
  UserProfile,
  SubscriptionTier,
} from './types';
import {
  DEFAULT_ENERGY_SETTINGS,
  INITIAL_PANTRY_ITEMS,
  INITIAL_RECIPES,
  INITIAL_STORES,
} from './data/initialData';
import { INITIAL_DEMO_USER } from './data/subscriptionData';
import { deductRecipeIngredientsFromPantry, buildCountryFallbackStores } from './utils/calculator';
import { Header } from './components/Header';
import { HomeDashboard } from './components/HomeDashboard';
import { BudgetMenuGenerator } from './components/BudgetMenuGenerator';
import { ShoppingComparator } from './components/ShoppingComparator';
import { RecipeList } from './components/RecipeList';
import { CookingEnergyCalculator } from './components/CookingEnergyCalculator';
import { PantryManager } from './components/PantryManager';
import { RecipeDetailModal } from './components/RecipeDetailModal';
import { RecipeImportModal } from './components/RecipeImportModal';
import { LocationModal } from './components/LocationModal';
import { AuthModal } from './components/AuthModal';
import { UserProfileModal } from './components/UserProfileModal';
import { SubscriptionClubView } from './components/SubscriptionClubView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { LogoDownloadModal } from './components/LogoDownloadModal';
import { MapsProvider } from './components/MapsProvider';
import { NearbyStoresMapView } from './components/NearbyStoresMapView';
import { LatLngPoint, useNearbyStores } from './hooks/useNearbyStores';
import { CountryCode, SUPPORTED_COUNTRIES, getCountryConfig } from './data/countries';
import { I18nProvider, normalizeAppLanguage, useI18n } from './i18n/I18nContext';
import { SUPPORTED_LANGUAGES } from './i18n/translations';
import { Utensils, X, Sparkles } from 'lucide-react';

function getInitialUser(): UserProfile | null {
  const saved = localStorage.getItem('economat_user');
  if (!saved) return INITIAL_DEMO_USER;
  try {
    const parsed: UserProfile = JSON.parse(saved);
    if (parsed.id === 'usr_geraldine' && parsed.postalCode === '75015' && !parsed.city) {
      return { ...parsed, postalCode: '', city: '' };
    }
    return parsed;
  } catch {
    return INITIAL_DEMO_USER;
  }
}

const PATH_TO_TAB: Record<string, ActiveTab> = {
  home: 'home',
  accueil: 'home',
  planner: 'planner',
  menu: 'planner',
  menus: 'planner',
  comparator: 'comparator',
  comparateur: 'comparator',
  panier: 'comparator',
  stores_map: 'stores_map',
  stores: 'stores_map',
  carte: 'stores_map',
  magasins: 'stores_map',
  recipes: 'recipes',
  recettes: 'recipes',
  pantry: 'pantry',
  placard: 'pantry',
  stocks: 'pantry',
  energy_cooking: 'energy_cooking',
  energy: 'energy_cooking',
  energie: 'energy_cooking',
  cuisson: 'energy_cooking',
  club: 'club',
};

function resolveDeepLinkFromLocation(): { tab: ActiveTab; recipeId: string | null } {
  const url = new URL(window.location.href);
  const queryTab = url.searchParams.get('tab')?.toLowerCase();
  const queryRecipe = url.searchParams.get('recipe') || url.searchParams.get('recette');

  const pathSegments = url.pathname
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase()
    .split('/')
    .filter(Boolean);

  const hashClean = url.hash.replace(/^#\/?/, '').toLowerCase();
  const hashTab = hashClean.startsWith('tab=') ? hashClean.slice(4) : hashClean;

  const resolvedTab =
    (queryTab && PATH_TO_TAB[queryTab]) ||
    (pathSegments[0] && PATH_TO_TAB[pathSegments[0]]) ||
    (hashTab && PATH_TO_TAB[hashTab]) ||
    (queryRecipe ? 'recipes' : 'home');

  const pathRecipeId =
    (pathSegments[0] === 'recettes' || pathSegments[0] === 'recipes') && pathSegments[1]
      ? pathSegments[1]
      : null;

  return {
    tab: resolvedTab,
    recipeId: queryRecipe || pathRecipeId,
  };
}

function EconomatAppContent() {
  const { countryCode, setCountryCode, setLanguage, t } = useI18n();
  // Authentication & Subscription State (initialized first so active zone uses registration city)
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(getInitialUser);
  // Navigation & State (supports PWA shortcut URLs & path/query deep links)
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => resolveDeepLinkFromLocation().tab);
  const [postalCode, setPostalCode] = useState<string>(
    () => getInitialUser()?.postalCode || (countryCode !== 'FR' ? getCountryConfig(countryCode).presets[0]?.code || '' : '')
  );
  const [detectedCity, setDetectedCity] = useState<string>(
    () => getInitialUser()?.city || (countryCode !== 'FR' ? getCountryConfig(countryCode).presets[0]?.label || '' : '')
  );
  const [mapCenter, setMapCenter] = useState<LatLngPoint>(() => {
    const preset = getCountryConfig(countryCode).presets[0];
    return preset ? { lat: preset.lat, lng: preset.lng } : { lat: 46.603354, lng: 1.888334 };
  });
  const [searchRadiusMeters, setSearchRadiusMeters] = useState<number>(20000);
  const [weeklyBudget, setWeeklyBudget] = useState<number>(60);
  const [stores, setStores] = useState<StoreInfo[]>(() =>
    countryCode === 'FR' ? INITIAL_STORES : buildCountryFallbackStores(countryCode)
  );
  const [allDetectedStores, setAllDetectedStores] = useState<StoreInfo[]>([]);
  const [isLogoModalOpen, setIsLogoModalOpen] = useState<boolean>(false);
  const [energySettings, setEnergySettings] = useState<UserEnergySettings>(() => {
    const saved = localStorage.getItem('economat_energy_settings');
    if (!saved) return DEFAULT_ENERGY_SETTINGS;
    try {
      return { ...DEFAULT_ENERGY_SETTINGS, ...JSON.parse(saved) };
    } catch {
      return DEFAULT_ENERGY_SETTINGS;
    }
  });

  const {
    isDetecting,
    error: detectionError,
    detectByPostalCode,
    detectByCoordinates,
  } = useNearbyStores();

  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'register' | 'login'>('register');
  const [authTierChoice, setAuthTierChoice] = useState<SubscriptionTier>('club_premium');
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Recipes & Pantry State
  const [recipes, setRecipes] = useState<Recipe[]>(() => {
    const saved = localStorage.getItem('economat_recipes');
    if (!saved) return INITIAL_RECIPES;
    try {
      const parsed: Recipe[] = JSON.parse(saved);
      const synced = parsed.map((rec) => {
        const freshMatch = INITIAL_RECIPES.find((init) => init.id === rec.id);
        if (freshMatch) {
          return { ...rec, imageUrl: freshMatch.imageUrl };
        }
        return rec;
      });
      const existingIds = new Set(synced.map((r) => r.id));
      const missingDefaults = INITIAL_RECIPES.filter((init) => !existingIds.has(init.id));
      return [...synced, ...missingDefaults];
    } catch {
      return INITIAL_RECIPES;
    }
  });

  const [pantryItems, setPantryItems] = useState<PantryItem[]>(() => {
    const saved = localStorage.getItem('economat_pantry');
    return saved ? JSON.parse(saved) : INITIAL_PANTRY_ITEMS;
  });

  // Selected recipes in comparator basket (starts empty until user adds recipes or generates a menu)
  const [selectedRecipeIds, setSelectedRecipeIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('economat_selected_recipes');
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Modals state
  const [activeRecipeForDetail, setActiveRecipeForDetail] = useState<Recipe | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState<boolean>(false);
  const [deductionNotice, setDeductionNotice] = useState<PantryDeductionSummary | null>(null);

  // Sync user state with localStorage & global preferences (including registration city/postalCode)
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('economat_user', JSON.stringify(currentUser));
      if (currentUser.city !== undefined && currentUser.city !== detectedCity && currentUser.city.trim()) {
        setDetectedCity(currentUser.city.trim());
      }
      if (currentUser.postalCode && currentUser.postalCode !== postalCode) {
        setPostalCode(currentUser.postalCode);
      }
      if (currentUser.weeklyBudgetGoal && currentUser.weeklyBudgetGoal !== weeklyBudget) {
        setWeeklyBudget(currentUser.weeklyBudgetGoal);
      }
    } else {
      localStorage.removeItem('economat_user');
    }
  }, [currentUser]);

  // Automatically geocode user's registration postal code (or active non-FR country preset) on initial load
  useEffect(() => {
    const userPostal = currentUser?.postalCode?.trim();
    const userCity = currentUser?.city?.trim();
    const targetPostal = userPostal || (countryCode !== 'FR' ? getCountryConfig(countryCode).presets[0]?.code || '' : '');
    if (!targetPostal) return;
    let cancelled = false;
    detectByPostalCode(targetPostal, searchRadiusMeters, countryCode).then((res) => {
      if (cancelled || !res) return;
      setPostalCode(res.postalCode);
      setDetectedCity(userPostal ? userCity || res.city : res.city);
      setMapCenter(res.center);
      setAllDetectedStores(res.allDetectedStores);
      setStores(res.brandBestStores);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save recipes & pantry to localStorage
  useEffect(() => {
    localStorage.setItem('economat_recipes', JSON.stringify(recipes));
  }, [recipes]);

  useEffect(() => {
    localStorage.setItem('economat_pantry', JSON.stringify(pantryItems));
  }, [pantryItems]);

  useEffect(() => {
    localStorage.setItem('economat_energy_settings', JSON.stringify(energySettings));
  }, [energySettings]);

  useEffect(() => {
    localStorage.setItem('economat_selected_recipes', JSON.stringify(selectedRecipeIds));
  }, [selectedRecipeIds]);

  // Open recipe modal automatically if deep-linked via ?recipe=... or /recettes/<id>
  useEffect(() => {
    const { recipeId } = resolveDeepLinkFromLocation();
    if (recipeId) {
      const matched = recipes.find((r) => r.id.toLowerCase() === recipeId.toLowerCase());
      if (matched) {
        setActiveRecipeForDetail(matched);
      }
    }

    const handlePopState = () => {
      const next = resolveDeepLinkFromLocation();
      setActiveTab(next.tab);
      if (next.recipeId) {
        const matched = recipes.find((r) => r.id.toLowerCase() === next.recipeId!.toLowerCase());
        setActiveRecipeForDetail(matched || null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Keep browser URL synchronized with active tab & recipe for shareable deep links
  useEffect(() => {
    const currentUrl = new URL(window.location.href);
    const currentTabParam = currentUrl.searchParams.get('tab');
    const desiredTabParam = activeTab === 'home' ? null : activeTab;
    const currentRecipeParam = currentUrl.searchParams.get('recipe');
    const desiredRecipeParam =
      activeRecipeForDetail && activeTab === 'recipes' ? activeRecipeForDetail.id : null;

    if (
      currentTabParam !== desiredTabParam ||
      currentRecipeParam !== desiredRecipeParam ||
      currentUrl.pathname !== '/'
    ) {
      const nextUrl = new URL(window.location.origin + '/');
      if (desiredTabParam) {
        nextUrl.searchParams.set('tab', desiredTabParam);
      }
      if (desiredRecipeParam) {
        nextUrl.searchParams.set('recipe', desiredRecipeParam);
      }
      window.history.replaceState(null, '', nextUrl.pathname + nextUrl.search);
    }
  }, [activeTab, activeRecipeForDetail]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 4000);
  };

  const handleSelectCountry = (nextCountry: CountryCode) => {
    setCountryCode(nextCountry);
    const nextCfg = getCountryConfig(nextCountry);
    const nextLang = normalizeAppLanguage(nextCfg.language);
    setLanguage(nextLang);
    const preset = nextCfg.presets[0];
    if (preset) {
      setPostalCode(preset.code);
      setDetectedCity(preset.label);
      setMapCenter({ lat: preset.lat, lng: preset.lng });
    }
    setAllDetectedStores([]);
    setStores(
      nextCountry === 'FR'
        ? INITIAL_STORES
        : buildCountryFallbackStores(nextCountry, preset?.code, preset?.label)
    );
    const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === nextLang);
    if (langMeta) {
      showToast(`${nextCfg.flag} ${nextCfg.name} • ${langMeta.nativeName} (${nextCfg.currencySymbol})`);
    }
  };

  const handleDetectPostalCode = async (
    newCode: string,
    radiusMeters = searchRadiusMeters,
    targetCountry?: CountryCode,
    preferredCity?: string
  ) => {
    const activeCountry = targetCountry || countryCode;
    const res = await detectByPostalCode(newCode, radiusMeters, activeCountry);
    if (!res) return;
    const resolvedCountry = (res.countryCode as CountryCode) || activeCountry;
    if (resolvedCountry !== countryCode) {
      setCountryCode(resolvedCountry);
      setLanguage(normalizeAppLanguage(getCountryConfig(resolvedCountry).language));
    }
    const finalCity = preferredCity?.trim() || res.city;
    setPostalCode(res.postalCode);
    setDetectedCity(finalCity);
    setMapCenter(res.center);
    setAllDetectedStores(res.allDetectedStores);
    setStores(res.brandBestStores);
    const countryFlag = getCountryConfig(resolvedCountry).flag;
    if (res.allDetectedStores.length > 0) {
      showToast(
        `${countryFlag} ${res.allDetectedStores.length} — ${finalCity} (${res.postalCode})`
      );
    } else {
      showToast(`${countryFlag} ${finalCity} (${res.postalCode})`);
    }
  };

  const handleDetectGps = async (
    lat: number,
    lng: number,
    radiusMeters = searchRadiusMeters,
    targetCountry?: CountryCode,
    meta?: { postalCode?: string; city?: string; countryCode?: string }
  ) => {
    const activeCountry = targetCountry || countryCode;
    const res = await detectByCoordinates(lat, lng, radiusMeters, {
      countryCode: meta?.countryCode || activeCountry,
      postalCode: meta?.postalCode,
      city: meta?.city,
    });
    if (!res) return;
    const resolvedCountry = (res.countryCode as CountryCode) || activeCountry;
    if (resolvedCountry !== countryCode) {
      setCountryCode(resolvedCountry);
      setLanguage(normalizeAppLanguage(getCountryConfig(resolvedCountry).language));
    }
    setPostalCode(res.postalCode);
    setDetectedCity(res.city);
    setMapCenter(res.center);
    setAllDetectedStores(res.allDetectedStores);
    setStores(res.brandBestStores);
    const countryFlag = getCountryConfig(resolvedCountry).flag;
    showToast(
      res.allDetectedStores.length > 0
        ? `${countryFlag} ${res.allDetectedStores.length} — ${res.city}`
        : `${countryFlag} ${res.city} (${res.postalCode})`
    );
  };

  const handleRadiusChange = async (
    nextRadiusMeters: number,
    overridePostalCode?: string,
    overrideCountry?: CountryCode
  ) => {
    setSearchRadiusMeters(nextRadiusMeters);
    if (overridePostalCode && overridePostalCode.trim()) {
      await handleDetectPostalCode(overridePostalCode.trim(), nextRadiusMeters, overrideCountry || countryCode);
      return;
    }
    await handleDetectGps(mapCenter.lat, mapCenter.lng, nextRadiusMeters, countryCode, {
      postalCode,
      city: detectedCity,
      countryCode,
    });
  };

  // Auth & Subscription Handlers
  const handleOpenAuthModal = (mode: 'register' | 'login' = 'register', tier?: SubscriptionTier) => {
    setAuthModalMode(mode);
    if (tier) setAuthTierChoice(tier);
    setIsAuthModalOpen(true);
  };

  const syncActiveZoneFromUser = (user: UserProfile) => {
    const userCity = user.city?.trim() || '';
    const userPostal = user.postalCode?.trim() || '';
    if (userCity) {
      setDetectedCity(userCity);
    }
    if (userPostal) {
      setPostalCode(userPostal);
      void handleDetectPostalCode(userPostal, searchRadiusMeters, countryCode, userCity || undefined);
    }
  };

  const handleAuthSuccess = (user: UserProfile, message?: string) => {
    setCurrentUser(user);
    syncActiveZoneFromUser(user);
    if (message) {
      showToast(message);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    showToast('Vous êtes à présent déconnecté.');
  };

  const handleUpdateProfile = async (updated: Partial<UserProfile>) => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, ...updated }),
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
        syncActiveZoneFromUser(data.user);
        showToast('Profil mis à jour.');
        return;
      }
    } catch {
      // Offline fallback
    }

    const nextUser = {
      ...currentUser,
      ...updated,
    };
    setCurrentUser(nextUser);
    syncActiveZoneFromUser(nextUser);
    showToast('Profil mis à jour.');
  };

  const handleUpdateSubscription = async (tier: SubscriptionTier, billingCycle: 'monthly' | 'annual') => {
    if (!currentUser) {
      handleOpenAuthModal('register', tier);
      return;
    }

    try {
      const res = await fetch('/api/subscription/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          tier,
          billingCycle,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
        showToast(data.message || 'Votre abonnement a été activé avec succès !');
        return;
      }
    } catch {
      // Offline fallback
    }

    const renewal = new Date();
    renewal.setMonth(renewal.getMonth() + (billingCycle === 'annual' ? 12 : 1));
    const updatedSub = {
      tier,
      status: 'active' as const,
      billingCycle,
      startDate: new Date().toISOString().split('T')[0],
      renewalDate: renewal.toISOString().split('T')[0],
      pricePaid: tier === 'club_family' ? (billingCycle === 'annual' ? 69 : 6.99) : (billingCycle === 'annual' ? 39 : 4.99),
      autoRenew: true,
    };

    setCurrentUser({
      ...currentUser,
      subscription: updatedSub,
    });
    showToast(`Bienvenue dans le ${tier === 'club_family' ? 'Club Famille' : 'Club Premium'} ⭐ !`);
  };

  const handleCancelSubscription = async () => {
    if (!currentUser) return;

    try {
      const res = await fetch('/api/subscription/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id }),
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
        showToast(data.message);
        return;
      }
    } catch {
      // Offline fallback
    }

    setCurrentUser({
      ...currentUser,
      subscription: {
        ...currentUser.subscription,
        tier: 'free',
        status: 'canceled',
        autoRenew: false,
      },
    });
    showToast('Votre abonnement a été résilié. Vous conservez vos accès jusqu’à la fin du cycle.');
  };

  const handleVerifyGooglePlayPurchase = async (sku: string, purchaseToken: string) => {
    if (!currentUser) {
      handleOpenAuthModal('register');
      throw new Error('Veuillez vous connecter avant de valider un achat Google Play.');
    }

    const res = await fetch('/api/billing/google-play/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: currentUser.id,
        sku,
        purchaseToken,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Vérification Google Play impossible.');
    }

    if (data.user) {
      setCurrentUser(data.user);
    }
    showToast(data.message || 'Abonnement Google Play vérifié et activé !');
  };

  // Handlers for Pantry
  const handleAddPantryItem = (item: Omit<PantryItem, 'id' | 'lastUpdated'>) => {
    const newItem: PantryItem = {
      ...item,
      id: `pantry-${Date.now()}`,
      lastUpdated: new Date().toISOString().split('T')[0],
    };
    setPantryItems((prev) => [newItem, ...prev]);
  };

  const handleDeletePantryItem = (id: string) => {
    setPantryItems((prev) => prev.filter((p) => p.id !== id));
  };

  const handleUpdatePantryQuantity = (id: string, newQty: number) => {
    if (newQty <= 0) {
      handleDeletePantryItem(id);
    } else {
      setPantryItems((prev) =>
        prev.map((p) => (p.id === id ? { ...p, quantity: newQty } : p))
      );
    }
  };

  // Handlers for Recipes & Basket
  const handleToggleBasket = (recipeId: string) => {
    setSelectedRecipeIds((prev) =>
      prev.includes(recipeId) ? prev.filter((id) => id !== recipeId) : [...prev, recipeId]
    );
  };

  const handleAddRecipeToBasket = (recipeId: string) => {
    if (!selectedRecipeIds.includes(recipeId)) {
      setSelectedRecipeIds((prev) => [...prev, recipeId]);
    }
  };

  const handleRemoveRecipeFromBasket = (recipeId: string) => {
    setSelectedRecipeIds((prev) => prev.filter((id) => id !== recipeId));
  };

  const handleRecipeImported = (newRecipe: Recipe) => {
    setRecipes((prev) => [newRecipe, ...prev]);
    setActiveRecipeForDetail(newRecipe);
  };

  const handleApplyMenuToPlanner = (newSelectedRecipeIds: string[]) => {
    setSelectedRecipeIds(newSelectedRecipeIds);
    setActiveTab('comparator');
  };

  const handleCookRecipe = (recipe: Recipe, servings: number) => {
    const { updatedPantry, summary } = deductRecipeIngredientsFromPantry(recipe, servings, pantryItems);
    setPantryItems(updatedPantry);
    setDeductionNotice(summary);
  };

  // Computed spent for header tracker (rough estimation based on selected recipes)
  const currentSpent = selectedRecipeIds.length * 14.5;

  return (
    <div className="relative min-h-screen economat-warm-backdrop text-stone-900 flex flex-col font-sans antialiased selection:bg-amber-200 selection:text-amber-950">
      {/* Ambient Warm & Colorful Backdrop Layer */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
        <div className="absolute inset-0 economat-warm-pattern opacity-80" />
        <div className="absolute -top-28 -left-24 w-[28rem] h-[28rem] rounded-full bg-orange-300/30 blur-3xl" />
        <div className="absolute top-1/4 -right-28 w-[30rem] h-[30rem] rounded-full bg-amber-300/25 blur-3xl" />
        <div className="absolute bottom-1/4 -left-24 w-[26rem] h-[26rem] rounded-full bg-rose-300/20 blur-3xl" />
        <div className="absolute -bottom-24 right-1/4 w-[28rem] h-[28rem] rounded-full bg-emerald-300/20 blur-3xl" />
      </div>

      {/* Primary Sticky Header with User & Subscription info */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        countryCode={countryCode}
        postalCode={postalCode}
        detectedCity={detectedCity}
        onOpenLocationModal={() => setIsLocationModalOpen(true)}
        weeklyBudget={weeklyBudget}
        currentSpent={currentSpent}
        onUpdateBudget={(val) => setWeeklyBudget(val)}
        selectedRecipesCount={selectedRecipeIds.length}
        currentUser={currentUser}
        onOpenAuthModal={(mode) => handleOpenAuthModal(mode)}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        onOpenLogoModal={() => setIsLogoModalOpen(true)}
      />

      {/* Floating notification toast */}
      {toastMessage && (
        <div className="fixed bottom-20 right-4 lg:bottom-5 lg:right-5 z-50 animate-in slide-in-from-bottom-3 duration-200">
          <div className="bg-stone-950 text-white px-5 py-3 rounded-2xl shadow-2xl border border-stone-800 flex items-center gap-3 text-xs font-bold">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{toastMessage}</span>
            <button
              onClick={() => setToastMessage(null)}
              className="ml-2 text-stone-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main App Container */}
      <main className="relative z-10 flex-1 w-full lg:pl-64">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-10">
        {activeTab === 'home' && (
          <HomeDashboard
            onNavigate={(tab) => setActiveTab(tab)}
            recipes={recipes}
            pantryItems={pantryItems}
            postalCode={postalCode}
            weeklyBudget={weeklyBudget}
            energySettings={energySettings}
            onSelectRecipeForDetail={(r) => setActiveRecipeForDetail(r)}
            onToggleBasket={handleToggleBasket}
            selectedRecipeIds={selectedRecipeIds}
            currentUser={currentUser}
            onOpenAuthModal={(mode) => handleOpenAuthModal(mode)}
          />
        )}

        {activeTab === 'planner' && (
          <BudgetMenuGenerator
            pantryItems={pantryItems}
            allRecipes={recipes}
            onApplyMenuToPlanner={handleApplyMenuToPlanner}
            energySettings={energySettings}
            stores={stores}
          />
        )}

        {activeTab === 'comparator' && (
          <ShoppingComparator
            selectedRecipes={recipes.filter((r) => selectedRecipeIds.includes(r.id))}
            allRecipes={recipes}
            pantryItems={pantryItems}
            energySettings={energySettings}
            postalCode={postalCode}
            detectedCity={detectedCity}
            stores={stores}
            onOpenMap={() => setActiveTab('stores_map')}
            onRemoveRecipe={handleRemoveRecipeFromBasket}
            onAddRecipe={handleAddRecipeToBasket}
          />
        )}

        {activeTab === 'stores_map' && (
          <NearbyStoresMapView
            countryCode={countryCode}
            postalCode={postalCode}
            city={detectedCity}
            center={mapCenter}
            radiusMeters={searchRadiusMeters}
            allDetectedStores={allDetectedStores}
            brandBestStores={stores}
            isDetecting={isDetecting}
            detectionError={detectionError}
            onRadiusChange={handleRadiusChange}
            onDetectByPostalCode={handleDetectPostalCode}
            onDetectByCoordinates={handleDetectGps}
            onSelectCountry={handleSelectCountry}
            onGoToComparator={() => setActiveTab('comparator')}
          />
        )}

        {activeTab === 'recipes' && (
          <RecipeList
            recipes={recipes}
            pantryItems={pantryItems}
            energySettings={energySettings}
            selectedRecipeIds={selectedRecipeIds}
            onToggleBasket={handleToggleBasket}
            onOpenRecipeDetail={(r) => setActiveRecipeForDetail(r)}
            onOpenImportModal={() => setIsImportModalOpen(true)}
          />
        )}

        {activeTab === 'energy_cooking' && (
          <CookingEnergyCalculator
            energySettings={energySettings}
            onUpdateEnergySettings={(s) => setEnergySettings(s)}
          />
        )}

        {activeTab === 'pantry' && (
          <PantryManager
            pantryItems={pantryItems}
            recipes={recipes}
            energySettings={energySettings}
            onAddItem={handleAddPantryItem}
            onDeleteItem={handleDeletePantryItem}
            onUpdateQuantity={handleUpdatePantryQuantity}
            onCookRecipe={handleCookRecipe}
            onOpenRecipeDetail={(r) => setActiveRecipeForDetail(r)}
          />
        )}

        {activeTab === 'club' && (
          <SubscriptionClubView
            currentUser={currentUser}
            onOpenAuthModal={(mode, tier) => handleOpenAuthModal(mode, tier)}
            onUpdateSubscription={handleUpdateSubscription}
            onCancelSubscription={handleCancelSubscription}
            onVerifyGooglePlayPurchase={handleVerifyGooglePlayPurchase}
            onNotify={(msg) => showToast(msg)}
          />
        )}
        </div>
      </main>

      {/* Modals */}
      {activeRecipeForDetail && (
        <RecipeDetailModal
          recipe={activeRecipeForDetail}
          onClose={() => setActiveRecipeForDetail(null)}
          pantryItems={pantryItems}
          energySettings={energySettings}
          isInBasket={selectedRecipeIds.includes(activeRecipeForDetail.id)}
          onToggleBasket={handleToggleBasket}
          onCookRecipe={handleCookRecipe}
        />
      )}

      {/* Auth Modal (Inscription & Connexion) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authModalMode}
        initialSelectedTier={authTierChoice}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* User Profile Modal */}
      {currentUser && (
        <UserProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          user={currentUser}
          onUpdateProfile={handleUpdateProfile}
          onLogout={handleLogout}
          onNavigateToClub={() => setActiveTab('club')}
        />
      )}

      {/* Deduction Confirmation Notice Modal */}
      {deductionNotice && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <Utensils className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-stone-900">
                    Repas cuisiné !
                  </h3>
                  <span className="text-xs text-stone-500">
                    {deductionNotice.recipeTitle} ({deductionNotice.servings} portions)
                  </span>
                </div>
              </div>

              <button
                onClick={() => setDeductionNotice(null)}
                className="text-stone-400 hover:text-stone-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-stone-600">
              Les ingrédients utilisés ont été automatiquement déduits de votre économat :
            </p>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {deductionNotice.items.map((d, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl border text-xs flex items-center justify-between ${
                    d.wasDepleted
                      ? 'bg-amber-50 border-amber-200'
                      : d.notInPantry
                      ? 'bg-stone-50 border-dashed border-stone-200 text-stone-500'
                      : 'bg-stone-50 border-stone-200'
                  }`}
                >
                  <div>
                    <span className="font-bold text-stone-800">{d.ingredientName}</span>
                    <div className="text-[11px] text-stone-500">
                      -{d.deductedQuantity} {d.unit}
                    </div>
                  </div>

                  <div className="text-right">
                    {d.notInPantry ? (
                      <span className="text-[10px] text-stone-400 bg-stone-100 px-2 py-0.5 rounded-full">
                        Non présent en stock
                      </span>
                    ) : d.wasDepleted ? (
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                        Épuisé (0 restant)
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-emerald-800">
                        Reste : {d.remainingQuantity} {d.unit}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setDeductionNotice(null)}
                className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition shadow-xs"
              >
                {t('common.understood')}
              </button>
            </div>
          </div>
        </div>
      )}

      {isImportModalOpen && (
        <RecipeImportModal
          onClose={() => setIsImportModalOpen(false)}
          onRecipeImported={handleRecipeImported}
        />
      )}

      {isLocationModalOpen && (
        <LocationModal
          currentCountryCode={countryCode}
          currentPostalCode={postalCode}
          currentCity={detectedCity}
          radiusMeters={searchRadiusMeters}
          stores={stores}
          detectedStores={allDetectedStores}
          isDetecting={isDetecting}
          detectionError={detectionError}
          onClose={() => setIsLocationModalOpen(false)}
          onRadiusChange={handleRadiusChange}
          onDetectPostalCode={(newCode, targetCountry, radius) =>
            handleDetectPostalCode(newCode, radius ?? searchRadiusMeters, targetCountry)
          }
          onDetectGps={(lat, lng, targetCountry, meta, radius) =>
            handleDetectGps(lat, lng, radius ?? searchRadiusMeters, targetCountry, meta)
          }
          onSelectCountry={handleSelectCountry}
          onOpenStoresMap={() => setActiveTab('stores_map')}
        />
      )}

      <LogoDownloadModal
        isOpen={isLogoModalOpen}
        onClose={() => setIsLogoModalOpen(false)}
      />

      {/* Connectivity & Offline Notification */}
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  const [countryCode, setCountryCode] = useState<CountryCode>(() => {
    const saved = localStorage.getItem('economat_country');
    if (saved && SUPPORTED_COUNTRIES.some((c) => c.code === saved)) {
      return saved as CountryCode;
    }
    return 'FR';
  });

  useEffect(() => {
    localStorage.setItem('economat_country', countryCode);
  }, [countryCode]);

  return (
    <MapsProvider>
      <I18nProvider countryCode={countryCode} setCountryCode={setCountryCode}>
        <EconomatAppContent />
      </I18nProvider>
    </MapsProvider>
  );
}

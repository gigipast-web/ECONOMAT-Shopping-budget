import React, { useEffect, useRef, useState } from 'react';
import {
  ChefHat,
  Sparkles,
  Users,
  Coins,
  Calendar,
  Layers,
  ArrowRight,
  ShieldCheck,
  PackageCheck,
  Leaf,
  Clock,
  CheckCircle2,
  RefreshCw,
  Printer,
  Sun,
  Moon,
  Utensils,
  Salad,
  CakeSlice,
} from 'lucide-react';
import { PantryItem, Recipe, StoreInfo, UserEnergySettings, UserProfile } from '../types';
import { aggregateIngredients, getActiveStoreBrandsForCountry } from '../utils/calculator';
import {
  PrintShoppingListModal,
  PrintableBuyItem,
  PrintablePantryItem,
} from './PrintShoppingListModal';
import { useI18n } from '../i18n/I18nContext';
import { localizeRecipe } from '../i18n/recipeTranslations';
import { matchMealImageUrl } from '../utils/mealImageMatcher';
import heroBotanicalVeggies from '../assets/images/hero_botanical_veggies_1796327249719.jpg';

interface BudgetMenuGeneratorProps {
  pantryItems: PantryItem[];
  allRecipes: Recipe[];
  onApplyMenuToPlanner: (recipeIds: string[]) => void;
  energySettings: UserEnergySettings;
  stores?: StoreInfo[];
  currentUser?: UserProfile | null;
  weeklyBudget?: number;
  onSaveProfileDefaults?: (updates: { householdSize: number; weeklyBudgetGoal: number }) => Promise<void>;
}

const clampServings = (val?: number): number => {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n) || n < 1) return 4;
  return Math.min(6, Math.max(1, n));
};

const clampBudget = (val?: number): number => {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n) || n < 20) return 50;
  return Math.min(300, Math.max(20, n));
};

export const BudgetMenuGenerator: React.FC<BudgetMenuGeneratorProps> = ({
  pantryItems,
  allRecipes,
  onApplyMenuToPlanner,
  stores,
  currentUser,
  weeklyBudget,
  onSaveProfileDefaults,
}) => {
  const {
    language,
    countryCode,
    currencySymbol,
    rateFromEur,
    t,
    formatRawAmount,
    formatFromEur,
    formatLocalAmount,
  } = useI18n();
  const activeStoreBrands = getActiveStoreBrandsForCountry(countryCode, stores);
  const [budget, setBudget] = useState<number>(() =>
    clampBudget(currentUser?.weeklyBudgetGoal ?? weeklyBudget ?? 50)
  );
  const [servings, setServings] = useState<number>(() =>
    clampServings(currentUser?.householdSize ?? 4)
  );
  const [isSavingDefaults, setIsSavingDefaults] = useState<boolean>(false);
  const [mealCount, setMealCount] = useState<number>(5);
  const [mealPeriod, setMealPeriod] = useState<'dinner' | 'lunch' | 'both'>('dinner');
  const [includeStarter, setIncludeStarter] = useState<boolean>(false);
  const [includeCheese, setIncludeCheese] = useState<boolean>(false);
  const [includeDessert, setIncludeDessert] = useState<boolean>(false);
  const [preferences, setPreferences] = useState<string>(() => t('planner.defaultPrefs'));
  const prevDefaultPrefsRef = useRef<string>(t('planner.defaultPrefs'));
  const [activePresetIndex, setActivePresetIndex] = useState<1 | 2 | 3 | null>(null);
  const [usePantry, setUsePantry] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [generatedPlan, setGeneratedPlan] = useState<any | null>(null);
  const [appliedSuccess, setAppliedSuccess] = useState<boolean>(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);

  // Sync household size & weekly budget automatically when user signs in or updates their profile
  useEffect(() => {
    if (currentUser?.householdSize) {
      setServings(clampServings(currentUser.householdSize));
    }
    if (currentUser?.weeklyBudgetGoal) {
      setBudget(clampBudget(currentUser.weeklyBudgetGoal));
    }
  }, [currentUser?.id, currentUser?.householdSize, currentUser?.weeklyBudgetGoal]);

  const hasProfileChanges = Boolean(
    currentUser &&
      (servings !== clampServings(currentUser.householdSize) ||
        budget !== clampBudget(currentUser.weeklyBudgetGoal))
  );

  const handleSaveDefaults = async () => {
    if (!currentUser || !onSaveProfileDefaults) return;
    setIsSavingDefaults(true);
    try {
      await onSaveProfileDefaults({
        householdSize: servings,
        weeklyBudgetGoal: budget,
      });
    } finally {
      setIsSavingDefaults(false);
    }
  };

  useEffect(() => {
    const nextDefault = t('planner.defaultPrefs');
    if (activePresetIndex === 1) {
      setPreferences(t('planner.presetPref1'));
    } else if (activePresetIndex === 2) {
      setPreferences(t('planner.presetPref2'));
    } else if (activePresetIndex === 3) {
      setPreferences(t('planner.presetPref3'));
    } else if (preferences === prevDefaultPrefsRef.current) {
      setPreferences(nextDefault);
    }
    prevDefaultPrefsRef.current = nextDefault;
  }, [language, t, activePresetIndex, preferences]);

  const CheeseIcon = ({ className = 'w-3.5 h-3.5' }: { className?: string }) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 14.5 14.5 4.5a2 2 0 0 1 2.7.2L21 9.5v8.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3.5Z" />
      <path d="M3 14.5h18" />
      <circle cx="9.5" cy="17" r="1" />
      <circle cx="15" cy="17.5" r="1.2" />
    </svg>
  );

  // Quick preset buttons
  const applyPreset = (
    b: number,
    s: number,
    m: number,
    pref: string,
    presetIndex: 1 | 2 | 3
  ) => {
    setBudget(b);
    setServings(s);
    setMealCount(m);
    setActivePresetIndex(presetIndex);
    setPreferences(pref);
  };

  const handleGenerate = async () => {
    setIsLoading(true);
    setAppliedSuccess(false);

    try {
      const pantryNames = usePantry
        ? pantryItems.map((p) => `${p.name} (${p.quantity} ${p.unit})`)
        : [];

      const previousMealTitles = Array.isArray(generatedPlan?.meals)
        ? generatedPlan.meals.map((m: any) => m.title).filter(Boolean)
        : [];

      const res = await fetch('/api/menu/generate-budget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          budget,
          servings,
          mealCount,
          mealPeriod,
          includeStarter,
          includeCheese,
          includeDessert,
          preferences,
          pantryItems: pantryNames,
          previousMealTitles,
          language,
          currencySymbol,
          countryCode,
          storeBrands: activeStoreBrands,
        }),
      });

      if (res.ok) {
        const json = await res.json();
        if (json.plan) {
          setGeneratedPlan(json.plan);
          setIsLoading(false);
          return;
        }
      }
      throw new Error('Fallback to local intelligent menu generator');
    } catch (_err) {
      // Local intelligent calculation fallback with zero-repetition rotation
      setTimeout(() => {
        const days = [
          t('day.mon'),
          t('day.tue'),
          t('day.wed'),
          t('day.thu'),
          t('day.fri'),
          t('day.sat'),
          t('day.sun'),
        ];

        const shuffleList = <T,>(items: T[]): T[] => {
          const copy = [...items];
          for (let idx = copy.length - 1; idx > 0; idx--) {
            const swapIdx = Math.floor(Math.random() * (idx + 1));
            [copy[idx], copy[swapIdx]] = [copy[swapIdx], copy[idx]];
          }
          return copy;
        };

        const prefLower = preferences.toLowerCase();
        const avoidFish =
          prefLower.includes('pas de poisson') ||
          prefLower.includes('sans poisson') ||
          prefLower.includes('no fish');
        const vegetarianOnly =
          prefLower.includes('végétarien') ||
          prefLower.includes('vegetarien') ||
          prefLower.includes('sans viande') ||
          prefLower.includes('vegetarian');

        const matchesDiet = (recipe: Recipe) => {
          const keys = recipe.ingredients.map((ing) => ing.normalizedKey);
          const hasFish = keys.some((k) => k === 'filet_colin' || k === 'thon_boite');
          const hasMeat = keys.some((k) =>
            ['poulet_entier', 'blancs_poulet', 'viande_hachee', 'lardons_fumes', 'saucisses_toulouse'].includes(k)
          );
          if (avoidFish && hasFish) return false;
          if (vegetarianOnly && (hasFish || hasMeat)) return false;
          return true;
        };

        const rawMainOnly = allRecipes.filter(
          (r) => !['starter', 'cheese', 'dessert'].includes(r.category)
        );
        const dietFilteredMains = rawMainOnly.filter(matchesDiet);
        const mainPool =
          dietFilteredMains.length >= 4
            ? dietFilteredMains
            : rawMainOnly.length > 0
              ? rawMainOnly
              : allRecipes;

        const prevTitles = new Set<string>(
          Array.isArray(generatedPlan?.meals)
            ? generatedPlan.meals.map((m: any) => String(m.title || '').toLowerCase())
            : []
        );

        const freshMains = shuffleList(
          mainPool.filter((r) => {
            const loc = localizeRecipe(r, language);
            return (
              !prevTitles.has(r.title.toLowerCase()) &&
              !prevTitles.has(loc.title.toLowerCase())
            );
          })
        );
        const priorMains = shuffleList(
          mainPool.filter((r) => {
            const loc = localizeRecipe(r, language);
            return (
              prevTitles.has(r.title.toLowerCase()) ||
              prevTitles.has(loc.title.toLowerCase())
            );
          })
        );
        const orderedMains = [...freshMains, ...priorMains];

        // Split distinct pools so lunch (quicker dishes) and dinner never collide
        const totalNeeded = mealPeriod === 'both' ? mealCount * 2 : mealCount;
        const distinctQueue = [...orderedMains];
        while (distinctQueue.length < totalNeeded && orderedMains.length > 0) {
          distinctQueue.push(...shuffleList(orderedMains));
        }

        const quickCandidates = distinctQueue.filter((r) => r.cookTimeMinutes <= 30);
        const heartyCandidates = distinctQueue.filter((r) => r.cookTimeMinutes > 30);

        const usedMainIds = new Set<string>();
        const pickDistinctMain = (preferQuick: boolean): Recipe | undefined => {
          const primaryList = preferQuick ? quickCandidates : heartyCandidates;
          const secondaryList = distinctQueue;

          const unusedPrimary = primaryList.find((r) => !usedMainIds.has(r.id));
          if (unusedPrimary) {
            usedMainIds.add(unusedPrimary.id);
            return unusedPrimary;
          }
          const unusedAny = secondaryList.find((r) => !usedMainIds.has(r.id));
          if (unusedAny) {
            usedMainIds.add(unusedAny.id);
            return unusedAny;
          }
          // Only wrap around once every available main recipe has been used
          usedMainIds.clear();
          const fallbackPick = secondaryList[0];
          if (fallbackPick) usedMainIds.add(fallbackPick.id);
          return fallbackPick;
        };

        const starterBase = allRecipes.filter((r) => r.category === 'starter' && (!avoidFish || matchesDiet(r)));
        const starterPool = shuffleList(
          starterBase.length > 0 ? starterBase : allRecipes.filter((r) => r.category === 'starter')
        );
        const cheesePool = shuffleList(allRecipes.filter((r) => r.category === 'cheese'));
        const dessertPool = shuffleList(allRecipes.filter((r) => r.category === 'dessert'));

        const buildCourseExtras = (courseIndex: number) => {
          const rawStarter =
            includeStarter && starterPool.length > 0
              ? starterPool[courseIndex % starterPool.length]
              : undefined;
          const rawCheese =
            includeCheese && cheesePool.length > 0
              ? cheesePool[courseIndex % cheesePool.length]
              : undefined;
          const rawDessert =
            includeDessert && dessertPool.length > 0
              ? dessertPool[courseIndex % dessertPool.length]
              : undefined;

          const starterRecipe = rawStarter ? localizeRecipe(rawStarter, language) : undefined;
          const cheeseRecipe = rawCheese ? localizeRecipe(rawCheese, language) : undefined;
          const dessertRecipe = rawDessert ? localizeRecipe(rawDessert, language) : undefined;

          return {
            starter: starterRecipe ? starterRecipe.title : undefined,
            starterRecipeId: starterRecipe?.id,
            cheese: cheeseRecipe ? cheeseRecipe.title : undefined,
            cheeseRecipeId: cheeseRecipe?.id,
            dessert: dessertRecipe ? dessertRecipe.title : undefined,
            dessertRecipeId: dessertRecipe?.id,
            extraIngredients: [
              ...(starterRecipe ? starterRecipe.ingredients.map((ing) => ing.name).slice(0, 2) : []),
              ...(cheeseRecipe ? cheeseRecipe.ingredients.map((ing) => ing.name).slice(0, 1) : []),
              ...(dessertRecipe ? dessertRecipe.ingredients.map((ing) => ing.name).slice(0, 2) : []),
            ],
          };
        };

        const plannedMeals: any[] = [];
        let mealCounter = 0;
        for (let i = 0; i < mealCount; i++) {
          const dayLabel = days[i] || `#${i + 1}`;
          if (mealPeriod === 'lunch' || mealPeriod === 'both') {
            const rawLunch = pickDistinctMain(true);
            if (rawLunch) {
              const lunchRecipe = localizeRecipe(rawLunch, language);
              const extras = buildCourseExtras(mealCounter++);
              const combinedIngredients = Array.from(
                new Set([
                  ...lunchRecipe.ingredients.map((ing) => ing.name).slice(0, 4),
                  ...extras.extraIngredients,
                ])
              ).slice(0, 6);

              plannedMeals.push({
                day: `${dayLabel} — ${t('day.lunch')}`,
                dayIndex: i,
                daySlot: 'lunch',
                title: lunchRecipe.title,
                starter: extras.starter,
                starterRecipeId: extras.starterRecipeId,
                cheese: extras.cheese,
                cheeseRecipeId: extras.cheeseRecipeId,
                dessert: extras.dessert,
                dessertRecipeId: extras.dessertRecipeId,
                description: lunchRecipe.description,
                cookTimeMinutes: lunchRecipe.cookTimeMinutes,
                cookingMethod: lunchRecipe.cookingMethod,
                keyIngredients: combinedIngredients,
                recipeId: lunchRecipe.id,
              });
            }
          }
          if (mealPeriod === 'dinner' || mealPeriod === 'both') {
            const rawDinner = pickDistinctMain(false);
            if (rawDinner) {
              const dinnerRecipe = localizeRecipe(rawDinner, language);
              const extras = buildCourseExtras(mealCounter++);
              const combinedIngredients = Array.from(
                new Set([
                  ...dinnerRecipe.ingredients.map((ing) => ing.name).slice(0, 4),
                  ...extras.extraIngredients,
                ])
              ).slice(0, 6);

              plannedMeals.push({
                day: `${dayLabel} — ${t('day.dinner')}`,
                dayIndex: i,
                daySlot: 'dinner',
                title: dinnerRecipe.title,
                starter: extras.starter,
                starterRecipeId: extras.starterRecipeId,
                cheese: extras.cheese,
                cheeseRecipeId: extras.cheeseRecipeId,
                dessert: extras.dessert,
                dessertRecipeId: extras.dessertRecipeId,
                description: dinnerRecipe.description,
                cookTimeMinutes: dinnerRecipe.cookTimeMinutes,
                cookingMethod: dinnerRecipe.cookingMethod,
                keyIngredients: combinedIngredients,
                recipeId: dinnerRecipe.id,
              });
            }
          }
        }

        const sharedTips = [
          t('planner.fallbackTip1', { price: formatFromEur(1.15) }),
          t('planner.fallbackTip2', { price: formatFromEur(0) }),
          mealPeriod === 'both'
            ? t('planner.fallbackTip3Both')
            : t('planner.fallbackTip3Single'),
        ];
        if (includeStarter) {
          sharedTips.push(t('planner.fallbackTipStarter'));
        }
        if (includeCheese) {
          sharedTips.push(t('planner.fallbackTipCheese'));
        }
        if (includeDessert) {
          sharedTips.push(t('planner.fallbackTipDessert'));
        }

        const extrasBudgetBoost =
          (includeStarter ? 0.08 : 0) +
          (includeCheese ? 0.09 : 0) +
          (includeDessert ? 0.09 : 0);

        const capRatio = (baseRatio: number) =>
          Math.min(0.97, baseRatio + extrasBudgetBoost);

        const fallbackPlan = {
          isLocalFallback: true,
          summary: t('planner.fallbackSummary', {
            servings,
            count: plannedMeals.length,
            budget: formatRawAmount(budget),
          }),
          meals: plannedMeals,
          sharedIngredientsTips: sharedTips,
          antiWasteAdvice: t('planner.fallbackAntiWaste'),
          estimatedBudget: {
            storeEstimates: activeStoreBrands.map((brand, idx) => {
              const ratios = [0.64, 0.68, 0.71, 0.75, 0.79];
              const ratio = capRatio(ratios[idx] ?? 0.74);
              return {
                brand,
                amount: Math.round(budget * ratio * 100) / 100,
              };
            }),
            cookingEnergyEstimated:
              Math.round(
                ((mealPeriod === 'both' ? 3.45 : 2.14) + (includeDessert ? 0.42 : 0)) *
                  rateFromEur *
                  100
              ) / 100,
          },
        };

        setGeneratedPlan(fallbackPlan);
        setIsLoading(false);
      }, 600);
    }
  };

  const findRecipeByIdOrTitle = (recipeId?: string, title?: string): Recipe | undefined => {
    if (recipeId) {
      const byId = allRecipes.find((r) => r.id === recipeId);
      if (byId) return byId;
    }
    if (title && title.trim().length > 0) {
      const lower = title.toLowerCase();
      return allRecipes.find((r) => {
        const loc = localizeRecipe(r, language);
        return (
          r.title.toLowerCase().includes(lower) ||
          lower.includes(r.title.toLowerCase()) ||
          loc.title.toLowerCase().includes(lower) ||
          lower.includes(loc.title.toLowerCase())
        );
      });
    }
    return undefined;
  };

  const getMealImageUrl = (meal: any): string =>
    matchMealImageUrl(
      {
        recipeId: meal.recipeId,
        title: meal.title,
        description: meal.description,
        keyIngredients: meal.keyIngredients,
      },
      allRecipes,
      language
    );

  const handleApply = () => {
    if (!generatedPlan) return;
    // Collect recipe IDs (main + optional starter/cheese/dessert)
    const matchedIds: string[] = [];
    const pushUnique = (id: string) => {
      if (!matchedIds.includes(id)) {
        matchedIds.push(id);
      }
    };

    generatedPlan.meals.forEach((m: any) => {
      const mainMatch = findRecipeByIdOrTitle(m.recipeId, m.title);
      if (mainMatch) {
        pushUnique(mainMatch.id);
      } else if (allRecipes[0]) {
        pushUnique(allRecipes[0].id);
      }

      const starterMatch = findRecipeByIdOrTitle(m.starterRecipeId, m.starter);
      if (starterMatch) pushUnique(starterMatch.id);

      const cheeseMatch = findRecipeByIdOrTitle(m.cheeseRecipeId, m.cheese);
      if (cheeseMatch) pushUnique(cheeseMatch.id);

      const dessertMatch = findRecipeByIdOrTitle(m.dessertRecipeId, m.dessert);
      if (dessertMatch) pushUnique(dessertMatch.id);
    });

    onApplyMenuToPlanner(matchedIds.length > 0 ? matchedIds : allRecipes.slice(0, mealCount).map((r) => r.id));
    setAppliedSuccess(true);
  };

  return (
    <div className="space-y-6">
      {/* Intro banner */}
      <div className="relative overflow-hidden bg-emerald-950 text-white rounded-2xl p-6 sm:p-8 shadow-md border border-emerald-700/40">
        <img
          src={heroBotanicalVeggies}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-emerald-950/90 via-emerald-950/80 to-emerald-950/65 sm:bg-gradient-to-r sm:from-emerald-950/95 sm:via-emerald-900/80 sm:to-emerald-950/20 pointer-events-none"
        />
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-600/60 text-emerald-100 text-xs font-semibold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            {t('planner.badge')}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {t('planner.title', { budget: formatRawAmount(budget) })}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-emerald-100/90 leading-relaxed">
            {t('planner.subtitle')}
          </p>

          {/* Quick presets */}
          <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-emerald-600/50">
            <span className="text-xs text-emerald-200 font-medium py-1">{t('planner.quickPresets')}</span>
            <button
              onClick={() => applyPreset(50, 4, 5, t('planner.presetPref1'), 1)}
              className="text-xs bg-white/10 hover:bg-white/20 transition px-3 py-1 rounded-full text-white font-medium"
            >
              {formatRawAmount(50)} • 4 pers • 5
            </button>
            <button
              onClick={() => applyPreset(30, 2, 4, t('planner.presetPref2'), 2)}
              className="text-xs bg-white/10 hover:bg-white/20 transition px-3 py-1 rounded-full text-white font-medium"
            >
              {formatRawAmount(30)} • 2 pers • 4
            </button>
            <button
              onClick={() => applyPreset(70, 5, 5, t('planner.presetPref3'), 3)}
              className="text-xs bg-white/10 hover:bg-white/20 transition px-3 py-1 rounded-full text-white font-medium"
            >
              {formatRawAmount(70)} • 5 pers • 5
            </button>
          </div>
        </div>
      </div>

      {/* Main configuration grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Form Controls */}
        <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-emerald-600" />
            {t('planner.paramsTitle')}
          </h2>

          {/* Synced user profile banner */}
          {currentUser && (
            <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-950 space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    {t('planner.profileSyncedBadge', {
                      count: clampServings(currentUser.householdSize),
                      budget: formatRawAmount(clampBudget(currentUser.weeklyBudgetGoal)),
                    })}
                  </span>
                </span>
              </div>
              {currentUser.favoriteStores && currentUser.favoriteStores.length > 0 && (
                <div className="text-[11px] text-emerald-800 pl-5">
                  {t('planner.profileStoresLabel', {
                    stores: currentUser.favoriteStores.join(', '),
                  })}
                </div>
              )}
              {hasProfileChanges && onSaveProfileDefaults && (
                <button
                  type="button"
                  disabled={isSavingDefaults}
                  onClick={handleSaveDefaults}
                  className="mt-1 ml-5 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition disabled:opacity-60"
                >
                  {isSavingDefaults ? '...' : t('planner.saveToProfileBtn')}
                </button>
              )}
            </div>
          )}

          {/* Budget */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-emerald-600" />
                {t('planner.budgetLabel')}
              </label>
              <span className="text-base font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                {formatRawAmount(budget)}
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={Math.max(150, budget)}
              step={5}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-stone-400 mt-1">
              <span>{formatRawAmount(20)}</span>
              <span>{formatRawAmount(80)}</span>
              <span>{formatRawAmount(Math.max(150, budget))}</span>
            </div>
          </div>

          {/* Servings (1 to 6 matching profile household options) */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-600" />
                {t('planner.peopleLabel')}
              </label>
              <span className="text-xs font-bold text-stone-900">
                {servings}
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setServings(num)}
                  className={`py-2 text-xs font-bold rounded-xl border transition cursor-pointer ${
                    servings === num
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs'
                      : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  {num} pers
                </button>
              ))}
            </div>
          </div>

          {/* Meal Period (Midi / Soir / Les deux) */}
          <div>
            <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
              <Utensils className="w-4 h-4 text-emerald-600" />
              {t('planner.periodLabel')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMealPeriod('dinner')}
                className={`py-2 px-2 text-xs font-bold rounded-xl border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  mealPeriod === 'dinner'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs'
                    : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>{t('planner.periodDinner')}</span>
              </button>
              <button
                type="button"
                onClick={() => setMealPeriod('lunch')}
                className={`py-2 px-2 text-xs font-bold rounded-xl border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  mealPeriod === 'lunch'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs'
                    : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>{t('planner.periodLunch')}</span>
              </button>
              <button
                type="button"
                onClick={() => setMealPeriod('both')}
                className={`py-2 px-2 text-xs font-bold rounded-xl border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  mealPeriod === 'both'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs'
                    : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                <Utensils className="w-3.5 h-3.5" />
                <span>{t('planner.periodBoth')}</span>
              </button>
            </div>
          </div>

          {/* Meal count */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-600" />
                {t('planner.daysLabel')}
              </label>
              <span className="text-xs font-bold text-stone-900">
                {mealPeriod === 'both' ? `${mealCount * 2}` : `${mealCount}`}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[3, 4, 5, 7].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setMealCount(count)}
                  className={`py-2 text-xs font-bold rounded-xl border transition cursor-pointer ${
                    mealCount === count
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs'
                      : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  {count} d
                </button>
              ))}
            </div>
          </div>

          {/* Optional Meal Courses (Starter / Cheese / Dessert) */}
          <div>
            <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
              <Layers className="w-4 h-4 text-emerald-600" />
              {t('planner.coursesLabel')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setIncludeStarter((prev) => !prev)}
                aria-pressed={includeStarter}
                className={`py-2 px-2 text-xs font-bold rounded-xl border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  includeStarter
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs'
                    : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                <Salad className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t('planner.optStarter')}</span>
              </button>
              <button
                type="button"
                onClick={() => setIncludeCheese((prev) => !prev)}
                aria-pressed={includeCheese}
                className={`py-2 px-2 text-xs font-bold rounded-xl border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  includeCheese
                    ? 'border-amber-500 bg-amber-50 text-amber-800 shadow-xs'
                    : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                <CheeseIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t('planner.optCheese')}</span>
              </button>
              <button
                type="button"
                onClick={() => setIncludeDessert((prev) => !prev)}
                aria-pressed={includeDessert}
                className={`py-2 px-2 text-xs font-bold rounded-xl border transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  includeDessert
                    ? 'border-rose-500 bg-rose-50 text-rose-800 shadow-xs'
                    : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                <CakeSlice className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t('planner.optDessert')}</span>
              </button>
            </div>
          </div>

          {/* Preferences */}
          <div>
            <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider block mb-1.5">
              {t('planner.prefsLabel')}
            </label>
            <textarea
              rows={2}
              value={preferences}
              onChange={(e) => {
                setActivePresetIndex(null);
                setPreferences(e.target.value);
              }}
              className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-500 focus:outline-none transition"
            />
          </div>

          {/* Use Pantry toggle */}
          <div className="p-3 bg-stone-50 rounded-xl border border-stone-200">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={usePantry}
                onChange={(e) => setUsePantry(e.target.checked)}
                className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <div className="text-xs">
                <span className="font-semibold text-stone-900 block">
                  {t('planner.usePantry')}
                </span>
              </div>
            </label>
          </div>

          {/* Generate Button */}
          <button
            id="btn-generate-budget-menu"
            onClick={handleGenerate}
            disabled={isLoading}
            className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-bold text-sm shadow-sm transition flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                {t('planner.generating')}
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                {t('planner.generateBtn')} ({formatRawAmount(budget)})
              </>
            )}
          </button>
        </div>

        {/* Right Columns: Results & Breakdown */}
        <div className="lg:col-span-2 space-y-5">
          {!generatedPlan && !isLoading && (
            <div className="bg-white rounded-2xl p-8 border border-stone-200 text-center space-y-4">
              <div className="w-14 h-14 bg-emerald-50 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto">
                <ChefHat className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto">
                <h3 className="text-base font-bold text-stone-900">
                  {t('planner.readyTitle', { budget: formatRawAmount(budget) })}
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  {t('planner.readyDesc', { meals: mealCount, servings })}
                </p>
              </div>
              <div className="pt-2">
                <button
                  onClick={handleGenerate}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  {t('planner.launchSim', { budget: formatRawAmount(budget) })}
                </button>
              </div>
            </div>
          )}

          {isLoading && (
            <div className="bg-white rounded-2xl p-12 border border-stone-200 text-center space-y-4">
              <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-stone-900">
                  {t('planner.calculatingTitle')}
                </p>
                <p className="text-xs text-stone-500">
                  {t('planner.calculatingSub')}
                </p>
              </div>
            </div>
          )}

          {generatedPlan && !isLoading && (
            <div className="space-y-5 animate-in fade-in duration-300">
              {/* Summary header card */}
              <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-100">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {t('planner.validatedPlan')} • {generatedPlan.meals?.length || mealCount}{' '}
                      {mealPeriod === 'lunch'
                        ? t('planner.periodLunchShort')
                        : mealPeriod === 'both'
                          ? t('planner.periodBothShort')
                          : t('planner.periodDinnerShort')}
                    </span>
                    <h2 className="text-lg font-extrabold text-stone-900 mt-1">
                      {t('planner.weeklyMenuTitle', { servings })}
                    </h2>
                    <p className="text-xs text-stone-600 mt-0.5">
                      {generatedPlan.isLocalFallback
                        ? t('planner.fallbackSummary', {
                            servings,
                            count: generatedPlan.meals?.length || mealCount,
                            budget: formatRawAmount(budget),
                          })
                        : generatedPlan.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPrintModalOpen(true)}
                      className="px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 shadow-2xs cursor-pointer"
                    >
                      <Printer className="w-4 h-4 text-emerald-700" />
                      {t('planner.printBtn')}
                    </button>

                    <button
                      onClick={handleApply}
                      disabled={appliedSuccess}
                      className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition shadow-sm ${
                        appliedSuccess
                          ? 'bg-emerald-100 text-emerald-800 cursor-default'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {appliedSuccess ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          {t('planner.applied')}
                        </>
                      ) : (
                        <>
                          <ArrowRight className="w-4 h-4" />
                          {t('planner.applyBtn')}
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Store Cash Checkout Comparison */}
                <div>
                  <div className="text-xs font-bold text-stone-700 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>{t('planner.checkoutComparison')}</span>
                    <span className="text-[11px] text-stone-400 font-normal">
                      {t('planner.underCap', { budget: formatRawAmount(budget) })}
                    </span>
                  </div>

                  {(() => {
                    const aiEstimates: Array<{ brand: string; amount: number }> = Array.isArray(
                      generatedPlan.estimatedBudget?.storeEstimates
                    )
                      ? generatedPlan.estimatedBudget.storeEstimates.filter(
                          (e: any) =>
                            e &&
                            typeof e.brand === 'string' &&
                            typeof e.amount === 'number' &&
                            Number.isFinite(e.amount) &&
                            e.amount > 0
                        )
                      : [];

                    const defaultRatios = [0.64, 0.68, 0.71, 0.75, 0.79];
                    const storeData =
                      aiEstimates.length > 0
                        ? aiEstimates.slice(0, 5).map((entry, idx) => ({
                            key: `${entry.brand}-${idx}`,
                            name: entry.brand,
                            price: Math.round(entry.amount * 100) / 100,
                          }))
                        : activeStoreBrands.map((brand, idx) => {
                            const legacyMap: Record<string, number | undefined> = {
                              Lidl: generatedPlan.estimatedBudget?.lidl,
                              'E.Leclerc': generatedPlan.estimatedBudget?.leclerc,
                              Aldi: generatedPlan.estimatedBudget?.aldi,
                              Intermarché: generatedPlan.estimatedBudget?.intermarche,
                              Carrefour: generatedPlan.estimatedBudget?.carrefour,
                            };
                            const legacyVal = legacyMap[brand];
                            const fallbackAmount =
                              typeof legacyVal === 'number' && legacyVal > 0
                                ? legacyVal
                                : Math.round(budget * (defaultRatios[idx] ?? 0.74) * 100) / 100;
                            return {
                              key: `${brand}-${idx}`,
                              name: brand,
                              price: fallbackAmount,
                            };
                          });
                    const minPrice = Math.min(...storeData.map((s) => s.price));

                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                        {storeData.map((store) => {
                          const isCheapest = store.price === minPrice;
                          return (
                            <div
                              key={store.key}
                              className={`p-3 rounded-xl border transition ${
                                isCheapest
                                  ? 'bg-emerald-50 border-emerald-300 ring-1 ring-emerald-400/50'
                                  : 'bg-stone-50 border-stone-200'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 mb-1">
                                <span className={`font-bold text-xs ${isCheapest ? 'text-emerald-950' : 'text-stone-800'}`}>
                                  {store.name}
                                </span>
                                {isCheapest && (
                                  <span className="text-[9px] bg-emerald-600 text-white font-bold px-1.5 py-0.5 rounded shrink-0">
                                    {t('planner.cheapestTag')}
                                  </span>
                                )}
                              </div>
                              <div className={`text-lg font-black ${isCheapest ? 'text-emerald-700' : 'text-stone-900'}`}>
                                {formatLocalAmount(store.price)}
                              </div>
                              <div className={`text-[10px] mt-0.5 ${isCheapest ? 'text-emerald-700' : 'text-stone-500'}`}>
                                ~{formatLocalAmount(store.price / (servings * (generatedPlan.meals?.length || mealCount)))} {t('planner.perServing')}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {/* Energy cooking addon */}
                  <div className="mt-3 flex items-center gap-2 text-xs text-amber-800 bg-amber-50/80 p-2.5 rounded-xl border border-amber-200">
                    <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      <strong>{t('planner.cookingEnergyLabel')}</strong> +
                      {formatLocalAmount(
                        generatedPlan.estimatedBudget?.cookingEnergyEstimated ??
                          Math.round(2.14 * rateFromEur * 100) / 100
                      )}{' '}
                      {t('planner.cookingEnergySuffix', {
                        count: generatedPlan.meals?.length || mealCount,
                      })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Shared Ingredients & Anti-waste boxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    {t('planner.sharedTipsTitle')}
                  </div>
                  <ul className="text-xs text-stone-600 space-y-1.5 list-disc pl-4">
                    {generatedPlan.sharedIngredientsTips?.map((tip: string, idx: number) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-teal-800">
                    <Leaf className="w-4 h-4 text-teal-600" />
                    {t('planner.antiWasteTitle')}
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {generatedPlan.isLocalFallback
                      ? t('planner.fallbackAntiWaste')
                      : generatedPlan.antiWasteAdvice || t('planner.fallbackAntiWaste')}
                  </p>
                  <div className="flex items-center gap-1.5 text-[11px] text-teal-700 pt-1 font-medium">
                    <PackageCheck className="w-3.5 h-3.5" />
                    <span>{t('planner.pantryUpdated')}</span>
                  </div>
                </div>
              </div>

              {/* Day-by-day meals card list */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
                  {t('planner.weekMealsDetail', {
                    count: generatedPlan.meals?.length || mealCount,
                  })}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {generatedPlan.meals.map((meal: any, idx: number) => {
                    const matchedMain = meal.recipeId
                      ? allRecipes.find((r) => r.id === meal.recipeId)
                      : undefined;
                    const localizedMain = matchedMain
                      ? localizeRecipe(matchedMain, language)
                      : undefined;
                    const matchedStarter = meal.starterRecipeId
                      ? allRecipes.find((r) => r.id === meal.starterRecipeId)
                      : undefined;
                    const localizedStarter = matchedStarter
                      ? localizeRecipe(matchedStarter, language)
                      : undefined;
                    const matchedCheese = meal.cheeseRecipeId
                      ? allRecipes.find((r) => r.id === meal.cheeseRecipeId)
                      : undefined;
                    const localizedCheese = matchedCheese
                      ? localizeRecipe(matchedCheese, language)
                      : undefined;
                    const matchedDessert = meal.dessertRecipeId
                      ? allRecipes.find((r) => r.id === meal.dessertRecipeId)
                      : undefined;
                    const localizedDessert = matchedDessert
                      ? localizeRecipe(matchedDessert, language)
                      : undefined;

                    const dayNames = [
                      t('day.mon'),
                      t('day.tue'),
                      t('day.wed'),
                      t('day.thu'),
                      t('day.fri'),
                      t('day.sat'),
                      t('day.sun'),
                    ];
                    const displayDay =
                      typeof meal.dayIndex === 'number' && meal.daySlot
                        ? `${dayNames[meal.dayIndex] || `#${meal.dayIndex + 1}`} — ${t(
                            meal.daySlot === 'lunch' ? 'day.lunch' : 'day.dinner'
                          )}`
                        : meal.day;
                    const displayTitle = localizedMain?.title || meal.title;
                    const displayDescription = localizedMain?.description || meal.description;
                    const displayStarter = localizedStarter?.title || meal.starter;
                    const displayCheese = localizedCheese?.title || meal.cheese;
                    const displayDessert = localizedDessert?.title || meal.dessert;

                    return (
                    <div
                      key={idx}
                      className="bg-white rounded-xl border border-stone-200 hover:border-emerald-300 transition shadow-xs flex flex-col justify-between overflow-hidden"
                    >
                      <div>
                        <div className="relative h-36 w-full overflow-hidden bg-stone-100">
                          <img
                            src={getMealImageUrl(meal)}
                            alt={displayTitle}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between text-xs">
                            <span className="font-bold text-emerald-900 bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-md shadow-xs">
                              {displayDay}
                            </span>
                            <span className="bg-black/60 text-white flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md">
                              <Clock className="w-3 h-3" />
                              {meal.cookTimeMinutes || 25} min
                            </span>
                          </div>
                        </div>
                        <div className="p-4 pb-0">
                          <h4 className="font-bold text-sm text-stone-900">
                            {displayTitle}
                          </h4>
                          <p className="text-xs text-stone-500 line-clamp-2 mt-0.5">
                            {displayDescription}
                          </p>

                        {(displayStarter || displayCheese || displayDessert) && (
                          <div className="mt-2.5 space-y-1 text-[11px] bg-stone-50/80 border border-stone-200/80 rounded-lg p-2">
                            {displayStarter && (
                              <div className="flex items-start gap-1.5 text-stone-700">
                                <Salad className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span>
                                  <strong className="text-emerald-800">{t('planner.courseStarter')} :</strong>{' '}
                                  {displayStarter}
                                </span>
                              </div>
                            )}
                            {displayCheese && (
                              <div className="flex items-start gap-1.5 text-stone-700">
                                <CheeseIcon className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                                <span>
                                  <strong className="text-amber-800">{t('planner.courseCheese')} :</strong>{' '}
                                  {displayCheese}
                                </span>
                              </div>
                            )}
                            {displayDessert && (
                              <div className="flex items-start gap-1.5 text-stone-700">
                                <CakeSlice className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                                <span>
                                  <strong className="text-rose-800">{t('planner.courseDessert')} :</strong>{' '}
                                  {displayDessert}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                        </div>
                      </div>

                      <div className="mx-4 mb-4 mt-3 pt-2.5 border-t border-stone-100 flex flex-wrap gap-1">
                        {meal.keyIngredients?.map((ing: string, iIdx: number) => (
                          <span
                            key={iIdx}
                            className="text-[10px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md font-medium"
                          >
                            {ing}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {generatedPlan && (() => {
        const matchedRecipes: Recipe[] = [];
        const extraIngredientNames: string[] = [];

        const pushMatchedRecipe = (recipe?: Recipe) => {
          if (recipe && !matchedRecipes.some((x) => x.id === recipe.id)) {
            matchedRecipes.push(recipe);
          }
          return Boolean(recipe);
        };

        generatedPlan.meals?.forEach((m: any) => {
          const mainMatched = pushMatchedRecipe(
            findRecipeByIdOrTitle(m.recipeId, m.title)
          );
          const starterMatched = m.starter
            ? pushMatchedRecipe(findRecipeByIdOrTitle(m.starterRecipeId, m.starter))
            : true;
          const cheeseMatched = m.cheese
            ? pushMatchedRecipe(findRecipeByIdOrTitle(m.cheeseRecipeId, m.cheese))
            : true;
          const dessertMatched = m.dessert
            ? pushMatchedRecipe(findRecipeByIdOrTitle(m.dessertRecipeId, m.dessert))
            : true;

          if (
            (!mainMatched || !starterMatched || !cheeseMatched || !dessertMatched) &&
            Array.isArray(m.keyIngredients)
          ) {
            m.keyIngredients.forEach((ing: string) => {
              const ingLower = ing.toLowerCase();
              const coveredByMatched = matchedRecipes.some((r) =>
                r.ingredients.some((ri) => ri.name.toLowerCase().includes(ingLower) || ingLower.includes(ri.name.toLowerCase()))
              );
              if (!coveredByMatched && !extraIngredientNames.includes(ing)) {
                extraIngredientNames.push(ing);
              }
            });
          }
        });

        const servingsMap: Record<string, number> = {};
        matchedRecipes.forEach((r) => {
          servingsMap[r.id] = servings;
        });

        const aggregated = aggregateIngredients(
          matchedRecipes,
          servingsMap,
          usePantry ? pantryItems : []
        );

        const itemsToBuy: PrintableBuyItem[] = aggregated
          .filter((item) => item.netToBuy > 0)
          .map((item) => ({
            name: item.name,
            quantityLabel: `${Math.round(item.netToBuy * 10) / 10} ${item.unit}`,
            category: item.category,
          }));

        extraIngredientNames.forEach((name) => {
          const alreadyListed = itemsToBuy.some((b) =>
            b.name.toLowerCase().includes(name.toLowerCase())
          );
          if (!alreadyListed) {
            itemsToBuy.push({
              name,
              quantityLabel: `Pour ${servings} pers.`,
              category: 'Ingrédient menu',
            });
          }
        });

        const itemsInPantry: PrintablePantryItem[] = aggregated
          .filter((item) => item.netToBuy <= 0)
          .map((item) => ({
            name: item.name,
            quantityLabel: `${Math.round(item.totalNeeded * 10) / 10} ${item.unit}`,
          }));

        const aiStoreAmounts = Array.isArray(generatedPlan.estimatedBudget?.storeEstimates)
          ? generatedPlan.estimatedBudget.storeEstimates
              .map((s: any) => s?.amount)
              .filter((v: unknown): v is number => typeof v === 'number' && v > 0)
          : [];
        const budgetValues =
          aiStoreAmounts.length > 0
            ? aiStoreAmounts
            : [
                generatedPlan.estimatedBudget?.lidl,
                generatedPlan.estimatedBudget?.leclerc,
                generatedPlan.estimatedBudget?.aldi,
                generatedPlan.estimatedBudget?.intermarche,
                generatedPlan.estimatedBudget?.carrefour,
              ].filter((v): v is number => typeof v === 'number' && v > 0);

        const estimatedMin =
          budgetValues.length > 0 ? Math.min(...budgetValues) : undefined;

        return (
          <PrintShoppingListModal
            isOpen={isPrintModalOpen}
            onClose={() => setIsPrintModalOpen(false)}
            title={t('planner.printTitle')}
            subtitle={t('planner.printSubtitle', {
              count: generatedPlan.meals?.length || mealCount,
              period:
                mealPeriod === 'lunch'
                  ? t('planner.periodLunchShort')
                  : mealPeriod === 'both'
                    ? t('planner.periodBothShort')
                    : t('planner.periodDinnerShort'),
              servings,
              budget: formatRawAmount(budget),
            })}
            meals={(generatedPlan.meals || []).map((m: any) => {
              const matchedMain = m.recipeId
                ? allRecipes.find((r) => r.id === m.recipeId)
                : undefined;
              const matchedStarter = m.starterRecipeId
                ? allRecipes.find((r) => r.id === m.starterRecipeId)
                : undefined;
              const matchedCheese = m.cheeseRecipeId
                ? allRecipes.find((r) => r.id === m.cheeseRecipeId)
                : undefined;
              const matchedDessert = m.dessertRecipeId
                ? allRecipes.find((r) => r.id === m.dessertRecipeId)
                : undefined;

              const dayNames = [
                t('day.mon'),
                t('day.tue'),
                t('day.wed'),
                t('day.thu'),
                t('day.fri'),
                t('day.sat'),
                t('day.sun'),
              ];
              const displayDay =
                typeof m.dayIndex === 'number' && m.daySlot
                  ? `${dayNames[m.dayIndex] || `#${m.dayIndex + 1}`} — ${t(
                      m.daySlot === 'lunch' ? 'day.lunch' : 'day.dinner'
                    )}`
                  : m.day;
              const mainTitle = matchedMain
                ? localizeRecipe(matchedMain, language).title
                : m.title;
              const starterTitle = matchedStarter
                ? localizeRecipe(matchedStarter, language).title
                : m.starter;
              const cheeseTitle = matchedCheese
                ? localizeRecipe(matchedCheese, language).title
                : m.cheese;
              const dessertTitle = matchedDessert
                ? localizeRecipe(matchedDessert, language).title
                : m.dessert;

              return {
                label: displayDay,
                title: [
                  starterTitle ? `${t('planner.courseStarter')}: ${starterTitle}` : null,
                  mainTitle,
                  cheeseTitle ? `${t('planner.courseCheese')}: ${cheeseTitle}` : null,
                  dessertTitle ? `${t('planner.courseDessert')}: ${dessertTitle}` : null,
                ]
                  .filter(Boolean)
                  .join(' • '),
                servings,
              };
            })}
            itemsToBuy={itemsToBuy}
            itemsInPantry={itemsInPantry}
            estimatedTotal={estimatedMin}
            pricesAreAlreadyLocal={true}
          />
        );
      })()}
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import {
  ShoppingBag,
  Store as StoreIcon,
  Sparkles,
  MapPin,
  Car,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  Package,
  Star,
  ExternalLink,
  Scale,
  Award,
  ChevronRight,
  X,
  TrendingDown,
  Info,
  Printer,
  Tag,
  Loader2,
} from 'lucide-react';
import {
  GroundingSource,
  LocalPromoItem,
  PantryItem,
  Recipe,
  UserEnergySettings,
  StoreBrand,
  StoreInfo,
} from '../types';
import {
  aggregateIngredients,
  calculateCookingCost,
  computeBasketComparison,
  getActiveStoreBrandsForCountry,
  getOffersForCountryBrands,
  resolveStoreOfferForBrand,
} from '../utils/calculator';
import { NORMALIZED_PRODUCT_CATALOG } from '../data/initialData';
import { getCountryConfig } from '../data/countries';
import { useI18n } from '../i18n/I18nContext';
import { localizeRecipe } from '../i18n/recipeTranslations';
import { PrintShoppingListModal, PrintableBuyItem } from './PrintShoppingListModal';

interface ShoppingComparatorProps {
  selectedRecipes: Recipe[];
  allRecipes: Recipe[];
  pantryItems: PantryItem[];
  energySettings: UserEnergySettings;
  postalCode: string;
  detectedCity?: string;
  stores?: StoreInfo[];
  onOpenMap?: () => void;
  onRemoveRecipe: (recipeId: string) => void;
  onAddRecipe: (recipeId: string) => void;
}

export const ShoppingComparator: React.FC<ShoppingComparatorProps> = ({
  selectedRecipes,
  allRecipes,
  pantryItems,
  energySettings,
  postalCode,
  detectedCity,
  stores,
  onOpenMap,
  onRemoveRecipe,
  onAddRecipe,
}) => {
  const {
    language,
    t,
    countryCode,
    currencySymbol,
    formatFromEur,
    formatLocalAmount,
    formatUnitPriceFromEur,
    formatComparableUnitLabel,
  } = useI18n();
  const [basketMode, setBasketMode] = useState<'single_store' | 'multi_store' | 'unit_pricing'>('single_store');
  const [selectedSingleStore, setSelectedSingleStore] = useState<StoreBrand>(
    () => getActiveStoreBrandsForCountry(countryCode, stores)[0] || 'Lidl'
  );
  const [customServingsMap, setCustomServingsMap] = useState<Record<string, number>>({});
  const [inspectingIngredientKey, setInspectingIngredientKey] = useState<string | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const [storePromos, setStorePromos] = useState<LocalPromoItem[]>([]);
  const [storePromoSources, setStorePromoSources] = useState<GroundingSource[]>([]);
  const [storePromoDate, setStorePromoDate] = useState<string>('');
  const [isLoadingStorePromos, setIsLoadingStorePromos] = useState(false);
  const promosCacheRef = useRef<
    Record<
      string,
      { promos: LocalPromoItem[]; sources: GroundingSource[]; dateLabel: string }
    >
  >({});

  // Servings multiplier helper
  const handleServingsChange = (recipeId: string, delta: number) => {
    const current = customServingsMap[recipeId] || selectedRecipes.find((r) => r.id === recipeId)?.servings || 4;
    const next = Math.max(1, current + delta);
    setCustomServingsMap({ ...customServingsMap, [recipeId]: next });
  };

  // 1. Calculate cooking energy for all active recipes
  const totalCookingCost = selectedRecipes.reduce((sum, rec) => {
    const cost = calculateCookingCost(rec.cookingMethod, rec.cookTimeMinutes, energySettings);
    return sum + cost.estimatedCost;
  }, 0);

  // 2. Aggregate ingredients across all chosen recipes
  const aggregatedIngredients = aggregateIngredients(
    selectedRecipes,
    customServingsMap,
    pantryItems
  );

  const activeCountryBrands = getActiveStoreBrandsForCountry(countryCode, stores);

  // 3. Compute comparison between single-store baskets and multi-store optimization
  const comparison = computeBasketComparison(
    aggregatedIngredients,
    totalCookingCost,
    allRecipes,
    stores,
    countryCode
  );

  // Keep selectedSingleStore aligned with the active country's supermarkets
  useEffect(() => {
    const validBrands = comparison.singleStores.map((s) => s.storeBrand);
    if (validBrands.length > 0 && !validBrands.includes(selectedSingleStore)) {
      setSelectedSingleStore(validBrands[0]);
    }
  }, [countryCode, comparison.singleStores, selectedSingleStore]);

  const selectedStoreSummary = comparison.singleStores.find(
    (s) => s.storeBrand === selectedSingleStore
  ) || comparison.singleStores[0];

  const selectedStoreRankIndex = Math.max(
    0,
    activeCountryBrands.indexOf(selectedStoreSummary?.storeBrand)
  );

  const totalPeopleServed = selectedRecipes.reduce((sum, r) => {
    return sum + (customServingsMap[r.id] || r.servings);
  }, 0);

  // Helper for inspecting package offers
  const activeInspectionProduct = inspectingIngredientKey
    ? NORMALIZED_PRODUCT_CATALOG[inspectingIngredientKey]
    : null;
  const activeInspectionOffers = activeInspectionProduct
    ? getOffersForCountryBrands(activeInspectionProduct, activeCountryBrands, countryCode)
    : [];

  useEffect(() => {
    if (basketMode !== 'single_store' || !selectedStoreSummary) return;
    const brand = selectedStoreSummary.storeBrand;
    const storeName = selectedStoreSummary.storeName;
    const cityVal = detectedCity || '';
    const cacheKey = `${countryCode}|${brand}|${cityVal}|${postalCode}`;

    if (promosCacheRef.current[cacheKey]) {
      const cached = promosCacheRef.current[cacheKey];
      setStorePromos(cached.promos);
      setStorePromoSources(cached.sources);
      setStorePromoDate(cached.dateLabel);
      setIsLoadingStorePromos(false);
      return;
    }

    let cancelled = false;
    setIsLoadingStorePromos(true);

    const activeCurrency = getCountryConfig(countryCode).currency;
    const params = new URLSearchParams({
      brand,
      storeName,
      city: cityVal,
      postalCode,
      country: countryCode,
      currency: activeCurrency,
    });

    fetch(`/api/promos/store?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const promosList: LocalPromoItem[] = Array.isArray(data.promos) ? data.promos : [];
        const sourcesList: GroundingSource[] = Array.isArray(data.groundingSources)
          ? data.groundingSources
          : [];
        const dateLabel: string = data.dateLabel || '';
        setStorePromos(promosList);
        setStorePromoSources(sourcesList);
        setStorePromoDate(dateLabel);
        if (promosList.length > 0 && !data.geminiError) {
          promosCacheRef.current[cacheKey] = {
            promos: promosList,
            sources: sourcesList,
            dateLabel,
          };
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStorePromos([]);
          setStorePromoSources([]);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingStorePromos(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    basketMode,
    countryCode,
    detectedCity,
    postalCode,
    selectedStoreSummary?.storeBrand,
    selectedStoreSummary?.storeName,
  ]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold uppercase tracking-wider">
            <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
            {t('comp.title')}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-stone-900">
            {detectedCity
              ? postalCode
                ? `${detectedCity} • ${postalCode}`
                : detectedCity
              : postalCode || 'Ma zone'}
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 max-w-2xl">
            {t('comp.subtitle')}
          </p>
          {onOpenMap && (
            <button
              type="button"
              onClick={onOpenMap}
              className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{t('comp.openMap')} →</span>
            </button>
          )}
        </div>

        {/* Selected meals badge & Print action */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {selectedRecipes.length > 0 && (
            <button
              type="button"
              onClick={() => setIsPrintModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-2 shadow-sm transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{t('comp.printList')}</span>
            </button>
          )}

          <div className="bg-stone-50 border border-stone-200 rounded-xl p-3.5 flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-lg">
              {selectedRecipes.length}
            </div>
            <div>
              <div className="text-xs font-bold text-stone-900">
                {t('comp.selectedRecipes', { count: selectedRecipes.length })}
              </div>
              <div className="text-[11px] text-stone-500">
                {totalPeopleServed} pers
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Selected meals strip */}
      {selectedRecipes.length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-stone-700 uppercase tracking-wider">
              {t('shop.includedRecipes')}
            </span>
            <span className="text-stone-500">
              {t('shop.adjustPortions')}
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {selectedRecipes.map((rawRecipe) => {
              const recipe = localizeRecipe(rawRecipe, language);
              const currentServings = customServingsMap[recipe.id] || recipe.servings;
              return (
                <div
                  key={recipe.id}
                  className="flex items-center gap-2 bg-stone-50 hover:bg-stone-100 border border-stone-200 px-3 py-1.5 rounded-xl text-xs transition"
                >
                  <span className="font-bold text-stone-800">{recipe.title}</span>
                  <div className="flex items-center gap-1 bg-white border border-stone-200 rounded-md px-1 py-0.5">
                    <button
                      type="button"
                      onClick={() => handleServingsChange(recipe.id, -1)}
                      className="px-1 text-stone-500 hover:text-stone-900 font-bold"
                    >
                      -
                    </button>
                    <span className="font-semibold text-emerald-700 text-[11px]">
                      {currentServings}p
                    </span>
                    <button
                      type="button"
                      onClick={() => handleServingsChange(recipe.id, 1)}
                      className="px-1 text-stone-500 hover:text-stone-900 font-bold"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveRecipe(recipe.id)}
                    className="text-stone-400 hover:text-red-500 text-xs ml-1"
                    title={t('shop.removeFromBasket')}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* If no recipes selected */}
      {selectedRecipes.length === 0 && (
        <div className="bg-white rounded-2xl p-8 border border-stone-200 text-center space-y-4">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mx-auto">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto">
            <h3 className="text-sm font-bold text-stone-900">
              {t('shop.emptyTitle')}
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              {t('shop.emptySub')}
            </p>
          </div>
          <div className="pt-2 flex flex-wrap justify-center gap-2">
            {allRecipes.slice(0, 3).map((rawR) => {
              const r = localizeRecipe(rawR, language);
              return (
                <button
                  key={r.id}
                  onClick={() => onAddRecipe(r.id)}
                  className="px-3 py-1.5 text-xs bg-stone-100 hover:bg-emerald-50 hover:text-emerald-800 border border-stone-200 rounded-xl font-medium transition"
                >
                  + {r.title}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {selectedRecipes.length > 0 && (
        <>
          {/* OPTIMIZATION MODE SWITCH: Single store vs Multi store vs Unit pricing */}
          <div className="bg-stone-100 p-1.5 rounded-2xl flex flex-col md:flex-row gap-1">
            <button
              type="button"
              id="mode-single-store"
              onClick={() => setBasketMode('single_store')}
              className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 ${
                basketMode === 'single_store'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <StoreIcon className="w-4 h-4 text-emerald-600" />
              <span>{t('shop.modeSingle')}</span>
            </button>

            <button
              type="button"
              id="mode-multi-store"
              onClick={() => setBasketMode('multi_store')}
              className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 ${
                basketMode === 'multi_store'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>{t('shop.modeMulti')}</span>
            </button>

            <button
              type="button"
              id="mode-unit-pricing"
              onClick={() => setBasketMode('unit_pricing')}
              className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 ${
                basketMode === 'unit_pricing'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Scale className="w-4 h-4 text-blue-600" />
              <span>{t('shop.modeUnit')}</span>
            </button>
          </div>

          {/* VIEW 1: SINGLE STORE COMPARISON */}
          {basketMode === 'single_store' && (
            <div className="space-y-6">
              {/* 5 Enseignes Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                {comparison.singleStores.map((store) => {
                  const isSelected = selectedSingleStore === store.storeBrand;
                  const isCheapest = store.storeBrand === comparison.singleStores[0].storeBrand;

                  const brandKey = store.storeBrand.toLowerCase();
                  const brandBadgeStyle =
                    brandKey === 'lidl'
                      ? 'bg-yellow-400 text-blue-900 border-yellow-500'
                      : brandKey === 'aldi' || brandKey.includes('hofer') || brandKey.includes('walmart') || brandKey.includes('tesco') || brandKey.includes('rema')
                      ? 'bg-sky-800 text-white border-sky-900'
                      : brandKey === 'e.leclerc' || brandKey.includes('albert heijn') || brandKey.includes('delhaize')
                      ? 'bg-blue-600 text-white border-blue-700'
                      : brandKey === 'carrefour' || brandKey.includes('colruyt') || brandKey.includes('esselunga')
                      ? 'bg-cyan-700 text-white border-cyan-800'
                      : brandKey.includes('kiwi') || brandKey.includes('mercadona') || brandKey.includes('whole foods') || brandKey.includes('pingo doce')
                      ? 'bg-emerald-700 text-white border-emerald-800'
                      : brandKey.includes('coop') || brandKey.includes('migros') || brandKey.includes('sainsbury')
                      ? 'bg-orange-600 text-white border-orange-700'
                      : 'bg-red-600 text-white border-red-700';

                  return (
                    <div
                      key={store.storeBrand}
                      onClick={() => setSelectedSingleStore(store.storeBrand)}
                      className={`cursor-pointer rounded-2xl p-4 sm:p-5 border transition flex flex-col justify-between ${
                        isSelected
                          ? 'border-emerald-600 bg-white ring-2 ring-emerald-500/20 shadow-sm'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5 mb-2">
                          <span className={`text-[11px] font-black px-2 py-0.5 rounded-md border ${brandBadgeStyle}`}>
                            {store.storeBrand}
                          </span>
                          {isCheapest && (
                            <span className="text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                              {t('shop.cheapest')}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 text-xs text-stone-500 mb-3">
                          <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          <span className="line-clamp-1">
                            {store.storeName} (
                            {store.distanceVerified !== false && store.distanceKm > 0
                              ? `${store.distanceKm} km`
                              : t('shop.outOfRange')}
                            )
                          </span>
                        </div>

                        {/* Cost comparison: Cash checkout vs real recipe portion */}
                        <div className="space-y-2 pt-3 border-t border-stone-100">
                          <div className="flex justify-between items-baseline">
                            <span className="text-xs text-stone-600">{t('shop.cashOut')}</span>
                            <span className="text-lg font-black text-stone-900">
                              {formatFromEur(store.totalCashCheckout)}
                            </span>
                          </div>

                          <div className="flex justify-between items-baseline">
                            <span className="text-xs text-stone-500">{t('shop.realPortionCost')}</span>
                            <span className="text-sm font-bold text-emerald-700">
                              {formatFromEur(store.totalRecipeCost)}
                            </span>
                          </div>

                          <div
                            className="flex justify-between items-baseline text-stone-500 text-[11px] gap-2"
                            title={t('shop.cookingEnergyTip')}
                          >
                            <span>{t('shop.cookingEnergyShared')}</span>
                            <span className="text-right shrink-0">
                              {formatFromEur(store.cookingEnergyCost)}
                              {totalPeopleServed > 0 && (
                                <span className="text-[10px] text-stone-400 ml-1">
                                  ({formatFromEur(store.cookingEnergyCost / totalPeopleServed)}/p)
                                </span>
                              )}
                            </span>
                          </div>

                          <div className="pt-2 border-t border-stone-100 flex justify-between items-baseline font-bold text-xs text-stone-900">
                            <span>{t('shop.totalMealWithCook')}</span>
                            <span className="text-emerald-900">
                              {formatFromEur(store.totalMealCostWithCooking)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                        <span className="text-[11px] text-stone-400">
                          {store.itemsTotalCount === store.itemsAvailableCount
                            ? t('shop.assortmentComplete')
                            : t('shop.missingCount', { n: store.itemsTotalCount - store.itemsAvailableCount })}
                        </span>
                        <span className={`text-xs font-bold ${isSelected ? 'text-emerald-600' : 'text-stone-400'}`}>
                          {isSelected ? t('shop.selected') : t('shop.seeDetail')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Breakdown for Selected Single Store */}
              <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
                  <div>
                    <h3 className="font-extrabold text-base text-stone-900 flex items-center gap-2">
                      <StoreIcon className="w-4 h-4 text-emerald-600" />
                      {t('shop.detailedBasketAt', { store: selectedStoreSummary.storeBrand })}
                    </h3>
                    <p className="text-xs text-stone-500">
                      {t('shop.detailedSub')}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setIsPrintModalOpen(true)}
                      className="px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-emerald-700" />
                      <span>{t('common.print')}</span>
                    </button>
                    <div className="text-right">
                      <span className="text-xs text-stone-400 uppercase font-semibold">
                        {t('shop.totalCheckoutLabel')}
                      </span>
                      <div className="text-lg font-black text-emerald-700">
                        {formatFromEur(selectedStoreSummary.totalCashCheckout)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Daily food promos strip for clicked store */}
                <div className="rounded-2xl bg-amber-50/70 border border-amber-200/90 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Tag className="w-4 h-4 text-amber-600 shrink-0" />
                      <span className="font-extrabold text-xs sm:text-sm text-stone-900">
                        {t('shop.dailyPromosAt', { store: selectedStoreSummary.storeBrand })}
                      </span>
                      {storePromoDate && (
                        <span className="text-[11px] text-stone-500">({storePromoDate})</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={onOpenMap}
                      className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 self-start sm:self-auto"
                    >
                      <span>{t('shop.seeAllMap')}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {isLoadingStorePromos ? (
                    <div className="flex items-center gap-2 text-xs text-stone-500 py-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                      <span>
                        {t('shop.loadingPromos', { store: selectedStoreSummary.storeBrand })}
                      </span>
                    </div>
                  ) : storePromos.length > 0 ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {storePromos.slice(0, 4).map((promo) => (
                          <div
                            key={promo.id}
                            className="bg-white rounded-xl p-3 border border-amber-200/80 flex flex-col justify-between gap-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-bold text-xs text-stone-900 line-clamp-2">
                                {promo.productName}
                              </span>
                              <span className="shrink-0 text-[10px] font-black px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800">
                                {promo.discountLabel}
                              </span>
                            </div>
                            <div className="flex items-baseline justify-between pt-1">
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-sm font-black text-emerald-700">
                                  {formatLocalAmount(promo.promoPrice)}
                                </span>
                                {promo.originalPrice && (
                                  <span className="text-[11px] text-stone-400 line-through">
                                    {formatLocalAmount(promo.originalPrice)}
                                  </span>
                                )}
                              </div>
                              {promo.unitPriceLabel && (
                                <span className="text-[10px] text-stone-500">
                                  {promo.unitPriceLabel}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      {storePromoSources.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 text-[10px] text-stone-500">
                          <span>{t('shop.sources')}</span>
                          {storePromoSources.slice(0, 3).map((src, i) => (
                            <a
                              key={`${src.url}-${i}`}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
                            >
                              <span className="max-w-[160px] truncate">{src.title}</span>
                              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                            </a>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-stone-500">
                      {t('shop.promosMapHint')}
                    </p>
                  )}
                </div>

                {/* Items Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 text-stone-500 font-semibold uppercase tracking-wider text-[10px]">
                        <th className="py-2.5 px-2">{t('shop.thIng')}</th>
                        <th className="py-2.5 px-2">{t('shop.thProd', { store: selectedStoreSummary.storeBrand })}</th>
                        <th className="py-2.5 px-2">{t('shop.thUnit')}</th>
                        <th className="py-2.5 px-2">{t('shop.thSource')}</th>
                        <th className="py-2.5 px-2 text-right">{t('shop.thPack')}</th>
                        <th className="py-2.5 px-2 text-right">{t('shop.thPortion')}</th>
                        <th className="py-2.5 px-2 text-right">{t('shop.thCash')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {aggregatedIngredients.map((item) => {
                        const inPantryFull = item.netToBuy <= 0;
                        const productRef = NORMALIZED_PRODUCT_CATALOG[item.normalizedKey];
                        const offer = resolveStoreOfferForBrand(
                          productRef,
                          selectedStoreSummary.storeBrand,
                          countryCode,
                          selectedStoreRankIndex
                        );

                        if (inPantryFull) {
                          return (
                            <tr key={item.normalizedKey} className="bg-emerald-50/40">
                              <td className="py-3 px-2 font-bold text-stone-900">
                                {item.name} ({item.totalNeeded} {item.unit})
                              </td>
                              <td colSpan={5} className="py-3 px-2 text-emerald-800 font-medium">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[11px] font-bold">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                                  {t('shop.alreadyInPantryRow')}
                                </span>
                              </td>
                              <td className="py-3 px-2 text-right font-bold text-emerald-700">
                                {formatFromEur(0)}
                              </td>
                            </tr>
                          );
                        }

                        if (!offer) {
                          return (
                            <tr key={item.normalizedKey}>
                              <td className="py-3 px-2 font-medium text-stone-800">
                                {item.name} ({Math.round(item.netToBuy)} {item.unit})
                              </td>
                              <td colSpan={5} className="py-3 px-2 text-stone-400 italic">
                                {t('shop.equivProduct')}
                              </td>
                              <td className="py-3 px-2 text-right font-semibold text-stone-700">
                                ~{formatFromEur(2)}
                              </td>
                            </tr>
                          );
                        }

                        // Calculate pack details
                        const packSize = offer.packagingQuantity;
                        let neededInPackUnits = item.netToBuy;
                        if (item.unit === 'kg' && offer.packagingUnit === 'g') {
                          neededInPackUnits = item.netToBuy * 1000;
                        } else if (item.unit === 'g' && offer.packagingUnit === 'kg') {
                          neededInPackUnits = item.netToBuy / 1000;
                        }

                        const packsNeeded = Math.ceil(neededInPackUnits / packSize) || 1;
                        const cashCost = packsNeeded * offer.price;
                        const portionCost = Math.min(cashCost, (neededInPackUnits / packSize) * offer.price);

                        return (
                          <tr key={item.normalizedKey} className="hover:bg-stone-50/60 transition">
                            <td className="py-3 px-2">
                              <div className="font-bold text-stone-900">{item.name}</div>
                              <div className="text-[11px] text-stone-500">
                                {t('shop.requiredLabel')} {Math.round(item.totalNeeded)} {item.unit}
                                {item.inPantry > 0 && ` (-${item.inPantry})`}
                              </div>
                            </td>

                            <td className="py-3 px-2">
                              <div className="font-semibold text-stone-900">
                                {offer.productName}
                              </div>
                              <button
                                type="button"
                                onClick={() => setInspectingIngredientKey(item.normalizedKey)}
                                className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 mt-0.5"
                              >
                                {t('shop.compareFormats')}
                                <ChevronRight className="w-3 h-3" />
                              </button>
                            </td>

                            {/* Unit Price */}
                            <td className="py-3 px-2">
                              <span className="font-black text-stone-900 text-xs">
                                {formatUnitPriceFromEur(offer.pricePerComparableUnit, offer.comparableUnit)}
                              </span>
                            </td>

                            {/* Source & Date */}
                            <td className="py-3 px-2">
                              <div className="flex items-center gap-1 text-[11px] text-stone-700">
                                <Calendar className="w-3 h-3 text-stone-400" />
                                <span>{offer.dateRecorded}</span>
                              </div>
                              <div className="flex items-center gap-1 mt-0.5">
                                <span className="text-[10px] text-stone-500">{offer.source}</span>
                                <span className="text-amber-500 text-[10px] flex">
                                  {Array.from({ length: offer.reliabilityRating }).map((_, i) => (
                                    <Star key={i} className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                                  ))}
                                </span>
                              </div>
                            </td>

                            <td className="py-3 px-2 text-right">
                              <span className="font-medium text-stone-700">
                                {packsNeeded} × {offer.packagingQuantity} {offer.packagingUnit}
                              </span>
                            </td>

                            <td className="py-3 px-2 text-right font-medium text-stone-600">
                              {formatFromEur(portionCost)}
                            </td>

                            <td className="py-3 px-2 text-right">
                              <div className="font-black text-stone-900">
                                {formatFromEur(cashCost)}
                              </div>
                              {packsNeeded > 1 && (
                                <div className="text-[10px] text-stone-400">
                                  ({packsNeeded} {t('shop.packs')})
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: MULTI-STORE OPTIMIZED (WAZE DU PANIER) */}
          {basketMode === 'multi_store' && (
            <div className="space-y-6">
              {/* Arbitrage Banner */}
              <div className="bg-emerald-900 text-white rounded-2xl p-6 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <Car className="w-4 h-4" />
                      {t('shop.multiTitle')}
                    </span>
                    <h3 className="text-xl font-black">
                      {t('shop.multiHeading')} {formatFromEur(comparison.optimizedMultiStore.totalCashCheckout)}
                    </h3>
                    <p className="text-xs text-emerald-100 max-w-xl">
                      {t('shop.multiDesc', { area: detectedCity || postalCode || '' })}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 bg-emerald-800/80 p-3.5 rounded-xl border border-emerald-700 shrink-0">
                    <div className="text-right">
                      <div className="text-[11px] text-emerald-200 uppercase font-semibold">
                        {t('shop.potentialSavings')}
                      </div>
                      <div className="text-2xl font-black text-emerald-300">
                        {comparison.optimizedMultiStore.savingsVsCheapestSingle > 0
                          ? `+${formatFromEur(comparison.optimizedMultiStore.savingsVsCheapestSingle)}`
                          : t('shop.alreadyOptimal')}
                      </div>
                    </div>
                    <div className="h-8 w-px bg-emerald-700" />
                    <div>
                      <div className="text-[11px] text-emerald-200 uppercase font-semibold">
                        {t('shop.extraDistance')}
                      </div>
                      <div className="text-lg font-bold text-white">
                        ~{comparison.optimizedMultiStore.extraDistanceKm} km
                      </div>
                    </div>
                  </div>
                </div>

                {/* Advice banner */}
                <div className="mt-4 pt-3 border-t border-emerald-800/80 text-xs text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>
                    <strong>{t('shop.adviceLabel')}</strong>{' '}
                    {comparison.optimizedMultiStore.savingsVsCheapestSingle > 3.0
                      ? t('shop.adviceWorth', {
                          savings: formatFromEur(comparison.optimizedMultiStore.savingsVsCheapestSingle),
                          km: comparison.optimizedMultiStore.extraDistanceKm,
                        })
                      : t('shop.adviceStaySingle', {
                          savings: formatFromEur(comparison.optimizedMultiStore.savingsVsCheapestSingle),
                          store: comparison.singleStores[0]?.storeBrand || activeCountryBrands[0] || '',
                        })}
                  </span>
                </div>
              </div>

              {/* Grouped lists by store */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
                    {t('shop.roadmapHeading')}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsPrintModalOpen(true)}
                    className="px-3.5 py-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{t('shop.printRoadmap')}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {comparison.optimizedMultiStore.storeBreakdown.map((store) => (
                    <div
                      key={store.storeBrand}
                      className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between pb-2 mb-3 border-b border-stone-100">
                          <div>
                            <span className="font-extrabold text-sm text-stone-900 block">
                              {store.storeBrand}
                            </span>
                            <span className="text-[11px] text-stone-500">
                              {store.storeName}
                            </span>
                          </div>
                          <span className="text-base font-black text-emerald-700">
                            {formatFromEur(store.subtotal)}
                          </span>
                        </div>

                        <ul className="space-y-2.5">
                          {store.items.map((item, idx) => (
                            <li key={idx} className="text-xs space-y-0.5">
                              <div className="flex justify-between font-semibold text-stone-800">
                                <span>{item.ingredientName}</span>
                                <span>{formatFromEur(item.price)}</span>
                              </div>
                              <div className="text-[11px] text-stone-500 line-clamp-1">
                                {item.productName}
                              </div>
                              {item.leftoverInfo && (
                                <div className="text-[10px] text-amber-700 font-medium bg-amber-50 px-1.5 py-0.5 rounded inline-block">
                                  {item.leftoverInfo}
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-4 pt-3 border-t border-stone-100 text-[11px] text-stone-400 flex items-center justify-between">
                        <span>{t('shop.itemsCount', { n: store.items.length })}</span>
                        <span className="text-emerald-700 font-semibold">{t('shop.pickHere')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 3: UNIT PRICING & PACKAGING COMPARISON */}
          {basketMode === 'unit_pricing' && (
            <div className="space-y-6">
              <div className="bg-blue-900 text-white rounded-2xl p-6 shadow-sm">
                <div className="space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-300 flex items-center gap-1.5">
                    <Scale className="w-4 h-4" />
                    {t('shop.unitBadge')}
                  </span>
                  <h3 className="text-xl font-black">
                    {t('shop.unitHeading', { sym: currencySymbol })}
                  </h3>
                  <p className="text-xs text-blue-100 max-w-2xl">
                    {t('shop.unitDesc')}
                  </p>
                </div>
              </div>

              {/* Grid of ingredients with multi-store package comparison */}
              <div className="space-y-4">
                {aggregatedIngredients.map((item) => {
                  const productRef = NORMALIZED_PRODUCT_CATALOG[item.normalizedKey];
                  const offers = getOffersForCountryBrands(
                    productRef,
                    activeCountryBrands,
                    countryCode
                  );
                  const sortedByUnitPrice = [...offers].sort(
                    (a, b) => a.pricePerComparableUnit - b.pricePerComparableUnit
                  );
                  const bestOffer = sortedByUnitPrice[0];
                  const worstOffer = sortedByUnitPrice[sortedByUnitPrice.length - 1];
                  const priceDiffPercent =
                    bestOffer && worstOffer && worstOffer.pricePerComparableUnit > 0
                      ? Math.round(
                          ((worstOffer.pricePerComparableUnit - bestOffer.pricePerComparableUnit) /
                            worstOffer.pricePerComparableUnit) *
                            100
                        )
                      : 0;

                  return (
                    <div
                      key={item.normalizedKey}
                      className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-extrabold text-base text-stone-900">
                              {item.name}
                            </h4>
                            <span className="text-xs text-stone-500">
                              ({t('shop.totalNeed')} {item.totalNeeded} {item.unit})
                            </span>
                          </div>
                          <span className="text-[11px] text-stone-500">
                            {t('shop.catRefUnit', {
                              cat: productRef?.category || '',
                              unit: formatComparableUnitLabel(productRef?.comparableUnit || '€/kg'),
                            })}
                          </span>
                        </div>

                        {priceDiffPercent > 10 && (
                          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0">
                            <Award className="w-4 h-4 text-emerald-600" />
                            {t('shop.upToMinus', { pct: priceDiffPercent })}
                          </div>
                        )}
                      </div>

                      {/* Package offers grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {offers.map((offer, idx) => {
                          const isBest = bestOffer && offer.pricePerComparableUnit === bestOffer.pricePerComparableUnit;

                          return (
                            <div
                              key={idx}
                              className={`p-4 rounded-xl border flex flex-col justify-between transition ${
                                isBest
                                  ? 'bg-emerald-50/60 border-emerald-300 ring-2 ring-emerald-500/20'
                                  : 'bg-stone-50/70 border-stone-200'
                              }`}
                            >
                              <div className="space-y-2">
                                <div className="flex items-start justify-between gap-1">
                                  <span className="font-bold text-xs text-stone-900">
                                    {offer.storeBrand}
                                  </span>
                                  {isBest && (
                                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 flex items-center gap-1">
                                      {t('shop.bestPrice')}
                                    </span>
                                  )}
                                </div>

                                <div className="font-semibold text-xs text-stone-800 leading-snug">
                                  {offer.productName}
                                </div>

                                <div className="text-[11px] text-stone-500">
                                  {t('shop.formatLabel')} <strong>{offer.packagingQuantity} {offer.packagingUnit}</strong>
                                </div>
                              </div>

                              <div className="mt-3 pt-3 border-t border-stone-200/60 flex items-baseline justify-between">
                                <div>
                                  <span className="text-[10px] text-stone-500 block">{t('shop.unitPriceLabel')}</span>
                                  <span className={`text-base font-black ${isBest ? 'text-emerald-800' : 'text-stone-900'}`}>
                                    {formatUnitPriceFromEur(offer.pricePerComparableUnit, offer.comparableUnit)}
                                  </span>
                                </div>

                                <div className="text-right">
                                  <span className="text-[10px] text-stone-400 block">{t('shop.packPriceLabel')}</span>
                                  <span className="text-xs font-bold text-stone-700">
                                    {formatFromEur(offer.price)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Anti-waste leftover suggestions */}
          {comparison.antiWasteSuggestions.length > 0 && (
            <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-stone-900">
                <Layers className="w-4 h-4 text-emerald-600" />
                <span>{t('shop.wasteTitle')}</span>
              </div>
              <p className="text-xs text-stone-600">
                {t('shop.wasteDesc')}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {comparison.antiWasteSuggestions.map((sug, idx) => {
                  const matchingRecipe = allRecipes.find((r) =>
                    sug.suggestedRecipeTitles.includes(r.title)
                  );

                  return (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-stone-900 flex items-center gap-1.5">
                          <span>{sug.ingredientName}</span>
                          <span className="text-[10px] text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded font-semibold">
                            {t('shop.leftoverBadge')} {sug.leftoverAmount}
                          </span>
                        </div>
                        <div className="text-stone-500 text-[11px] mt-0.5">
                          {t('shop.suggestedRecipes')} {sug.suggestedRecipeTitles.join(', ')}
                        </div>
                      </div>

                      {matchingRecipe && (
                        <button
                          type="button"
                          onClick={() => onAddRecipe(matchingRecipe.id)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shrink-0 shadow-xs"
                        >
                          {t('shop.addToMenu')}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Detail Inspector Modal for an Ingredient */}
      {activeInspectionProduct && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-xl shadow-xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
                  <Scale className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-stone-900">
                    {activeInspectionProduct.displayName}
                  </h3>
                  <span className="text-xs text-stone-500">
                    {t('shop.inspectorSub', {
                      unit: formatComparableUnitLabel(activeInspectionProduct.comparableUnit),
                    })}
                  </span>
                </div>
              </div>

              <button
                onClick={() => setInspectingIngredientKey(null)}
                className="text-stone-400 hover:text-stone-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {activeInspectionOffers.map((offer, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl border border-stone-200 bg-stone-50 hover:bg-stone-100/70 transition flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-bold text-stone-900 flex items-center gap-2">
                      <span>{offer.productName}</span>
                      <span className="text-[10px] bg-stone-200 text-stone-800 px-1.5 py-0.2 rounded font-semibold">
                        {offer.storeBrand}
                      </span>
                    </div>
                    <div className="text-stone-500 text-[11px] mt-0.5">
                      {t('shop.formatLabel')} {offer.packagingQuantity} {offer.packagingUnit} • {t('shop.sourceShort')} {offer.source} ({offer.dateRecorded})
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-black text-emerald-800 text-sm">
                      {formatUnitPriceFromEur(offer.pricePerComparableUnit, offer.comparableUnit)}
                    </div>
                    <div className="text-[11px] text-stone-500">
                      {t('shop.packShort')} {formatFromEur(offer.price)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-3 border-t border-stone-100">
              <button
                onClick={() => setInspectingIngredientKey(null)}
                className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-bold"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedRecipes.length > 0 && (() => {
        const printableItemsToBuy: PrintableBuyItem[] = [];
        const printableInPantry = aggregatedIngredients
          .filter((item) => item.netToBuy <= 0)
          .map((item) => ({
            name: item.name,
            quantityLabel: `${Math.round(item.totalNeeded * 10) / 10} ${item.unit}`,
          }));

        aggregatedIngredients
          .filter((item) => item.netToBuy > 0)
          .forEach((item) => {
            const productRef = NORMALIZED_PRODUCT_CATALOG[item.normalizedKey];
            const offer = resolveStoreOfferForBrand(
              productRef,
              selectedStoreSummary.storeBrand,
              countryCode,
              selectedStoreRankIndex
            );

            if (!offer) {
              printableItemsToBuy.push({
                name: item.name,
                quantityLabel: `${Math.round(item.netToBuy * 10) / 10} ${item.unit}`,
                category: item.category,
                estimatedPrice: 2.0,
              });
              return;
            }

            let neededInPackUnits = item.netToBuy;
            if (item.unit === 'kg' && offer.packagingUnit === 'g') {
              neededInPackUnits = item.netToBuy * 1000;
            } else if (item.unit === 'g' && offer.packagingUnit === 'kg') {
              neededInPackUnits = item.netToBuy / 1000;
            }
            const packsNeeded = Math.ceil(neededInPackUnits / offer.packagingQuantity) || 1;
            const cashCost = packsNeeded * offer.price;

            printableItemsToBuy.push({
              name: item.name,
              quantityLabel: `${Math.round(item.netToBuy * 10) / 10} ${item.unit}`,
              category: item.category,
              productLabel: `${offer.productName} (${packsNeeded} × ${offer.packagingQuantity} ${offer.packagingUnit})`,
              estimatedPrice: cashCost,
            });
          });

        const isMultiStore = basketMode === 'multi_store';

        return (
          <PrintShoppingListModal
            isOpen={isPrintModalOpen}
            onClose={() => setIsPrintModalOpen(false)}
            title={t('planner.printTitle')}
            subtitle={
              isMultiStore
                ? `${t('comp.multiStore')} • ${detectedCity ? (postalCode ? `${detectedCity} (${postalCode})` : detectedCity) : postalCode || ''}`
                : `${selectedStoreSummary.storeBrand} • ${detectedCity ? (postalCode ? `${detectedCity} (${postalCode})` : detectedCity) : postalCode || ''}`
            }
            meals={selectedRecipes.map((r) => ({
              title: localizeRecipe(r, language).title,
              servings: customServingsMap[r.id] || r.servings,
            }))}
            itemsToBuy={printableItemsToBuy}
            itemsInPantry={printableInPantry}
            estimatedTotal={
              isMultiStore
                ? comparison.optimizedMultiStore.totalCashCheckout
                : selectedStoreSummary.totalCashCheckout
            }
            multiStoreGroups={
              isMultiStore
                ? comparison.optimizedMultiStore.storeBreakdown.map((s) => ({
                    storeBrand: s.storeBrand,
                    storeName: s.storeName,
                    subtotal: s.subtotal,
                    items: s.items,
                  }))
                : undefined
            }
          />
        );
      })()}
    </div>
  );
};

import {
  COOKING_EQUIPMENTS,
  NORMALIZED_PRODUCT_CATALOG,
} from '../data/initialData';
import { CountryCode, getCountryConfig } from '../data/countries';
import {
  AntiWasteRecipeSuggestion,
  CookingMethod,
  MultiStoreOptimizedBasket,
  NormalizedProductReference,
  PantryDeductionItem,
  PantryDeductionSummary,
  PantryItem,
  Recipe,
  SingleStoreBasketSummary,
  StoreBrand,
  StoreInfo,
  StoreProductPrice,
  UserAppliance,
  UserEnergySettings,
} from '../types';

export const KWH_PER_THERM = 29.3001; // 1 therm = 29.3001 kWh

export interface CookingCostResult {
  equipmentLabel: string;
  energyType: 'electricity' | 'gas' | 'none';
  powerWatts: number;
  powerKw: number;
  loadFactor: number;
  effectivePowerKw: number;
  durationMinutes: number;
  durationHours: number;
  totalKwh: number;
  totalTherms?: number;
  pricePerKwh: number;
  pricePerTherm?: number;
  gasPricingUnit?: 'kwh' | 'therm';
  estimatedCost: number;
  formulaDescription: string;
}

function getDefaultCategoryLoadFactor(category?: UserAppliance['category']): number {
  switch (category) {
    case 'oven':
      return 0.65;
    case 'hob':
      return 0.60;
    case 'air_fryer':
      return 0.75;
    case 'pressure_cooker':
      return 0.50;
    case 'microwave':
      return 0.90;
    default:
      return 0.70;
  }
}

export function calculateCookingCost(
  method: CookingMethod | string,
  durationMinutes: number,
  settings: UserEnergySettings,
  customPowerWatts?: number,
  customEnergyType?: 'electricity' | 'gas',
  loadFactorOverride?: number
): CookingCostResult {
  const predefined = COOKING_EQUIPMENTS.find((e) => e.id === method);
  const customApp = settings.customAppliances?.find((a) => a.id === method);

  const label = customApp?.name || predefined?.label || 'Appareil de cuisson';
  const energyType: 'electricity' | 'gas' | 'none' =
    customEnergyType ||
    customApp?.energyType ||
    predefined?.energyType ||
    'electricity';

  const defaultWatts =
    customPowerWatts !== undefined
      ? customPowerWatts
      : customApp?.powerWatts ||
        (customApp?.gasConsumptionKw ? customApp.gasConsumptionKw * 1000 : undefined) ||
        predefined?.defaultPowerWatts ||
        1500;

  if (energyType === 'none' || durationMinutes <= 0 || defaultWatts === 0) {
    return {
      equipmentLabel: label,
      energyType: 'none',
      powerWatts: 0,
      powerKw: 0,
      loadFactor: 0,
      effectivePowerKw: 0,
      durationMinutes,
      durationHours: 0,
      totalKwh: 0,
      pricePerKwh: 0,
      estimatedCost: 0,
      formulaDescription: 'Préparation sans cuisson ou à froid (0,00 €)',
    };
  }

  const loadFactor =
    loadFactorOverride !== undefined
      ? Math.max(0.1, Math.min(1, loadFactorOverride))
      : predefined?.defaultLoadFactor ?? getDefaultCategoryLoadFactor(customApp?.category);

  const powerKw = defaultWatts / 1000;
  const effectivePowerKw = powerKw * loadFactor;
  const durationHours = durationMinutes / 60;
  const totalKwh = effectivePowerKw * durationHours;
  const totalTherms = totalKwh / KWH_PER_THERM;

  let estimatedCost = 0;
  let formulaDescription = '';
  let effectivePricePerKwh = 0;
  let effectivePricePerTherm = 0;
  const loadPctText = loadFactor < 0.995 ? ` × ${Math.round(loadFactor * 100)}% (thermostat)` : '';

  if (energyType === 'gas') {
    const isTherm = settings.gasPricingUnit === 'therm';
    effectivePricePerTherm = settings.gasPricePerTherm || settings.gasPricePerKwh * KWH_PER_THERM;
    effectivePricePerKwh = isTherm ? effectivePricePerTherm / KWH_PER_THERM : settings.gasPricePerKwh;

    if (isTherm) {
      estimatedCost = totalTherms * effectivePricePerTherm;
      formulaDescription = `${powerKw.toFixed(1)} kW${loadPctText} × ${durationHours.toFixed(
        2
      )} h = ${totalKwh.toFixed(2)} kWh (${totalTherms.toFixed(
        3
      )} therms) × ${effectivePricePerTherm.toFixed(2)} €/therm = ${estimatedCost.toFixed(2)} €`;
    } else {
      estimatedCost = totalKwh * effectivePricePerKwh;
      formulaDescription = `${powerKw.toFixed(1)} kW${loadPctText} × ${durationHours.toFixed(
        2
      )} h = ${totalKwh.toFixed(2)} kWh × ${effectivePricePerKwh.toFixed(
        4
      )} €/kWh = ${estimatedCost.toFixed(2)} €`;
    }
  } else {
    effectivePricePerKwh = settings.electricityPricePerKwh;
    estimatedCost = totalKwh * effectivePricePerKwh;
    formulaDescription = `${powerKw.toFixed(1)} kW${loadPctText} × ${durationHours.toFixed(
      2
    )} h = ${totalKwh.toFixed(2)} kWh × ${effectivePricePerKwh.toFixed(
      4
    )} €/kWh = ${estimatedCost.toFixed(2)} €`;
  }

  return {
    equipmentLabel: label,
    energyType,
    powerWatts: defaultWatts,
    powerKw,
    loadFactor,
    effectivePowerKw,
    durationMinutes,
    durationHours,
    totalKwh,
    totalTherms,
    pricePerKwh: effectivePricePerKwh,
    pricePerTherm: effectivePricePerTherm,
    gasPricingUnit: settings.gasPricingUnit,
    estimatedCost: Math.round(estimatedCost * 100) / 100,
    formulaDescription,
  };
}

export interface AggregatedIngredient {
  normalizedKey: string;
  name: string;
  category: string;
  unit: string;
  totalNeeded: number;
  inPantry: number;
  netToBuy: number;
  recipesUsedIn: string[];
}

export function aggregateIngredients(
  recipes: Recipe[],
  servingsScaleMap: Record<string, number>, // recipeId -> custom servings
  pantry: PantryItem[]
): AggregatedIngredient[] {
  const map: Record<string, AggregatedIngredient> = {};

  recipes.forEach((rec) => {
    const scale = (servingsScaleMap[rec.id] || rec.servings) / rec.servings;
    rec.ingredients.forEach((ing) => {
      const key = ing.normalizedKey || ing.name.toLowerCase().replace(/\s+/g, '_');
      const scaledQty = ing.quantity * scale;

      if (!map[key]) {
        map[key] = {
          normalizedKey: key,
          name: ing.name,
          category: ing.estimatedProductCategory,
          unit: ing.unit,
          totalNeeded: 0,
          inPantry: 0,
          netToBuy: 0,
          recipesUsedIn: [],
        };
      }
      map[key].totalNeeded += scaledQty;
      if (!map[key].recipesUsedIn.includes(rec.title)) {
        map[key].recipesUsedIn.push(rec.title);
      }
    });
  });

  // Subtract pantry availability
  Object.values(map).forEach((item) => {
    const pantryMatch = pantry.find(
      (p) => p.normalizedKey === item.normalizedKey || p.name.toLowerCase().includes(item.name.toLowerCase())
    );
    if (pantryMatch) {
      // Direct or normalized unit match
      item.inPantry = pantryMatch.quantity;
      item.netToBuy = Math.max(0, item.totalNeeded - item.inPantry);
    } else {
      item.inPantry = 0;
      item.netToBuy = item.totalNeeded;
    }
  });

  return Object.values(map);
}

export interface StoreBasketComparisonResult {
  singleStores: SingleStoreBasketSummary[];
  optimizedMultiStore: MultiStoreOptimizedBasket;
  sharedIngredientsCount: number;
  antiWasteSuggestions: {
    ingredientName: string;
    leftoverAmount: string;
    suggestedRecipeTitles: string[];
  }[];
}

const FRANCE_DEFAULT_BRANDS: StoreBrand[] = [
  'Lidl',
  'E.Leclerc',
  'Aldi',
  'Intermarché',
  'Carrefour',
];

const FRANCE_ONLY_BRANDS = new Set<string>(['E.Leclerc', 'Intermarché']);

export function buildCountryFallbackStores(
  countryCode: CountryCode,
  postalCode?: string,
  city?: string
): StoreInfo[] {
  const cfg = getCountryConfig(countryCode);
  const preset = cfg.presets[0];
  const resolvedPostal = postalCode?.trim() || preset?.code || '';
  const resolvedCity = city?.trim() || preset?.label || cfg.name;

  return cfg.popularChains.slice(0, 5).map((chainName, idx) => ({
    id: `fallback-${countryCode.toLowerCase()}-${idx}`,
    brand: chainName,
    name: `${chainName}${resolvedCity ? ` (${resolvedCity})` : ''}`,
    type: idx === 1 ? 'Hypermarché' : 'Supermarché',
    postalCode: resolvedPostal,
    city: resolvedCity,
    address: `${resolvedCity}${resolvedPostal ? ` (${resolvedPostal})` : ''}`,
    distanceKm: 0,
    distanceVerified: false,
    hasDrive: idx % 2 === 0,
    source: 'default',
  }));
}

export function getActiveStoreBrandsForCountry(
  countryCode: CountryCode = 'FR',
  detectedStores?: StoreInfo[]
): StoreBrand[] {
  if (countryCode === 'FR') {
    return [...FRANCE_DEFAULT_BRANDS];
  }

  const cfg = getCountryConfig(countryCode);
  const popular = cfg.popularChains;
  const popularSet = new Set<string>(popular);
  const picked: StoreBrand[] = [];
  const seen = new Set<string>();

  const validDetected = (detectedStores || []).filter((s) => {
    const brand = s.brand?.trim();
    if (!brand) return false;
    // Never carry over stale French-only stores when switched to another country
    if (FRANCE_ONLY_BRANDS.has(brand) && !popularSet.has(brand)) return false;
    return true;
  });

  // 1. Prioritize real detected stores that match known chains in the country
  for (const store of validDetected) {
    if (popularSet.has(store.brand) && !seen.has(store.brand)) {
      seen.add(store.brand);
      picked.push(store.brand);
    }
    if (picked.length >= 5) break;
  }

  // 2. Include any other real detected local supermarkets in that area
  if (picked.length < 5) {
    for (const store of validDetected) {
      if (!seen.has(store.brand)) {
        seen.add(store.brand);
        picked.push(store.brand);
      }
      if (picked.length >= 5) break;
    }
  }

  // 3. Complete up to 5 with the country's popular chains
  if (picked.length < 5) {
    for (const chain of popular) {
      if (!seen.has(chain)) {
        seen.add(chain);
        picked.push(chain);
      }
      if (picked.length >= 5) break;
    }
  }

  return picked;
}

function getBrandTierFactor(brand: StoreBrand, rankIndex: number): number {
  const lower = brand.toLowerCase();
  if (
    [
      'lidl',
      'aldi',
      'hofer (aldi)',
      'rema 1000',
      'kiwi',
      'biedronka',
      'willys',
      'colruyt',
      'mercadona',
      'dia',
      'walmart',
      'netto',
      'denner',
    ].some((k) => lower.includes(k))
  ) {
    return 0.95;
  }

  if (
    [
      'e.leclerc',
      'asda',
      'tesco',
      'continente',
      'carrefour',
      'auchan',
      'jumbo',
      'coop extra',
      'kroger',
      'target',
      'kaufland',
      'costco',
      'esselunga',
    ].some((k) => lower.includes(k))
  ) {
    return 1.0;
  }

  if (
    [
      'whole foods',
      'grand frais',
      'monoprix',
      'biocoop',
      'meny',
    ].some((k) => lower.includes(k))
  ) {
    return 1.14;
  }

  // Standard supermarket tier + gentle spread fallback for unknown local banners
  return rankIndex === 0 ? 0.97 : rankIndex === 1 ? 1.01 : 1.05;
}

function deterministicProductBrandDelta(brand: string, key: string): number {
  const seed = `${brand}|${key}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  // Small deterministic variation between -3.5% and +3.5%
  return ((hash % 71) - 35) / 1000;
}

export function resolveStoreOfferForBrand(
  productRef: NormalizedProductReference | undefined,
  brand: StoreBrand,
  countryCode: CountryCode = 'FR',
  brandRankIndex = 0
): StoreProductPrice | null {
  if (!productRef || productRef.storeOffers.length === 0) return null;

  const exact = productRef.storeOffers.find((o) => o.storeBrand === brand);
  if (exact) {
    if (countryCode === 'FR') {
      return exact;
    }
    return {
      ...exact,
      productName: `${productRef.displayName} (${exact.packagingQuantity} ${exact.packagingUnit})`,
      source: 'Open Prices',
    };
  }

  const sortedByPrice = [...productRef.storeOffers].sort((a, b) => a.price - b.price);
  const medianOffer =
    sortedByPrice[Math.floor(sortedByPrice.length / 2)] || sortedByPrice[0];
  const tierFactor = getBrandTierFactor(brand, brandRankIndex);
  const variation = deterministicProductBrandDelta(brand, productRef.ingredientKey);
  const multiplier = Math.max(0.84, Math.min(1.28, tierFactor + variation));

  const scaledPrice = Math.max(0.25, Math.round(medianOffer.price * multiplier * 100) / 100);
  const priceRatio = medianOffer.price > 0 ? scaledPrice / medianOffer.price : multiplier;
  const scaledUnitPrice =
    Math.round(medianOffer.pricePerComparableUnit * priceRatio * 100) / 100;

  return {
    storeId: `store_${brand.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    storeBrand: brand,
    productName: `${productRef.displayName} (${medianOffer.packagingQuantity} ${medianOffer.packagingUnit})`,
    brandName: brand,
    packagingQuantity: medianOffer.packagingQuantity,
    packagingUnit: medianOffer.packagingUnit,
    price: scaledPrice,
    pricePerComparableUnit: scaledUnitPrice,
    comparableUnit: medianOffer.comparableUnit,
    dateRecorded: medianOffer.dateRecorded,
    source: 'Open Prices',
    reliabilityRating: 4,
    nutriscore: medianOffer.nutriscore,
  };
}

export function getOffersForCountryBrands(
  productRef: NormalizedProductReference | undefined,
  brands: StoreBrand[],
  countryCode: CountryCode = 'FR'
): StoreProductPrice[] {
  if (!productRef) return [];
  const offers: StoreProductPrice[] = [];
  brands.forEach((brand, idx) => {
    const resolved = resolveStoreOfferForBrand(productRef, brand, countryCode, idx);
    if (resolved) {
      offers.push(resolved);
    }
  });
  return offers;
}

export function computeBasketComparison(
  aggregatedIngredients: AggregatedIngredient[],
  cookingEnergyTotal: number,
  allRecipes: Recipe[],
  stores?: StoreInfo[],
  countryCode: CountryCode = 'FR'
): StoreBasketComparisonResult {
  const storeBrands = getActiveStoreBrandsForCountry(countryCode, stores);
  const countryCfg = getCountryConfig(countryCode);
  const defaultCityLabel = countryCfg.presets[0]?.label || countryCfg.name;

  const defaultFrenchNamesMap: Record<string, string> = {
    Lidl: 'Lidl Supermarché & Drive / Click',
    'E.Leclerc': 'E.Leclerc Drive',
    Aldi: 'Aldi Marché Drive',
    Intermarché: 'Intermarché Super',
    Carrefour: 'Carrefour Market',
  };

  const defaultFrenchDistances: Record<string, number> = {
    Lidl: 1.5,
    'E.Leclerc': 3.4,
    Aldi: 2.0,
    Intermarché: 2.2,
    Carrefour: 1.8,
  };

  const storeNamesMap: Record<string, string> = {};
  const storeDistances: Record<string, number> = {};
  const storeDistanceVerified: Record<string, boolean> = {};

  storeBrands.forEach((brand, idx) => {
    if (countryCode === 'FR') {
      storeNamesMap[brand] = defaultFrenchNamesMap[brand] || brand;
      storeDistances[brand] = defaultFrenchDistances[brand] ?? 2.0;
      storeDistanceVerified[brand] = true;
    } else {
      storeNamesMap[brand] = `${brand} (${defaultCityLabel})`;
      storeDistances[brand] = 0;
      storeDistanceVerified[brand] = false;
    }

    if (stores && stores.length > 0) {
      const matching = stores
        .filter((s) => s.brand === brand)
        .sort((a, b) => a.distanceKm - b.distanceKm);
      if (matching.length > 0) {
        storeNamesMap[brand] = matching[0].name;
        storeDistances[brand] = matching[0].distanceKm;
        storeDistanceVerified[brand] =
          matching[0].distanceVerified !== false &&
          (matching[0].source === 'openstreetmap' ||
            matching[0].source === 'google_places' ||
            matching[0].distanceKm > 0);
      } else if (
        countryCode === 'FR' &&
        stores.some((s) => s.source === 'openstreetmap' || s.source === 'google_places')
      ) {
        // Real nearby map scan ran in France, so unmatched brands are outside radius
        storeDistanceVerified[brand] = false;
        storeDistances[brand] = 0;
      }
    }
  });

  // 1. Single-store summaries
  const singleStores: SingleStoreBasketSummary[] = storeBrands.map((brand, brandIdx) => {
    let totalCashCheckout = 0;
    let totalRecipeCost = 0;
    let itemsAvailableCount = 0;

    aggregatedIngredients.forEach((item) => {
      if (item.netToBuy <= 0) {
        // Already fully covered by pantry!
        return;
      }

      const productRef = NORMALIZED_PRODUCT_CATALOG[item.normalizedKey];
      const offer = resolveStoreOfferForBrand(productRef, brand, countryCode, brandIdx);

      if (offer) {
        itemsAvailableCount++;
        // Calculate packs needed
        const packSize = offer.packagingQuantity;
        let neededInPackUnits = item.netToBuy;

        // Unit adjustments (e.g. kg to g, cl to ml)
        if (item.unit === 'kg' && offer.packagingUnit === 'g') {
          neededInPackUnits = item.netToBuy * 1000;
        } else if (item.unit === 'g' && offer.packagingUnit === 'kg') {
          neededInPackUnits = item.netToBuy / 1000;
        } else if (item.unit === 'cl' && offer.packagingUnit === 'ml') {
          neededInPackUnits = item.netToBuy * 10;
        } else if (item.unit === 'l' && offer.packagingUnit === 'ml') {
          neededInPackUnits = item.netToBuy * 1000;
        }

        const packsNeeded = Math.ceil(neededInPackUnits / packSize) || 1;
        const cashCost = packsNeeded * offer.price;
        const portionCost = (neededInPackUnits / packSize) * offer.price;

        totalCashCheckout += cashCost;
        totalRecipeCost += Math.min(cashCost, portionCost);
      } else {
        // Fallback estimate if store catalog missing this specific item
        const fallbackUnitCost = 2.0;
        totalCashCheckout += fallbackUnitCost;
        totalRecipeCost += fallbackUnitCost;
      }
    });

    return {
      storeBrand: brand,
      storeName: storeNamesMap[brand],
      distanceKm: storeDistances[brand],
      distanceVerified: storeDistanceVerified[brand],
      totalCashCheckout: Math.round(totalCashCheckout * 100) / 100,
      totalRecipeCost: Math.round(totalRecipeCost * 100) / 100,
      itemsAvailableCount,
      itemsTotalCount: aggregatedIngredients.filter((i) => i.netToBuy > 0).length,
      cookingEnergyCost: Math.round(cookingEnergyTotal * 100) / 100,
      totalMealCostWithCooking: Math.round((totalRecipeCost + cookingEnergyTotal) * 100) / 100,
    };
  });

  // Sort single stores by checkout price
  singleStores.sort((a, b) => a.totalCashCheckout - b.totalCashCheckout);
  const bestSingle = singleStores[0];

  // 2. Multi-store optimization (strictly across active country stores)
  let multiStoreTotalCash = 0;
  let multiStoreTotalRecipeCost = 0;
  const storeBreakdownMap: Record<string, { items: any[]; subtotal: number }> = {};
  storeBrands.forEach((b) => {
    storeBreakdownMap[b] = { items: [], subtotal: 0 };
  });

  const antiWasteSuggestions: {
    ingredientName: string;
    leftoverAmount: string;
    suggestedRecipeTitles: string[];
  }[] = [];

  aggregatedIngredients.forEach((item) => {
    if (item.netToBuy <= 0) return;

    const productRef = NORMALIZED_PRODUCT_CATALOG[item.normalizedKey];
    const activeOffers = getOffersForCountryBrands(productRef, storeBrands, countryCode);
    if (!productRef || activeOffers.length === 0) return;

    // Find the offer with lowest cash checkout for the needed amount
    let bestOffer: {
      offer: StoreProductPrice;
      packs: number;
      cashCost: number;
      portionCost: number;
      leftover: number;
    } | null = null;

    for (const offer of activeOffers) {
      const packSize = offer.packagingQuantity;
      let neededInPackUnits = item.netToBuy;

      if (item.unit === 'kg' && offer.packagingUnit === 'g') {
        neededInPackUnits = item.netToBuy * 1000;
      } else if (item.unit === 'g' && offer.packagingUnit === 'kg') {
        neededInPackUnits = item.netToBuy / 1000;
      } else if (item.unit === 'cl' && offer.packagingUnit === 'ml') {
        neededInPackUnits = item.netToBuy * 10;
      } else if (item.unit === 'l' && offer.packagingUnit === 'ml') {
        neededInPackUnits = item.netToBuy * 1000;
      }

      const packs = Math.ceil(neededInPackUnits / packSize) || 1;
      const cashCost = packs * offer.price;
      const portionCost = Math.min(cashCost, (neededInPackUnits / packSize) * offer.price);
      const leftover = packs * packSize - neededInPackUnits;

      if (!bestOffer || cashCost < bestOffer.cashCost) {
        bestOffer = { offer, packs, cashCost, portionCost, leftover };
      }
    }

    if (bestOffer) {
      const { offer, packs, cashCost, portionCost, leftover } = bestOffer;
      multiStoreTotalCash += cashCost;
      multiStoreTotalRecipeCost += portionCost;

      const brand = offer.storeBrand as StoreBrand;
      if (!storeBreakdownMap[brand]) {
        storeBreakdownMap[brand] = { items: [], subtotal: 0 };
      }

      let leftoverInfo = '';
      if (leftover > 0 && leftover >= offer.packagingQuantity * 0.2) {
        leftoverInfo = `Reste : ${Math.round(leftover)} ${offer.packagingUnit}`;

        // Find other recipes in catalogue that use this ingredient
        const matchingOtherRecipes = allRecipes
          .filter(
            (r) =>
              r.ingredients.some((i) => i.normalizedKey === item.normalizedKey) &&
              !item.recipesUsedIn.includes(r.title)
          )
          .map((r) => r.title);

        if (matchingOtherRecipes.length > 0 && !antiWasteSuggestions.some(s => s.ingredientName === item.name)) {
          antiWasteSuggestions.push({
            ingredientName: item.name,
            leftoverAmount: `${Math.round(leftover)} ${offer.packagingUnit}`,
            suggestedRecipeTitles: matchingOtherRecipes,
          });
        }
      }

      storeBreakdownMap[brand].items.push({
        ingredientName: item.name,
        productName: offer.productName,
        packs,
        price: Math.round(cashCost * 100) / 100,
        recipeCost: Math.round(portionCost * 100) / 100,
        leftoverInfo,
      });
      storeBreakdownMap[brand].subtotal += cashCost;
    }
  });

  const activeBrandsList = storeBrands.filter(
    (brand) => (storeBreakdownMap[brand]?.items.length || 0) > 0
  );
  const activeStoresCount = activeBrandsList.length;

  const verifiedActiveDistances = activeBrandsList
    .filter((b) => storeDistanceVerified[b] && storeDistances[b] > 0)
    .map((b) => storeDistances[b]);

  const extraDistanceKm =
    activeStoresCount > 1 && verifiedActiveDistances.length > 1
      ? Math.max(
          0.5,
          (verifiedActiveDistances.reduce((sum, d) => sum + d, 0) -
            Math.min(...verifiedActiveDistances)) *
            0.65
        )
      : activeStoresCount > 1
      ? Math.max(
          1.2,
          activeBrandsList.reduce((sum, b) => sum + (storeDistances[b] || 2), 0) * 0.6
        )
      : 0;
  const savingsVsCheapestSingle = Math.max(
    0,
    (bestSingle?.totalCashCheckout || 0) - multiStoreTotalCash
  );

  const optimizedMultiStore: MultiStoreOptimizedBasket = {
    totalCashCheckout: Math.round(multiStoreTotalCash * 100) / 100,
    totalRecipeCost: Math.round(multiStoreTotalRecipeCost * 100) / 100,
    cookingEnergyCost: Math.round(cookingEnergyTotal * 100) / 100,
    totalMealCostWithCooking: Math.round((multiStoreTotalRecipeCost + cookingEnergyTotal) * 100) / 100,
    savingsVsCheapestSingle: Math.round(savingsVsCheapestSingle * 100) / 100,
    extraDistanceKm: Math.round(extraDistanceKm * 10) / 10,
    storeBreakdown: storeBrands
      .filter((brand) => (storeBreakdownMap[brand]?.items.length || 0) > 0)
      .map((brand) => ({
        storeBrand: brand,
        storeName: storeNamesMap[brand],
        items: storeBreakdownMap[brand].items,
        subtotal: Math.round(storeBreakdownMap[brand].subtotal * 100) / 100,
      })),
  };

  const sharedIngredientsCount = aggregatedIngredients.filter(
    (i) => i.recipesUsedIn.length > 1
  ).length;

  return {
    singleStores,
    optimizedMultiStore,
    sharedIngredientsCount,
    antiWasteSuggestions,
  };
}

/**
 * Deduct ingredients used in a cooked recipe from the user's pantry inventory.
 */
export function deductRecipeIngredientsFromPantry(
  recipe: Recipe,
  servings: number,
  currentPantry: PantryItem[]
): {
  updatedPantry: PantryItem[];
  summary: PantryDeductionSummary;
} {
  const scale = servings / recipe.servings;
  const updatedPantry: PantryItem[] = JSON.parse(JSON.stringify(currentPantry));
  const deductions: PantryDeductionItem[] = [];

  recipe.ingredients.forEach((ing) => {
    const needed = ing.quantity * scale;

    // Find pantry match by normalizedKey or name similarity
    const pantryIndex = updatedPantry.findIndex(
      (p) =>
        p.normalizedKey === ing.normalizedKey ||
        p.name.toLowerCase().includes(ing.name.toLowerCase()) ||
        ing.name.toLowerCase().includes(p.name.toLowerCase())
    );

    if (pantryIndex >= 0) {
      const pItem = updatedPantry[pantryIndex];
      let neededInPantryUnit = needed;

      // Handle simple unit conversions
      if (ing.unit === 'g' && pItem.unit === 'kg') {
        neededInPantryUnit = needed / 1000;
      } else if (ing.unit === 'kg' && pItem.unit === 'g') {
        neededInPantryUnit = needed * 1000;
      } else if (ing.unit === 'cl' && pItem.unit === 'ml') {
        neededInPantryUnit = needed * 10;
      } else if (ing.unit === 'ml' && pItem.unit === 'cl') {
        neededInPantryUnit = needed / 10;
      } else if (ing.unit === 'l' && pItem.unit === 'ml') {
        neededInPantryUnit = needed * 1000;
      } else if (ing.unit === 'ml' && pItem.unit === 'l') {
        neededInPantryUnit = needed / 1000;
      }

      const amountToDeduct = Math.min(pItem.quantity, neededInPantryUnit);
      const remaining = Math.max(0, Math.round((pItem.quantity - amountToDeduct) * 100) / 100);
      const wasDepleted = remaining <= 0;

      pItem.quantity = remaining;
      pItem.lastUpdated = new Date().toISOString().split('T')[0];

      deductions.push({
        ingredientName: ing.name,
        deductedQuantity: Math.round(amountToDeduct * 100) / 100,
        unit: pItem.unit,
        remainingQuantity: remaining,
        wasDepleted,
        notInPantry: false,
        pantryItemId: pItem.id,
      });
    } else {
      deductions.push({
        ingredientName: ing.name,
        deductedQuantity: Math.round(needed * 100) / 100,
        unit: ing.unit,
        remainingQuantity: 0,
        wasDepleted: false,
        notInPantry: true,
      });
    }
  });

  const finalPantry = updatedPantry.filter((item) => item.quantity > 0);

  const summary: PantryDeductionSummary = {
    recipeTitle: recipe.title,
    servings,
    timestamp: new Date().toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }),
    items: deductions,
  };

  return { updatedPantry: finalPantry, summary };
}

/**
 * Computes recipe suggestions based on current pantry items, prioritizing:
 * 1) Recipes using ingredients nearing expiration date (DLC courte)
 * 2) Recipes with the highest % of ingredients in the pantry
 * 3) Maximum money saved
 */
export function computeAntiWasteRecipeSuggestions(
  recipes: Recipe[],
  pantry: PantryItem[],
  energySettings: UserEnergySettings,
  currentDateStr: string = '2026-09-17'
): AntiWasteRecipeSuggestion[] {
  const currentDate = new Date(currentDateStr);

  // Identify expiring pantry items (within 10 days or expired)
  const expiringPantryMap: Record<string, PantryItem> = {};
  pantry.forEach((p) => {
    if (p.expirationDate) {
      const exp = new Date(p.expirationDate);
      const diffDays = Math.ceil((exp.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 12) {
        expiringPantryMap[p.normalizedKey] = p;
      }
    }
  });

  const suggestions: AntiWasteRecipeSuggestion[] = recipes.map((recipe) => {
    let matchedCount = 0;
    const expiringUsed: string[] = [];
    const missing: { name: string; quantity: number; unit: string }[] = [];
    let moneySaved = 0;
    let totalPortionCostWithPantry = 0;

    recipe.ingredients.forEach((ing) => {
      const pantryMatch = pantry.find(
        (p) =>
          p.normalizedKey === ing.normalizedKey ||
          p.name.toLowerCase().includes(ing.name.toLowerCase()) ||
          ing.name.toLowerCase().includes(p.name.toLowerCase())
      );

      const productRef = NORMALIZED_PRODUCT_CATALOG[ing.normalizedKey];
      const bestOffer = productRef?.storeOffers[0];
      let estimatedPortionPrice = 1.0;

      if (bestOffer) {
        let neededInPackUnits = ing.quantity;
        if (ing.unit === 'kg' && bestOffer.packagingUnit === 'g') {
          neededInPackUnits = ing.quantity * 1000;
        } else if (ing.unit === 'g' && bestOffer.packagingUnit === 'kg') {
          neededInPackUnits = ing.quantity / 1000;
        }
        estimatedPortionPrice = (neededInPackUnits / bestOffer.packagingQuantity) * bestOffer.price;
      }

      if (pantryMatch && pantryMatch.quantity > 0) {
        matchedCount++;
        moneySaved += estimatedPortionPrice;
        if (expiringPantryMap[ing.normalizedKey] || (pantryMatch.expirationDate && new Date(pantryMatch.expirationDate).getTime() - currentDate.getTime() <= 10 * 24 * 3600 * 1000)) {
          expiringUsed.push(pantryMatch.name);
        }
      } else {
        missing.push({
          name: ing.name,
          quantity: ing.quantity,
          unit: ing.unit,
        });
        totalPortionCostWithPantry += estimatedPortionPrice;
      }
    });

    const cookingCost = calculateCookingCost(
      recipe.cookingMethod,
      recipe.cookTimeMinutes,
      energySettings
    );
    totalPortionCostWithPantry += cookingCost.estimatedCost;

    const matchPercentage = Math.round((matchedCount / recipe.ingredients.length) * 100);

    return {
      recipe,
      matchPercentage,
      ingredientsInPantryCount: matchedCount,
      totalIngredientsCount: recipe.ingredients.length,
      hasExpiringIngredients: expiringUsed.length > 0,
      expiringItemNames: expiringUsed,
      missingIngredients: missing,
      portionCostWithPantryDeduction: Math.round(totalPortionCostWithPantry * 100) / 100,
      moneySavedFromPantry: Math.round(moneySaved * 100) / 100,
    };
  });

  // Sort: first recipes with expiring ingredients, then highest pantry match %, then highest money saved
  return suggestions.sort((a, b) => {
    if (a.hasExpiringIngredients !== b.hasExpiringIngredients) {
      return a.hasExpiringIngredients ? -1 : 1;
    }
    if (b.matchPercentage !== a.matchPercentage) {
      return b.matchPercentage - a.matchPercentage;
    }
    return b.moneySavedFromPantry - a.moneySavedFromPantry;
  });
}

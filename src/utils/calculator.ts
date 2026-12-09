import {
  COOKING_EQUIPMENTS,
  NORMALIZED_PRODUCT_CATALOG,
} from '../data/initialData';
import {
  AntiWasteRecipeSuggestion,
  CookingMethod,
  MultiStoreOptimizedBasket,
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

export function computeBasketComparison(
  aggregatedIngredients: AggregatedIngredient[],
  cookingEnergyTotal: number,
  allRecipes: Recipe[],
  stores?: StoreInfo[]
): StoreBasketComparisonResult {
  const storeBrands: StoreBrand[] = [
    'Lidl',
    'E.Leclerc',
    'Aldi',
    'Intermarché',
    'Carrefour',
  ];

  const defaultStoreNamesMap: Record<string, string> = {
    Lidl: 'Lidl Supermarché & Drive / Click',
    'E.Leclerc': 'E.Leclerc Drive',
    Aldi: 'Aldi Marché Drive',
    Intermarché: 'Intermarché Super',
    Carrefour: 'Carrefour Market',
  };

  const defaultStoreDistances: Record<string, number> = {
    Lidl: 1.5,
    'E.Leclerc': 3.4,
    Aldi: 2.0,
    Intermarché: 2.2,
    Carrefour: 1.8,
  };

  const storeNamesMap: Record<string, string> = { ...defaultStoreNamesMap };
  const storeDistances: Record<string, number> = { ...defaultStoreDistances };
  const storeDistanceVerified: Record<string, boolean> = {
    Lidl: true,
    'E.Leclerc': true,
    Aldi: true,
    Intermarché: true,
    Carrefour: true,
  };

  if (stores && stores.length > 0) {
    storeBrands.forEach((brand) => {
      const matching = stores
        .filter((s) => s.brand === brand)
        .sort((a, b) => a.distanceKm - b.distanceKm);
      if (matching.length > 0) {
        storeNamesMap[brand] = matching[0].name;
        storeDistances[brand] = matching[0].distanceKm;
        storeDistanceVerified[brand] =
          matching[0].distanceVerified !== false &&
          (matching[0].source === 'google_places' || matching[0].distanceKm > 0);
      }
    });
  }

  // 1. Single-store summaries
  const singleStores: SingleStoreBasketSummary[] = storeBrands.map((brand) => {
    let totalCashCheckout = 0;
    let totalRecipeCost = 0;
    let itemsAvailableCount = 0;

    aggregatedIngredients.forEach((item) => {
      if (item.netToBuy <= 0) {
        // Already fully covered by pantry!
        return;
      }

      const productRef = NORMALIZED_PRODUCT_CATALOG[item.normalizedKey];
      const offer = productRef?.storeOffers.find((o) => o.storeBrand === brand);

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

  // 2. Multi-store optimization
  let multiStoreTotalCash = 0;
  let multiStoreTotalRecipeCost = 0;
  const storeBreakdownMap: Record<StoreBrand, { items: any[]; subtotal: number }> = {
    Lidl: { items: [], subtotal: 0 },
    'E.Leclerc': { items: [], subtotal: 0 },
    Aldi: { items: [], subtotal: 0 },
    Intermarché: { items: [], subtotal: 0 },
    Carrefour: { items: [], subtotal: 0 },
  };

  const antiWasteSuggestions: {
    ingredientName: string;
    leftoverAmount: string;
    suggestedRecipeTitles: string[];
  }[] = [];

  aggregatedIngredients.forEach((item) => {
    if (item.netToBuy <= 0) return;

    const productRef = NORMALIZED_PRODUCT_CATALOG[item.normalizedKey];
    if (!productRef || productRef.storeOffers.length === 0) return;

    // Find the offer with lowest cash checkout for the needed amount
    let bestOffer: {
      offer: StoreProductPrice;
      packs: number;
      cashCost: number;
      portionCost: number;
      leftover: number;
    } | null = null;

    for (const offer of productRef.storeOffers) {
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
    (brand) => storeBreakdownMap[brand].items.length > 0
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
      .filter((brand) => storeBreakdownMap[brand].items.length > 0)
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

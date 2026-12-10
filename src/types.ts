export type CookingMethod =
  | 'oven_electric'
  | 'oven_gas'
  | 'induction'
  | 'vitroceramic'
  | 'electric_plate'
  | 'gas_hob'
  | 'air_fryer'
  | 'pressure_cooker'
  | 'slow_cooker'
  | 'no_cook';

export interface CookingEquipment {
  id: CookingMethod;
  label: string;
  energyType: 'electricity' | 'gas' | 'none';
  defaultPowerWatts: number; // Puissance nominale crête en Watts
  defaultLoadFactor?: number; // Facteur de charge réel moyen (cycles thermostat / mijotage)
  description: string;
}

export interface UserAppliance {
  id: string;
  name: string;
  category: 'oven' | 'hob' | 'air_fryer' | 'pressure_cooker' | 'microwave' | 'other';
  energyType: 'electricity' | 'gas';
  powerWatts?: number; // for electricity, e.g. 2000 W
  gasConsumptionKw?: number; // for gas equivalent kW, e.g. 2.2 kW
  gasConsumptionThermsPerHour?: number; // for gas therms/hour
  description?: string;
  isCustom?: boolean;
}

export interface UserEnergySettings {
  electricityPricePerKwh: number; // Tarif réglementé EDF Base TTC 2026 (~0.2001 €/kWh)
  gasPricePerKwh: number; // Prix repère CRE gaz cuisson/ECS TTC 2026 (~0.2016 €/kWh)
  gasPricingUnit?: 'kwh' | 'therm'; // Default is 'kwh'
  gasPricePerTherm?: number; // e.g. 5.91 €/therm (1 therm = 29.3001 kWh)
  preferredEquipments: {
    oven: CookingMethod;
    hob: CookingMethod;
  };
  customAppliances?: UserAppliance[];
}

export interface RecipeIngredient {
  id: string;
  name: string;
  normalizedKey: string;
  quantity: number;
  unit: string; // 'g', 'kg', 'ml', 'cl', 'l', 'pièce', 'c. à soupe', 'c. à café', 'pincée'
  estimatedProductCategory: string; // 'Fruits & Légumes', 'Boucherie', 'Épicerie salée', 'Produits laitiers', etc.
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  servings: number;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  cookingMethod: CookingMethod;
  cookingTempCelsius?: number;
  category: 'Plat complet' | 'Économique' | 'Rapide' | 'Végétarien' | 'Familial' | 'main' | 'starter' | 'dessert' | string;
  ingredients: RecipeIngredient[];
  instructions: string[];
  imageUrl?: string;
  sourceUrl?: string;
  isFavorite?: boolean;
}

export type StoreBrand =
  | 'E.Leclerc'
  | 'Carrefour'
  | 'Intermarché'
  | 'Lidl'
  | 'Aldi'
  | (string & {});

export interface Store {
  id: string;
  brand: StoreBrand;
  name: string;
  type: 'Drive' | 'Hypermarché' | 'Supermarché' | 'Market';
  postalCode: string;
  city: string;
  address: string;
  distanceKm: number;
  distanceVerified?: boolean;
  hasDrive: boolean;
  lat?: number;
  lng?: number;
  placeId?: string;
  googleMapsUri?: string;
  osmUri?: string;
  openingHours?: string;
  rating?: number;
  userRatingCount?: number;
  source?: 'openstreetmap' | 'google_places' | 'default';
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface LocalPromoItem {
  id: string;
  storeBrand: StoreBrand;
  storeName?: string;
  storeDistanceKm?: number;
  productName: string;
  brandName?: string;
  category: string;
  promoPrice: number;
  originalPrice?: number;
  discountLabel: string;
  unitPriceLabel?: string;
  validUntil: string;
  source: 'Open Prices' | 'Catalogue enseigne' | 'Promo du jour' | 'Recherche Web' | string;
  sourceUrl?: string;
  isTodayPromo?: boolean;
  dateRecorded: string;
  city?: string;
}

export type StoreInfo = Store;

export interface StoreProductPrice {
  storeId: string;
  storeBrand: StoreBrand;
  price: number; // Cash price for the packaging (e.g. 1.79 €)
  packagingQuantity: number; // e.g. 500
  packagingUnit: string; // e.g. 'g', 'ml', 'pièce'
  pricePerComparableUnit: number; // e.g. 3.58 €/kg
  comparableUnit: '€/kg' | '€/l' | '€/pièce';
  dateRecorded: string; // e.g. '12/09/2026'
  source: 'Open Prices' | 'Open Food Facts' | 'Enseigne Drive' | 'Relevé collaboratif';
  reliabilityRating: number; // 1 to 5 stars
  ean?: string;
  brandName?: string;
  productName: string;
  inStock?: boolean;
  imageUrl?: string;
  nutriscore?: 'A' | 'B' | 'C' | 'D' | 'E';
}

export interface NormalizedProductReference {
  ingredientKey: string; // e.g. 'tomates_pelees', 'riz', 'poulet', 'oignons'
  displayName: string;
  category: string;
  comparableUnit: '€/kg' | '€/l' | '€/pièce';
  densityGramsPerMl?: number; // for volume conversions
  gramsPerPiece?: number; // for piece conversions (e.g. 1 oignon ~ 120g, 1 oeuf ~ 60g)
  storeOffers: StoreProductPrice[];
}

export interface PantryItem {
  id: string;
  name: string;
  normalizedKey: string;
  category?: 'Placard' | 'Frigo' | 'Congélateur' | string;
  storageType?: 'placard' | 'frigo' | 'congelateur' | 'epices' | string;
  quantity: number;
  unit: string;
  expirationDate?: string;
  lastUpdated?: string;
  notes?: string;
}

export interface BasketComparisonItem {
  ingredientId: string;
  ingredientName: string;
  normalizedKey: string;
  requiredQuantity: number;
  requiredUnit: string;
  normalizedGramsOrMl: number;
  alreadyInPantry: boolean;
  pantryQuantityAvailable?: number;
  quantityToBuy: number;
  // Per-store matching
  offers: {
    [storeBrand: string]: {
      product: StoreProductPrice;
      packsNeeded: number;
      cashCheckoutPaid: number; // e.g. buying 1kg rice at 2.15 €
      recipePortionCost: number; // e.g. 300g costs (300/1000) * 2.15 = 0.645 €
      leftoverQuantity: number;
      leftoverUnit: string;
    } | null;
  };
}

export interface SingleStoreBasketSummary {
  storeBrand: StoreBrand;
  storeName: string;
  distanceKm: number;
  distanceVerified?: boolean;
  totalCashCheckout: number; // What you actually pay at the cash register
  totalRecipeCost: number; // Theoretical cost of the used portions
  itemsAvailableCount: number;
  itemsTotalCount: number;
  cookingEnergyCost: number;
  totalMealCostWithCooking: number;
}

export interface MultiStoreOptimizedBasket {
  totalCashCheckout: number;
  totalRecipeCost: number;
  cookingEnergyCost: number;
  totalMealCostWithCooking: number;
  savingsVsCheapestSingle: number;
  extraDistanceKm: number;
  storeBreakdown: {
    storeBrand: StoreBrand;
    storeName: string;
    items: {
      ingredientName: string;
      productName: string;
      packs: number;
      price: number;
      recipeCost: number;
      leftoverInfo?: string;
    }[];
    subtotal: number;
  }[];
}

export interface MealPlanDay {
  dayName: string;
  recipeId: string;
  servings: number;
}

export interface PantryDeductionItem {
  ingredientName: string;
  deductedQuantity: number;
  unit: string;
  remainingQuantity: number;
  wasDepleted: boolean;
  notInPantry: boolean;
  pantryItemId?: string;
}

export interface PantryDeductionSummary {
  recipeTitle: string;
  servings: number;
  timestamp: string;
  items: PantryDeductionItem[];
}

export interface AntiWasteRecipeSuggestion {
  recipe: Recipe;
  matchPercentage: number;
  ingredientsInPantryCount: number;
  totalIngredientsCount: number;
  hasExpiringIngredients: boolean;
  expiringItemNames: string[];
  missingIngredients: { name: string; quantity: number; unit: string }[];
  portionCostWithPantryDeduction: number;
  moneySavedFromPantry: number;
}

export type SubscriptionTier = 'free' | 'club_premium' | 'club_family';

export interface SubscriptionPlan {
  id: SubscriptionTier;
  name: string;
  badge: string;
  monthlyPrice: number;
  annualPrice: number;
  tagline: string;
  description: string;
  highlighted?: boolean;
  features: string[];
  maxSavedRecipes: number;
  maxBasketComparisonRecipes: number;
  unlimitedAiPlanner: boolean;
  driveCartExport: boolean;
  multiStoreWazeRouting: boolean;
  antiWasteAlerts: boolean;
  familyProfilesCount: number;
}

export interface UserSubscription {
  tier: SubscriptionTier;
  billingCycle: 'monthly' | 'annual';
  status: 'active' | 'trial' | 'canceled';
  startDate: string;
  renewalDate: string;
  pricePaid: number;
  autoRenew: boolean;
  paymentMethod?: {
    type: 'card' | 'apple_pay' | 'sepa' | 'google_play';
    last4?: string;
    brand?: string;
    expiry?: string;
    sku?: string;
  };
}

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  city?: string;
  postalCode: string;
  householdSize: number;
  favoriteStores: StoreBrand[];
  weeklyBudgetGoal: number;
  subscription: UserSubscription;
  createdAt: string;
}

export type ActiveTab =
  | 'home'
  | 'planner'
  | 'comparator'
  | 'stores_map'
  | 'recipes'
  | 'pantry'
  | 'energy_cooking'
  | 'club';

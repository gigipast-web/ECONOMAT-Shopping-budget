import React, { useState } from 'react';
import {
  X,
  Clock,
  Flame,
  Users,
  ShoppingBag,
  Check,
  CheckCircle2,
  Package,
  Utensils,
  Minus,
  Plus,
} from 'lucide-react';
import { PantryItem, Recipe, UserEnergySettings } from '../types';
import { calculateCookingCost } from '../utils/calculator';
import { NORMALIZED_PRODUCT_CATALOG } from '../data/initialData';
import { useI18n } from '../i18n/I18nContext';
import { localizeRecipe } from '../i18n/recipeTranslations';
import { matchMealImageUrl } from '../utils/mealImageMatcher';

interface RecipeDetailModalProps {
  recipe: Recipe | null;
  onClose: () => void;
  pantryItems: PantryItem[];
  energySettings: UserEnergySettings;
  isInBasket: boolean;
  onToggleBasket: (recipeId: string) => void;
  onCookRecipe?: (recipe: Recipe, servings: number) => void;
}

export const RecipeDetailModal: React.FC<RecipeDetailModalProps> = ({
  recipe,
  onClose,
  pantryItems,
  energySettings,
  isInBasket,
  onToggleBasket,
  onCookRecipe,
}) => {
  const { language, t, formatFromEur } = useI18n();
  const [currentServings, setCurrentServings] = useState<number>(recipe?.servings || 4);

  if (!recipe) return null;

  const localizedRecipe = localizeRecipe(recipe, language);
  const scale = currentServings / localizedRecipe.servings;

  const cookingCost = calculateCookingCost(
    recipe.cookingMethod,
    recipe.cookTimeMinutes,
    energySettings
  );

  // Calculate ingredients portion cost and total cash pack cost
  let totalPortionCost = 0;
  let totalCashCost = 0;

  const scaledIngredients = recipe.ingredients.map((ing) => {
    const scaledQty = ing.quantity * scale;
    const pantryMatch = pantryItems.find(
      (p) =>
        p.normalizedKey === ing.normalizedKey ||
        p.name.toLowerCase().includes(ing.name.toLowerCase())
    );
    const inStock = !!pantryMatch && pantryMatch.quantity > 0;

    // Price from catalog (Leclerc / best available)
    const productRef = NORMALIZED_PRODUCT_CATALOG[ing.normalizedKey];
    const bestOffer = productRef?.storeOffers[0];

    let portionCost = 0;
    let cashCost = 0;

    if (bestOffer) {
      let neededInPackUnits = scaledQty;
      if (ing.unit === 'kg' && bestOffer.packagingUnit === 'g') {
        neededInPackUnits = scaledQty * 1000;
      } else if (ing.unit === 'g' && bestOffer.packagingUnit === 'kg') {
        neededInPackUnits = scaledQty / 1000;
      }
      const packs = Math.ceil(neededInPackUnits / bestOffer.packagingQuantity) || 1;
      cashCost = inStock ? 0 : packs * bestOffer.price;
      portionCost = inStock ? 0 : (neededInPackUnits / bestOffer.packagingQuantity) * bestOffer.price;
    } else {
      cashCost = inStock ? 0 : 1.5;
      portionCost = inStock ? 0 : 1.5;
    }

    totalPortionCost += portionCost;
    totalCashCost += cashCost;

    return {
      ...ing,
      scaledQty,
      inStock,
      portionCost,
      cashCost,
      productOffer: bestOffer,
    };
  });

  const cookingCostPerPerson = currentServings > 0 ? cookingCost.estimatedCost / currentServings : 0;
  const totalMealPortionWithCooking = totalPortionCost + cookingCost.estimatedCost;
  const costPerPerson = totalMealPortionWithCooking / currentServings;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-stone-200 shadow-2xl animate-in zoom-in-95 duration-200">
        {/* Header with image */}
        <div className="relative h-64 sm:h-80 overflow-hidden rounded-t-3xl bg-stone-100">
          <img
            src={
              recipe.imageUrl ||
              matchMealImageUrl(
                {
                  recipeId: recipe.id,
                  title: localizedRecipe.title,
                  description: localizedRecipe.description,
                  category: recipe.category,
                  keyIngredients: recipe.ingredients.map((i) => i.name),
                },
                [recipe],
                language
              )
            }
            alt={localizedRecipe.title}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-4 left-4 right-4 text-white">
            <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-600/90 inline-block mb-1.5">
              {localizedRecipe.category}
            </span>
            <h2 className="text-xl sm:text-2xl font-black">{localizedRecipe.title}</h2>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200 text-center">
              <span className="text-[10px] font-semibold text-stone-500 uppercase block">
                {t('recipeDetail.prepAndCook')}
              </span>
              <div className="text-sm font-bold text-stone-900 flex items-center justify-center gap-1 mt-1">
                <Clock className="w-4 h-4 text-stone-500" />
                {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-center">
              <span className="text-[10px] font-semibold text-amber-800 uppercase block">
                {t('recipeDetail.energyEst')}
              </span>
              <div className="text-sm font-bold text-amber-900 flex items-center justify-center gap-1 mt-1">
                <Flame className="w-4 h-4 text-amber-600" />
                {formatFromEur(cookingCost.estimatedCost)}
              </div>
              <div className="text-[10px] font-semibold text-amber-700 mt-0.5 leading-tight">
                {formatFromEur(cookingCostPerPerson)} {t('recipeDetail.perPersonShort')} · {t('recipeDetail.sharedCycle')}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
              <span className="text-[10px] font-semibold text-emerald-800 uppercase block">
                {t('recipeDetail.perServingCost')}
              </span>
              <div className="text-base font-black text-emerald-900 mt-1">
                {formatFromEur(costPerPerson)} <span className="text-xs font-normal">{t('recipeDetail.perPersonShort')}</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200 text-center">
              <span className="text-[10px] font-semibold text-stone-500 uppercase block">
                {t('recipeDetail.cashCheckout')}
              </span>
              <div className="text-sm font-bold text-stone-900 mt-1">
                ~{formatFromEur(totalCashCost)}
              </div>
            </div>
          </div>

          {/* Servings Adjuster */}
          <div className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl border border-stone-200">
            <div>
              <span className="font-bold text-xs text-stone-800 uppercase tracking-wider block">
                {t('recipeDetail.adjustServings')}
              </span>
              <span className="text-xs text-stone-500">
                {t('recipeDetail.adjustServingsHint')}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-end">
              <div className="flex items-center rounded-xl border border-stone-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setCurrentServings((s) => Math.max(1, s - 1))}
                  aria-label={t('recipeDetail.removePerson')}
                  className="w-8 h-9 flex items-center justify-center text-stone-600 hover:bg-stone-100 transition"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-9 text-center text-xs font-extrabold text-stone-900 tabular-nums">
                  {currentServings}p
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentServings((s) => Math.min(20, s + 1))}
                  aria-label={t('recipeDetail.addPerson')}
                  className="w-8 h-9 flex items-center justify-center text-stone-600 hover:bg-stone-100 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                {[2, 4, 6, 8].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setCurrentServings(num)}
                    className={`w-9 h-9 rounded-xl font-bold text-xs transition ${
                      currentServings === num
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {num}p
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Ingredients list with pantry check */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600 flex items-center justify-between">
              <span>{t('recipeDetail.ingredientsTitle', { n: currentServings })}</span>
              <span className="text-[11px] text-emerald-700 font-medium">
                {t('recipeDetail.proratedVsCash')}
              </span>
            </h3>

            <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden bg-white">
              {scaledIngredients.map((ing, idx) => (
                <div
                  key={idx}
                  className="p-3 flex items-center justify-between text-xs hover:bg-stone-50/70 transition"
                >
                  <div className="flex items-center gap-2.5">
                    {ing.inStock ? (
                      <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <span className="w-5 h-5 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center shrink-0">
                        •
                      </span>
                    )}

                    <div>
                      <span className="font-bold text-stone-900">
                        {localizedRecipe.ingredients[idx]?.name || ing.name}
                      </span>
                      <span className="text-stone-500 ml-2">
                        {Math.round(ing.scaledQty * 10) / 10} {ing.unit}
                      </span>
                      {ing.inStock && (
                        <span className="ml-2 text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-1.5 py-0.2 rounded">
                          {t('recipeDetail.inStock')} ({formatFromEur(0)})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="font-bold text-stone-800">
                      {ing.inStock ? formatFromEur(0) : formatFromEur(ing.portionCost)}
                    </span>
                    {!ing.inStock && ing.cashCost > ing.portionCost && (
                      <span className="text-[10px] text-stone-400 block">
                        ({t('recipeDetail.packCash')} : {formatFromEur(ing.cashCost)})
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cooking instructions */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
              {t('recipeDetail.stepsTitle')}
            </h3>
            <ol className="space-y-2 text-xs text-stone-700 list-decimal pl-4">
              {localizedRecipe.instructions.map((step, idx) => (
                <li key={idx} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </div>

          {/* Action buttons */}
          <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-bold text-stone-600 hover:bg-stone-100 rounded-xl"
            >
              {t('common.close')}
            </button>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              {onCookRecipe && (
                <button
                  onClick={() => {
                    onCookRecipe(localizedRecipe, currentServings);
                    onClose();
                  }}
                  className="px-4 py-2.5 rounded-xl font-bold text-xs bg-stone-900 hover:bg-stone-800 text-white flex items-center justify-center gap-2 transition shadow-xs"
                >
                  <Utensils className="w-4 h-4 text-emerald-400" />
                  {t('recipes.cookBtn')} ({currentServings}p)
                </button>
              )}

              <button
                onClick={() => {
                  onToggleBasket(localizedRecipe.id);
                  onClose();
                }}
                className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm ${
                  isInBasket
                    ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                {isInBasket ? t('recipes.inBasket') : t('recipes.addToBasket')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

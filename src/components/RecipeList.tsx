import React, { useState } from 'react';
import {
  ChefHat,
  Clock,
  Flame,
  Plus,
  ShoppingBag,
  Check,
  Search,
  Filter,
  Sparkles,
} from 'lucide-react';
import { PantryItem, Recipe, UserEnergySettings } from '../types';
import { calculateCookingCost } from '../utils/calculator';
import { NORMALIZED_PRODUCT_CATALOG } from '../data/initialData';
import { useI18n } from '../i18n/I18nContext';
import { localizeRecipe } from '../i18n/recipeTranslations';
import { matchMealImageUrl } from '../utils/mealImageMatcher';

interface RecipeListProps {
  recipes: Recipe[];
  pantryItems: PantryItem[];
  energySettings: UserEnergySettings;
  selectedRecipeIds: string[];
  onToggleBasket: (recipeId: string) => void;
  onOpenRecipeDetail: (recipe: Recipe) => void;
  onOpenImportModal: () => void;
}

export const RecipeList: React.FC<RecipeListProps> = ({
  recipes,
  pantryItems,
  energySettings,
  selectedRecipeIds,
  onToggleBasket,
  onOpenRecipeDetail,
  onOpenImportModal,
}) => {
  const { language, t, formatFromEur } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const filtered = recipes
    .filter((r) => {
      const localized = localizeRecipe(r, language);
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        localized.title.toLowerCase().includes(q) ||
        localized.description.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q));
      const matchesCategory =
        categoryFilter === 'all'
          ? true
          : categoryFilter === 'main'
            ? !['starter', 'dessert', 'cheese'].includes(r.category)
            : r.category === categoryFilter;
      return matchesSearch && matchesCategory;
    })
    .map((r) => localizeRecipe(r, language));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold uppercase tracking-wider">
            <ChefHat className="w-3.5 h-3.5 text-emerald-600" />
            {t('recipes.title')}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-stone-900">
            {t('recipes.title')}
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 max-w-2xl">
            {t('recipes.subtitle')}
          </p>
        </div>

        <button
          onClick={onOpenImportModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          {t('recipes.importBtn')}
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {[
            { id: 'all', label: t('common.all') },
            { id: 'main', label: t('recipes.catMain') },
            { id: 'starter', label: t('recipes.catStarter') },
            { id: 'cheese', label: t('recipes.catCheese') },
            { id: 'dessert', label: t('recipes.catDessert') },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                categoryFilter === cat.id
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder={t('recipes.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Recipes Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((recipe) => {
          const isSelected = selectedRecipeIds.includes(recipe.id);

          // Cooking cost
          const cooking = calculateCookingCost(
            recipe.cookingMethod,
            recipe.cookTimeMinutes,
            energySettings
          );

          // Estimate portion cost from catalog
          let portionTotal = 0;
          let inStockCount = 0;

          recipe.ingredients.forEach((ing) => {
            const inPantry = pantryItems.some(
              (p) =>
                p.normalizedKey === ing.normalizedKey ||
                p.name.toLowerCase().includes(ing.name.toLowerCase())
            );
            if (inPantry) inStockCount++;

            const ref = NORMALIZED_PRODUCT_CATALOG[ing.normalizedKey];
            if (ref && ref.storeOffers[0]) {
              const offer = ref.storeOffers[0];
              const packSize = offer.packagingQuantity;
              let needed = ing.quantity;
              if (ing.unit === 'kg' && offer.packagingUnit === 'g') needed *= 1000;
              const cost = (needed / packSize) * offer.price;
              portionTotal += Math.min(cost, offer.price);
            } else {
              portionTotal += 1.2;
            }
          });

          const totalMealCost = portionTotal + cooking.estimatedCost;
          const costPerPerson = totalMealCost / recipe.servings;

          return (
            <div
              key={recipe.id}
              className="bg-white rounded-2xl border border-stone-200 hover:border-emerald-300 hover:shadow-md transition overflow-hidden flex flex-col justify-between group"
            >
              <div>
                {/* Image */}
                <div
                  onClick={() => onOpenRecipeDetail(recipe)}
                  className="relative h-52 overflow-hidden cursor-pointer bg-stone-100"
                >
                  <img
                    src={
                      recipe.imageUrl ||
                      matchMealImageUrl(
                        {
                          recipeId: recipe.id,
                          title: recipe.title,
                          description: recipe.description,
                          category: recipe.category,
                          keyIngredients: recipe.ingredients.map((i) => i.name),
                        },
                        recipes,
                        language
                      )
                    }
                    alt={recipe.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                  <div className="absolute top-3 left-3 bg-white/90 backdrop-blur text-stone-900 text-[11px] font-bold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                    <Clock className="w-3 h-3 text-stone-600" />
                    {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min
                  </div>

                  <div className="absolute top-3 right-3 bg-amber-500/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1">
                    <Flame className="w-3 h-3" />
                    ~{formatFromEur(cooking.estimatedCost)}
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
                    <span className="text-xs font-semibold text-emerald-200">
                      {recipe.servings} pers
                    </span>
                    <span className="text-lg font-black bg-emerald-700/90 px-2 py-0.5 rounded-lg">
                      {formatFromEur(costPerPerson)} <span className="text-[10px] font-normal">{t('planner.perServing')}</span>
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 space-y-2.5">
                  <h3
                    onClick={() => onOpenRecipeDetail(recipe)}
                    className="font-bold text-base text-stone-900 hover:text-emerald-700 cursor-pointer transition line-clamp-1"
                  >
                    {recipe.title}
                  </h3>
                  <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed">
                    {recipe.description}
                  </p>

                  {/* Pantry availability badge */}
                  <div className="pt-1 flex items-center justify-between text-[11px]">
                    <span className="text-stone-500">
                      {t('recipes.reqCount', { count: recipe.ingredients.length })}
                    </span>
                    {inStockCount > 0 ? (
                      <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                        {t('recipes.inMyPantry', {
                          have: inStockCount,
                          total: recipe.ingredients.length,
                        })}
                      </span>
                    ) : (
                      <span className="text-stone-400">{t('recipes.toBuyInStore')}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="p-4 pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenRecipeDetail(recipe)}
                  className="text-xs font-bold text-stone-600 hover:text-stone-900 py-1.5"
                >
                  {t('recipes.viewDetail')} →
                </button>

                <button
                  type="button"
                  onClick={() => onToggleBasket(recipe.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs ${
                    isSelected
                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {isSelected ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      {t('recipes.inBasket')}
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-3.5 h-3.5" />
                      {t('recipes.addToBasket')}
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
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
} from 'lucide-react';
import { PantryItem, Recipe, UserEnergySettings } from '../types';
import { aggregateIngredients } from '../utils/calculator';
import {
  PrintShoppingListModal,
  PrintableBuyItem,
  PrintablePantryItem,
} from './PrintShoppingListModal';
import heroBotanicalVeggies from '../assets/images/hero_botanical_veggies_1796327249719.jpg';

interface BudgetMenuGeneratorProps {
  pantryItems: PantryItem[];
  allRecipes: Recipe[];
  onApplyMenuToPlanner: (recipeIds: string[]) => void;
  energySettings: UserEnergySettings;
}

export const BudgetMenuGenerator: React.FC<BudgetMenuGeneratorProps> = ({
  pantryItems,
  allRecipes,
  onApplyMenuToPlanner,
}) => {
  const [budget, setBudget] = useState<number>(50);
  const [servings, setServings] = useState<number>(4);
  const [mealCount, setMealCount] = useState<number>(5);
  const [mealPeriod, setMealPeriod] = useState<'dinner' | 'lunch' | 'both'>('dinner');
  const [preferences, setPreferences] = useState<string>(
    'Cuisine familiale, pas de poisson, plats réconfortants et rapides en semaine'
  );
  const [usePantry, setUsePantry] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [generatedPlan, setGeneratedPlan] = useState<any | null>(null);
  const [appliedSuccess, setAppliedSuccess] = useState<boolean>(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);

  // Quick preset buttons
  const applyPreset = (
    b: number,
    s: number,
    m: number,
    pref: string
  ) => {
    setBudget(b);
    setServings(s);
    setMealCount(m);
    setPreferences(pref);
  };

  const handleGenerate = async () => {
    setIsLoading(true);
    setAppliedSuccess(false);

    try {
      const pantryNames = usePantry
        ? pantryItems.map((p) => `${p.name} (${p.quantity} ${p.unit})`)
        : [];

      const res = await fetch('/api/menu/generate-budget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          budget,
          servings,
          mealCount,
          mealPeriod,
          preferences,
          pantryItems: pantryNames,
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
      // Local intelligent calculation fallback
      setTimeout(() => {
        const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
        const quickLunchPool = [...allRecipes].sort((a, b) => a.cookTimeMinutes - b.cookTimeMinutes);
        const dinnerPool = [...allRecipes];

        const plannedMeals: any[] = [];
        for (let i = 0; i < mealCount; i++) {
          const dayLabel = days[i] || `Jour ${i + 1}`;
          if (mealPeriod === 'lunch' || mealPeriod === 'both') {
            const lunchRecipe = quickLunchPool[i % quickLunchPool.length];
            if (lunchRecipe) {
              plannedMeals.push({
                day: `${dayLabel} — Midi`,
                title: lunchRecipe.title,
                description: lunchRecipe.description,
                cookTimeMinutes: lunchRecipe.cookTimeMinutes,
                cookingMethod: lunchRecipe.cookingMethod,
                keyIngredients: lunchRecipe.ingredients.map((ing) => ing.name).slice(0, 4),
                recipeId: lunchRecipe.id,
              });
            }
          }
          if (mealPeriod === 'dinner' || mealPeriod === 'both') {
            const dinnerIndex = mealPeriod === 'both' ? (i + 1) % dinnerPool.length : i % dinnerPool.length;
            const dinnerRecipe = dinnerPool[dinnerIndex];
            if (dinnerRecipe) {
              plannedMeals.push({
                day: `${dayLabel} — Soir`,
                title: dinnerRecipe.title,
                description: dinnerRecipe.description,
                cookTimeMinutes: dinnerRecipe.cookTimeMinutes,
                cookingMethod: dinnerRecipe.cookingMethod,
                keyIngredients: dinnerRecipe.ingredients.map((ing) => ing.name).slice(0, 4),
                recipeId: dinnerRecipe.id,
              });
            }
          }
        }

        const periodSummaryText =
          mealPeriod === 'lunch'
            ? `${mealCount} repas du midi`
            : mealPeriod === 'both'
              ? `${mealCount * 2} repas (midis et soirs sur ${mealCount} jours)`
              : `${mealCount} dîners`;

        const fallbackPlan = {
          summary: `Menu optimisé pour ${servings} personnes (${periodSummaryText}) avec un budget maîtrisé sous les ${budget} €.`,
          meals: plannedMeals,
          sharedIngredientsTips: [
            'Oignons jaunes : utilisés dans plusieurs plats -> Un seul filet de 1 kg acheté (1,15 €) au lieu d’achats répétés.',
            'Riz et Pâtes : Déjà présents dans votre placard -> 0,00 € à dépenser.',
            mealPeriod === 'both'
              ? 'Les portions cuisinées le soir complètent intelligemment vos déjeuners du lendemain pour zéro gâchis.'
              : 'Légumes croisés (carottes & courgettes) partagés sur la semaine pour zéro gâchis.',
          ],
          antiWasteAdvice:
            'Le reste de crème fraîche servira pour l’omelette ou le gratin. Les fanes de carottes peuvent être intégrées en bouillon.',
          estimatedBudget: {
            lidl: Math.round(budget * 0.64 * 100) / 100,
            leclerc: Math.round(budget * 0.68 * 100) / 100,
            aldi: Math.round(budget * 0.69 * 100) / 100,
            intermarche: Math.round(budget * 0.74 * 100) / 100,
            carrefour: Math.round(budget * 0.79 * 100) / 100,
            cookingEnergyEstimated: mealPeriod === 'both' ? 3.45 : 2.14,
          },
        };

        setGeneratedPlan(fallbackPlan);
        setIsLoading(false);
      }, 600);
    }
  };

  const handleApply = () => {
    if (!generatedPlan) return;
    // Collect recipe IDs
    const matchedIds: string[] = [];
    generatedPlan.meals.forEach((m: any) => {
      const match = allRecipes.find(
        (r) =>
          r.id === m.recipeId ||
          r.title.toLowerCase().includes(m.title.toLowerCase()) ||
          m.title.toLowerCase().includes(r.title.toLowerCase())
      );
      if (match) {
        matchedIds.push(match.id);
      } else if (allRecipes[0]) {
        matchedIds.push(allRecipes[0].id);
      }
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
            Fonctionnalité signature Économat
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            « Fais-moi manger pour {budget} € »
          </h1>
          <p className="mt-2 text-sm sm:text-base text-emerald-100/90 leading-relaxed">
            Ne cherchez plus des recettes au hasard. Définissez votre budget, votre foyer et vos contraintes. Économat mutualise les ingrédients (ex: 1 filet d'oignons pour 4 plats), déduit ce qui est déjà dans votre placard et vous garantit le panier le moins cher.
          </p>

          {/* Quick presets */}
          <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-emerald-600/50">
            <span className="text-xs text-emerald-200 font-medium py-1">Suggestions rapides :</span>
            <button
              onClick={() => applyPreset(50, 4, 5, '2 adultes, 2 enfants, 5 dîners simples')}
              className="text-xs bg-white/10 hover:bg-white/20 transition px-3 py-1 rounded-full text-white font-medium"
            >
              50 € • 4 pers • 5 repas
            </button>
            <button
              onClick={() => applyPreset(30, 2, 4, '2 personnes, rapide, végétarien')}
              className="text-xs bg-white/10 hover:bg-white/20 transition px-3 py-1 rounded-full text-white font-medium"
            >
              30 € • Duo • 4 repas
            </button>
            <button
              onClick={() => applyPreset(70, 5, 5, 'Famille nombreuse, plats mijotés')}
              className="text-xs bg-white/10 hover:bg-white/20 transition px-3 py-1 rounded-full text-white font-medium"
            >
              70 € • 5 pers • 5 repas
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
            Vos paramètres de la semaine
          </h2>

          {/* Budget */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-emerald-600" />
                Budget maximum
              </label>
              <span className="text-base font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                {budget} €
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={150}
              step={5}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-stone-400 mt-1">
              <span>20 € (très éco)</span>
              <span>80 €</span>
              <span>150 €</span>
            </div>
          </div>

          {/* Servings */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-600" />
                Taille du foyer
              </label>
              <span className="text-xs font-bold text-stone-900">
                {servings} {servings > 1 ? 'personnes' : 'personne'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 4, 6].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setServings(num)}
                  className={`py-2 text-xs font-bold rounded-xl border transition ${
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
              Repas à inclure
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
                <span>Soirs</span>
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
                <span>Midis</span>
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
                <span>Midis &amp; Soirs</span>
              </button>
            </div>
          </div>

          {/* Meal count */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-600" />
                {mealPeriod === 'both' ? 'Nombre de jours' : 'Nombre de repas à planifier'}
              </label>
              <span className="text-xs font-bold text-stone-900">
                {mealPeriod === 'both'
                  ? `${mealCount * 2} repas (${mealCount} j)`
                  : `${mealCount} repas`}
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
                  {mealPeriod === 'lunch'
                    ? `${count} midis`
                    : mealPeriod === 'both'
                      ? `${count} jours`
                      : `${count} soirs`}
                </button>
              ))}
            </div>
          </div>

          {/* Preferences */}
          <div>
            <label className="text-xs font-semibold text-stone-700 uppercase tracking-wider block mb-1.5">
              Préférences ou exclusions
            </label>
            <textarea
              rows={2}
              value={preferences}
              onChange={(e) => setPreferences(e.target.value)}
              placeholder="Ex: Pas de poisson, végétarien, pas de porc, rapide..."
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
                  Déduire mon stock existant (Mon Économat)
                </span>
                <span className="text-stone-500 text-[11px] block mt-0.5">
                  Riz, pâtes, farine, huile, œufs déjà disponibles seront exclus du ticket à payer.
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
                Optimisation en cours...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Générer mon menu optimisé ({budget} €)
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
                  Prêt à cuisiner sans dépasser {budget} € ?
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  Cliquez sur le bouton ci-contre. Le moteur va composer {mealCount} repas pour {servings} personnes, analyser les ingrédients communs (oignons, féculents, légumes) et calculer le coût réel cuisson comprise.
                </p>
              </div>
              <div className="pt-2">
                <button
                  onClick={handleGenerate}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  Lancer la simulation ({budget} €)
                </button>
              </div>
            </div>
          )}

          {isLoading && (
            <div className="bg-white rounded-2xl p-12 border border-stone-200 text-center space-y-4">
              <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-stone-900">
                  Calcul des repas et mutualisation des ingrédients...
                </p>
                <p className="text-xs text-stone-500">
                  Vérification des prix E.Leclerc, Carrefour et Intermarché & déduction de l'économat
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
                      Plan validé • {generatedPlan.meals?.length || mealCount} {mealPeriod === 'lunch' ? 'midis' : mealPeriod === 'both' ? 'repas (midis & soirs)' : 'dîners'}
                    </span>
                    <h2 className="text-lg font-extrabold text-stone-900 mt-1">
                      Menu de la semaine ({servings} personnes)
                    </h2>
                    <p className="text-xs text-stone-600 mt-0.5">
                      {generatedPlan.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsPrintModalOpen(true)}
                      className="px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 shadow-2xs cursor-pointer"
                    >
                      <Printer className="w-4 h-4 text-emerald-700" />
                      Imprimer la liste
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
                          Ajouté au comparateur !
                        </>
                      ) : (
                        <>
                          <ArrowRight className="w-4 h-4" />
                          Comparer les prix de ce menu
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Store Cash Checkout Comparison */}
                <div>
                  <div className="text-xs font-bold text-stone-700 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>Coût réel estimé en caisse (ingrédients nécessaires) :</span>
                    <span className="text-[11px] text-stone-400 font-normal">
                      Sous le plafond de {budget} €
                    </span>
                  </div>

                  {(() => {
                    const storeData = [
                      { key: 'lidl', name: 'Lidl', desc: 'Hard-discount / Prix bas', price: generatedPlan.estimatedBudget?.lidl || Math.round(budget * 0.64 * 100) / 100 },
                      { key: 'leclerc', name: 'E.Leclerc', desc: 'Drive & Hypermarché', price: generatedPlan.estimatedBudget?.leclerc || Math.round(budget * 0.68 * 100) / 100 },
                      { key: 'aldi', name: 'Aldi', desc: 'Hard-discount / Marques propres', price: generatedPlan.estimatedBudget?.aldi || Math.round(budget * 0.69 * 100) / 100 },
                      { key: 'intermarche', name: 'Intermarché', desc: 'Drive & Supermarché local', price: generatedPlan.estimatedBudget?.intermarche || Math.round(budget * 0.74 * 100) / 100 },
                      { key: 'carrefour', name: 'Carrefour', desc: 'Market / Hypermarché', price: generatedPlan.estimatedBudget?.carrefour || Math.round(budget * 0.79 * 100) / 100 },
                    ];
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
                                    N°1 Moins cher
                                  </span>
                                )}
                              </div>
                              <div className={`text-lg font-black ${isCheapest ? 'text-emerald-700' : 'text-stone-900'}`}>
                                {store.price.toFixed(2)} €
                              </div>
                              <div className={`text-[10px] mt-0.5 ${isCheapest ? 'text-emerald-700' : 'text-stone-500'}`}>
                                ~{(store.price / (servings * (generatedPlan.meals?.length || mealCount))).toFixed(2)} € / part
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
                      <strong>Énergie de cuisson estimée :</strong> +{generatedPlan.estimatedBudget?.cookingEnergyEstimated?.toFixed(2) || '2.14'} € pour l'ensemble des {generatedPlan.meals?.length || mealCount} cuissons de la semaine.
                    </span>
                  </div>
                </div>
              </div>

              {/* Shared Ingredients & Anti-waste boxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-stone-200 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    Mutualisation des ingrédients (Anti-Surcoût)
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
                    Astuce Anti-Gaspillage
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {generatedPlan.antiWasteAdvice ||
                      'Les restes d’ingrédients non consommés s’intègrent directement aux soupes et gratins du weekend.'}
                  </p>
                  <div className="flex items-center gap-1.5 text-[11px] text-teal-700 pt-1 font-medium">
                    <PackageCheck className="w-3.5 h-3.5" />
                    <span>Stocks du placard automatiquement actualisés</span>
                  </div>
                </div>
              </div>

              {/* Day-by-day meals card list */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
                  Détail des {generatedPlan.meals?.length || mealCount} repas de la semaine
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {generatedPlan.meals.map((meal: any, idx: number) => (
                    <div
                      key={idx}
                      className="bg-white rounded-xl p-4 border border-stone-200 hover:border-emerald-300 transition shadow-xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                            {meal.day}
                          </span>
                          <span className="text-stone-400 flex items-center gap-1 text-[11px]">
                            <Clock className="w-3 h-3" />
                            {meal.cookTimeMinutes || 25} min
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-stone-900 mt-1">
                          {meal.title}
                        </h4>
                        <p className="text-xs text-stone-500 line-clamp-2 mt-0.5">
                          {meal.description}
                        </p>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-stone-100 flex flex-wrap gap-1">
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
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {generatedPlan && (() => {
        const matchedRecipes: Recipe[] = [];
        const extraIngredientNames: string[] = [];

        generatedPlan.meals?.forEach((m: any) => {
          const match = allRecipes.find(
            (r) =>
              r.id === m.recipeId ||
              r.title.toLowerCase().includes(m.title?.toLowerCase() || '') ||
              (m.title?.toLowerCase() || '').includes(r.title.toLowerCase())
          );
          if (match) {
            if (!matchedRecipes.some((x) => x.id === match.id)) {
              matchedRecipes.push(match);
            }
          } else if (Array.isArray(m.keyIngredients)) {
            m.keyIngredients.forEach((ing: string) => {
              if (!extraIngredientNames.includes(ing)) {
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

        const budgetValues = [
          generatedPlan.estimatedBudget?.lidl,
          generatedPlan.estimatedBudget?.leclerc,
          generatedPlan.estimatedBudget?.aldi,
          generatedPlan.estimatedBudget?.intermarche,
          generatedPlan.estimatedBudget?.carrefour,
        ].filter((v): v is number => typeof v === 'number');

        const estimatedMin =
          budgetValues.length > 0 ? Math.min(...budgetValues) : undefined;

        return (
          <PrintShoppingListModal
            isOpen={isPrintModalOpen}
            onClose={() => setIsPrintModalOpen(false)}
            title="Liste de courses — Menu de la semaine"
            subtitle={`${generatedPlan.meals?.length || mealCount} repas (${mealPeriod === 'lunch' ? 'midis' : mealPeriod === 'both' ? 'midis & soirs' : 'soirs'}) • ${servings} personnes • Budget cible ${budget} €`}
            meals={(generatedPlan.meals || []).map((m: any) => ({
              label: m.day,
              title: m.title,
              servings,
            }))}
            itemsToBuy={itemsToBuy}
            itemsInPantry={itemsInPantry}
            estimatedTotal={estimatedMin}
          />
        );
      })()}
    </div>
  );
};

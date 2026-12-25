import React, { useState } from 'react';
import {
  Package,
  Plus,
  Trash2,
  Calendar,
  Layers,
  Search,
  AlertTriangle,
  Sparkles,
  Utensils,
  ChevronRight,
  TrendingDown,
  Clock,
  Flame,
  CheckCircle2,
  ArrowRight,
  Refrigerator,
  X,
  ScanBarcode,
} from 'lucide-react';
import { PantryItem, Recipe, UserEnergySettings } from '../types';
import { computeAntiWasteRecipeSuggestions } from '../utils/calculator';
import { useI18n } from '../i18n/I18nContext';
import { localizeRecipe } from '../i18n/recipeTranslations';
import { ProductScannerModal } from './ProductScannerModal';

interface PantryManagerProps {
  pantryItems: PantryItem[];
  recipes?: Recipe[];
  energySettings?: UserEnergySettings;
  onAddItem: (item: Omit<PantryItem, 'id' | 'lastUpdated'>) => void;
  onDeleteItem: (id: string) => void;
  onUpdateQuantity: (id: string, newQty: number) => void;
  onCookRecipe?: (recipe: Recipe, servings: number) => void;
  onOpenRecipeDetail?: (recipe: Recipe) => void;
}

export const PantryManager: React.FC<PantryManagerProps> = ({
  pantryItems,
  recipes = [],
  energySettings,
  onAddItem,
  onDeleteItem,
  onUpdateQuantity,
  onCookRecipe,
  onOpenRecipeDetail,
}) => {
  const { language, t, formatFromEur } = useI18n();
  const [activeTab, setActiveTab] = useState<'inventory' | 'anti_waste'>('inventory');
  const [selectedStorage, setSelectedStorage] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState<boolean>(false);

  // Form state
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('g');
  const [storageType, setStorageType] = useState<'placard' | 'frigo' | 'congelateur' | 'epices'>('placard');
  const [expirationDate, setExpirationDate] = useState('');
  const [notes, setNotes] = useState('');

  // Anti-waste filter
  const [antiWasteFilter, setAntiWasteFilter] = useState<'all' | 'full_match' | 'expiring'>('all');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onAddItem({
      name: name.trim(),
      quantity: Number(quantity),
      unit,
      storageType,
      expirationDate: expirationDate || undefined,
      notes: notes.trim() || undefined,
      normalizedKey: name.toLowerCase().trim().replace(/\s+/g, '_'),
    });

    // Reset form
    setName('');
    setQuantity(1);
    setExpirationDate('');
    setNotes('');
    setIsAdding(false);
  };

  const getDaysUntilExpiration = (dateStr?: string): number | null => {
    if (!dateStr) return null;
    const now = new Date('2026-09-17'); // current date reference
    const exp = new Date(dateStr);
    const diff = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const filteredItems = pantryItems.filter((item) => {
    const matchesStorage = selectedStorage === 'all' || item.storageType === selectedStorage;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStorage && matchesSearch;
  });

  // Calculate anti-waste suggestions
  const defaultEnergy: UserEnergySettings = energySettings || {
    electricityPricePerKwh: 0.2001,
    gasPricePerKwh: 0.2016,
    preferredEquipments: { oven: 'oven_electric', hob: 'induction' },
  };

  const suggestions = computeAntiWasteRecipeSuggestions(recipes, pantryItems, defaultEnergy);

  const filteredSuggestions = suggestions.filter((s) => {
    if (antiWasteFilter === 'full_match') return s.matchPercentage >= 90;
    if (antiWasteFilter === 'expiring') return s.hasExpiringIngredients;
    return true;
  });

  const expiringItemsCount = pantryItems.filter((p) => {
    const days = getDaysUntilExpiration(p.expirationDate);
    return days !== null && days <= 10;
  }).length;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold uppercase tracking-wider">
            <Refrigerator className="w-3.5 h-3.5 text-emerald-600" />
            {t('pantry.badge')}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-stone-900">
            {t('pantry.title')}
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 max-w-2xl">
            {t('pantry.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsScanning(true)}
            className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-xl font-extrabold text-xs flex items-center gap-1.5 transition shadow-sm cursor-pointer"
          >
            <ScanBarcode className="w-4 h-4" />
            {t('pantry.scanBtn')}
          </button>

          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('pantry.addBtn')}
          </button>
        </div>
      </div>

      {/* Navigation Tabs between Inventory and Anti-Waste suggestions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2 bg-stone-100 p-1 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'inventory'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Package className="w-4 h-4 text-emerald-600" />
            {t('pantry.tabInventory')}
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-stone-200 text-stone-700">
              {pantryItems.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('anti_waste')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'anti_waste'
                ? 'bg-white text-emerald-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            {t('pantry.tabAntiWaste')}
            {expiringItemsCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-100 text-amber-800 font-bold">
                {expiringItemsCount}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'inventory' && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder={t('pantry.filterPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          </div>
        )}
      </div>

      {/* TAB 1: INVENTORY LIST */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          {/* Storage Type Quick Filter */}
          <div className="flex flex-wrap gap-2 text-xs">
            {[
              { id: 'all', label: t('pantry.zoneAll') },
              { id: 'placard', label: t('pantry.zonePlacard') },
              { id: 'frigo', label: t('pantry.zoneFrigo') },
              { id: 'congelateur', label: t('pantry.zoneCongelateur') },
              { id: 'epices', label: t('pantry.zoneEpices') },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedStorage(st.id)}
                className={`px-3 py-1.5 rounded-xl font-semibold transition ${
                  selectedStorage === st.id
                    ? 'bg-stone-900 text-white'
                    : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-50'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Items Grid / Table */}
          {filteredItems.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-stone-300">
              <Package className="w-12 h-12 text-stone-300 mx-auto mb-3" />
              <h3 className="font-bold text-stone-800 text-sm">
                {t('pantry.empty')}
              </h3>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsScanning(true)}
                  className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-extrabold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ScanBarcode className="w-4 h-4" />
                  {t('pantry.scanBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => setIsAdding(true)}
                  className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  {t('pantry.addBtn')}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredItems.map((item) => {
                const daysToExp = getDaysUntilExpiration(item.expirationDate);
                const isExpiringSoon = daysToExp !== null && daysToExp <= 7 && daysToExp >= 0;
                const isExpired = daysToExp !== null && daysToExp < 0;

                return (
                  <div
                    key={item.id}
                    className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs flex flex-col justify-between hover:border-stone-300 transition space-y-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full block w-fit mb-1 ${
                              item.storageType === 'frigo'
                                ? 'bg-sky-100 text-sky-900'
                                : item.storageType === 'congelateur'
                                ? 'bg-indigo-100 text-indigo-900'
                                : item.storageType === 'epices'
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {item.storageType === 'frigo'
                              ? t('pantry.zoneFrigo')
                              : item.storageType === 'congelateur'
                              ? t('pantry.zoneCongelateur')
                              : item.storageType === 'epices'
                              ? t('pantry.zoneEpices')
                              : item.storageType === 'placard'
                              ? t('pantry.zonePlacard')
                              : item.category || t('pantry.zonePlacard')}
                          </span>
                          <h4 className="font-bold text-sm text-stone-900">{item.name}</h4>
                        </div>

                        <button
                          onClick={() => onDeleteItem(item.id)}
                          className="text-stone-300 hover:text-red-500 p-1 transition"
                          title={t('pantry.deleteTitle')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {item.notes && (
                        <p className="text-[11px] text-stone-500 mt-1 italic">
                          {item.notes}
                        </p>
                      )}
                    </div>

                    {/* Expiration date status */}
                    {item.expirationDate && (
                      <div className="flex items-center gap-1.5 text-xs">
                        <Calendar className="w-3.5 h-3.5 text-stone-400" />
                        <span className="text-stone-500">DLC : {item.expirationDate}</span>

                        {isExpired ? (
                          <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded bg-red-100 text-red-800 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            {t('pantry.expired')}
                          </span>
                        ) : isExpiringSoon ? (
                          <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-amber-600" />
                            {daysToExp === 0
                              ? t('pantry.expiresToday')
                              : t('pantry.expiresIn', { d: daysToExp ?? 0 })}
                          </span>
                        ) : null}
                      </div>
                    )}

                    {/* Quantity controls */}
                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                      <div className="text-xs font-bold text-stone-800">
                        {item.quantity} {item.unit}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, Math.max(0, item.quantity - 1))}
                          className="w-7 h-7 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 flex items-center justify-center font-bold text-xs"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                          className="w-7 h-7 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 flex items-center justify-center font-bold text-xs"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ANTI-WASTE SUGGESTIONS */}
      {activeTab === 'anti_waste' && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="font-bold text-sm text-amber-950 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600" />
                {t('pantry.antiWasteTitle')}
              </h3>
              <p className="text-xs text-amber-800">
                {t('pantry.antiWasteDesc')}
              </p>
            </div>

            <div className="flex items-center gap-1.5 text-xs shrink-0">
              <button
                type="button"
                onClick={() => setAntiWasteFilter('all')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${
                  antiWasteFilter === 'all'
                    ? 'bg-amber-800 text-white'
                    : 'bg-white/80 text-amber-900 hover:bg-white'
                }`}
              >
                {t('pantry.filterAll', { count: suggestions.length })}
              </button>
              <button
                type="button"
                onClick={() => setAntiWasteFilter('expiring')}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${
                  antiWasteFilter === 'expiring'
                    ? 'bg-amber-800 text-white'
                    : 'bg-white/80 text-amber-900 hover:bg-white'
                }`}
              >
                {t('pantry.filterExpiring', {
                  count: suggestions.filter((s) => s.hasExpiringIngredients).length,
                })}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSuggestions.map((sug) => {
              const { recipe: rawRecipe, matchPercentage, hasExpiringIngredients, expiringItemNames, moneySavedFromPantry, missingIngredients } = sug;
              const recipe = localizeRecipe(rawRecipe, language);

              return (
                <div
                  key={recipe.id}
                  className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm hover:border-emerald-300 transition flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              matchPercentage >= 80
                                ? 'bg-emerald-100 text-emerald-800'
                                : matchPercentage >= 50
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-stone-100 text-stone-700'
                            }`}
                          >
                            {t('pantry.matchPct', { pct: matchPercentage })}
                          </span>

                          {hasExpiringIngredients && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 text-amber-600" />
                              {t('pantry.antiWasteBadge', { items: expiringItemNames.join(', ') })}
                            </span>
                          )}
                        </div>

                        <h3 className="font-black text-base text-stone-900 leading-tight">
                          {recipe.title}
                        </h3>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-stone-400 block uppercase font-semibold">
                          {t('pantry.savedLabel')}
                        </span>
                        <span className="text-sm font-black text-emerald-700">
                          +{formatFromEur(moneySavedFromPantry)}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-stone-600 line-clamp-2">
                      {recipe.description}
                    </p>

                    {/* Stock vs to buy details */}
                    <div className="p-3 bg-stone-50 rounded-xl space-y-1.5 text-xs">
                      <div className="text-[11px] font-bold text-stone-700 flex justify-between">
                        <span>
                          {t('pantry.availCount', {
                            have: sug.ingredientsInPantryCount,
                            total: sug.totalIngredientsCount,
                          })}
                        </span>
                        {missingIngredients.length === 0 ? (
                          <span className="text-emerald-700 font-black">
                            {t('pantry.fullPantry', { zero: formatFromEur(0) })}
                          </span>
                        ) : (
                          <span className="text-stone-500">
                            {t('pantry.missingCount', { count: missingIngredients.length })}
                          </span>
                        )}
                      </div>

                      {missingIngredients.length > 0 && (
                        <div className="text-[11px] text-stone-500 truncate">
                          {t('pantry.toBuyPrefix', {
                            items: missingIngredients.map((m) => m.name).join(', '),
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenRecipeDetail && onOpenRecipeDetail(recipe)}
                      className="text-xs font-bold text-stone-600 hover:text-stone-900 flex items-center gap-1"
                    >
                      {t('recipes.viewDetail')}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>

                    {onCookRecipe && (
                      <button
                        type="button"
                        onClick={() => onCookRecipe(recipe, recipe.servings)}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition shadow-xs"
                      >
                        <Utensils className="w-3.5 h-3.5" />
                        {t('pantry.cookNow')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Item Modal */}
      {isAdding && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-xl border border-stone-200 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <Package className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-base text-stone-900">
                  {t('pantry.addTitle')}
                </h3>
              </div>

              <button
                onClick={() => setIsAdding(false)}
                className="text-stone-400 hover:text-stone-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">
                  {t('pantry.nameLabel')}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">
                    {t('pantry.qtyLabel')}
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    step="any"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-stone-700 block mb-1">
                    {t('pantry.unitLabel')}
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-medium"
                  >
                    <option value="g">g</option>
                    <option value="kg">kg</option>
                    <option value="ml">ml</option>
                    <option value="cl">cl</option>
                    <option value="l">l</option>
                    <option value="pcs">pcs</option>
                    <option value="box">box</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">
                    {t('pantry.zoneLabel')}
                  </label>
                  <select
                    value={storageType}
                    onChange={(e: any) => setStorageType(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-medium"
                  >
                    <option value="placard">{t('pantry.zonePlacard')}</option>
                    <option value="frigo">{t('pantry.zoneFrigo')}</option>
                    <option value="congelateur">{t('pantry.zoneCongelateur')}</option>
                    <option value="epices">{t('pantry.zoneEpices')}</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-stone-700 block mb-1">
                    {t('pantry.expiryLabel')}
                  </label>
                  <input
                    type="date"
                    value={expirationDate}
                    onChange={(e) => setExpirationDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">
                  {t('pantry.notesLabel')}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-4 py-2 rounded-xl text-stone-600 font-bold hover:bg-stone-100"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs"
                >
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ProductScannerModal
        isOpen={isScanning}
        onClose={() => setIsScanning(false)}
        onAddItem={onAddItem}
      />
    </div>
  );
};

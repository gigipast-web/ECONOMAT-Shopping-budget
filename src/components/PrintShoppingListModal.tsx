import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, Download, X, Check, ShoppingBag, Utensils, PackageCheck } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { LANGUAGE_INTL_LOCALE } from '../i18n/recipeTranslations';

export interface PrintableMealEntry {
  label?: string;
  title: string;
  servings?: number;
}

export interface PrintableBuyItem {
  name: string;
  quantityLabel: string;
  category?: string;
  productLabel?: string;
  estimatedPrice?: number;
}

export interface PrintablePantryItem {
  name: string;
  quantityLabel: string;
}

export interface PrintableStoreGroup {
  storeBrand: string;
  storeName: string;
  subtotal: number;
  items: {
    ingredientName: string;
    productName: string;
    price: number;
    leftoverInfo?: string;
  }[];
}

interface PrintShoppingListModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  meals: PrintableMealEntry[];
  itemsToBuy: PrintableBuyItem[];
  itemsInPantry?: PrintablePantryItem[];
  estimatedTotal?: number;
  multiStoreGroups?: PrintableStoreGroup[];
  pricesAreAlreadyLocal?: boolean;
}

export const PrintShoppingListModal: React.FC<PrintShoppingListModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  meals,
  itemsToBuy,
  itemsInPantry = [],
  estimatedTotal,
  multiStoreGroups,
  pricesAreAlreadyLocal = false,
}) => {
  const { language, t, formatFromEur, formatLocalAmount } = useI18n();
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [downloadedTxt, setDownloadedTxt] = useState(false);

  const formatPrice = (val: number) =>
    pricesAreAlreadyLocal ? formatLocalAmount(val) : formatFromEur(val);

  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add('economat-printing');
    return () => {
      document.body.classList.remove('economat-printing');
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const todayFormatted = new Date().toLocaleDateString(
    LANGUAGE_INTL_LOCALE[language] || 'fr-FR',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }
  );

  const toggleItem = (key: string) => {
    setCheckedMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadTxt = () => {
    const lines: string[] = [];
    lines.push('==================================================');
    lines.push("ÉCONOMAT — Une appli de L'ESCAPADE DE JOS");
    lines.push(title);
    if (subtitle) lines.push(subtitle);
    lines.push(`Date : ${todayFormatted}`);
    lines.push('==================================================');
    lines.push('');

    if (meals.length > 0) {
      lines.push('MENU DE LA SEMAINE :');
      meals.forEach((m) => {
        const prefix = m.label ? `${m.label} : ` : '- ';
        const serv = m.servings ? ` (${m.servings} pers.)` : '';
        lines.push(`${prefix}${m.title}${serv}`);
      });
      lines.push('');
    }

    if (multiStoreGroups && multiStoreGroups.length > 0) {
      lines.push('LISTE DE COURSES PAR MAGASIN :');
      multiStoreGroups.forEach((group) => {
        lines.push(`\n[ ${group.storeBrand} — ${group.storeName} | Sous-total : ${formatPrice(group.subtotal)} ]`);
        group.items.forEach((it) => {
          lines.push(`  [ ] ${it.ingredientName} (${it.productName}) — ${formatPrice(it.price)}`);
        });
      });
    } else {
      lines.push('ARTICLES À ACHETER :');
      if (itemsToBuy.length === 0) {
        lines.push('  Tous les ingrédients sont déjà dans votre placard !');
      } else {
        itemsToBuy.forEach((item) => {
          const prod = item.productLabel ? ` | ${item.productLabel}` : '';
          const price = item.estimatedPrice !== undefined ? ` — ${formatPrice(item.estimatedPrice)}` : '';
          lines.push(`[ ] ${item.name} (${item.quantityLabel})${prod}${price}`);
        });
      }
    }

    if (itemsInPantry.length > 0) {
      lines.push('');
      lines.push('DÉJÀ EN STOCK DANS MON ÉCONOMAT (PLACARD) :');
      itemsInPantry.forEach((p) => {
        lines.push(`[x] ${p.name} (${p.quantityLabel})`);
      });
    }

    if (estimatedTotal !== undefined) {
      lines.push('');
      lines.push(`TOTAL ESTIMÉ EN CAISSE : ${formatPrice(estimatedTotal)}`);
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'liste-courses-economat.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadedTxt(true);
    setTimeout(() => setDownloadedTxt(false), 2500);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-stone-900/65 backdrop-blur-xs overflow-y-auto p-3 sm:p-6 print:static print:inset-auto print:bg-white print:p-0 print:overflow-visible"
      onClick={onClose}
    >
      <div
        className="mx-auto max-w-3xl bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden print:max-w-none print:shadow-none print:border-none print:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar (hidden when printing) */}
        <div className="bg-emerald-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2.5">
            <Printer className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="text-sm font-extrabold">Aperçu avant impression</h2>
              <p className="text-[11px] text-emerald-100">
                Mise en page optimisée A4 pour papier ou enregistrement PDF
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              {downloadedTxt ? <Check className="w-3.5 h-3.5 text-amber-300" /> : <Download className="w-3.5 h-3.5" />}
              <span>{downloadedTxt ? 'Fichier prêt' : 'Télécharger (.txt)'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-extrabold flex items-center gap-1.5 transition shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{t('common.print')} / PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              aria-label={t('common.close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Sheet Content */}
        <div className="p-6 sm:p-8 space-y-6 text-stone-900 bg-white print:p-0">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b-2 border-emerald-700">
            <div className="flex items-center gap-3">
              <img
                src="/pwa-192x192.png"
                alt="Logo Économat"
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-xl object-cover border border-emerald-700/20 shrink-0"
              />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-black text-lg tracking-tight text-stone-900">ÉCONOMAT</span>
                  <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    Une appli de L&apos;ESCAPADE DE JOS
                  </span>
                </div>
                <h1 className="text-xl font-black text-emerald-900 mt-0.5">{title}</h1>
                {subtitle && <p className="text-xs text-stone-600 mt-0.5">{subtitle}</p>}
              </div>
            </div>

            <div className="text-right text-xs text-stone-500 shrink-0">
              <div className="capitalize font-semibold text-stone-700">{todayFormatted}</div>
              {estimatedTotal !== undefined && (
                <div className="mt-1 inline-block px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-black">
                  {t('comp.totalEstimated')} : {formatPrice(estimatedTotal)}
                </div>
              )}
            </div>
          </div>

          {/* Weekly Meals Summary */}
          {meals.length > 0 && (
            <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 print:bg-white print:border-stone-300">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-700 flex items-center gap-1.5 mb-2.5">
                <Utensils className="w-3.5 h-3.5 text-emerald-700" />
                Repas prévus cette semaine ({meals.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
                {meals.map((meal, idx) => (
                  <div key={idx} className="flex items-baseline gap-1.5">
                    <span className="font-bold text-emerald-800 shrink-0">
                      {meal.label ? `${meal.label} :` : `${idx + 1}.`}
                    </span>
                    <span className="font-semibold text-stone-900">{meal.title}</span>
                    {meal.servings && (
                      <span className="text-stone-500 text-[11px]">({meal.servings} pers.)</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Shopping Checklist: Multi-Store OR Single List */}
          {multiStoreGroups && multiStoreGroups.length > 0 ? (
            <div className="space-y-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-emerald-700" />
                Feuille de route par enseigne
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print:grid-cols-2">
                {multiStoreGroups.map((group) => (
                  <div
                    key={group.storeBrand}
                    className="border border-stone-300 rounded-xl p-4 break-inside-avoid"
                  >
                    <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-stone-200">
                      <div>
                        <div className="font-black text-sm text-stone-900">{group.storeBrand}</div>
                        <div className="text-[11px] text-stone-500">{group.storeName}</div>
                      </div>
                      <div className="text-sm font-black text-emerald-800">
                        {formatPrice(group.subtotal)}
                      </div>
                    </div>

                    <ul className="space-y-2">
                      {group.items.map((item, idx) => {
                        const key = `${group.storeBrand}-${idx}`;
                        const checked = !!checkedMap[key];
                        return (
                          <li
                            key={key}
                            onClick={() => toggleItem(key)}
                            className="flex items-start justify-between gap-2 text-xs cursor-pointer"
                          >
                            <div className="flex items-start gap-2">
                              <span
                                className={`mt-0.5 w-4 h-4 rounded-xs border-2 flex items-center justify-center shrink-0 ${
                                  checked
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'border-stone-500 bg-white'
                                }`}
                              >
                                {checked && <Check className="w-3 h-3" />}
                              </span>
                              <div className={checked ? 'line-through text-stone-400' : ''}>
                                <span className="font-bold text-stone-900">{item.ingredientName}</span>
                                <div className="text-[11px] text-stone-500">{item.productName}</div>
                              </div>
                            </div>
                            <span className="font-bold text-stone-800 shrink-0">
                              {formatPrice(item.price)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-emerald-700" />
                {t('comp.ingredientsToBuy')} ({itemsToBuy.length})
              </h3>

              {itemsToBuy.length === 0 ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
                  Tous les ingrédients nécessaires sont déjà disponibles dans votre Économat (placard) !
                </div>
              ) : (
                <div className="border border-stone-300 rounded-xl divide-y divide-stone-200">
                  {itemsToBuy.map((item, idx) => {
                    const key = `buy-${idx}`;
                    const checked = !!checkedMap[key];
                    return (
                      <div
                        key={key}
                        onClick={() => toggleItem(key)}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs hover:bg-stone-50 cursor-pointer break-inside-avoid"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`mt-0.5 w-4 h-4 rounded-xs border-2 flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-stone-600 bg-white'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                          <div className={`min-w-0 ${checked ? 'line-through text-stone-400' : ''}`}>
                            <div className="font-bold text-stone-900">
                              {item.name}{' '}
                              <span className="font-semibold text-emerald-800">
                                ({item.quantityLabel})
                              </span>
                            </div>
                            {item.productLabel && (
                              <div className="text-[11px] text-stone-500">{item.productLabel}</div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {item.category && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-stone-100 text-stone-600 font-medium hidden sm:inline-block print:inline-block">
                              {item.category}
                            </span>
                          )}
                          {item.estimatedPrice !== undefined && (
                            <span className="font-bold text-stone-900 min-w-[52px] text-right">
                              {formatPrice(item.estimatedPrice)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Already in Pantry */}
          {itemsInPantry.length > 0 && (
            <div className="pt-2 space-y-2 break-inside-avoid">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                <PackageCheck className="w-3.5 h-3.5 text-emerald-700" />
                {t('comp.alreadyInPantry')} ({itemsInPantry.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {itemsInPantry.map((p, idx) => (
                  <span
                    key={idx}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-medium"
                  >
                    ✓ {p.name} ({p.quantityLabel})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Print footer */}
          <div className="pt-3 border-t border-stone-200 text-[10px] text-stone-400 flex items-center justify-between">
            <span>Économat — Le Waze du panier de courses • L&apos;ESCAPADE DE JOS</span>
            <span>Bonnes courses !</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  CountryCode,
  getCountryConfig,
  getCountryDisplayName,
  getCurrencyFractionDigits,
  getCurrencyRateFromEur,
} from '../data/countries';
import {
  AnyTranslationKey,
  AppLanguage,
  COUNTRY_NAMES_BY_LANG,
  SUPPORTED_LANGUAGES,
  translate,
} from './translations';

interface I18nContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  countryCode: CountryCode;
  setCountryCode: (code: CountryCode) => void;
  currencySymbol: string;
  rateFromEur: number;
  t: (key: AnyTranslationKey, vars?: Record<string, string | number>) => string;
  getCountryName: (code: CountryCode) => string;
  formatFromEur: (eurAmount: number) => string;
  formatLocalAmount: (localAmount: number) => string;
  formatRawAmount: (amount: number) => string;
  formatUnitPriceFromEur: (eurAmount: number, comparableUnit: string) => string;
  formatComparableUnitLabel: (comparableUnit: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const PREFIX_CURRENCIES = new Set([
  'USD', 'GBP', 'CAD', 'AUD', 'NZD', 'HKD', 'SGD', 'TWD', 'MXN', 'BRL', 'ARS', 'CLP', 'COP', 'JPY', 'CNY', 'KRW', 'INR', 'ILS', 'PHP', 'TRY', 'NGN', 'THB', 'VND',
]);

const RATES_CACHE_KEY = 'economat_fx_rates_eur_v1';
const RATES_CACHE_TTL_MS = 12 * 60 * 60 * 1000;

export const normalizeAppLanguage = (raw?: string | null): AppLanguage => {
  const candidate = (raw || 'fr').toLowerCase().slice(0, 2) as AppLanguage;
  return SUPPORTED_LANGUAGES.some((l) => l.code === candidate) ? candidate : 'en';
};

function loadCachedLiveRates(): Record<string, number> | null {
  try {
    const raw = localStorage.getItem(RATES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt?: number; rates?: Record<string, number> };
    if (
      parsed &&
      typeof parsed.savedAt === 'number' &&
      Date.now() - parsed.savedAt < RATES_CACHE_TTL_MS &&
      parsed.rates &&
      typeof parsed.rates === 'object'
    ) {
      return parsed.rates;
    }
  } catch {
    // Ignore storage parse error
  }
  return null;
}

interface I18nProviderProps {
  countryCode: CountryCode;
  setCountryCode: (code: CountryCode) => void;
  children: React.ReactNode;
}

export const I18nProvider: React.FC<I18nProviderProps> = ({
  countryCode,
  setCountryCode,
  children,
}) => {
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    const saved = localStorage.getItem('economat_lang');
    if (saved) return normalizeAppLanguage(saved);
    return normalizeAppLanguage(getCountryConfig(countryCode).language);
  });

  const [liveRates, setLiveRates] = useState<Record<string, number> | null>(() =>
    typeof window !== 'undefined' ? loadCachedLiveRates() : null
  );

  // Refresh live EUR exchange rates in the background (non-blocking, cached 12h for offline mode)
  useEffect(() => {
    if (loadCachedLiveRates()) return;
    let cancelled = false;
    fetch('/api/currency/rates')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data || !data.rates || typeof data.rates !== 'object') return;
        setLiveRates(data.rates);
        try {
          localStorage.setItem(
            RATES_CACHE_KEY,
            JSON.stringify({ savedAt: Date.now(), rates: data.rates })
          );
        } catch {
          // Ignore quota errors
        }
      })
      .catch(() => {
        // Keep built-in fallback rates
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setLanguage = (nextLang: AppLanguage) => {
    const normalized = normalizeAppLanguage(nextLang);
    setLanguageState(normalized);
    localStorage.setItem('economat_lang', normalized);
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const countryCfg = getCountryConfig(countryCode);
  const activeRate = getCurrencyRateFromEur(countryCfg.currency, liveRates);

  const value = useMemo<I18nContextValue>(() => {
    const decimals = getCurrencyFractionDigits(countryCfg.currency);
    const isPrefix = PREFIX_CURRENCIES.has(countryCfg.currency);

    const wrapCurrency = (formatted: string) =>
      isPrefix
        ? `${countryCfg.currencySymbol}${formatted}`
        : `${formatted} ${countryCfg.currencySymbol}`;

    const formatLocalAmount = (localAmount: number) => {
      const safeVal = Number.isFinite(localAmount) ? localAmount : 0;
      const formatted =
        decimals === 0 ? Math.round(safeVal).toString() : safeVal.toFixed(decimals);
      return wrapCurrency(formatted);
    };

    const formatFromEur = (eurAmount: number) => formatLocalAmount(eurAmount * activeRate);

    const formatComparableUnitLabel = (comparableUnit: string) =>
      comparableUnit.replace(/€/g, countryCfg.currencySymbol);

    const formatUnitPriceFromEur = (eurAmount: number, comparableUnit: string) => {
      const unitSuffix = comparableUnit.replace(/^€/, '').trim();
      return `${formatFromEur(eurAmount)}${unitSuffix}`;
    };

    return {
      language,
      setLanguage,
      countryCode,
      setCountryCode,
      currencySymbol: countryCfg.currencySymbol,
      rateFromEur: activeRate,
      t: (key, vars) => translate(language, key, vars),
      getCountryName: (code) => {
        const upper = (code || '').toUpperCase();
        return (
          COUNTRY_NAMES_BY_LANG[language]?.[upper] ||
          getCountryDisplayName(upper, language) ||
          getCountryConfig(upper).name
        );
      },
      formatFromEur,
      formatLocalAmount,
      formatRawAmount: (amount) => {
        const safe = Number.isFinite(amount) ? amount : 0;
        const formatted =
          decimals === 0
            ? Math.round(safe).toString()
            : safe % 1 === 0
            ? safe.toString()
            : safe.toFixed(decimals);
        return wrapCurrency(formatted);
      },
      formatUnitPriceFromEur,
      formatComparableUnitLabel,
    };
  }, [language, countryCode, setCountryCode, countryCfg, activeRate]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    const fallbackCountry = getCountryConfig('FR');
    return {
      language: 'fr',
      setLanguage: () => {},
      countryCode: 'FR',
      setCountryCode: () => {},
      currencySymbol: fallbackCountry.currencySymbol,
      rateFromEur: fallbackCountry.rateFromEur,
      t: (key, vars) => translate('fr', key, vars),
      getCountryName: (code) => getCountryConfig(code).name,
      formatFromEur: (eurAmount) => `${eurAmount.toFixed(2)} €`,
      formatLocalAmount: (localAmount) => `${localAmount.toFixed(2)} €`,
      formatRawAmount: (amount) => `${amount} €`,
      formatUnitPriceFromEur: (eurAmount, comparableUnit) =>
        `${eurAmount.toFixed(2)} ${comparableUnit}`,
      formatComparableUnitLabel: (comparableUnit) => comparableUnit,
    };
  }
  return ctx;
}

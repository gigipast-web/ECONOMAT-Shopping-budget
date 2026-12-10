import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { CountryCode, getCountryConfig } from '../data/countries';
import {
  AppLanguage,
  COUNTRY_NAMES_BY_LANG,
  SUPPORTED_LANGUAGES,
  TranslationKey,
  translate,
} from './translations';

interface I18nContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  countryCode: CountryCode;
  setCountryCode: (code: CountryCode) => void;
  currencySymbol: string;
  rateFromEur: number;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  getCountryName: (code: CountryCode) => string;
  formatFromEur: (eurAmount: number) => string;
  formatLocalAmount: (localAmount: number) => string;
  formatRawAmount: (amount: number) => string;
  formatUnitPriceFromEur: (eurAmount: number, comparableUnit: string) => string;
  formatComparableUnitLabel: (comparableUnit: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const normalizeAppLanguage = (raw?: string | null): AppLanguage => {
  const candidate = (raw || 'fr').toLowerCase().slice(0, 2) as AppLanguage;
  return SUPPORTED_LANGUAGES.some((l) => l.code === candidate) ? candidate : 'fr';
};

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

  const setLanguage = (nextLang: AppLanguage) => {
    const normalized = normalizeAppLanguage(nextLang);
    setLanguageState(normalized);
    localStorage.setItem('economat_lang', normalized);
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const countryCfg = getCountryConfig(countryCode);

  const value = useMemo<I18nContextValue>(() => {
    const formatLocalAmount = (localAmount: number) => {
      const safeVal = Number.isFinite(localAmount) ? localAmount : 0;
      const formatted =
        countryCfg.currency === 'NOK' || countryCfg.currency === 'SEK'
          ? Math.round(safeVal).toString()
          : safeVal.toFixed(2);
      return countryCfg.currency === 'USD'
        ? `$${formatted}`
        : countryCfg.currency === 'GBP'
        ? `£${formatted}`
        : `${formatted} ${countryCfg.currencySymbol}`;
    };

    const formatFromEur = (eurAmount: number) =>
      formatLocalAmount(eurAmount * countryCfg.rateFromEur);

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
      rateFromEur: countryCfg.rateFromEur,
      t: (key, vars) => translate(language, key, vars),
      getCountryName: (code) =>
        COUNTRY_NAMES_BY_LANG[language]?.[code] ||
        COUNTRY_NAMES_BY_LANG.fr[code] ||
        getCountryConfig(code).name,
      formatFromEur,
      formatLocalAmount,
      formatRawAmount: (amount) => {
        const formatted =
          countryCfg.currency === 'NOK' || countryCfg.currency === 'SEK'
            ? amount % 1 === 0
              ? amount.toString()
              : amount.toFixed(0)
            : amount % 1 === 0
            ? amount.toString()
            : amount.toFixed(2);
        return countryCfg.currency === 'USD'
          ? `$${formatted}`
          : countryCfg.currency === 'GBP'
          ? `£${formatted}`
          : `${formatted} ${countryCfg.currencySymbol}`;
      },
      formatUnitPriceFromEur,
      formatComparableUnitLabel,
    };
  }, [language, countryCode, setCountryCode, countryCfg]);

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

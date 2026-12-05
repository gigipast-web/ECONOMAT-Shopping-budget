export type CountryCode =
  | 'FR'
  | 'BE'
  | 'CH'
  | 'LU'
  | 'DE'
  | 'ES'
  | 'IT'
  | 'PT'
  | 'NL'
  | 'GB'
  | 'IE'
  | 'AT'
  | 'PL'
  | 'SE'
  | 'NO'
  | 'US';

export interface CountryPresetCity {
  code: string;
  label: string;
  lat: number;
  lng: number;
}

export interface CountryConfig {
  code: CountryCode;
  name: string;
  regionLabel: 'Europe' | 'Amérique du Nord';
  flag: string;
  currency: 'EUR' | 'USD' | 'GBP' | 'CHF' | 'PLN' | 'SEK' | 'NOK';
  currencySymbol: string;
  rateFromEur: number;
  language: string;
  postalLabel: string;
  postalPlaceholder: string;
  postalHint: string;
  popularChains: string[];
  presets: CountryPresetCity[];
}

export const SUPPORTED_COUNTRIES: CountryConfig[] = [
  {
    code: 'FR',
    name: 'France',
    regionLabel: 'Europe',
    flag: '🇫🇷',
    currency: 'EUR',
    currencySymbol: '€',
    rateFromEur: 1,
    language: 'fr',
    postalLabel: 'Code postal',
    postalPlaceholder: 'Ex : 75015, 69002, 33000...',
    postalHint: '5 chiffres',
    popularChains: ['Lidl', 'E.Leclerc', 'Aldi', 'Carrefour', 'Intermarché'],
    presets: [
      { code: '75015', label: 'Paris 15e', lat: 48.8422, lng: 2.2997 },
      { code: '69002', label: 'Lyon Presqu’île', lat: 45.7538, lng: 4.8286 },
      { code: '33000', label: 'Bordeaux Centre', lat: 44.8378, lng: -0.5792 },
      { code: '59000', label: 'Lille', lat: 50.6292, lng: 3.0573 },
    ],
  },
  {
    code: 'US',
    name: 'États-Unis (USA)',
    regionLabel: 'Amérique du Nord',
    flag: '🇺🇸',
    currency: 'USD',
    currencySymbol: '$',
    rateFromEur: 1.08,
    language: 'en',
    postalLabel: 'ZIP Code',
    postalPlaceholder: 'Ex : 10001, 90001, 60601...',
    postalHint: '5 digits ZIP',
    popularChains: ['Walmart', 'Target', 'Aldi', 'Lidl', "Trader Joe's", 'Whole Foods', 'Kroger'],
    presets: [
      { code: '10001', label: 'New York (Manhattan)', lat: 40.7506, lng: -73.9971 },
      { code: '90001', label: 'Los Angeles', lat: 33.9731, lng: -118.2479 },
      { code: '60601', label: 'Chicago', lat: 41.8865, lng: -87.6186 },
      { code: '33101', label: 'Miami', lat: 25.7743, lng: -80.1937 },
    ],
  },
  {
    code: 'BE',
    name: 'Belgique',
    regionLabel: 'Europe',
    flag: '🇧🇪',
    currency: 'EUR',
    currencySymbol: '€',
    rateFromEur: 1,
    language: 'fr',
    postalLabel: 'Code postal',
    postalPlaceholder: 'Ex : 1000, 4000, 2000...',
    postalHint: '4 chiffres',
    popularChains: ['Colruyt', 'Delhaize', 'Carrefour', 'Aldi', 'Lidl'],
    presets: [
      { code: '1000', label: 'Bruxelles', lat: 50.8503, lng: 4.3517 },
      { code: '4000', label: 'Liège', lat: 50.6326, lng: 5.5797 },
      { code: '2000', label: 'Anvers', lat: 51.2194, lng: 4.4025 },
    ],
  },
  {
    code: 'CH',
    name: 'Suisse',
    regionLabel: 'Europe',
    flag: '🇨🇭',
    currency: 'CHF',
    currencySymbol: 'CHF',
    rateFromEur: 0.95,
    language: 'fr',
    postalLabel: 'NPA / Code postal',
    postalPlaceholder: 'Ex : 1201, 1003, 8001...',
    postalHint: '4 chiffres',
    popularChains: ['Migros', 'Coop', 'Aldi', 'Lidl', 'Denner'],
    presets: [
      { code: '1201', label: 'Genève', lat: 46.2089, lng: 6.1404 },
      { code: '1003', label: 'Lausanne', lat: 46.5197, lng: 6.6323 },
      { code: '8001', label: 'Zurich', lat: 47.3769, lng: 8.5417 },
    ],
  },
  {
    code: 'DE',
    name: 'Allemagne',
    regionLabel: 'Europe',
    flag: '🇩🇪',
    currency: 'EUR',
    currencySymbol: '€',
    rateFromEur: 1,
    language: 'de',
    postalLabel: 'Postleitzahl',
    postalPlaceholder: 'Ex : 10115, 80331...',
    postalHint: '5 chiffres',
    popularChains: ['Lidl', 'Aldi', 'REWE', 'EDEKA', 'Kaufland'],
    presets: [
      { code: '10115', label: 'Berlin Mitte', lat: 52.5326, lng: 13.3847 },
      { code: '80331', label: 'Munich', lat: 48.1372, lng: 11.5755 },
    ],
  },
  {
    code: 'ES',
    name: 'Espagne',
    regionLabel: 'Europe',
    flag: '🇪🇸',
    currency: 'EUR',
    currencySymbol: '€',
    rateFromEur: 1,
    language: 'es',
    postalLabel: 'Código postal',
    postalPlaceholder: 'Ex : 28001, 08001...',
    postalHint: '5 chiffres',
    popularChains: ['Mercadona', 'Carrefour', 'Lidl', 'Aldi', 'Dia'],
    presets: [
      { code: '28001', label: 'Madrid', lat: 40.4234, lng: -3.6887 },
      { code: '08001', label: 'Barcelone', lat: 41.3802, lng: 2.1708 },
    ],
  },
  {
    code: 'IT',
    name: 'Italie',
    regionLabel: 'Europe',
    flag: '🇮🇹',
    currency: 'EUR',
    currencySymbol: '€',
    rateFromEur: 1,
    language: 'it',
    postalLabel: 'CAP / Code postal',
    postalPlaceholder: 'Ex : 00184, 20121...',
    postalHint: '5 chiffres',
    popularChains: ['Esselunga', 'Conad', 'Coop', 'Carrefour', 'Lidl'],
    presets: [
      { code: '00184', label: 'Rome', lat: 41.8933, lng: 12.4959 },
      { code: '20121', label: 'Milan', lat: 45.4722, lng: 9.1878 },
    ],
  },
  {
    code: 'GB',
    name: 'Royaume-Uni',
    regionLabel: 'Europe',
    flag: '🇬🇧',
    currency: 'GBP',
    currencySymbol: '£',
    rateFromEur: 0.85,
    language: 'en',
    postalLabel: 'Postcode',
    postalPlaceholder: 'Ex : SW1A 1AA, M1 1AE...',
    postalHint: 'UK Postcode',
    popularChains: ['Tesco', "Sainsbury's", 'Aldi', 'Lidl', 'Asda'],
    presets: [
      { code: 'SW1A 1AA', label: 'Londres', lat: 51.5014, lng: -0.1419 },
      { code: 'M1 1AE', label: 'Manchester', lat: 53.4794, lng: -2.2389 },
    ],
  },
  {
    code: 'PT',
    name: 'Portugal',
    regionLabel: 'Europe',
    flag: '🇵🇹',
    currency: 'EUR',
    currencySymbol: '€',
    rateFromEur: 1,
    language: 'pt',
    postalLabel: 'Código postal',
    postalPlaceholder: 'Ex : 1100-148, 4000-007...',
    postalHint: '4+3 chiffres',
    popularChains: ['Continente', 'Pingo Doce', 'Lidl', 'Aldi', 'Auchan'],
    presets: [
      { code: '1100-148', label: 'Lisbonne', lat: 38.7139, lng: -9.1394 },
      { code: '4000-007', label: 'Porto', lat: 41.1496, lng: -8.6109 },
    ],
  },
  {
    code: 'NL',
    name: 'Pays-Bas',
    regionLabel: 'Europe',
    flag: '🇳🇱',
    currency: 'EUR',
    currencySymbol: '€',
    rateFromEur: 1,
    language: 'nl',
    postalLabel: 'Postcode',
    postalPlaceholder: 'Ex : 1012, 3011...',
    postalHint: '4 chiffres',
    popularChains: ['Albert Heijn', 'Jumbo', 'Lidl', 'Aldi'],
    presets: [
      { code: '1012', label: 'Amsterdam', lat: 52.3731, lng: 4.8926 },
      { code: '3011', label: 'Rotterdam', lat: 51.9225, lng: 4.4792 },
    ],
  },
  {
    code: 'LU',
    name: 'Luxembourg',
    regionLabel: 'Europe',
    flag: '🇱🇺',
    currency: 'EUR',
    currencySymbol: '€',
    rateFromEur: 1,
    language: 'fr',
    postalLabel: 'Code postal',
    postalPlaceholder: 'Ex : 1111, 4001...',
    postalHint: '4 chiffres',
    popularChains: ['Cactus', 'Delhaize', 'Auchan', 'Lidl', 'Aldi'],
    presets: [
      { code: '1111', label: 'Luxembourg-Ville', lat: 49.6116, lng: 6.1319 },
    ],
  },
  {
    code: 'AT',
    name: 'Autriche',
    regionLabel: 'Europe',
    flag: '🇦🇹',
    currency: 'EUR',
    currencySymbol: '€',
    rateFromEur: 1,
    language: 'de',
    postalLabel: 'PLZ',
    postalPlaceholder: 'Ex : 1010, 5020...',
    postalHint: '4 chiffres',
    popularChains: ['BILLA', 'SPAR', 'HOFER (Aldi)', 'Lidl'],
    presets: [
      { code: '1010', label: 'Vienne', lat: 48.2082, lng: 16.3738 },
    ],
  },
  {
    code: 'IE',
    name: 'Irlande',
    regionLabel: 'Europe',
    flag: '🇮🇪',
    currency: 'EUR',
    currencySymbol: '€',
    rateFromEur: 1,
    language: 'en',
    postalLabel: 'Eircode',
    postalPlaceholder: 'Ex : D01, T12...',
    postalHint: 'Eircode',
    popularChains: ['Tesco', 'Dunnes Stores', 'SuperValu', 'Aldi', 'Lidl'],
    presets: [
      { code: 'D01', label: 'Dublin', lat: 53.3498, lng: -6.2603 },
    ],
  },
  {
    code: 'PL',
    name: 'Pologne',
    regionLabel: 'Europe',
    flag: '🇵🇱',
    currency: 'PLN',
    currencySymbol: 'zł',
    rateFromEur: 4.3,
    language: 'pl',
    postalLabel: 'Kod pocztowy',
    postalPlaceholder: 'Ex : 00-001, 31-001...',
    postalHint: 'XX-XXX',
    popularChains: ['Biedronka', 'Lidl', 'Carrefour', 'Auchan'],
    presets: [
      { code: '00-001', label: 'Varsovie', lat: 52.2297, lng: 21.0122 },
    ],
  },
  {
    code: 'SE',
    name: 'Suède',
    regionLabel: 'Europe',
    flag: '🇸🇪',
    currency: 'SEK',
    currencySymbol: 'kr',
    rateFromEur: 11.4,
    language: 'sv',
    postalLabel: 'Postnummer',
    postalPlaceholder: 'Ex : 11122, 41101...',
    postalHint: '5 chiffres',
    popularChains: ['ICA', 'Coop', 'Willys', 'Lidl'],
    presets: [
      { code: '11122', label: 'Stockholm', lat: 59.3293, lng: 18.0686 },
    ],
  },
  {
    code: 'NO',
    name: 'Norvège',
    regionLabel: 'Europe',
    flag: '🇳🇴',
    currency: 'NOK',
    currencySymbol: 'kr',
    rateFromEur: 11.7,
    language: 'no',
    postalLabel: 'Postnummer',
    postalPlaceholder: 'Ex : 0150, 5003, 7010...',
    postalHint: '4 chiffres',
    popularChains: ['REMA 1000', 'KIWI', 'Meny', 'Coop Extra', 'Bunnpris'],
    presets: [
      { code: '0150', label: 'Oslo Sentrum', lat: 59.9139, lng: 10.7522 },
      { code: '5003', label: 'Bergen', lat: 60.3913, lng: 5.3221 },
      { code: '7010', label: 'Trondheim', lat: 63.4305, lng: 10.3951 },
    ],
  },
];

export function getCountryConfig(code?: string): CountryConfig {
  return (
    SUPPORTED_COUNTRIES.find((c) => c.code === code) || SUPPORTED_COUNTRIES[0]
  );
}

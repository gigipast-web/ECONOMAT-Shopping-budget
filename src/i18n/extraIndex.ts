import type { AppLanguage } from './translations';
import { EXTRA_UI_SMALL, type ExtraSmallKey } from './uiExtraSmall';
import { EXTRA_UI_AUTH_PRINT, type ExtraAuthPrintKey } from './uiExtraAuthPrint';
import { EXTRA_UI_SHOPPING, type ExtraShoppingKey } from './uiExtraShopping';
import { EXTRA_UI_ENERGY_CLUB, type ExtraEnergyClubKey } from './uiExtraEnergyClub';
import { EXTRA_UI_MAP, type ExtraMapKey } from './uiExtraMap';
import { EXTRA_UI_LEFTOVERS, type ExtraLeftoverKey } from './uiExtraLeftovers';
import { EXTRA_UI_ACCOUNT, type ExtraAccountKey } from './uiExtraAccount';

export type ExtraTranslationKey =
  | ExtraSmallKey
  | ExtraAuthPrintKey
  | ExtraShoppingKey
  | ExtraEnergyClubKey
  | ExtraMapKey
  | ExtraLeftoverKey
  | ExtraAccountKey;

export const EXTRA_TRANSLATIONS: Record<string, Record<AppLanguage, string>> = {
  ...EXTRA_UI_SMALL,
  ...EXTRA_UI_AUTH_PRINT,
  ...EXTRA_UI_SHOPPING,
  ...EXTRA_UI_ENERGY_CLUB,
  ...EXTRA_UI_MAP,
  ...EXTRA_UI_LEFTOVERS,
  ...EXTRA_UI_ACCOUNT,
};

import { SubscriptionTier } from '../types';

export type GooglePlaySku =
  | 'club_premium_monthly'
  | 'club_premium_annual'
  | 'club_family_monthly'
  | 'club_family_annual';

export interface GooglePlayProductMapping {
  sku: GooglePlaySku;
  tier: Exclude<SubscriptionTier, 'free'>;
  billingCycle: 'monthly' | 'annual';
  fallbackEurPrice: number;
}

export const GOOGLE_PLAY_PRODUCT_MAPPINGS: GooglePlayProductMapping[] = [
  {
    sku: 'club_premium_monthly',
    tier: 'club_premium',
    billingCycle: 'monthly',
    fallbackEurPrice: 4.99,
  },
  {
    sku: 'club_premium_annual',
    tier: 'club_premium',
    billingCycle: 'annual',
    fallbackEurPrice: 39,
  },
  {
    sku: 'club_family_monthly',
    tier: 'club_family',
    billingCycle: 'monthly',
    fallbackEurPrice: 7.99,
  },
  {
    sku: 'club_family_annual',
    tier: 'club_family',
    billingCycle: 'annual',
    fallbackEurPrice: 59,
  },
];

export const GOOGLE_PLAY_BILLING_METHOD = 'https://play.google.com/billing';

export interface DigitalGoodsItemDetail {
  itemId: string;
  title: string;
  description?: string;
  price: {
    currency: string;
    value: string;
  };
  type?: 'subscription' | 'inapp';
  subscriptionPeriod?: string;
  freeTrialPeriod?: string;
  introductoryPrice?: {
    currency: string;
    value: string;
  };
}

export interface DigitalGoodsPurchaseDetail {
  itemId: string;
  purchaseToken: string;
}

interface DigitalGoodsService {
  getDetails(itemIds: string[]): Promise<DigitalGoodsItemDetail[]>;
  listPurchases(): Promise<DigitalGoodsPurchaseDetail[]>;
  listPurchaseHistory?: () => Promise<DigitalGoodsPurchaseDetail[]>;
  consume?: (purchaseToken: string) => Promise<void>;
}

declare global {
  interface Window {
    getDigitalGoodsService?: (serviceProvider: string) => Promise<DigitalGoodsService>;
  }
}

export function getGooglePlaySkuForPlan(
  tier: SubscriptionTier,
  billingCycle: 'monthly' | 'annual'
): GooglePlaySku | null {
  if (tier === 'free') return null;
  const found = GOOGLE_PLAY_PRODUCT_MAPPINGS.find(
    (m) => m.tier === tier && m.billingCycle === billingCycle
  );
  return found ? found.sku : null;
}

export function getPlanMappingFromSku(sku: string): GooglePlayProductMapping | undefined {
  return GOOGLE_PLAY_PRODUCT_MAPPINGS.find((m) => m.sku === sku);
}

/**
 * Checks whether the W3C Digital Goods API for Google Play Billing is available
 * (only available when running inside a TWA installed from Google Play).
 */
export async function getPlayBillingService(): Promise<DigitalGoodsService | null> {
  if (typeof window === 'undefined' || typeof window.getDigitalGoodsService !== 'function') {
    return null;
  }
  try {
    const service = await window.getDigitalGoodsService(GOOGLE_PLAY_BILLING_METHOD);
    return service || null;
  } catch {
    return null;
  }
}

/**
 * Fetches live localized Play Store subscription details & prices when running in TWA.
 */
export async function fetchGooglePlayItemDetails(): Promise<Record<string, DigitalGoodsItemDetail>> {
  const service = await getPlayBillingService();
  if (!service) return {};

  try {
    const skus = GOOGLE_PLAY_PRODUCT_MAPPINGS.map((m) => m.sku);
    const details = await service.getDetails(skus);
    const byId: Record<string, DigitalGoodsItemDetail> = {};
    for (const item of details) {
      if (item?.itemId) {
        byId[item.itemId] = item;
      }
    }
    return byId;
  } catch {
    return {};
  }
}

/**
 * Lists active Google Play purchases owned by the current Play user (for Restore Purchases).
 */
export async function listActiveGooglePlayPurchases(): Promise<DigitalGoodsPurchaseDetail[]> {
  const service = await getPlayBillingService();
  if (!service) return [];
  try {
    const purchases = await service.listPurchases();
    return Array.isArray(purchases) ? purchases : [];
  } catch {
    return [];
  }
}

export interface GooglePlayPurchaseResult {
  sku: GooglePlaySku;
  purchaseToken: string;
}

/**
 * Launches the native Google Play Billing sheet via Payment Request API.
 */
export async function purchaseSubscriptionViaGooglePlay(
  sku: GooglePlaySku,
  label: string,
  fallbackPrice = '4.99',
  currency = 'EUR'
): Promise<GooglePlayPurchaseResult> {
  if (typeof window === 'undefined' || typeof window.PaymentRequest === 'undefined') {
    throw new Error('Payment Request API indisponible dans cet environnement.');
  }

  const service = await getPlayBillingService();
  if (!service) {
    throw new Error(
      "Google Play Billing est disponible uniquement lorsque l'application est lancée depuis l'application Android installée via Google Play."
    );
  }

  let amountValue = fallbackPrice;
  let amountCurrency = currency;

  try {
    const details = await service.getDetails([sku]);
    if (details?.[0]?.price?.value && details?.[0]?.price?.currency) {
      amountValue = details[0].price.value;
      amountCurrency = details[0].price.currency;
    }
  } catch {
    // Keep fallback display price in PaymentRequest
  }

  const methodData: PaymentMethodData[] = [
    {
      supportedMethods: GOOGLE_PLAY_BILLING_METHOD,
      data: {
        sku,
      },
    },
  ];

  const paymentDetails: PaymentDetailsInit = {
    total: {
      label,
      amount: {
        currency: amountCurrency,
        value: amountValue,
      },
    },
  };

  const request = new PaymentRequest(methodData, paymentDetails);
  const canPay = await request.canMakePayment();
  if (!canPay) {
    throw new Error("Impossible d'ouvrir le paiement Google Play sur cet appareil.");
  }

  const paymentResponse = await request.show();
  const details = (paymentResponse.details || {}) as {
    purchaseToken?: string;
    token?: string;
  };
  const purchaseToken = details.purchaseToken || details.token;

  if (!purchaseToken || typeof purchaseToken !== 'string') {
    await paymentResponse.complete('fail');
    throw new Error('Aucun jeton de transaction Google Play reçu.');
  }

  await paymentResponse.complete('success');
  return { sku, purchaseToken };
}

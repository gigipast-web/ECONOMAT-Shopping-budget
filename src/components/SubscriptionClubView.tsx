import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Zap,
  CreditCard,
  ArrowRight,
  Star,
  HelpCircle,
  Clock,
  AlertTriangle,
  Receipt,
  FileCheck,
  Smartphone,
  RefreshCw,
} from 'lucide-react';
import {
  UserProfile,
  SubscriptionPlan,
  SubscriptionTier,
} from '../types';
import { SUBSCRIPTION_PLANS } from '../data/subscriptionData';
import {
  DigitalGoodsItemDetail,
  fetchGooglePlayItemDetails,
  getGooglePlaySkuForPlan,
  getPlayBillingService,
  GOOGLE_PLAY_PRODUCT_MAPPINGS,
  listActiveGooglePlayPurchases,
  purchaseSubscriptionViaGooglePlay,
} from '../services/googlePlayBilling';
import heroBotanicalVeggies from '../assets/images/hero_botanical_veggies_1796327249719.jpg';
import { useI18n } from '../i18n/I18nContext';
import {
  getLocalizedClubPlan,
  LOCALIZED_CLUB_FAQS,
  LOCALIZED_CLUB_TESTIMONIALS,
} from '../i18n/uiExtraClubData';

interface SubscriptionClubViewProps {
  currentUser: UserProfile | null;
  onOpenAuthModal: (mode: 'register' | 'login', tier?: SubscriptionTier) => void;
  onUpdateSubscription: (newTier: SubscriptionTier, billingCycle: 'monthly' | 'annual') => Promise<void>;
  onCancelSubscription: () => Promise<void>;
  onVerifyGooglePlayPurchase?: (sku: string, purchaseToken: string) => Promise<void>;
  onNotify?: (message: string) => void;
}

export const SubscriptionClubView: React.FC<SubscriptionClubViewProps> = ({
  currentUser,
  onOpenAuthModal,
  onUpdateSubscription,
  onCancelSubscription,
  onVerifyGooglePlayPurchase,
  onNotify,
}) => {
  const { t, language, formatFromEur, formatRawAmount, formatLocalAmount, rateFromEur } = useI18n();
  const localizedPlans = SUBSCRIPTION_PLANS.map((p) => getLocalizedClubPlan(p, language));
  const localizedTestimonials = LOCALIZED_CLUB_TESTIMONIALS[language] || LOCALIZED_CLUB_TESTIMONIALS.en;
  const localizedFaqs = LOCALIZED_CLUB_FAQS[language] || LOCALIZED_CLUB_FAQS.en;
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [calcWeeklyBudget, setCalcWeeklyBudget] = useState<number>(currentUser?.weeklyBudgetGoal || 80);
  const [selectedPlanForCheckout, setSelectedPlanForCheckout] = useState<SubscriptionPlan | null>(null);
  const [paymentType, setPaymentType] = useState<'google_play' | 'card' | 'apple_pay' | 'sepa'>('card');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
  const [receiptNotice, setReceiptNotice] = useState<string | null>(null);

  // Google Play Billing (TWA Digital Goods API) state
  const [isPlayBillingAvailable, setIsPlayBillingAvailable] = useState<boolean>(false);
  const [playItemDetails, setPlayItemDetails] = useState<Record<string, DigitalGoodsItemDetail>>({});
  const [playConfig, setPlayConfig] = useState<{
    packageName: string;
    serverVerificationConfigured: boolean;
  }>({
    packageName: 'app.economat.twa',
    serverVerificationConfigured: false,
  });
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isRestoringPlay, setIsRestoringPlay] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;

    async function initPlayBilling() {
      try {
        const [service, cfgRes] = await Promise.all([
          getPlayBillingService(),
          fetch('/api/billing/google-play/config').catch(() => null),
        ]);

        if (!mounted) return;

        if (cfgRes && cfgRes.ok) {
          const cfgJson = await cfgRes.json();
          setPlayConfig({
            packageName: cfgJson.packageName || 'app.economat.twa',
            serverVerificationConfigured: Boolean(cfgJson.serverVerificationConfigured),
          });
        }

        if (service) {
          setIsPlayBillingAvailable(true);
          setPaymentType('google_play');
          const details = await fetchGooglePlayItemDetails();
          if (mounted) {
            setPlayItemDetails(details);
          }
        }
      } catch {
        // Ignore detection errors on standard web browsers
      }
    }

    initPlayBilling();
    return () => {
      mounted = false;
    };
  }, []);

  // Compute estimated savings
  // Average basket optimization with Économat multi-store & unit pricing is ~15% to 20%
  const monthlyBudget = calcWeeklyBudget * 4.33;
  const estimatedMonthlySavings = Math.round(monthlyBudget * 0.165);
  const clubMonthlyCost = (billingCycle === 'annual' ? 3.25 : 4.99) * rateFromEur;
  const netMonthlyGain = estimatedMonthlySavings - clubMonthlyCost;

  const isSubscribed = currentUser && currentUser.subscription.tier !== 'free';
  const currentPlan = currentUser
    ? localizedPlans.find((p) => p.id === currentUser.subscription.tier)
    : null;

  const selectedPlaySku = selectedPlanForCheckout
    ? getGooglePlaySkuForPlan(selectedPlanForCheckout.id, billingCycle)
    : null;

  const handleOpenSubscribe = (plan: SubscriptionPlan) => {
    setCheckoutError(null);
    if (!currentUser) {
      onOpenAuthModal('register', plan.id);
      return;
    }
    if (currentUser.subscription.tier === plan.id && currentUser.subscription.status === 'active') {
      return;
    }
    if (isPlayBillingAvailable && plan.id !== 'free') {
      setPaymentType('google_play');
    }
    setSelectedPlanForCheckout(plan);
  };

  const handleConfirmSubscription = async () => {
    if (!selectedPlanForCheckout) return;
    setCheckoutError(null);
    setIsProcessing(true);
    try {
      if (paymentType === 'google_play' && selectedPlanForCheckout.id !== 'free') {
        const sku = getGooglePlaySkuForPlan(selectedPlanForCheckout.id, billingCycle);
        if (!sku) {
          throw new Error(t('club.errSkuMissing'));
        }

        const fallbackPrice =
          billingCycle === 'annual'
            ? selectedPlanForCheckout.annualPrice.toFixed(2)
            : selectedPlanForCheckout.monthlyPrice.toFixed(2);

        const { purchaseToken } = await purchaseSubscriptionViaGooglePlay(
          sku,
          `${selectedPlanForCheckout.name} (${billingCycle === 'annual' ? t('club.annual') : t('club.monthly')})`,
          fallbackPrice,
          'EUR'
        );

        if (onVerifyGooglePlayPurchase) {
          await onVerifyGooglePlayPurchase(sku, purchaseToken);
        } else {
          await onUpdateSubscription(selectedPlanForCheckout.id, billingCycle);
        }
        setSelectedPlanForCheckout(null);
        return;
      }

      await onUpdateSubscription(selectedPlanForCheckout.id, billingCycle);
      setSelectedPlanForCheckout(null);
    } catch (err: any) {
      setCheckoutError(err?.message || t('club.errPayment'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestorePlayPurchases = async () => {
    if (!currentUser) {
      onOpenAuthModal('login');
      return;
    }
    setIsRestoringPlay(true);
    try {
      const purchases = await listActiveGooglePlayPurchases();
      if (!purchases.length) {
        onNotify?.(t('club.errNoActivePlay'));
        return;
      }

      const matching = purchases.find((p) =>
        GOOGLE_PLAY_PRODUCT_MAPPINGS.some((m) => m.sku === p.itemId)
      );
      if (!matching) {
        onNotify?.(t('club.errNoActivePlay'));
        return;
      }

      if (onVerifyGooglePlayPurchase) {
        await onVerifyGooglePlayPurchase(matching.itemId, matching.purchaseToken);
      }
    } catch (err: any) {
      onNotify?.(err?.message || t('club.errRestorePlay'));
    } finally {
      setIsRestoringPlay(false);
    }
  };

  const handleDownloadReceipt = () => {
    setReceiptNotice(t('club.receiptNotice'));
    setTimeout(() => setReceiptNotice(null), 4000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* Receipt Toast */}
      {receiptNotice && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-emerald-900 text-white shadow-2xl flex items-center gap-3 border border-emerald-700 animate-in fade-in slide-in-from-bottom-4">
          <FileCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold">{receiptNotice}</span>
        </div>
      )}

      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-emerald-950 text-white p-6 sm:p-10 shadow-xl border border-emerald-700/40">
        <img
          src={heroBotanicalVeggies}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-emerald-950/90 via-emerald-950/80 to-emerald-950/65 sm:bg-gradient-to-r sm:from-emerald-950/95 sm:via-emerald-900/75 sm:to-emerald-950/20 pointer-events-none"
        />
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-xs font-bold tracking-wide uppercase">
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            <span>{t('club.heroBadge')}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
            {t('club.heroTitle1')}{' '}
            <span className="text-yellow-300">{t('club.heroHighlight', { amount: formatFromEur(85) })}</span>{' '}
            {t('club.heroPerMonth')}
          </h1>

          <p className="text-emerald-100 text-sm sm:text-base leading-relaxed max-w-2xl">
            {t('club.heroDesc')}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-semibold text-emerald-200">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-yellow-300" />
              {t('club.trialBullet')}
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-yellow-300" />
              {t('club.noCommitBullet')}
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-yellow-300" />
              Google Play Billing
            </span>
          </div>
        </div>
      </div>

      {/* ACTIVE SUBSCRIPTION STATUS (IF SUBSCRIBED) */}
      {isSubscribed && currentUser && currentPlan && (
        <div className="p-6 sm:p-8 rounded-2xl bg-white border-2 border-emerald-600 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-2xl shadow-sm">
                ⭐
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-black text-stone-900">{currentPlan.name}</h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                    {currentUser.subscription.status === 'active' ? t('club.activeMembership') : t('club.cancelScheduled')}
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-1">
                  {t('club.holder')} {currentUser.firstName} {currentUser.lastName} ({currentUser.email})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isPlayBillingAvailable && (
                <button
                  onClick={handleRestorePlayPurchases}
                  disabled={isRestoringPlay}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 flex items-center gap-1.5 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRestoringPlay ? 'animate-spin' : ''}`} />
                  <span>Google Play</span>
                </button>
              )}

              <button
                onClick={handleDownloadReceipt}
                className="px-3.5 py-2 rounded-xl text-xs font-bold border border-stone-200 hover:bg-stone-50 text-stone-700 flex items-center gap-1.5 transition"
              >
                <Receipt className="w-4 h-4 text-stone-500" />
                <span>{t('club.receiptBtn')}</span>
              </button>

              {currentUser.subscription.autoRenew ? (
                <button
                  onClick={() => setShowCancelModal(true)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-stone-500 hover:text-red-700 hover:bg-red-50 border border-stone-200 transition"
                >
                  {t('club.manageSub')}
                </button>
              ) : (
                <button
                  onClick={() => onUpdateSubscription(currentUser.subscription.tier, currentUser.subscription.billingCycle)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition"
                >
                  {t('club.reactivate')}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 text-xs">
            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="text-stone-500 font-medium block">{t('club.feeLabel')}</span>
              <span className="text-base font-black text-stone-900 mt-0.5 block">
                {formatFromEur(currentUser.subscription.pricePaid)}{' '}
                <span className="text-xs font-normal text-stone-500">
                  /{currentUser.subscription.billingCycle === 'annual' ? t('club.perYear') : t('club.perMonth')}
                </span>
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="text-stone-500 font-medium block">{t('club.nextRenewal')}</span>
              <span className="text-base font-black text-stone-900 mt-0.5 block">
                {currentUser.subscription.renewalDate}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="text-stone-500 font-medium block">{t('club.paymentMethod')}</span>
              <span className="text-base font-black text-stone-900 mt-0.5 block flex items-center gap-1.5">
                {currentUser.subscription.paymentMethod?.type === 'google_play' ? (
                  <>
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    <span>Google Play</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4 text-stone-500" />
                    <span>
                      {currentUser.subscription.paymentMethod?.brand || 'Visa'} ••••{' '}
                      {currentUser.subscription.paymentMethod?.last4 || '4242'}
                    </span>
                  </>
                )}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-emerald-800 font-medium block">{t('club.savingsObserved')}</span>
              <span className="text-base font-black text-emerald-900 mt-0.5 block">
                ~{formatFromEur(184.5)} <span className="text-xs font-normal text-emerald-700">{t('club.thisYear')}</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ROI CALCULATOR SECTION */}
      <div className="rounded-3xl bg-emerald-50/70 border border-emerald-200 p-6 sm:p-8">
        <div className="max-w-2xl mb-6">
          <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block mb-1">
            {t('club.roiBadge')}
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-stone-900">
            {t('club.roiHeading')}
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 mt-1">
            {t('club.roiSub')}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-stone-700">
                {t('club.weeklyBudgetLabel')}
              </label>
              <span className="text-lg font-black text-emerald-800 bg-white px-3 py-1 rounded-xl border border-emerald-300 shadow-2xs">
                {formatRawAmount(calcWeeklyBudget)} / {t('club.perWeekShort')}
              </span>
            </div>

            <input
              type="range"
              min={30}
              max={250}
              step={5}
              value={calcWeeklyBudget}
              onChange={(e) => setCalcWeeklyBudget(Number(e.target.value))}
              className="w-full h-2.5 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
            <div className="flex justify-between text-[11px] text-stone-500 font-medium">
              <span>{formatRawAmount(30)}</span>
              <span>{formatRawAmount(80)}</span>
              <span>{formatRawAmount(150)}</span>
              <span>{formatRawAmount(250)}</span>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-emerald-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="text-xs text-stone-500 font-medium">{t('club.avgMonthlySavings')}</div>
              <div className="text-3xl font-black text-emerald-700 mt-1">
                +{formatRawAmount(estimatedMonthlySavings)} <span className="text-sm font-semibold text-stone-500">/ {t('profile.month')}</span>
              </div>
              <div className="text-xs text-stone-600 mt-2">
                ~<strong className="text-stone-900">{formatRawAmount(estimatedMonthlySavings * 12)}</strong> / {t('profile.year')}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs font-bold text-emerald-900">
              <span>{t('club.netGainLabel')}</span>
              <span className="text-sm font-black text-emerald-800">+{formatLocalAmount(netMonthlyGain)}/{t('profile.month')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* BILLING TOGGLE */}
      <div className="text-center space-y-3">
        <h2 className="text-2xl sm:text-3xl font-black text-stone-900">
          {t('club.choosePlanTitle')}
        </h2>
        <p className="text-xs sm:text-sm text-stone-600 max-w-xl mx-auto">
          {t('club.trialBullet')} · {t('auth.noCommitment')}
        </p>

        <div className="inline-flex items-center p-1.5 rounded-2xl bg-stone-100 border border-stone-200 mt-4">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              billingCycle === 'monthly'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            {t('club.monthly')}
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('annual')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              billingCycle === 'annual'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <span>{t('club.annual')}</span>
            <span className="text-[10px] bg-yellow-400 text-stone-900 font-extrabold px-2 py-0.5 rounded-full">
              -35%
            </span>
          </button>
        </div>

        {isPlayBillingAvailable && (
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={handleRestorePlayPurchases}
              disabled={isRestoringPlay}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRestoringPlay ? 'animate-spin' : ''}`} />
              <span>{t('club.restorePlayLink')}</span>
            </button>
          </div>
        )}
      </div>

      {/* PRICING CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch">
        {localizedPlans.map((plan) => {
          const isCurrent = currentUser?.subscription.tier === plan.id;
          const sku = getGooglePlaySkuForPlan(plan.id, billingCycle);
          const playDetail = sku ? playItemDetails[sku] : undefined;
          const price =
            plan.id === 'free'
              ? 0
              : billingCycle === 'annual'
              ? Math.round((plan.annualPrice / 12) * 100) / 100
              : plan.monthlyPrice;

          return (
            <div
              key={plan.id}
              className={`rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition relative ${
                plan.highlighted
                  ? 'bg-white border-2 border-emerald-600 shadow-xl ring-4 ring-emerald-500/10'
                  : 'bg-white border border-stone-200 hover:border-stone-300 shadow-sm'
              }`}
            >
              {plan.highlighted && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
                  {plan.badge}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xl font-black text-stone-900">{plan.name}</h3>
                  {!plan.highlighted && (
                    <span className="text-[11px] font-bold text-stone-500 bg-stone-100 px-2 py-0.5 rounded-md">
                      {plan.badge}
                    </span>
                  )}
                </div>

                <p className="text-xs text-stone-500 min-h-[32px]">{plan.tagline}</p>

                {/* Price block */}
                <div className="my-6 pb-6 border-b border-stone-100">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-black text-stone-900">
                      {playDetail?.price?.value
                        ? `${playDetail.price.value} ${playDetail.price.currency}`
                        : price === 0
                        ? '0 €'
                        : `${price.toFixed(2)} €`}
                    </span>
                    <span className="text-xs font-semibold text-stone-500">
                      {price === 0
                        ? t('club.forLife')
                        : playDetail
                        ? billingCycle === 'annual'
                          ? `/ ${t('club.perYear')} (Google Play)`
                          : `/ ${t('club.perMonth')} (Google Play)`
                        : `/ ${t('club.perMonth')}`}
                    </span>
                  </div>

                  {plan.id !== 'free' && billingCycle === 'annual' && !playDetail && (
                    <div className="text-[11px] text-emerald-700 font-bold mt-1">
                      {t('club.billedAnnuallyNote', { price: formatFromEur(plan.annualPrice) })}
                    </div>
                  )}
                </div>

                {/* Features list */}
                <div className="space-y-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    {t('club.included')}
                  </span>
                  <ul className="space-y-2.5">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-stone-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-8">
                {isCurrent ? (
                  <button
                    disabled
                    className="w-full py-3 rounded-xl bg-stone-100 text-stone-500 font-bold text-xs cursor-default text-center"
                  >
                    {t('club.currentPlan')}
                  </button>
                ) : (
                  <button
                    onClick={() => handleOpenSubscribe(plan)}
                    className={`w-full py-3 rounded-xl font-black text-xs sm:text-sm transition flex items-center justify-center gap-2 shadow-md ${
                      plan.highlighted
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-stone-900 hover:bg-black text-white'
                    }`}
                  >
                    <span>
                      {plan.id === 'free'
                        ? t('club.pickFree')
                        : isPlayBillingAvailable
                        ? 'Google Play'
                        : t('club.tryFree14')}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* TESTIMONIALS SECTION */}
      <div className="space-y-6 pt-4">
        <div className="text-center">
          <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
            {t('club.testimonialsBadge')}
          </span>
          <h3 className="text-2xl font-black text-stone-900 mt-1">
            {t('club.testimonialsTitle')}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {localizedTestimonials.map((testimonial, i) => (
            <div key={i} className="p-5 rounded-2xl bg-white border border-stone-200 shadow-2xs space-y-3">
              <div className="flex items-center gap-1 text-amber-500">
                {[...Array(5)].map((_, starIdx) => (
                  <Star key={starIdx} className="w-4 h-4 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-xs text-stone-700 italic leading-relaxed">
                « {testimonial.quote} »
              </p>
              <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-stone-900 block">{testimonial.name}</span>
                  <span className="text-[11px] text-stone-500">{testimonial.role}</span>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-bold text-[10px] border border-emerald-200">
                  {testimonial.savings}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FAQ SECTION */}
      <div className="p-6 sm:p-8 rounded-3xl bg-stone-50 border border-stone-200 space-y-6">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-emerald-700" />
          <h3 className="text-lg font-black text-stone-900">{t('club.faqTitle')}</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {localizedFaqs.map((faq, idx) => (
            <div key={idx} className="space-y-1.5">
              <h4 className="text-xs sm:text-sm font-bold text-stone-900 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                {faq.question}
              </h4>
              <p className="text-xs text-stone-600 leading-relaxed pl-3.5">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* CHECKOUT MODAL */}
      {selectedPlanForCheckout && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="relative bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-stone-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-emerald-800 px-6 py-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base">
                  {t('club.joinTitle', { name: selectedPlanForCheckout.name })}
                </h3>
                <p className="text-xs text-emerald-200">
                  {t('club.trialSub')}
                </p>
              </div>
              <button
                onClick={() => setSelectedPlanForCheckout(null)}
                className="p-1 text-white/80 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Summary */}
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-stone-900 block text-sm">
                    {selectedPlanForCheckout.name}
                  </span>
                  <span className="text-stone-500">
                    {billingCycle === 'annual' ? t('club.billingAnnualSave') : t('club.billingMonthly')}
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-lg font-black text-emerald-700">
                    {billingCycle === 'annual'
                      ? `${formatFromEur(selectedPlanForCheckout.annualPrice)} / ${t('club.perYear')}`
                      : `${formatFromEur(selectedPlanForCheckout.monthlyPrice)} / ${t('club.perMonth')}`}
                  </div>
                  <div className="text-[10px] text-emerald-600 font-semibold">
                    {t('club.dueToday', { amount: formatFromEur(0) })}
                  </div>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-2">
                  {t('club.paySecureTitle')}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutError(null);
                      setPaymentType('google_play');
                    }}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                      paymentType === 'google_play'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-stone-200 hover:bg-stone-50 text-stone-600'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Google Play</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutError(null);
                      setPaymentType('card');
                    }}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                      paymentType === 'card'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-stone-200 hover:bg-stone-50 text-stone-600'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>{t('club.cardMethod')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutError(null);
                      setPaymentType('apple_pay');
                    }}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                      paymentType === 'apple_pay'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-stone-200 hover:bg-stone-50 text-stone-600'
                    }`}
                  >
                    <Zap className="w-4 h-4" />
                    <span>Apple / GPay</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutError(null);
                      setPaymentType('sepa');
                    }}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                      paymentType === 'sepa'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-stone-200 hover:bg-stone-50 text-stone-600'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>SEPA</span>
                  </button>
                </div>
              </div>

              {/* Google Play Billing Panel */}
              {paymentType === 'google_play' && (
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-2">
                  <div className="flex items-center justify-between font-bold text-emerald-900">
                    <span className="flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-emerald-700" />
                      {t('club.playSubHeader', { pkg: playConfig.packageName })}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        isPlayBillingAvailable
                          ? 'bg-emerald-600 text-white'
                          : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      {isPlayBillingAvailable ? t('club.playDetected') : t('club.webBrowser')}
                    </span>
                  </div>

                  {selectedPlaySku && (
                    <div className="text-[11px] text-stone-700">
                      {t('club.playSkuLabel')}{' '}
                      <code className="px-1.5 py-0.5 rounded bg-white border border-emerald-200 font-mono text-emerald-900">
                        {selectedPlaySku}
                      </code>
                    </div>
                  )}

                  {isPlayBillingAvailable ? (
                    <p className="text-[11px] text-emerald-900 leading-relaxed">
                      {t('club.playNativeDesc')}
                    </p>
                  ) : (
                    <div className="text-[11px] text-stone-600 leading-relaxed space-y-1">
                      <p>
                        {t('club.playWebDesc')}
                      </p>
                      <p className="text-[10px] text-stone-500">
                        {t('club.playServerCheck')}{' '}
                        {playConfig.serverVerificationConfigured
                          ? t('club.playServerActive')
                          : t('club.playServerPending')}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Simulated Card Inputs */}
              {paymentType === 'card' && (
                <div className="space-y-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200 text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 mb-1">
                      {t('club.cardNumber')}
                    </label>
                    <input
                      type="text"
                      readOnly
                      value="•••• •••• •••• 4242 (Visa)"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-stone-600 mb-1">
                        {t('club.cardExpiry')}
                      </label>
                      <input
                        type="text"
                        readOnly
                        value="12/28"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-stone-600 mb-1">
                        CVC
                      </label>
                      <input
                        type="text"
                        readOnly
                        value="•••"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-stone-300 bg-white font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {checkoutError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
                  {checkoutError}
                </div>
              )}

              {/* Security guarantees */}
              <div className="space-y-2 text-[11px] text-stone-600">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{t('club.sslNote')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {t('club.trialChargeNote')}
                  </span>
                </div>
              </div>

              <div className="pt-2 space-y-2">
                {paymentType === 'google_play' && !isPlayBillingAvailable ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutError(null);
                      setPaymentType('card');
                    }}
                    className="w-full py-3 rounded-xl bg-stone-900 hover:bg-black text-white font-black text-sm shadow-md transition flex items-center justify-center gap-2"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>{t('club.payWebBtn')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={handleConfirmSubscription}
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-md transition flex items-center justify-center gap-2"
                  >
                    {isProcessing ? (
                      '...'
                    ) : (
                      <>
                        <span>
                          {paymentType === 'google_play'
                            ? 'Google Play'
                            : t('club.confirmTrialBtn')}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CANCEL MODAL */}
      {showCancelModal && currentUser && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl border border-stone-200">
            <div className="flex items-center gap-3 text-amber-600">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="text-base font-extrabold text-stone-900">
                {t('club.cancelModalTitle')}
              </h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              {t('club.cancelModalDesc')} <strong>{currentUser.subscription.renewalDate}</strong>.
              {currentUser.subscription.paymentMethod?.type === 'google_play' && (
                <>
                  {' '}
                  <strong>Google Play &gt; Payments &amp; subscriptions</strong>
                </>
              )}
            </p>
            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-700 hover:bg-stone-100"
              >
                {t('club.keepPlan')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onCancelSubscription();
                  setShowCancelModal(false);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white shadow-sm"
              >
                {t('club.confirmStop')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

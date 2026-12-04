export const PLAN_BILLING_TYPES = ['FREE', 'FIXED_MONTHLY', 'PAY_AS_YOU_GO'] as const;
export type PlanBillingType = (typeof PLAN_BILLING_TYPES)[number];

export const FREE_DURATION_UNITS = ['DAYS', 'MONTHS'] as const;
export type FreeDurationUnit = (typeof FREE_DURATION_UNITS)[number];

export const PAYMENT_METHODS = ['CREEM_CARD', 'BANK_TRANSFER'] as const;
export type SaaSPaymentMethod = (typeof PAYMENT_METHODS)[number];

export const CARD_FEE_TYPES = ['PERCENTAGE', 'FIXED', 'BOTH'] as const;
export type CardFeeType = (typeof CARD_FEE_TYPES)[number];

export const INVOICE_STATUSES = [
  'PENDING',
  'SUBMITTED',
  'OBJECTION',
  'APPROVED',
  'OVERDUE',
  'VOID',
] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const PROOF_STATUSES = ['SUBMITTED', 'OBJECTION', 'APPROVED'] as const;
export type ProofStatus = (typeof PROOF_STATUSES)[number];

export const DEFAULT_GRACE_PERIOD_DAYS = 15;
export const DEFAULT_TRIAL_DAYS = 14;
export const DEFAULT_FREE_DURATION_VALUE = 14;
export const DEFAULT_FREE_DURATION_UNIT: FreeDurationUnit = 'DAYS';

export interface PlatformPaymentConfigData {
  id?: string;
  creemEnabled: boolean;
  cardFeeType: CardFeeType | string;
  cardFeePercent: number;
  cardFeeFixed: number;
  bankTransferEnabled: boolean;
  bankName: string | null;
  bankAccountTitle: string | null;
  bankAccountNumber: string | null;
  bankIban: string | null;
  bankBranchOrRouting: string | null;
  bankInstructions: string | null;
}

export const DEFAULT_PAYMENT_CONFIG: PlatformPaymentConfigData = {
  creemEnabled: true,
  cardFeeType: 'PERCENTAGE',
  cardFeePercent: 2.5,
  cardFeeFixed: 0,
  bankTransferEnabled: true,
  bankName: null,
  bankAccountTitle: null,
  bankAccountNumber: null,
  bankIban: null,
  bankBranchOrRouting: null,
  bankInstructions: null,
};

export interface PlanCardData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  billingType: string;
  monthlyPrice: number | null;
  percentageRate: number | null;
  minimumMonthlyFee: number | null;
  freeDurationValue: number | null;
  freeDurationUnit: string | null;
  gracePeriodDays: number;
  trialDays: number;
  creemProductId: string | null;
  features: string[];
  badgeText: string | null;
  sortOrder: number;
  isActive: boolean;
  isFeatured: boolean;
  isDefault: boolean;
}

/**
 * Calculates server/client card fee breakdown from PlatformPaymentConfig.
 */
export function calculateCardProcessingFee(
  baseAmount: number,
  config: Pick<PlatformPaymentConfigData, 'cardFeeType' | 'cardFeePercent' | 'cardFeeFixed'>
): {
  baseAmount: number;
  processingFeeAmount: number;
  totalAmount: number;
} {
  const safeBase = roundCurrency(Math.max(0, Number(baseAmount) || 0));
  if (safeBase <= 0) {
    return { baseAmount: 0, processingFeeAmount: 0, totalAmount: 0 };
  }

  const feeType = String(config.cardFeeType || 'PERCENTAGE').toUpperCase();
  const percent = Math.max(0, Number(config.cardFeePercent) || 0);
  const fixed = Math.max(0, Number(config.cardFeeFixed) || 0);

  let fee = 0;
  if (feeType === 'FIXED') {
    fee = fixed;
  } else if (feeType === 'BOTH') {
    fee = (safeBase * percent) / 100 + fixed;
  } else {
    fee = (safeBase * percent) / 100;
  }

  const processingFeeAmount = roundCurrency(Math.max(0, fee));
  const totalAmount = roundCurrency(safeBase + processingFeeAmount);

  return {
    baseAmount: safeBase,
    processingFeeAmount,
    totalAmount,
  };
}

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

/**
 * Pure calculation for Pay-As-You-Go monthly billing:
 * applies percentageRate (%) to gross eligible orders and enforces optional minimumMonthlyFee.
 */
export function calculatePayAsYouGoAmount(
  ordersTotal: number,
  percentageRate: number,
  minimumMonthlyFee?: number | null
): number {
  const safeVolume = Math.max(0, Number(ordersTotal) || 0);
  const safeRate = Math.max(0, Number(percentageRate) || 0);
  const percentageAmount = roundCurrency((safeVolume * safeRate) / 100);
  const minFloor =
    minimumMonthlyFee !== null && minimumMonthlyFee !== undefined
      ? Math.max(0, Number(minimumMonthlyFee) || 0)
      : 0;

  return roundCurrency(Math.max(percentageAmount, minFloor));
}

/**
 * Adds `months` calendar months to `fromDate` in UTC, clamping days that overflow shorter months.
 */
export function addCalendarMonths(fromDate: Date, months: number): Date {
  const safeMonths = Math.trunc(Number(months) || 0);
  const end = new Date(fromDate.getTime());
  const targetMonth = end.getUTCMonth() + safeMonths;
  const origDate = end.getUTCDate();
  end.setUTCDate(1);
  end.setUTCMonth(targetMonth);
  const maxDay = new Date(
    Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)
  ).getUTCDate();
  end.setUTCDate(Math.min(origDate, maxDay));
  return end;
}

/**
 * Calculates the exact expiration date of a FREE plan given duration value and unit ("DAYS" | "MONTHS").
 */
export function calculateFreePlanEndsAt(
  value?: number | null,
  unit?: string | null,
  fromDate: Date = new Date()
): Date {
  const safeValue = Math.max(1, Math.trunc(Number(value) || DEFAULT_FREE_DURATION_VALUE));
  const normalizedUnit = String(unit || DEFAULT_FREE_DURATION_UNIT).toUpperCase();

  if (normalizedUnit === 'MONTHS') {
    return addCalendarMonths(fromDate, safeValue);
  }

  return new Date(fromDate.getTime() + safeValue * 24 * 60 * 60 * 1000);
}

export function formatFreeDurationLabel(
  value?: number | null,
  unit?: string | null
): string {
  const safeValue = Math.max(1, Math.trunc(Number(value) || DEFAULT_FREE_DURATION_VALUE));
  const normalizedUnit = String(unit || DEFAULT_FREE_DURATION_UNIT).toUpperCase();
  if (normalizedUnit === 'MONTHS') {
    return `${safeValue} ${safeValue === 1 ? 'month' : 'months'}`;
  }
  return `${safeValue} ${safeValue === 1 ? 'day' : 'days'}`;
}

export function parsePlanFeatures(featuresJson?: string | null): string[] {
  if (!featuresJson) return [];
  try {
    const parsed = JSON.parse(featuresJson);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item).trim()).filter(Boolean);
    }
  } catch {
    return featuresJson
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [];
}

export function formatPkr(amount: number, showDecimals: boolean = false): string {
  const safe = Number(amount) || 0;
  const useDecimals = showDecimals || safe % 1 !== 0;
  const formatted = safe.toLocaleString('en-PK', {
    minimumFractionDigits: useDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `PKR ${formatted}`;
}

export function formatPlanPriceSummary(plan: {
  billingType: string;
  monthlyPrice?: number | null;
  percentageRate?: number | null;
  minimumMonthlyFee?: number | null;
  freeDurationValue?: number | null;
  freeDurationUnit?: string | null;
}): { headline: string; subline: string } {
  if (plan.billingType === 'FREE') {
    const duration = formatFreeDurationLabel(
      plan.freeDurationValue,
      plan.freeDurationUnit
    );
    return {
      headline: 'PKR 0',
      subline: `free for ${duration} · upgrade required after expiry`,
    };
  }

  if (plan.billingType === 'PAY_AS_YOU_GO') {
    const rate = Number(plan.percentageRate ?? 0);
    const minFee = Number(plan.minimumMonthlyFee ?? 0);
    return {
      headline: `${rate}%`,
      subline:
        minFee > 0
          ? `of monthly order volume · ${formatPkr(minFee)}/mo minimum`
          : 'of monthly order volume · PKR 0 monthly base',
    };
  }

  const price = Number(plan.monthlyPrice ?? 0);
  return {
    headline: formatPkr(price),
    subline: 'per month · fixed flat rate (PKR)',
  };
}

export function getGraceDaysRemaining(dueDate: Date | string, now: Date = new Date()): number {
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return 0;
  const diff = due.getTime() - now.getTime();
  if (diff <= 0) return 0;
  return Math.ceil(diff / (24 * 60 * 60 * 1000));
}

export function inferPlanTierFromSlugOrName(slug: string, billingType: string): string {
  if (billingType === 'FREE') return 'FREE';
  const s = `${slug} ${billingType}`.toLowerCase();
  if (s.includes('pro') || s.includes('scale') || s.includes('enterprise')) return 'PRO';
  if (s.includes('growth') || s.includes('plus')) return 'GROWTH';
  return 'STARTER';
}

/**
 * Filters platform plans for a merchant store's plan selection list:
 * - Removes `FREE` plans once expired, once the store has left a free plan,
 *   or once the store has already used a free plan.
 * - Keeps the store's currently active unexpired `FREE` plan visible as current (non-resubscribable).
 */
export function filterPlansForStore<T extends { id: string; billingType: string }>(
  plans: T[],
  store: {
    planId?: string | null;
    planTier?: string | null;
    subscriptionStatus?: string | null;
    trialEndsAt?: Date | string | null;
    hasUsedFreePlan?: boolean | null;
    suspensionReason?: string | null;
    isSuspended?: boolean | null;
  },
  isExpiredOrBlocked?: boolean
): T[] {
  const isStoreExpired =
    Boolean(isExpiredOrBlocked) ||
    store.suspensionReason === 'FREE_PLAN_EXPIRED' ||
    store.subscriptionStatus === 'EXPIRED' ||
    Boolean(
      store.trialEndsAt &&
        new Date(store.trialEndsAt).getTime() <= Date.now() &&
        store.subscriptionStatus === 'TRIALING'
    );

  return plans.filter((plan) => {
    if (plan.billingType !== 'FREE') {
      return true;
    }

    const isCurrentFreePlan =
      store.planId === plan.id &&
      !isStoreExpired &&
      store.subscriptionStatus === 'TRIALING' &&
      !store.isSuspended;

    if (isCurrentFreePlan) {
      return true;
    }

    // Disappear from the store's plans list when expired or already used/replaced
    if (isStoreExpired || store.hasUsedFreePlan || store.planId) {
      return false;
    }

    return true;
  });
}

export function serializePlan(plan: any): PlanCardData {
  return {
    id: plan.id,
    name: plan.name,
    slug: plan.slug,
    description: plan.description ?? null,
    billingType: plan.billingType,
    monthlyPrice: plan.monthlyPrice ?? null,
    percentageRate: plan.percentageRate ?? null,
    minimumMonthlyFee: plan.minimumMonthlyFee ?? null,
    freeDurationValue: plan.freeDurationValue ?? null,
    freeDurationUnit: plan.freeDurationUnit ?? null,
    gracePeriodDays: plan.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS,
    trialDays: plan.trialDays ?? DEFAULT_TRIAL_DAYS,
    creemProductId: plan.creemProductId ?? null,
    features: parsePlanFeatures(plan.featuresJson),
    badgeText: plan.badgeText ?? null,
    sortOrder: plan.sortOrder ?? 0,
    isActive: Boolean(plan.isActive),
    isFeatured: Boolean(plan.isFeatured),
    isDefault: Boolean(plan.isDefault),
  };
}

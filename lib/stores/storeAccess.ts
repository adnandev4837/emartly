import prisma from '@/lib/database/prisma';

export type StoreAccessBlockReason =
  | 'SUSPENDED'
  | 'TRIAL_EXPIRED'
  | 'CANCELED'
  | 'EXPIRED'
  | 'PAST_DUE'
  | 'NOT_FOUND';

export interface StoreAccessInput {
  id?: string;
  name?: string | null;
  slug?: string | null;
  planTier?: string | null;
  subscriptionStatus?: string | null;
  trialEndsAt?: Date | string | null;
  hasUsedFreePlan?: boolean | null;
  isSuspended?: boolean | null;
  suspensionReason?: string | null;
  overdueInvoiceCount?: number;
  pendingGraceDaysRemaining?: number | null;
  nextInvoiceDueDate?: Date | string | null;
}

export interface StoreAccessResult {
  allowed: boolean;
  reason: StoreAccessBlockReason | null;
  effectiveStatus: string;
  isSuspended: boolean;
  suspensionReason: string | null;
  isTrialExpired: boolean;
  trialDaysRemaining: number | null;
  hasOverdueInvoice: boolean;
  inGracePeriod: boolean;
  graceDaysRemaining: number | null;
  title: string;
  message: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Evaluates whether a store is active and allowed to serve merchant admin and storefront traffic
 * based on `isSuspended`, `subscriptionStatus`, `trialEndsAt`, and invoice grace-period expiration.
 */
export function evaluateStoreAccess(
  store: StoreAccessInput | null | undefined,
  now: Date = new Date()
): StoreAccessResult {
  if (!store) {
    return {
      allowed: false,
      reason: 'NOT_FOUND',
      effectiveStatus: 'NOT_FOUND',
      isSuspended: false,
      suspensionReason: null,
      isTrialExpired: false,
      trialDaysRemaining: null,
      hasOverdueInvoice: false,
      inGracePeriod: false,
      graceDaysRemaining: null,
      title: 'Store not found',
      message: 'This store could not be found or is no longer available.',
    };
  }

  const normalizedStatus = (store.subscriptionStatus || 'TRIALING').toUpperCase();
  const isSuspended = Boolean(store.isSuspended);
  const trialEndDate = store.trialEndsAt ? new Date(store.trialEndsAt) : null;
  const hasValidTrialDate = Boolean(trialEndDate && !Number.isNaN(trialEndDate.getTime()));

  const diffMs = hasValidTrialDate && trialEndDate ? trialEndDate.getTime() - now.getTime() : null;
  const trialDaysRemaining =
    diffMs === null ? null : diffMs > 0 ? Math.ceil(diffMs / MS_PER_DAY) : 0;
  const isTrialExpired =
    normalizedStatus === 'TRIALING' &&
    hasValidTrialDate &&
    diffMs !== null &&
    diffMs <= 0;

  const nextDueDate = store.nextInvoiceDueDate ? new Date(store.nextInvoiceDueDate) : null;
  const hasExpiredNextDueDate = Boolean(
    nextDueDate &&
      !Number.isNaN(nextDueDate.getTime()) &&
      nextDueDate.getTime() <= now.getTime()
  );
  const hasOverdueInvoice =
    (store.overdueInvoiceCount ?? 0) > 0 ||
    (store.overdueInvoiceCount === undefined && hasExpiredNextDueDate);
  const graceDaysRemaining =
    store.pendingGraceDaysRemaining !== undefined ? store.pendingGraceDaysRemaining : null;
  const inGracePeriod =
    !hasOverdueInvoice && graceDaysRemaining !== null && graceDaysRemaining > 0;

  if (isSuspended) {
    const isFreeExpiredSuspension = store.suspensionReason === 'FREE_PLAN_EXPIRED';
    const isOverdueSuspension = store.suspensionReason === 'OVERDUE_INVOICE';
    return {
      allowed: false,
      reason: 'SUSPENDED',
      effectiveStatus: 'SUSPENDED',
      isSuspended: true,
      suspensionReason: store.suspensionReason ?? null,
      isTrialExpired: isTrialExpired || isFreeExpiredSuspension,
      trialDaysRemaining,
      hasOverdueInvoice: hasOverdueInvoice || isOverdueSuspension,
      inGracePeriod: false,
      graceDaysRemaining,
      title: isFreeExpiredSuspension
        ? 'Free plan expired — Store suspended'
        : isOverdueSuspension
          ? 'Invoice overdue — Store suspended'
          : 'Store suspended',
      message: isFreeExpiredSuspension
        ? 'Your free plan period has ended and your store has been suspended. Activate a paid plan to reactivate your store immediately.'
        : isOverdueSuspension
          ? 'An unpaid invoice has exceeded the billing grace period and your store has been suspended. Submit payment proof or settle the invoice in Billing Settings to restore access.'
          : 'This store has been suspended by the platform administrator. Contact platform support to restore access.',
    };
  }

  if (normalizedStatus === 'CANCELED') {
    return {
      allowed: false,
      reason: 'CANCELED',
      effectiveStatus: 'CANCELED',
      isSuspended: false,
      suspensionReason: null,
      isTrialExpired,
      trialDaysRemaining,
      hasOverdueInvoice,
      inGracePeriod: false,
      graceDaysRemaining,
      title: 'Subscription canceled',
      message:
        'This store subscription has been canceled. Reactivate the subscription to resume storefront and admin access.',
    };
  }

  if (normalizedStatus === 'EXPIRED') {
    return {
      allowed: false,
      reason: 'EXPIRED',
      effectiveStatus: 'EXPIRED',
      isSuspended: false,
      suspensionReason: store.suspensionReason ?? null,
      isTrialExpired: true,
      trialDaysRemaining: 0,
      hasOverdueInvoice,
      inGracePeriod: false,
      graceDaysRemaining,
      title: 'Subscription expired',
      message:
        'This store plan has expired. Renew or extend the subscription to restore store access.',
    };
  }

  if (normalizedStatus === 'PAST_DUE' || hasOverdueInvoice) {
    return {
      allowed: false,
      reason: 'PAST_DUE',
      effectiveStatus: 'PAST_DUE',
      isSuspended: false,
      suspensionReason: null,
      isTrialExpired,
      trialDaysRemaining,
      hasOverdueInvoice: true,
      inGracePeriod: false,
      graceDaysRemaining: 0,
      title: 'Invoice overdue — grace period ended',
      message:
        'An unpaid monthly invoice has exceeded its billing grace period. Settle the overdue invoice or update billing to restore store access.',
    };
  }

  if (isTrialExpired) {
    return {
      allowed: false,
      reason: 'TRIAL_EXPIRED',
      effectiveStatus: 'EXPIRED',
      isSuspended: false,
      suspensionReason: store.suspensionReason ?? null,
      isTrialExpired: true,
      trialDaysRemaining: 0,
      hasOverdueInvoice: false,
      inGracePeriod: false,
      graceDaysRemaining,
      title: 'Free trial expired',
      message:
        'This store trial period has ended. Select a plan or extend the trial to continue managing and operating the store.',
    };
  }

  return {
    allowed: true,
    reason: null,
    effectiveStatus: normalizedStatus,
    isSuspended: false,
    suspensionReason: null,
    isTrialExpired: false,
    trialDaysRemaining,
    hasOverdueInvoice: false,
    inGracePeriod,
    graceDaysRemaining,
    title: 'Active',
    message: inGracePeriod
      ? `Open invoice due within ${graceDaysRemaining} day(s) of grace period.`
      : 'Store is active.',
  };
}

/**
 * Fetches a store by ID along with its open/overdue invoices and evaluates access status,
 * automatically enforcing grace period expiration after `dueDate`.
 */
export async function getStoreAccessForStoreId(storeId: string): Promise<{
  store: {
    id: string;
    name: string;
    slug: string;
    planId: string | null;
    planTier: string;
    subscriptionStatus: string;
    trialEndsAt: Date | null;
    currentPeriodStart: Date | null;
    currentPeriodEnd: Date | null;
    hasUsedFreePlan: boolean;
    isSuspended: boolean;
    suspensionReason: string | null;
  } | null;
  access: StoreAccessResult;
}> {
  const now = new Date();

  const [storeRecord, openInvoices] = await Promise.all([
    prisma.store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        name: true,
        slug: true,
        planId: true,
        planTier: true,
        subscriptionStatus: true,
        trialEndsAt: true,
        currentPeriodStart: true,
        currentPeriodEnd: true,
        hasUsedFreePlan: true,
        isSuspended: true,
        suspensionReason: true,
        plan: {
          select: {
            id: true,
            billingType: true,
          },
        },
      },
    }),
    prisma.storeInvoice.findMany({
      where: {
        storeId,
        status: { in: ['PENDING', 'SUBMITTED', 'OBJECTION', 'OVERDUE'] },
      },
      select: {
        id: true,
        status: true,
        dueDate: true,
      },
      orderBy: { dueDate: 'asc' },
    }),
  ]);

  let store = storeRecord
    ? {
        id: storeRecord.id,
        name: storeRecord.name,
        slug: storeRecord.slug,
        planId: storeRecord.planId,
        planTier: storeRecord.planTier,
        subscriptionStatus: storeRecord.subscriptionStatus,
        trialEndsAt: storeRecord.trialEndsAt,
        currentPeriodStart: storeRecord.currentPeriodStart,
        currentPeriodEnd: storeRecord.currentPeriodEnd,
        hasUsedFreePlan: storeRecord.hasUsedFreePlan,
        isSuspended: storeRecord.isSuspended,
        suspensionReason: storeRecord.suspensionReason,
      }
    : null;

  // Automatically suspend stores whose FREE plan has expired
  const isFreePlanStore = Boolean(
    storeRecord &&
      (storeRecord.plan?.billingType === 'FREE' || storeRecord.planTier === 'FREE')
  );
  if (
    store &&
    storeRecord &&
    isFreePlanStore &&
    storeRecord.trialEndsAt &&
    storeRecord.trialEndsAt.getTime() <= now.getTime() &&
    storeRecord.subscriptionStatus !== 'ACTIVE' &&
    (!storeRecord.isSuspended || storeRecord.subscriptionStatus !== 'EXPIRED')
  ) {
    await prisma.store
      .update({
        where: { id: store.id },
        data: {
          isSuspended: true,
          subscriptionStatus: 'EXPIRED',
          suspensionReason: storeRecord.suspensionReason || 'FREE_PLAN_EXPIRED',
          hasUsedFreePlan: true,
        },
      })
      .catch(() => {});

    store = {
      ...store,
      isSuspended: true,
      subscriptionStatus: 'EXPIRED',
      suspensionReason: store.suspensionReason || 'FREE_PLAN_EXPIRED',
      hasUsedFreePlan: true,
    };
  }

  let overdueCount = 0;
  let earliestPendingDueDate: Date | null = null;
  const expiredPendingIds: string[] = [];

  for (const inv of openInvoices) {
    if (inv.status === 'OVERDUE') {
      overdueCount += 1;
    } else if (
      inv.status === 'PENDING' ||
      inv.status === 'SUBMITTED' ||
      inv.status === 'OBJECTION'
    ) {
      if (inv.dueDate.getTime() <= now.getTime()) {
        overdueCount += 1;
        expiredPendingIds.push(inv.id);
      } else if (
        (inv.status === 'PENDING' || inv.status === 'OBJECTION') &&
        !earliestPendingDueDate
      ) {
        earliestPendingDueDate = inv.dueDate;
      }
    }
  }

  // Persist expired grace-period transition lazily if encountered at runtime
  if (expiredPendingIds.length > 0 && store) {
    await Promise.all([
      prisma.storeInvoice.updateMany({
        where: { id: { in: expiredPendingIds } },
        data: { status: 'OVERDUE' },
      }),
      prisma.store.update({
        where: { id: store.id },
        data: {
          subscriptionStatus: 'PAST_DUE',
          isSuspended: true,
          suspensionReason: store.suspensionReason || 'OVERDUE_INVOICE',
        },
      }),
    ]).catch(() => {});

    store = {
      ...store,
      subscriptionStatus: 'PAST_DUE',
      isSuspended: true,
      suspensionReason: store.suspensionReason || 'OVERDUE_INVOICE',
    };
  }

  const pendingGraceDaysRemaining = earliestPendingDueDate
    ? Math.max(0, Math.ceil((earliestPendingDueDate.getTime() - now.getTime()) / MS_PER_DAY))
    : null;

  return {
    store,
    access: evaluateStoreAccess(
      store
        ? {
            ...store,
            overdueInvoiceCount: overdueCount,
            pendingGraceDaysRemaining,
            nextInvoiceDueDate: earliestPendingDueDate,
          }
        : null,
      now
    ),
  };
}

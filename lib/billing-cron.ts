import prisma from '@/lib/database/prisma';
import { auditLogService } from '@/services/auditLogService';
import {
  addCalendarMonths,
  calculatePayAsYouGoAmount,
  DEFAULT_GRACE_PERIOD_DAYS,
  roundCurrency,
} from '@/lib/billingHelpers';

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

/**
 * Returns the previous full calendar month UTC bounds `[start, end]`.
 */
export function getPreviousMonthPeriod(referenceDate: Date = new Date()): {
  periodStart: Date;
  periodEnd: Date;
} {
  const year = referenceDate.getUTCFullYear();
  const month = referenceDate.getUTCMonth();
  const prevMonth = month === 0 ? 11 : month - 1;
  const prevYear = month === 0 ? year - 1 : year;

  const periodStart = new Date(Date.UTC(prevYear, prevMonth, 1, 0, 0, 0, 0));
  const periodEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
  return { periodStart, periodEnd };
}

/**
 * Computes eligible order volume for a store over `[periodStart, periodEnd]`.
 * Excludes cancelled and voided orders.
 */
export async function getMonthlyOrderVolumeForStore(
  storeId: string,
  periodStart: Date,
  periodEnd: Date
): Promise<{ totalVolume: number; orderCount: number }> {
  const agg = await prisma.order.aggregate({
    where: {
      storeId,
      createdAt: {
        gte: periodStart,
        lte: periodEnd,
      },
      status: { not: 'CANCELLED' },
      financialStatus: { not: 'VOIDED' },
    },
    _sum: { totalPrice: true },
    _count: { id: true },
  });

  return {
    totalVolume: roundCurrency(Number(agg._sum.totalPrice || 0)),
    orderCount: agg._count.id || 0,
  };
}

/**
 * Suspends stores whose introductory FREE plan trial has expired.
 */
export async function syncExpiredFreePlanStores(now: Date = new Date()) {
  const candidates = await prisma.store.findMany({
    where: {
      trialEndsAt: { lte: now },
      subscriptionStatus: { in: ['TRIALING', 'EXPIRED'] },
      isSuspended: false,
      OR: [{ planTier: 'FREE' }, { plan: { billingType: 'FREE' } }],
    },
    select: { id: true },
  });

  if (candidates.length === 0) {
    return { suspendedCount: 0, suspendedStoreIds: [] as string[] };
  }

  const ids = candidates.map((s) => s.id);
  await prisma.store.updateMany({
    where: { id: { in: ids } },
    data: {
      isSuspended: true,
      subscriptionStatus: 'EXPIRED',
      suspensionReason: 'FREE_PLAN_EXPIRED',
      hasUsedFreePlan: true,
    },
  });

  return { suspendedCount: ids.length, suspendedStoreIds: ids };
}

/**
 * Step B — Grace period enforcement & overdue store suspension:
 * Finds unpaid invoices where `dueDate < now` and `status` is NOT `'APPROVED'` and NOT `'VOID'`,
 * marks them `'OVERDUE'`, sets `store.isSuspended = true` with `suspensionReason = 'OVERDUE_INVOICE'`,
 * sets `subscriptionStatus = 'PAST_DUE'`, and records audit logs on transitions.
 */
export async function syncOverdueInvoicesAndStoreStatus(
  storeId?: string,
  now: Date = new Date()
): Promise<{
  markedOverdueCount: number;
  suspendedStoreIds: string[];
  updatedStoreIds: string[];
}> {
  const openExpiredInvoices = await prisma.storeInvoice.findMany({
    where: {
      ...(storeId ? { storeId } : {}),
      dueDate: { lt: now },
      status: { notIn: ['APPROVED', 'VOID'] },
    },
    select: {
      id: true,
      storeId: true,
      invoiceNumber: true,
      status: true,
      dueDate: true,
      store: {
        select: {
          id: true,
          isSuspended: true,
          suspensionReason: true,
          subscriptionStatus: true,
        },
      },
    },
  });

  const invoicesToMarkOverdue = openExpiredInvoices.filter((inv) => inv.status !== 'OVERDUE');
  if (invoicesToMarkOverdue.length > 0) {
    await prisma.storeInvoice.updateMany({
      where: {
        id: { in: invoicesToMarkOverdue.map((i) => i.id) },
      },
      data: { status: 'OVERDUE' },
    });
  }

  const storesById = new Map<
    string,
    {
      isSuspended: boolean;
      suspensionReason: string | null;
      subscriptionStatus: string;
      invoiceNumbers: string[];
    }
  >();

  for (const inv of openExpiredInvoices) {
    const entry = storesById.get(inv.storeId);
    if (entry) {
      entry.invoiceNumbers.push(inv.invoiceNumber);
    } else {
      storesById.set(inv.storeId, {
        isSuspended: inv.store.isSuspended,
        suspensionReason: inv.store.suspensionReason,
        subscriptionStatus: inv.store.subscriptionStatus,
        invoiceNumbers: [inv.invoiceNumber],
      });
    }
  }

  const suspendedStoreIds: string[] = [];
  const updatedStoreIds: string[] = [];

  for (const [sid, info] of storesById.entries()) {
    const needsSuspension = !info.isSuspended;
    const needsPastDue = info.subscriptionStatus !== 'PAST_DUE';

    if (needsSuspension || needsPastDue) {
      await prisma.store.update({
        where: { id: sid },
        data: {
          subscriptionStatus: 'PAST_DUE',
          ...(needsSuspension
            ? {
                isSuspended: true,
                suspensionReason: 'OVERDUE_INVOICE',
              }
            : {}),
        },
      });
      updatedStoreIds.push(sid);
    }

    if (needsSuspension) {
      suspendedStoreIds.push(sid);
      await auditLogService.log({
        storeId: sid,
        userName: 'Billing Cron',
        action: 'BILLING_STORE_SUSPENDED_OVERDUE',
        entityType: 'Store',
        entityId: sid,
        details: {
          reason: 'OVERDUE_INVOICE',
          overdueInvoices: info.invoiceNumbers,
        },
      });
    }
  }

  return {
    markedOverdueCount: invoicesToMarkOverdue.length,
    suspendedStoreIds,
    updatedStoreIds,
  };
}

/**
 * Generates an idempotent monthly invoice for `storeId` over `[periodStart, periodEnd]`.
 * - For PAY_AS_YOU_GO: calculates `Math.max(minimumMonthlyFee ?? 0, orderVolumeTotal * (percentageRate / 100))`.
 * - For FIXED_MONTHLY: charges `monthlyPrice`.
 * - Sets `dueDate = issuedAt + plan.gracePeriodDays` (or `periodEnd + graceDays` if future-dated cycle).
 */
export async function generateMonthlyInvoiceForStore(
  storeId: string,
  periodStart: Date,
  periodEnd: Date,
  options?: {
    actor?: { userId?: string; userName?: string };
    now?: Date;
    dueDateFromIssuedAt?: boolean;
  }
) {
  const now = options?.now ?? new Date();

  const existing = await prisma.storeInvoice.findFirst({
    where: {
      storeId,
      periodStart,
      periodEnd,
      status: { not: 'VOID' },
    },
    include: { plan: true },
  });

  if (existing) {
    await syncOverdueInvoicesAndStoreStatus(storeId, now);
    const refreshed = await prisma.storeInvoice.findUnique({
      where: { id: existing.id },
      include: { plan: true },
    });
    return {
      invoice: refreshed || existing,
      created: false,
    };
  }

  const store = await prisma.store.findUnique({
    where: { id: storeId },
    include: { plan: true },
  });

  if (!store) {
    throw new Error('Store not found');
  }

  if (!store.plan) {
    throw new Error(
      `Store "${store.name}" does not have a Plan assigned. Assign a plan before generating an invoice.`
    );
  }

  const plan = store.plan;
  if (plan.billingType === 'FREE') {
    throw new Error(
      `Store "${store.name}" is on a Free plan and does not generate monthly recurring invoices.`
    );
  }

  const graceDays = Number.isFinite(plan.gracePeriodDays)
    ? Math.max(0, plan.gracePeriodDays)
    : DEFAULT_GRACE_PERIOD_DAYS;

  const { totalVolume } = await getMonthlyOrderVolumeForStore(
    storeId,
    periodStart,
    periodEnd
  );

  let baseAmount = 0;
  let rateSnapshot: number | null = null;

  if (plan.billingType === 'PAY_AS_YOU_GO') {
    const rate = Number(plan.percentageRate ?? 0);
    rateSnapshot = rate;
    baseAmount = calculatePayAsYouGoAmount(
      totalVolume,
      rate,
      plan.minimumMonthlyFee
    );
  } else {
    const price = roundCurrency(Number(plan.monthlyPrice ?? 0));
    rateSnapshot = price;
    baseAmount = price;
  }

  const issuedAt = now;
  const dueDate =
    options?.dueDateFromIssuedAt || periodEnd.getTime() <= issuedAt.getTime()
      ? addDays(issuedAt, graceDays)
      : addDays(periodEnd, graceDays);

  const yyyymm = `${periodStart.getUTCFullYear()}${String(
    periodStart.getUTCMonth() + 1
  ).padStart(2, '0')}`;
  const existingCount = await prisma.storeInvoice.count({ where: { storeId } });
  const invoiceNumber = `INV-${yyyymm}-${String(existingCount + 1).padStart(3, '0')}`;

  const initialStatus =
    baseAmount <= 0
      ? 'APPROVED'
      : dueDate.getTime() < now.getTime()
        ? 'OVERDUE'
        : 'PENDING';

  const invoice = await prisma.storeInvoice.create({
    data: {
      storeId,
      planId: plan.id,
      invoiceNumber,
      paymentMethod:
        plan.billingType === 'PAY_AS_YOU_GO'
          ? 'BANK_TRANSFER'
          : store.preferredPaymentMethod || 'BANK_TRANSFER',
      billingType: plan.billingType,
      periodStart,
      periodEnd,
      orderVolumeTotal: totalVolume,
      rateSnapshot,
      baseAmount,
      processingFeeAmount: 0,
      totalAmount: baseAmount,
      amountDue: baseAmount,
      amountPaid: 0,
      status: initialStatus,
      issuedAt,
      dueDate,
      paidAt: baseAmount <= 0 ? now : null,
    },
    include: { plan: true },
  });

  await syncOverdueInvoicesAndStoreStatus(storeId, now);

  await auditLogService.log({
    storeId,
    userId: options?.actor?.userId || null,
    userName: options?.actor?.userName || 'Billing Engine',
    action: 'BILLING_INVOICE_GENERATED',
    entityType: 'StoreInvoice',
    entityId: invoice.id,
    details: {
      invoiceNumber: invoice.invoiceNumber,
      billingType: invoice.billingType,
      orderVolumeTotal: totalVolume,
      rateSnapshot,
      baseAmount,
      gracePeriodDays: graceDays,
      dueDate: dueDate.toISOString(),
      status: invoice.status,
    },
  });

  return {
    invoice,
    created: true,
  };
}

/**
 * Step A — Period expiry auto-invoicing:
 * Finds active/past-due stores on `FIXED_MONTHLY` or `PAY_AS_YOU_GO` plans whose `currentPeriodEnd <= now`,
 * generates any missing invoice for `[currentPeriodStart, currentPeriodEnd]` (`dueDate = now + gracePeriodDays`),
 * and advances `currentPeriodStart` / `currentPeriodEnd` cleanly to the next cycle.
 */
export async function generateInvoicesForExpiredPeriods(
  storeId?: string,
  now: Date = new Date()
) {
  const expiredPeriodStores = await prisma.store.findMany({
    where: {
      ...(storeId ? { id: storeId } : {}),
      planId: { not: null },
      plan: { billingType: { in: ['FIXED_MONTHLY', 'PAY_AS_YOU_GO'] } },
      currentPeriodEnd: { lte: now },
      subscriptionStatus: { in: ['ACTIVE', 'PAST_DUE'] },
      isSuspended: false,
    },
    select: {
      id: true,
      currentPeriodStart: true,
      currentPeriodEnd: true,
      plan: {
        select: { billingType: true },
      },
    },
  });

  let generatedCount = 0;
  let skippedExistingCount = 0;

  for (const s of expiredPeriodStores) {
    if (!s.currentPeriodEnd) continue;
    let cycleEnd = s.currentPeriodEnd;
    let cycleStart =
      s.currentPeriodStart ||
      (s.plan?.billingType === 'PAY_AS_YOU_GO'
        ? addCalendarMonths(cycleEnd, -1)
        : addDays(cycleEnd, -30));

    for (let cycle = 0; cycle < 12 && cycleEnd.getTime() <= now.getTime(); cycle += 1) {
      const res = await generateMonthlyInvoiceForStore(s.id, cycleStart, cycleEnd, {
        now,
        dueDateFromIssuedAt: true,
      }).catch(() => null);

      if (res?.created) generatedCount += 1;
      else if (res) skippedExistingCount += 1;

      const nextEnd =
        s.plan?.billingType === 'PAY_AS_YOU_GO'
          ? addCalendarMonths(cycleEnd, 1)
          : addDays(cycleEnd, 30);

      await prisma.store
        .update({
          where: { id: s.id },
          data: {
            currentPeriodStart: cycleEnd,
            currentPeriodEnd: nextEnd,
          },
        })
        .catch(() => {});

      cycleStart = cycleEnd;
      cycleEnd = nextEnd;
    }
  }

  return {
    checkedStores: expiredPeriodStores.length,
    generatedCount,
    skippedExistingCount,
  };
}

/**
 * Legacy calendar-month runner retained for platform manual billing actions.
 */
export async function runMonthlyBillingCycle(options?: {
  periodStart?: Date;
  periodEnd?: Date;
  actor?: { userId?: string; userName?: string };
}) {
  const defaultPeriod = getPreviousMonthPeriod();
  const periodStart = options?.periodStart ?? defaultPeriod.periodStart;
  const periodEnd = options?.periodEnd ?? defaultPeriod.periodEnd;
  const now = new Date();

  const freeExpirySync = await syncExpiredFreePlanStores(now);

  const stores = await prisma.store.findMany({
    where: {
      planId: { not: null },
      plan: { billingType: { in: ['FIXED_MONTHLY', 'PAY_AS_YOU_GO'] } },
      isSuspended: false,
      subscriptionStatus: { in: ['ACTIVE', 'PAST_DUE', 'TRIALING'] },
    },
    select: {
      id: true,
      subscriptionStatus: true,
      trialEndsAt: true,
    },
  });

  let generatedCount = 0;
  let skippedExistingCount = 0;
  const errors: Array<{ storeId: string; error: string }> = [];

  for (const store of stores) {
    if (
      store.subscriptionStatus === 'TRIALING' &&
      store.trialEndsAt &&
      store.trialEndsAt.getTime() > periodEnd.getTime()
    ) {
      continue;
    }

    try {
      const res = await generateMonthlyInvoiceForStore(store.id, periodStart, periodEnd, {
        actor: options?.actor,
        now,
        dueDateFromIssuedAt: true,
      });
      if (res.created) generatedCount += 1;
      else skippedExistingCount += 1;
    } catch (err: any) {
      errors.push({ storeId: store.id, error: err?.message || 'Unknown error' });
    }
  }

  const overdueSync = await syncOverdueInvoicesAndStoreStatus(undefined, now);

  return {
    periodStart,
    periodEnd,
    processedStores: stores.length,
    generatedCount,
    skippedExistingCount,
    suspendedFreeStores: freeExpirySync.suspendedCount,
    markedOverdueCount: overdueSync.markedOverdueCount,
    suspendedOverdueStores: overdueSync.suspendedStoreIds,
    updatedPastDueStores: overdueSync.updatedStoreIds,
    errors,
  };
}

/**
 * Scheduled billing cron job runner:
 * 1. Suspends expired FREE plans.
 * 2. Step A: Generates PENDING invoices (`dueDate = now + gracePeriodDays`) for paid plans past `currentPeriodEnd` and advances period bounds.
 * 3. Step B: Marks unpaid invoices past `dueDate` (except APPROVED/VOID) as `OVERDUE` and suspends the store (`isSuspended = true`, `AuditLog`).
 */
export async function runBillingCron(now: Date = new Date()) {
  const freeExpirySync = await syncExpiredFreePlanStores(now);
  const periodSync = await generateInvoicesForExpiredPeriods(undefined, now);
  const overdueSync = await syncOverdueInvoicesAndStoreStatus(undefined, now);

  return {
    timestamp: now.toISOString(),
    suspendedFreeStores: freeExpirySync.suspendedCount,
    ...periodSync,
    markedOverdueCount: overdueSync.markedOverdueCount,
    suspendedOverdueStores: overdueSync.suspendedStoreIds,
    updatedPastDueStores: overdueSync.updatedStoreIds,
  };
}

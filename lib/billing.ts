import prisma from '@/lib/database/prisma';
import { Prisma } from '@prisma/client';
import { auditLogService } from '@/services/auditLogService';
import {
  addCalendarMonths,
  calculateCardProcessingFee,
  calculateFreePlanEndsAt,
  CARD_FEE_TYPES,
  DEFAULT_FREE_DURATION_UNIT,
  DEFAULT_FREE_DURATION_VALUE,
  DEFAULT_GRACE_PERIOD_DAYS,
  DEFAULT_PAYMENT_CONFIG,
  inferPlanTierFromSlugOrName,
  InvoiceStatus,
  PlanBillingType,
  PlatformPaymentConfigData,
  roundCurrency,
  SaaSPaymentMethod,
  serializePlan,
} from '@/lib/billingHelpers';
import {
  addDays,
  generateInvoicesForExpiredPeriods,
  generateMonthlyInvoiceForStore,
  getMonthlyOrderVolumeForStore,
  getPreviousMonthPeriod,
  runBillingCron,
  runMonthlyBillingCycle,
  syncExpiredFreePlanStores,
  syncOverdueInvoicesAndStoreStatus,
} from '@/lib/billing-cron';
import {
  createCreemCheckoutSession,
  getCreemConfig,
  normalizeCreemWebhookEvent,
  verifyCreemSignature,
} from '@/lib/creem';
import { savePaymentProofFile } from '@/lib/uploads/paymentProofUpload';
import { calculateTrialEndsAt } from '@/lib/stores/storeHelpers';

export {
  calculateCardProcessingFee,
  calculateFreePlanEndsAt,
  calculatePayAsYouGoAmount,
  filterPlansForStore,
  formatFreeDurationLabel,
  parsePlanFeatures,
  serializePlan,
  PLAN_BILLING_TYPES,
  FREE_DURATION_UNITS,
  PAYMENT_METHODS,
  CARD_FEE_TYPES,
  INVOICE_STATUSES,
  PROOF_STATUSES,
  DEFAULT_GRACE_PERIOD_DAYS,
  DEFAULT_PAYMENT_CONFIG,
} from '@/lib/billingHelpers';
export type {
  InvoiceStatus,
  ProofStatus,
  PlanBillingType,
  SaaSPaymentMethod,
  PlatformPaymentConfigData,
} from '@/lib/billingHelpers';

export {
  generateInvoicesForExpiredPeriods,
  generateMonthlyInvoiceForStore,
  getMonthlyOrderVolumeForStore,
  getPreviousMonthPeriod,
  runBillingCron,
  runMonthlyBillingCycle,
  syncExpiredFreePlanStores,
  syncOverdueInvoicesAndStoreStatus,
} from '@/lib/billing-cron';

export interface CreateOrUpdatePlanInput {
  name: string;
  slug?: string;
  description?: string | null;
  billingType: PlanBillingType | string;
  monthlyPrice?: number | null;
  percentageRate?: number | null;
  minimumMonthlyFee?: number | null;
  freeDurationValue?: number | null;
  freeDurationUnit?: string | null;
  gracePeriodDays?: number;
  trialDays?: number;
  creemProductId?: string | null;
  features?: string[];
  featuresJson?: string | null;
  badgeText?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  isFeatured?: boolean;
  isDefault?: boolean;
}

function normalizePlanSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]+/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const billingService = {
  async listPlans(options?: { activeOnly?: boolean }) {
    const plans = await prisma.plan.findMany({
      where: options?.activeOnly ? { isActive: true } : undefined,
      include: {
        _count: {
          select: { stores: true, invoices: true },
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return plans;
  },

  async getDefaultSignupPlan(tx: Prisma.TransactionClient | typeof prisma = prisma) {
    const explicitDefault = await tx.plan.findFirst({
      where: { isActive: true, isDefault: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    if (explicitDefault) return explicitDefault;

    return tx.plan.findFirst({
      where: { isActive: true, billingType: 'FREE' },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  },

  async createPlan(
    input: CreateOrUpdatePlanInput,
    actor?: { userId?: string; userName?: string }
  ) {
    const name = input.name?.trim();
    if (!name) {
      throw new Error('Plan name is required.');
    }

    const slug = normalizePlanSlug(input.slug?.trim() || name);
    if (!slug || slug.length < 2) {
      throw new Error('Plan slug must be at least 2 URL-safe characters.');
    }

    const billingType = String(input.billingType || '').toUpperCase();
    if (
      billingType !== 'FREE' &&
      billingType !== 'FIXED_MONTHLY' &&
      billingType !== 'PAY_AS_YOU_GO'
    ) {
      throw new Error('billingType must be FREE, FIXED_MONTHLY, or PAY_AS_YOU_GO.');
    }

    let freeDurationValue: number | null = null;
    let freeDurationUnit: string | null = null;

    if (billingType === 'FREE') {
      freeDurationValue = Math.trunc(
        Number(input.freeDurationValue ?? DEFAULT_FREE_DURATION_VALUE)
      );
      if (!Number.isFinite(freeDurationValue) || freeDurationValue < 1) {
        throw new Error('Free plan duration must be at least 1 day or month.');
      }
      const rawUnit = String(
        input.freeDurationUnit || DEFAULT_FREE_DURATION_UNIT
      ).toUpperCase();
      if (rawUnit !== 'DAYS' && rawUnit !== 'MONTHS') {
        throw new Error('Free plan duration unit must be DAYS or MONTHS.');
      }
      freeDurationUnit = rawUnit;
    } else if (billingType === 'FIXED_MONTHLY') {
      const price = Number(input.monthlyPrice ?? 0);
      if (!Number.isFinite(price) || price < 0) {
        throw new Error('Monthly price must be 0 or greater for fixed plans.');
      }
    } else {
      const rate = Number(input.percentageRate ?? -1);
      if (!Number.isFinite(rate) || rate <= 0 || rate > 100) {
        throw new Error('Percentage rate must be between 0 and 100 for Pay-As-You-Go plans.');
      }
    }

    const gracePeriodDays =
      input.gracePeriodDays !== undefined
        ? Math.max(0, Math.trunc(Number(input.gracePeriodDays)))
        : DEFAULT_GRACE_PERIOD_DAYS;
    const trialDays =
      billingType === 'FREE'
        ? 0
        : input.trialDays !== undefined
          ? Math.max(0, Math.trunc(Number(input.trialDays)))
          : 14;

    const featuresJson =
      input.featuresJson !== undefined
        ? input.featuresJson
        : JSON.stringify(input.features || []);

    const existingSlug = await prisma.plan.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (existingSlug) {
      throw new Error(`A plan with slug "${slug}" already exists.`);
    }

    const isDefault = Boolean(input.isDefault);

    const plan = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.plan.updateMany({
          where: { isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.plan.create({
        data: {
          name,
          slug,
          description: input.description?.trim() || null,
          billingType,
          monthlyPrice:
            billingType === 'FIXED_MONTHLY'
              ? roundCurrency(Number(input.monthlyPrice ?? 0))
              : billingType === 'FREE'
                ? 0
                : null,
          percentageRate:
            billingType === 'PAY_AS_YOU_GO'
              ? Number(input.percentageRate ?? 0)
              : null,
          minimumMonthlyFee:
            billingType === 'PAY_AS_YOU_GO' &&
            input.minimumMonthlyFee !== null &&
            input.minimumMonthlyFee !== undefined &&
            String(input.minimumMonthlyFee) !== ''
              ? roundCurrency(Number(input.minimumMonthlyFee))
              : null,
          freeDurationValue,
          freeDurationUnit,
          gracePeriodDays,
          trialDays,
          creemProductId: input.creemProductId?.trim() || null,
          featuresJson,
          badgeText: input.badgeText?.trim() || null,
          sortOrder: Number.isFinite(Number(input.sortOrder))
            ? Math.trunc(Number(input.sortOrder))
            : 0,
          isActive: input.isActive !== undefined ? Boolean(input.isActive) : true,
          isFeatured: input.isFeatured !== undefined ? Boolean(input.isFeatured) : false,
          isDefault,
        },
      });
    });

    await auditLogService.log({
      userId: actor?.userId || null,
      userName: actor?.userName || 'Platform Admin',
      action: 'PLATFORM_PLAN_CREATED',
      entityType: 'Plan',
      entityId: plan.id,
      details: { name: plan.name, slug: plan.slug, billingType: plan.billingType, isDefault: plan.isDefault },
    });

    return plan;
  },

  async updatePlan(
    planId: string,
    input: Partial<CreateOrUpdatePlanInput>,
    actor?: { userId?: string; userName?: string }
  ) {
    const existing = await prisma.plan.findUnique({ where: { id: planId } });
    if (!existing) {
      throw new Error('Plan not found');
    }

    const nextBillingType = input.billingType
      ? String(input.billingType).toUpperCase()
      : existing.billingType;

    if (
      nextBillingType !== 'FREE' &&
      nextBillingType !== 'FIXED_MONTHLY' &&
      nextBillingType !== 'PAY_AS_YOU_GO'
    ) {
      throw new Error('billingType must be FREE, FIXED_MONTHLY, or PAY_AS_YOU_GO.');
    }

    let nextFreeDurationValue: number | null = null;
    let nextFreeDurationUnit: string | null = null;
    if (nextBillingType === 'FREE') {
      nextFreeDurationValue = Math.trunc(
        Number(
          input.freeDurationValue ??
            existing.freeDurationValue ??
            DEFAULT_FREE_DURATION_VALUE
        )
      );
      if (!Number.isFinite(nextFreeDurationValue) || nextFreeDurationValue < 1) {
        throw new Error('Free plan duration must be at least 1 day or month.');
      }
      const rawUnit = String(
        input.freeDurationUnit ??
          existing.freeDurationUnit ??
          DEFAULT_FREE_DURATION_UNIT
      ).toUpperCase();
      if (rawUnit !== 'DAYS' && rawUnit !== 'MONTHS') {
        throw new Error('Free plan duration unit must be DAYS or MONTHS.');
      }
      nextFreeDurationUnit = rawUnit;
    }

    let nextSlug = existing.slug;
    if (input.slug !== undefined && input.slug.trim()) {
      nextSlug = normalizePlanSlug(input.slug);
      if (!nextSlug || nextSlug.length < 2) {
        throw new Error('Invalid plan slug.');
      }
      if (nextSlug !== existing.slug) {
        const collision = await prisma.plan.findUnique({
          where: { slug: nextSlug },
          select: { id: true },
        });
        if (collision) {
          throw new Error(`Slug "${nextSlug}" is already in use by another plan.`);
        }
      }
    }

    const featuresJson =
      input.features !== undefined
        ? JSON.stringify(input.features)
        : input.featuresJson !== undefined
          ? input.featuresJson
          : existing.featuresJson;

    const nextIsDefault =
      input.isDefault !== undefined ? Boolean(input.isDefault) : existing.isDefault;

    const updated = await prisma.$transaction(async (tx) => {
      if (nextIsDefault && !existing.isDefault) {
        await tx.plan.updateMany({
          where: { id: { not: planId }, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.plan.update({
        where: { id: planId },
        data: {
          name: input.name !== undefined ? input.name.trim() : existing.name,
          slug: nextSlug,
          description:
            input.description !== undefined
              ? input.description?.trim() || null
              : existing.description,
          billingType: nextBillingType,
          monthlyPrice:
            nextBillingType === 'FIXED_MONTHLY'
              ? roundCurrency(Number(input.monthlyPrice ?? existing.monthlyPrice ?? 0))
              : nextBillingType === 'FREE'
                ? 0
                : null,
          percentageRate:
            nextBillingType === 'PAY_AS_YOU_GO'
              ? Number(input.percentageRate ?? existing.percentageRate ?? 0)
              : null,
          minimumMonthlyFee:
            nextBillingType === 'PAY_AS_YOU_GO'
              ? input.minimumMonthlyFee === null || String(input.minimumMonthlyFee) === ''
                ? null
                : roundCurrency(
                    Number(input.minimumMonthlyFee ?? existing.minimumMonthlyFee ?? 0)
                  )
              : null,
          freeDurationValue: nextFreeDurationValue,
          freeDurationUnit: nextFreeDurationUnit,
          gracePeriodDays:
            input.gracePeriodDays !== undefined
              ? Math.max(0, Math.trunc(Number(input.gracePeriodDays)))
              : existing.gracePeriodDays,
          trialDays:
            nextBillingType === 'FREE'
              ? 0
              : input.trialDays !== undefined
                ? Math.max(0, Math.trunc(Number(input.trialDays)))
                : existing.trialDays,
          creemProductId:
            input.creemProductId !== undefined
              ? input.creemProductId?.trim() || null
              : existing.creemProductId,
          featuresJson,
          badgeText:
            input.badgeText !== undefined
              ? input.badgeText?.trim() || null
              : existing.badgeText,
          sortOrder:
            input.sortOrder !== undefined
              ? Math.trunc(Number(input.sortOrder))
              : existing.sortOrder,
          isActive: input.isActive !== undefined ? Boolean(input.isActive) : existing.isActive,
          isFeatured:
            input.isFeatured !== undefined ? Boolean(input.isFeatured) : existing.isFeatured,
          isDefault: nextIsDefault,
        },
      });
    });

    await auditLogService.log({
      userId: actor?.userId || null,
      userName: actor?.userName || 'Platform Admin',
      action: 'PLATFORM_PLAN_UPDATED',
      entityType: 'Plan',
      entityId: updated.id,
      details: { name: updated.name, billingType: updated.billingType, isDefault: updated.isDefault },
    });

    return updated;
  },

  async deletePlan(planId: string) {
    const storeCount = await prisma.store.count({ where: { planId } });
    if (storeCount > 0) {
      throw new Error(
        `Cannot delete plan while ${storeCount} store(s) are assigned to it. Deactivate it instead.`
      );
    }
    return prisma.plan.delete({ where: { id: planId } });
  },

  async assignPlanToStore(
    storeId: string,
    planId: string,
    options?: {
      subscriptionStatus?: string;
      applyPlanTrialDays?: boolean;
      allowPlatformOverride?: boolean;
      actor?: { userId?: string; userName?: string };
    }
  ) {
    const [store, plan] = await Promise.all([
      prisma.store.findUnique({
        where: { id: storeId },
        include: { plan: { select: { billingType: true } } },
      }),
      prisma.plan.findUnique({ where: { id: planId } }),
    ]);

    if (!store) throw new Error('Store not found');
    if (!plan) throw new Error('Plan not found');

    if (!options?.allowPlatformOverride && plan.billingType === 'FREE') {
      if (
        store.hasUsedFreePlan ||
        store.planId ||
        store.plan?.billingType === 'FREE' ||
        store.planTier === 'FREE'
      ) {
        throw new Error(
          'Stores cannot subscribe or resubscribe to a Free plan. Please select a paid plan.'
        );
      }
    }

    const nextTier = inferPlanTierFromSlugOrName(plan.slug, plan.billingType);
    let nextStatus = options?.subscriptionStatus || store.subscriptionStatus;
    let nextTrialEndsAt = store.trialEndsAt;
    let nextHasUsedFreePlan = store.hasUsedFreePlan;
    let nextIsSuspended = store.isSuspended;
    let nextSuspensionReason = store.suspensionReason;

    if (plan.billingType === 'FREE') {
      nextStatus = options?.subscriptionStatus || 'TRIALING';
      nextTrialEndsAt = calculateFreePlanEndsAt(
        plan.freeDurationValue,
        plan.freeDurationUnit
      );
      nextHasUsedFreePlan = true;
      nextIsSuspended = false;
      nextSuspensionReason = null;
    } else if (options?.applyPlanTrialDays && plan.trialDays > 0) {
      nextStatus = 'TRIALING';
      nextTrialEndsAt = calculateTrialEndsAt(plan.trialDays);
      if (store.suspensionReason === 'FREE_PLAN_EXPIRED') {
        nextIsSuspended = false;
        nextSuspensionReason = null;
      }
    } else {
      if (!options?.subscriptionStatus) {
        nextStatus = 'ACTIVE';
      }
      // Purchasing a paid plan ends any free-plan expiration window and reactivates free-expired stores
      if (store.suspensionReason === 'FREE_PLAN_EXPIRED' || store.plan?.billingType === 'FREE' || store.planTier === 'FREE') {
        nextIsSuspended = false;
        nextSuspensionReason = null;
        nextTrialEndsAt = null;
      }
    }

    const updated = await prisma.store.update({
      where: { id: storeId },
      data: {
        planId: plan.id,
        planTier: nextTier,
        subscriptionStatus: nextStatus,
        trialEndsAt: nextTrialEndsAt,
        hasUsedFreePlan: nextHasUsedFreePlan,
        isSuspended: nextIsSuspended,
        suspensionReason: nextSuspensionReason,
      },
      include: { plan: true },
    });

    await auditLogService.log({
      storeId,
      userId: options?.actor?.userId || null,
      userName: options?.actor?.userName || 'Admin',
      action: 'STORE_PLAN_ASSIGNED',
      entityType: 'Store',
      entityId: storeId,
      details: {
        planId: plan.id,
        planName: plan.name,
        billingType: plan.billingType,
        planTier: nextTier,
        subscriptionStatus: nextStatus,
      },
    });

    return updated;
  },

  async updateInvoiceStatus(
    invoiceId: string,
    status: InvoiceStatus,
    actor?: { userId?: string; userName?: string },
    objectionReason?: string | null
  ) {
    const existing = await prisma.storeInvoice.findUnique({
      where: { id: invoiceId },
      include: { store: true },
    });
    if (!existing) throw new Error('Invoice not found');

    const now = new Date();
    const effectiveTotal =
      existing.totalAmount > 0 ? existing.totalAmount : existing.amountDue;

    const updated = await prisma.storeInvoice.update({
      where: { id: invoiceId },
      data: {
        status,
        amountPaid:
          status === 'APPROVED'
            ? effectiveTotal
            : status === 'VOID'
              ? 0
              : existing.amountPaid,
        paidAt: status === 'APPROVED' ? now : status === 'VOID' ? null : existing.paidAt,
        objectionReason:
          status === 'OBJECTION'
            ? objectionReason?.trim() || 'Objection raised by Platform Admin.'
            : status === 'APPROVED'
              ? null
              : existing.objectionReason,
        ...(actor?.userId ? { reviewedById: actor.userId, reviewedAt: now } : {}),
      },
    });

    if (status === 'APPROVED') {
      await prisma.paymentProof.updateMany({
        where: { invoiceId, status: { not: 'APPROVED' } },
        data: {
          status: 'APPROVED',
          reviewedById: actor?.userId || null,
          reviewedAt: now,
        },
      });
    }

    const remainingOverdue = await prisma.storeInvoice.count({
      where: {
        storeId: existing.storeId,
        status: 'OVERDUE',
      },
    });

    if (remainingOverdue === 0 && (status === 'APPROVED' || status === 'VOID')) {
      const storeUpdate: Prisma.StoreUpdateInput = {};
      if (existing.store.subscriptionStatus === 'PAST_DUE') {
        storeUpdate.subscriptionStatus = 'ACTIVE';
      }
      if (
        existing.store.suspensionReason === 'OVERDUE_INVOICE' ||
        existing.store.suspensionReason === 'FREE_PLAN_EXPIRED'
      ) {
        storeUpdate.isSuspended = false;
        storeUpdate.suspensionReason = null;
      }
      if (Object.keys(storeUpdate).length > 0) {
        await prisma.store.update({
          where: { id: existing.storeId },
          data: storeUpdate,
        });
      }
    } else if (status === 'OVERDUE') {
      await prisma.store.update({
        where: { id: existing.storeId },
        data: {
          subscriptionStatus: 'PAST_DUE',
          isSuspended: true,
          suspensionReason: existing.store.suspensionReason || 'OVERDUE_INVOICE',
        },
      });
    }

    await auditLogService.log({
      storeId: existing.storeId,
      userId: actor?.userId || null,
      userName: actor?.userName || 'Platform Admin',
      action: `BILLING_INVOICE_${status}`,
      entityType: 'StoreInvoice',
      entityId: invoiceId,
      details: {
        invoiceNumber: existing.invoiceNumber,
        previousStatus: existing.status,
        newStatus: status,
        amountDue: effectiveTotal,
        ...(status === 'OBJECTION' && objectionReason ? { objectionReason } : {}),
      },
    });

    return updated;
  },

  async getPaymentConfig(): Promise<PlatformPaymentConfigData> {
    let config = await prisma.platformPaymentConfig.findFirst({
      orderBy: { updatedAt: 'desc' },
    });

    if (!config) {
      config = await prisma.platformPaymentConfig.create({
        data: {
          creemEnabled: DEFAULT_PAYMENT_CONFIG.creemEnabled,
          cardFeeType: DEFAULT_PAYMENT_CONFIG.cardFeeType,
          cardFeePercent: DEFAULT_PAYMENT_CONFIG.cardFeePercent,
          cardFeeFixed: DEFAULT_PAYMENT_CONFIG.cardFeeFixed,
          bankTransferEnabled: DEFAULT_PAYMENT_CONFIG.bankTransferEnabled,
        },
      });
    }

    return {
      id: config.id,
      creemEnabled: config.creemEnabled,
      cardFeeType: config.cardFeeType,
      cardFeePercent: config.cardFeePercent,
      cardFeeFixed: config.cardFeeFixed,
      bankTransferEnabled: config.bankTransferEnabled,
      bankName: config.bankName,
      bankAccountTitle: config.bankAccountTitle,
      bankAccountNumber: config.bankAccountNumber,
      bankIban: config.bankIban,
      bankBranchOrRouting: config.bankBranchOrRouting,
      bankInstructions: config.bankInstructions,
    };
  },

  async updatePaymentConfig(
    input: Partial<PlatformPaymentConfigData>,
    actor?: { userId?: string; userName?: string }
  ) {
    const existing = await this.getPaymentConfig();

    const nextFeeType = input.cardFeeType
      ? String(input.cardFeeType).toUpperCase()
      : existing.cardFeeType;

    if (!CARD_FEE_TYPES.includes(nextFeeType as any)) {
      throw new Error('cardFeeType must be PERCENTAGE, FIXED, or BOTH.');
    }

    const nextPercent =
      input.cardFeePercent !== undefined
        ? roundCurrency(Math.max(0, Number(input.cardFeePercent) || 0))
        : existing.cardFeePercent;
    const nextFixed =
      input.cardFeeFixed !== undefined
        ? roundCurrency(Math.max(0, Number(input.cardFeeFixed) || 0))
        : existing.cardFeeFixed;

    const updated = await prisma.platformPaymentConfig.update({
      where: { id: existing.id! },
      data: {
        creemEnabled:
          input.creemEnabled !== undefined
            ? Boolean(input.creemEnabled)
            : existing.creemEnabled,
        cardFeeType: nextFeeType,
        cardFeePercent: nextPercent,
        cardFeeFixed: nextFixed,
        bankTransferEnabled:
          input.bankTransferEnabled !== undefined
            ? Boolean(input.bankTransferEnabled)
            : existing.bankTransferEnabled,
        bankName:
          input.bankName !== undefined ? input.bankName?.trim() || null : existing.bankName,
        bankAccountTitle:
          input.bankAccountTitle !== undefined
            ? input.bankAccountTitle?.trim() || null
            : existing.bankAccountTitle,
        bankAccountNumber:
          input.bankAccountNumber !== undefined
            ? input.bankAccountNumber?.trim() || null
            : existing.bankAccountNumber,
        bankIban:
          input.bankIban !== undefined ? input.bankIban?.trim() || null : existing.bankIban,
        bankBranchOrRouting:
          input.bankBranchOrRouting !== undefined
            ? input.bankBranchOrRouting?.trim() || null
            : existing.bankBranchOrRouting,
        bankInstructions:
          input.bankInstructions !== undefined
            ? input.bankInstructions?.trim() || null
            : existing.bankInstructions,
      },
    });

    await auditLogService.log({
      userId: actor?.userId || null,
      userName: actor?.userName || 'Platform Admin',
      action: 'PLATFORM_PAYMENT_CONFIG_UPDATED',
      entityType: 'PlatformPaymentConfig',
      entityId: updated.id,
      details: {
        creemEnabled: updated.creemEnabled,
        cardFeeType: updated.cardFeeType,
        cardFeePercent: updated.cardFeePercent,
        cardFeeFixed: updated.cardFeeFixed,
        bankTransferEnabled: updated.bankTransferEnabled,
      },
    });

    return updated;
  },

  /**
   * Unified Plan Activation & Payment Initiation:
   * - PAY_AS_YOU_GO (BANK_TRANSFER only): activates immediately, records 1-month cycle, creates NO upfront invoice.
   * - FIXED_MONTHLY + BANK_TRANSFER: activates immediately on valid selection, creates an Invoice (`SUBMITTED` if proof attached, else `PENDING`).
   * - FIXED_MONTHLY + CREEM_CARD: creates PENDING invoice, calculates fee server-side, returns Creem checkout URL (webhook activates on payment).
   */
  async initiatePlanPayment(input: {
    storeId: string;
    planId: string;
    paymentMethod: SaaSPaymentMethod;
    originUrl: string;
    customerEmail?: string | null;
    proofFile?: File | null;
    transactionRef?: string | null;
    merchantStance?: string | null;
    actor?: { userId?: string; userName?: string };
  }) {
    const [store, plan, paymentConfig] = await Promise.all([
      prisma.store.findUnique({
        where: { id: input.storeId },
        include: { plan: { select: { billingType: true } } },
      }),
      prisma.plan.findUnique({ where: { id: input.planId } }),
      this.getPaymentConfig(),
    ]);

    if (!store) throw new Error('Store not found');
    if (!plan || !plan.isActive) throw new Error('Selected plan is not available.');

    if (store.isSuspended && store.suspensionReason !== 'FREE_PLAN_EXPIRED') {
      throw new Error('Suspended stores cannot modify billing plans. Contact platform support.');
    }

    if (plan.billingType === 'FREE') {
      throw new Error(
        'Stores cannot manually subscribe or resubscribe to a Free plan. Please choose a paid plan.'
      );
    }

    if (plan.billingType === 'PAY_AS_YOU_GO' && input.paymentMethod !== 'BANK_TRANSFER') {
      throw new Error(
        'Pay-As-You-Go plans only support Bank Transfer at this time.'
      );
    }

    const unpaidOverdueCount = await prisma.storeInvoice.count({
      where: { storeId: store.id, status: 'OVERDUE' },
    });
    if (unpaidOverdueCount > 0) {
      throw new Error('Please settle your overdue invoice before switching plans.');
    }

    if (input.paymentMethod === 'CREEM_CARD' && !paymentConfig.creemEnabled) {
      throw new Error('Credit Card payments via Creem are currently disabled.');
    }
    if (input.paymentMethod === 'BANK_TRANSFER' && !paymentConfig.bankTransferEnabled) {
      throw new Error('Bank Transfer payments are currently disabled.');
    }

    const now = new Date();
    const graceDays = Number.isFinite(plan.gracePeriodDays)
      ? Math.max(0, plan.gracePeriodDays)
      : DEFAULT_GRACE_PERIOD_DAYS;
    const periodEnd = addCalendarMonths(now, 1);
    const nextTier = inferPlanTierFromSlugOrName(plan.slug, plan.billingType);

    // 1. PAY_AS_YOU_GO (Bank Transfer only): activate immediately with zero upfront invoice or proof
    if (plan.billingType === 'PAY_AS_YOU_GO') {
      const updatedStore = await prisma.store.update({
        where: { id: store.id },
        data: {
          planId: plan.id,
          planTier: nextTier,
          subscriptionStatus: 'ACTIVE',
          pendingPlanId: null,
          preferredPaymentMethod: 'BANK_TRANSFER',
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          trialEndsAt: null,
          isSuspended: false,
          suspensionReason: null,
        },
        include: { plan: true },
      });

      await auditLogService.log({
        storeId: store.id,
        userId: input.actor?.userId || null,
        userName: input.actor?.userName || 'Store Owner',
        action: 'BILLING_PAYG_PLAN_ACTIVATED',
        entityType: 'Store',
        entityId: store.id,
        details: {
          planId: plan.id,
          planName: plan.name,
          paymentMethod: 'BANK_TRANSFER',
          percentageRate: plan.percentageRate,
          minimumMonthlyFee: plan.minimumMonthlyFee,
          gracePeriodDays: graceDays,
          currentPeriodStart: now.toISOString(),
          currentPeriodEnd: periodEnd.toISOString(),
        },
      });

      return {
        mode: 'PAY_AS_YOU_GO_ACTIVATED' as const,
        activatedImmediately: true,
        store: updatedStore,
        plan: serializePlan(plan),
        bankConfig: paymentConfig,
        gracePeriodDays: graceDays,
        currentPeriodStart: now.toISOString(),
        currentPeriodEnd: periodEnd.toISOString(),
      };
    }

    const baseAmount = roundCurrency(Number(plan.monthlyPrice ?? 0));
    const dueDate = addDays(now, graceDays);

    // 2. FIXED_MONTHLY + BANK_TRANSFER: proof is mandatory; activate immediately and create Invoice as SUBMITTED
    if (input.paymentMethod === 'BANK_TRANSFER') {
      if (!input.proofFile) {
        throw new Error(
          'Payment proof screenshot or PDF receipt is required to activate a Fixed Monthly plan via Bank Transfer.'
        );
      }

      const savedFile = await savePaymentProofFile(store.id, input.proofFile);
      const cleanRef = input.transactionRef?.trim() || null;
      const cleanStance = input.merchantStance?.trim() || null;

      const yyyymm = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
      const existingCount = await prisma.storeInvoice.count({ where: { storeId: store.id } });
      const invoiceNumber = `INV-${yyyymm}-${String(existingCount + 1).padStart(3, '0')}`;

      const result = await prisma.$transaction(async (tx) => {
        const updatedStore = await tx.store.update({
          where: { id: store.id },
          data: {
            planId: plan.id,
            planTier: nextTier,
            subscriptionStatus: 'ACTIVE',
            pendingPlanId: null,
            preferredPaymentMethod: 'BANK_TRANSFER',
            currentPeriodStart: now,
            currentPeriodEnd: periodEnd,
            trialEndsAt: null,
            isSuspended: false,
            suspensionReason: null,
          },
          include: { plan: true },
        });

        const createdInvoice = await tx.storeInvoice.create({
          data: {
            storeId: store.id,
            planId: plan.id,
            invoiceNumber,
            paymentMethod: 'BANK_TRANSFER',
            billingType: 'FIXED_MONTHLY',
            periodStart: now,
            periodEnd,
            orderVolumeTotal: 0,
            rateSnapshot: baseAmount,
            baseAmount,
            processingFeeAmount: 0,
            totalAmount: baseAmount,
            amountDue: baseAmount,
            amountPaid: 0,
            status: 'SUBMITTED',
            merchantStance: cleanStance,
            submittedAt: now,
            issuedAt: now,
            dueDate,
          },
          include: { plan: true },
        });

        const createdProof = await tx.paymentProof.create({
          data: {
            invoiceId: createdInvoice.id,
            storeId: store.id,
            proofUrl: savedFile.proofUrl,
            fileName: savedFile.fileName,
            mimeType: savedFile.mimeType,
            fileSize: savedFile.fileSize,
            transactionRef: cleanRef,
            merchantStance: cleanStance,
            notes: cleanStance,
            status: 'SUBMITTED',
          },
        });

        return { updatedStore, createdInvoice, createdProof };
      });

      await auditLogService.log({
        storeId: store.id,
        userId: input.actor?.userId || null,
        userName: input.actor?.userName || 'Store Owner',
        action: 'BILLING_FIXED_BANK_ACTIVATED',
        entityType: 'StoreInvoice',
        entityId: result.createdInvoice.id,
        details: {
          planId: plan.id,
          planName: plan.name,
          invoiceNumber: result.createdInvoice.invoiceNumber,
          invoiceStatus: result.createdInvoice.status,
          baseAmount,
          gracePeriodDays: graceDays,
          dueDate: dueDate.toISOString(),
        },
      });

      return {
        mode: 'FIXED_MONTHLY_BANK_ACTIVATED' as const,
        activatedImmediately: true,
        store: result.updatedStore,
        plan: serializePlan(plan),
        invoice: {
          ...result.createdInvoice,
          proofs: result.createdProof ? [result.createdProof] : [],
        },
        proof: result.createdProof,
        bankConfig: paymentConfig,
        feeBreakdown: {
          baseAmount,
          processingFeeAmount: 0,
          totalAmount: baseAmount,
        },
      };
    }

    // 3. FIXED_MONTHLY + CREEM_CARD: server-side fee + PENDING invoice + Creem checkout URL
    const feeBreakdown = calculateCardProcessingFee(baseAmount, paymentConfig);

    const existingOpenInvoice = await prisma.storeInvoice.findFirst({
      where: {
        storeId: store.id,
        planId: plan.id,
        paymentMethod: 'CREEM_CARD',
        status: 'PENDING',
      },
      orderBy: { createdAt: 'desc' },
    });

    const yyyymm = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const existingCount = await prisma.storeInvoice.count({ where: { storeId: store.id } });
    const invoiceNumber = `INV-${yyyymm}-${String(existingCount + 1).padStart(3, '0')}`;

    const invoice = existingOpenInvoice
      ? await prisma.storeInvoice.update({
          where: { id: existingOpenInvoice.id },
          data: {
            baseAmount: feeBreakdown.baseAmount,
            processingFeeAmount: feeBreakdown.processingFeeAmount,
            totalAmount: feeBreakdown.totalAmount,
            amountDue: feeBreakdown.totalAmount,
            issuedAt: now,
            dueDate,
          },
          include: { plan: true },
        })
      : await prisma.storeInvoice.create({
          data: {
            storeId: store.id,
            planId: plan.id,
            invoiceNumber,
            paymentMethod: 'CREEM_CARD',
            billingType: 'FIXED_MONTHLY',
            periodStart: now,
            periodEnd,
            orderVolumeTotal: 0,
            rateSnapshot: baseAmount,
            baseAmount: feeBreakdown.baseAmount,
            processingFeeAmount: feeBreakdown.processingFeeAmount,
            totalAmount: feeBreakdown.totalAmount,
            amountDue: feeBreakdown.totalAmount,
            amountPaid: 0,
            status: 'PENDING',
            issuedAt: now,
            dueDate,
          },
          include: { plan: true },
        });

    await prisma.store.update({
      where: { id: store.id },
      data: {
        pendingPlanId: plan.id,
        preferredPaymentMethod: 'CREEM_CARD',
      },
    });

    await auditLogService.log({
      storeId: store.id,
      userId: input.actor?.userId || null,
      userName: input.actor?.userName || 'Store Owner',
      action: 'BILLING_CREEM_CHECKOUT_INITIATED',
      entityType: 'StoreInvoice',
      entityId: invoice.id,
      details: {
        planId: plan.id,
        planName: plan.name,
        invoiceNumber: invoice.invoiceNumber,
        baseAmount: feeBreakdown.baseAmount,
        processingFeeAmount: feeBreakdown.processingFeeAmount,
        totalAmount: feeBreakdown.totalAmount,
      },
    });

    const successUrl = `${input.originUrl.replace(/\/+$/, '')}/admin/${store.slug}/settings?tab=billing&payment=success&invoiceId=${encodeURIComponent(invoice.id)}`;
    const checkout = await createCreemCheckoutSession({
      productId: plan.creemProductId || '',
      requestId: invoice.id,
      successUrl,
      customerEmail: input.customerEmail,
      metadata: {
        storeId: store.id,
        planId: plan.id,
        invoiceId: invoice.id,
        paymentMethod: 'CREEM_CARD',
      },
    });

    const updatedInvoice = await prisma.storeInvoice.update({
      where: { id: invoice.id },
      data: { creemCheckoutId: checkout.checkoutId },
      include: { plan: true },
    });

    return {
      mode: 'CREEM_CARD' as const,
      checkoutUrl: checkout.checkoutUrl,
      creemMode: checkout.mode,
      invoice: updatedInvoice,
      feeBreakdown,
    };
  },

  /**
   * Pays an existing open monthly invoice using Creem Card (computing card fee) or switches it to Bank Transfer.
   */
  async payExistingInvoice(input: {
    storeId: string;
    invoiceId: string;
    paymentMethod: SaaSPaymentMethod;
    originUrl: string;
    customerEmail?: string | null;
    actor?: { userId?: string; userName?: string };
  }) {
    const [store, invoice, paymentConfig] = await Promise.all([
      prisma.store.findUnique({ where: { id: input.storeId } }),
      prisma.storeInvoice.findFirst({
        where: { id: input.invoiceId, storeId: input.storeId },
        include: { plan: true },
      }),
      this.getPaymentConfig(),
    ]);

    if (!store) throw new Error('Store not found');
    if (!invoice) throw new Error('Invoice not found');
    if (invoice.status === 'APPROVED' || invoice.status === 'VOID') {
      throw new Error(`Invoice ${invoice.invoiceNumber} is already ${invoice.status.toLowerCase()}.`);
    }

    const effectiveBillingType = invoice.plan?.billingType || invoice.billingType;
    if (effectiveBillingType === 'PAY_AS_YOU_GO' && input.paymentMethod !== 'BANK_TRANSFER') {
      throw new Error(
        'Pay-As-You-Go invoices only support Bank Transfer at this time.'
      );
    }

    if (input.paymentMethod === 'CREEM_CARD' && !paymentConfig.creemEnabled) {
      throw new Error('Credit Card payments via Creem are currently disabled.');
    }
    if (input.paymentMethod === 'BANK_TRANSFER' && !paymentConfig.bankTransferEnabled) {
      throw new Error('Bank Transfer payments are currently disabled.');
    }

    const baseAmount =
      invoice.baseAmount > 0 ? invoice.baseAmount : invoice.amountDue;
    const feeBreakdown =
      input.paymentMethod === 'CREEM_CARD'
        ? calculateCardProcessingFee(baseAmount, paymentConfig)
        : { baseAmount, processingFeeAmount: 0, totalAmount: baseAmount };

    const updatedInvoice = await prisma.storeInvoice.update({
      where: { id: invoice.id },
      data: {
        paymentMethod: input.paymentMethod,
        baseAmount: feeBreakdown.baseAmount,
        processingFeeAmount: feeBreakdown.processingFeeAmount,
        totalAmount: feeBreakdown.totalAmount,
        amountDue: feeBreakdown.totalAmount,
      },
      include: { plan: true },
    });

    if (input.paymentMethod === 'CREEM_CARD') {
      const targetPlan =
        invoice.plan ||
        (store.planId ? await prisma.plan.findUnique({ where: { id: store.planId } }) : null);
      const successUrl = `${input.originUrl.replace(/\/+$/, '')}/admin/${store.slug}/settings?tab=billing&payment=success&invoiceId=${encodeURIComponent(invoice.id)}`;

      const checkout = await createCreemCheckoutSession({
        productId: targetPlan?.creemProductId || '',
        requestId: invoice.id,
        successUrl,
        customerEmail: input.customerEmail,
        metadata: {
          storeId: store.id,
          planId: targetPlan?.id || '',
          invoiceId: invoice.id,
          paymentMethod: 'CREEM_CARD',
        },
      });

      const finalInvoice = await prisma.storeInvoice.update({
        where: { id: invoice.id },
        data: { creemCheckoutId: checkout.checkoutId },
        include: { plan: true },
      });

      return {
        mode: 'CREEM_CARD' as const,
        checkoutUrl: checkout.checkoutUrl,
        creemMode: checkout.mode,
        invoice: finalInvoice,
        feeBreakdown,
      };
    }

    return {
      mode: 'BANK_TRANSFER' as const,
      invoice: updatedInvoice,
      bankConfig: paymentConfig,
      feeBreakdown,
    };
  },

  /**
   * Submits or resubmits a payment screenshot and/or merchant explanation (`merchantStance`)
   * for a PENDING, OBJECTION, or OVERDUE invoice, transitioning it to `SUBMITTED`.
   */
  async submitBankTransferProof(input: {
    storeId: string;
    invoiceId: string;
    file?: File | null;
    transactionRef?: string | null;
    merchantStance?: string | null;
    notes?: string | null;
    actor?: { userId?: string; userName?: string };
  }) {
    const invoice = await prisma.storeInvoice.findFirst({
      where: { id: input.invoiceId, storeId: input.storeId },
      include: {
        proofs: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!invoice) {
      throw new Error('Invoice not found for this store.');
    }
    if (invoice.status === 'APPROVED' || invoice.status === 'VOID') {
      throw new Error(`Invoice ${invoice.invoiceNumber} is already ${invoice.status.toLowerCase()}.`);
    }

    const cleanStance = (input.merchantStance ?? input.notes)?.trim() || null;
    const cleanRef = input.transactionRef?.trim() || null;
    const savedFile = input.file
      ? await savePaymentProofFile(input.storeId, input.file)
      : null;

    if (!savedFile && !cleanStance) {
      throw new Error(
        'Please upload a payment screenshot/receipt or enter an explanation.'
      );
    }

    const now = new Date();
    const fallbackPrev = invoice.proofs[0] || null;

    const { createdProof, updatedInvoice } = await prisma.$transaction(async (tx) => {
      const createdProof = await tx.paymentProof.create({
        data: {
          invoiceId: invoice.id,
          storeId: input.storeId,
          proofUrl: savedFile?.proofUrl ?? fallbackPrev?.proofUrl ?? null,
          fileName: savedFile?.fileName ?? fallbackPrev?.fileName ?? null,
          mimeType: savedFile?.mimeType ?? fallbackPrev?.mimeType ?? null,
          fileSize: savedFile?.fileSize ?? fallbackPrev?.fileSize ?? null,
          transactionRef: cleanRef ?? fallbackPrev?.transactionRef ?? null,
          merchantStance: cleanStance,
          notes: cleanStance,
          status: 'SUBMITTED',
        },
      });

      const updatedInvoice = await tx.storeInvoice.update({
        where: { id: invoice.id },
        data: {
          status: 'SUBMITTED',
          paymentMethod: 'BANK_TRANSFER',
          ...(cleanStance ? { merchantStance: cleanStance } : {}),
          submittedAt: now,
        },
        include: {
          plan: { select: { name: true } },
          proofs: { orderBy: { createdAt: 'desc' }, take: 5 },
        },
      });

      return { createdProof, updatedInvoice };
    });

    await auditLogService.log({
      storeId: input.storeId,
      userId: input.actor?.userId || null,
      userName: input.actor?.userName || 'Store Owner',
      action:
        invoice.status === 'OBJECTION'
          ? 'BILLING_INVOICE_RESUBMITTED'
          : 'BILLING_INVOICE_SUBMITTED',
      entityType: 'StoreInvoice',
      entityId: invoice.id,
      details: {
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        proofId: createdProof.id,
        transactionRef: createdProof.transactionRef,
        merchantStance: cleanStance,
        proofUrl: createdProof.proofUrl,
      },
    });

    return { proof: createdProof, invoice: updatedInvoice };
  },

  /**
   * SuperAdmin review for an Invoice in the unified queue:
   * - APPROVE: marks invoice APPROVED + paidAt = now, approves proofs, restores store if suspended due to OVERDUE/FREE expiry.
   * - OBJECTION: sets invoice status = OBJECTION with `objectionReason`, records objection on latest proof, writes AuditLog.
   */
  async reviewInvoice(input: {
    invoiceId: string;
    action: 'APPROVE' | 'OBJECTION';
    objectionReason?: string | null;
    actor: { userId: string; userName: string };
  }) {
    const invoice = await prisma.storeInvoice.findUnique({
      where: { id: input.invoiceId },
      include: {
        store: true,
        plan: true,
        proofs: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });

    if (!invoice) throw new Error('Invoice not found.');
    if (invoice.status === 'APPROVED' || invoice.status === 'VOID') {
      throw new Error(`Invoice ${invoice.invoiceNumber} is already ${invoice.status.toLowerCase()}.`);
    }

    const now = new Date();

    if (input.action === 'OBJECTION') {
      const reason =
        input.objectionReason?.trim() || 'Objection raised by Platform Admin.';

      const updatedInvoice = await prisma.$transaction(async (tx) => {
        const nextInv = await tx.storeInvoice.update({
          where: { id: invoice.id },
          data: {
            status: 'OBJECTION',
            objectionReason: reason,
            reviewedById: input.actor.userId,
            reviewedAt: now,
          },
        });

        if (invoice.proofs[0]) {
          await tx.paymentProof.update({
            where: { id: invoice.proofs[0].id },
            data: {
              status: 'OBJECTION',
              objectionReason: reason,
              rejectionReason: reason,
              reviewedById: input.actor.userId,
              reviewedAt: now,
            },
          });
        }

        return nextInv;
      });

      await auditLogService.log({
        storeId: invoice.storeId,
        userId: input.actor.userId,
        userName: input.actor.userName,
        action: 'PLATFORM_INVOICE_OBJECTION',
        entityType: 'StoreInvoice',
        entityId: invoice.id,
        details: {
          invoiceNumber: invoice.invoiceNumber,
          objectionReason: reason,
        },
      });

      return updatedInvoice;
    }

    // APPROVE path
    const targetPlanId = invoice.planId || invoice.store.pendingPlanId || invoice.store.planId;
    const targetPlan = targetPlanId
      ? await prisma.plan.findUnique({ where: { id: targetPlanId } })
      : null;

    const updatedInvoice = await prisma.$transaction(async (tx) => {
      const paidAmount =
        invoice.totalAmount > 0 ? invoice.totalAmount : invoice.amountDue;

      const nextInv = await tx.storeInvoice.update({
        where: { id: invoice.id },
        data: {
          status: 'APPROVED',
          amountPaid: paidAmount,
          paidAt: now,
          objectionReason: null,
          reviewedById: input.actor.userId,
          reviewedAt: now,
        },
      });

      await tx.paymentProof.updateMany({
        where: { invoiceId: invoice.id, status: { not: 'APPROVED' } },
        data: {
          status: 'APPROVED',
          rejectionReason: null,
          reviewedById: input.actor.userId,
          reviewedAt: now,
        },
      });

      const remainingOverdue = await tx.storeInvoice.count({
        where: {
          storeId: invoice.storeId,
          id: { not: invoice.id },
          status: 'OVERDUE',
        },
      });

      const nextStoreData: Prisma.StoreUpdateInput = {
        pendingPlanId: null,
        subscriptionStatus: remainingOverdue > 0 ? 'PAST_DUE' : 'ACTIVE',
        preferredPaymentMethod: invoice.paymentMethod || 'BANK_TRANSFER',
      };

      if (invoice.store.pendingPlanId && targetPlan) {
        nextStoreData.plan = { connect: { id: targetPlan.id } };
        nextStoreData.planTier = inferPlanTierFromSlugOrName(
          targetPlan.slug,
          targetPlan.billingType
        );
        nextStoreData.currentPeriodStart = invoice.periodStart;
        nextStoreData.currentPeriodEnd = invoice.periodEnd;
        if (targetPlan.billingType !== 'FREE') {
          nextStoreData.trialEndsAt = null;
        }
      }

      if (
        remainingOverdue === 0 &&
        (invoice.store.suspensionReason === 'FREE_PLAN_EXPIRED' ||
          invoice.store.suspensionReason === 'OVERDUE_INVOICE' ||
          invoice.store.subscriptionStatus === 'EXPIRED' ||
          invoice.store.subscriptionStatus === 'PAST_DUE')
      ) {
        nextStoreData.isSuspended = false;
        nextStoreData.suspensionReason = null;
      }

      await tx.store.update({
        where: { id: invoice.storeId },
        data: nextStoreData,
      });

      return nextInv;
    });

    await auditLogService.log({
      storeId: invoice.storeId,
      userId: input.actor.userId,
      userName: input.actor.userName,
      action: 'PLATFORM_INVOICE_APPROVED',
      entityType: 'StoreInvoice',
      entityId: invoice.id,
      details: {
        invoiceNumber: invoice.invoiceNumber,
        approvedAmount: updatedInvoice.amountPaid,
        planId: targetPlan?.id || null,
        planName: targetPlan?.name || null,
      },
    });

    return updatedInvoice;
  },

  /**
   * Backwards-compatible wrapper for proof-ID review calls; delegates cleanly to `reviewInvoice`.
   */
  async reviewPaymentProof(input: {
    proofId: string;
    action: 'APPROVE' | 'REJECT' | 'OBJECTION';
    rejectionReason?: string | null;
    actor: { userId: string; userName: string };
  }) {
    const proof = await prisma.paymentProof.findUnique({
      where: { id: input.proofId },
      select: { invoiceId: true },
    });
    if (!proof) throw new Error('Payment proof not found.');

    return this.reviewInvoice({
      invoiceId: proof.invoiceId,
      action: input.action === 'APPROVE' ? 'APPROVE' : 'OBJECTION',
      objectionReason: input.rejectionReason,
      actor: input.actor,
    });
  },

  /**
   * Processes Creem webhook deliveries securely with raw signature verification & DB deduplication.
   */
  async handleCreemWebhook(rawBody: string, signatureHeader: string | null) {
    const config = getCreemConfig();
    if (!config.webhookSecret) {
      throw new Error('CREEM_WEBHOOK_SECRET is not configured on the server.');
    }

    const isValidSig = verifyCreemSignature(
      rawBody,
      signatureHeader,
      config.webhookSecret
    );
    if (!isValidSig) {
      throw new Error('Invalid Creem webhook signature.');
    }

    const rawPayload = JSON.parse(rawBody);
    const normalized = normalizeCreemWebhookEvent(rawPayload);
    const eventId =
      normalized.externalEventId ||
      `${normalized.eventType}:${normalized.checkoutId || normalized.subscriptionId || Date.now()}`;

    // Idempotency / Deduplication check
    const existingEvent = await prisma.webhookEvent.findUnique({
      where: { externalEventId: eventId },
    });

    if (existingEvent && existingEvent.status === 'PROCESSED') {
      return { deduplicated: true, eventId, eventType: normalized.eventType };
    }

    const webhookRecord = existingEvent
      ? existingEvent
      : await prisma.webhookEvent.create({
          data: {
            provider: 'CREEM',
            externalEventId: eventId,
            eventType: normalized.eventType || 'unknown',
            status: 'RECEIVED',
          },
        });

    try {
      const now = new Date();

      // Resolve Store and/or Invoice
      const invoice = normalized.invoiceId
        ? await prisma.storeInvoice.findUnique({ where: { id: normalized.invoiceId } })
        : normalized.checkoutId
          ? await prisma.storeInvoice.findFirst({
              where: { creemCheckoutId: normalized.checkoutId },
            })
          : null;

      let store = normalized.storeId
        ? await prisma.store.findUnique({ where: { id: normalized.storeId } })
        : invoice
          ? await prisma.store.findUnique({ where: { id: invoice.storeId } })
          : normalized.subscriptionId
            ? await prisma.store.findFirst({
                where: { creemSubscriptionId: normalized.subscriptionId },
              })
            : null;

      if (!store && normalized.customerId) {
        store = await prisma.store.findFirst({
          where: { creemCustomerId: normalized.customerId },
        });
      }

      const plan = normalized.planId
        ? await prisma.plan.findUnique({ where: { id: normalized.planId } })
        : invoice?.planId
          ? await prisma.plan.findUnique({ where: { id: invoice.planId } })
          : normalized.productId
            ? await prisma.plan.findFirst({
                where: { creemProductId: normalized.productId },
              })
            : null;

      if (
        normalized.eventType === 'checkout.completed' ||
        normalized.eventType === 'subscription.active' ||
        normalized.eventType === 'subscription.paid'
      ) {
        if (invoice && invoice.status !== 'APPROVED') {
          const paidAmt =
            invoice.totalAmount > 0 ? invoice.totalAmount : invoice.amountDue;
          await prisma.storeInvoice.update({
            where: { id: invoice.id },
            data: {
              status: 'APPROVED',
              paymentMethod: 'CREEM_CARD',
              amountPaid: paidAmt,
              paidAt: now,
              objectionReason: null,
              creemCheckoutId: normalized.checkoutId || invoice.creemCheckoutId,
              creemSubscriptionId:
                normalized.subscriptionId || invoice.creemSubscriptionId,
            },
          });
        }

        if (store) {
          const updateData: Prisma.StoreUpdateInput = {
            subscriptionStatus: 'ACTIVE',
            pendingPlanId: null,
            preferredPaymentMethod: 'CREEM_CARD',
            ...(normalized.customerId ? { creemCustomerId: normalized.customerId } : {}),
            ...(normalized.subscriptionId
              ? { creemSubscriptionId: normalized.subscriptionId }
              : {}),
            ...(normalized.periodStart
              ? { currentPeriodStart: normalized.periodStart }
              : { currentPeriodStart: now }),
            ...(normalized.periodEnd
              ? { currentPeriodEnd: normalized.periodEnd }
              : { currentPeriodEnd: addCalendarMonths(now, 1) }),
          };

          if (plan) {
            updateData.plan = { connect: { id: plan.id } };
            updateData.planTier = inferPlanTierFromSlugOrName(
              plan.slug,
              plan.billingType
            );
            if (plan.billingType !== 'FREE') {
              updateData.trialEndsAt = null;
            }
          }

          if (
            store.suspensionReason === 'FREE_PLAN_EXPIRED' ||
            store.suspensionReason === 'OVERDUE_INVOICE' ||
            store.subscriptionStatus === 'EXPIRED' ||
            store.subscriptionStatus === 'PAST_DUE'
          ) {
            updateData.isSuspended = false;
            updateData.suspensionReason = null;
          }

          await prisma.store.update({
            where: { id: store.id },
            data: updateData,
          });

          await auditLogService.log({
            storeId: store.id,
            userName: 'Creem Webhook',
            action: `CREEM_${normalized.eventType.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
            entityType: 'Store',
            entityId: store.id,
            details: {
              eventId,
              invoiceId: invoice?.id || null,
              planId: plan?.id || null,
              creemSubscriptionId: normalized.subscriptionId,
            },
          });
        }
      } else if (normalized.eventType === 'subscription.past_due' && store) {
        await prisma.store.update({
          where: { id: store.id },
          data: {
            subscriptionStatus: 'PAST_DUE',
            ...(normalized.subscriptionId
              ? { creemSubscriptionId: normalized.subscriptionId }
              : {}),
          },
        });
      } else if (normalized.eventType === 'subscription.canceled' && store) {
        await prisma.store.update({
          where: { id: store.id },
          data: {
            subscriptionStatus: 'CANCELED',
            ...(normalized.subscriptionId
              ? { creemSubscriptionId: normalized.subscriptionId }
              : {}),
          },
        });
      } else if (normalized.eventType === 'subscription.expired' && store) {
        await prisma.store.update({
          where: { id: store.id },
          data: {
            subscriptionStatus: 'EXPIRED',
            ...(normalized.subscriptionId
              ? { creemSubscriptionId: normalized.subscriptionId }
              : {}),
          },
        });
      }

      await prisma.webhookEvent.update({
        where: { id: webhookRecord.id },
        data: {
          status: 'PROCESSED',
          processedAt: now,
          errorMessage: null,
        },
      });

      return {
        deduplicated: false,
        eventId,
        eventType: normalized.eventType,
        storeId: store?.id || null,
        invoiceId: invoice?.id || null,
      };
    } catch (err: any) {
      await prisma.webhookEvent.update({
        where: { id: webhookRecord.id },
        data: {
          status: 'FAILED',
          errorMessage: err?.message || 'Webhook processing error',
        },
      });
      throw err;
    }
  },

  async syncStorePeriodInvoices(storeId?: string) {
    return generateInvoicesForExpiredPeriods(storeId, new Date());
  },

  async runScheduledBillingCron() {
    return runBillingCron(new Date());
  },
};

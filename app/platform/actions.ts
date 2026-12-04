'use server';

import { revalidatePath } from 'next/cache';
import { requirePlatformAdmin } from '@/lib/auth/session';
import { platformService } from '@/services/platformService';
import {
  billingService,
  generateMonthlyInvoiceForStore,
  getPreviousMonthPeriod,
  InvoiceStatus,
  runMonthlyBillingCycle,
} from '@/lib/billing';

export async function toggleStoreSuspensionAction(input: {
  storeId: string;
  isSuspended: boolean;
  reason?: string;
}) {
  const admin = await requirePlatformAdmin();
  const updated = await platformService.toggleStoreSuspension(
    input.storeId,
    Boolean(input.isSuspended),
    { userId: admin.id, userName: admin.name },
    input.reason
  );

  revalidatePath('/platform');
  revalidatePath('/platform/stores');
  revalidatePath('/platform/trials');
  revalidatePath(`/platform/stores/${input.storeId}`);
  revalidatePath('/admin');
  revalidatePath('/');

  return updated;
}

export async function updateStoreSubscriptionAction(input: {
  storeId: string;
  planId?: string | null;
  planTier?: string;
  subscriptionStatus?: string;
  trialEndsAt?: string | null;
  extendDays?: number;
  clearTrialEndsAt?: boolean;
}) {
  const admin = await requirePlatformAdmin();

  if (input.planId) {
    await billingService.assignPlanToStore(input.storeId, input.planId, {
      subscriptionStatus: input.subscriptionStatus,
      actor: { userId: admin.id, userName: admin.name },
    });
  }

  const updated = await platformService.updateStoreSubscription(
    input.storeId,
    {
      planId: input.planId === null ? null : undefined,
      planTier: input.planTier,
      subscriptionStatus: input.subscriptionStatus,
      trialEndsAt: input.trialEndsAt,
      extendDays: input.extendDays,
      clearTrialEndsAt: input.clearTrialEndsAt,
    },
    { userId: admin.id, userName: admin.name }
  );

  revalidatePath('/platform');
  revalidatePath('/platform/stores');
  revalidatePath('/platform/trials');
  revalidatePath(`/platform/stores/${input.storeId}`);
  revalidatePath('/admin');
  revalidatePath('/');

  return updated;
}

export async function generateStoreInvoiceAction(input: {
  storeId: string;
  periodStart?: string;
  periodEnd?: string;
}) {
  const admin = await requirePlatformAdmin();
  const defaults = getPreviousMonthPeriod();
  const periodStart = input.periodStart ? new Date(input.periodStart) : defaults.periodStart;
  const periodEnd = input.periodEnd ? new Date(input.periodEnd) : defaults.periodEnd;

  const result = await generateMonthlyInvoiceForStore(
    input.storeId,
    periodStart,
    periodEnd,
    { actor: { userId: admin.id, userName: admin.name } }
  );

  revalidatePath(`/platform/stores/${input.storeId}`);
  revalidatePath('/platform/trials');
  revalidatePath('/platform');

  return result;
}

export async function updateInvoiceStatusAction(input: {
  invoiceId: string;
  storeId: string;
  status: InvoiceStatus;
}) {
  const admin = await requirePlatformAdmin();
  const updated = await billingService.updateInvoiceStatus(input.invoiceId, input.status, {
    userId: admin.id,
    userName: admin.name,
  });

  revalidatePath(`/platform/stores/${input.storeId}`);
  revalidatePath('/platform/trials');
  revalidatePath('/platform');
  revalidatePath('/admin');

  return updated;
}

export async function runMonthlyBillingAction(input?: {
  periodStart?: string;
  periodEnd?: string;
}) {
  const admin = await requirePlatformAdmin();
  const defaults = getPreviousMonthPeriod();
  const periodStart = input?.periodStart ? new Date(input.periodStart) : defaults.periodStart;
  const periodEnd = input?.periodEnd ? new Date(input.periodEnd) : defaults.periodEnd;

  const result = await runMonthlyBillingCycle({
    periodStart,
    periodEnd,
    actor: { userId: admin.id, userName: admin.name },
  });

  revalidatePath('/platform');
  revalidatePath('/platform/trials');
  revalidatePath('/platform/stores');

  return result;
}

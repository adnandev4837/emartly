import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { requireStoreAccess } from '@/lib/auth/session';
import { billingService, filterPlansForStore, serializePlan } from '@/lib/billing';
import { getStoreAccessForStoreId } from '@/lib/stores/storeAccess';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { admin, storeId } = await requireStoreAccess(undefined, undefined, {
      allowBlockedStore: true,
    });

    await billingService.syncStorePeriodInvoices(storeId).catch(() => {});

    const [{ store, access }, plans, invoices, paymentConfig] = await Promise.all([
      getStoreAccessForStoreId(storeId),
      billingService.listPlans({ activeOnly: true }),
      prisma.storeInvoice.findMany({
        where: { storeId },
        include: {
          plan: { select: { name: true, slug: true } },
          proofs: {
            orderBy: { createdAt: 'desc' },
            take: 3,
          },
        },
        orderBy: [{ periodEnd: 'desc' }, { createdAt: 'desc' }],
        take: 25,
      }),
      billingService.getPaymentConfig(),
    ]);

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    const visiblePlans = filterPlansForStore(
      plans,
      store,
      access.isTrialExpired ||
        access.reason === 'EXPIRED' ||
        store.suspensionReason === 'FREE_PLAN_EXPIRED'
    );

    return NextResponse.json({
      success: true,
      store,
      access,
      memberRole: admin.memberRole,
      plans: visiblePlans.map(serializePlan),
      invoices,
      paymentConfig,
    });
  } catch (error: any) {
    const msg = error?.message || 'Unauthorized';
    const status = msg === 'Unauthorized' ? 401 : 403;
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function POST(request: Request) {
  try {
    const { admin, storeId } = await requireStoreAccess(undefined, undefined, {
      allowBlockedStore: true,
    });

    const body = await request.json();
    const planId = body.planId ? String(body.planId) : '';
    if (!planId) {
      return NextResponse.json({ error: 'planId is required.' }, { status: 400 });
    }

    const { store, access } = await getStoreAccessForStoreId(storeId);
    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    if (store.isSuspended && store.suspensionReason !== 'FREE_PLAN_EXPIRED') {
      return NextResponse.json(
        { error: 'Suspended stores cannot modify billing plans. Contact platform support.' },
        { status: 403 }
      );
    }

    // Do not allow bypassing PAST_DUE overdue invoices simply by switching plan
    if (access.hasOverdueInvoice) {
      return NextResponse.json(
        { error: 'Please settle your overdue invoice before switching plans.' },
        { status: 403 }
      );
    }

    const targetPlan = await prisma.plan.findUnique({
      where: { id: planId },
      select: { id: true, billingType: true },
    });
    if (!targetPlan) {
      return NextResponse.json({ error: 'Selected plan not found.' }, { status: 404 });
    }

    if (targetPlan.billingType === 'FIXED_MONTHLY') {
      return NextResponse.json(
        {
          error:
            'Fixed Monthly plans must complete checkout via Creem Card or Bank Transfer (/api/admin/billing/checkout).',
        },
        { status: 400 }
      );
    }

    let updated;
    if (targetPlan.billingType === 'PAY_AS_YOU_GO') {
      const result = await billingService.initiatePlanPayment({
        storeId,
        planId,
        paymentMethod: 'BANK_TRANSFER',
        originUrl: 'https://localhost',
        customerEmail: admin.email,
        actor: { userId: admin.id, userName: admin.name },
      });
      if (result.mode !== 'PAY_AS_YOU_GO_ACTIVATED') {
        throw new Error('Unexpected checkout mode for Pay-As-You-Go plan.');
      }
      updated = result.store;
    } else {
      updated = await billingService.assignPlanToStore(storeId, planId, {
        actor: { userId: admin.id, userName: admin.name },
        allowPlatformOverride: false,
      });
    }

    const refreshedPlans = await billingService.listPlans({ activeOnly: true });
    const filteredPlans = filterPlansForStore(refreshedPlans, updated, false);

    return NextResponse.json({
      success: true,
      store: {
        id: updated.id,
        planId: updated.planId,
        planTier: updated.planTier,
        subscriptionStatus: updated.subscriptionStatus,
        trialEndsAt: updated.trialEndsAt,
        hasUsedFreePlan: updated.hasUsedFreePlan,
        isSuspended: updated.isSuspended,
        suspensionReason: updated.suspensionReason,
        plan: updated.plan ? serializePlan(updated.plan) : null,
      },
      plans: filteredPlans.map(serializePlan),
    });
  } catch (error: any) {
    const msg = error?.message || 'Failed to update store plan';
    const status = msg === 'Unauthorized' ? 401 : msg.includes('Forbidden') ? 403 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}

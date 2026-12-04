import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import {
  generateMonthlyInvoiceForStore,
  getPreviousMonthPeriod,
  runMonthlyBillingCycle,
  syncOverdueInvoicesAndStoreStatus,
} from '@/lib/billing';

export const dynamic = 'force-dynamic';

/**
 * Triggers monthly invoice generation & overdue grace-period sync.
 * Authorized for either an authenticated Platform Super Admin OR a valid `CRON_SECRET` Bearer token.
 */
export async function POST(request: Request) {
  let actor: { userId?: string; userName?: string } = { userName: 'Billing Cron' };

  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');
  const isCronAuthorized = Boolean(
    cronSecret && authHeader && authHeader === `Bearer ${cronSecret}`
  );

  if (!isCronAuthorized) {
    const { admin, errorResponse } = await requirePlatformAdminAuth();
    if (errorResponse) return errorResponse;
    actor = { userId: admin.id, userName: admin.name };
  }

  try {
    const body = await request.json().catch(() => ({}));
    const defaultPeriod = getPreviousMonthPeriod();

    const periodStart = body.periodStart
      ? new Date(body.periodStart)
      : defaultPeriod.periodStart;
    const periodEnd = body.periodEnd
      ? new Date(body.periodEnd)
      : defaultPeriod.periodEnd;

    if (Number.isNaN(periodStart.getTime()) || Number.isNaN(periodEnd.getTime())) {
      return NextResponse.json({ error: 'Invalid billing period dates.' }, { status: 400 });
    }

    if (body.mode === 'sync_overdue') {
      const syncResult = await syncOverdueInvoicesAndStoreStatus(
        body.storeId || undefined
      );
      return NextResponse.json({ success: true, ...syncResult });
    }

    if (body.storeId) {
      const result = await generateMonthlyInvoiceForStore(
        body.storeId,
        periodStart,
        periodEnd,
        { actor }
      );
      return NextResponse.json({
        success: true,
        ...result,
      });
    }

    const cycleResult = await runMonthlyBillingCycle({
      periodStart,
      periodEnd,
      actor,
    });

    return NextResponse.json({
      success: true,
      ...cycleResult,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Billing cycle failed' },
      { status: 400 }
    );
  }
}

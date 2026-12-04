import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import { platformService } from '@/services/platformService';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ storeId: string }> }
) {
  const { errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const { storeId } = await context.params;
    const detail = await platformService.getStoreDetail(storeId);
    if (!detail) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      ...detail,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to load store details' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ storeId: string }> }
) {
  const { admin, errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const { storeId } = await context.params;
    const body = await request.json();

    if (typeof body.isSuspended === 'boolean') {
      await platformService.toggleStoreSuspension(
        storeId,
        body.isSuspended,
        { userId: admin.id, userName: admin.name },
        body.reason
      );
    }

    if (
      body.planId !== undefined ||
      body.planTier !== undefined ||
      body.subscriptionStatus !== undefined ||
      body.trialEndsAt !== undefined ||
      body.extendDays !== undefined ||
      body.clearTrialEndsAt !== undefined
    ) {
      await platformService.updateStoreSubscription(
        storeId,
        {
          planId: body.planId,
          planTier: body.planTier,
          subscriptionStatus: body.subscriptionStatus,
          trialEndsAt: body.trialEndsAt,
          extendDays:
            body.extendDays !== undefined ? Number(body.extendDays) : undefined,
          clearTrialEndsAt: Boolean(body.clearTrialEndsAt),
        },
        { userId: admin.id, userName: admin.name }
      );
    }

    const updated = await platformService.getStoreDetail(storeId);
    if (!updated) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      ...updated,
    });
  } catch (error: any) {
    const status = error.message === 'Store not found' ? 404 : 400;
    return NextResponse.json(
      { error: error.message || 'Failed to update store' },
      { status }
    );
  }
}

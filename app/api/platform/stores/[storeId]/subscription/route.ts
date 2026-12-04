import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import { platformService } from '@/services/platformService';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ storeId: string }> }
) {
  const { admin, errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const { storeId } = await context.params;
    const body = await request.json();

    const updated = await platformService.updateStoreSubscription(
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

    return NextResponse.json({
      success: true,
      store: updated,
    });
  } catch (error: any) {
    const status = error.message === 'Store not found' ? 404 : 400;
    return NextResponse.json(
      { error: error.message || 'Failed to update store subscription' },
      { status }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ storeId: string }> }
) {
  return PATCH(request, context);
}

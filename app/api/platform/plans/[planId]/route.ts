import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import { billingService, serializePlan } from '@/lib/billing';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ planId: string }> }
) {
  const { admin, errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const { planId } = await context.params;
    const body = await request.json();
    const updated = await billingService.updatePlan(planId, body, {
      userId: admin.id,
      userName: admin.name,
    });

    return NextResponse.json({
      success: true,
      plan: serializePlan(updated),
    });
  } catch (error: any) {
    const status = error.message === 'Plan not found' ? 404 : 400;
    return NextResponse.json(
      { error: error.message || 'Failed to update plan' },
      { status }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ planId: string }> }
) {
  const { errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const { planId } = await context.params;
    await billingService.deletePlan(planId);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete plan' },
      { status: 400 }
    );
  }
}

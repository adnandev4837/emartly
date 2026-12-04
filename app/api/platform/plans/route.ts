import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import { billingService, serializePlan } from '@/lib/billing';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const plans = await billingService.listPlans();
    return NextResponse.json({
      success: true,
      plans: plans.map((p) => ({
        ...serializePlan(p),
        _count: p._count,
      })),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to list plans' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { admin, errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const created = await billingService.createPlan(body, {
      userId: admin.id,
      userName: admin.name,
    });

    return NextResponse.json(
      {
        success: true,
        plan: serializePlan(created),
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to create plan' },
      { status: 400 }
    );
  }
}

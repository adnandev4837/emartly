import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import { platformService } from '@/services/platformService';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ storeId: string }> }
) {
  const { admin, errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const { storeId } = await context.params;
    const body = await request.json();

    if (typeof body.isSuspended !== 'boolean') {
      return NextResponse.json(
        { error: 'isSuspended boolean is required.' },
        { status: 400 }
      );
    }

    const updated = await platformService.toggleStoreSuspension(
      storeId,
      body.isSuspended,
      { userId: admin.id, userName: admin.name },
      body.reason
    );

    return NextResponse.json({
      success: true,
      store: updated,
    });
  } catch (error: any) {
    const status = error.message === 'Store not found' ? 404 : 400;
    return NextResponse.json(
      { error: error.message || 'Failed to toggle store suspension' },
      { status }
    );
  }
}

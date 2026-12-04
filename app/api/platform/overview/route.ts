import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import { platformService } from '@/services/platformService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || undefined;
    const status = searchParams.get('status') || undefined;
    const planTier = searchParams.get('planTier') || undefined;

    const [metrics, stores] = await Promise.all([
      platformService.getPlatformMetrics(),
      platformService.listStores({ search, status, planTier }),
    ]);

    return NextResponse.json({
      success: true,
      metrics,
      stores,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to load platform overview' },
      { status: 500 }
    );
  }
}

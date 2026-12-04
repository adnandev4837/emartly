import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import { platformService } from '@/services/platformService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const stores = await platformService.listStores({
      search: searchParams.get('search') || undefined,
      status: searchParams.get('status') || undefined,
      planTier: searchParams.get('planTier') || undefined,
      suspended: searchParams.get('suspended') || undefined,
    });

    return NextResponse.json({
      success: true,
      stores,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch stores' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import { getPlatformAuditLogs } from '@/lib/platformAuditLogs';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const pageParam = parseInt(searchParams.get('page') || '1', 10);
    const pageSizeParam = parseInt(searchParams.get('pageSize') || '25', 10);

    const result = await getPlatformAuditLogs({
      search: searchParams.get('search') || undefined,
      storeId: searchParams.get('storeId') || undefined,
      action: searchParams.get('action') || undefined,
      entityType: searchParams.get('entityType') || undefined,
      dateFrom: searchParams.get('dateFrom') || undefined,
      dateTo: searchParams.get('dateTo') || undefined,
      page: Number.isFinite(pageParam) ? pageParam : 1,
      pageSize: Number.isFinite(pageSizeParam) ? pageSizeParam : 25,
    });

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch platform audit logs' },
      { status: 500 }
    );
  }
}

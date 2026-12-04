import { NextResponse } from 'next/server';
import { CustomerAnalyticsService } from '@/services/CustomerAnalyticsService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const analytics = await CustomerAnalyticsService.getAnalyticsSummary(auth.storeId);
    return NextResponse.json(analytics);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch customer analytics' }, { status: 500 });
  }
}

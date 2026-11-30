import { NextResponse } from 'next/server';
import { CustomerAnalyticsService } from '@/services/CustomerAnalyticsService';
import { getAdminSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const analytics = await CustomerAnalyticsService.getAnalyticsSummary();
    return NextResponse.json(analytics);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch customer analytics' }, { status: 500 });
  }
}

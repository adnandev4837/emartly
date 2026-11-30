import { NextResponse } from 'next/server';
import { CustomerBulkService } from '@/services/CustomerBulkService';
import { getAdminSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const actorName = admin.name || admin.email || 'Admin';

    const result = await CustomerBulkService.executeBulkAction(body, actorName);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error executing bulk customer action:', error);
    return NextResponse.json({ error: error.message || 'Bulk action failed' }, { status: 500 });
  }
}

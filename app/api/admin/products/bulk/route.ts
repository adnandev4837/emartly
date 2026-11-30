import { NextResponse } from 'next/server';
import { ProductBulkUpdateService } from '@/services/ProductBulkUpdateService';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const actorName = admin.name || admin.email || 'Admin';

    const result = await ProductBulkUpdateService.executeBulkAction(body, actorName);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error executing bulk product action:', error);
    return NextResponse.json({ error: error.message || 'Bulk action failed' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { CustomerBulkService } from '@/services/CustomerBulkService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { admin, storeId } = auth;

    const body = await request.json();
    const actorName = admin.name || admin.email || 'Admin';

    const result = await CustomerBulkService.executeBulkAction(storeId, body, actorName);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error executing bulk customer action:', error);
    return NextResponse.json({ error: error.message || 'Bulk action failed' }, { status: 500 });
  }
}

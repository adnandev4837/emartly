import { NextResponse } from 'next/server';
import { ProductBulkUpdateService } from '@/services/ProductBulkUpdateService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { admin, storeId } = auth;

    const body = await request.json();
    const actorName = admin.name || admin.email || 'Admin';

    const result = await ProductBulkUpdateService.executeBulkAction(storeId, body, actorName);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error executing bulk product action:', error);
    return NextResponse.json({ error: error.message || 'Bulk action failed' }, { status: 500 });
  }
}

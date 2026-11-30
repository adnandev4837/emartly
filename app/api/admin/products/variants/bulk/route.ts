import { NextResponse } from 'next/server';
import { ProductBulkUpdateService } from '@/services/ProductBulkUpdateService';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const items = Array.isArray(body) ? body : body.items;

    if (!Array.isArray(items)) {
      return NextResponse.json({ error: 'Invalid items array' }, { status: 400 });
    }

    const result = await ProductBulkUpdateService.updateVariants(items);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error updating variants in bulk:', error);
    return NextResponse.json({ error: error.message || 'Variant update failed' }, { status: 500 });
  }
}

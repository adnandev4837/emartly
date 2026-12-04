import { NextResponse } from 'next/server';
import { CustomerTagService } from '@/services/CustomerTagService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const tags = await CustomerTagService.getAllTags(auth.storeId);
    return NextResponse.json(tags);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch tags' }, { status: 500 });
  }
}

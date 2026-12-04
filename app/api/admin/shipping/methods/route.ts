import { NextResponse } from 'next/server';
import { shippingService } from '@/services/shippingService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    if (!body.zoneId || !body.name || body.price === undefined) {
      return NextResponse.json({ error: 'Zone ID, name, and price are required' }, { status: 400 });
    }

    const method = await shippingService.createMethod(auth.storeId, body);
    return NextResponse.json({ success: true, method });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create method' }, { status: 500 });
  }
}

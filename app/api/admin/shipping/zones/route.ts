import { NextResponse } from 'next/server';
import { shippingService } from '@/services/shippingService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function GET() {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const zones = await shippingService.getAllZones(auth.storeId);
    return NextResponse.json(zones);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch zones' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    if (!body.name || !body.locations) {
      return NextResponse.json({ error: 'Name and locations are required' }, { status: 400 });
    }

    const zone = await shippingService.createZone(auth.storeId, body);
    return NextResponse.json({ success: true, zone });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create zone' }, { status: 400 });
  }
}

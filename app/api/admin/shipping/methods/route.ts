import { NextResponse } from 'next/server';
import { shippingService } from '@/services/shippingService';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    if (!body.zoneId || !body.name || body.price === undefined) {
      return NextResponse.json({ error: 'Zone ID, name, and price are required' }, { status: 400 });
    }

    const method = await shippingService.createMethod(body);
    return NextResponse.json({ success: true, method });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create method' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { shippingService } from '@/services/shippingService';
import { getAdminSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const zones = await shippingService.getAllZones();
    return NextResponse.json(zones);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch zones' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    if (!body.name || !body.locations) {
      return NextResponse.json({ error: 'Name and locations are required' }, { status: 400 });
    }

    const zone = await shippingService.createZone(body);
    return NextResponse.json({ success: true, zone });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create zone' }, { status: 400 });
  }
}

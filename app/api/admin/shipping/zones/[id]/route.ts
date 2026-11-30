import { NextResponse } from 'next/server';
import { shippingService } from '@/services/shippingService';
import { getAdminSession } from '@/lib/auth/session';

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const updated = await shippingService.updateZone(params.id, body);
    return NextResponse.json({ success: true, zone: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update zone' }, { status: 400 });
  }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await shippingService.deleteZone(params.id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete zone' }, { status: 500 });
  }
}

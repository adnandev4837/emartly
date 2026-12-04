import { NextResponse } from 'next/server';
import { shippingService } from '@/services/shippingService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const updated = await shippingService.updateZone(auth.storeId, params.id, body);
    return NextResponse.json({ success: true, zone: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update zone' }, { status: 400 });
  }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    await shippingService.deleteZone(auth.storeId, params.id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete zone' }, { status: 500 });
  }
}

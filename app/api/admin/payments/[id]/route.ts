import { NextResponse } from 'next/server';
import { paymentService } from '@/services/paymentService';
import { getAdminSession } from '@/lib/auth/session';

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const updated = await paymentService.updateMethod(params.id, body);
    return NextResponse.json({ success: true, method: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update payment method' }, { status: 500 });
  }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await paymentService.deleteMethod(params.id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete payment method' }, { status: 500 });
  }
}

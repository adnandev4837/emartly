import { NextResponse } from 'next/server';
import { orderService } from '@/services/orderService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const order = await orderService.getById(auth.storeId, params.id);
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    return NextResponse.json(order);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch order' }, { status: 500 });
  }
}

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { storeId } = auth;

    const body = await request.json();

    if (body.action === 'FULFILL') {
      const result = await orderService.fulfillOrder(storeId, params.id, {
        trackingCompany: body.trackingCompany,
        trackingNumber: body.trackingNumber,
        trackingUrl: body.trackingUrl,
      });
      return NextResponse.json({ success: true, ...result });
    }

    if (body.action === 'REFUND') {
      const result = await orderService.processRefund(storeId, params.id, {
        amount: body.amount,
        reason: body.reason || 'Customer requested return',
      });
      return NextResponse.json({ success: true, ...result });
    }

    if (body.status) {
      await orderService.updateOrderStatus(storeId, params.id, body.status);
    }
    if (body.financialStatus) {
      await orderService.updateFinancialStatus(storeId, params.id, body.financialStatus);
    }
    if (body.internalNotes !== undefined) {
      await orderService.updateInternalNotes(storeId, params.id, body.internalNotes);
    }

    const updated = await orderService.getById(storeId, params.id);
    return NextResponse.json({ success: true, order: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update order' }, { status: 500 });
  }
}

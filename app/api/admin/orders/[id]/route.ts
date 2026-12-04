import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { orderService } from '@/services/orderService';
import { getAdminSession } from '@/lib/auth/session';

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const order = await orderService.getById(params.id);
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    return NextResponse.json(order);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch order' }, { status: 500 });
  }
}

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();

    if (body.action === 'FULFILL') {
      const result = await orderService.fulfillOrder(params.id, {
        trackingCompany: body.trackingCompany,
        trackingNumber: body.trackingNumber,
        trackingUrl: body.trackingUrl,
      });
      return NextResponse.json({ success: true, ...result });
    }

    if (body.action === 'REFUND') {
      const result = await orderService.processRefund(params.id, {
        amount: body.amount,
        reason: body.reason || 'Customer requested return',
      });
      return NextResponse.json({ success: true, ...result });
    }

    if (body.status) {
      await orderService.updateOrderStatus(params.id, body.status);
    }
    if (body.financialStatus) {
      await orderService.updateFinancialStatus(params.id, body.financialStatus);
    }
    if (body.fulfillmentStatus) {
      await prisma.order.update({
        where: { id: params.id },
        data: { fulfillmentStatus: body.fulfillmentStatus },
      });
    }
    if (body.internalNotes !== undefined) {
      await orderService.updateInternalNotes(params.id, body.internalNotes);
    }

    const updated = await orderService.getById(params.id);
    return NextResponse.json({ success: true, order: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update order' }, { status: 500 });
  }
}

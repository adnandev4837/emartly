import { NextResponse } from 'next/server';
import { orderService } from '@/services/orderService';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const orderNumber = searchParams.get('orderNumber');
    if (!orderNumber) {
      return NextResponse.json({ error: 'orderNumber is required' }, { status: 400 });
    }

    const storeId = await resolveStorefrontStoreId({
      storeId: searchParams.get('storeId'),
      storeSlug: searchParams.get('storeSlug'),
    });

    const order = await orderService.getByOrderNumber(storeId, orderNumber);
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Lookup failed' }, { status: 500 });
  }
}

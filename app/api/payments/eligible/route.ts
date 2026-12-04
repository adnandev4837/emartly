import { NextResponse } from 'next/server';
import { paymentService } from '@/services/paymentService';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const countryCode = body.countryCode || 'US';
    const orderAmount = Number(body.orderAmount) || 0;
    const storeId = await resolveStorefrontStoreId({
      storeId: body.storeId,
      storeSlug: body.storeSlug,
    });

    const methods = await paymentService.getEligiblePaymentMethods(storeId, {
      countryCode,
      orderAmount,
    });

    return NextResponse.json({ success: true, methods });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to determine payments' }, { status: 400 });
  }
}

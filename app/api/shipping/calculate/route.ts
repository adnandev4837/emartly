import { NextResponse } from 'next/server';
import { shippingService } from '@/services/shippingService';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const countryCode = body.countryCode || 'US';
    const subtotal = Number(body.subtotal) || 0;
    const storeId = await resolveStorefrontStoreId({
      storeId: body.storeId,
      storeSlug: body.storeSlug,
    });

    const methods = await shippingService.getEligibleShippingMethods(storeId, {
      countryCode,
      subtotal,
    });

    return NextResponse.json({ success: true, methods });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Calculation failed' }, { status: 400 });
  }
}

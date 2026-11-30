import { NextResponse } from 'next/server';
import { shippingService } from '@/services/shippingService';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const countryCode = body.countryCode || 'US';
    const subtotal = Number(body.subtotal) || 0;

    const methods = await shippingService.getEligibleShippingMethods({
      countryCode,
      subtotal,
    });

    return NextResponse.json({ success: true, methods });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Calculation failed' }, { status: 400 });
  }
}

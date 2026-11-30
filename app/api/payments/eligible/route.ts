import { NextResponse } from 'next/server';
import { paymentService } from '@/services/paymentService';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const countryCode = body.countryCode || 'US';
    const orderAmount = Number(body.orderAmount) || 0;

    const methods = await paymentService.getEligiblePaymentMethods({
      countryCode,
      orderAmount,
    });

    return NextResponse.json({ success: true, methods });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to determine payments' }, { status: 400 });
  }
}

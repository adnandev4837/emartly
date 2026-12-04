import { NextResponse } from 'next/server';
import { billingService } from '@/lib/billing';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('creem-signature');

    if (!signature) {
      return NextResponse.json(
        { error: 'Missing creem-signature header.' },
        { status: 400 }
      );
    }

    const result = await billingService.handleCreemWebhook(rawBody, signature);
    return NextResponse.json({ received: true, ...result }, { status: 200 });
  } catch (error: any) {
    const msg = error?.message || 'Webhook processing failed';
    const isAuthOrSig =
      msg.toLowerCase().includes('signature') ||
      msg.toLowerCase().includes('secret');
    return NextResponse.json(
      { error: msg },
      { status: isAuthOrSig ? 400 : 500 }
    );
  }
}

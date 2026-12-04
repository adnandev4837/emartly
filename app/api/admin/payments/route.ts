import { NextResponse } from 'next/server';
import { paymentService } from '@/services/paymentService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function GET() {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const methods = await paymentService.getAllMethods(auth.storeId);
    return NextResponse.json(methods);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch payment methods' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    if (!body.name || !body.type) {
      return NextResponse.json({ error: 'Name and type are required' }, { status: 400 });
    }

    const method = await paymentService.createMethod(auth.storeId, body);
    return NextResponse.json({ success: true, method });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create payment method' }, { status: 500 });
  }
}

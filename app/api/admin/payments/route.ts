import { NextResponse } from 'next/server';
import { paymentService } from '@/services/paymentService';
import { getAdminSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const methods = await paymentService.getAllMethods();
    return NextResponse.json(methods);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch payment methods' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    if (!body.name || !body.type) {
      return NextResponse.json({ error: 'Name and type are required' }, { status: 400 });
    }

    const method = await paymentService.createMethod(body);
    return NextResponse.json({ success: true, method });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create payment method' }, { status: 500 });
  }
}

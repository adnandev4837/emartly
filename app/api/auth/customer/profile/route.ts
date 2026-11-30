import { NextResponse } from 'next/server';
import { getCustomerSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const customer = await getCustomerSession();
    if (!customer) {
      return NextResponse.json({ customer: null });
    }

    return NextResponse.json({
      customer: {
        id: customer.id,
        email: customer.email,
        firstName: customer.firstName,
        lastName: customer.lastName,
        phone: customer.phone,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ customer: null });
  }
}

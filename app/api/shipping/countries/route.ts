import { NextResponse } from 'next/server';
import { shippingService } from '@/services/shippingService';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const countries = await shippingService.getActiveShippingCountries();
    return NextResponse.json({ success: true, countries });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch shipping countries' },
      { status: 500 }
    );
  }
}

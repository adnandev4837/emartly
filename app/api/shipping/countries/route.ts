import { NextResponse } from 'next/server';
import { shippingService } from '@/services/shippingService';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const storeId = await resolveStorefrontStoreId();
    const countries = await shippingService.getActiveShippingCountries(storeId);
    return NextResponse.json({ success: true, countries });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch shipping countries' },
      { status: 500 }
    );
  }
}

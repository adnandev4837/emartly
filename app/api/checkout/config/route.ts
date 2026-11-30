import { NextResponse } from 'next/server';
import { checkoutSettingsService } from '@/services/checkoutSettingsService';
import { settingsService } from '@/services/settingsService';
import { shippingService } from '@/services/shippingService';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const [checkoutConfig, storeSettings, shippingCountries] = await Promise.all([
      checkoutSettingsService.getSettings(),
      settingsService.getStoreSettings(),
      shippingService.getActiveShippingCountries(),
    ]);

    return NextResponse.json({
      success: true,
      checkoutConfig,
      storeSettings: {
        storeName: storeSettings.storeName,
        currencySymbol: storeSettings.currencySymbol,
        currency: storeSettings.currency,
        freeShippingThreshold: storeSettings.freeShippingThreshold,
      },
      shippingCountries,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch config' }, { status: 500 });
  }
}

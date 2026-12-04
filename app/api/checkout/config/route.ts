import { NextResponse } from 'next/server';
import { checkoutSettingsService } from '@/services/checkoutSettingsService';
import { settingsService } from '@/services/settingsService';
import { shippingService } from '@/services/shippingService';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import { getStoreAccessForStoreId } from '@/lib/stores/storeAccess';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const storeId = await resolveStorefrontStoreId();
    const { access } = await getStoreAccessForStoreId(storeId);
    if (!access.allowed) {
      return NextResponse.json({ error: access.message, code: access.reason }, { status: 403 });
    }
    const [checkoutConfig, storeSettings, shippingCountries] = await Promise.all([
      checkoutSettingsService.getSettings(storeId),
      settingsService.getStoreSettings(storeId),
      shippingService.getActiveShippingCountries(storeId),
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

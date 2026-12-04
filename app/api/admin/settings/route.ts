import { NextResponse } from 'next/server';
import { settingsService } from '@/services/settingsService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function GET() {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const settings = await settingsService.getStoreSettings(auth.storeId);
    return NextResponse.json(settings);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    if (typeof body.storeName === 'string') {
      body.storeName = body.storeName.trim().slice(0, 30);
    }
    const updated = await settingsService.updateStoreSettings(auth.storeId, body);

    return NextResponse.json({ success: true, settings: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update settings' }, { status: 500 });
  }
}

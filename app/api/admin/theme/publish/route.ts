import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const { themeId, versionName, notes } = await request.json();
    if (!themeId) {
      return NextResponse.json({ error: 'themeId is required' }, { status: 400 });
    }

    const version = await themeService.publishTheme(auth.storeId, themeId, versionName, notes);
    return NextResponse.json({ success: true, version });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to publish theme' }, { status: 500 });
  }
}

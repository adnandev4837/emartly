import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const { themeId, name, pageType, handle, cloneFromId } = await request.json();
    if (!themeId || !name || !pageType) {
      return NextResponse.json({ error: 'themeId, name, and pageType are required' }, { status: 400 });
    }

    const cleanHandle = (handle || name).toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const template = await themeService.createTemplate(auth.storeId, themeId, {
      name,
      pageType,
      handle: cleanHandle,
      cloneFromId,
    });

    return NextResponse.json({ success: true, template });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create template' }, { status: 500 });
  }
}

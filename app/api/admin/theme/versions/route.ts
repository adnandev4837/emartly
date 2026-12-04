import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const { themeId, versionId } = await request.json();
    if (!themeId || !versionId) {
      return NextResponse.json({ error: 'themeId and versionId are required' }, { status: 400 });
    }

    const result = await themeService.restoreVersion(auth.storeId, themeId, versionId);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to restore theme version' }, { status: 500 });
  }
}

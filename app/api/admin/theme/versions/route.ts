import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { themeId, versionId } = await request.json();
    if (!themeId || !versionId) {
      return NextResponse.json({ error: 'themeId and versionId are required' }, { status: 400 });
    }

    const result = await themeService.restoreVersion(themeId, versionId);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to restore theme version' }, { status: 500 });
  }
}

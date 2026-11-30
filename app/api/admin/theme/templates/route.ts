import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { themeId, name, pageType, handle, cloneFromId } = await request.json();
    if (!themeId || !name || !pageType) {
      return NextResponse.json({ error: 'themeId, name, and pageType are required' }, { status: 400 });
    }

    const cleanHandle = (handle || name).toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const template = await themeService.createTemplate(themeId, {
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

import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { themeId, versionName, notes } = await request.json();
    if (!themeId) {
      return NextResponse.json({ error: 'themeId is required' }, { status: 400 });
    }

    const version = await themeService.publishTheme(themeId, versionName, notes);
    return NextResponse.json({ success: true, version });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to publish theme' }, { status: 500 });
  }
}

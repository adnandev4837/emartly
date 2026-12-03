import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { SECTION_REGISTRY } from '@/services/themeRegistry';
import { getAdminSession } from '@/lib/auth/session';

export async function GET(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const templateHandle = searchParams.get('template') || 'index';
    const themeId = searchParams.get('themeId') || undefined;

    const fullData = await themeService.getFullThemeData(templateHandle, themeId);
    return NextResponse.json({
      ...fullData,
      registry: SECTION_REGISTRY,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch theme' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { themeId, settings } = await request.json();
    if (!themeId || !settings) {
      return NextResponse.json({ error: 'themeId and settings are required' }, { status: 400 });
    }

    await themeService.updateSettings(themeId, settings);
    const updatedTheme = await themeService.getFullThemeData();

    return NextResponse.json({
      success: true,
      theme: updatedTheme,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update theme' }, { status: 500 });
  }
}

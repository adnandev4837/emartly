import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { SECTION_REGISTRY } from '@/services/themeRegistry';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function GET(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const { searchParams } = new URL(request.url);
    const templateHandle = searchParams.get('template') || 'index';
    const themeId = searchParams.get('themeId') || undefined;

    const fullData = await themeService.getFullThemeData(auth.storeId, templateHandle, themeId);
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
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const { themeId, settings } = await request.json();
    if (!themeId || !settings) {
      return NextResponse.json({ error: 'themeId and settings are required' }, { status: 400 });
    }

    await themeService.updateSettings(auth.storeId, themeId, settings);
    const updatedTheme = await themeService.getFullThemeData(auth.storeId, 'index', themeId);

    return NextResponse.json({
      success: true,
      theme: updatedTheme,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update theme' }, { status: 500 });
  }
}

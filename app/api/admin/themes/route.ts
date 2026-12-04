import { NextResponse } from 'next/server';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { themeService, THEME_PRESETS } from '@/services/themeService';

export async function GET() {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const themes = await themeService.listThemes(auth.storeId);
    return NextResponse.json({ themes, presets: THEME_PRESETS });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch themes' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const { name, presetKey, duplicateFromId } = body;

    const theme = duplicateFromId
      ? await themeService.duplicateTheme(auth.storeId, duplicateFromId, name)
      : await themeService.createThemeFromPreset(auth.storeId, name || '', presetKey || 'dawn');

    return NextResponse.json({ success: true, theme }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to create theme' },
      { status: 500 }
    );
  }
}

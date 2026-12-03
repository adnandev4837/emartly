import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth/session';
import { themeService, THEME_PRESETS } from '@/services/themeService';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const themes = await themeService.listThemes();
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
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, presetKey, duplicateFromId } = body;

    const theme = duplicateFromId
      ? await themeService.duplicateTheme(duplicateFromId, name)
      : await themeService.createThemeFromPreset(name || '', presetKey || 'dawn');

    return NextResponse.json({ success: true, theme }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to create theme' },
      { status: 500 }
    );
  }
}

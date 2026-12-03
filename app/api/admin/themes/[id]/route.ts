import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth/session';
import { themeService } from '@/services/themeService';

export async function PATCH(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name } = await request.json();
    if (!name || !String(name).trim()) {
      return NextResponse.json({ error: 'Theme name is required' }, { status: 400 });
    }

    const theme = await themeService.renameTheme(params.id, String(name));
    return NextResponse.json({ success: true, theme });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to rename theme' },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await themeService.deleteTheme(params.id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete theme' },
      { status: 400 }
    );
  }
}

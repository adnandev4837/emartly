import { NextResponse } from 'next/server';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { themeService } from '@/services/themeService';

export async function PATCH(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const { name } = await request.json();
    if (!name || !String(name).trim()) {
      return NextResponse.json({ error: 'Theme name is required' }, { status: 400 });
    }

    const theme = await themeService.renameTheme(auth.storeId, params.id, String(name));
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
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    await themeService.deleteTheme(auth.storeId, params.id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete theme' },
      { status: 400 }
    );
  }
}

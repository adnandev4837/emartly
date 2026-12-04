import { NextResponse } from 'next/server';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { themeService } from '@/services/themeService';

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const { themeData, name } = body;

    if (!themeData) {
      return NextResponse.json({ error: 'Theme data is required' }, { status: 400 });
    }

    const theme = await themeService.importTheme(auth.storeId, themeData, name);
    return NextResponse.json({ success: true, theme }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to import theme' },
      { status: 400 }
    );
  }
}

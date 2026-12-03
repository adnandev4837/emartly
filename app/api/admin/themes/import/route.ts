import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth/session';
import { themeService } from '@/services/themeService';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { themeData, name } = body;

    if (!themeData) {
      return NextResponse.json({ error: 'Theme data is required' }, { status: 400 });
    }

    const theme = await themeService.importTheme(themeData, name);
    return NextResponse.json({ success: true, theme }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to import theme' },
      { status: 400 }
    );
  }
}

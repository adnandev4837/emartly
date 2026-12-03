import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth/session';
import { themeService } from '@/services/themeService';

export async function POST(_request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const version = await themeService.activateTheme(params.id);
    return NextResponse.json({ success: true, version });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to publish theme' },
      { status: 500 }
    );
  }
}

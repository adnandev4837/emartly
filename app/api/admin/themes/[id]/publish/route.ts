import { NextResponse } from 'next/server';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { themeService } from '@/services/themeService';

export async function POST(_request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const version = await themeService.activateTheme(auth.storeId, params.id);
    return NextResponse.json({ success: true, version });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to publish theme' },
      { status: 500 }
    );
  }
}

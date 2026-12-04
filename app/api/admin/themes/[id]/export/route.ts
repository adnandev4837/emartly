import { NextResponse } from 'next/server';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { themeService } from '@/services/themeService';

export async function GET(_request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const bundle = await themeService.exportTheme(auth.storeId, params.id);
    const slug = bundle.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'theme';

    return new NextResponse(JSON.stringify(bundle, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${slug}-theme.json"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to export theme' },
      { status: 500 }
    );
  }
}

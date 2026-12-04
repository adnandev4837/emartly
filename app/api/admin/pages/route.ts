import { NextResponse } from 'next/server';
import { settingsService } from '@/services/settingsService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function GET() {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const pages = await settingsService.getPages(auth.storeId);
    return NextResponse.json(pages);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch pages' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    if (!body.title || !body.content) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 });
    }

    const page = await settingsService.createPage(auth.storeId, body);
    return NextResponse.json({ success: true, page });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create page' }, { status: 500 });
  }
}

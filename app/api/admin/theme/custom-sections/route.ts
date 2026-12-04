import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    if (!body.name || !body.handle) {
      return NextResponse.json({ error: 'name and handle are required' }, { status: 400 });
    }

    const saved = await themeService.saveCustomSectionTemplate(auth.storeId, body);
    return NextResponse.json({ success: true, customSection: saved });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to save custom section' }, { status: 500 });
  }
}

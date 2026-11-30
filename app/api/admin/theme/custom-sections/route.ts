import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    if (!body.name || !body.handle) {
      return NextResponse.json({ error: 'name and handle are required' }, { status: 400 });
    }

    const saved = await themeService.saveCustomSectionTemplate(body);
    return NextResponse.json({ success: true, customSection: saved });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to save custom section' }, { status: 500 });
  }
}

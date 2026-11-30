import { NextResponse } from 'next/server';
import { settingsService } from '@/services/settingsService';
import { getAdminSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const pages = await settingsService.getPages();
    return NextResponse.json(pages);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch pages' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    if (!body.title || !body.content) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 });
    }

    const page = await settingsService.createPage(body);
    return NextResponse.json({ success: true, page });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create page' }, { status: 500 });
  }
}

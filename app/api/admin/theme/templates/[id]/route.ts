import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { newName } = await request.json();
    const duplicated = await themeService.duplicateTemplate(params.id, newName);

    return NextResponse.json({ success: true, template: duplicated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to duplicate template' }, { status: 500 });
  }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await themeService.deleteTemplate(params.id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete template' }, { status: 500 });
  }
}

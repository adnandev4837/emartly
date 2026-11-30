import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { getAdminSession } from '@/lib/auth/session';

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await themeService.deleteCustomSectionTemplate(params.id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete custom section' }, { status: 500 });
  }
}

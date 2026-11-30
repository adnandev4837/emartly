import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { themeId, templateId, sectionType, initialBlocks, initialSettings } = await request.json();
    if (!themeId || !sectionType) {
      return NextResponse.json({ error: 'themeId and sectionType are required' }, { status: 400 });
    }

    let targetTemplateId = templateId;
    if (!targetTemplateId) {
      const full = await themeService.getFullThemeData();
      targetTemplateId = full.activeTemplateId;
    }

    const newSection = await themeService.addSection(
      themeId,
      targetTemplateId,
      sectionType,
      initialBlocks,
      initialSettings
    );
    return NextResponse.json({ success: true, section: newSection });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to add section' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { orderedIds } = await request.json();
    if (!orderedIds || !Array.isArray(orderedIds)) {
      return NextResponse.json({ error: 'orderedIds array is required' }, { status: 400 });
    }

    await themeService.reorderSections(orderedIds);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to reorder sections' }, { status: 500 });
  }
}

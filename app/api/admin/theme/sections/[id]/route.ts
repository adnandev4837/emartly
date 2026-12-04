import { NextResponse } from 'next/server';
import { themeService } from '@/services/themeService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const updated = await themeService.updateSection(auth.storeId, params.id, body);

    return NextResponse.json({ success: true, section: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update section' }, { status: 500 });
  }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    await themeService.deleteSection(auth.storeId, params.id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete section' }, { status: 500 });
  }
}

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const duplicated = await themeService.duplicateSection(auth.storeId, params.id);
    return NextResponse.json({ success: true, section: duplicated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to duplicate section' }, { status: 500 });
  }
}

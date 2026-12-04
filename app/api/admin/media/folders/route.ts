import { NextResponse } from 'next/server';
import { settingsService } from '@/services/settingsService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function GET() {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const folders = await settingsService.getMediaFolders(auth.storeId);
    return NextResponse.json(folders);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch folders' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) {
      return NextResponse.json({ error: 'Folder name is required' }, { status: 400 });
    }

    const folder = await settingsService.createMediaFolder(auth.storeId, name);
    return NextResponse.json({ success: true, folder });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create folder' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const id = typeof body.id === 'string' ? body.id.trim() : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!id || !name) {
      return NextResponse.json({ error: 'Folder id and name are required' }, { status: 400 });
    }

    const folder = await settingsService.renameMediaFolder(auth.storeId, id, name);
    return NextResponse.json({ success: true, folder });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to rename folder' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Folder id is required' }, { status: 400 });

    await settingsService.deleteMediaFolder(auth.storeId, id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete folder' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { settingsService } from '@/services/settingsService';
import { getAdminSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const folders = await settingsService.getMediaFolders();
    return NextResponse.json(folders);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch folders' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) {
      return NextResponse.json({ error: 'Folder name is required' }, { status: 400 });
    }

    const folder = await settingsService.createMediaFolder(name);
    return NextResponse.json({ success: true, folder });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create folder' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const id = typeof body.id === 'string' ? body.id.trim() : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!id || !name) {
      return NextResponse.json({ error: 'Folder id and name are required' }, { status: 400 });
    }

    const folder = await settingsService.renameMediaFolder(id, name);
    return NextResponse.json({ success: true, folder });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to rename folder' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Folder id is required' }, { status: 400 });

    await settingsService.deleteMediaFolder(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete folder' }, { status: 500 });
  }
}

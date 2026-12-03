import { NextResponse } from 'next/server';
import { settingsService } from '@/services/settingsService';
import { getAdminSession } from '@/lib/auth/session';
import fs from 'fs/promises';
import path from 'path';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const media = await settingsService.getMedia();
    return NextResponse.json(media);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch media' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const contentType = request.headers.get('content-type') || '';

    // Handle JSON URL creation
    if (contentType.includes('application/json')) {
      const body = await request.json();
      if (!body.fileUrl) {
        return NextResponse.json({ error: 'fileUrl is required' }, { status: 400 });
      }

      const media = await settingsService.createMedia({
        fileName: body.fileName || path.basename(body.fileUrl) || 'image.jpg',
        fileUrl: body.fileUrl,
        fileType: body.fileType || 'image',
        altText: body.altText || body.fileName,
        folderId: body.folderId || null,
      });

      return NextResponse.json({ success: true, media });
    }

    // Handle multipart form data file upload
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File;
      if (!file) {
        return NextResponse.json({ error: 'File is required' }, { status: 400 });
      }

      // Max 20MB limit
      if (file.size > 20 * 1024 * 1024) {
        return NextResponse.json({ error: 'File size exceeds maximum allowed 20MB' }, { status: 400 });
      }

      // Supported formats
      const allowedMimes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'image/svg+xml',
        'image/gif',
        'video/mp4',
        'video/webm',
      ];
      if (file.type && !allowedMimes.includes(file.type)) {
        return NextResponse.json({ error: 'Invalid file format. Supported: JPG, PNG, WEBP, SVG, GIF, MP4' }, { status: 400 });
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const timestamp = Date.now();
      const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const filename = `${timestamp}-${safeName}`;
      const uploadDir = path.join(process.cwd(), 'public', 'uploads');

      await fs.mkdir(uploadDir, { recursive: true });
      await fs.writeFile(path.join(uploadDir, filename), buffer);

      const fileUrl = `/uploads/${filename}`;
      const folderIdValue = formData.get('folderId');
      const folderId =
        typeof folderIdValue === 'string' && folderIdValue.trim() ? folderIdValue.trim() : null;

      const media = await settingsService.createMedia({
        fileName: file.name,
        fileUrl,
        fileType: file.type.startsWith('video') ? 'video' : 'image',
        fileSize: file.size,
        mimeType: file.type,
        altText: file.name,
        folderId,
      });

      return NextResponse.json({ success: true, media });
    }

    return NextResponse.json({ error: 'Unsupported Content-Type' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to upload media' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const ids: string[] = Array.isArray(body.ids) ? body.ids : body.id ? [body.id] : [];
    if (ids.length === 0) {
      return NextResponse.json({ error: 'Media id(s) required' }, { status: 400 });
    }

    const folderId = body.folderId ? String(body.folderId) : null;
    await settingsService.moveMediaToFolder(ids, folderId);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to move media' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    await settingsService.deleteMedia(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete media' }, { status: 500 });
  }
}

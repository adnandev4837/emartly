import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const definitions = await prisma.metafieldDefinition.findMany({
      orderBy: { createdAt: 'asc' },
    });
    return NextResponse.json({ definitions });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to load metafields' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const title = (body?.title || '').trim();
    const rawKey = (body?.key || title)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const type = (body?.type || 'single_line_text_field').trim();

    if (!title || !rawKey) {
      return NextResponse.json({ error: 'Title and key are required' }, { status: 400 });
    }

    const definition = await prisma.metafieldDefinition.upsert({
      where: { key: rawKey },
      create: { title, key: rawKey, type },
      update: { title, type },
    });

    return NextResponse.json({ success: true, definition });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to save metafield' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const id = (searchParams.get('id') || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'Metafield definition id is required' }, { status: 400 });
    }

    const existing = await prisma.metafieldDefinition.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Metafield definition not found' }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.productMetafield.deleteMany({
        where: {
          key: existing.key,
          namespace: { not: 'product_data' },
        },
      }),
      prisma.metafieldDefinition.delete({ where: { id } }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete metafield' },
      { status: 500 }
    );
  }
}

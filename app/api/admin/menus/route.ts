import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

function slugifyHandle(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { storeId } = auth;

    const body = await request.json();
    const title = String(body.title || '').trim();
    if (!title) {
      return NextResponse.json({ error: 'Menu title is required' }, { status: 400 });
    }

    const baseHandle = slugifyHandle(body.handle || title) || `menu-${Date.now()}`;
    let handle = baseHandle;
    let suffix = 1;
    while (await prisma.menu.findUnique({ where: { storeId_handle: { storeId, handle } } })) {
      handle = `${baseHandle}-${suffix++}`;
    }

    const menu = await prisma.menu.create({
      data: { storeId, title, handle },
      include: { items: true },
    });

    return NextResponse.json({ success: true, menu });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create menu' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { storeId } = auth;

    const body = await request.json();
    const id = String(body.id || '').trim();
    const title = String(body.title || '').trim();
    if (!id || !title) {
      return NextResponse.json({ error: 'Menu id and title are required' }, { status: 400 });
    }

    const existing = await prisma.menu.findFirst({ where: { id, storeId } });
    if (!existing) return NextResponse.json({ error: 'Menu not found' }, { status: 404 });

    const handle = slugifyHandle(body.handle || title);
    const updated = await prisma.menu.update({
      where: { id },
      data: {
        title,
        ...(handle ? { handle } : {}),
      },
      include: { items: { orderBy: { position: 'asc' } } },
    });

    return NextResponse.json({ success: true, menu: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update menu' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { storeId } = auth;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Menu id is required' }, { status: 400 });

    const menu = await prisma.menu.findFirst({ where: { id, storeId } });
    if (!menu) return NextResponse.json({ error: 'Menu not found' }, { status: 404 });
    if (menu.handle === 'main-menu') {
      return NextResponse.json({ error: 'Main Menu cannot be deleted' }, { status: 400 });
    }

    const totalMenus = await prisma.menu.count({ where: { storeId } });
    if (totalMenus <= 1) {
      return NextResponse.json({ error: 'At least one menu must remain' }, { status: 400 });
    }

    await prisma.menu.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete menu' }, { status: 500 });
  }
}

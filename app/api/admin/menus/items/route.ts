import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { settingsService } from '@/services/settingsService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    if (!body.menuId || !body.title || !body.url) {
      return NextResponse.json({ error: 'menuId, title, and url are required' }, { status: 400 });
    }

    const item = await settingsService.createMenuItem(auth.storeId, body);
    return NextResponse.json({ success: true, item });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create menu item' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ error: 'Item id is required' }, { status: 400 });
    }

    const updated = await settingsService.updateMenuItem(auth.storeId, body.id, {
      title: body.title,
      url: body.url,
      position: body.position,
    });
    return NextResponse.json({ success: true, item: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update menu item' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Item id is required' }, { status: 400 });

    const item = await prisma.menuItem.findFirst({ where: { id, menu: { storeId: auth.storeId } } });
    if (!item) return NextResponse.json({ error: 'Menu item not found' }, { status: 404 });
    if (item.url === '/') {
      return NextResponse.json({ error: 'The Home (/) menu item cannot be deleted' }, { status: 400 });
    }

    await settingsService.deleteMenuItem(auth.storeId, id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete menu item' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const itemIds = Array.isArray(body.itemIds) ? body.itemIds : [];
    if (itemIds.length === 0) {
      return NextResponse.json({ error: 'itemIds array is required' }, { status: 400 });
    }

    const ownedItems = await prisma.menuItem.findMany({
      where: { id: { in: itemIds }, menu: { storeId: auth.storeId } },
      select: { id: true },
    });
    const ownedSet = new Set(ownedItems.map((i) => i.id));
    const safeIds = itemIds.filter((id: string) => ownedSet.has(id));

    await prisma.$transaction(
      safeIds.map((id: string, index: number) =>
        prisma.menuItem.update({
          where: { id },
          data: { position: index },
        })
      )
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to reorder menu items' }, { status: 500 });
  }
}

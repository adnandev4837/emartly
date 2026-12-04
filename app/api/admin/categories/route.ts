import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { slugify } from '@/lib/utilities';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { storeId } = auth;

    const categories = await prisma.category.findMany({
      where: { storeId },
      orderBy: { name: 'asc' },
      include: {
        children: {
          orderBy: { name: 'asc' },
        },
      },
    });

    return NextResponse.json(categories);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch categories' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { storeId } = auth;

    const body = await request.json();
    const { name, parentId } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    if (parentId) {
      const parent = await prisma.category.findFirst({
        where: { id: parentId, storeId },
        select: { id: true },
      });
      if (!parent) {
        return NextResponse.json({ error: 'Parent category not found in this store' }, { status: 400 });
      }
    }

    const baseSlug = slugify(name);
    let handle = baseSlug;
    let count = 1;
    while (await prisma.category.findUnique({ where: { storeId_handle: { storeId, handle } } })) {
      handle = `${baseSlug}-${count++}`;
    }

    const category = await prisma.category.create({
      data: {
        storeId,
        name: name.trim(),
        handle,
        parentId: parentId || null,
      },
    });

    return NextResponse.json({ success: true, category });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create category' }, { status: 500 });
  }
}

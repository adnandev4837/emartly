import { NextResponse } from 'next/server';
import { prisma } from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const rows = await prisma.product.findMany({
      select: { vendor: true, tags: true },
    });

    const vendorSet = new Set<string>();
    const tagSet = new Set<string>();
    for (const r of rows) {
      const v = (r.vendor || '').trim();
      if (v) vendorSet.add(v);
      if (r.tags) {
        for (const t of r.tags.split(',')) {
          const trimmed = t.trim();
          if (trimmed) tagSet.add(trimmed);
        }
      }
    }

    const vendors = Array.from(vendorSet).sort((a, b) => a.localeCompare(b));
    const tags = Array.from(tagSet).sort((a, b) => a.localeCompare(b));

    const defs = await prisma.metafieldDefinition.findMany({
      select: { key: true, type: true, title: true },
      orderBy: { createdAt: 'asc' },
    });

    const metafields = defs.map((d) => ({
      key: d.key,
      type: d.type,
      title: d.title,
    }));

    return NextResponse.json({ vendors, tags, metafields });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch vendors' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const metafieldKey = (searchParams.get('metafieldKey') || '').trim();
    if (metafieldKey) {
      await prisma.productMetafield.deleteMany({
        where: {
          key: metafieldKey,
          namespace: { not: 'product_data' },
        },
      });
      return NextResponse.json({ success: true });
    }

    const name = (searchParams.get('name') || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'Vendor name or metafieldKey is required' }, { status: 400 });
    }

    await prisma.product.updateMany({
      where: { vendor: name },
      data: { vendor: null },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to remove vendor' },
      { status: 500 }
    );
  }
}

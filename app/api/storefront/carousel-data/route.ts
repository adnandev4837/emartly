import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sourceType = searchParams.get('sourceType') || 'products';
    const collectionHandle = searchParams.get('collectionHandle') || 'all';
    const limit = Math.min(24, Math.max(1, parseInt(searchParams.get('limit') || '8', 10)));
    const storeId = await resolveStorefrontStoreId({
      storeId: searchParams.get('storeId'),
      storeSlug: searchParams.get('storeSlug'),
    });

    if (sourceType === 'collections') {
      const collections = await prisma.collection.findMany({
        where: { storeId, status: 'ACTIVE' },
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          _count: {
            select: { products: true },
          },
        },
      });

      const formatted = collections.map((c) => ({
        id: c.id,
        type: 'collection',
        title: c.title,
        heading: c.title,
        handle: c.handle,
        description: c.description || `${c._count?.products || 0} Curated Objects`,
        image: c.image || 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80',
        imageUrl: c.image || 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80',
        buttonText: 'Explore Collection',
        buttonLink: `/collections/${c.handle}`,
        count: c._count?.products || 0,
      }));

      return NextResponse.json({ success: true, items: formatted });
    }

    // Default or 'products' source type
    let products: any[] = [];

    if (collectionHandle && collectionHandle !== 'all') {
      const collection = await prisma.collection.findUnique({
        where: {
          storeId_handle: {
            storeId,
            handle: collectionHandle,
          },
        },
        include: {
          products: {
            take: limit,
            orderBy: { position: 'asc' },
            include: {
              product: {
                include: {
                  variants: {
                    select: { id: true, price: true, compareAtPrice: true, title: true },
                  },
                  images: {
                    orderBy: { position: 'asc' },
                  },
                },
              },
            },
          },
        },
      });

      products = collection?.products.map((cp) => cp.product) || [];
    }

    // Fallback to all active products in this store if collection not found or 'all' requested
    if (products.length === 0) {
      products = await prisma.product.findMany({
        where: { storeId, status: 'ACTIVE' },
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          variants: {
            select: { id: true, price: true, compareAtPrice: true, title: true },
          },
          images: {
            orderBy: { position: 'asc' },
          },
        },
      });
    }

    const formatted = products.map((p) => {
      const firstVariant = p.variants?.[0] || {};
      const priceVal = Number(firstVariant.price) || 0;
      const compareVal = firstVariant.compareAtPrice ? Number(firstVariant.compareAtPrice) : null;
      const primaryImage =
        p.featuredImage ||
        p.images?.[0]?.url ||
        'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=1000&q=80';

      return {
        id: p.id,
        type: 'product',
        title: p.title,
        heading: p.title,
        handle: p.handle,
        vendor: p.vendor || 'AURA Studio',
        description: p.description ? p.description.replace(/<[^>]*>/g, '').slice(0, 100) : '',
        image: primaryImage,
        imageUrl: primaryImage,
        price: priceVal,
        compareAtPrice: compareVal,
        buttonText: 'View Object',
        buttonLink: `/products/${p.handle}`,
      };
    });

    return NextResponse.json({ success: true, items: formatted });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch carousel items' },
      { status: 500 }
    );
  }
}

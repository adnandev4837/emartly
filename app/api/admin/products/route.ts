import { NextResponse } from 'next/server';
import { productService } from '@/services/productService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { ProductFilterParams } from '@/types/product';

export async function GET(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { storeId } = auth;

    const { searchParams } = new URL(request.url);

    const filterParams: ProductFilterParams = {
      status: searchParams.get('status') || undefined,
      productType: searchParams.get('productType') || undefined,
      vendor: searchParams.get('vendor') || undefined,
      categoryId: searchParams.get('categoryId') || undefined,
      collectionId: searchParams.get('collectionId') || undefined,
      tag: searchParams.get('tag') || undefined,
      stockStatus: (searchParams.get('stockStatus') as any) || undefined,
      search: searchParams.get('search') || undefined,
      sortBy: (searchParams.get('sortBy') as any) || undefined,
      page: searchParams.get('page') ? parseInt(searchParams.get('page')!, 10) : 1,
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 50,
    };

    if (searchParams.has('priceMin')) {
      filterParams.priceMin = parseFloat(searchParams.get('priceMin')!);
    }
    if (searchParams.has('priceMax')) {
      filterParams.priceMax = parseFloat(searchParams.get('priceMax')!);
    }

    const result = await productService.getAll(storeId, filterParams);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { admin, storeId } = auth;

    const body = await request.json();
    if (!body.title || !body.title.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    // A product must either have a base price OR have variants with prices
    if (body.price === undefined && (!body.variants || body.variants.length === 0)) {
      return NextResponse.json({ error: 'Product price or variants are required' }, { status: 400 });
    }

    const actorName = admin.name || admin.email || 'Admin';
    const product = await productService.create(storeId, body, actorName);
    return NextResponse.json({ success: true, product });
  } catch (error: any) {
    console.error('Error creating product:', error);
    return NextResponse.json({ error: error.message || 'Failed to create product' }, { status: 500 });
  }
}

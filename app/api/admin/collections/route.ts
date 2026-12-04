import { NextResponse } from 'next/server';
import { collectionService } from '@/services/collectionService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function GET() {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const collections = await collectionService.getAll(auth.storeId);
    return NextResponse.json(collections);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch collections' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    if (!body.title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const collection = await collectionService.create(auth.storeId, body);
    return NextResponse.json({ success: true, collection });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create collection' }, { status: 500 });
  }
}

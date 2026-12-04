import { NextResponse } from 'next/server';
import { productService } from '@/services/productService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { admin, storeId } = auth;

    let newTitle: string | undefined;
    try {
      const body = await request.json();
      newTitle = body?.title;
    } catch {
      // body optional
    }

    const actorName = admin.name || admin.email || 'Admin';
    const duplicated = await productService.duplicate(storeId, params.id, newTitle, actorName);

    return NextResponse.json({ success: true, product: duplicated });
  } catch (error: any) {
    console.error('Error duplicating product:', error);
    return NextResponse.json({ error: error.message || 'Failed to duplicate product' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { productService } from '@/services/productService';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    let newTitle: string | undefined;
    try {
      const body = await request.json();
      newTitle = body?.title;
    } catch {
      // body optional
    }

    const actorName = admin.name || admin.email || 'Admin';
    const duplicated = await productService.duplicate(params.id, newTitle, actorName);

    return NextResponse.json({ success: true, product: duplicated });
  } catch (error: any) {
    console.error('Error duplicating product:', error);
    return NextResponse.json({ error: error.message || 'Failed to duplicate product' }, { status: 500 });
  }
}

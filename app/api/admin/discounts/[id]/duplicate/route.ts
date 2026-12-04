import { NextResponse } from 'next/server';
import { discountService } from '@/services/discountService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const duplicated = await discountService.duplicate(auth.storeId, params.id);
    return NextResponse.json({ success: true, discount: duplicated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to duplicate discount' },
      { status: 500 }
    );
  }
}

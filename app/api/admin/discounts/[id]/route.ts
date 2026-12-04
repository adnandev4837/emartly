import { NextResponse } from 'next/server';
import { discountService } from '@/services/discountService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { updateDiscountSchema } from '@/lib/validations/discount';

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const discount = await discountService.getById(auth.storeId, params.id);
    if (!discount) {
      return NextResponse.json({ error: 'Discount not found' }, { status: 404 });
    }

    return NextResponse.json(discount);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch discount details' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const parsed = updateDiscountSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Validation error';
      return NextResponse.json({ error: firstError, details: parsed.error.format() }, { status: 400 });
    }

    const updated = await discountService.update(auth.storeId, params.id, parsed.data as any);
    return NextResponse.json({ success: true, discount: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update discount' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    await discountService.delete(auth.storeId, params.id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete discount' },
      { status: 500 }
    );
  }
}

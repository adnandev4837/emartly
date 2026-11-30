import { NextResponse } from 'next/server';
import { discountService } from '@/services/discountService';
import { getAdminSession } from '@/lib/auth/session';
import { updateDiscountSchema } from '@/lib/validations/discount';

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const discount = await discountService.getById(params.id);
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
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = updateDiscountSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Validation error';
      return NextResponse.json({ error: firstError, details: parsed.error.format() }, { status: 400 });
    }

    const updated = await discountService.update(params.id, parsed.data as any);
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
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await discountService.delete(params.id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete discount' },
      { status: 500 }
    );
  }
}

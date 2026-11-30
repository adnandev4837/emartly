import { NextResponse } from 'next/server';
import { discountService } from '@/services/discountService';
import { getAdminSession } from '@/lib/auth/session';
import { createDiscountSchema } from '@/lib/validations/discount';

export async function GET(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || undefined;
    const category = searchParams.get('category') || undefined;
    const method = searchParams.get('method') || undefined;
    const search = searchParams.get('search') || undefined;
    const sortBy = searchParams.get('sortBy') || undefined;
    const sortOrder = (searchParams.get('sortOrder') as 'asc' | 'desc') || undefined;

    const discounts = await discountService.getAll({
      status,
      category,
      method,
      search,
      sortBy,
      sortOrder,
    });

    return NextResponse.json(discounts);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch discounts' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = createDiscountSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Validation error';
      return NextResponse.json({ error: firstError, details: parsed.error.format() }, { status: 400 });
    }

    const discount = await discountService.create(parsed.data as any);
    return NextResponse.json({ success: true, discount });
  } catch (error: any) {
    console.error('Error creating discount:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create discount' },
      { status: 500 }
    );
  }
}

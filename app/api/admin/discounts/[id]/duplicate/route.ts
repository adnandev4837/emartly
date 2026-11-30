import { NextResponse } from 'next/server';
import { discountService } from '@/services/discountService';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const duplicated = await discountService.duplicate(params.id);
    return NextResponse.json({ success: true, discount: duplicated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to duplicate discount' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { CustomerTagService } from '@/services/CustomerTagService';
import { getAdminSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const tags = await CustomerTagService.getAllTags();
    return NextResponse.json(tags);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch tags' }, { status: 500 });
  }
}

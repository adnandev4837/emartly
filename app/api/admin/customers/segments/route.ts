import { NextResponse } from 'next/server';
import { CustomerSegmentService } from '@/services/CustomerSegmentService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const segments = await CustomerSegmentService.getSegments(auth.storeId);
    return NextResponse.json(segments);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch segments' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const { name, description, rule } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Segment name is required' }, { status: 400 });
    }

    const segment = await CustomerSegmentService.createSegment(auth.storeId, name, description, rule || { conjunction: 'AND', conditions: [] });
    return NextResponse.json({ success: true, segment });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create segment' }, { status: 500 });
  }
}

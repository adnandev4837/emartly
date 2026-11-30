import { NextResponse } from 'next/server';
import { CustomerSegmentService } from '@/services/CustomerSegmentService';
import { getAdminSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const segment = await CustomerSegmentService.getSegmentById(params.id);
    if (!segment) return NextResponse.json({ error: 'Segment not found' }, { status: 404 });

    return NextResponse.json(segment);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch segment' }, { status: 500 });
  }
}

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { name, description, rule } = body;

    const updated = await CustomerSegmentService.updateSegment(params.id, name, description, rule);
    return NextResponse.json({ success: true, segment: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update segment' }, { status: 500 });
  }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const result = await CustomerSegmentService.deleteSegment(params.id);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete segment' }, { status: 500 });
  }
}

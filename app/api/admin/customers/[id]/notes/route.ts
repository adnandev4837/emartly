import { NextResponse } from 'next/server';
import { CustomerService } from '@/services/CustomerService';
import { getAdminSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    if (!body.body || !body.body.trim()) {
      return NextResponse.json({ error: 'Note text is required' }, { status: 400 });
    }

    const actorName = admin.name || admin.email || 'Admin';
    const note = await CustomerService.addNote(params.id, body.body, actorName);

    return NextResponse.json({ success: true, note });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to add note' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const noteId = searchParams.get('noteId');
    if (!noteId) return NextResponse.json({ error: 'noteId is required' }, { status: 400 });

    const actorName = admin.name || admin.email || 'Admin';
    const result = await CustomerService.deleteNote(noteId, actorName);

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete note' }, { status: 500 });
  }
}

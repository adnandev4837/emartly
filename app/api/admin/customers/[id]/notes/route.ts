import { NextResponse } from 'next/server';
import { CustomerService } from '@/services/CustomerService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { admin, storeId } = auth;

    const body = await request.json();
    if (!body.body || !body.body.trim()) {
      return NextResponse.json({ error: 'Note text is required' }, { status: 400 });
    }

    const actorName = admin.name || admin.email || 'Admin';
    const note = await CustomerService.addNote(storeId, params.id, body.body, actorName);

    return NextResponse.json({ success: true, note });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to add note' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { admin, storeId } = auth;

    const { searchParams } = new URL(request.url);
    const noteId = searchParams.get('noteId');
    if (!noteId) return NextResponse.json({ error: 'noteId is required' }, { status: 400 });

    const actorName = admin.name || admin.email || 'Admin';
    const result = await CustomerService.deleteNote(storeId, noteId, actorName);

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete note' }, { status: 500 });
  }
}

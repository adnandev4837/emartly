import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import { billingService } from '@/lib/billing';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ invoiceId: string }> }
) {
  const { admin, errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const { invoiceId } = await context.params;
    const body = await request.json();
    const action = String(body.action || '').toUpperCase();

    if (action !== 'APPROVE' && action !== 'OBJECTION') {
      return NextResponse.json(
        { error: 'action must be APPROVE or OBJECTION.' },
        { status: 400 }
      );
    }

    const objectionReason = body.objectionReason
      ? String(body.objectionReason).trim()
      : null;

    if (action === 'OBJECTION' && !objectionReason) {
      return NextResponse.json(
        { error: 'objectionReason is required when raising an objection.' },
        { status: 400 }
      );
    }

    const invoice = await billingService.reviewInvoice({
      invoiceId,
      action: action as 'APPROVE' | 'OBJECTION',
      objectionReason,
      actor: { userId: admin.id, userName: admin.name },
    });

    return NextResponse.json({ success: true, invoice });
  } catch (error: any) {
    const msg = error?.message || 'Failed to review invoice';
    const status = msg.includes('not found') ? 404 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}

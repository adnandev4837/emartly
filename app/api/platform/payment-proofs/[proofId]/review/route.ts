import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import { billingService } from '@/lib/billing';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ proofId: string }> }
) {
  const { admin, errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const { proofId } = await context.params;
    const body = await request.json();
    const action = String(body.action || '').toUpperCase();

    if (action !== 'APPROVE' && action !== 'OBJECTION' && action !== 'REJECT') {
      return NextResponse.json(
        { error: 'action must be APPROVE or OBJECTION.' },
        { status: 400 }
      );
    }

    const updated = await billingService.reviewPaymentProof({
      proofId,
      action: action as 'APPROVE' | 'OBJECTION' | 'REJECT',
      rejectionReason: body.objectionReason
        ? String(body.objectionReason)
        : body.rejectionReason
          ? String(body.rejectionReason)
          : null,
      actor: { userId: admin.id, userName: admin.name },
    });

    return NextResponse.json({ success: true, proof: updated });
  } catch (error: any) {
    const msg = error?.message || 'Failed to review payment proof';
    const status = msg.includes('not found') ? 404 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}

import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import { billingService, INVOICE_STATUSES } from '@/lib/billing';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ invoiceId: string }> }
) {
  const { admin, errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const { invoiceId } = await context.params;
    const body = await request.json();
    const status = String(body.status || '').toUpperCase();

    if (!INVOICE_STATUSES.includes(status as any)) {
      return NextResponse.json(
        { error: `Invalid invoice status "${body.status}".` },
        { status: 400 }
      );
    }

    const updated = await billingService.updateInvoiceStatus(
      invoiceId,
      status as any,
      { userId: admin.id, userName: admin.name },
      body.objectionReason ? String(body.objectionReason) : null
    );

    return NextResponse.json({
      success: true,
      invoice: updated,
    });
  } catch (error: any) {
    const code = error.message === 'Invoice not found' ? 404 : 400;
    return NextResponse.json(
      { error: error.message || 'Failed to update invoice' },
      { status: code }
    );
  }
}

import { NextResponse } from 'next/server';
import { requireStoreAccess } from '@/lib/auth/session';
import { billingService } from '@/lib/billing';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { admin, storeId } = await requireStoreAccess(undefined, undefined, {
      allowBlockedStore: true,
    });

    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(
        { error: 'multipart/form-data is required to submit payment proof.' },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const invoiceId = formData.get('invoiceId');
    const rawFile = formData.get('file');
    const transactionRef = formData.get('transactionRef');
    const merchantStance = formData.get('merchantStance') ?? formData.get('notes');

    if (typeof invoiceId !== 'string' || !invoiceId.trim()) {
      return NextResponse.json({ error: 'invoiceId is required.' }, { status: 400 });
    }

    const file = rawFile instanceof File && rawFile.size > 0 ? rawFile : null;
    const stanceText = typeof merchantStance === 'string' ? merchantStance.trim() : '';

    if (!file && !stanceText) {
      return NextResponse.json(
        { error: 'Please upload a payment screenshot/receipt or enter an explanation.' },
        { status: 400 }
      );
    }

    const result = await billingService.submitBankTransferProof({
      storeId,
      invoiceId: invoiceId.trim(),
      file,
      transactionRef: typeof transactionRef === 'string' ? transactionRef : null,
      merchantStance: stanceText || null,
      actor: { userId: admin.id, userName: admin.name },
    });

    return NextResponse.json(
      { success: true, proof: result.proof, invoice: result.invoice },
      { status: 201 }
    );
  } catch (error: any) {
    const msg = error?.message || 'Failed to submit payment proof';
    const status =
      msg === 'Unauthorized'
        ? 401
        : msg.toLowerCase().includes('forbidden')
          ? 403
          : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}

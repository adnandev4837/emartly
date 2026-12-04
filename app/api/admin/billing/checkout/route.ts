import { NextResponse } from 'next/server';
import { requireStoreAccess } from '@/lib/auth/session';
import { billingService, PAYMENT_METHODS } from '@/lib/billing';

export const dynamic = 'force-dynamic';

function resolveOriginUrl(request: Request): string {
  const envUrl = (process.env.NEXT_PUBLIC_APP_URL || '').trim();
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  try {
    return new URL(request.url).origin;
  } catch {
    return envUrl || 'http://localhost:3000';
  }
}

export async function POST(request: Request) {
  try {
    const { admin, storeId } = await requireStoreAccess(undefined, undefined, {
      allowBlockedStore: true,
    });

    const contentType = request.headers.get('content-type') || '';
    let planId = '';
    let invoiceId = '';
    let paymentMethod = '';
    let proofFile: File | null = null;
    let transactionRef: string | null = null;
    let merchantStance: string | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const rawPlanId = formData.get('planId');
      const rawInvoiceId = formData.get('invoiceId');
      const rawMethod = formData.get('paymentMethod');
      const rawFile = formData.get('file');
      const rawRef = formData.get('transactionRef');
      const rawStance = formData.get('merchantStance') ?? formData.get('notes');

      planId = typeof rawPlanId === 'string' ? rawPlanId.trim() : '';
      invoiceId = typeof rawInvoiceId === 'string' ? rawInvoiceId.trim() : '';
      paymentMethod = typeof rawMethod === 'string' ? rawMethod.trim().toUpperCase() : '';
      proofFile = rawFile instanceof File && rawFile.size > 0 ? rawFile : null;
      transactionRef = typeof rawRef === 'string' ? rawRef : null;
      merchantStance = typeof rawStance === 'string' ? rawStance : null;
    } else {
      const body = await request.json();
      planId = body.planId ? String(body.planId).trim() : '';
      invoiceId = body.invoiceId ? String(body.invoiceId).trim() : '';
      paymentMethod = String(body.paymentMethod || '').trim().toUpperCase();
      transactionRef = body.transactionRef ? String(body.transactionRef) : null;
      merchantStance = body.merchantStance
        ? String(body.merchantStance)
        : body.notes
          ? String(body.notes)
          : null;
    }

    if (!PAYMENT_METHODS.includes(paymentMethod as any)) {
      return NextResponse.json(
        { error: 'paymentMethod must be CREEM_CARD or BANK_TRANSFER.' },
        { status: 400 }
      );
    }

    const originUrl = resolveOriginUrl(request);

    if (invoiceId) {
      if (paymentMethod === 'BANK_TRANSFER' && (proofFile || merchantStance?.trim())) {
        const submission = await billingService.submitBankTransferProof({
          storeId,
          invoiceId,
          file: proofFile,
          transactionRef,
          merchantStance,
          actor: { userId: admin.id, userName: admin.name },
        });
        return NextResponse.json({
          success: true,
          mode: 'BANK_TRANSFER',
          ...submission,
        });
      }

      const result = await billingService.payExistingInvoice({
        storeId,
        invoiceId,
        paymentMethod: paymentMethod as 'CREEM_CARD' | 'BANK_TRANSFER',
        originUrl,
        customerEmail: admin.email,
        actor: { userId: admin.id, userName: admin.name },
      });

      return NextResponse.json({ success: true, ...result });
    }

    if (!planId) {
      return NextResponse.json(
        { error: 'planId or invoiceId is required.' },
        { status: 400 }
      );
    }

    const result = await billingService.initiatePlanPayment({
      storeId,
      planId,
      paymentMethod: paymentMethod as 'CREEM_CARD' | 'BANK_TRANSFER',
      originUrl,
      customerEmail: admin.email,
      proofFile,
      transactionRef,
      merchantStance,
      actor: { userId: admin.id, userName: admin.name },
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    const msg = error?.message || 'Failed to initiate payment';
    const status =
      msg === 'Unauthorized'
        ? 401
        : msg.toLowerCase().includes('forbidden') ||
            msg.toLowerCase().includes('suspended') ||
            msg.toLowerCase().includes('overdue') ||
            msg.toLowerCase().includes('free plan')
          ? 403
          : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}

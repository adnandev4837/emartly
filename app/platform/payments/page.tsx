import React from 'react';
import prisma from '@/lib/database/prisma';
import { guardPlatformPage } from '@/lib/auth/platformGuard';
import PlatformForbiddenView from '@/components/platform/PlatformForbiddenView';
import { billingService } from '@/lib/billing';
import { getCreemConfig } from '@/lib/creem';
import PlatformPaymentsClient, {
  PlatformPaymentInvoiceItem,
} from '@/components/platform/PlatformPaymentsClient';

export const revalidate = 0;

export default async function PlatformPaymentsPage() {
  const { authorized, admin } = await guardPlatformPage('/platform/payments');
  if (!authorized) {
    return <PlatformForbiddenView email={admin.email} />;
  }

  const [paymentConfig, invoices] = await Promise.all([
    billingService.getPaymentConfig(),
    prisma.storeInvoice.findMany({
      include: {
        store: {
          select: {
            id: true,
            name: true,
            slug: true,
            isSuspended: true,
            subscriptionStatus: true,
          },
        },
        plan: {
          select: { id: true, name: true, slug: true },
        },
        proofs: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
      orderBy: [{ createdAt: 'desc' }],
      take: 150,
    }),
  ]);

  const creem = getCreemConfig();

  const serializedInvoices: PlatformPaymentInvoiceItem[] = invoices.map((inv) => ({
    id: inv.id,
    storeId: inv.storeId,
    invoiceNumber: inv.invoiceNumber,
    paymentMethod: inv.paymentMethod,
    billingType: inv.billingType,
    periodStart: inv.periodStart.toISOString(),
    periodEnd: inv.periodEnd.toISOString(),
    orderVolumeTotal: inv.orderVolumeTotal,
    baseAmount: inv.baseAmount > 0 ? inv.baseAmount : inv.amountDue,
    processingFeeAmount: inv.processingFeeAmount,
    totalAmount: inv.totalAmount > 0 ? inv.totalAmount : inv.amountDue,
    amountDue: inv.amountDue,
    amountPaid: inv.amountPaid,
    status: inv.status,
    objectionReason: inv.objectionReason,
    merchantStance: inv.merchantStance,
    submittedAt: inv.submittedAt ? inv.submittedAt.toISOString() : null,
    issuedAt: inv.issuedAt.toISOString(),
    dueDate: inv.dueDate.toISOString(),
    paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
    store: inv.store,
    plan: inv.plan,
    proofs: inv.proofs.map((p) => ({
      id: p.id,
      proofUrl: p.proofUrl,
      fileName: p.fileName,
      transactionRef: p.transactionRef,
      merchantStance: p.merchantStance,
      objectionReason: p.objectionReason,
      status: p.status,
      createdAt: p.createdAt.toISOString(),
    })),
  }));

  return (
    <PlatformPaymentsClient
      initialInvoices={serializedInvoices}
      initialConfig={paymentConfig}
      creemStatus={{
        apiKeyConfigured: creem.apiKeyConfigured,
        webhookSecretConfigured: creem.webhookSecretConfigured,
        mode: creem.mode,
      }}
    />
  );
}

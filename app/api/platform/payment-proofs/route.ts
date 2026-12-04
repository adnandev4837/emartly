import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import prisma from '@/lib/database/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get('status')?.trim().toUpperCase();

  const proofs = await prisma.paymentProof.findMany({
    where:
      statusFilter && statusFilter !== 'ALL'
        ? { status: statusFilter }
        : undefined,
    include: {
      store: {
        select: { id: true, name: true, slug: true, subscriptionStatus: true, isSuspended: true },
      },
      invoice: {
        select: {
          id: true,
          invoiceNumber: true,
          billingType: true,
          baseAmount: true,
          processingFeeAmount: true,
          totalAmount: true,
          amountDue: true,
          status: true,
          dueDate: true,
          plan: { select: { id: true, name: true, slug: true } },
        },
      },
    },
    orderBy: [{ createdAt: 'desc' }],
    take: 100,
  });

  return NextResponse.json({ success: true, proofs });
}

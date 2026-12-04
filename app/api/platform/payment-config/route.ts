import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import { billingService } from '@/lib/billing';
import { getCreemConfig } from '@/lib/creem';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  const config = await billingService.getPaymentConfig();
  const creem = getCreemConfig();

  return NextResponse.json({
    success: true,
    config,
    creemStatus: {
      apiKeyConfigured: creem.apiKeyConfigured,
      webhookSecretConfigured: creem.webhookSecretConfigured,
      mode: creem.mode,
    },
  });
}

export async function PATCH(request: Request) {
  const { admin, errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const updated = await billingService.updatePaymentConfig(body, {
      userId: admin.id,
      userName: admin.name,
    });
    return NextResponse.json({ success: true, config: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to update payment configuration' },
      { status: 400 }
    );
  }
}

export async function PUT(request: Request) {
  return PATCH(request);
}

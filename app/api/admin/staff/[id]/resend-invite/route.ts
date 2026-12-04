import { NextResponse } from 'next/server';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { staffAuthService } from '@/services/staffAuthService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const { admin, storeId, errorResponse } = await requireStoreAuth('staff:create');
    if (errorResponse) return errorResponse;

    const result = await staffAuthService.resendInvitation(params.id, admin.name, storeId);

    return NextResponse.json({
      success: true,
      message: 'Invitation resent successfully.',
      invitationToken: result.invitationToken,
      actionUrl: result.actionUrl,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to resend invitation' },
      { status: 400 }
    );
  }
}

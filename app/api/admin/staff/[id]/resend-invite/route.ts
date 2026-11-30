import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth/session';
import { checkUserHasPermission } from '@/lib/auth/permissions';
import { staffAuthService } from '@/services/staffAuthService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!checkUserHasPermission(admin, 'staff:create')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const result = await staffAuthService.resendInvitation(params.id, admin.name);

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

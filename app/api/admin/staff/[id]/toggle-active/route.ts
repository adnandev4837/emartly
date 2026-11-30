import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';
import { checkUserHasPermission } from '@/lib/auth/permissions';
import { auditLogService } from '@/services/auditLogService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!checkUserHasPermission(admin, 'staff:edit')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: params.id },
      include: { role: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'Staff member not found' }, { status: 404 });
    }

    // Absolute protection: Store Owner can NEVER be deactivated!
    if (targetUser.isSuperAdmin || targetUser.role.name === 'Owner' || targetUser.role.name === 'Super Admin') {
      return NextResponse.json(
        { error: 'The Store Owner account is permanent and cannot be deactivated.' },
        { status: 403 }
      );
    }

    // Cannot deactivate oneself
    if (targetUser.id === admin.id) {
      return NextResponse.json(
        { error: 'You cannot deactivate your own active staff account.' },
        { status: 400 }
      );
    }

    const nextState = !targetUser.isActive;

    const updated = await prisma.user.update({
      where: { id: params.id },
      data: { isActive: nextState },
    });

    await auditLogService.log({
      userId: admin.id,
      userName: admin.name,
      action: nextState ? 'STAFF_ACTIVATED' : 'STAFF_DEACTIVATED',
      entityType: 'User',
      entityId: params.id,
      details: { staffEmail: targetUser.email, active: nextState },
    });

    return NextResponse.json({
      success: true,
      message: `Staff member has been ${nextState ? 'activated' : 'deactivated'}.`,
      isActive: updated.isActive,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update account status' },
      { status: 400 }
    );
  }
}

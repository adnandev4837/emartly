import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { auditLogService } from '@/services/auditLogService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const { admin, storeId, errorResponse } = await requireStoreAuth('staff:edit');
    if (errorResponse) return errorResponse;

    const targetUser = await prisma.user.findFirst({
      where: { id: params.id, storeMembers: { some: { storeId } } },
      include: {
        role: true,
        storeMembers: {
          where: { storeId },
          select: { role: true },
          take: 1,
        },
      },
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'Staff member not found' }, { status: 404 });
    }

    const targetMemberRole = targetUser.storeMembers?.[0]?.role;
    if (
      targetMemberRole === 'OWNER' ||
      targetUser.role.name === 'Owner' ||
      targetUser.role.name === 'Super Admin'
    ) {
      return NextResponse.json(
        { error: 'The Store Owner account is permanent and cannot be deactivated.' },
        { status: 403 }
      );
    }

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
      storeId,
      userId: admin.id,
      userName: admin.name,
      action: nextState ? 'STAFF_ACTIVATED' : 'STAFF_DEACTIVATED',
      entityType: 'User',
      entityId: params.id,
      details: { staffEmail: targetUser.email, active: nextState },
    });

    return NextResponse.json({
      success: true,
      message: `Staff member ${nextState ? 'activated' : 'deactivated'} successfully`,
      isActive: updated.isActive,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update staff status' },
      { status: 400 }
    );
  }
}

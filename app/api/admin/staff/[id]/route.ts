import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { auditLogService } from '@/services/auditLogService';

export const dynamic = 'force-dynamic';

function isUserStoreOwner(
  memberRole: string | null | undefined,
  roleName: string | null | undefined
): boolean {
  return Boolean(
    memberRole === 'OWNER' || roleName === 'Owner' || roleName === 'Super Admin'
  );
}

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const { storeId, errorResponse } = await requireStoreAuth('staff:view');
    if (errorResponse) return errorResponse;

    const user = await prisma.user.findFirst({
      where: { id: params.id, storeMembers: { some: { storeId } } },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
        storeMembers: {
          where: { storeId },
          select: { role: true },
          take: 1,
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'Staff member not found' }, { status: 404 });
    }

    const memberRole = user.storeMembers?.[0]?.role || 'STAFF';

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        roleId: user.roleId,
        memberRole,
        avatar: user.avatar,
        isActive: user.isActive,
        isStoreOwner: isUserStoreOwner(memberRole, user.role.name),
        emailVerified: user.emailVerified,
        invitationStatus: user.invitationStatus,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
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

    const body = await request.json();
    const { name, roleId } = body;

    const targetMemberRole = targetUser.storeMembers?.[0]?.role;
    const isTargetStoreOwner = isUserStoreOwner(targetMemberRole, targetUser.role.name);

    // Protect Store Owner from demotion or role change
    if (isTargetStoreOwner && roleId && roleId !== targetUser.roleId) {
      return NextResponse.json(
        { error: 'The Store Owner account role is permanent and cannot be changed or demoted.' },
        { status: 403 }
      );
    }

    // Protect against non-Owner promoting someone to Store Owner
    if (roleId && roleId !== targetUser.roleId) {
      const newRole = await prisma.role.findUnique({ where: { id: roleId } });
      if (!newRole) {
        return NextResponse.json({ error: 'Selected role does not exist.' }, { status: 400 });
      }

      const isOwnerRole = newRole.name === 'Owner' || newRole.name === 'Super Admin';
      const isActingOwner = isUserStoreOwner(admin.memberRole, admin.role);
      if (isOwnerRole && !isActingOwner) {
        return NextResponse.json(
          { error: 'Staff members cannot promote users to Store Owner.' },
          { status: 403 }
        );
      }

      if (isOwnerRole && !isTargetStoreOwner) {
        return NextResponse.json(
          { error: 'Only one permanent Store Owner is allowed per store.' },
          { status: 403 }
        );
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: params.id },
      data: {
        ...(name ? { name: name.trim() } : {}),
        ...(roleId && !isTargetStoreOwner ? { roleId } : {}),
      },
      include: { role: true },
    });

    await auditLogService.log({
      storeId,
      userId: admin.id,
      userName: admin.name,
      action: 'STAFF_UPDATED',
      entityType: 'User',
      entityId: updatedUser.id,
      details: { staffEmail: updatedUser.email, role: updatedUser.role.name },
    });

    return NextResponse.json({
      success: true,
      message: 'Staff member updated successfully',
      user: updatedUser,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update staff member' },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const { admin, storeId, errorResponse } = await requireStoreAuth('staff:delete');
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
    if (isUserStoreOwner(targetMemberRole, targetUser.role.name)) {
      return NextResponse.json(
        { error: 'The Store Owner account is permanent and cannot be deleted.' },
        { status: 403 }
      );
    }

    if (targetUser.id === admin.id) {
      return NextResponse.json(
        { error: 'You cannot delete your own active staff account.' },
        { status: 400 }
      );
    }

    await prisma.user.delete({
      where: { id: params.id },
    });

    await auditLogService.log({
      storeId,
      userId: admin.id,
      userName: admin.name,
      action: 'STAFF_DELETED',
      entityType: 'User',
      entityId: params.id,
      details: { staffEmail: targetUser.email, name: targetUser.name },
    });

    return NextResponse.json({
      success: true,
      message: `Staff member ${targetUser.name} deleted successfully.`,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete staff member' },
      { status: 400 }
    );
  }
}

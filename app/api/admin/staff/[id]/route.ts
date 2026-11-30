import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';
import { checkUserHasPermission } from '@/lib/auth/permissions';
import { auditLogService } from '@/services/auditLogService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!checkUserHasPermission(admin, 'staff:view')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const user = await prisma.user.findUnique({
      where: { id: params.id },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'Staff member not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        roleId: user.roleId,
        avatar: user.avatar,
        isActive: user.isActive,
        isSuperAdmin: Boolean(user.isSuperAdmin || user.role.name === 'Owner' || user.role.name === 'Super Admin'),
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

    const body = await request.json();
    const { name, roleId } = body;

    // Check if modifying Store Owner
    const isTargetSuperAdmin = Boolean(targetUser.isSuperAdmin || targetUser.role.name === 'Owner' || targetUser.role.name === 'Super Admin');

    // Protect Store Owner from demotion or role change
    if (isTargetSuperAdmin && roleId && roleId !== targetUser.roleId) {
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
      if (isOwnerRole && !admin.isSuperAdmin) {
        return NextResponse.json(
          { error: 'Staff members cannot promote users to Store Owner.' },
          { status: 403 }
        );
      }

      // There can only be ONE Store Owner
      if (isOwnerRole && !isTargetSuperAdmin) {
        return NextResponse.json(
          { error: 'Only one permanent Store Owner is allowed in the entire system.' },
          { status: 403 }
        );
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: params.id },
      data: {
        ...(name ? { name: name.trim() } : {}),
        ...(roleId && !isTargetSuperAdmin ? { roleId } : {}),
      },
      include: { role: true },
    });

    await auditLogService.log({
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
    return NextResponse.json({ error: error.message || 'Failed to update staff member' }, { status: 400 });
  }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!checkUserHasPermission(admin, 'staff:delete')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: params.id },
      include: { role: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'Staff member not found' }, { status: 404 });
    }

    // Absolute protection: Store Owner can NEVER be deleted!
    if (targetUser.isSuperAdmin || targetUser.role.name === 'Owner' || targetUser.role.name === 'Super Admin') {
      return NextResponse.json(
        { error: 'The Store Owner account is permanent and cannot be deleted.' },
        { status: 403 }
      );
    }

    // Cannot delete yourself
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
    return NextResponse.json({ error: error.message || 'Failed to delete staff member' }, { status: 400 });
  }
}

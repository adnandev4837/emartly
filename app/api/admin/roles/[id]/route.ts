import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';
import { checkUserHasPermission } from '@/lib/auth/permissions';
import { auditLogService } from '@/services/auditLogService';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!checkUserHasPermission(admin, 'roles:edit')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const role = await prisma.role.findUnique({
      where: { id: params.id },
    });

    if (!role) {
      return NextResponse.json({ error: 'Role not found' }, { status: 404 });
    }

    const body = await request.json();
    const { name, description, permissionCodes } = body;

    // Owner role protection
    if (role.name === 'Owner' || role.name === 'Super Admin') {
      return NextResponse.json(
        { error: 'The Owner role is protected and permissions cannot be altered.' },
        { status: 403 }
      );
    }

    // Name uniqueness check if renaming
    if (name && name.trim() !== role.name) {
      const existing = await prisma.role.findUnique({
        where: { name: name.trim() },
      });
      if (existing && existing.id !== role.id) {
        return NextResponse.json({ error: `A role named "${name.trim()}" already exists.` }, { status: 400 });
      }
    }

    // Update role metadata
    const updatedRole = await prisma.role.update({
      where: { id: params.id },
      data: {
        ...(name && !role.isSystem ? { name: name.trim() } : {}),
        description: description !== undefined ? description?.trim() : role.description,
      },
    });

    // Update permissions if provided
    if (Array.isArray(permissionCodes)) {
      // Remove old role permissions
      await prisma.rolePermission.deleteMany({
        where: { roleId: role.id },
      });

      // Find new permission IDs
      const perms = await prisma.permission.findMany({
        where: { code: { in: permissionCodes } },
        select: { id: true },
      });

      if (perms.length > 0) {
        await prisma.rolePermission.createMany({
          data: perms.map((p) => ({
            roleId: role.id,
            permissionId: p.id,
          })),
          skipDuplicates: true,
        });
      }
    }

    await auditLogService.log({
      userId: admin.id,
      userName: admin.name,
      action: 'ROLE_UPDATED',
      entityType: 'Role',
      entityId: role.id,
      details: { roleName: updatedRole.name, permissionsCount: permissionCodes?.length },
    });

    return NextResponse.json({
      success: true,
      message: `Role "${updatedRole.name}" updated successfully.`,
      role: updatedRole,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update role' }, { status: 400 });
  }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!checkUserHasPermission(admin, 'roles:delete')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const role = await prisma.role.findUnique({
      where: { id: params.id },
      include: {
        _count: { select: { users: true } },
      },
    });

    if (!role) {
      return NextResponse.json({ error: 'Role not found' }, { status: 404 });
    }

    if (role.isSystem || role.name === 'Owner' || role.name === 'Super Admin') {
      return NextResponse.json(
        { error: `Built-in system role "${role.name}" cannot be deleted.` },
        { status: 403 }
      );
    }

    if (role._count.users > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete role "${role.name}" because it is currently assigned to ${role._count.users} staff member(s). Reassign them first.`,
        },
        { status: 400 }
      );
    }

    // Delete role permissions and role
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.role.delete({ where: { id: role.id } });

    await auditLogService.log({
      userId: admin.id,
      userName: admin.name,
      action: 'ROLE_DELETED',
      entityType: 'Role',
      entityId: role.id,
      details: { roleName: role.name },
    });

    return NextResponse.json({
      success: true,
      message: `Role "${role.name}" has been deleted.`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete role' }, { status: 400 });
  }
}

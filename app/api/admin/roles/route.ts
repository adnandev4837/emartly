import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';
import { checkUserHasPermission } from '@/lib/auth/permissions';
import { auditLogService } from '@/services/auditLogService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!checkUserHasPermission(admin, 'roles:view')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const roles = await prisma.role.findMany({
      include: {
        _count: {
          select: { users: true },
        },
        permissions: {
          include: {
            permission: true,
          },
        },
      },
      orderBy: [
        { isSystem: 'desc' },
        { createdAt: 'asc' },
      ],
    });

    const formattedRoles = roles.map((role) => ({
      id: role.id,
      name: role.name,
      description: role.description,
      isSystem: role.isSystem,
      usersCount: role._count.users,
      permissions: role.permissions.map((rp) => rp.permission.code),
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    }));

    return NextResponse.json({ success: true, roles: formattedRoles });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch roles' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (!checkUserHasPermission(admin, 'roles:create')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, permissionCodes = [] } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Role name is required' }, { status: 400 });
    }

    const trimmedName = name.trim();

    // Check duplicate name
    const existing = await prisma.role.findUnique({
      where: { name: trimmedName },
    });

    if (existing) {
      return NextResponse.json({ error: `A role named "${trimmedName}" already exists.` }, { status: 400 });
    }

    // Role creation
    const role = await prisma.role.create({
      data: {
        name: trimmedName,
        description: description?.trim() || null,
        isSystem: false,
      },
    });

    // Wire permissions
    if (Array.isArray(permissionCodes) && permissionCodes.length > 0) {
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
      action: 'ROLE_CREATED',
      entityType: 'Role',
      entityId: role.id,
      details: { roleName: role.name, permissionsCount: permissionCodes.length },
    });

    return NextResponse.json({
      success: true,
      message: `Role "${role.name}" created successfully.`,
      role,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create role' }, { status: 400 });
  }
}

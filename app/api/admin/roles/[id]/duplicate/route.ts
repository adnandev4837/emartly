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

    if (!checkUserHasPermission(admin, 'roles:create')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const sourceRole = await prisma.role.findUnique({
      where: { id: params.id },
      include: {
        permissions: { select: { permissionId: true } },
      },
    });

    if (!sourceRole) {
      return NextResponse.json({ error: 'Source role not found' }, { status: 404 });
    }

    let duplicateName = `${sourceRole.name} (Copy)`;
    let counter = 1;
    while (await prisma.role.findUnique({ where: { name: duplicateName } })) {
      counter++;
      duplicateName = `${sourceRole.name} (Copy ${counter})`;
    }

    const newRole = await prisma.role.create({
      data: {
        name: duplicateName,
        description: sourceRole.description ? `Copy of ${sourceRole.name}: ${sourceRole.description}` : null,
        isSystem: false,
      },
    });

    if (sourceRole.permissions.length > 0) {
      await prisma.rolePermission.createMany({
        data: sourceRole.permissions.map((p) => ({
          roleId: newRole.id,
          permissionId: p.permissionId,
        })),
        skipDuplicates: true,
      });
    }

    await auditLogService.log({
      userId: admin.id,
      userName: admin.name,
      action: 'ROLE_DUPLICATED',
      entityType: 'Role',
      entityId: newRole.id,
      details: { sourceRole: sourceRole.name, newRole: newRole.name },
    });

    return NextResponse.json({
      success: true,
      message: `Role "${newRole.name}" created.`,
      role: newRole,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to duplicate role' }, { status: 400 });
  }
}

import prisma from '@/lib/database/prisma';
import { getAllStandardPermissions, SYSTEM_ROLES } from './permissions';

/**
 * Ensures all system permissions and default roles are seeded and up-to-date in the database.
 */
export async function ensureRbacInitialized() {
  try {
    const standardPerms = getAllStandardPermissions();

    // 1. Upsert all standard permissions
    for (const perm of standardPerms) {
      await prisma.permission.upsert({
        where: { code: perm.code },
        update: {
          name: perm.name,
          category: perm.category,
          description: perm.description,
        },
        create: {
          code: perm.code,
          name: perm.name,
          category: perm.category,
          description: perm.description,
        },
      });
    }

    // 2. Fetch all permissions from DB
    const allDbPerms = await prisma.permission.findMany();
    const permMap = new Map(allDbPerms.map((p) => [p.code, p.id]));

    // 3. Upsert system roles and wire role permissions
    for (const roleDef of SYSTEM_ROLES) {
      const role = await prisma.role.upsert({
        where: { name: roleDef.name },
        update: {
          description: roleDef.description,
          isSystem: true,
        },
        create: {
          name: roleDef.name,
          description: roleDef.description,
          isSystem: true,
        },
      });

      // Resolve permission IDs to link
      let targetPermIds: string[] = [];
      if (roleDef.permissions.includes('*')) {
        targetPermIds = allDbPerms.map((p) => p.id);
      } else {
        targetPermIds = roleDef.permissions
          .map((code) => permMap.get(code))
          .filter((id): id is string => Boolean(id));
      }

      // Link permissions to role
      for (const permId of targetPermIds) {
        await prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: role.id,
              permissionId: permId,
            },
          },
          update: {},
          create: {
            roleId: role.id,
            permissionId: permId,
          },
        });
      }
    }

    return true;
  } catch (error) {
    console.error('Failed to initialize RBAC tables:', error);
    return false;
  }
}

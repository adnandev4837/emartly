/**
 * Safe role & platform-admin backfill for Neon PostgreSQL.
 *
 * Ensures legacy single-store admin/owner accounts:
 *   1. Keep or receive store-level Owner RBAC Role + `StoreMember.role = 'OWNER'`.
 *   2. Have `User.isSuperAdmin = false` UNLESS their email is explicitly listed in `PLATFORM_ADMIN_EMAILS`.
 *
 * Usage:
 *   PLATFORM_ADMIN_EMAILS="platform@emartly.local" node scripts/backfillPlatformRoles.js
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function backfillPlatformRoles() {
  const rawAllowlist = process.env.PLATFORM_ADMIN_EMAILS || '';
  const platformAdminEmails = new Set(
    rawAllowlist
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );

  console.log('🔄 Auditing User.isSuperAdmin and store-level Owner roles...');
  if (platformAdminEmails.size === 0) {
    console.log(
      '⚠️  PLATFORM_ADMIN_EMAILS is empty. All store-linked users with isSuperAdmin=true will be demoted to store Owner (isSuperAdmin=false).'
    );
  } else {
    console.log(`🛡️ Preserving isSuperAdmin=true for: ${Array.from(platformAdminEmails).join(', ')}`);
  }

  const result = await prisma.$transaction(async (tx) => {
    const ownerRole = await tx.role.findFirst({
      where: { name: { in: ['Owner', 'Super Admin'] } },
      orderBy: { createdAt: 'asc' },
    });

    const superFlagUsers = await tx.user.findMany({
      where: { isSuperAdmin: true },
      include: {
        role: { select: { id: true, name: true } },
        storeMembers: true,
      },
    });

    let demotedToStoreOwner = 0;
    let promotedStoreMembers = 0;

    for (const user of superFlagUsers) {
      const normalizedEmail = user.email.toLowerCase();
      if (platformAdminEmails.has(normalizedEmail)) {
        continue;
      }

      // Only demote users who belong to a store (or when allowlist explicitly excludes them)
      if (user.storeMembers.length > 0 || platformAdminEmails.size > 0) {
        if (ownerRole && user.roleId !== ownerRole.id && user.role?.name !== 'Owner') {
          await tx.user.update({
            where: { id: user.id },
            data: { isSuperAdmin: false, roleId: ownerRole.id },
          });
        } else {
          await tx.user.update({
            where: { id: user.id },
            data: { isSuperAdmin: false },
          });
        }
        demotedToStoreOwner += 1;

        for (const membership of user.storeMembers) {
          if (membership.role !== 'OWNER') {
            await tx.storeMember.update({
              where: { id: membership.id },
              data: { role: 'OWNER' },
            });
            promotedStoreMembers += 1;
          }
        }
      }
    }

    let promotedPlatformAdmins = 0;
    if (platformAdminEmails.size > 0) {
      const updated = await tx.user.updateMany({
        where: {
          email: { in: Array.from(platformAdminEmails) },
          isSuperAdmin: false,
        },
        data: { isSuperAdmin: true },
      });
      promotedPlatformAdmins = updated.count;
    }

    return {
      demotedToStoreOwner,
      promotedStoreMembers,
      promotedPlatformAdmins,
    };
  });

  console.log('✅ Backfill completed:', result);
}

backfillPlatformRoles()
  .catch((err) => {
    console.error('❌ Backfill failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

/**
 * Idempotent backfill script for Step 1 multi-tenancy migration.
 * Links existing User records (without StoreMember) to an initial Store
 * derived from existing StoreSettings (or the first existing Store).
 *
 * Usage:
 *   node scripts/backfillStores.js
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const RESERVED_SLUGS = new Set([
  'platform',
  'admin',
  'accounts',
  'account',
  'api',
  'www',
  'app',
  'store',
  'stores',
  'login',
  'signup',
  'register',
  'auth',
  'checkout',
  'cart',
  'preview',
  'static',
  'assets',
  'uploads',
  'public',
  'billing',
  'pricing',
  'support',
  'help',
  'docs',
  'status',
]);

function normalizeSlug(input) {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]+/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function generateUniqueSlug(baseName, tx) {
  let base = normalizeSlug(baseName);
  if (!base || base.length < 2) {
    base = 'default-store';
  }
  if (RESERVED_SLUGS.has(base)) {
    base = `${base}-shop`;
  }

  let suffix = 0;
  while (true) {
    const candidate = suffix === 0 ? base.slice(0, 63) : `${base.slice(0, 55)}-${suffix}`;
    if (!RESERVED_SLUGS.has(candidate)) {
      const existing = await tx.store.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      if (!existing) return candidate;
    }
    suffix += 1;
  }
}

async function backfillStores() {
  console.log('🔄 Starting Store & StoreMember backfill...');

  const trialDays = Math.max(
    1,
    parseInt(process.env.STORE_TRIAL_DAYS || process.env.TRIAL_DAYS || '14', 10) || 14
  );

  const result = await prisma.$transaction(async (tx) => {
    const unlinkedUsers = await tx.user.findMany({
      where: {
        storeMembers: { none: {} },
        isSuperAdmin: false,
      },
      include: {
        role: { select: { name: true } },
      },
      orderBy: [{ createdAt: 'asc' }],
    });

    if (unlinkedUsers.length === 0) {
      return { storeCreated: false, linkedCount: 0, store: null };
    }

    let targetStore = await tx.store.findFirst({
      orderBy: { createdAt: 'asc' },
    });

    let storeCreated = false;
    if (!targetStore) {
      const settings = await tx.storeSettings.findFirst({
        select: { storeName: true },
      });
      const storeName = settings?.storeName?.trim() || 'Default Store';
      const slug = await generateUniqueSlug(storeName, tx);

      targetStore = await tx.store.create({
        data: {
          name: storeName,
          slug,
          planTier: 'TRIAL',
          subscriptionStatus: 'TRIALING',
          trialEndsAt: new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000),
          isSuspended: false,
        },
      });
      storeCreated = true;
    }

    let ownerExists = Boolean(
      await tx.storeMember.findFirst({
        where: { storeId: targetStore.id, role: 'OWNER' },
        select: { id: true },
      })
    );

    let linkedCount = 0;
    for (const user of unlinkedUsers) {
      const isOwnerRole =
        user.role?.name === 'Owner' ||
        user.role?.name === 'Super Admin';

      const memberRole = !ownerExists && isOwnerRole ? 'OWNER' : !ownerExists && linkedCount === 0 ? 'OWNER' : 'STAFF';
      if (memberRole === 'OWNER') {
        ownerExists = true;
      }

      await tx.storeMember.create({
        data: {
          userId: user.id,
          storeId: targetStore.id,
          role: memberRole,
        },
      });
      linkedCount += 1;
    }

    return { storeCreated, linkedCount, store: targetStore };
  });

  if (result.linkedCount === 0) {
    console.log('✅ All users already have a StoreMember record. Nothing to backfill.');
  } else {
    console.log(
      `✅ Backfill complete: ${result.storeCreated ? `created store "${result.store.name}" (${result.store.slug}) and ` : ''}linked ${result.linkedCount} user(s).`
    );
  }
}

backfillStores()
  .catch((err) => {
    console.error('❌ Backfill failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

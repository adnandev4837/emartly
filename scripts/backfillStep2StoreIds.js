/**
 * Idempotent Step 2 backfill script for Neon PostgreSQL multi-tenancy.
 *
 * Safe workflow for existing non-empty Neon databases:
 *   1. Ensure a default Store exists (and link any unlinked Users via StoreMember).
 *   2. Add nullable `"storeId"` columns (`IF NOT EXISTS`) on all 26 store-scoped tables.
 *   3. Backfill `"storeId"` on every row where `"storeId" IS NULL` to the default store.
 *   4. After this script succeeds, run `npx prisma db push` (or a SQL migration) to
 *      enforce `NOT NULL`, foreign keys, indexes, and `[storeId, ...]` unique constraints.
 *
 * Usage:
 *   node scripts/backfillStep2StoreIds.js
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const STORE_SCOPED_TABLES = [
  'Customer',
  'CustomerTag',
  'CustomerSegment',
  'CustomerImportJob',
  'CustomerExportJob',
  'Product',
  'Collection',
  'Category',
  'Cart',
  'Order',
  'Discount',
  'Page',
  'Menu',
  'Theme',
  'CustomSectionTemplate',
  'MediaFolder',
  'Media',
  'StoreSettings',
  'TaxRegion',
  'Location',
  'NewsletterSubscriber',
  'AuditLog',
  'ShippingZone',
  'PaymentMethodConfig',
  'CheckoutCustomization',
  'InstalledApp',
];

function normalizeSlug(input) {
  const cleaned = String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]+/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned.length >= 2 ? cleaned.slice(0, 63) : 'default-store';
}

async function ensureDefaultStore(tx) {
  let targetStore = await tx.store.findFirst({
    orderBy: { createdAt: 'asc' },
  });

  if (!targetStore) {
    // Query StoreSettings via raw SQL in case `storeId` column is not yet pushed
    const settingsRows = await tx.$queryRawUnsafe(
      'SELECT "storeName" FROM "StoreSettings" LIMIT 1'
    );
    const storeName = settingsRows?.[0]?.storeName?.trim() || 'Default Store';
    const baseSlug = normalizeSlug(storeName);

    let slug = baseSlug;
    let suffix = 0;
    while (true) {
      const candidate = suffix === 0 ? slug : `${baseSlug.slice(0, 55)}-${suffix}`;
      const existing = await tx.store.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      if (!existing) {
        slug = candidate;
        break;
      }
      suffix += 1;
    }

    const trialDays = Math.max(
      1,
      parseInt(process.env.STORE_TRIAL_DAYS || process.env.TRIAL_DAYS || '14', 10) || 14
    );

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
    console.log(`🏪 Created default store: "${targetStore.name}" (${targetStore.slug})`);
  } else {
    console.log(`🏪 Using existing store: "${targetStore.name}" (${targetStore.slug}, id=${targetStore.id})`);
  }

  // Also ensure any existing store-scoped Users without a StoreMember link are linked to this store
  const unlinkedUsers = await tx.user.findMany({
    where: {
      storeMembers: { none: {} },
      isSuperAdmin: false,
    },
    include: { role: { select: { name: true } } },
    orderBy: [{ createdAt: 'asc' }],
  });

  if (unlinkedUsers.length > 0) {
    let ownerExists = Boolean(
      await tx.storeMember.findFirst({
        where: { storeId: targetStore.id, role: 'OWNER' },
        select: { id: true },
      })
    );
    for (const user of unlinkedUsers) {
      const isOwnerCandidate =
        user.role?.name === 'Owner' ||
        user.role?.name === 'Super Admin';
      const role = !ownerExists && isOwnerCandidate ? 'OWNER' : !ownerExists ? 'OWNER' : 'STAFF';
      if (role === 'OWNER') ownerExists = true;
      await tx.storeMember.create({
        data: { userId: user.id, storeId: targetStore.id, role },
      });
    }
    console.log(`👥 Linked ${unlinkedUsers.length} user(s) to ${targetStore.slug}.`);
  }

  return targetStore;
}

async function backfillStep2StoreIds() {
  console.log('🔄 Starting Step 2 per-store tenant ID backfill...');

  const summary = await prisma.$transaction(async (tx) => {
    const store = await ensureDefaultStore(tx);
    const updatedCounts = {};

    for (const table of STORE_SCOPED_TABLES) {
      // Ensure nullable storeId column exists before backfilling
      await tx.$executeRawUnsafe(
        `ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "storeId" TEXT;`
      );

      // Deduplicate singleton tables before unique constraint if duplicates exist
      const updated = await tx.$executeRawUnsafe(
        `UPDATE "${table}" SET "storeId" = $1 WHERE "storeId" IS NULL;`,
        store.id
      );

      updatedCounts[table] = Number(updated || 0);
    }

    return { store, updatedCounts };
  });

  let totalUpdated = 0;
  for (const [table, count] of Object.entries(summary.updatedCounts)) {
    totalUpdated += count;
    if (count > 0) {
      console.log(`  ✓ ${table}: backfilled ${count} row(s)`);
    }
  }

  console.log(
    `\n✅ Step 2 backfill complete for store "${summary.store.name}" (${summary.store.id}). Total rows updated: ${totalUpdated}.`
  );
  console.log('👉 Next: run `npx prisma db push` to apply NOT NULL, FK, and [storeId, ...] unique constraints.');
}

backfillStep2StoreIds()
  .catch((err) => {
    console.error('❌ Step 2 backfill failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

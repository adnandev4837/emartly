import { cookies, headers } from 'next/headers';
import prisma from '@/lib/database/prisma';
import { AdminSession, verifyUserStoreMembership } from '@/lib/auth/session';

export interface ResolveStoreOptions {
  storeId?: string | null;
  storeSlug?: string | null;
}

/**
 * Resolves the active storeId for public storefront requests (headers/cookies/slug/default store),
 * returning null if no store exists in the database yet.
 */
export async function resolveOptionalStoreId(
  options?: ResolveStoreOptions
): Promise<string | null> {
  if (options?.storeId) {
    const store = await prisma.store.findUnique({
      where: { id: options.storeId },
      select: { id: true },
    });
    if (store) return store.id;
  }

  let slug = options?.storeSlug?.trim().toLowerCase() || null;

  if (!slug) {
    try {
      const reqHeaders = await headers();
      const headerStoreId = reqHeaders.get('x-store-id');
      if (headerStoreId) {
        const store = await prisma.store.findUnique({
          where: { id: headerStoreId },
          select: { id: true },
        });
        if (store) return store.id;
      }
      const headerSlug = reqHeaders.get('x-store-slug');
      if (headerSlug) {
        slug = headerSlug.trim().toLowerCase();
      }
    } catch {
      // Called outside Next.js request context (e.g. scripts)
    }
  }

  if (!slug) {
    try {
      const cookieStore = await cookies();
      const cookieSlug = cookieStore.get('ecomm_store_slug')?.value;
      if (cookieSlug) {
        slug = cookieSlug.trim().toLowerCase();
      }
    } catch {
      // Called outside Next.js request context
    }
  }

  if (!slug && process.env.DEFAULT_STORE_SLUG) {
    slug = process.env.DEFAULT_STORE_SLUG.trim().toLowerCase();
  }

  if (slug) {
    const storeBySlug = await prisma.store.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (storeBySlug) return storeBySlug.id;
  }

  const activeStore =
    (await prisma.store.findFirst({
      where: { isSuspended: false },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    })) ||
    (await prisma.store.findFirst({
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    }));

  return activeStore?.id ?? null;
}

/**
 * Resolves the active storeId for storefront/public flows and throws if no store exists.
 */
export async function resolveStorefrontStoreId(
  options?: ResolveStoreOptions
): Promise<string> {
  const storeId = await resolveOptionalStoreId(options);
  if (!storeId) {
    throw new Error('No store is configured in the database yet.');
  }
  return storeId;
}

/**
 * Enforces that an authenticated admin session belongs to the target store via StoreMember
 * (unless explicitly invoked with `allowSuperAdminOverride` for a platform admin action).
 */
export async function resolveAdminStoreId(
  admin: AdminSession | null,
  requestedStoreId?: string | null,
  options?: { allowSuperAdminOverride?: boolean }
): Promise<string> {
  if (!admin) {
    throw new Error('Unauthorized');
  }

  const canBypassMembership = Boolean(options?.allowSuperAdminOverride && admin.isSuperAdmin);

  if (requestedStoreId) {
    if (canBypassMembership) {
      const exists = await prisma.store.findUnique({
        where: { id: requestedStoreId },
        select: { id: true },
      });
      if (!exists) {
        throw new Error('Store not found.');
      }
      return requestedStoreId;
    }

    if (admin.storeId !== requestedStoreId) {
      throw new Error('Forbidden: Cross-store access denied.');
    }

    const isMember = await verifyUserStoreMembership(admin.id, requestedStoreId);
    if (!isMember) {
      throw new Error('Forbidden: Store membership required.');
    }
    return requestedStoreId;
  }

  if (!admin.storeId) {
    throw new Error('Forbidden: No store membership found for this user.');
  }

  const isMember = await verifyUserStoreMembership(admin.id, admin.storeId);
  if (!isMember && !canBypassMembership) {
    throw new Error('Forbidden: Store membership required.');
  }

  return admin.storeId;
}

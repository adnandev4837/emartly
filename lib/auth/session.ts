import { cookies } from 'next/headers';
import { verifyToken, signToken, TokenPayload } from './jwt';
import prisma from '../database/prisma';
import { checkUserHasPermission } from './permissions';
import { getStoreAccessForStoreId } from '@/lib/stores/storeAccess';

export const ADMIN_COOKIE_NAME = 'ecomm_admin_session';
export const CUSTOMER_COOKIE_NAME = 'ecomm_customer_session';

export interface AdminSession {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar: string | null;
  isSuperAdmin: boolean;
  emailVerified: boolean;
  permissions: string[];
  storeId: string | null;
  storeSlug: string | null;
  storeName: string | null;
  memberRole: string | null;
}

export async function getAdminSession(): Promise<AdminSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifyToken(token);
    if (!payload || payload.type !== 'admin') return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        },
        storeMembers: {
          include: {
            store: {
              select: {
                id: true,
                slug: true,
                name: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
          take: 1,
        },
      },
    });

    if (!user || !user.isActive) return null;

    const permissions = user.role.permissions.map((rp) => rp.permission.code);
    const primaryMembership = user.storeMembers?.[0] ?? null;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role.name,
      avatar: user.avatar,
      isSuperAdmin: Boolean(user.isSuperAdmin),
      emailVerified: Boolean(user.emailVerified),
      permissions,
      storeId: primaryMembership?.storeId ?? null,
      storeSlug: primaryMembership?.store?.slug ?? null,
      storeName: primaryMembership?.store?.name ?? null,
      memberRole: primaryMembership?.role ?? null,
    };
  } catch (err) {
    console.error('Error getting admin session:', err);
    return null;
  }
}

export async function getCustomerSession() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;
    if (!token) return null;

    const payload = await verifyToken(token);
    if (!payload || payload.type !== 'customer') return null;

    const customer = await prisma.customer.findUnique({
      where: { id: payload.userId },
      include: {
        addresses: true,
      },
    });

    if (!customer || !customer.isActive) return null;
    if (payload.storeId && customer.storeId !== payload.storeId) return null;

    return customer;
  } catch (err) {
    console.error('Error getting customer session:', err);
    return null;
  }
}

/**
 * Verifies in the database that a user has a StoreMember record for the given storeId.
 */
export async function verifyUserStoreMembership(userId: string, storeId: string): Promise<boolean> {
  const membership = await prisma.storeMember.findUnique({
    where: {
      userId_storeId: {
        userId,
        storeId,
      },
    },
    select: { id: true },
  });
  return Boolean(membership);
}

/**
 * Requires an authenticated admin session with verified StoreMember access
 * (unless `allowSuperAdminOverride` is explicitly requested by a platform action)
 * and enforces store suspension / trial / subscription status.
 */
export async function requireStoreAccess(
  requiredPermission?: string,
  requestedStoreId?: string | null,
  options?: { allowBlockedStore?: boolean; allowSuperAdminOverride?: boolean }
): Promise<{ admin: AdminSession; storeId: string }> {
  const admin = await getAdminSession();
  if (!admin) {
    throw new Error('Unauthorized');
  }

  if (requiredPermission && !checkUserHasPermission(admin, requiredPermission)) {
    throw new Error(`Forbidden: Missing required permission "${requiredPermission}"`);
  }

  const targetStoreId = requestedStoreId || admin.storeId;
  if (!targetStoreId) {
    throw new Error('Forbidden: Store membership required');
  }

  const canBypassMembership = Boolean(options?.allowSuperAdminOverride && admin.isSuperAdmin);

  if (!canBypassMembership) {
    if (requestedStoreId && requestedStoreId !== admin.storeId) {
      throw new Error('Forbidden: Cross-store access denied');
    }

    const isMember = await verifyUserStoreMembership(admin.id, targetStoreId);
    if (!isMember) {
      throw new Error('Forbidden: Store membership required');
    }
  }

  const { store, access } = await getStoreAccessForStoreId(targetStoreId);

  if (!store) {
    throw new Error('Store not found');
  }

  if (!options?.allowBlockedStore) {
    if (!access.allowed) {
      throw new Error(`STORE_BLOCKED:${access.reason}:${access.message}`);
    }
  }

  return { admin, storeId: targetStoreId };
}

/**
 * Checks whether the current admin has permission for a specific code.
 * Owner always returns true.
 */
export async function hasPermission(requiredPermission: string): Promise<boolean> {
  const admin = await getAdminSession();
  if (!admin) return false;
  return checkUserHasPermission(admin, requiredPermission);
}

/**
 * Server action / route helper to require an authenticated admin session.
 */
export async function requireAdminSession(): Promise<AdminSession> {
  const admin = await getAdminSession();
  if (!admin) {
    throw new Error('Unauthorized');
  }
  return admin;
}

/**
 * Server action / route helper to require specific permission.
 */
export async function requireAdminPermission(permissionCode: string): Promise<AdminSession> {
  const admin = await getAdminSession();
  if (!admin) {
    throw new Error('Unauthorized');
  }
  if (!checkUserHasPermission(admin, permissionCode)) {
    throw new Error(`Forbidden: Missing required permission "${permissionCode}"`);
  }
  return admin;
}

/**
 * Server action / route helper to require a platform super admin (`user.isSuperAdmin`).
 */
export async function requirePlatformAdmin(): Promise<AdminSession> {
  const admin = await getAdminSession();
  if (!admin) {
    throw new Error('Unauthorized');
  }
  if (!admin.isSuperAdmin) {
    throw new Error('Forbidden: Platform admin access required');
  }
  return admin;
}

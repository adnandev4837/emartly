import { cookies } from 'next/headers';
import { verifyToken, signToken, TokenPayload } from './jwt';
import prisma from '../database/prisma';
import { checkUserHasPermission } from './permissions';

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
      },
    });

    if (!user || !user.isActive) return null;

    const permissions = user.role.permissions.map((rp) => rp.permission.code);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role.name,
      avatar: user.avatar,
      isSuperAdmin: Boolean(user.isSuperAdmin || user.role.name === 'Owner' || user.role.name === 'Super Admin'),
      emailVerified: Boolean(user.emailVerified),
      permissions,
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

    return customer;
  } catch (err) {
    console.error('Error getting customer session:', err);
    return null;
  }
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

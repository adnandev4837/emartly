import { NextResponse } from 'next/server';
import {
  AdminSession,
  requirePlatformAdmin,
  requireStoreAccess,
} from '@/lib/auth/session';

export type StoreAuthResult =
  | { admin: AdminSession; storeId: string; errorResponse: null }
  | { admin: null; storeId: null; errorResponse: NextResponse };

export type PlatformAuthResult =
  | { admin: AdminSession; errorResponse: null }
  | { admin: null; errorResponse: NextResponse };

/**
 * Verifies admin session, optional RBAC permission, StoreMember membership (or superAdmin),
 * and store active status (suspension / trial / subscription).
 */
export async function requireStoreAuth(
  requiredPermission?: string,
  requestedStoreId?: string | null
): Promise<StoreAuthResult> {
  try {
    const { admin, storeId } = await requireStoreAccess(requiredPermission, requestedStoreId);
    return { admin, storeId, errorResponse: null };
  } catch (err: any) {
    const rawMessage = err?.message || 'Unauthorized';
    if (rawMessage.startsWith('STORE_BLOCKED:')) {
      const parts = rawMessage.split(':');
      const code = parts[1] || 'STORE_BLOCKED';
      const message = parts.slice(2).join(':') || 'Store access is restricted.';
      return {
        admin: null,
        storeId: null,
        errorResponse: NextResponse.json({ error: message, code }, { status: 403 }),
      };
    }

    const status = rawMessage === 'Unauthorized' ? 401 : rawMessage === 'Store not found' ? 404 : 403;
    return {
      admin: null,
      storeId: null,
      errorResponse: NextResponse.json({ error: rawMessage }, { status }),
    };
  }
}

/**
 * Verifies an authenticated session where `user.isSuperAdmin === true`.
 */
export async function requirePlatformAdminAuth(): Promise<PlatformAuthResult> {
  try {
    const admin = await requirePlatformAdmin();
    return { admin, errorResponse: null };
  } catch (err: any) {
    const message = err?.message || 'Unauthorized';
    const status = message === 'Unauthorized' ? 401 : 403;
    return {
      admin: null,
      errorResponse: NextResponse.json({ error: message }, { status }),
    };
  }
}

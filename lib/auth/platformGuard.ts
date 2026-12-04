import { redirect } from 'next/navigation';
import { AdminSession, getAdminSession } from '@/lib/auth/session';

/**
 * Strict server guard for `/platform` Server Components and Layouts.
 * - Unauthenticated requests redirect to `/admin/login?redirect=<returnPath>`.
 * - Authenticated non-super-admins receive `{ authorized: false, admin }` so the caller renders 403/Unauthorized.
 */
export async function guardPlatformPage(returnPath: string = '/platform'): Promise<{
  authorized: boolean;
  admin: AdminSession;
}> {
  const admin = await getAdminSession();
  if (!admin) {
    const safeReturn =
      returnPath.startsWith('/') && !returnPath.startsWith('//')
        ? returnPath
        : '/platform';
    redirect(`/admin/login?redirect=${encodeURIComponent(safeReturn)}`);
  }

  if (!admin.isSuperAdmin) {
    return { authorized: false, admin };
  }

  return { authorized: true, admin };
}

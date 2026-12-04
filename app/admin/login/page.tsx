import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import AdminLoginClient from './AdminLoginClient';

export const dynamic = 'force-dynamic';

function sanitizeRedirectPath(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return null;
  }
  return trimmed;
}

export default async function AdminLoginPage(props: {
  searchParams?: Promise<{ redirect?: string }>;
}) {
  const searchParams = props.searchParams ? await props.searchParams : {};
  const redirectTarget = sanitizeRedirectPath(searchParams?.redirect);

  const admin = await getAdminSession();
  if (admin) {
    if (redirectTarget) {
      if (redirectTarget === '/admin' && admin.storeSlug) {
        redirect(`/admin/${admin.storeSlug}`);
      }
      redirect(redirectTarget);
    }
    if (admin.isSuperAdmin && !admin.storeId) {
      redirect('/platform');
    }
    redirect(admin.storeSlug ? `/admin/${admin.storeSlug}` : '/admin');
  }

  return <AdminLoginClient redirectTo={redirectTarget || undefined} />;
}

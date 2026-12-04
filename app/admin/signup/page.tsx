import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import AdminSignupClient from './AdminSignupClient';

export const dynamic = 'force-dynamic';

export default async function AdminSignupPage() {
  const admin = await getAdminSession();
  if (admin) {
    if (admin.isSuperAdmin && !admin.storeId) {
      redirect('/platform');
    }
    redirect(admin.storeSlug ? `/admin/${admin.storeSlug}` : '/admin');
  }
  return <AdminSignupClient />;
}

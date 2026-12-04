import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import ForgotPasswordClient from './ForgotPasswordClient';

export const dynamic = 'force-dynamic';

export default async function ForgotPasswordPage() {
  const admin = await getAdminSession();
  if (admin) {
    if (admin.isSuperAdmin && !admin.storeId) {
      redirect('/platform');
    }
    redirect(admin.storeSlug ? `/admin/${admin.storeSlug}` : '/admin');
  }
  return <ForgotPasswordClient />;
}

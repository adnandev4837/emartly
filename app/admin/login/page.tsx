import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import AdminLoginClient from './AdminLoginClient';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const admin = await getAdminSession();
  if (admin) {
    redirect('/admin');
  }
  return <AdminLoginClient />;
}

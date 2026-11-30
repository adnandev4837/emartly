import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import AdminSignupClient from './AdminSignupClient';

export const dynamic = 'force-dynamic';

export default async function AdminSignupPage() {
  const admin = await getAdminSession();
  if (admin) {
    redirect('/admin');
  }
  return <AdminSignupClient />;
}

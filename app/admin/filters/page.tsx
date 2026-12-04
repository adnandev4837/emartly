import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import prisma from '@/lib/database/prisma';

export const revalidate = 0;

export default async function AdminFiltersRedirectPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const installed = await prisma.installedApp.findUnique({
    where: { storeId_appSlug: { storeId, appSlug: 'storefront-filters' } },
    select: { id: true },
  });

  if (installed) {
    redirect('/admin/apps/storefront-filters');
  }

  redirect('/admin/apps');
}

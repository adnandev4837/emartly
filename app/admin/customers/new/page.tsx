import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import CustomerTagService from '@/services/CustomerTagService';
import CustomerForm from '@/components/admin/CustomerForm';

export const revalidate = 0;

export default async function NewCustomerPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const availableTags = await CustomerTagService.getAllTags(storeId);

  return <CustomerForm availableTags={availableTags} />;
}

import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import CustomerService from '@/services/CustomerService';
import CustomerTagService from '@/services/CustomerTagService';
import CustomerProfileClient from '@/components/admin/CustomerProfileClient';

export const revalidate = 0;

export default async function AdminCustomerDetailPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const params = await props.params;
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const [customer, availableTags] = await Promise.all([
    CustomerService.getById(storeId, params.id),
    CustomerTagService.getAllTags(storeId),
  ]);

  if (!customer) notFound();

  return (
    <CustomerProfileClient
      customer={customer}
      availableTags={availableTags}
    />
  );
}

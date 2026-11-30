import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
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

  const [customer, availableTags] = await Promise.all([
    CustomerService.getById(params.id),
    CustomerTagService.getAllTags(),
  ]);

  if (!customer) notFound();

  return (
    <CustomerProfileClient
      customer={customer}
      availableTags={availableTags}
    />
  );
}

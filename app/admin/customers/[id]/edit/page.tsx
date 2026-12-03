import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import CustomerService from '@/services/CustomerService';
import CustomerTagService from '@/services/CustomerTagService';
import CustomerForm from '@/components/admin/CustomerForm';

export const revalidate = 0;

export default async function EditCustomerPage(props: {
  params: Promise<{ id: string }>;
}) {
  const params = await props.params;
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const [customer, availableTags] = await Promise.all([
    CustomerService.getById(params.id),
    CustomerTagService.getAllTags(),
  ]);

  if (!customer) notFound();

  return <CustomerForm initialCustomer={customer} availableTags={availableTags} />;
}

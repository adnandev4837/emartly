import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import CustomerTagService from '@/services/CustomerTagService';
import CustomerForm from '@/components/admin/CustomerForm';

export const revalidate = 0;

export default async function NewCustomerPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const availableTags = await CustomerTagService.getAllTags();

  return <CustomerForm availableTags={availableTags} />;
}

import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import prisma from '@/lib/database/prisma';
import PageForm from '@/components/admin/PageForm';

export const revalidate = 0;

export default async function EditContentPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const params = await props.params;
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const page = await prisma.page.findFirst({
    where: { id: params.id, storeId },
  });

  if (!page) notFound();

  return <PageForm initialPage={page} />;
}

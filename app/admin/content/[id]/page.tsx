import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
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

  const page = await prisma.page.findUnique({
    where: { id: params.id },
  });

  if (!page) notFound();

  return <PageForm initialPage={page} />;
}

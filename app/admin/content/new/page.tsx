import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { settingsService } from '@/services/settingsService';
import PageForm from '@/components/admin/PageForm';

export default async function NewContentPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const storeSettings = await settingsService.getStoreSettings().catch(() => null);

  return (
    <PageForm
      storeName={storeSettings?.storeName || 'Our Store'}
      storeEmail={storeSettings?.storeEmail || 'support@example.com'}
    />
  );
}

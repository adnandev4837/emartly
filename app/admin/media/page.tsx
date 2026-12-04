import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import { settingsService } from '@/services/settingsService';
import MediaManager from '@/components/admin/MediaManager';

export const revalidate = 0;

export default async function AdminMediaPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const [media, folders] = await Promise.all([
    settingsService.getMedia(storeId),
    settingsService.getMediaFolders(storeId),
  ]);

  return (
    <MediaManager
      initialMedia={JSON.parse(JSON.stringify(media))}
      initialFolders={JSON.parse(JSON.stringify(folders))}
    />
  );
}

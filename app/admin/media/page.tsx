import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { settingsService } from '@/services/settingsService';
import MediaManager from '@/components/admin/MediaManager';
import { AdminPageHeader, AdminBadge } from '@/components/admin/ui';

export const revalidate = 0;

export default async function AdminMediaPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const media = await settingsService.getMedia();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Files & Media"
        subtitle="Upload, organize, and copy image assets for products, sections, banners, and logos."
        badge={
          <AdminBadge tone="neutral" size="sm">
            {media.length} files
          </AdminBadge>
        }
      />

      <MediaManager initialMedia={media} />
    </div>
  );
}

import React from 'react';
import { guardPlatformPage } from '@/lib/auth/platformGuard';
import PlatformLayoutClient from '@/components/platform/PlatformLayoutClient';
import PlatformForbiddenView from '@/components/platform/PlatformForbiddenView';

export const revalidate = 0;

export const metadata = {
  title: 'Platform Admin — Emartly SaaS',
};

export default async function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { authorized, admin } = await guardPlatformPage('/platform');

  if (!authorized) {
    return <PlatformForbiddenView email={admin.email} />;
  }

  return (
    <PlatformLayoutClient
      adminName={admin.name}
      adminEmail={admin.email}
      hasOwnStore={Boolean(admin.storeId)}
    >
      {children}
    </PlatformLayoutClient>
  );
}

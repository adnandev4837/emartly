import React from 'react';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';
import AdminLayoutClient from '@/components/admin/AdminLayoutClient';

export const revalidate = 0;

export async function generateMetadata() {
  try {
    const settings = await prisma.storeSettings.findFirst({
      select: { storeName: true, faviconUrl: true, logoUrl: true },
    });
    return {
      title: settings?.storeName ? `${settings.storeName} Admin` : 'Emartly Admin',
      icons: {
        icon: settings?.faviconUrl || settings?.logoUrl || '/uploads/emartly-logo.png',
      },
    };
  } catch {
    return {
      title: 'Emartly Admin',
      icons: { icon: '/uploads/emartly-logo.png' },
    };
  }
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getAdminSession();

  // If user is not logged in (e.g. on /admin/login, /admin/signup, /admin/verify-email), render children directly without admin shell
  if (!admin) {
    return <>{children}</>;
  }

  const [storeSettings, orderCount, installedApps] = await Promise.all([
    prisma.storeSettings.findFirst({ select: { storeName: true, logoUrl: true } }).catch(() => null),
    prisma.order.count().catch(() => 0),
    prisma.installedApp.findMany({ select: { appSlug: true }, orderBy: { installedAt: 'asc' } }).catch(() => []),
  ]);

  return (
    <AdminLayoutClient
      adminName={admin.name}
      adminEmail={admin.email}
      adminRole={admin.role}
      isSuperAdmin={admin.isSuperAdmin}
      permissions={admin.permissions}
      storeName={storeSettings?.storeName || undefined}
      logoUrl={storeSettings?.logoUrl || undefined}
      orderCount={orderCount}
      installedAppSlugs={installedApps.map((a) => a.appSlug)}
    >
      {children}
    </AdminLayoutClient>
  );
}

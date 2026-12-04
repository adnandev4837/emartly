import React from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';
import { getStoreAccessForStoreId } from '@/lib/stores/storeAccess';
import {
  buildAdminPath,
  isReservedAdminAuthSegment,
  stripAdminStoreSlug,
} from '@/lib/stores/storePaths';
import { AdminRouteProvider } from '@/components/admin/AdminRouteContext';
import AdminLayoutClient from '@/components/admin/AdminLayoutClient';
import StoreAccessBlockedView from '@/components/stores/StoreAccessBlockedView';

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
  const reqHeaders = await headers();
  const originalPathname = reqHeaders.get('x-admin-pathname') || '';
  const slugFromPath = reqHeaders.get('x-admin-store-slug');
  const pathSegments = originalPathname.split('/').filter(Boolean);
  const isAuthRoute =
    pathSegments.length >= 2 && isReservedAdminAuthSegment(pathSegments[1]);

  if (isAuthRoute) {
    return <>{children}</>;
  }

  const admin = await getAdminSession();

  if (!admin) {
    if (originalPathname && originalPathname.startsWith('/admin')) {
      redirect(`/login?redirect=${encodeURIComponent(originalPathname)}`);
    }
    return <>{children}</>;
  }

  if (admin.isSuperAdmin && !admin.storeId) {
    redirect('/platform');
  }

  const storeId = admin.storeId;

  if (!storeId) {
    return (
      <div className="min-h-screen bg-[#F6F6F7] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white border border-[#e1e3e5] rounded-2xl p-6 space-y-4 text-center shadow-sm">
          <h1 className="text-lg font-bold text-[#202223]">No Store Assigned</h1>
          <p className="text-xs text-[#6d7175]">
            This account does not belong to a store yet.
          </p>
          <div className="flex justify-center gap-2">
            {admin.isSuperAdmin && (
              <Link
                href="/platform"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#202223] text-white hover:bg-neutral-800"
              >
                Open Platform Admin
              </Link>
            )}
            <Link
              href="/signup"
              className="px-4 py-2 rounded-lg text-xs font-medium border border-[#e1e3e5] text-[#202223] hover:bg-neutral-50"
            >
              Create a Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [{ store, access }, storeSettings, orderCount, installedApps] = await Promise.all([
    getStoreAccessForStoreId(storeId),
    prisma.storeSettings
      .findUnique({ where: { storeId }, select: { storeName: true, logoUrl: true } })
      .catch(() => null),
    prisma.order.count({ where: { storeId } }).catch(() => 0),
    prisma.installedApp
      .findMany({ where: { storeId }, select: { appSlug: true }, orderBy: { installedAt: 'asc' } })
      .catch(() => []),
  ]);

  const activeStoreSlug = store?.slug || admin.storeSlug || null;

  if (activeStoreSlug) {
    if (!slugFromPath) {
      redirect(buildAdminPath(activeStoreSlug, originalPathname || '/admin'));
    }
    if (slugFromPath.toLowerCase() !== activeStoreSlug.toLowerCase()) {
      redirect(`/admin/${activeStoreSlug}`);
    }
  }

  const normalizedAdminPath = stripAdminStoreSlug(originalPathname, activeStoreSlug);
  const isRestricted = !access.allowed;
  const isSettingsPath = normalizedAdminPath === '/admin/settings';

  if (isRestricted && !isSettingsPath) {
    return (
      <StoreAccessBlockedView
        mode="admin"
        access={access}
        storeName={store?.name || admin.storeName}
        storeSlug={activeStoreSlug}
        planTier={store?.planTier}
        trialEndsAt={store?.trialEndsAt}
        isSuperAdmin={admin.isSuperAdmin}
        suspensionReason={store?.suspensionReason}
      />
    );
  }

  return (
    <AdminRouteProvider storeSlug={activeStoreSlug}>
      <AdminLayoutClient
        adminName={admin.name}
        adminEmail={admin.email}
        adminRole={admin.role}
        memberRole={admin.memberRole}
        isSuperAdmin={admin.isSuperAdmin}
        permissions={admin.permissions}
        storeName={admin.storeName || storeSettings?.storeName || undefined}
        logoUrl={storeSettings?.logoUrl || undefined}
        orderCount={orderCount}
        installedAppSlugs={installedApps.map((a) => a.appSlug)}
        restrictedState={
          isRestricted
            ? {
                isRestricted: true,
                access,
                storeName: store?.name || admin.storeName,
                storeSlug: activeStoreSlug,
                planTier: store?.planTier,
                trialEndsAt: store?.trialEndsAt
                  ? store.trialEndsAt.toISOString()
                  : null,
                suspensionReason: store?.suspensionReason,
              }
            : undefined
        }
      >
        {children}
      </AdminLayoutClient>
    </AdminRouteProvider>
  );
}

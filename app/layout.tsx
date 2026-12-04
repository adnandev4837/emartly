import type { Metadata } from 'next';
import './globals.css';
import GlobalNavigationLoader from '@/components/GlobalNavigationLoader';
import prisma from '@/lib/database/prisma';
import { resolveOptionalStoreId } from '@/lib/stores/storeContext';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  try {
    const storeId = await resolveOptionalStoreId();
    const settings = storeId
      ? await prisma.storeSettings.findUnique({
          where: { storeId },
          select: { storeName: true, faviconUrl: true, logoUrl: true },
        })
      : await prisma.storeSettings.findFirst({
          select: { storeName: true, faviconUrl: true, logoUrl: true },
        });
    const name = settings?.storeName || 'Emartly';
    const icon = settings?.faviconUrl || settings?.logoUrl || '/uploads/emartly-logo.png';
    return {
      title: `${name} — Curated Objects & Modern Living`,
      description:
        'Complete eCommerce platform featuring precision watches, minimalist acoustics, and handcrafted ceramics.',
      icons: {
        icon,
      },
    };
  } catch {
    return {
      title: 'Emartly — Curated Objects & Modern Living',
      description:
        'Complete eCommerce platform featuring precision watches, minimalist acoustics, and handcrafted ceramics.',
      icons: {
        icon: '/uploads/emartly-logo.png',
      },
    };
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let primaryColor = '#1a1a1a';
  let secondaryColor = '#008060';

  try {
    const storeId = await resolveOptionalStoreId();
    const settings = storeId
      ? await prisma.storeSettings.findUnique({
          where: { storeId },
          select: { primaryColor: true, secondaryColor: true },
        })
      : await prisma.storeSettings.findFirst({
          select: { primaryColor: true, secondaryColor: true },
        });
    if (settings?.primaryColor) primaryColor = settings.primaryColor;
    if (settings?.secondaryColor) secondaryColor = settings.secondaryColor;
  } catch {
    // Fallback to defaults if DB is unavailable during build
  }

  return (
    <html
      lang="en"
      style={
        {
          '--brand-primary': primaryColor,
          '--brand-secondary': secondaryColor,
        } as React.CSSProperties
      }
    >
      <body className="min-h-screen bg-white text-gray-900 antialiased">
        <GlobalNavigationLoader />
        {children}
      </body>
    </html>
  );
}

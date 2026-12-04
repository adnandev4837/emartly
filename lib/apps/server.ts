import prisma from '@/lib/database/prisma';

export async function isAppInstalled(storeId: string, slug: string): Promise<boolean> {
  try {
    const record = await prisma.installedApp.findUnique({
      where: {
        storeId_appSlug: {
          storeId,
          appSlug: slug,
        },
      },
      select: { id: true },
    });
    return !!record;
  } catch {
    return false;
  }
}

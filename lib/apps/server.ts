import prisma from '@/lib/database/prisma';

export async function isAppInstalled(slug: string): Promise<boolean> {
  try {
    const record = await prisma.installedApp.findUnique({
      where: { appSlug: slug },
      select: { id: true },
    });
    return !!record;
  } catch {
    return false;
  }
}

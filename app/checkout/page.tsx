import { redirect } from 'next/navigation';
import prisma from '@/lib/database/prisma';
import { resolveOptionalStoreId } from '@/lib/stores/storeContext';

export const dynamic = 'force-dynamic';

export default async function LegacyCheckoutRedirectPage() {
  const storeId = await resolveOptionalStoreId();
  if (storeId) {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { slug: true },
    });
    if (store?.slug) {
      redirect(`/${store.slug}/checkout`);
    }
  }
  redirect('/');
}

import { redirect } from 'next/navigation';
import prisma from '@/lib/database/prisma';
import { resolveOptionalStoreId } from '@/lib/stores/storeContext';

export const dynamic = 'force-dynamic';

export default async function LegacyPreviewRedirectPage(props: {
  searchParams?: Promise<{ template?: string; targetId?: string; v?: string }>;
}) {
  const searchParams = props.searchParams ? await props.searchParams : {};
  const storeId = await resolveOptionalStoreId();
  if (storeId) {
    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { slug: true },
    });
    if (store?.slug) {
      const qs = new URLSearchParams();
      if (searchParams.template) qs.set('template', searchParams.template);
      if (searchParams.targetId) qs.set('targetId', searchParams.targetId);
      if (searchParams.v) qs.set('v', searchParams.v);
      const query = qs.toString();
      redirect(`/${store.slug}/preview${query ? `?${query}` : ''}`);
    }
  }
  redirect('/');
}

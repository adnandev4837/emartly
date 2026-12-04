import { NextResponse } from 'next/server';
import { requireStoreAccess } from '@/lib/auth/session';
import { getStoreAccessForStoreId } from '@/lib/stores/storeAccess';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { storeId } = await requireStoreAccess(undefined, undefined, {
      allowBlockedStore: true,
    });
    const { store, access } = await getStoreAccessForStoreId(storeId);

    if (!store) {
      return NextResponse.json({ error: 'Store not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      allowed: access.allowed,
      access,
      store: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        planTier: store.planTier,
        trialEndsAt: store.trialEndsAt ? store.trialEndsAt.toISOString() : null,
        isSuspended: store.isSuspended,
        suspensionReason: store.suspensionReason,
      },
    });
  } catch (error: any) {
    const msg = error?.message || 'Unauthorized';
    return NextResponse.json(
      { error: msg },
      { status: msg === 'Unauthorized' ? 401 : 403 }
    );
  }
}

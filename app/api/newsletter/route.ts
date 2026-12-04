import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';

export async function POST(request: Request) {
  try {
    const { email, storeId: bodyStoreId, storeSlug } = await request.json();
    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid email address is required' }, { status: 400 });
    }

    const storeId = await resolveStorefrontStoreId({
      storeId: bodyStoreId,
      storeSlug,
    });

    const cleanEmail = email.toLowerCase().trim();
    await prisma.newsletterSubscriber.upsert({
      where: {
        storeId_email: {
          storeId,
          email: cleanEmail,
        },
      },
      update: { status: 'SUBSCRIBED' },
      create: { storeId, email: cleanEmail, status: 'SUBSCRIBED' },
    });

    return NextResponse.json({ success: true, message: 'Subscribed successfully!' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Subscription failed' }, { status: 500 });
  }
}

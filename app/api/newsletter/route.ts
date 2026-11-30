import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid email address is required' }, { status: 400 });
    }

    const cleanEmail = email.toLowerCase().trim();
    await prisma.newsletterSubscriber.upsert({
      where: { email: cleanEmail },
      update: { status: 'SUBSCRIBED' },
      create: { email: cleanEmail, status: 'SUBSCRIBED' },
    });

    return NextResponse.json({ success: true, message: 'Subscribed successfully!' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Subscription failed' }, { status: 500 });
  }
}

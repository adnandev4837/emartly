import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ storeId: string }> }
) {
  const { errorResponse } = await requirePlatformAdminAuth();
  if (errorResponse) return errorResponse;

  const { storeId } = await context.params;
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true, slug: true },
  });

  if (!store) {
    return NextResponse.json({ error: 'Store not found' }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const rawTarget = searchParams.get('to') || '';
  const suffix =
    rawTarget && rawTarget.startsWith('/') && !rawTarget.startsWith('//')
      ? rawTarget
      : '';
  const targetPath = `/${store.slug}${suffix}`;

  const response = NextResponse.redirect(new URL(targetPath, request.url));
  response.cookies.set('ecomm_store_slug', store.slug, {
    path: '/',
    sameSite: 'lax',
    maxAge: 60 * 60 * 4,
  });

  return response;
}

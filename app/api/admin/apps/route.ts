import { NextRequest, NextResponse } from 'next/server';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import prisma from '@/lib/database/prisma';
import { APP_CATALOG, getAppBySlug } from '@/apps/registry';

export async function GET() {
  const auth = await requireStoreAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const installed = await prisma.installedApp.findMany({
    where: { storeId: auth.storeId },
    orderBy: { installedAt: 'desc' },
  });
  const installedMap = new Map(installed.map((item) => [item.appSlug, item]));

  const apps = APP_CATALOG.map((app) => {
    const record = installedMap.get(app.slug);
    return {
      ...app,
      isInstalled: !!record,
      installedAt: record?.installedAt ?? null,
    };
  });

  return NextResponse.json({ apps });
}

export async function POST(req: NextRequest) {
  const auth = await requireStoreAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const slug = typeof body?.slug === 'string' ? body.slug.trim() : '';
    const appDef = getAppBySlug(slug);

    if (!appDef) {
      return NextResponse.json({ error: 'App not found in library' }, { status: 404 });
    }

    const record = await prisma.installedApp.upsert({
      where: {
        storeId_appSlug: {
          storeId: auth.storeId,
          appSlug: slug,
        },
      },
      update: {},
      create: {
        storeId: auth.storeId,
        appSlug: slug,
      },
    });

    return NextResponse.json({ success: true, installedApp: record });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to install app' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireStoreAuth();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const urlSlug = req.nextUrl.searchParams.get('slug');
    let slug = urlSlug?.trim() || '';

    if (!slug) {
      const body = await req.json().catch(() => ({}));
      slug = typeof body?.slug === 'string' ? body.slug.trim() : '';
    }

    if (!slug) {
      return NextResponse.json({ error: 'App slug is required' }, { status: 400 });
    }

    await prisma.installedApp.deleteMany({
      where: { storeId: auth.storeId, appSlug: slug },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to uninstall app' },
      { status: 500 }
    );
  }
}

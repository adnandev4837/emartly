import { NextRequest, NextResponse } from 'next/server';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import prisma from '@/lib/database/prisma';
import { getAppBySlug } from '@/apps/registry';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const auth = await requireStoreAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { slug } = await params;
  if (!getAppBySlug(slug)) {
    return NextResponse.json({ error: 'App not found' }, { status: 404 });
  }

  const installed = await prisma.installedApp.findUnique({
    where: {
      storeId_appSlug: {
        storeId: auth.storeId,
        appSlug: slug,
      },
    },
    select: { configJson: true },
  });

  if (!installed) {
    return NextResponse.json({ error: 'App is not installed' }, { status: 404 });
  }

  let config: unknown = null;
  if (installed.configJson) {
    try {
      config = JSON.parse(installed.configJson);
    } catch {
      config = null;
    }
  }

  return NextResponse.json({ config });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const auth = await requireStoreAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { slug } = await params;
  if (!getAppBySlug(slug)) {
    return NextResponse.json({ error: 'App not found' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const configPayload = body?.config ?? body;

    const updated = await prisma.installedApp.update({
      where: {
        storeId_appSlug: {
          storeId: auth.storeId,
          appSlug: slug,
        },
      },
      data: {
        configJson: JSON.stringify(configPayload),
      },
    });

    return NextResponse.json({ success: true, installedApp: updated });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to save app configuration' },
      { status: 500 }
    );
  }
}

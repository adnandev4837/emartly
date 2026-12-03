import { NextResponse } from 'next/server';
import { settingsService } from '@/services/settingsService';
import { getAdminSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const regions = await settingsService.getTaxRegions();
    return NextResponse.json(regions);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch tax regions' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    if (!body.countryCode || !body.countryName) {
      return NextResponse.json(
        { error: 'Country code and name are required' },
        { status: 400 }
      );
    }

    const region = await settingsService.createTaxRegion({
      countryCode: String(body.countryCode),
      countryName: String(body.countryName),
      regionCode: body.regionCode ? String(body.regionCode) : null,
      taxName: body.taxName ? String(body.taxName) : 'Sales Tax',
      taxRate: Number(body.taxRate ?? 0),
      isActive: body.isActive ?? true,
    });

    return NextResponse.json({ success: true, region });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to create tax region' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ error: 'Tax region id is required' }, { status: 400 });
    }

    const region = await settingsService.updateTaxRegion(String(body.id), {
      countryCode: body.countryCode,
      countryName: body.countryName,
      regionCode: body.regionCode !== undefined ? body.regionCode : undefined,
      taxName: body.taxName,
      taxRate: body.taxRate !== undefined ? Number(body.taxRate) : undefined,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
    });

    return NextResponse.json({ success: true, region });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update tax region' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Tax region id is required' }, { status: 400 });
    }

    await settingsService.deleteTaxRegion(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete tax region' },
      { status: 500 }
    );
  }
}

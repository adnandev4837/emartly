import { NextResponse } from 'next/server';
import { settingsService } from '@/services/settingsService';
import { getAdminSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const locations = await settingsService.getLocations();
    return NextResponse.json(locations);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch locations' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    if (!body.name || !String(body.name).trim()) {
      return NextResponse.json({ error: 'Location name is required' }, { status: 400 });
    }

    const location = await settingsService.createLocation({
      name: String(body.name),
      address: body.address ?? null,
      city: body.city ?? null,
      country: body.country ?? null,
      isDefault: Boolean(body.isDefault),
      isActive: body.isActive ?? true,
    });

    return NextResponse.json({ success: true, location });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to create location' },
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
      return NextResponse.json({ error: 'Location id is required' }, { status: 400 });
    }

    const location = await settingsService.updateLocation(String(body.id), {
      name: body.name,
      address: body.address,
      city: body.city,
      country: body.country,
      isDefault: body.isDefault,
      isActive: body.isActive,
    });

    return NextResponse.json({ success: true, location });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update location' },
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
      return NextResponse.json({ error: 'Location id is required' }, { status: 400 });
    }

    await settingsService.deleteLocation(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to delete location' },
      { status: 500 }
    );
  }
}

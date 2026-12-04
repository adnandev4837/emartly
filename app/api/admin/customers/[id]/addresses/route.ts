import { NextResponse } from 'next/server';
import { CustomerAddressService } from '@/services/CustomerAddressService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { admin, storeId } = auth;

    const body = await request.json();
    if (!body.address1 || !body.city || !body.firstName || !body.lastName) {
      return NextResponse.json({ error: 'Required address fields missing' }, { status: 400 });
    }

    const actorName = admin.name || admin.email || 'Admin';
    const address = await CustomerAddressService.addAddress(storeId, params.id, body, actorName);

    return NextResponse.json({ success: true, address });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to add address' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { admin, storeId } = auth;

    const body = await request.json();
    const { addressId, action, type, ...addressData } = body;

    if (!addressId) return NextResponse.json({ error: 'addressId is required' }, { status: 400 });

    const actorName = admin.name || admin.email || 'Admin';

    if (action === 'setDefault') {
      const updated = await CustomerAddressService.setDefault(storeId, addressId, type || 'shipping', actorName);
      return NextResponse.json({ success: true, address: updated });
    }

    const updated = await CustomerAddressService.updateAddress(storeId, addressId, addressData, actorName);
    return NextResponse.json({ success: true, address: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update address' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { admin, storeId } = auth;

    const { searchParams } = new URL(request.url);
    const addressId = searchParams.get('addressId');
    if (!addressId) return NextResponse.json({ error: 'addressId is required' }, { status: 400 });

    const actorName = admin.name || admin.email || 'Admin';
    const result = await CustomerAddressService.deleteAddress(storeId, addressId, actorName);

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete address' }, { status: 500 });
  }
}

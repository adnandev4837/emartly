import { NextResponse } from 'next/server';
import { CustomerService } from '@/services/CustomerService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { CustomerFilterParams } from '@/types/customer';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { storeId } = auth;

    const { searchParams } = new URL(request.url);

    const filterParams: CustomerFilterParams = {
      search: searchParams.get('search') || undefined,
      status: searchParams.get('status') || undefined,
      ordersCountCategory: (searchParams.get('ordersCountCategory') as any) || undefined,
      emailConsent: searchParams.get('emailConsent') || undefined,
      smsConsent: searchParams.get('smsConsent') || undefined,
      tag: searchParams.get('tag') || undefined,
      country: searchParams.get('country') || undefined,
      city: searchParams.get('city') || undefined,
      state: searchParams.get('state') || undefined,
      postalCode: searchParams.get('postalCode') || undefined,
      sortBy: (searchParams.get('sortBy') as any) || undefined,
      page: searchParams.get('page') ? parseInt(searchParams.get('page')!, 10) : 1,
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 50,
    };

    if (searchParams.has('ordersMin')) filterParams.ordersMin = parseInt(searchParams.get('ordersMin')!, 10);
    if (searchParams.has('ordersMax')) filterParams.ordersMax = parseInt(searchParams.get('ordersMax')!, 10);
    if (searchParams.has('spentMin')) filterParams.spentMin = parseFloat(searchParams.get('spentMin')!);
    if (searchParams.has('spentMax')) filterParams.spentMax = parseFloat(searchParams.get('spentMax')!);
    if (searchParams.has('taxExempt')) filterParams.taxExempt = searchParams.get('taxExempt') === 'true';

    const result = await CustomerService.getAll(storeId, filterParams);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch customers' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { admin, storeId } = auth;

    const body = await request.json();
    if (!body.email || !body.email.trim()) {
      return NextResponse.json({ error: 'Customer email is required' }, { status: 400 });
    }
    if (!body.firstName || !body.firstName.trim()) {
      return NextResponse.json({ error: 'Customer first name is required' }, { status: 400 });
    }

    const actorName = admin.name || admin.email || 'Admin';
    const customer = await CustomerService.create(storeId, body, actorName);

    return NextResponse.json({ success: true, customer });
  } catch (error: any) {
    console.error('Error creating customer:', error);
    return NextResponse.json({ error: error.message || 'Failed to create customer' }, { status: 500 });
  }
}

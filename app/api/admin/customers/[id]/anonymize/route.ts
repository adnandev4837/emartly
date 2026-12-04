import { NextResponse } from 'next/server';
import { CustomerService } from '@/services/CustomerService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { admin, storeId } = auth;

    const actorName = admin.name || admin.email || 'Admin';
    const result = await CustomerService.anonymize(storeId, params.id, actorName);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error anonymizing customer data:', error);
    return NextResponse.json({ error: error.message || 'Anonymization failed' }, { status: 500 });
  }
}

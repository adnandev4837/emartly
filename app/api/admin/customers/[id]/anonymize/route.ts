import { NextResponse } from 'next/server';
import { CustomerService } from '@/services/CustomerService';
import { getAdminSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const actorName = admin.name || admin.email || 'Admin';
    const result = await CustomerService.anonymize(params.id, actorName);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error anonymizing customer data:', error);
    return NextResponse.json({ error: error.message || 'Anonymization failed' }, { status: 500 });
  }
}

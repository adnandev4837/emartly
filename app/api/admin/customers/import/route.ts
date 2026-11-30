import { NextResponse } from 'next/server';
import { CustomerCsvService } from '@/services/CustomerCsvService';
import { getAdminSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const contentType = request.headers.get('content-type') || '';
    let csvText = '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      if (!file) {
        return NextResponse.json({ error: 'No CSV file provided' }, { status: 400 });
      }
      csvText = await file.text();
    } else {
      const body = await request.json();
      csvText = body.csvText || '';
    }

    if (!csvText.trim()) {
      return NextResponse.json({ error: 'CSV content is empty' }, { status: 400 });
    }

    const actorName = admin.name || admin.email || 'Admin CSV Import';
    const result = await CustomerCsvService.importFromCsv(csvText, actorName);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error importing customers CSV:', error);
    return NextResponse.json({ error: error.message || 'Import failed' }, { status: 500 });
  }
}

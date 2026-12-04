import { NextResponse } from 'next/server';
import { ProductCsvService } from '@/services/ProductCsvService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export async function POST(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;
    const { admin, storeId } = auth;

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
    const result = await ProductCsvService.importCsv(storeId, csvText, actorName);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error importing products CSV:', error);
    return NextResponse.json({ error: error.message || 'Import failed' }, { status: 500 });
  }
}

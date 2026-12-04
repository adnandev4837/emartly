import { NextResponse } from 'next/server';
import { CustomerCsvService } from '@/services/CustomerCsvService';
import { requireStoreAuth } from '@/lib/auth/apiAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = await requireStoreAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const { searchParams } = new URL(request.url);
    const idsParam = searchParams.get('ids');
    const customerIds = idsParam ? idsParam.split(',').filter(Boolean) : undefined;

    const csvContent = await CustomerCsvService.exportToCsv(auth.storeId, { customerIds });
    const filename = `customers_export_${new Date().toISOString().slice(0, 10)}.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    console.error('Error exporting customers CSV:', error);
    return NextResponse.json({ error: error.message || 'Export failed' }, { status: 500 });
  }
}

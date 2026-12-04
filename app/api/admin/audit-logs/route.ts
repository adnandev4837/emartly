import { NextResponse } from 'next/server';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { auditLogService } from '@/services/auditLogService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await requireStoreAuth('audit_logs:view');
    if (auth.errorResponse) return auth.errorResponse;

    const logs = await auditLogService.getRecentLogs(auth.storeId, 50);

    return NextResponse.json({ success: true, logs });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch audit logs' }, { status: 500 });
  }
}

import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { requirePlatformAdminAuth } from '@/lib/auth/apiAuth';
import { billingService } from '@/lib/billing';

export const dynamic = 'force-dynamic';

function secretsMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function authorizeCronRequest(request: Request): Promise<NextResponse | null> {
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  const authHeader = request.headers.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerSecret = (request.headers.get('x-cron-secret') || '').trim();
  const providedSecret = bearerToken || headerSecret;

  if (cronSecret && providedSecret && secretsMatch(providedSecret, cronSecret)) {
    return null;
  }

  // Fallback to authenticated Platform Super Admin so /platform admins can also run it safely
  const { errorResponse } = await requirePlatformAdminAuth();
  if (!errorResponse) {
    return null;
  }

  return NextResponse.json(
    { error: 'Unauthorized cron request. Provide valid CRON_SECRET or Super Admin session.' },
    { status: 401 }
  );
}

async function executeCron(request: Request) {
  const authError = await authorizeCronRequest(request);
  if (authError) return authError;

  try {
    const result = await billingService.runScheduledBillingCron();
    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Scheduled billing cron execution failed' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  return executeCron(request);
}

export async function POST(request: Request) {
  return executeCron(request);
}

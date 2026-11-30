import { NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

function clearCookieAndRespond(request: Request) {
  const isFormOrNav =
    request.headers.get('accept')?.includes('text/html') ||
    request.headers.get('content-type')?.includes('application/x-www-form-urlencoded');

  let response: NextResponse;

  if (isFormOrNav) {
    const loginUrl = new URL('/admin/login', request.url);
    response = NextResponse.redirect(loginUrl, 303);
  } else {
    response = NextResponse.json({ success: true, redirect: '/admin/login' });
  }

  // Clear session cookie thoroughly
  response.cookies.set(ADMIN_COOKIE_NAME, '', {
    path: '/',
    maxAge: 0,
    expires: new Date(0),
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  response.cookies.delete(ADMIN_COOKIE_NAME);

  return response;
}

export async function POST(request: Request) {
  return clearCookieAndRespond(request);
}

export async function GET(request: Request) {
  return clearCookieAndRespond(request);
}

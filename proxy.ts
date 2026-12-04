import { NextRequest, NextResponse } from 'next/server';
import {
  isReservedAdminSegment,
  isReservedTopLevelSegment,
} from '@/lib/stores/storePaths';

function extractStoreSlugFromPath(pathname: string): string | null {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return null;

  if (segments[0] === 'admin') {
    if (segments.length >= 2 && !isReservedAdminSegment(segments[1])) {
      return segments[1].toLowerCase();
    }
    return null;
  }

  if (!isReservedTopLevelSegment(segments[0])) {
    return segments[0].toLowerCase();
  }

  return null;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);

  // 1. Rewrite /admin/<slug> and /admin/<slug>/<rest> -> /admin or /admin/<rest>
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const segments = pathname.split('/').filter(Boolean);
    requestHeaders.set('x-admin-pathname', pathname);

    if (segments.length >= 2 && !isReservedAdminSegment(segments[1])) {
      const storeSlug = segments[1].toLowerCase();
      const restSegments = segments.slice(2);
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = restSegments.length > 0 ? `/admin/${restSegments.join('/')}` : '/admin';

      requestHeaders.set('x-admin-store-slug', storeSlug);
      requestHeaders.set('x-store-slug', storeSlug);

      const response = NextResponse.rewrite(rewriteUrl, {
        request: { headers: requestHeaders },
      });
      response.cookies.set('ecomm_store_slug', storeSlug, {
        path: '/',
        sameSite: 'lax',
      });
      return response;
    }

    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  // 2. API requests: infer active tenant store slug from Referer when not explicitly sent
  if (pathname.startsWith('/api/')) {
    if (!requestHeaders.get('x-store-slug')) {
      const referer = request.headers.get('referer');
      if (referer) {
        try {
          const refererUrl = new URL(referer);
          const inferredSlug = extractStoreSlugFromPath(refererUrl.pathname);
          if (inferredSlug) {
            requestHeaders.set('x-store-slug', inferredSlug);
          }
        } catch {
          // Ignore malformed referer
        }
      }
    }

    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  // 3. Root company site, /platform, and top-level auth/system routes
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0 || isReservedTopLevelSegment(segments[0])) {
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  // 4. Tenant storefront paths: /<slug> and /<slug>/...
  const storeSlug = segments[0].toLowerCase();
  requestHeaders.set('x-store-slug', storeSlug);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.cookies.set('ecomm_store_slug', storeSlug, {
    path: '/',
    sameSite: 'lax',
  });
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|uploads/).*)'],
};

'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export const NAVIGATION_START_EVENT = 'emartly:navigation-start';

export function triggerNavigationLoader() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
  }
}

function NavigationLoaderInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const safetyRef = useRef<NodeJS.Timeout | null>(null);

  const clearTimers = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (safetyRef.current) {
      clearTimeout(safetyRef.current);
      safetyRef.current = null;
    }
  };

  const startLoading = () => {
    clearTimers();
    setIsLoading(true);
    setProgress(18);

    timerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        const step = prev < 50 ? 12 : prev < 75 ? 5 : 2;
        return Math.min(90, prev + step);
      });
    }, 180);

    // Safety timeout so loader never gets stuck if navigation is aborted
    safetyRef.current = setTimeout(() => {
      clearTimers();
      setProgress(100);
      setTimeout(() => {
        setIsLoading(false);
        setProgress(0);
      }, 200);
    }, 12000);
  };

  const stopLoading = () => {
    clearTimers();
    setProgress(100);
    const hideTimeout = setTimeout(() => {
      setIsLoading(false);
      setProgress(0);
    }, 180);
    return () => clearTimeout(hideTimeout);
  };

  // Stop loading whenever route changes
  const routeKey = `${pathname}?${searchParams?.toString() || ''}`;
  const prevRouteRef = useRef(routeKey);

  useEffect(() => {
    if (prevRouteRef.current !== routeKey) {
      prevRouteRef.current = routeKey;
      stopLoading();
    }
  }, [routeKey]);

  useEffect(() => {
    const handleCustomStart = () => startLoading();

    const handleClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a') as HTMLAnchorElement | null;
      if (!anchor) return;

      const href = anchor.getAttribute('href');
      if (
        !href ||
        anchor.target === '_blank' ||
        anchor.hasAttribute('download') ||
        href.startsWith('#') ||
        href.startsWith('mailto:') ||
        href.startsWith('tel:')
      ) {
        return;
      }

      try {
        const destUrl = new URL(anchor.href, window.location.href);
        if (destUrl.origin !== window.location.origin) return;

        const currentFull = `${window.location.pathname}${window.location.search}`;
        const destFull = `${destUrl.pathname}${destUrl.search}`;
        if (currentFull === destFull) return;

        startLoading();
      } catch {
        // Ignore malformed URLs
      }
    };

    const handlePopState = () => {
      startLoading();
    };

    window.addEventListener(NAVIGATION_START_EVENT, handleCustomStart);
    document.addEventListener('click', handleClick, true);
    window.addEventListener('popstate', handlePopState);

    return () => {
      clearTimers();
      window.removeEventListener(NAVIGATION_START_EVENT, handleCustomStart);
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  if (!isLoading) return null;

  return (
    <>
      {/* Top Progress Bar */}
      <div
        className="fixed top-0 left-0 right-0 z-[9999] h-[3px] bg-transparent pointer-events-none"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full transition-all duration-200 ease-out"
          style={{
            width: `${progress}%`,
            backgroundColor: 'var(--brand-secondary, #0284c7)',
            boxShadow: '0 0 8px var(--brand-secondary, #0284c7)',
          }}
        />
      </div>
    </>
  );
}

export function GlobalNavigationLoader() {
  return (
    <Suspense fallback={null}>
      <NavigationLoaderInner />
    </Suspense>
  );
}

export default GlobalNavigationLoader;

'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { PUBLIC_SITE } from '@/lib/site';
import { tourChapters, tourSlides } from './tourConfig';

declare global {
  interface Window {
    OB_CONFIG?: Record<string, unknown>;
  }
}

/** Loads the welcome slides and tour once someone is past the sign-in page. */
export function Onboarding() {
  const router = useRouter();
  const pathname = usePathname();
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current || pathname === '/login') return;
    loaded.current = true;
    window.OB_CONFIG = {
      app: 'OmniX',
      brandSub: 'Your creative workspace',
      user: PUBLIC_SITE ? 'visitor' : 'owner',
      storageKey: 'omnix',
      version: 1,
      // A first visit can begin on any page, but only the home page should be interrupted.
      canStart: () => window.location.pathname === '/',
      navigate: (route: string) => router.push(route),
      onRoute: (route: string) => window.location.pathname === route,
      scrollOffset: 72,
      launcher: {
        label: 'Tour',
        position: { right: '16px', bottom: '16px' },
        info: null,
      },
      slides: tourSlides,
      chapters: tourChapters,
    };
    const styles = document.createElement('link');
    styles.rel = 'stylesheet';
    styles.href = '/onboarding/ob-tour.css';
    document.head.appendChild(styles);
    const script = document.createElement('script');
    script.src = '/onboarding/ob-tour.js';
    script.defer = true;
    document.body.appendChild(script);
  }, [pathname, router]);

  return null;
}

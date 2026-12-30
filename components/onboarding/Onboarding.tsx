'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { tourChapters, tourSlides } from './tourConfig';

declare global {
  interface Window {
    OB_CONFIG?: Record<string, unknown>;
  }
}

/** Loads the welcome slides and tour once someone is past the sign-in page. */
export function Onboarding({ demo = false }: { demo?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current || pathname === '/login') return;
    loaded.current = true;
    window.OB_CONFIG = {
      app: 'OmniX',
      brandSub: 'Your creative workspace',
      user: 'owner',
      storageKey: 'omnix',
      version: 1,
      // A first visit can begin on any page, but only the home page should be interrupted.
      canStart: () => window.location.pathname === '/',
      navigate: (route: string) => router.push(route),
      onRoute: (route: string) => window.location.pathname === route,
      scrollOffset: 72,
      launcher: {
        label: demo ? 'Public demo' : 'Tour',
        position: { right: '16px', bottom: '16px' },
        info: demo ? { title: 'OmniX public demo', lines: ['The PDF tools, layer canvas and face filters are real. Paid AI and video tools are switched off.', 'Your files are not listed anywhere, but do not upload anything private to a demo.'] } : null,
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
  }, [demo, pathname, router]);

  return null;
}

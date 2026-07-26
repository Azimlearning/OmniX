'use client';

import { useEffect, useRef, useState } from 'react';

/** Fades/translates children in once they scroll into view; a no-op (always visible) under
 * prefers-reduced-motion, handled entirely in CSS (see the [data-reveal] rules in globals.css)
 * so this component doesn't need to read the media query itself. */
export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} data-reveal className={[visible ? 'is-visible' : '', className ?? ''].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

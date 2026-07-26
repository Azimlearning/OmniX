'use client';

import { useEffect, useRef } from 'react';

/** A thin hairline at the very top tracking scroll position — the same motif validated in the
 * OmniX Cartel concept mockup. Mounted once, site-wide, in app/layout.tsx. */
export function ScrollProgress() {
  const fillRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    function onScroll() {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const pct = max > 0 ? (doc.scrollTop / max) * 100 : 0;
      if (fillRef.current) fillRef.current.style.width = `${pct}%`;
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="scroll-progress-rail" aria-hidden="true">
      <span className="scroll-progress-fill" ref={fillRef} />
    </div>
  );
}

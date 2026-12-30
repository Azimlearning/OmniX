'use client';

import { useEffect, useState } from 'react';
import { PUBLIC_SITE } from '@/lib/site';

export interface Viewer {
  visitor: boolean;
  /** Whether the paid AI tools will run for this person. */
  ai: boolean;
}

const OWNER: Viewer = { visitor: false, ai: true };
let asked: Promise<Viewer> | undefined;

export function whoIsHere(): Promise<Viewer> {
  if (!PUBLIC_SITE) return Promise.resolve(OWNER);
  // When in doubt, show the visitor's view: the server decides what is allowed either way.
  asked ??= fetch('/api/visitor').then((response) => response.json() as Promise<Viewer>).catch(() => ({ visitor: true, ai: false }));
  return asked;
}

/** Null until known, so nothing flashes on screen and then changes. */
export function useViewer(): Viewer | null {
  const [viewer, setViewer] = useState<Viewer | null>(PUBLIC_SITE ? null : OWNER);
  useEffect(() => {
    let active = true;
    void whoIsHere().then((found) => active && setViewer(found));
    return () => {
      active = false;
    };
  }, []);
  return viewer;
}

'use client';

import { useEffect } from 'react';

const SEEN = 'omnix.start.ledger';

export function hasSeenLedger(): boolean {
  try {
    return localStorage.getItem(SEEN) === '1';
  } catch {
    return false;
  }
}

/** Ticks "Check the Ledger" on the home page. Kept in the browser: it is not worth a database row. */
export function LedgerVisit() {
  useEffect(() => {
    try {
      localStorage.setItem(SEEN, '1');
    } catch {
      // Private windows may refuse, and the step simply stays open.
    }
  }, []);
  return null;
}

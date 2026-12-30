'use client';

import { useSyncExternalStore } from 'react';

const never = () => () => {};

/** Shows a time in the reader's own time zone, which the server does not know. */
export function LocalTime({ at }: { at: string }) {
  const text = useSyncExternalStore(
    never,
    () => new Date(at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
    () => at.slice(0, 16).replace('T', ' '),
  );
  return <time dateTime={at}>{text}</time>;
}

'use client';

import { useState } from 'react';
import { readJson } from '@/lib/video/poll-client';

type Outcome = { state: 'waiting' } | { state: 'done'; ok: boolean; error?: string };

/** Tries every paid service once, so the owner knows which keys and accounts work. */
export function ServiceCheck({ services }: { services: readonly { id: string; name: string; cost: string }[] }) {
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const busy = Object.values(outcomes).some((outcome) => outcome.state === 'waiting');

  function check() {
    for (const { id } of services) {
      setOutcomes((current) => ({ ...current, [id]: { state: 'waiting' } }));
      void fetch('/api/services/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ service: id }) })
        .then(readJson)
        .catch(() => ({ error: 'The server could not be reached.' }))
        .then((data) => setOutcomes((current) => ({ ...current, [id]: { state: 'done', ok: data.ok === true, error: data.error } })));
    }
  }

  function outcomeText(id: string, cost: string) {
    const outcome = outcomes[id];
    if (!outcome) return `not checked yet (${cost})`;
    if (outcome.state === 'waiting') return 'checking…';
    return outcome.ok ? 'works' : `does not work. ${outcome.error ?? ''}`;
  }

  return (
    <div className="rounded border p-4 space-y-3">
      <h3 className="font-medium">Do they work?</h3>
      <p className="text-sm">Sends one small request to each service and shows what came back. It costs about 8¢ in total.</p>
      <button type="button" onClick={check} disabled={busy}>{busy ? 'Checking…' : 'Check my AI services'}</button>
      <ul className="space-y-2 text-sm break-words" aria-live="polite">
        {services.map(({ id, name, cost }) => <li key={id}><strong>{name}</strong>: {outcomeText(id, cost)}</li>)}
      </ul>
    </div>
  );
}

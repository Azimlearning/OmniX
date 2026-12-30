'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { PUBLIC_SITE } from '@/lib/site';
import { safeNextPath } from '@/lib/auth/owner';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error ?? 'Signing in did not work. Try again.');
      window.location.assign(safeNextPath(new URLSearchParams(window.location.search).get('next')));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Signing in did not work. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <p className="module-kicker">{PUBLIC_SITE ? 'Owner only' : 'Private workspace · four counters'}</p>
        <h1>Welcome to OmniX</h1>
        <p className="mt-4 text-sm">{PUBLIC_SITE ? 'This is for the owner of this site. You do not need a password to use the tools.' : 'Enter your owner password to open the house.'}</p>
        {PUBLIC_SITE && <p className="mt-2 text-sm"><Link href="/">Go to the tools</Link></p>}
        <form className="space-y-4" onSubmit={submit}>
          <label className="block text-sm font-medium" htmlFor="owner-password">Owner password</label>
          <input id="owner-password" type="password" autoFocus autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          {error && <p className="login-error" role="alert">{error}</p>}
          <button disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  );
}

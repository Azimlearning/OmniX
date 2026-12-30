'use client';

import { usePathname } from 'next/navigation';
import { useViewer } from '@/lib/visitor-client';

export function LogoutButton() {
  const viewer = useViewer();
  const pathname = usePathname();
  if (!viewer || (viewer.visitor && pathname === '/login')) return null;
  if (viewer.visitor) return <a className="omnix-signin" href="/login">Owner sign in</a>;
  return <button className="omnix-logout" onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.assign('/login'); }}>Sign out</button>;
}

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/', label: 'All' },
  { href: '/pdf', label: 'PDF' },
  { href: '/video', label: 'Video' },
  { href: '/image', label: 'Image' },
  { href: '/face', label: 'Face' },
  { href: '/dashboard', label: 'Dashboard' },
];

export function ShellNav() {
  const pathname = usePathname();
  return (
    <nav className="omnix-nav" aria-label="Primary navigation">
      {links.map((link) => {
        const active = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
        return <Link key={link.href} href={link.href} data-active={active}>{link.label}</Link>;
      })}
    </nav>
  );
}

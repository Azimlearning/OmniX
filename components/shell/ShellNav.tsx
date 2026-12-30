'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NavDropdown } from './NavDropdown';
import { TOOLS_BY_MODULE, type ModuleId } from '@/lib/tools';
import { useViewer } from '@/lib/visitor-client';

const plainLinks = [{ href: '/', label: 'All' }];
const moduleLinks: { href: string; label: string; module: ModuleId }[] = [
  { href: '/pdf', label: 'PDF', module: 'pdf' },
  { href: '/video', label: 'Video', module: 'video' },
  { href: '/image', label: 'Image', module: 'image' },
  { href: '/face', label: 'Face', module: 'face' },
];
const trailingLinks = [{ href: '/dashboard', label: 'Ledger' }];

export function ShellNav() {
  const pathname = usePathname();
  const viewer = useViewer();
  return (
    <nav className="omnix-nav" data-tour="nav" aria-label="Primary navigation">
      {plainLinks.map((link) => (
        <Link key={link.href} href={link.href} data-active={pathname === link.href}>{link.label}</Link>
      ))}
      {moduleLinks.map((link) => (
        <NavDropdown
          key={link.href}
          href={link.href}
          label={link.label}
          active={pathname.startsWith(link.href)}
          tools={TOOLS_BY_MODULE[link.module]}
        />
      ))}
      {viewer && !viewer.visitor && trailingLinks.map((link) => (
        <Link key={link.href} href={link.href} data-active={pathname.startsWith(link.href)}>{link.label}</Link>
      ))}
    </nav>
  );
}

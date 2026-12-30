import Link from 'next/link';
import { VisitorNote } from './VisitorNote';
import type { ModuleId } from '@/lib/tools/types';
import { MODULE_COUNTER } from '@/lib/tools/types';

export function ToolPageShell({
  module,
  moduleLabel,
  title,
  backHref,
  paid = false,
  children,
}: {
  module: ModuleId;
  moduleLabel: string;
  title: string;
  backHref: string;
  /** Uses a paid AI service. */
  paid?: boolean;
  children: React.ReactNode;
}) {
  const counter = MODULE_COUNTER[module];
  return (
    <main className={`module-page module-${module} focused-tool-page space-y-6`}>
      <Link className="back-link" href={backHref}>← All {moduleLabel} tools</Link>
      <p className="module-kicker">{counter.name} · focused workspace</p>
      <h1>{title}</h1>
      {paid && <VisitorNote />}
      {children}
    </main>
  );
}

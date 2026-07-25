'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { toolHref, type ModuleTool } from '@/lib/tools';

export function NavDropdown({
  href,
  label,
  active,
  tools,
}: {
  href: string;
  label: string;
  active: boolean;
  tools: ModuleTool[];
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const groups = useMemo(() => {
    const byCategory = new Map<string, ModuleTool[]>();
    const uncategorized: ModuleTool[] = [];
    for (const tool of tools) {
      if (tool.category) {
        const list = byCategory.get(tool.category) ?? [];
        list.push(tool);
        byCategory.set(tool.category, list);
      } else {
        uncategorized.push(tool);
      }
    }
    return { byCategory, uncategorized };
  }, [tools]);

  return (
    <span className="nav-item-with-menu" data-open={open} ref={containerRef}>
      <Link className="nav-trigger-link" href={href} data-active={active}>{label}</Link>
      <button
        type="button"
        className="nav-dropdown-caret"
        aria-expanded={open}
        aria-label={`${label} tools menu`}
        onClick={() => setOpen((v) => !v)}
      >
        ▾
      </button>
      {open && (
        <div className="nav-dropdown-panel" role="menu">
          {groups.byCategory.size > 0
            ? Array.from(groups.byCategory.entries()).map(([category, categoryTools]) => (
                <div key={category}>
                  <p className="nav-dropdown-group-label">{category}</p>
                  {categoryTools.map((tool) => (
                    <Link key={tool.id} className="nav-dropdown-link" href={toolHref(tool)} onClick={() => setOpen(false)}>
                      {tool.title}
                    </Link>
                  ))}
                </div>
              ))
            : tools.map((tool) => (
                <Link key={tool.id} className="nav-dropdown-link" href={toolHref(tool)} onClick={() => setOpen(false)}>
                  {tool.title}
                </Link>
              ))}
          {groups.uncategorized.length > 0 && groups.byCategory.size > 0 && (
            <div>
              {groups.uncategorized.map((tool) => (
                <Link key={tool.id} className="nav-dropdown-link" href={toolHref(tool)} onClick={() => setOpen(false)}>
                  {tool.title}
                </Link>
              ))}
            </div>
          )}
          <div className="nav-dropdown-footer">
            <Link className="nav-dropdown-link" href={href} onClick={() => setOpen(false)}>
              All {label} tools →
            </Link>
          </div>
        </div>
      )}
    </span>
  );
}

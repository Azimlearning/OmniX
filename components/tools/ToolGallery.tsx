'use client';

import { useId, useMemo, useState } from 'react';
import Link from 'next/link';
import type { GalleryTool, ModuleId } from '@/lib/tools/types';
import { MODULE_ACCENT, MODULE_COUNTER } from '@/lib/tools/types';
import { searchTools } from '@/lib/tools/search';
import { CafeIcon } from '@/components/icons/CafeIcons';

export type { GalleryTool };

export function ToolGallery({
  module,
  title,
  description,
  tools,
}: {
  module: ModuleId;
  title: string;
  description: string;
  tools: GalleryTool[];
}) {
  const accent = MODULE_ACCENT[module];
  const counter = MODULE_COUNTER[module];
  const basePath = `/${module}`;

  const categories = useMemo(
    () => Array.from(new Set(tools.map((t) => t.category).filter((c): c is string => !!c))),
    [tools]
  );
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const searchId = useId();
  // Searching looks through every tool, whichever category is picked.
  const visibleTools = query.trim() ? searchTools(tools, query) : activeCategory ? tools.filter((t) => t.category === activeCategory) : tools;

  return (
    <main className={`module-page module-${module} tool-gallery-page`}>
      <p className="module-kicker">Counter {counter.number} · {counter.name}</p>
      <h1>{title}</h1>
      <p className="gallery-intro">{description}</p>
      {tools.length > 12 && (
        <div className="tool-search" data-tour="tool-search">
          <label htmlFor={searchId}>Find a tool</label>
          <input id={searchId} type="search" autoComplete="off" placeholder="Try shrink, combine or password" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
      )}
      {categories.length > 1 && !query.trim() && (
        <div className="tool-filters" data-tour="tool-filters" role="group" aria-label={`Filter ${title} by category`}>
          <button type="button" className="filter-chip" data-active={activeCategory === null} onClick={() => setActiveCategory(null)}>
            All
          </button>
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className="filter-chip"
              data-active={activeCategory === category}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
      )}
      <section className="tool-grid" aria-label={`${title} tools`}>
        {visibleTools.map((tool, index) => (
          <Link
            key={tool.id}
            href={tool.href ?? `${basePath}/${tool.id}`}
            className="tool-card"
            data-tour={index === 0 ? 'tool-card' : undefined}
            style={{ '--card-accent': accent.fill } as React.CSSProperties}
          >
            <span className="tool-icon" style={{ background: accent.fill, color: accent.text }}>
              <CafeIcon name={tool.icon} />
            </span>
            {tool.productName && <span className="product-tag">{tool.productName}</span>}
            <span className="tool-title">{tool.title}</span>
            <span className="tool-description">{tool.description}</span>
            <span className="tool-footer">
              <span className="locality-badge" data-leaves={tool.leaves ?? false}>{tool.leaves ? 'Sent to AI' : 'House pour'}</span>
              <span className="cost-tag">{tool.cost ?? 'Free'}</span>
            </span>
            <span className="tool-barcode" aria-hidden="true" />
            <span className="tool-stamp" aria-hidden="true">Open ticket →</span>
          </Link>
        ))}
      </section>
      {visibleTools.length === 0 && <p className="tool-status" role="status">No tool matches &ldquo;{query.trim()}&rdquo;. Try a simpler word, such as split or sign.</p>}
    </main>
  );
}

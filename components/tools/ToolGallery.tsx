'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { GalleryTool, ModuleId } from '@/lib/tools/types';
import { MODULE_ACCENT, MODULE_COUNTER } from '@/lib/tools/types';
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
  const visibleTools = activeCategory ? tools.filter((t) => t.category === activeCategory) : tools;

  return (
    <main className={`module-page module-${module} tool-gallery-page`}>
      <p className="module-kicker">Counter {counter.number} · {counter.name}</p>
      <h1>{title}</h1>
      <p className="gallery-intro">{description}</p>
      {categories.length > 1 && (
        <div className="tool-filters" role="group" aria-label={`Filter ${title} by category`}>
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
        {visibleTools.map((tool) => (
          <Link
            key={tool.id}
            href={tool.href ?? `${basePath}/${tool.id}`}
            className="tool-card"
            style={{ '--card-accent': accent.fill } as React.CSSProperties}
          >
            <span className="tool-icon" style={{ background: accent.fill, color: accent.text }}>
              <CafeIcon name={tool.icon} />
            </span>
            {tool.productName && <span className="product-tag">{tool.productName}</span>}
            <span className="tool-title">{tool.title}</span>
            <span className="tool-description">{tool.description}</span>
            <span className="tool-footer">
              <span className="locality-badge" data-leaves={tool.leaves ?? false}>{tool.leaves ? 'Sent out' : 'House pour'}</span>
              <span className="cost-tag">{tool.cost ?? 'House'}</span>
            </span>
            <span className="tool-barcode" aria-hidden="true" />
            <span className="tool-stamp" aria-hidden="true">Open ticket →</span>
          </Link>
        ))}
      </section>
    </main>
  );
}

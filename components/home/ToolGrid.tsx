import Link from 'next/link';
import { ALL_TOOLS, toolHref } from '@/lib/tools';
import { MODULE_ACCENT } from '@/lib/tools/types';

export function ToolGrid() {
  return (
    <section className="tool-grid" aria-label="OmniX tools">
      {ALL_TOOLS.map((tool) => {
        const accent = MODULE_ACCENT[tool.module];
        return (
          <Link key={`${tool.module}-${tool.id}`} href={toolHref(tool)} className="tool-card">
            <span className="tool-icon" style={{ background: accent.fill, color: accent.text }}>{tool.icon}</span>
            {tool.productName && <span className="product-tag">{tool.productName}</span>}
            <span className="tool-title">{tool.title}</span>
            <span className="tool-description">{tool.description}</span>
            <span className="tool-footer">
              <span className="locality-badge" data-leaves={tool.leaves ?? false}>{tool.leaves ? 'Sent out' : 'House pour'}</span>
              <span className="cost-tag">{tool.cost ?? 'House'}</span>
            </span>
          </Link>
        );
      })}
    </section>
  );
}

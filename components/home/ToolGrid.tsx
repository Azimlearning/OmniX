import Link from 'next/link';
import { ALL_TOOLS, toolHref } from '@/lib/tools';
import { MODULE_ACCENT, type ModuleTool } from '@/lib/tools/types';
import { CafeIcon } from '@/components/icons/CafeIcons';

export function ToolGrid({ tools = ALL_TOOLS }: { tools?: ModuleTool[] }) {
  return (
    <section className="tool-grid" aria-label="OmniX tools">
      {tools.map((tool) => {
        const accent = MODULE_ACCENT[tool.module];
        return (
          <Link
            key={`${tool.module}-${tool.id}`}
            href={toolHref(tool)}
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
              <span className="locality-badge" data-leaves={tool.leaves ?? false}>{tool.leaves ? 'Sent to AI' : 'House pour'}</span>
              <span className="cost-tag">{tool.cost ?? 'Free'}</span>
            </span>
            <span className="tool-barcode" aria-hidden="true" />
            <span className="tool-stamp" aria-hidden="true">Open ticket →</span>
          </Link>
        );
      })}
    </section>
  );
}

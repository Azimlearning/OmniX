'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ALL_TOOLS, toolHref, type ModuleId } from '@/lib/tools';

const MODULE_COLORS: Record<ModuleId, { bg: string; text: string }> = {
  pdf: { bg: '#ff0000', text: '#000' },
  video: { bg: '#8000ff', text: '#fff' },
  image: { bg: '#00c853', text: '#000' },
  face: { bg: '#ff00ff', text: '#000' },
};

const MODULE_LABELS: Record<ModuleId, string> = { pdf: 'PDF', video: 'Video', image: 'Image', face: 'Face' };

export function ToolGrid() {
  const [activeModule, setActiveModule] = useState<ModuleId | null>(null);
  const tools = activeModule ? ALL_TOOLS.filter((t) => t.module === activeModule) : ALL_TOOLS;

  return (
    <>
      <div className="tool-filters" role="group" aria-label="Filter tools by module">
        <button type="button" className="filter-chip" data-active={activeModule === null} onClick={() => setActiveModule(null)}>
          All
        </button>
        {(Object.keys(MODULE_LABELS) as ModuleId[]).map((module) => (
          <button
            key={module}
            type="button"
            className="filter-chip"
            data-active={activeModule === module}
            onClick={() => setActiveModule(module)}
          >
            {MODULE_LABELS[module]}
          </button>
        ))}
      </div>
      <section className="tool-grid" aria-label="OmniX tools">
        {tools.map((tool) => {
          const colors = MODULE_COLORS[tool.module];
          return (
            <Link key={`${tool.module}-${tool.id}`} href={toolHref(tool)} className="tool-card">
              <span className="tool-icon" style={{ background: colors.bg, color: colors.text }}>{tool.icon}</span>
              <span className="tool-title">{tool.title}</span>
              <span className="tool-description">{tool.description}</span>
              <span className="tool-footer">
                <span className="locality-badge" data-leaves={tool.leaves ?? false}>{tool.leaves ? 'Leaves machine' : 'Stays local'}</span>
                <span className="cost-tag">{tool.cost ?? 'FREE'}</span>
              </span>
            </Link>
          );
        })}
      </section>
    </>
  );
}

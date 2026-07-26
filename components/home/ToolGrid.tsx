import Link from 'next/link';
import { ALL_TOOLS, toolHref, type ModuleId } from '@/lib/tools';

const MODULE_COLORS: Record<ModuleId, { bg: string; text: string }> = {
  pdf: { bg: '#ff0000', text: '#000' },
  video: { bg: '#8000ff', text: '#fff' },
  image: { bg: '#00c853', text: '#000' },
  face: { bg: '#ff00ff', text: '#000' },
};

export function ToolGrid() {
  return (
    <section className="tool-grid" aria-label="OmniX tools">
      {ALL_TOOLS.map((tool) => {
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
  );
}

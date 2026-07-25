import Link from 'next/link';

export interface GalleryTool {
  id: string;
  href?: string;
  icon: string;
  title: string;
  description: string;
  leaves?: boolean;
  cost?: string;
}

export function ToolGallery({
  module,
  title,
  description,
  tools,
}: {
  module: 'pdf' | 'video' | 'image' | 'face';
  title: string;
  description: string;
  tools: GalleryTool[];
}) {
  const color = { pdf: '#ff0000', video: '#8000ff', image: '#00c853', face: '#ff00ff' }[module];
  const iconText = module === 'video' ? '#fff' : '#000';
  const basePath = `/${module}`;

  return (
    <main className={`module-page module-${module} tool-gallery-page`}>
      <p className="module-kicker">{module} tools</p>
      <h1>{title}</h1>
      <p className="gallery-intro">{description}</p>
      <section className="tool-grid" aria-label={`${title} tools`}>
        {tools.map((tool) => (
          <Link key={tool.id} href={tool.href ?? `${basePath}?tool=${tool.id}`} className="tool-card">
            <span className="tool-icon" style={{ background: color, color: iconText }}>{tool.icon}</span>
            <span className="tool-title">{tool.title}</span>
            <span className="tool-description">{tool.description}</span>
            <span className="tool-footer">
              <span className="locality-badge" data-leaves={tool.leaves ?? false}>{tool.leaves ? 'Leaves machine' : 'Stays local'}</span>
              <span className="cost-tag">{tool.cost ?? 'FREE'}</span>
            </span>
          </Link>
        ))}
      </section>
    </main>
  );
}

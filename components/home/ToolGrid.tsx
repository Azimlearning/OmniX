'use client';

import Link from 'next/link';

const tools = [
  { icon: '⊕', title: 'Merge PDF', description: 'Combine PDFs in your chosen order and download one document.', href: '/pdf?tool=merge', color: '#ff0000', text: '#000', leaves: true, cost: 'FREE' },
  { icon: '⊘', title: 'Split PDF', description: 'Extract ranges into separate documents.', href: '/pdf?tool=split', color: '#ff0000', text: '#000', leaves: false, cost: 'FREE' },
  { icon: '◈', title: 'OCR Scan', description: 'Make scanned PDFs searchable.', href: '/pdf?tool=ocr', color: '#ff0000', text: '#000', leaves: false, cost: 'FREE' },
  { icon: '✎', title: 'Summarize', description: 'Ask Claude to summarize or answer questions about a document.', href: '/pdf?tool=analyze', color: '#ff0000', text: '#000', leaves: true, cost: '~2¢' },
  { icon: '✂', title: 'Cut Clip', description: 'Trim and arrange footage with the video tools.', href: '/video?tool=trim', color: '#8000ff', text: '#fff', leaves: false, cost: 'FREE' },
  { icon: '◐', title: 'Auto Caption', description: 'Generate captions from speech with cloud transcription.', href: '/video?tool=transcribe', color: '#8000ff', text: '#fff', leaves: true, cost: '~4¢' },
  { icon: '▧', title: 'Layer Mask', description: 'Crop, mask, and composite on the image canvas.', href: '/image?tool=canvas', color: '#00c853', text: '#000', leaves: false, cost: 'FREE' },
  { icon: '✺', title: 'Generate Fill', description: 'Generate or extend imagery with managed AI.', href: '/image?tool=generate', color: '#00c853', text: '#000', leaves: true, cost: '~11¢' },
  { icon: '☺', title: 'AR Filter', description: 'Run real-time browser face filters.', href: '/face?tool=ar', color: '#ff00ff', text: '#000', leaves: false, cost: 'FREE' },
  { icon: '⇄', title: 'Face Swap', description: 'Consent-gated, watermarked face swap.', href: '/face?tool=swap-photo', color: '#ff00ff', text: '#000', leaves: true, cost: '~11¢' },
];

export function ToolGrid() {
  return <section className="tool-grid" aria-label="OmniX tools">
      {tools.map((tool) => (
        <Link key={tool.title} href={tool.href} className="tool-card">
          <span className="tool-icon" style={{ background: tool.color, color: tool.text }}>{tool.icon}</span>
          <span className="tool-title">{tool.title}</span>
          <span className="tool-description">{tool.description}</span>
          <span className="tool-footer">
            <span className="locality-badge" data-leaves={tool.leaves}>{tool.leaves ? 'Leaves machine' : 'Stays local'}</span>
            <span className="cost-tag">{tool.cost}</span>
          </span>
        </Link>
      ))}
    </section>;
}

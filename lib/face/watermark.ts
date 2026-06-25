import sharp from 'sharp';

// Concrete implementation of PRD §5.4's "output watermark/C2PA-metadata option" for face-swap
// results (ADR-007/D-10/D-15/D-16/ADR-019 — the safety boundary is non-negotiable, not a nicety).
// This applies (a) a real, visible watermark (bottom-right text, drawn with a shadow for legibility
// on any background) and (b) an EXIF ImageDescription tag noting AI-generated content. This is a
// practical metadata TAG, not full cryptographic C2PA Content Credentials signing — that's a
// separate, much larger spec (manifest signing, trust lists) and is explicitly out of scope here;
// see ADR-019 for the trade-off.
export interface WatermarkOptions {
  text?: string;
}

const DEFAULT_TEXT = 'AI-GENERATED — OmniX';

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export async function applyWatermark(image: Buffer, opts: WatermarkOptions = {}): Promise<Buffer> {
  const text = opts.text ?? DEFAULT_TEXT;
  const base = sharp(image);
  const meta = await base.metadata();
  const width = meta.width ?? 1024;
  const height = meta.height ?? 1024;
  const fontSize = Math.max(14, Math.round(width / 28));
  const x = width - 16;
  const y = height - 16;
  const safeText = escapeXml(text);

  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <text x="${x + 1}" y="${y + 1}" text-anchor="end" font-family="sans-serif" font-weight="700"
            font-size="${fontSize}" fill="rgba(0,0,0,0.55)">${safeText}</text>
      <text x="${x}" y="${y}" text-anchor="end" font-family="sans-serif" font-weight="700"
            font-size="${fontSize}" fill="rgba(255,255,255,0.85)">${safeText}</text>
    </svg>`;

  return base
    .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
    .withExif({ IFD0: { ImageDescription: `${text} — generated content` } })
    .png()
    .toBuffer();
}

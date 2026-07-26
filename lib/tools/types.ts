export type ModuleId = 'pdf' | 'video' | 'image' | 'face';

export interface GalleryTool {
  id: string;
  href?: string;
  icon: string;
  title: string;
  description: string;
  leaves?: boolean;
  cost?: string;
  /** Groups tools in nav dropdowns and gallery filter chips. Omit when a module's tool count
   * doesn't benefit from categorization (e.g. Image, Face) — chips/groups only render when a
   * module's tools carry 2+ distinct categories. */
  category?: string;
  /** The counter's own flavor name for this tool (e.g. "Concentrate Shot" for Compress) — see
   * Design/omnix-cafe/03-components.md. Decorative only; title/description stay literal so the
   * tool is still findable by its real function. */
  productName?: string;
}

export interface ModuleTool extends GalleryTool {
  module: ModuleId;
}

/** One accent per counter — wayfinding only, never reused as a status color. Mirrors the
 * --pdf/--video/--image/--face CSS custom properties in app/globals.css. */
export const MODULE_ACCENT: Record<ModuleId, { fill: string; text: string }> = {
  pdf: { fill: 'var(--pdf)', text: 'var(--foreground)' },
  video: { fill: 'var(--video)', text: 'var(--foreground)' },
  image: { fill: 'var(--image)', text: 'var(--foreground)' },
  face: { fill: 'var(--face)', text: 'var(--foreground)' },
};

/** The four counters, per Design/omnix-cafe/01-identity.md. */
export const MODULE_COUNTER: Record<ModuleId, { number: string; name: string }> = {
  pdf: { number: '01', name: 'The Matcha Bar' },
  video: { number: '02', name: 'The Steam Press' },
  image: { number: '03', name: 'The Darkroom' },
  face: { number: '04', name: 'The Mask Counter' },
};

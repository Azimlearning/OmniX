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
}

export interface ModuleTool extends GalleryTool {
  module: ModuleId;
}

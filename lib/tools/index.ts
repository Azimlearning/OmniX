import { PDF_TOOLS } from './pdf';
import { VIDEO_TOOLS } from './video';
import { IMAGE_TOOLS } from './image';
import { FACE_TOOLS } from './face';
import type { ModuleId, ModuleTool } from './types';

export { PDF_TOOLS } from './pdf';
export { VIDEO_TOOLS } from './video';
export { IMAGE_TOOLS } from './image';
export { FACE_TOOLS } from './face';
export type { GalleryTool, ModuleId, ModuleTool } from './types';

export const TOOLS_BY_MODULE: Record<ModuleId, ModuleTool[]> = {
  pdf: PDF_TOOLS.map((tool) => ({ ...tool, module: 'pdf' })),
  video: VIDEO_TOOLS.map((tool) => ({ ...tool, module: 'video' })),
  image: IMAGE_TOOLS.map((tool) => ({ ...tool, module: 'image' })),
  face: FACE_TOOLS.map((tool) => ({ ...tool, module: 'face' })),
};

export const ALL_TOOLS: ModuleTool[] = [
  ...TOOLS_BY_MODULE.pdf,
  ...TOOLS_BY_MODULE.video,
  ...TOOLS_BY_MODULE.image,
  ...TOOLS_BY_MODULE.face,
];

export function toolHref(tool: ModuleTool): string {
  return tool.href ?? `/${tool.module}/${tool.id}`;
}

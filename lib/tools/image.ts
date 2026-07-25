import type { GalleryTool } from './types';

export const IMAGE_TOOLS: GalleryTool[] = [
  { id: 'canvas', icon: '▧', title: 'Layer Canvas', description: 'Crop, mask, composite, and adjust images in the local canvas.' },
  { id: 'generate', icon: '✺', title: 'Generate Image', description: 'Create an image from a prompt using the configured AI providers.', leaves: true, cost: '~11¢' },
  { id: 'edit', icon: '✎', title: 'Edit Image', description: 'Describe an inpainting, removal, replacement, or style edit.', leaves: true, cost: '~11¢' },
];
